import * as T from 'three'
import { Batch, canvas, contact, glow, label, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point } from '../../../../core/world.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { archGlass, ARCH_GLASS_COLOR } from '../../station/portalKit.ts'
import { hirameki, kitchen, ombra, plat, squareFeet } from './greenLayout.ts'
import { project } from '../../city/traffic.ts'

const rim = 0xe1d9cd,
  frame = 0x494540

// The three shells share spring lines. Sample the opposing eaves by arc
// length so that the triangular inner grid follows the fan of the roof.
function shells(parent: T.Object3D, b: Batch) {
  const pos: number[] = [],
    uv: number[] = [],
    ix: number[] = []
  const ribs = new T.MeshStandardMaterial({ metalness: 0.31, roughness: 0.45, emissive: 0x453b30 })
  const curve = (points: Point[]) => new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)))
  function span(front: Point[], back: Point[], part: number) {
    const a = curve(front),
      c = curve(back)
    const cols = part === 0 ? 24 : 16,
      rows = part === 0 ? 14 : 10
    const rowsize = cols + 1
    const grid: T.Vector3[] = []
    const start = pos.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const v = j / rows,
          u = (i + (i && i < cols && j % 2 ? 0.5 : 0)) / cols
        const p = a.getPointAt(u).lerp(c.getPointAt(u), v)
        const along = 4 * u * (1 - u),
          cross = 4 * v * (1 - v)
        if (part === 2) p.z -= 3.5 * u * u * cross
        // Rise to thirteen metres above Rohto Heart Square; the smaller
        // shells dip under the neighbouring 2F walk at its closest approach.
        const spring = 0.09 + 5.21 * cross
        if (!part) p.y = along * (9.8 + 3.2 * cross) + (1 - along) * spring
        else {
          const edge = project(hirameki, p.x, p.z).distance
          const roof = Math.min(
            4.1 + 1.2 * cross + along * (2.34 + cross * 0.44),
            4.92 + Math.max(0, edge - 3) * 0.61,
          )
          p.y = part === 1 ? T.MathUtils.lerp(spring, roof, T.MathUtils.smoothstep(u, 0, 0.21)) : roof
        }
        grid.push(p)
        pos.push(p.x, p.y, p.z)
        uv.push(u, v)
      }
    function rib(i: number, j: number, edge: boolean) {
      const a = grid[i],
        c = grid[j]
      b.pipe(
        a.x,
        a.y - 0.125,
        a.z,
        c.x,
        c.y - 0.125,
        c.z,
        edge ? 0.245 : 0.059,
        edge ? rim : 0x8f887f,
        ribs,
        !edge,
      )
      if (edge) {
        b.pipe(a.x, a.y - 0.241, a.z, c.x, c.y - 0.241, c.z, 0.026, 0xffd8a3, glow)
        // GRAND GREEN HOLIDAY 2026 warm champagne-gold starlight nodes along high main canopy arches
        if (part === 0 && a.y > 4.4 && (i + j) % 2 === 0) {
          b.dot(a.x, a.y - 0.31, a.z, 0.095, 0.095, 0.095, (i + j) % 4 === 0 ? 0xfff5d8 : 0xffcc72, glow)
        }
      }
    }
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = j * rowsize + i
        if (i) rib(k, k - 1, j === 0 || j === rows)
        if (j) rib(k, k - rowsize, i === 0 || i === cols)
        if (!j || !i) continue
        const A = k - rowsize - 1,
          B = A + 1,
          C = k - 1,
          D = k
        const faces = j % 2 ? [A, C, B, B, C, D] : [A, C, D, A, D, B]
        ix.push(...faces.map((t) => start + t))
        rib(j % 2 ? C : A, j % 2 ? B : D, false)
      }
  }
  // OSM w1314389106, 105, 103. The main arch opens onto the lawn, not
  // parallel to the station axes. The north end curls around the cafe.
  const [a, b1, c, d] = squareFeet
  const e: Point = [-145, -256.9],
    f: Point = [-140.7, -249.3]
  span([a, [-208.9, -232.7], [-193.7, -239.1], b1], [d, [-186.9, -202.3], [-174.3, -210.9], c], 0)
  span(
    [b1, [-172.5, -249], [-161.1, -255.2], [-148.1, -255.1], e],
    [c, [-154.9, -226.6], [-146.7, -239.5], f],
    1,
  )
  span(
    [e, [-139.8, -266.8], [-135.3, -275.5], [-127.9, -282]],
    [f, [-123.3, -253], [-111.7, -261.7], [-104.6, -271.1]],
    2,
  )

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  const seams = canvas(512, 512, (c) => {
    c.fillStyle = '#eeeef1'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 512; i += 32) {
      c.fillStyle = '#a09e9e'
      c.fillRect(0, i, 512, 1.8)
      c.fillStyle = '#faf8ee'
      c.fillRect(0, i + 2, 512, 2)
    }
  })
  seams.wrapS = seams.wrapT = T.RepeatWrapping
  seams.repeat.set(5.5, 3.4)
  const wash = canvas(512, 512, (c) => {
    const g = c.createRadialGradient(256, 256, 42, 256, 256, 355)
    g.addColorStop(0, '#fff4d9')
    g.addColorStop(0.47, '#efdfbe')
    g.addColorStop(0.78, '#b39478')
    g.addColorStop(1, '#513e30')
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
  })
  const top = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      map: seams,
      metalness: 0.28,
      roughness: 0.51,
      color: 0xd9dfed,
      emissive: 0x252738,
    }),
  )
  top.castShadow = true
  const lining = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      side: T.BackSide,
      color: 0xfff5ea,
      roughness: 0.85,
      emissive: 0xbca787,
      emissiveMap: wash,
    }),
  )
  parent.add(top, lining)
  for (const [x, z] of squareFeet) contact(b, x, 0.01, z, 6.8, 6.8)
  return top
}

