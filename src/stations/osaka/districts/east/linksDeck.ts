import * as T from 'three'
import { Batch, glass, glow, label, random, steel, warm } from '../../../../core/art.ts'
import { localPoint, type Point } from '../../../../core/world.ts'
import { Shop, plaque, print, pi } from '../interiors/interiorArt.ts'
import { deckEdges, yodoBridges, linksDeck, linksEdges, tunnelSupports } from './linksLayout.ts'

const frame = 0x373738,
  nickel = 0xb7bbba
const frost = glass.clone()
frost.opacity = 0.46
const bronze = 0x756965,
  dark = 0x343235

function nearEdge(x: number, z: number) {
  if (x < 1 || x > 224 || z < -248 || z > -85.66) return
  for (const line of [linksDeck, ...yodoBridges]) {
    for (let i = 1; i < line.length; i++) {
      const [u, v] = line[i - 1],
        dx = line[i][0] - u,
        dz = line[i][1] - v
      const t = ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)
      if (t < -0.23 || t > 1.23) continue
      const d = Math.hypot(x - u - t * dx, z - v - t * dz)
      if (d >= 3.89) continue
      if (line === linksDeck && d > 3.16 && (x - u) * dz - (z - v) * dx < 0)
        return { angle: Math.atan2(dx, dz), bridge: false }
      return { angle: undefined, bridge: line !== linksDeck && i === 2 }
    }
  }
}

// Same exposed edge as Detour and the guard collision. Keep the posts
// between the silver cap and foot, not across the deck join.
export function linksRail(b: Batch, x: number, z: number, angle: number, length: number) {
  const edge = nearEdge(x, z)
  if (!edge) return false
  b.block(x, 6.022, z, 0.158, 0.238, length, frame, steel, angle)
  if (edge.bridge) {
    b.block(x, 6.867, z, 0.054, 1.514, length, 0xe1f0dd, frost, angle)
    b.block(x, 7.61, z, 0.066, 0.052, length, nickel, steel, angle)
  } else b.block(x, 6.61, z, 0.062, 0.952, length, 0xb4ced0, glass, angle)
  for (const h of [0.161, 0.913, 1.075]) b.block(x, 6 + h, z, 0.104, 0.054, length, nickel, steel, angle)
  const [a, c] = localPoint(x, z, angle, 0, -length * 0.5)
  b.block(a, 6.588, c, 0.122, 1.046, 0.077, frame, steel, angle)
  b.block(a, 6.212, c, 0.147, 0.112, 0.143, nickel, steel, angle)
  if (edge.angle !== undefined) {
    const [A, C] = localPoint(a, c, edge.angle, 0.92, 0)
    b.block(a, 7.947, c, 0.124, 1.896, 0.09, frame, steel, angle)
    b.pipe(a, 8.803, c, A, 9.042, C, 0.143, frame, steel, true)
    b.pipe(a, 8.436, c, A, 8.979, C, 0.065, nickel, steel, true)
    b.block(a, 7.166, c, 0.139, 0.19, 0.098, 0xffe0b6, glow, angle)
  }
  return true
}

function ribs(b: Batch, [x, z]: Point, [X, Z]: Point, offset: number) {
  const l = Math.hypot(X - x, Z - z),
    angle = Math.atan2(X - x, Z - z)
  const [a, c] = localPoint(x, z, angle, offset, l * 0.5)
  b.block(a, 6.022, c, 0.347, 0.022, l + 0.009, 0x787b79, steel, angle)
  for (const off of [-2, -1, 0, 1, 2]) {
    const [u, v] = localPoint(a, c, angle, 0.061 * off, 0)
    b.block(u, 6.039, v, 0.023, 0.014, l + 0.012, 0xe9e2d6, steel, angle)
  }
}

