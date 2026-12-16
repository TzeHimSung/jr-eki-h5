import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import {
  Batch,
  board,
  hanging,
  glow,
  steel,
  glass,
  steelGray,
  dark,
  solid,
  warm,
  canvas,
  label,
  contact,
} from '../../core/art.ts'
import { areas, gates, fixtures, ramps, onRamp, boundary, enclosure, type Pos } from './world.ts'
import { contains, localPoint } from '../../core/world.ts'
import { clockText, tracks, trainState } from './rail.ts'

const rounded = new RoundedBoxGeometry(1, 1, 1, 1, 0.09)
function signboard(underground: boolean) {
  const map = canvas(2048, 512, () => {})
  const c = map.image.getContext('2d')!
  const material = new T.MeshBasicMaterial({ map })
  let second = -1
  function draw(time: number) {
    if (second === Math.floor(time)) return
    second = Math.floor(time)
    c.fillStyle = '#0b141c'
    c.fillRect(0, 0, 2048, 512)
    c.fillStyle = underground ? '#19485c' : '#075491'
    c.fillRect(0, 0, 2048, 102)
    label(c, '発車ご案内    Departures', 46, 51, 62, 'white')
    label(c, clockText(time), 2000, 51, 66, '#fff8ce', 650, 'right')
    const schedule = tracks
      .filter((t) => t.y < 0 === underground)
      .map((t) => ({ t, state: trainState(t, time) }))
      .sort((a, b) => a.state.departure - b.state.departure)
    for (const [i, { t, state }] of schedule.slice(0, 4).entries()) {
      const y = 151 + i * 100
      c.fillStyle = '#' + t.color.toString(16).padStart(6, '0')
      c.fillRect(14, y - 34, 21, 70)
      label(c, String(t.number), 127, y, 69, 'white', 700, 'center')
      label(c, t.line, 220, y, 52, '#f5f5ea', 500, 'left', 400)
      label(c, t.service, 650, y, 54, t.stock === 'local' ? '#64e9c7' : '#ff9e63', 700, 'left', 355)
      label(c, clockText(state.departure), 1050, y, 64, '#ffc25e')
      label(c, t.destination, 1310, y, 60, '#fff4d8', 600, 'left', 456)
      label(
        c,
        state.phase === 'stopped'
          ? '停車中'
          : state.phase === 'approach' && Math.abs(state.offset) < 480
            ? '到着'
            : '',
        1800,
        y,
        46,
        '#88eabc',
      )
      c.fillStyle = '#374148'
      c.fillRect(15, y + 49, 2020, 2)
    }
    map.needsUpdate = true
  }
  draw(0)
  return { material, draw }
}
function transferDiagram() {
  const map = canvas(1536, 768, (c) => {
    c.fillStyle = '#f6f4e8'
    c.fillRect(0, 0, 1536, 768)
    c.fillStyle = '#173753'
    c.fillRect(0, 0, 1536, 106)
    label(c, '大阪駅　のりば案内', 52, 51, 56, 'white')
    label(c, 'OSAKA    /    Platforms', 1488, 53, 43, 'white', 500, 'right')
    const routes = [
      ['1・2', '大阪環状線', '西九条・京橋', '#da483b'],
      ['3–6', 'JR神戸線・宝塚線', '三ノ宮・姫路', '#147bb0'],
      ['7–10', 'JR京都線', '新大阪・京都', '#147bb0'],
      ['11', '特急', '北陸・東海方面', '#2b507a'],
      ['21・24', 'はるか・くろしお', '関西空港・京都', '#654596'],
      ['22・23', 'おおさか東線', '放出・久宝寺', '#189383'],
    ]
    for (const [i, [n, name, dir, hue]] of routes.entries()) {
      const v = 172 + i * 104
      c.fillStyle = i % 2 ? '#edebdf' : '#faf9f4'
      c.fillRect(0, v - 51, 1536, 100)
      c.fillStyle = hue
      c.fillRect(40, v - 35, 219, 70)
      label(c, n, 149, v, 48, 'white', 700, 'center')
      label(c, name, 304, v, 48, '#263849')
      label(c, dir, 1073, v, 42, '#263849')
      c.fillRect(811, v - 6, 207, 12)
      for (const p of [827, 886, 945, 1002]) {
        c.beginPath()
        c.arc(p, v, 16, 0, Math.PI * 2)
        c.fill()
        c.beginPath()
        c.arc(p, v, 8, 0, Math.PI * 2)
        c.fillStyle = 'white'
        c.fill()
        c.fillStyle = hue
      }
    }
  })
  return new T.MeshBasicMaterial({ map })
}
function ticketGates(scene: T.Scene) {
  const diagram = transferDiagram()
  const flapGeometry = new T.BoxGeometry(0.04, 0.42, 0.51)
  const flapMaterial = new T.MeshStandardMaterial({ color: 0x1b5e95 })
  const boards = [signboard(false), signboard(true)]
  const arrow = board('↑', 'IC', '#0b2d22', '#96ffac')
  const groups = gates.map(({ x: cx, y, z: cz, sign, name, en, min, max, yaw }) => {
    const g = new T.Group(),
      b = new Batch(g)
    const low = y === 0 && areas.some((s) => s.y === 3 && contains(s, cx, cz))
    const x = 0,
      z = 0
    g.position.set(cx, 0, cz)
    g.rotation.y = yaw
    scene.add(g)
    const plates: T.Mesh[] = []
    for (let n = -4; n <= 4; n++) {
      const Z = z + n * 1.62
      contact(b, x, y, Z, 2.6, 0.86)
      b.block(x, y + 0.48, Z, 1.61, 0.95, 0.315, 0xa9b1b0, steel, 0, 0, 0, rounded)
      b.block(x, y + 0.09, Z, 1.64, 0.18, 0.33, 0x24292a)
      b.block(x, y + 0.98, Z, 1.66, 0.16, 0.345, 0x135283, solid, 0, 0, 0, rounded)
      for (const d of [-1, 1]) {
        b.block(x + d * 0.61, y + 1.074, Z, 0.27, 0.045, 0.238, 0x121f26, steel)
        b.block(x + d * 0.61, y + 1.102, Z, 0.18, 0.018, 0.178, 0x63c0f1, glow)
        b.block(x + d * 0.81, y + 0.84, Z, 0.05, 0.17, 0.23, 0x102e2a)
        b.wall(x + d * 0.84, y + 0.83, Z, 0.213, 0.15, (d * Math.PI) / 2, arrow)
        b.block(x + d * 0.822, y + 0.55, Z, 0.03, 0.09, 0.21, 0x19191c)
        b.block(x + d * 0.825, y + 0.59, Z, 0.04, 0.016, 0.2, 0xffac22, glow)
        b.block(x + d * 0.3, y + 0.99, Z, 0.06, 0.18, 0.36, 0x91c97e, glow)
        if ((n === 4 && d === 1) || (n === -4 && d === -1)) continue
        const flap = new T.Mesh(flapGeometry, flapMaterial)
        flap.userData.lane = Z + d * 0.81
        flap.userData.side = d
        flap.position.set(x, y + 0.68, Z + d * 0.42)
        g.add(flap)
        plates.push(flap)
      }
    }
    for (const s of [-1, 1]) {
      const rot = (s * Math.PI) / 2
      b.wall(
        x + s * 0.375,
        y + (low ? 2.473 : 3.05),
        z,
        7.4,
        low ? 0.564 : 1.32,
        rot,
        board('JR  ' + name, 'Osaka Station   /   ' + en, '#05508b', '#ffffff'),
      )
      for (const d of [-1, 1]) {
        b.wall(
          x + s * 0.385,
          y + (low ? 2.477 : 3.01),
          z + d * 11.2,
          7.16,
          low ? 0.554 : 1.78,
          rot,
          boards[Number(y < 0)].material,
        )
        b.block(x + s * 0.24, y + (low ? 2.472 : 3), z + d * 11.2, 0.18, low ? 0.684 : 1.98, 7.43, 0x15212a)
      }
    }
    b.block(x, y + (low ? 2.472 : 3), z, 0.7, low ? 0.682 : 1.57, 15.04, 0x103355)
    const bottom = min,
      top = max
    for (const [a, end] of [
      [bottom, z - 6.52],
      [z + 6.52, top],
    ]) {
      const roof =
        low ||
        (y === 0 && areas.some((m) => m.y === 3 && contains(m, ...localPoint(cx, cz, yaw, x, (a + end) / 2))))
          ? 2.79
          : 4
      b.block(x, y + roof / 2, (a + end) / 2, 0.18, roof, end - a, 0xc0c5c2, glass)
      for (let k = a; k < end; k += 1.58) b.block(x, y + roof / 2, k, 0.16, roof, 0.08, 0x606665, steel)
      b.block(x, y + 0.14, (a + end) / 2, 0.26, 0.28, end - a, 0x808789, steel)
      b.block(x, y + 1.28, (a + end) / 2, 0.21, 0.098, end - a, 0x12579a)
    }
    // Ticket machine bank and a staffed service window at either end of the gate line.
    for (const d of [-1, 1]) {
      const Z = z + d * 10.68
      const rot = (sign * Math.PI) / 2
      b.block(x, y + 1.07, Z, 0.46, 2.13, 7.3, d < 0 ? 0x385347 : 0x32424d)
      b.wall(
        x + sign * 0.267,
        y + 1.89,
        Z,
        6.95,
        0.5,
        rot,
        d < 0
          ? board('みどりの券売機', 'Tickets', '#127542')
          : board('ご案内  ・  精算', 'Information   /   Fare Adjustment'),
      )
      const panel = Z + d * 6.38
      b.block(x, y + 1.8, panel, 0.34, 2.35, 4.41, 0x46525d, steel)
      b.wall(x + sign * 0.18, y + 1.8, panel, 4.19, 2.1, rot, diagram)
      b.block(x, y + 3, panel, 0.43, 0.063, 4.52, warm, glow)
      b.block(x + sign * 0.22, y + 1.14, panel + d * 2.5, 0.23, 1.06, 0.49, 0xb23124)
      b.wall(x + sign * 0.35, y + 1.39, panel + d * 2.5, 0.45, 0.17, rot, board('消火器', '', '#b52223'))
      if (d > 0) {
        const counter = Z - 1.35
        b.block(x + sign * 0.27, y + 1.26, counter, 0.089, 0.9, 3.84, 0xc9e0e1, glow)
        b.block(x + sign * 0.29, y + 0.44, counter, 0.25, 0.87, 3.88, 0x2e5f77, steel)
        b.block(x + sign * 0.46, y + 0.9, counter, 0.46, 0.08, 4.05, 0xf1edd8)
        for (const offset of [-1.93, 0, 1.93])
          b.block(x + sign * 0.42, y + 1.31, counter + offset, 0.078, 0.86, 0.066, 0x586369, steel)
        for (const offset of [-1, 1]) {
          const k = counter + offset
          b.block(x + sign * 0.38, y + 1.04, k, 0.14, 0.26, 0.37, dark)
          b.block(x + sign * 0.48, y + 1.42, k, 0.036, 0.55, 1.85, 0x77b1b9, glass)
          b.wall(
            x + sign * 0.512,
            y + 1.53,
            k,
            0.41,
            0.17,
            rot,
            board(offset < 0 ? '案内' : '精算', '', '#065688'),
          )
          b.block(x + sign * 0.59, y + 0.99, k - 0.43, 0.12, 0.113, 0.126, 0x116449)
        }
      }
      for (let k = d > 0 ? 1 : -2; k <= 2; k++) {
        const v = Z + 1.29 * k
        b.block(x + sign * 0.24, y + 0.7, v, 0.29, 1.42, 1.23, 0xc7c9c3, steel)
        b.block(x + sign * 0.4, y + 1.19, v, 0.055, 0.52, 0.79, 0x161f26)
        b.block(x + sign * 0.433, y + 1.19, v, 0.018, 0.41, 0.67, 0xb2ecdd, glow)
        for (let j = 0; j < 3; j++)
          b.block(x + sign * 0.456, y + 1.21 - j * 0.084, v, 0.012, 0.034, 0.51, 0x336687)
        b.block(x + sign * 0.45, y + 0.8, v, 0.16, 0.099, 1.08, 0x678586, steel)
        b.block(x + sign * 0.39, y + 0.54, v, 0.1, 0.16, 0.59, 0x272d2f)
        b.block(x + sign * 0.47, y + 0.71, v + 0.32, 0.15, 0.076, 0.23, 0xfba532)
      }
    }
    b.finish()
    return { x: cx, y, z: cz, g, plates, yaw }
  })
  return (time: number, p: Pos) => {
    boards.forEach((b) => b.draw(time))
    for (const { g, x, y, z, plates, yaw } of groups) {
      g.visible = Math.abs(y - p.y) < 8 && Math.hypot(p.x - x, p.z - z) < 118
      if (!g.visible) continue
      const [u, v] = localPoint(0, 0, -yaw, p.x - x, p.z - z)
      for (const plate of plates) {
        const { lane, side } = plate.userData
        const distance = Math.hypot(u, (v - lane) * 1.4)
        const open = 1 - T.MathUtils.smoothstep(distance, 1.5, 3.3)
        plate.scale.z = 1 - open * 0.96
        plate.position.z = lane - side * (0.39 + 0.25 * open)
      }
    }
  }
}