function rig(b: Batch) {
  const cx = -191.9,
    cz = -220.5
  // Permanent circular lighting rig. Leave the presentation floor clear.
  for (const r of [4.48, 4.82]) {
    for (let i = 0; i < 36; i++) {
      const t = (Math.PI * i) / 18,
        u = (Math.PI * (i + 1)) / 18
      const x = cx + Math.cos(t) * r,
        z = cz + Math.sin(t) * r
      b.pipe(x, 9.49, z, cx + Math.cos(u) * r, 9.49, cz + Math.sin(u) * r, 0.057, frame, steel)
      if (r > 4.5) continue
      if (i % 6 === 0) b.pipe(x, 9.49, z, x, 12.65, z, 0.024, frame, steel)
      if (i % 2 === 0) {
        b.pipe(x, 9.52, z, cx + Math.cos(t) * 4.84, 9.52, cz + Math.sin(t) * 4.84, 0.06, frame, steel)
        b.block(x, 9.23, z, 0.27, 0.46, 0.24, 0x242830, jrPbr().paintedSteel, -t, 0, 0.21)
        b.pipe(x + 0.055, 8.969, z, x + 0.055, 9.002, z, 0.182, warm, glow)
        // GRAND GREEN HOLIDAY 2026 winter starlight pendant drops suspended beneath the Rohto Heart Square rig
        const dropY = 7.45 + (i % 6) * 0.22
        const px = cx + Math.cos(t) * 4.66,
          pz = cz + Math.sin(t) * 4.66
        b.pipe(px, 9.48, pz, px, dropY + 0.09, pz, 0.012, 0xcab998, steel)
        b.dot(px, dropY, pz, 0.16, 0.21, 0.16, i % 4 === 0 ? 0xfff3d4 : 0xffcf78, glow)
      }
    }
  }
}

function lettering(name: string) {
  const map = canvas(1024, 128, (c) => {
    label(c, name, 512, 64, 84, '#fffae7', 550, 'center', 956)
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.36, toneMapped: false })
}

const litOak = new T.MeshStandardMaterial({ emissive: 0x69452e, roughness: 0.56 })
const ivory = new T.MeshStandardMaterial({ emissive: 0x957e60, roughness: 0.52 })
const tiled = new T.MeshStandardMaterial({ emissive: 0x153f33, roughness: 0.25, metalness: 0.33 })

