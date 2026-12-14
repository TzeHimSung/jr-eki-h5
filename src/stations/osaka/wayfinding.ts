import * as T from 'three'
import { Batch, board, canvas, dark, glow, hanging, label, steel, steelGray, warm } from '../../core/art.ts'
import { ramps, platformCenters, surfaces, walkY, type Pos } from './world.ts'
import { tracks } from './rail.ts'

function platformBoard(n: number) {
  const t = tracks.find((t) => t.number === n)!
  const next = tracks.find((t) => t.number === n + 1)
  const map = canvas(1536, 254, (c) => {
    c.fillStyle = '#131919'
    c.fillRect(0, 0, 1536, 254)
    const rows = next ? [t, next] : [t]
    for (const [i, r] of rows.entries()) {
      const x = 768 * i
      c.fillStyle = '#' + r.color.toString(16).padStart(6, '0')
      c.fillRect(x + 10, 10, 194, 234)
      label(c, String(r.number), x + 105, 126, 132, 'white', 740, 'center')
      label(c, r.line, x + 232, 58, 57, 'white', 600, 'left', 509)
      label(c, r.destination + '方面', x + 232, 133, 53, '#ffdb85', 600, 'left', 505)
      label(c, r.english, x + 232, 204, 40, '#e5edef', 450, 'left', 503)
    }
    if (!next) label(c, '特急　Limited Express', 811, 130, 51, '#eee')
  })
  return new T.MeshBasicMaterial({ map })
}
function galleryScreen() {
  const map = canvas(2048, 512, (c) => {
    const wash = c.createLinearGradient(0, 0, 1800, 400)
    wash.addColorStop(0, '#042343')
    wash.addColorStop(0.39, '#14628a')
    wash.addColorStop(1, '#4fa198')
    c.fillStyle = wash
    c.fillRect(0, 0, 2048, 512)
    for (let i = 0; i < 50; i++) {
      c.lineWidth = 1 + i * 0.05
      c.strokeStyle = i % 6 ? '#8fdac482' : '#fff4c1'
      c.beginPath()
      for (let x = 0; x <= 2050; x += 8)
        c.lineTo(
          x,
          285 + (i - 25) * 5 + Math.sin(x * 0.006 + i * 0.04) * 102 + Math.sin(x * 0.012 + i * 0.03) * 33,
        )
      c.stroke()
    }
    c.fillStyle = '#072838a6'
    c.fillRect(110, 80, 820, 354)
    label(c, '水の都、大阪。', 156, 206, 105, '#fffcde')
    label(c, 'UMEKITA   /   OSAKA', 159, 334, 62, '#b5f4f4')
  })
  return new T.MeshBasicMaterial({ map })
}
export function wayfinding(scene: T.Scene) {
  const boards = platformCenters.map((p) => platformBoard(p.number))
  const layers = new Map<number, T.Group>()
  for (const y of [-12, -6, 0, 3, 6, 12]) {
    const g = new T.Group(),
      b = new Batch(g)
    scene.add(g)
    layers.set(y, g)
    for (const r of ramps) {
      const m = platformCenters.findIndex((c) =>
        c.axis === 'x' ? c.z === r.from.z && r.dx !== 0 : c.x === r.from.x,
      )
      if (m < 0) continue
      const atIsland = r.from.y === y && y === platformCenters[m].y
      const below = r.to.y === y && y === platformCenters[m].y
      if (!atIsland && !below && y !== r.from.y && y !== r.to.y) continue
      const a = y === r.from.y ? r.from : r.to
      const d = a === r.from ? -1 : 1
      const angle = Math.atan2(r.dx * d, r.dz * d)
      const x = a.x + r.dx * d * 1.22,
        z = a.z + r.dz * d * 1.22
      const h = y === 3 ? 2.18 : 2.86
      const exit =
        r.to.y === -6
          ? 'うめきた地下口'
          : atIsland
            ? '連絡橋口'
            : r.to.x < -80
              ? '西口'
              : r.to.x < 0
                ? '桜橋口'
                : '中央口 ・ 御堂筋口'
      const face = atIsland || below ? board(exit, 'Exit   /   Transfer', '#f5bb3f', '#181f21') : boards[m]
      const w = y === 3 ? 2.52 : 3.7
      b.block(x, y + h, z, w + 0.09, w * 0.18 + 0.05, 0.15, dark, steel, angle)
      b.wall(x + 0.08 * r.dx * d, y + h, z + 0.08 * r.dz * d, w, w * 0.18, angle, face)
      for (const s of [-1, 1])
        b.block(x + s * r.dz * w * 0.38, y + h + 0.77, z - s * r.dx * w * 0.38, 0.04, 1.2, 0.04, steelGray)
    }
    if (y === 0) {
      for (const f of [0, 1]) {
        const z = f === 1 ? 46 : -46
        for (const [a, c] of [
          [-116, -80],
          [-59, -24],
          [10, 62],
        ]) {
          if (z === 46 && a === 10) continue
          for (const [x, X] of z === -46 && a === -116
            ? [
                [-116, -108],
                [-100, -80],
              ]
            : [[a, c]]) {
            b.block((x + X) / 2, 1.99, z, X - x, 3.98, 0.26, 0xd5d3c9)
            for (const h of [0.2, 1.12, 3.76]) b.block((x + X) / 2, h, z, X - x, 0.13, 0.29, 0x5a646c, steel)
            for (let i = x + 1; i < X; i += 2) b.block(i, 2, z, 0.032, 4, 0.28, 0x66737e)
          }
        }
      }
      for (const x of [-80]) {
        b.block(x, 1.96, 0, 0.29, 3.94, 92, 0xe5e3d7)
        for (const h of [0.18, 1.37, 3.78]) b.block(x, h, 0, 0.33, 0.12, 92, 0x4a545b, steel)
      }
      for (const [x, z, n, en] of [
        [-130, 30, '西口 ・ KITTE 大阪', 'West Gate   /   KITTE'],
        [-100, -30, 'うめきた地下口', 'Umekita  21–24'],
        [77, -35, '御堂筋口', 'Midosuji Gate'],
        [298, -31, '阪急 大阪梅田駅', 'Hankyu Railway'],
      ] as const)
        hanging(b, x, 3.09, z, n, en, '↑', 0, 5.5)
    }
    if (y === -6) {
      const screen = galleryScreen()
      for (const s of [-1, 1]) {
        const z = -159 + 50.9 * s
        b.block(-141, -3.29, z, 20, 3.9, 0.2, dark)
        b.wall(-141, -3.28, z - 0.125 * s, 19.8, 3.76, s > 0 ? Math.PI : 0, screen)
        for (let i = -159; i < -120; i += 1.24) b.block(i, -1.23, z - 0.3 * s, 0.08, 0.29, 0.13, warm, glow)
      }
      for (let i = 0; i < 22; i++) {
        const z = -200 + i * 4
        for (const x of [-123, -166]) {
          b.block(x, -1.24, z, 5.1, 0.115, 0.2, 0x45899c, steel)
          b.block(x, -1.32, z, 5, 0.037, 0.086, 0xbffff9, glow)
        }
      }
      for (const [x, z, n, en, angle] of [
        [-140, -153, '21–24  のりば', 'JR Lines', Math.PI / 2],
        [-100, -143, 'うめきた広場', 'Umekita Plaza', Math.PI],
        [0, 228, 'ディアモール大阪', 'DIAMOR  /  Kitashinchi', Math.PI],
        [183, 99, '東梅田  ・  ホワイティ', 'Higashi-Umeda  /  Whity', -Math.PI / 2],
        [-101, 231, '西梅田駅', 'Nishi-Umeda', 0],
        [45, 141, '阪神梅田本店', 'Hanshin Department Store', -Math.PI / 2],
      ] as const)
        hanging(b, x, -2.59, z, n, en, '↑', angle, 6.1)
    }
    if (y === -12) {
      for (let j = 0; j < 14; j++) {
        const z = -119 + j * 3.6
        for (const x of [-113.87, -97.15]) {
          b.block(x, -9.4, z, 0.12, 4.9, 0.22, 0x456977, steel)
          b.block(x, -8.06, z, 0.16, 1.04, 0.12, 0x92faff, glow)
        }
      }
      b.wall(-113.82, -9.46, -100, 10.59, 2.64, Math.PI / 2, galleryScreen())
      hanging(
        b,
        -103,
        -8.81,
        -74,
        '西口  ・  1–11 のりば',
        'West Gate   /   Platforms 1–11',
        '↗',
        Math.PI,
        6.4,
      )
    }
    if (y === 6) {
      for (const [x, z, n, en] of [
        [88, -85, '阪急 大阪梅田駅', 'Hankyu Railway'],
        [-95, -82, 'イノゲート大阪', 'Inogate Osaka'],
        [70, -113, 'ヨドバシ梅田', 'LINKS UMEDA'],
        [0, 79, '大丸梅田店', 'Daimaru   /   South Gate'],
      ] as const)
        hanging(b, x, 9.4, z, n, en, '↑', x > 80 ? -Math.PI / 2 : x < 0 ? Math.PI / 2 : 0)
    }
    if (y === 6 || y === -6) {
      for (const s of surfaces.filter((s) => s.y === y && ['subway', 'footbridge'].includes(s.style))) {
        if (y === -6) {
          const rings = s.rings.map((r) => r.slice(0, -1).map(([x, z]) => new T.Vector2(x, -z)))
          const roof = new T.Shape(rings[0])
          roof.holes = rings.slice(1).map((r) => new T.Path(r))
          const m = new T.Mesh(
            new T.ShapeGeometry(roof),
            new T.MeshStandardMaterial({ color: 0xd3d0bc, side: T.BackSide }),
          )
          m.rotation.x = -Math.PI / 2
          m.position.y = y + 4.3
          g.add(m)
        }
        // Only exposed section edges get a parapet. Never fence a walkway
        // where a clipped OSM segment joins an authored landing.
        for (const ring of s.rings)
          for (let i = 1; i < ring.length; i++) {
            const [x, z] = ring[i - 1],
              [X, Z] = ring[i]
            const len = Math.hypot(X - x, Z - z)
            if (len < 0.1) continue
            const dx = (X - x) / len,
              dz = (Z - z) / len
            const n = Math.ceil(len / 3.2)
            for (let j = 0; j < n; j++) {
              const a = x + (dx * (j + 0.5) * len) / n,
                c = z + (dz * (j + 0.5) * len) / n
              if (
                walkY(a + 0.15 * dz, y, c - 0.15 * dx, 0) != null &&
                walkY(a - 0.15 * dz, y, c + 0.15 * dx, 0) != null
              )
                continue
              const angle = Math.atan2(dx, dz),
                h = y === 6 ? 1.1 : 4.4
              b.block(a, y + h / 2, c, 0.105, h, len / n, y === 6 ? 0x677a83 : 0xd5ccbf, steel, angle)
              b.block(a, y + h - 0.13, c, 0.14, 0.076, len / n, warm, glow, angle)
              b.block(a, y + 0.113, c, 0.176, 0.222, len / n, dark, steel, angle)
              b.block(a, y + h / 2, c, 0.148, h, 0.041, steelGray, steel, angle)
            }
          }
      }
    }
    b.finish()
  }
  return (p: Pos) => {
    for (const [y, g] of layers) g.visible = Math.abs(y - p.y) < 6.1
  }
}
