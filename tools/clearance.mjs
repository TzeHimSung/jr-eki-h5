// Node-only geometry audit for tools/routes.mjs. This is intentionally
// independent of Rapier and the polygons used to generate the route.
import { readFileSync } from 'node:fs'
import { mock } from 'node:test'
import {
  Box3,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Raycaster,
  Vector3,
  Scene,
  MeshStandardMaterial,
  Texture,
  TextureLoader,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { beltCenter, indexAt, railMargin, rampPoint, underpassHeight } from '../src/core/world.ts'
import { levels } from '../src/stations/osaka/layout.ts'

async function cameraCity(scene, road) {
  const { skyline } = await import('../src/stations/osaka/city.ts')
  const { start, places, ramps } = await import('../src/stations/osaka/world.ts')
  const files = mock.method(
    globalThis,
    'fetch',
    async (file) => new Response(readFileSync(new URL('../public/' + file, import.meta.url))),
  )
  const textures = mock.method(TextureLoader.prototype, 'loadAsync', async () => new Texture())
  try {
    const city = await skyline(scene, road, new AbortController().signal)
    // Commit the streamed city tiles near the survey before indexing.
    for (const p of [start, ...places, ...ramps.flatMap((r) => [r.from, r.to])]) city(p)
    return city
  } finally {
    textures.mock.restore()
    files.mock.restore()
  }
}

export async function createClearance({ sight = false, prepareScene } = {}) {
  const scene = new Scene()
  function section(name) {
    if (!sight) return scene
    const g = new Group()
    g.name = name
    scene.add(g)
    return g
  }
  const ctx = new Proxy(
    {},
    { get: (_, name) => (name === 'measureText' ? () => ({ width: 50 }) : () => ctx) },
  )
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
  globalThis.self = globalThis
  globalThis.createImageBitmap = async () => ({ width: 1024, height: 1024, close() {} })
  const load = mock.method(GLTFLoader.prototype, 'loadAsync', async function (name) {
    const bytes = readFileSync(new URL('../public/' + name, import.meta.url))
    return this.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '')
  })
  try {
    const data = JSON.parse(readFileSync('public/street.json', 'utf8'))
    const { preparePosters } = await import('../src/stations/osaka/posters.ts')
    preparePosters()
    const { district } = await import('../src/stations/osaka/district.ts')
    const { station } = await import('../src/stations/osaka/station.ts')
    const { landmarks } = await import('../src/stations/osaka/landmarks.ts')
    const { streets } = await import('../src/stations/osaka/street.ts')
    const { parkland } = await import('../src/stations/osaka/parkland.ts')
    const { residences } = await import('../src/stations/osaka/residences.ts')
    const { southLiftArt } = await import('../src/stations/osaka/southLiftArt.ts')
    const lift = southLiftArt(section('lift'))
    if (sight) {
      const { ground } = await import('../src/stations/osaka/environment.ts')
      ground(section('floor slabs'), new MeshStandardMaterial())
    }
    const stationView = station(section('station'))
    const districtView = district(section('district'))
    const landmarksView = landmarks(section('landmarks'))
    const road = new MeshStandardMaterial()
    const towers = sight ? await cameraCity(section('city'), road) : residences(scene)
    const street = await streets(section('streets'), data, road)
    const park = await parkland(section('park'), data)
    const display = (p) => {
      stationView(0, p)
      lift(0, p)
      districtView(0, p)
      landmarksView(0, p)
      park(0, p)
      towers(p)
      if (sight) street(0, p)
    }
    if (prepareScene) {
      scene.updateMatrixWorld(true)
      prepareScene(scene, display)
    }
    return visualProbe(scene, display)
  } finally {
    load.mock.restore()
  }
}

// For round columns the corners of the local bounding box are empty.
// Clip against the real faceted sides, including pre-rotated cylinders.
function convexFaces(geometry) {
  const { position } = geometry.attributes,
    index = geometry.index
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    faces = []
  for (let i = 0; i < index.count; i += 3) {
    a.fromBufferAttribute(position, index.getX(i))
    b.fromBufferAttribute(position, index.getX(i + 1))
    c.fromBufferAttribute(position, index.getX(i + 2))
    const plane = new Plane().setFromCoplanarPoints(a, b, c)
    if (plane.normal.lengthSq() < 0.99) continue
    if (
      !faces.some(
        (p) => p.normal.dot(plane.normal) > 0.999999 && Math.abs(p.constant - plane.constant) < 1e-5,
      )
    )
      faces.push(plane)
  }
  return faces
}