// Printed window film sits behind the curtain and is split by the actual
// mullions. These are original department graphics, not historic adverts.
function windowFilm(b: Shop) {
  const face = linksEdges.find((f) => f.y === 6 && f.length > 88 && f.z > -122)!
  const p = b.at(face)
  const pitch = face.length / Math.ceil(face.length / 1.672)
  for (const [k, start] of [6, 19, 45].entries()) {
    const u = (start + 2) * pitch - face.length * 0.5
    const artwork = print(1008, 448, (c, w, h) => {
      c.fillStyle = ['#992829', '#045c63', '#183665'][k]
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#ffffff1e' : '#0e101b18'
        c.beginPath()
        c.moveTo(0, 16 + i * 123)
        c.lineTo(w, i * 98 - 381)
        c.lineTo(w, i * 98 - 253)
        c.lineTo(0, 62 + i * 123)
        c.fill()
      }
      c.save()
      c.translate(773, 223)
      c.rotate(-0.15)
      if (k === 1) {
        c.fillStyle = '#d4b36f'
        c.fillRect(-82, -322, 164, 633)
        c.fillStyle = '#54372e'
        for (let j = -4; j <= 4; j++) c.fillRect(-67, j * 58, 134, 52)
      } else {
        c.fillStyle = '#f5ebd9'
        c.fillRect(-173, -147, 23, 293)
        c.beginPath()
        c.roundRect(-218, -126, 446, 256, 21)
        c.fill()
        c.fillRect(-105, -156, 134, 46)
        c.fillStyle = '#1e2429'
        c.fillRect(-211, -92, 432, 198)
      }
      for (const [r, color] of [
        [146, '#212936'],
        [141, '#ded5bf'],
        [136, '#544d3e'],
        [130, '#182334'],
        [118, '#192531'],
      ] as const) {
        c.beginPath()
        c.fillStyle = color
        c.arc(0, 0, r, 0, pi * 2)
        c.fill()
      }
      if (k === 1) {
        c.fillStyle = '#ffedbb'
        for (let i = 0; i < 12; i++) {
          c.fillRect(-3, 93, 6, 22)
          c.rotate(pi / 6)
        }
        c.rotate(-0.77)
        c.fillRect(-6, -102, 12, 117)
        c.rotate(1.89)
        c.fillRect(-8, -75, 16, 86)
      } else {
        for (const [r, color] of [
          [111, '#36464a'],
          [99, '#111420'],
          [85, '#124373'],
          [62, '#051727'],
        ] as const) {
          c.beginPath()
          c.fillStyle = color
          c.arc(0, 0, r, 0, pi * 2)
          c.fill()
        }
        c.fillStyle = '#a1dee5'
        c.beginPath()
        c.ellipse(48, -53, 16, 24, 0.917, 0, pi * 2)
        c.fill()
      }
      c.restore()
      label(c, k === 1 ? '腕時計' : 'カメラ・レンズ', 49, 98, 46, '#fff7d9', 730, 'left', 416)
      label(c, k === 1 ? 'WATCH' : 'CAMERA', 42, 214, 111, '#fffbf4', 920, 'left', 474)
      label(c, '2F　 ヨドバシカメラ', 52, 354, 41, '#fff3ce', 720, 'left', 417)
    })
    p.block(u, 7.62, -0.078, pitch * 4, 2.896, 0.045, dark, steel)
    p.stamp(artwork, u, 7.621, -0.049, pitch * 4, 2.858)
    p.stamp(artwork, u, 7.621, -0.104, pitch * 4, 2.858, pi)
  }
}
function entryBoards(g: T.Group) {
  const b = new Shop(g)
  windowFilm(b)
  const lintel = (jp: string, en: string) =>
    print(978, 137, (c, w, h) => {
      c.fillStyle = '#181819'
      c.fillRect(0, 0, w, h)
      label(c, 'ヨドバシカメラ', 194, 66, 52, '#f4514f', 860, 'center', 336)
      label(c, 'LINKS', 491, 67, 56, '#fff', 890, 'center', 186)
      label(c, jp, 785, 46, 54, '#fffbe3', 730, 'center', 294)
      label(c, en, 785, 104, 28, '#fffbe3', 560, 'center', 294)
    })
  const east = lintel('東入口', 'East Entrance')
  const west = print(1107, 173, (c, w, h) => {
    c.fillStyle = '#211f21'
    c.fillRect(0, 0, w, h)
    label(c, 'ヨドバシカメラ', 341, 54, 87, '#fff7e0', 930, 'center', 632)
    label(c, 'ヨドバシカメラ', 341, 54, 82, '#df4735', 910, 'center', 622)
    label(c, 'マルチメディア梅田', 866, 63, 48, '#fffbec', 740, 'center', 431)
    c.fillStyle = '#fff4d9'
    c.fillRect(156, 112, 801, 52)
    label(c, '← ホテル阪急レスパイア大阪', 439, 137, 35, '#272524', 710, 'center', 537)
    label(c, '← LINKS', 839, 137, 39, '#272524', 730, 'center', 174)
  })
  const inside = plaque('JR 大阪駅', 'Osaka Station', '#211e1d', '#fffdeb', 703, 139)
  for (const f of linksEdges) {
    if (!f.open || f.y !== 6 || f.z < -145) continue
    const p = b.at(f)
    const w = f.length - 0.105
    p.block(0, 8.857, 0, w, 1.049, 0.168, frame, steel)
    p.stamp(f.x > 112 ? east : west, 0, 8.625, 0.09, w - 0.081, 0.519)
    if (f.x < 112) {
      // Set the sign into the first return bay, not inside the clear opening.
      const jamb = b.at(linksEdges[linksEdges.indexOf(f) + 1])
      jamb.block(-0.704, 6.966, 0.041, 0.944, 1.924, 0.123, dark, steel)
      jamb.stamp(
        plaque('ホテル', '← Hotel', '#fcf6df', '#674a33', 208, 168),
        -0.704,
        7.521,
        0.109,
        0.899,
        0.719,
      )
      jamb.stamp(plaque('LINKS', '← B1F', '#242121', '#fff', 224, 154), -0.704, 6.927, 0.109, 0.899, 0.484)
    }
    p.stamp(inside, 0, 8.684, -0.092, 2.892, 0.528, pi)
    p.block(0, 8.313, 0, w, 0.031, 0.158, 0xfff9d9, glow)
    for (const s of [-1, 1]) {
      const a = s * w * 0.5
      p.block(a, 7.678, 0, 0.104, 3.37, 0.123, nickel, steel)
      p.block(a, 7.662, 0.061, 0.028, 3.199, 0.03, 0xfff0d2, glow)
    }
  }
  b.compile()
}