function tactile(b: Batch, y: number, x: number, z: number, X: number, Z: number) {
  const length = Math.hypot(X - x, Z - z),
    a = Math.atan2(X - x, Z - z)
  b.block((x + X) / 2, y + 0.019, (z + Z) / 2, 0.352, 0.024, length, 0xe1a629, solid, a)
  for (const n of [-2, -1, 0, 1, 2]) {
    b.block(
      (x + X) / 2 + n * 0.065 * Math.cos(a),
      y + 0.037,
      (z + Z) / 2 - n * 0.065 * Math.sin(a),
      0.026,
      0.012,
      length,
      0xfeda56,
      solid,
      a,
    )
  }
}
export function halls(scene: T.Scene) {
  const tick = ticketGates(scene)
  const groups: { group: T.Group; x: number; y: number; z: number; r: number }[] = []
  const mezzanine = areas.filter((a) => a.y === 3)
  for (const a of areas) {
    if (!['paid', 'hall', 'underground'].includes(a.style)) continue
    const { y } = a,
      cx = (a.x0 + a.x1) / 2,
      cz = (a.z0 + a.z1) / 2,
      w = a.x1 - a.x0,
      d = a.z1 - a.z0
    const g = new T.Group(),
      b = new Batch(g)
    groups.push({ group: g, x: cx, y, z: cz, r: Math.hypot(w, d) / 2 })
    scene.add(g)
    const H = enclosure(a)!.height
    const top = y + H
    boundary(a, (x, z, X, Z, angle) => {
      const length = Math.hypot(x - X, z - Z),
        midX = (x + X) / 2,
        midZ = (z + Z) / 2
      b.block(
        midX,
        y + H / 2,
        midZ,
        length,
        H,
        0.14,
        y < 0 ? 0xe9e4d6 : 0x8cbdca,
        y < 0 ? solid : glass,
        angle,
      )
      for (const off of [0.11, 1.26, H - 0.15])
        b.block(midX, y + off, midZ, length, 0.13, 0.19, steelGray, steel, angle)
      for (let j = 0; j < length; j += 2.4)
        b.block(
          x + ((X - x) * j) / length,
          y + H / 2,
          z + ((Z - z) * j) / length,
          0.09,
          H,
          0.16,
          dark,
          steel,
          angle,
        )
    })
    // Modular soffit leaves the headroom over every flight completely open.
    const roof = new T.Group()
    g.add(roof)
    const lights = new Batch(roof)
    roof.position.set(cx, 0, cz)
    const [first, next, other] = a.ring ?? []
    const width = a.ring ? Math.hypot(next[0] - first[0], next[1] - first[1]) : w
    const depth = a.ring ? Math.hypot(other[0] - next[0], other[1] - next[1]) : d
    if (a.ring) roof.rotation.y = Math.atan2(first[1] - next[1], next[0] - first[0])
    const nx = Math.ceil(width / 3),
      nz = Math.ceil(depth / 4),
      sx = width / nx,
      sz = depth / nz
    if (!enclosure(a)!.atrium)
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++) {
          const x = -width / 2 + (i + 0.5) * sx,
            z = -depth / 2 + (j + 0.5) * sz
          const [u, v] = localPoint(cx, cz, roof.rotation.y, x, z)
          if (ramps.some((r) => r.from.y <= y && r.to.y > y && onRamp(r, u, v, 2.02))) continue
          if (y === 0 && mezzanine.some((a) => contains(a, u, v, 2.1))) continue
          if (y === 0 && Math.abs(u + 3.75) < 21 && v < -56) continue
          lights.block(x, top, z, sx - 0.012, 0.106, sz - 0.016, y < 0 ? 0xe9e5d8 : 0xd4d5ce)
          for (let k = 0; k < 3; k++)
            lights.block(x + sx * (k / 3 - 0.5), top - 0.073, z, 0.028, 0.048, sz, 0x717576, steel)
          if (i % 2 === 0) {
            lights.block(x, top - 0.11, z, 0.51, 0.13, sz - 0.16, 0x384249, steel)
            for (const o of [-0.123, 0.123])
              lights.block(x + o, top - 0.188, z, 0.156, 0.03, sz - 0.41, y < 0 ? 0xfff3de : 0xf6faff, glow)
          } else if (j % 3 === 1) {
            lights.block(x, top - 0.078, z, 1.21, 0.058, 0.69, 0x64676b)
            for (let k = 0; k < 10; k++)
              lights.block(x, top - 0.11, z - 0.288 + k * 0.065, 1.17, 0.038, 0.022, 0xb7bdbd, steel)
            lights.dot(x, top - 0.11, z + 1, 0.17, 0.12, 0.17, 0xfaf8e8)
          }
        }
    lights.finish(54)
    if (a.style === 'hall' && w >= 15 && d >= 40) {
      const px =
        a.x0 === -17
          ? -3
          : a.x0 === 108
            ? 120
            : a.x0 === -82
              ? -56
              : a.x0 === -150
                ? -132
                : a.x0 === -232
                  ? -211.76
                  : cx + 1.8
      tactile(b, y, px, a.z0, px, a.z1)
    }
    b.finish()
  }
  const b = new Batch(scene)
  for (const f of fixtures.filter((f) => f.y === 0 && f.x1 - f.x0 === 1)) {
    const x = f.x0 + 0.5,
      z = f.z0 + 0.5
    const top = mezzanine.some((a) => contains(a, x, z, 0.54)) ? 2.84 : 4
    b.block(x, top / 2, z, 0.96, top, 0.96, 0xcfcfc8, steel)
    for (const h of [0.12, 0.34, 1.32, 2.87, 3.62])
      if (h < top) b.block(x, h, z, 1, 0.042, 1, 0x5c666c, steel)
    b.block(x, 1.77, z, 1, 0.21, 1, 0x175995)
    for (const sign of [-1, 1]) {
      b.wall(
        x,
        2.16,
        z + sign * 0.502,
        0.9,
        0.48,
        sign === 1 ? 0 : Math.PI,
        board('大阪駅', 'OSAKA', '#13549a'),
      )
      b.block(x + sign * 0.488, top / 2 + 0.23, z, 0.012, top - 1.07, 0.041, warm, glow)
    }
    contact(b, x, 0, z, 3, 3)
  }
  tactile(b, 0, -3, 1, -17, 1)
  tactile(b, 0, 120, -9, 108, -9)
  tactile(b, 0, -102, 37, -102, 52)
  tactile(b, 0, -211.76, -5, -201, -5)
  tactile(b, 12, -2, -44, -2, 45)
  tactile(b, 6, -94, -87, 108, -87)
  hanging(b, -1, 3.1, -22, '中央北口 ・ ルクア', 'North Gate   /   LUCUA', '↑', 0, 5.9)
  hanging(b, -1, 3.12, 32, '中央南口 ・ 阪神電車', 'South Gate   /   Hanshin', '↑', Math.PI, 6)
  hanging(b, 0, 15.63, -58, '連絡橋口 ・ 時空の広場', 'Bridge Gate  /  5F', '↑', Math.PI, 6.4)
  hanging(b, -3, -2.25, 102, '阪神電車 ・ 地下街', 'Hanshin Railway  /  DIAMOR', '↑', Math.PI)
  hanging(b, -183, -8.46, -111, '21–24　うめきた地下口', 'Umekita Gate  /  B1', '↗')
  b.finish(92)
  return (time: number, p: Pos) => {
    tick(time, p)
    for (const { group, x, y, z, r } of groups)
      group.visible = p.y >= y - 7 && p.y <= y + 5.95 && Math.hypot(p.x - x, p.z - z) < r + 85
  }
}