export function visualProbe(scene, applyView) {
  const doors = new Map()
  scene.traverse((o) => {
    if (o.userData.slideOpenX !== undefined) {
      doors.set(o, (o.userData.slideClosedX ?? o.position.x) - o.userData.slideOpenX)
      o.position.x = o.userData.slideOpenX
    }
  })
  scene.updateMatrixWorld(true)
  // The two audits visit different sets of meshes. Build only the index
  // needed by the calling tool rather than retaining both city-sized grids.
  let walk, eye
  function walking() {
    if (!walk) {
      for (const door of doors.keys()) {
        door.position.x = door.userData.slideOpenX
        door.updateWorldMatrix(true, true)
      }
      walk = walkProbe(scene, applyView)
    }
    return walk
  }
  return {
    scan: (u, v, trip) => walking().scan(u, v, trip),
    get hits() {
      return walking().hits
    },
    get count() {
      return walking().count
    },
    sight: (p, camera, self) => (eye ??= sightProbe(scene, applyView, doors))(p, camera, self),
  }
}

function meshOwner(o) {
  let owner = ''
  for (let group = o; group; group = group.parent) {
    if (group.name.startsWith('train-')) return
    if (!owner) owner = group.name
  }
  return owner || o.geometry.type
}

function walkProbe(scene, applyView) {
  const pieces = [],
    round = new Map()
  const minY = Math.min(...levels) + 0.4,
    maxY = Math.max(...levels) + 2
  const bounds = new Box3(),
    m = new Matrix4()
  scene.traverse((o) => {
    if (!o.isInstancedMesh || !o.count) return
    const owner = meshOwner(o)
    if (!owner) return
    const geometry = o.geometry
    if (!['BoxGeometry', 'PlaneGeometry', 'CylinderGeometry'].includes(geometry.type)) return
    if (
      geometry.type === 'CylinderGeometry' &&
      geometry.parameters.thetaLength >= Math.PI * 2 - 1e-6 &&
      !round.has(geometry)
    )
      round.set(geometry, convexFaces(geometry))
    geometry.computeBoundingBox()
    const local = geometry.boundingBox.clone()
    if (geometry.type === 'PlaneGeometry') {
      local.min.z = -0.004
      local.max.z = 0.004
    }
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m)
      m.premultiply(o.matrixWorld)
      if (!m.elements.every(Number.isFinite)) throw Error('Invalid transform: ' + owner + ' ' + i)
      if (Math.abs(m.determinant()) < 1e-9) continue
      bounds.copy(local).applyMatrix4(m)
      const { min, max } = bounds
      if (max.y < minY || min.y > maxY || Math.max(max.x - min.x, max.z - min.z) < 0.075) continue
      pieces.push({
        object: o,
        owner,
        local,
        inv: m.clone().invert(),
        x0: min.x,
        z0: min.z,
        x1: max.x,
        z1: max.z,
        y: min.y,
        top: max.y,
      })
    }
  })
  // The guide emits samples at most 54 cm apart. Query their 4 m cell,
  // then do an exact segment test in the local frame of each candidate.
  const near = indexAt(pieces, (b) => b, 0.55, 4)
  const hits = new Map(),
    start = new Vector3(),
    end = new Vector3(),
    foot = new Vector3()
  function visibleAt(object, u, v, t) {
    if (!applyView) return true
    foot.set(u.x + (v.x - u.x) * t, u.y + (v.y - u.y) * t, u.z + (v.z - u.z) * t)
    applyView(foot)
    for (let node = object; node; node = node.parent) if (!node.visible) return false
    return true
  }
  function scan(u, v, trip) {
    if (Math.hypot(v.x - u.x, v.z - u.z) > 0.55) throw Error('Oversized guide step')
    const x0 = Math.min(u.x, v.x),
      z0 = Math.min(u.z, v.z),
      x1 = Math.max(u.x, v.x),
      z1 = Math.max(u.z, v.z)
    const y0 = Math.min(u.y, v.y),
      y1 = Math.max(u.y, v.y)
    for (const box of near(u.x, u.z)) {
      if (
        box.top < y0 + 0.56 ||
        box.y > y1 + 1.59 ||
        x1 < box.x0 ||
        z1 < box.z0 ||
        x0 > box.x1 ||
        z0 > box.z1
      )
        continue
      for (const height of [0.56, 1.07, 1.59]) {
        if (box.top < y0 + height || box.y > y1 + height) continue
        start.set(u.x, u.y + height, u.z).applyMatrix4(box.inv)
        end.set(v.x, v.y + height, v.z).applyMatrix4(box.inv)
        let enter = 0,
          leave = 1
        for (const k of ['x', 'y', 'z']) {
          const delta = end[k] - start[k],
            { min, max } = box.local
          if (Math.abs(delta) < 1e-10) {
            if (start[k] < min[k] || start[k] > max[k]) {
              leave = -1
              break
            }
            continue
          }
          const a = (min[k] - start[k]) / delta,
            b = (max[k] - start[k]) / delta
          enter = Math.max(enter, Math.min(a, b))
          leave = Math.min(leave, Math.max(a, b))
          if (leave < enter) break
        }
        const planes = round.get(box.object.geometry)
        if (planes && enter <= leave)
          for (const plane of planes) {
            const a = plane.distanceToPoint(start),
              b = plane.distanceToPoint(end)
            if (a > 0 && b > 0) {
              leave = -1
              break
            }
            if (a > 0) enter = Math.max(enter, a / (a - b))
            if (b > 0) leave = Math.min(leave, a / (a - b))
          }
        if (enter <= leave) {
          // A floor transition can change visibility during a step. Check
          // both contacts and the interior, not just the starting floor.
          if (![enter, leave, (enter + leave) / 2].some((t) => visibleAt(box.object, u, v, t))) continue
          const pos = [u.x, u.y, u.z].map((a) => a.toFixed(2)).join(',')
          if (!hits.has(box)) hits.set(box, box.owner + ' ' + trip + ' at ' + pos + ' +' + height + 'm')
          break
        }
      }
    }
  }
  return { scan, hits, count: pieces.length }
}