// The rib frames continue around the two buildings. The white fabric
// follows the original store only; its mitres share the paving tangents.
export function shelter(parent: T.Group) {
  const roof = new Batch(parent),
    fine = new Batch(parent)
  const pos: number[] = [],
    ix: number[] = []
  for (const line of [...yodoBridges, linksDeck]) {
    const perimeter = line === linksDeck
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [X, Z] = line[i]
      const l = Math.hypot(X - x, Z - z),
        a = Math.atan2(X - x, Z - z)
      const at = (u: number, v: number) => localPoint(x, z, a, u, v)
      const n = Math.ceil(l / (perimeter ? 3.55 : 2.43))
      const cover = perimeter && (i <= 19 || i >= 26)
      const half = perimeter ? 2.482 : 2.83
      if (line === yodoBridges[0] && i === 1) {
        // The first flat bays meet the Grand Front roof before the
        // silver cylinders give way to the dark arches over the road.
        const [u, v] = at(0, l * 0.5)
        roof.block(u, 9.484, v, 5.899, 0.055, l + 0.026, 0xbdcada, glass, a)
        for (let j = 0; j <= n; j++) {
          const [U, V] = at(0, (l * j) / n)
          roof.block(U, 9.353, V, 5.971, 0.173, 0.127, nickel, steel, a)
          for (const d of [-1, 1]) {
            const [x, z] = at(d * 2.683, (l * j) / n)
            fine.block(x, 9.179, z, 0.166, 0.199, 0.354, frame, steel, a)
            fine.block(x, 9.082, z, 0.131, 0.022, 0.235, 0xfff2db, glow, a)
          }
        }
        for (const d of [-1, 1]) {
          const [x, z] = at(d * 2.828, l * 0.5)
          roof.block(x, 9.242, z, 0.181, 0.237, l, nickel, steel, a)
          roof.block(x, 9.113, z, 0.074, 0.033, l, 0xffebce, glow, a)
        }
        ribs(roof, line[0], line[1], 0.83)
        continue
      }
      const edge = (k: number, t: number): [number, number, number] => {
        const phi = (k * pi) / 12
        const dx = half * Math.cos(phi)
        let [u, v] = at(dx, t * l)
        if (perimeter) {
          const off = (j: number, dim: 0 | 1) => (deckEdges[j][1][dim] - line[j][dim]) / 3.38
          u = x + t * (X - x) + dx * ((1 - t) * off(i - 1, 0) + t * off(i, 0))
          v = z + t * (Z - z) + dx * ((1 - t) * off(i - 1, 1) + t * off(i, 1))
        }
        return [u, 9.054 + Math.sin(phi) * (perimeter ? 0.91 : 1.314), v]
      }
      for (let k = 0; k < 12; k++) {
        if (cover) {
          const j = pos.length / 3
          pos.push(...edge(k, 0), ...edge(k + 1, 0), ...edge(k + 1, 1), ...edge(k, 1))
          ix.push(j, j + 1, j + 2, j, j + 2, j + 3)
        }
        if (k === 3 || k === 6 || k === 9) roof.pipe(...edge(k, 0), ...edge(k, 1), 0.086, frame, steel, true)
        for (let j = 0; j < n; j++) {
          const A = edge(k, j / n),
            B = edge(k + 1, j / n)
          fine.pipe(...A, ...B, perimeter ? 0.131 : 0.117, frame, steel, true)
          if (!perimeter) {
            A[1] -= 0.056
            B[1] -= 0.056
            fine.pipe(...A, ...B, 0.037, 0xcdc5ad, steel, true)
          }
        }
      }
      for (const k of [0, 12]) {
        const A = edge(k, 0),
          B = edge(k, 1)
        roof.pipe(...A, ...B, 0.198, frame, steel, true)
        A[1] -= 0.109
        B[1] -= 0.109
        roof.pipe(...A, ...B, 0.043, 0xffebce, glow, true)
        if (!perimeter) {
          const [u, v] = at(k ? 3.08 : -3.08, l * 0.5)
          roof.block(u, 5.681, v, 0.344, 0.753, l + 0.29, dark, steel, a)
          roof.block(u, 5.45, v, 0.383, 0.068, l + 0.29, 0xffde99, glow, a)
        }
      }
      if (perimeter) {
        if (i > 12) continue
        ribs(roof, line[i - 1], line[i], 0)
      } else {
        ribs(roof, line[i - 1], line[i], line === yodoBridges[1] ? -0.93 : 0.83)
        for (const d of [-1, 1]) {
          const [u, v] = at(d * 2.624, l * 0.5)
          fine.block(u, 6.018, v, 0.197, 0.011, l, bronze, steel, a)
          fine.block(u, 6.021, v, 0.022, 0.018, l, 0x373f41, steel, a)
        }
      }
    }
  }
  // Stainless warning studs span the approach before the path branches.
  roof.block(143.04, 6.021, -113.942, 5.317, 0.024, 0.472, bronze, steel, 0.01)
  for (let j = -31; j <= 31; j++)
    for (let k = -2; k <= 2; k++) {
      const [x, z] = localPoint(143.04, -113.942, 0.01, 0.083 * j, 0.083 * k)
      fine.block(x, 6.039, z, 0.041, 0.016, 0.041, 0xe8e6dc, steel)
    }
  ribs(roof, [188.7, -120], [187.341, -122.718], 0)
  for (const [x, z] of tunnelSupports) {
    const apron = x < 35.6
    roof.pipe(
      x,
      6,
      z,
      x,
      apron ? 9.24 : 9.16,
      z,
      apron ? 0.171 : 0.129,
      apron ? nickel : frame,
      steel,
      !apron,
    )
    roof.pipe(x, 6, z, x, 6.26, z, 0.174, nickel, steel, true)
    roof.pipe(x, 6.988, z, x, 7.092, z, 0.151, warm, glow)
  }
  const sheet = new T.BufferGeometry()
  sheet.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  sheet.setIndex(ix)
  sheet.computeVertexNormals()
  const membrane = new T.MeshStandardMaterial({
    color: 0xf7f3e5,
    emissive: 0xa59379,
    side: T.DoubleSide,
    roughness: 0.91,
  })
  const cloth = new T.Mesh(sheet, membrane)
  cloth.name = 'Yodobashi promenade membrane'
  parent.add(cloth)

  // UMEDA MEETS HEART 2026 winter fairy-light arches along the 2F A/B pedestrian bridges
  // and LINKS south promenade ribs (y = 9.05..10.35 m, cleanly > 3.0 m above the 2F deck).
  const ledPos: [number, number, number, number][] = []
  const rng = random(20261215)
  for (const [li, line] of [...yodoBridges, linksDeck].entries()) {
    const perimeter = li === 2
    for (let i = 1; i < line.length; i++) {
      if (perimeter && i > 12) continue
      if (li === 0 && i === 1) continue
      const [x, z] = line[i - 1],
        [X, Z] = line[i]
      const l = Math.hypot(X - x, Z - z),
        a = Math.atan2(X - x, Z - z)
      const at = (u: number, v: number) => localPoint(x, z, a, u, v)
      const n = Math.ceil(l / (perimeter ? 3.55 : 2.43))
      const half = perimeter ? 2.482 : 2.83
      for (let j = 0; j < n; j++) {
        if (perimeter && j % 2 === 1) continue
        const t = j / n
        for (const k of [1, 3, 5, 7, 9, 11]) {
          const phi = (k * pi) / 12
          const dx = half * Math.cos(phi)
          let [u, v] = at(dx, t * l)
          if (perimeter) {
            const off = (idx: number, dim: 0 | 1) => (deckEdges[idx][1][dim] - line[idx][dim]) / 3.38
            u = x + t * (X - x) + dx * ((1 - t) * off(i - 1, 0) + t * off(i, 0))
            v = z + t * (Z - z) + dx * ((1 - t) * off(i - 1, 1) + t * off(i, 1))
          }
          const y = 9.054 + Math.sin(phi) * (perimeter ? 0.91 : 1.314) - 0.14
          ledPos.push([u, y, v, k === 5 || k === 7 ? 1 : 0])
        }
      }
    }
  }
  const gemGeo = new T.OctahedronGeometry(0.068, 0)
  const gemMat = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const leds = new T.InstancedMesh(gemGeo, gemMat, ledPos.length)
  leds.name = 'LINKS 2F Deck Winter LEDs'
  const m4 = new T.Matrix4()
  const vec = new T.Vector3()
  const quat = new T.Quaternion()
  const scl = new T.Vector3()
  const champagne = new T.Color(0xffe6a6)
  const ivory = new T.Color(0xfff9e6)
  const heart = new T.Color(0xff7aa8)
  const col = new T.Color()
  for (let i = 0; i < ledPos.length; i++) {
    const [u, y, v, crown] = ledPos[i]
    vec.set(u, y, v)
    const s = 0.8 + rng() * 0.45
    scl.set(s, s * 1.25, s)
    m4.compose(vec, quat, scl)
    leds.setMatrixAt(i, m4)
    col.copy(crown && i % 4 === 0 ? heart : i % 3 === 0 ? ivory : champagne)
    leds.setColorAt(i, col)
  }
  leds.instanceMatrix.needsUpdate = true
  if (leds.instanceColor) leds.instanceColor.needsUpdate = true
  leds.computeBoundingSphere()
  leds.userData.drawDistance = 140
  parent.add(leds)

  roof.finish(207)
  fine.finish(91)
  entryBoards(parent)
}