// The park-facing bar and wood-fired oven are downstairs. Upstairs the
// windows continue behind an open room with green-tiled columns.
function trattoria(b: Batch, x: number, y: number, z: number, h: number) {
  const yaw = -0.17
  const at = (u: number, v: number) => localPoint(x, z, yaw, u, v)
  for (const u of [-3.38, 3.38])
    for (const v of [-2.54, 2.54]) {
      const [a, c] = at(u, v)
      b.pipe(a, y, c, a, y + h - 0.19, c, 0.54, 0x407362, tiled)
      b.pipe(a, y + h - 0.22, c, a, y + h - 0.165, c, 1.13, 0xffdeb0, glow)
      for (let i = 0; i < 12; i++) {
        const X = a + 0.256 * Math.cos((i * Math.PI) / 6),
          Z = c + 0.256 * Math.sin((i * Math.PI) / 6)
        b.pipe(X, y, Z, X, y + h - 0.2, Z, 0.013, 0xe8d8b0, oscRetailPbr().brushedBronze)
      }
      for (let i = 1; i < 8; i++)
        b.pipe(a, y + i * 0.53, c, a, y + i * 0.53 + 0.015, c, 0.556, 0xbaaf9d, litOak)
    }
  if (y === 0) {
    const [a, c] = at(-0.69, 0.73)
    b.block(a, 1.88, c, 5.4, 3.76, 2.47, 0xd2aa7d, litOak, yaw)
    b.block(a, 0.56, c, 6.32, 1.1, 3.35, 0xb4764e, litOak, yaw)
    b.block(a, 1.15, c, 6.52, 0.117, 3.63, 0xecc698, ivory, yaw)
    const [u, v] = at(0.39, -1.04)
    b.dot(u, 1.4, v, 2.36, 1.58, 2.25, 0x306654, tiled)
    b.pipe(u, 1.11, v, u, 1.42, v, 2.34, 0x375643, tiled)
    b.pipe(u, 1.85, v, u, h - 0.16, v, 0.32, 0x94968f, steel)
    const [i, k] = at(0.39, -2.1)
    b.block(i, 1.475, k, 1.19, 0.46, 0.18, 0x38322c, jrPbr().flamedGranite, yaw)
    for (let j = -3; j <= 3; j++) {
      const [X, Z] = at(0.39 + j * 0.13, -2.21)
      b.dot(X, 1.32, Z, 0.14, 0.19 + 0.115 * Math.cos(j * 3.4), 0.09, j % 2 ? 0xff781f : 0xffbc62, glow)
    }
  } else {
    for (const u of [-1.36, 1.36])
      for (const v of [-2.4, 0, 2.4]) {
        const [a, c] = at(u, v)
        b.pipe(a, y, c, a, y + 0.74, c, 0.162, 0x865836, litOak)
        b.pipe(a, y + 0.72, c, a, y + 0.8, c, 1.16, 0xe8d2b0, ivory)
        for (const d of [-1, 1]) {
          const [X, Z] = at(u + 0.82 * d, v)
          b.pipe(X, y, Z, X, y + 0.47, Z, 0.42, 0x804532, litOak)
          b.pipe(X, y + 0.47, Z, X, y + 0.57, Z, 0.49, 0xd4b895, ivory)
        }
      }
  }
}