const opaque = (m) => m.visible && !m.transparent
function sightProbe(scene, applyView, doors) {
  const cell = 4,
    pieces = [],
    box = new Box3(),
    proxy = new Mesh()
  const sliding = new Set(),
    solid = new MeshBasicMaterial({ side: DoubleSide })
  function place(o, i) {
    proxy.geometry = o.geometry
    // A lens embedded in a solid beam is a failure too, even though
    // Three normally culls the inside face. Keep actual sidedness on sheets.
    const { type, parameters } = o.geometry
    const closed =
      type === 'BoxGeometry' ||
      (type === 'CylinderGeometry' && !parameters.openEnded && parameters.thetaLength >= Math.PI * 2)
    proxy.material = closed && !Array.isArray(o.material) ? solid : o.material
    if (o.isInstancedMesh) {
      o.getMatrixAt(i, proxy.matrixWorld)
      proxy.matrixWorld.premultiply(o.matrixWorld)
    } else proxy.matrixWorld.copy(o.matrixWorld)
  }
  scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return
    const owner = meshOwner(o)
    if (!owner || !(Array.isArray(o.material) ? o.material.some(opaque) : opaque(o.material))) return
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
    let movement
    for (let a = o; a; a = a.parent)
      if (doors.has(a) || a.userData.liftOpenY !== undefined) {
        // A live camera may have already moved the leaf when this lazy
        // index is built. Bound both endpoints from its current transform.
        const rising = a.userData.liftOpenY !== undefined
        const axis = new Vector3().setFromMatrixColumn(a.parent.matrixWorld, rising ? 1 : 0)
        const delta = rising ? a.userData.liftOpenY - a.position.y : a.userData.slideOpenX - a.position.x
        const open = axis.clone().multiplyScalar(delta)
        const closed = axis.multiplyScalar(rising ? -a.position.y : delta + doors.get(a))
        movement = { lo: open.clone().min(closed), hi: open.max(closed) }
        sliding.add(o)
        break
      }
    if (o.userData.slideReach) sliding.add(o)
    for (let i = 0; i < (o.isInstancedMesh ? o.count : 1); i++) {
      place(o, i)
      box.copy(o.geometry.boundingBox).applyMatrix4(proxy.matrixWorld)
      if (o.userData.slideReach) box.expandByScalar(o.userData.slideReach * o.matrixWorld.getMaxScaleOnAxis())
      if (movement) {
        box.min.add(movement.lo)
        box.max.add(movement.hi)
      }
      const { min, max } = box
      if (box.isEmpty()) continue
      pieces.push({ o, owner, i, x0: min.x, y: min.y, z0: min.z, x1: max.x, top: max.y, z1: max.z })
    }
  })
  const near = indexAt(pieces, (b) => b, 0, cell)
  const ray = new Raycaster(),
    aim = new Vector3(),
    intersections = []
  return (p, camera, self) => {
    const eye = camera.position
    aim.set(p.x, p.y + 1.38, p.z)
    const x0 = Math.min(eye.x, p.x),
      z0 = Math.min(eye.z, p.z),
      x1 = Math.max(eye.x, p.x),
      z1 = Math.max(eye.z, p.z)
    const y0 = Math.min(eye.y, aim.y),
      y1 = Math.max(eye.y, aim.y)
    ray.far = eye.distanceTo(aim) - 0.01
    ray.set(eye, aim.sub(eye).normalize())
    const seen = new Set(),
      hits = []
    let updated = false
    // Unlike a route step, the camera boom can cross several cells.
    // Raycast just one instance at a time, not its entire Three batch.
    for (let x = Math.floor(x0 / cell) * cell; x <= x1; x += cell)
      for (let z = Math.floor(z0 / cell) * cell; z <= z1; z += cell) {
        for (const b of near(x, z)) {
          if (b.top < y0 || b.y > y1 || b.x1 < x0 || b.z1 < z0 || b.x0 > x1 || b.z0 > z1 || seen.has(b))
            continue
          seen.add(b)
          const { o, i, owner } = b
          if (!camera.layers.test(o.layers)) continue
          if (sliding.has(o)) {
            if (!updated) {
              applyView?.(p)
              updated = true
            }
            o.updateWorldMatrix(true, false)
          }
          place(o, i)
          intersections.length = 0
          proxy.raycast(ray, intersections)
          if (!intersections.length) continue
          if (!updated) {
            applyView?.(p)
            updated = true
          }
          let node = o
          while (node && node.visible && node !== self) node = node.parent
          if (node) continue
          let first
          for (const hit of intersections) {
            const m = Array.isArray(o.material) ? o.material[hit.face.materialIndex] : o.material
            if (opaque(m) && (!first || hit.distance < first.distance)) first = hit
          }
          if (first) {
            box.copy(o.geometry.boundingBox).applyMatrix4(proxy.matrixWorld)
            hits.push({
              owner,
              instance: i,
              geometry: o.geometry.type,
              distance: first.distance,
              bounds: [...box.min.toArray(), ...box.max.toArray()],
              point: first.point.toArray(),
            })
          }
        }
      }
    return hits.sort((a, b) => a.distance - b.distance)
  }
}

