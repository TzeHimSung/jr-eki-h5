import * as T from 'three'
import { Batch, board, canvas, dark, glow, hanging, label, steel, steelGray, warm } from '../../core/art.ts'
import { ramps, fareWalls, exposed, type Pos } from './world.ts'
import { platforms, tracks } from './rail.ts'
import { escalatorOf } from './midoBeltsLayout.ts'
import { bankOf } from './midoLandingLayout.ts'
import { linksRail } from './linksDeck.ts'
import { forecourtRail } from './forecourt.ts'
import { hiramekiRail } from './parkDeck.ts'
import { onHerbisTerrace } from './herbisLiftLayout.ts'
import { onHirameki } from './greenLayout.ts'
import soffits from './soffits.json' with { type: 'json' }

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
  const boards = platforms.map((p) => platformBoard(p.number))
  const layers = new Map<number, T.Group>()
  for (const y of [-12, -6, 0, 3, 6, 12]) {
    const g = new T.Group(),
      b = new Batch(g)
    scene.add(g)
    layers.set(y, g)
    for (const r of ramps) {
      const m = platforms.findIndex((p) => p.number === r.platform)
      if (m < 0 || bankOf.has(r) || escalatorOf.has(r)) continue
      const atIsland = r.from.y === y && y === platforms[m].y
      const below = r.to.y === y && y === platforms[m].y
      if (!atIsland && !below && y !== r.from.y && y !== r.to.y) continue
      const a = y === r.from.y ? r.from : r.to
      const d = a === r.from ? -1 : 1
      const angle = Math.atan2(r.dx * d, r.dz * d)
      const x = a.x + r.dx * d * 1.22,
        z = a.z + r.dz * d * 1.22
      const h = y === 3 ? 2.43 : 2.86
      const exit =
        r.to.y === -6
          ? 'うめきた地下口'
          : atIsland
            ? '連絡橋口'
            : r.to.x < -145
              ? '西口'
              : r.to.x < -80
                ? '桜橋口'
                : r.to.x < 0
                  ? '中央口 ・ エキマルシェ大阪口'
                  : '御堂筋口 ・ 南口'
      const face = atIsland || below ? board(exit, 'Exit   /   Transfer', '#f5bb3f', '#181f21') : boards[m]
      const w = y === 3 ? 2.52 : 3.7
      const faceH = y === 3 ? 0.382 : w * 0.18
      b.block(x, y + h, z, w + 0.09, faceH + 0.05, 0.15, dark, steel, angle)
      for (const side of [-1, 1]) {
        b.wall(
          x + 0.08 * r.dx * d * side,
          y + h,
          z + 0.08 * r.dz * d * side,
          w,
          faceH,
          angle + (side < 0 ? Math.PI : 0),
          face,
        )
      }
      const onPlatform = atIsland || below
      const stem = y === 3 ? 0.083 : onPlatform ? 1.571 : 1.2
      if (onPlatform) {
        // Span the stair opening to both trimmers where the centre
        // raceway has to stop at the upper deck.
        b.block(x, y + 4.606, z, w + 1.14, 0.142, 0.122, steelGray, steel, angle)
      }
      for (const s of [-1, 1])
        b.block(
          x + s * r.dz * w * 0.38,
          y + h + stem / 2 + 0.17,
          z - s * r.dx * w * 0.38,
          0.04,
          stem,
          0.04,
          steelGray,
        )
    }
    if (y === 0) {
      for (const a of fareWalls) {
        const w = a.x1 - a.x0,
          d = a.z1 - a.z0,
          x = (a.x0 + a.x1) / 2,
          z = (a.z0 + a.z1) / 2
        const yaw = w > d ? 0 : Math.PI / 2,
          len = Math.max(w, d)
        const mezz = a.x0 < -15 && a.x1 > -120
        const h = mezz ? 2.77 : 3.98
        b.block(x, h / 2, z, len, h, 0.26, 0xd8d7d2, steel, yaw)
        for (const y of [0.17, 1.08, h - 0.19]) b.block(x, y, z, len, 0.113, 0.29, 0x58636c, steel, yaw)
        for (let i = 1; i < len; i += 2)
          b.block(
            x + (w > d ? i - len / 2 : 0),
            h / 2,
            z + (d > w ? i - len / 2 : 0),
            0.026,
            h,
            0.287,
            0x81919a,
            steel,
            yaw,
          )
      }
      for (const [x, z, n, en] of [
        [-210, 30, '西口', 'West Gate'],
        [-183, -44.61, 'うめきた地下口', 'Umekita  21–24'],
        [298, -31, '阪急 大阪梅田駅', 'Hankyu Railway'],
      ] as const)
        hanging(
          b,
          x,
          3.09,
          z,
          n,
          en,
          '↑',
          0,
          5.5,
          '#ffbb32',
          x === -210 ? ['KITTE大阪', 'KITTE Osaka', '↑'] : undefined,
        )
    }
    if (y === -6) {
      const screen = galleryScreen()
      b.block(-119, -3.29, -144.86, 22.6, 3.87, 0.24, dark, steel)
      b.wall(-119, -3.29, -144.72, 22.4, 3.72, 0, screen)
      for (let i = 0; i < 22; i++) {
        const x = -141 + i * 4
        for (const z of [-135, -128]) {
          b.block(x, -1.78, z, 0.12, 0.09, 5.1, 0x45899c, steel)
          b.block(x, -1.85, z, 0.057, 0.04, 5, 0xbffff9, glow)
        }
      }
      for (const [x, z, n, en, angle] of [
        [-205, -161, '21–24  のりば', 'JR Lines', Math.PI / 2 + 0.54],
        [-100, -143, 'うめきた広場', 'Umekita Plaza', Math.PI],
        [183, 99, '東梅田  ・  ホワイティ', 'Higashi-Umeda  /  Whity', -Math.PI / 2],
        [-101, 231, '西梅田駅', 'Nishi-Umeda', 0],
        [45, 141, '阪神梅田本店', 'Hanshin Department Store', -Math.PI / 2],
      ] as const)
        hanging(b, x, -2.59, z, n, en, '↑', angle, 6.1)
    }
    if (y === -12) {
      for (let j = 0; j < 14; j++) {
        const z = -119 + j * 3.6
        for (const x of [-190.87, -175.15]) {
          b.block(x, -9.4, z, 0.12, 4.9, 0.22, 0x456977, steel)
          b.block(x, -8.06, z, 0.16, 1.04, 0.12, 0x92faff, glow)
        }
      }
      b.wall(-190.82, -9.46, -100, 10.59, 2.64, Math.PI / 2, galleryScreen())
      hanging(
        b,
        -183,
        -8.81,
        -86,
        '西口  ・  1–11 のりば',
        'West Gate   /   Platforms 1–11',
        '↗',
        Math.PI,
        6.4,
      )
    }
    if (y === 12) {
      b.block(11, 12.59, -59, 10, 1.18, 0.22, 0x636a69, steel)
      b.block(11, 13.23, -59, 10, 0.11, 0.29, 0xbdc8cb, steel)
    }
    if (y === 6) {
      for (const [x, z, n, en] of [
        [88, -85, '阪急 大阪梅田駅', 'Hankyu Railway'],
        [-95, -82, 'イノゲート大阪', 'Inogate Osaka'],
        [143.2, -101, 'ヨドバシ梅田', 'LINKS UMEDA'],
        [0, 79, '大丸梅田店', 'Daimaru   /   South Gate'],
      ] as const)
        hanging(
          b,
          x,
          9.4,
          z,
          n,
          en,
          '↑',
          z < -91 ? 0 : x > 80 ? -Math.PI / 2 : x < 0 ? Math.PI / 2 : 0,
          5.6,
          '#ffbb32',
          x === 88
            ? ['アトリウム広場', 'Atrium Plaza', '↑']
            : x === 143.2
              ? ['JR 大阪駅', 'Osaka Station', '↑']
              : undefined,
        )
    }
    if (y === 6 || y === -6 || y === 12 || y === 3) {
      const park = new Batch(g)
      if (y === -6) {
        const roofs = soffits.map((poly) => {
          const rings = poly.map((r) => r.slice(0, -1).map(([x, z]) => new T.Vector2(x, -z)))
          const roof = new T.Shape(rings[0])
          roof.holes = rings.slice(1).map((r) => new T.Path(r))
          return roof
        })
        const ceiling = new T.ShapeGeometry(roofs)
        ceiling.clearGroups()
        const m = new T.Mesh(ceiling, new T.MeshStandardMaterial({ color: 0xd3d0bc, side: T.BackSide }))
        m.rotation.x = -Math.PI / 2
        m.position.y = y + 4.3
        g.add(m)
      }
      for (const { x, z, X, Z, y: floor, h } of exposed) {
        if (floor !== y) continue
        const dx = X - x,
          dz = Z - z,
          len = Math.hypot(dx, dz),
          angle = Math.atan2(dx, dz)
        const n = Math.ceil(len / 2.65),
          pitch = len / n
        for (let j = 0; j < n; j++) {
          const t = (j + 0.5) / n,
            a = x + dx * t,
            c = z + dz * t
          if (y === 6 && a > 139 && a < 198.1 && c > 48 && c < 134) {
            forecourtRail(park, a, c, angle, pitch)
            continue
          }
          if (y === 6 && onHerbisTerrace(a, c)) continue
          if (y === 6 && linksRail(b, a, c, angle, pitch)) continue
          if (y === 6 && onHirameki(a, c)) {
            hiramekiRail(park, a, c, angle, pitch)
            continue
          }
          b.block(a, y + h / 2, c, 0.105, h, pitch, y > 0 ? 0x677a83 : 0xd5ccbf, steel, angle)
          b.block(a, y + h - 0.13, c, 0.14, 0.076, pitch, warm, glow, angle)
          b.block(a, y + 0.113, c, 0.176, 0.222, pitch, dark, steel, angle)
          b.block(a, y + h / 2, c, 0.148, h, 0.041, steelGray, steel, angle)
        }
      }
      park.finish(82)
    }
    b.finish()
  }
  return (p: Pos) => {
    for (const [y, g] of layers) g.visible = Math.abs(y - p.y) < 6.1
  }
}
