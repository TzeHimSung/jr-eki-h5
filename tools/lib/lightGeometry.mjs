import * as T from 'three'
import { tessellate } from '../../src/core/surface.ts'
import { atlasLayout, reach, tileSize } from '../../src/core/lightAtlas.ts'

// Slabs are sparse and often have holes. Visit the covered square cells of
// each real triangle rather than allocating a city-size rectangle per floor.
export function receiverTiles(surfaces, rig) {
  const cells = new Map(), tri = new T.Triangle(), box = new T.Box3()
  for (const surface of surfaces) {
    const { y } = surface
    if (Math.abs(Math.round(20 * y) - 20 * y) > 1e-5) throw Error('Expected station levels on a 5 cm grid')
    const { faces, points } = tessellate(surface)
    for (const face of faces) {
      const [a, b, c] = face.map(i => points[i])
      tri.a.set(a.x, y, -a.y)
      tri.b.set(b.x, y, -b.y)
      tri.c.set(c.x, y, -c.y)
      const x1 = Math.ceil(Math.max(a.x, b.x, c.x) / tileSize)
      const z1 = Math.ceil(-Math.min(a.y, b.y, c.y) / tileSize)
      for (let v = Math.floor(-Math.max(a.y, b.y, c.y) / tileSize); v < z1; v++) {
        for (let u = Math.floor(Math.min(a.x, b.x, c.x) / tileSize); u < x1; u++) {
          const key = `${u},${y},${v}`
          if (cells.has(key)) continue
          const x = u * tileSize, z = v * tileSize
          box.min.set(x, y - 1, z)
          box.max.set(x + tileSize, y + 1, z + tileSize)
          if (!tri.intersectsBox(box)) continue
          const center = { x: x + tileSize / 2, y, z: z + tileSize / 2 }
          cells.set(key, { u, v, x, y, z, center, tier: rig.tier(center), triangles: [] })
        }
      }
    }
  }
  const tiles = [...cells.values()].sort((a, b) => a.tier - b.tier || a.y - b.y || a.z - b.z || a.x - b.x)
  if (!tiles.length) throw Error('No receivers found')
  const a = tiles.map(t => t.u), b = tiles.map(t => t.v), h = tiles.map(t => Math.floor(t.y * 2))
  const origin = [Math.min(...a), Math.min(...h), Math.min(...b)]
  const size = [Math.max(...a) - origin[0] + 1, Math.max(...h) - origin[1] + 2 * reach, Math.max(...b) - origin[2] + 1]
  const counts = [0, 0, 0]
  const columns = Array.from({ length: size[0] * size[2] }, () => [])
  for (const t of tiles) {
    counts[t.tier]++
    columns[t.u - origin[0] + (t.v - origin[2]) * size[0]].push(t)
  }
  const header = { origin, size, counts, key: rig.key }
  const layout = atlasLayout(header, 8192)
  const pages = new Uint8Array(layout.pageBytes)
  for (const [id, t] of tiles.entries()) {
    const { first, top, columns: across, scale, span } = layout.rows[t.tier]
    t.id = id
    t.scale = scale
    t.sx = ((id - first) % across) * span
    t.sz = top + Math.floor((id - first) / across) * span
    const x = t.u - origin[0], z = t.v - origin[2], y = Math.floor(t.y * 2) - origin[1]
    const fraction = Math.round(20 * t.y) - 10 * Math.floor(2 * t.y)
    const next = columns[x + size[0] * z].filter(other => other.y > t.y)
    t.ceiling = Math.min(reach, ...next.map(other => other.y - t.y - 0.08))
    const end = Math.min(y + 2 * reach, ...next.map(other => Math.floor(other.y * 2) - origin[1]))
    for (let j = y; j < end; j++) {
      const k = 4 * ((z * size[1] + j) * size[0] + x)
      pages[k] = id & 255
      pages[k + 1] = id >> 8
      pages[k + 2] = y
      pages[k + 3] = t.tier + 1 + fraction * 4
    }
  }
  return { tiles, header, layout, pages, columns }
}

// A moving parent can own completely static instance buffers. Inspect the
// whole branch before expanding it. Hidden distance groups are still needed.
function moving(o, rig) {
  const d = o.userData
  return o.isSkinnedMesh || o.morphTexture || o.morphTargetInfluences || d.dynamicMotion ||
    d.vertexMotion || d.shadowPose || d.slideOpenX !== undefined || d.slideOpenZ !== undefined ||
    d.liftOpenY !== undefined || d.slideReach !== undefined || o.instanceMatrix?.usage === T.DynamicDrawUsage ||
    rig.moving?.(o)
}