// A route follows a short path through a gallery and says nothing about
// shop returns or bridge edges a few metres away. Sweep each public level
// row by row, joining adjacent samples to catch even a sheet of glass.
export function gridClearance(world, audit, spacing = 0.5, levels = world.levels) {
  if (!(spacing > 0 && spacing <= 0.54)) throw Error('Invalid sample spacing')
  return levels.map((y) => {
    const rows = new Map()
    for (const s of world.surfaces) {
      if (y !== s.y) continue
      const a = Math.ceil(s.x0 / spacing),
        b = Math.floor(s.x1 / spacing)
      for (let j = Math.ceil(s.z0 / spacing); j * spacing <= s.z1; j++) {
        if (!rows.has(j)) rows.set(j, [])
        rows.get(j).push([a, b])
      }
    }
    const before = audit.hits.size
    let locations = 0,
      probes = 0,
      prior = new Map(),
      last = -Infinity
    for (const [j, ranges] of [...rows].sort(([a], [b]) => a - b)) {
      const current = new Map(),
        z = j * spacing
      let end = -Infinity
      for (const [a, b] of ranges.sort(([x], [y]) => x - y)) {
        for (let i = Math.max(end + 1, a); i <= b; i++) {
          const x = i * spacing
          if (world.walkY(x, y, z, 0.3) !== y) continue
          const p = { x, y, z },
            left = current.get(i - 1),
            above = last === j - 1 && prior.get(i)
          current.set(i, p)
          locations++
          if (left || !above) {
            audit.scan(left ?? p, p, 'free walk')
            probes++
          }
          if (above) {
            audit.scan(above, p, 'free walk')
            probes++
          }
        }
        end = Math.max(end, b)
      }
      prior = current
      last = j
    }
    return { y, locations, probes, obstructions: audit.hits.size - before }
  })
}