// Recessed counter, pendants, window benches and mullions remain visible
// through the glass; no image of a facade is used as a stand-in.
function pavilion(b: Batch, ring: Point[], name: string, levels: number, roof?: T.Mesh) {
  const center = new T.Vector2()
  for (const [x, z] of ring) center.add(new T.Vector2(x, z))
  center.divideScalar(ring.length)
  const mat = lettering(name)
  const edge = levels > 1 ? 0x28292a : 0xa29a89
  const wood = levels > 1 ? 0x795747 : 0xb48556
  const story = levels > 1 ? 4.38 : 3.74
  const ceiling = new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))))
  ceiling.rotateX(-Math.PI / 2)
  const soffit = new T.ShapeGeometry(new T.Shape(ring.map(([x, z]) => new T.Vector2(x, z))))
  soffit.rotateX(Math.PI / 2)
  const plaster = archPlasterMat()
  const glazing = archGlass()
  b.block(0, 0.07, 0, 1, 1, 1, wood, litOak, 0, 0, 0, ceiling)
  for (let floor = 0; floor < levels; floor++) {
    const y = floor * story
    // The upper west glazing recedes below the overhang to clear the
    // corner of the lift landing. Keep the ground-floor footprint intact.
    const facade: Point[] =
      floor > 0 ? ring.map(([x, z], i) => (i < 2 ? [x + 1.03, z + 0.176] : [x, z])) : ring
    b.block(0, y + story - 0.14, 0, 1, 1, 1, 0xe8d0ae, plaster, 0, 0, 0, soffit)
    b.block(
      0,
      y + story - 0.02,
      0,
      1,
      1,
      1,
      floor < levels - 1 ? wood : 0x68645d,
      floor < levels - 1 ? litOak : plaster,
      0,
      0,
      0,
      ceiling,
    )
    if (levels > 1) trattoria(b, center.x, y, center.y, story)
    else {
      b.block(center.x, y + story * 0.5, center.y, 5, story, 4.4, wood, litOak)
      b.block(center.x, y + 0.6, center.y, 6.7, 1.2, 5.8, 0x654030, litOak)
      b.block(center.x, y + 1.17, center.y, 6.76, 0.064, 5.86, 0xf6cb85, glow)
    }
    for (let i = 0; i < facade.length; i++) {
      const [x, z] = facade[i],
        [X, Z] = facade[(i + 1) % facade.length]
      const len = Math.hypot(X - x, Z - z)
      const yaw = Math.atan2(z - Z, X - x)
      const u = (x + X) / 2,
        v = (z + Z) / 2
      const side = (center.x - u) * Math.sin(yaw) + (center.y - v) * Math.cos(yaw) > 0 ? -1 : 1
      const angle = yaw + (side === -1 ? Math.PI : 0)
      const at = (s: number, d: number) => localPoint(u, v, angle, s, d)
      const n = Math.round(len / 1.95)
      b.block(u, y + 0.145, v, len, 0.29, 0.16, edge, steel, angle)
      b.block(u, y + story - 0.18, v, len, 0.36, 0.24, edge, steel, angle)
      const terrace = levels > 1 && !floor && (i === 1 || i === 2)
      if (terrace) {
        b.block(u, y + 0.574, v, len, 1.08, 0.146, 0x453934, litOak, angle)
        const [s, t] = at(0, -0.23)
        b.block(s, y + 1.067, t, len, 0.079, 0.62, 0xcbab8f, ivory, angle)
      } else b.block(u, y + story * 0.5, v, len, 0.91 * story, 0.042, ARCH_GLASS_COLOR, glazing, angle)
      const [L, R] = at(0, -0.43)
      b.block(L, y + story - 0.35, R, len - 0.5, 0.034, 0.095, 0xffcf8f, glow, angle)
      if ((i === (levels > 1 ? 1 : 0) || i === Math.floor(ring.length / 2)) && floor === levels - 1) {
        const [a, c] = at(0, 0.06)
        b.wall(a, y + story - 0.84, c, Math.min(7.2, len - 0.72), 0.91, angle, mat)
      }
      for (let j = 0; j < n; j++) {
        const s = len * (j / n - 0.5)
        const [a, c] = at(s, 0)
        b.block(a, y + story * 0.5, c, 0.064, story, 0.116, edge, steel, angle)
        if (roof) {
          const ray = new T.Raycaster(new T.Vector3(a, 14, c), new T.Vector3(0, -1, 0))
          const top = ray.intersectObject(roof)[0]?.point.y
          if (top) b.pipe(a, story - 0.05, c, a, top - 0.1, c, 0.099, edge, steel)
        }
        if (j % 2 === 0) {
          const [k, l] = at(s + (len / n) * 0.5, -1.28)
          b.pipe(k, y + 2.64, l, k, y + story, l, 0.021, frame, steel)
          b.dot(k, y + 2.58, l, 0.31, 0.28, 0.31, 0xffc67b, glow)
        }
        if (!terrace && !floor && j === Math.floor(n / 2)) {
          const [A, C] = at(s + (len / n) * 0.5, 0)
          b.block(A, y + 1.27, C, 0.05, 2.54, 0.089, edge, steel, angle)
          b.block(A, y + 2.54, C, len / n, 0.067, 0.12, edge, steel, angle)
          for (const side of [-1, 1]) {
            const [U, V] = at(s + (len / n) * 0.5 + 0.13 * side, 0.129)
            b.pipe(U, y + 0.94, V, U, y + 1.67, V, 0.035, rim, steel)
          }
        } else if (j > 0 && j < n - 1) {
          const [U, V] = at(s + (len / n) * 0.5, -0.99)
          b.block(U, y + 0.79, V, 1.4, 0.073, 0.68, wood, ivory, angle)
          b.pipe(U, y, V, U, y + 0.71, V, 0.066, frame, steel)
          for (const d of [-0.52, 0.52]) {
            const [m, p] = at(s + (len / n) * 0.5 + d, -1.62)
            b.block(m, y + 0.33, p, 0.34, 0.62, 0.38, wood, litOak, angle)
            b.block(m, y + 0.83, p, 0.36, 0.39, 0.054, edge, litOak, angle)
          }
        }
      }
    }
  }
}

export function parkRoofs(parent: T.Object3D) {
  const south = new Batch(parent)
  const roof = shells(parent, south)
  rig(south)
  pavilion(south, plat, 'PLAT UMEKITA', 1, roof)
  pavilion(south, kitchen, 'smørrebrød KITCHEN', 1, roof)
  south.finish(195)
  const north = new Batch(parent)
  pavilion(north, ombra, 'AOI NAPOLI OMBRA', 2)
  north.finish(162)
}