// Each accepted triangle is transformed once, shared between nearby tiles
// and stored in packed chunks to avoid millions of small JS objects.
export const stride = 13, blockSize = 65536
export function collectGeometry(scene, grid, rig, margin) {
  const { columns, header: { size, origin } } = grid
  const blocks = []
  let triangles = 0, instances = 0, excluded = 0
  const pos = new T.Vector3(), bounds = new T.Box3(), extent = new T.Vector3()
  const model = new T.Matrix4(), paint = new T.Color()
  let vertices = new Float64Array(0)

  function collect(mesh, mat) {
    const geometry = mesh.geometry, { position, color } = geometry.attributes
    if (!position || !mat.visible || mat.transparent || mat.alphaTest || !mat.depthWrite) return
    const emit = mat.isMeshBasicMaterial && !mat.toneMapped && !mat.map
    if (!emit && !mat.isMeshStandardMaterial) return
    const flag = emit ? 2 : mesh.castShadow ? 1 : 0
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    if (vertices.length < position.count * 3) vertices = new Float64Array(position.count * 3)
    const index = geometry.index?.array
    const first = geometry.drawRange.start, end = Math.min(first + geometry.drawRange.count, index?.length ?? position.count)
    for (let instance = 0; instance < (mesh.isInstancedMesh ? mesh.count : 1); instance++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(instance, model)
        model.premultiply(mesh.matrixWorld)
      } else model.copy(mesh.matrixWorld)
      bounds.copy(geometry.boundingBox).applyMatrix4(model)
      if (bounds.max.y < origin[1] / 2 - 0.08 || bounds.min.y > (origin[1] + size[1]) / 2) continue
      bounds.getSize(extent)
      // Ignore sub-texel detail, leaving the original geometry untouched.
      const { x, y, z } = extent
      if (x * y + y * z + z * x < 0.015) continue
      if (mesh.instanceColor) {
        mesh.getColorAt(instance, paint)
        paint.multiply(mat.color)
      } else paint.copy(mat.color)
      if (!emit) paint.multiplyScalar(1 - mat.metalness)
      for (let i = 0; i < position.count; i++) pos.fromBufferAttribute(position, i).applyMatrix4(model).toArray(vertices, 3 * i)
      instances++
      for (let i = first; i + 2 < end; i += 3) {
        const ia = index ? index[i] : i, ib = index ? index[i + 1] : i + 1, ic = index ? index[i + 2] : i + 2
        const ax = vertices[ia * 3], ay = vertices[ia * 3 + 1], az = vertices[ia * 3 + 2]
        const bx = vertices[ib * 3], by = vertices[ib * 3 + 1], bz = vertices[ib * 3 + 2]
        const cx = vertices[ic * 3], cy = vertices[ic * 3 + 1], cz = vertices[ic * 3 + 2]
        const nx = (by - ay) * (cz - az) - (cy - ay) * (bz - az)
        const ny = (bz - az) * (cx - ax) - (cz - az) * (bx - ax)
        const nz = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if (nx * nx + ny * ny + nz * nz < 0.000004) continue
        const y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy)
        const x0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - margin) / tileSize) - origin[0])
        const x1 = Math.min(size[0] - 1, Math.floor((Math.max(ax, bx, cx) + margin) / tileSize) - origin[0])
        const z0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - margin) / tileSize) - origin[2])
        const z1 = Math.min(size[2] - 1, Math.floor((Math.max(az, bz, cz) + margin) / tileSize) - origin[2])
        let used = false
        for (let v = z0; v <= z1; v++) for (let u = x0; u <= x1; u++) {
          for (const t of columns[v * size[0] + u]) {
            if (y1 < t.y - 0.08 || y0 > t.y + t.ceiling) continue
            t.triangles.push(triangles)
            used = true
          }
        }
        if (!used) continue
        if (triangles % blockSize === 0) blocks.push(new Float32Array(blockSize * stride))
        const block = blocks[blocks.length - 1], k = (triangles++ % blockSize) * stride
        block[k] = ax; block[k + 1] = ay; block[k + 2] = az
        block[k + 3] = bx; block[k + 4] = by; block[k + 5] = bz
        block[k + 6] = cx; block[k + 7] = cy; block[k + 8] = cz
        if (mat.vertexColors && color) {
          block[k + 9] = paint.r * (color.getX(ia) + color.getX(ib) + color.getX(ic)) / 3
          block[k + 10] = paint.g * (color.getY(ia) + color.getY(ib) + color.getY(ic)) / 3
          block[k + 11] = paint.b * (color.getZ(ia) + color.getZ(ib) + color.getZ(ic)) / 3
        } else {
          block[k + 9] = paint.r; block[k + 10] = paint.g; block[k + 11] = paint.b
        }
        block[k + 12] = flag
      }
    }
  }
  function visit(o) {
    if (moving(o, rig)) { excluded++; return }
    if (o.isMesh && o.layers.isEnabled(0) && !Array.isArray(o.material)) collect(o, o.material)
    for (const child of o.children) visit(child)
  }
  scene.updateMatrixWorld(true)
  visit(scene)
  return { blocks, stats: { instances, triangles, excluded } }
}