// Follow both sides of the treads and the flat approach at each end.
// A suspended direction board can clear the landing and still intersect
// an off-centre rider higher up the same flight.
export function inclineClearance(world, audit) {
  const before = audit.hits.size
  let locations = 0,
    probes = 0
  for (const [i, r] of world.ramps.entries()) {
    // Check the lowest legal transverse crossing under the slope as
    // well. Metal soffits can drop below the tread's nominal grade.
    const threshold = ((underpassHeight + 0.0001) * r.length) / (r.to.y - r.from.y)
    if (threshold < r.length) {
      const n = Math.ceil((2 * r.w) / 0.093)
      let last
      for (let k = 0; k <= n; k++) {
        const q = rampPoint(r, threshold, r.w * ((2 * k) / n - 1))
        q.y = r.from.y
        if (world.walkY(q.x, q.y, q.z) !== q.y) {
          last = undefined
          continue
        }
        audit.scan(last ?? q, q, 'underpass ' + i)
        locations++
        probes++
        last = q
      }
    }
    const steps = Math.ceil((r.length + 1.8) / 0.119)
    const lanes = new Set([0])
    for (const d of [-1, 1]) {
      if (r.moving) lanes.add(beltCenter(r, d))
      const limit = r.w - railMargin(r) - 0.301
      for (let lane = limit; lane > 0; lane -= 0.091) lanes.add(d * lane)
    }
    for (const u of lanes) {
      let last
      const name = 'incline ' + i + ' lateral ' + u.toFixed(3)
      for (let k = 0; k <= steps; k++) {
        const q = rampPoint(r, ((r.length + 1.8) * k) / steps - 0.9, u)
        q.y = Math.max(r.from.y, Math.min(q.y, r.to.y))
        const y = world.walkY(q.x, q.y, q.z)
        if (y === undefined || Math.abs(y - q.y) > 0.001) {
          last = undefined
          continue
        }
        q.y = y
        audit.scan(last ?? q, q, name)
        last = q
        locations++
        probes++
      }
    }
  }
  return { flights: world.ramps.length, locations, probes, obstructions: audit.hits.size - before }
}

// Slide along the exact outer limit of the walking capsule, including
// around each corner. A uniform grid can miss a sign protruding a few
// centimetres beyond its post. Shared corners are harmless to resample.
export function marginClearance(world, audit, items) {
  const before = audit.hits.size
  const radius = 0.3001
  let locations = 0,
    footprints = 0
  function visit(footprint, y) {
    footprints++
    const { x0, z0, x1, z1 } = footprint
    const ring = footprint.ring ?? [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ]
    const area = ring.reduce((a, [x, z], j) => {
      const [u, v] = ring[(j + 1) % ring.length]
      return a + x * v - u * z
    }, 0)
    function sample(x, z, last) {
      if (world.walkY(x, y, z, 0.3) !== y) return
      const p = { x, y, z }
      audit.scan(last ?? p, p, 'margin')
      locations++
      return p
    }
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length]
      const len = Math.hypot(u - x, v - z)
      if (len < 0.01) continue
      const normal = (radius * Math.sign(area)) / len,
        n = Math.ceil(len / 0.232)
      let last
      for (let j = 0; j <= n; j++)
        last = sample(
          x + ((u - x) * j) / n + (v - z) * normal,
          z + ((v - z) * j) / n - (u - x) * normal,
          last,
        )
      for (let k = 0; k < 16; k++) {
        const t = (k * Math.PI) / 8
        sample(x + radius * Math.cos(t), z + radius * Math.sin(t))
      }
    }
  }
  if (items) for (const item of items) visit(item, item.y)
  else
    world.solidLevels.forEach((list, i) => {
      for (const item of list) visit(item, world.levels[i])
    })
  return { footprints, locations, obstructions: audit.hits.size - before }
}

export function reportClearance(audit) {
  console.log({ visualBounds: audit.count, obstructions: audit.hits.size })
  if (!audit.hits.size) return
  for (const [bounds, issue] of [...audit.hits].slice(0, 70)) {
    const box = [bounds.x0, bounds.y, bounds.z0, bounds.x1, bounds.top, bounds.z1].map((a) => +a.toFixed(2))
    console.error(issue, box.join(','))
  }
  process.exitCode = 1
}
