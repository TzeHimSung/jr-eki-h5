import * as T from 'three'
import {
  Batch,
  canvas,
  contact,
  glow,
  label,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../../core/art.ts'
import { localPoint, type Pos } from '../../../../core/world.ts'
import { closedCores, lanterns, stations, type TransferGate } from './transferLayout.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import {
  drawOperatorBadge,
  umedaFaceMaterial,
  umedaHangingSign,
  type OperatorBadgeId,
} from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const pi = Math.PI,
  cream = 0xe7e5de,
  metal = 0x31363a
const nextStops = {
  M16: ['中津', '梅田', '淀屋橋'],
  Y11: ['', '西梅田', '肥後橋'],
  T20: ['中崎町', '東梅田', '南森町'],
  HS01: ['', '大阪梅田', '福島'],
  'JR-H44': ['大阪天満宮', '北新地', '新福島'],
}
function lineBoard(s: TransferGate) {
  const [prev, here, next] = nextStops[s.code]
  const map = canvas(1536, 576, (c) => {
    c.fillStyle = '#f6f3e9'
    c.fillRect(0, 0, 1536, 576)
    c.fillStyle = '#243341'
    c.fillRect(0, 0, 1536, 121)
    label(c, s.line + '    ' + s.code, 57, 63, 65, '#ffffff', 680)
    label(c, s.en, 1475, 61, 45, '#f8f2dc', 480, 'right')
    c.fillStyle = s.color
    c.fillRect(prev ? 0 : 768, 333, 1536, 23)
    for (const [i, name] of [prev, here, next].entries()) {
      if (!name) continue
      const x = 211 + 557 * i
      c.fillStyle = s.color
      c.beginPath()
      c.arc(x, 346, i === 1 ? 51 : 31, 0, 2 * pi)
      c.fill()
      c.fillStyle = '#f6f3e9'
      c.beginPath()
      c.arc(x, 346, i === 1 ? 33 : 18, 0, 2 * pi)
      c.fill()
      label(c, name, x, 237, i === 1 ? 103 : 64, '#263232', 670, 'center', 407)
    }
    c.fillStyle = '#798783'
    c.fillRect(28, 422, 1480, 3)
    label(c, 'のりかえ', 52, 501, 41, '#393f3f', 690)
    const lines =
      s.code === 'HS01'
        ? ['M16', 'T20', 'Y11', 'JR']
        : ['JR', 'HS01', 'HK01', 'M16', 'T20', 'Y11'].filter(
            (t) => t !== s.code && !(s.code === 'JR-H44' && t === 'JR'),
          )
    for (const [i, line] of lines.entries()) {
      const x = 370 + i * 260
      const op: OperatorBadgeId =
        line === 'HS01'
          ? 'HS'
          : line === 'HK01'
            ? 'HK'
            : line === 'M16' || line === 'T20' || line === 'Y11'
              ? line
              : 'JR'
      drawOperatorBadge(c, x, 500, 82, op)
    }
  })
  return new T.MeshBasicMaterial({ map })
}

function sidePanels(g: T.Group, core: (typeof closedCores)[number], print: T.Material) {
  const b = new Batch(g),
    details = new Batch(g)
  const plaster = archPlasterMat()
  const { honedMarble, paintedSteel } = jrPbr()
  const { width: w, depth: d, code } = core
  const jr = code === 'JR-H44',
    hs = code === 'HS01'
  const tile = hs ? 0xf5ede2 : jr ? 0xf5f5f0 : 0xf7f7f4
  const accent = jr ? 0x3370a8 : hs ? 0x184c88 : 0xb1353e
  // Bright white large-format ceramic wall panels (honedMarble for Hanshin warm stone)
  b.block(0, 2.19, 0, w - 0.062, 4.389, d - 0.062, tile, hs ? honedMarble : plaster)
  if (w < 1) {
    b.finish(121)
    return
  }
  // Brushed stainless corner guards tucked strictly inside the w × d collision envelope
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.block(sx * (w / 2 - 0.036), 2.19, sz * (d / 2 - 0.036), 0.056, 4.38, 0.056, 0xc8ced2, steel)
    }
  }
  wallRuns(
    [
      [-w / 2, -d / 2],
      [w / 2, -d / 2],
      [w / 2, d / 2],
      [-w / 2, d / 2],
    ],
    (x, z, yaw, len, i) => {
      const pt = (u: number, v: number) => localPoint(x, z, yaw, u, v)
      const part = (
        u: number,
        h: number,
        v: number,
        W: number,
        H: number,
        D: number,
        c: number,
        m: T.Material = solid,
        batch = b,
      ) => {
        const [X, Z] = pt(u, v)
        batch.block(X, h, Z, W, H, D, c, m, yaw)
      }
      const n = Math.max(1, Math.round(len / 1.115)),
        pitch = len / n
      part(0, 0.105, 0, len, 0.213, 0.116, 0x494949, steel)
      part(0, 3.74, 0, len, 0.203, 0.112, steelGray, steel)
      part(0, 3.607, 0.029, len, 0.051, 0.116, warm, glow)
      part(0, 3.484, 0, len, 0.072, 0.07, accent, paintedSteel)
      for (let j = 0; j < n; j++) {
        const u = pitch * (j + 0.5) - len / 2
        part(u - pitch / 2, 1.881, 0, 0.017, 3.6, 0.067, 0x878481, steel, details)
        if (j % 18 === 2 && j + 3 < n && len > 12) {
          const a = u + pitch
          part(a, 1.965, 0.049, pitch * 3 - 0.13, 1.352, 0.156, 0x353a3a, steel)
          const [x, z] = pt(a, 0.139)
          b.wall(x, 1.964, z, pitch * 3 - 0.226, 1.227, yaw, print)
          part(a, 1.217, 0.073, pitch * 3, 0.064, 0.154, steelGray, steel)
        } else if (j % 18 === 12 && j + 1 < n) {
          const a = u + pitch * 0.5
          part(a, 1.347, 0.026, 2.061, 2.681, 0.104, 0x878a88, steel)
          for (const sign of [-1, 1]) {
            part(a + sign * 0.468, 1.343, 0.086, 0.901, 2.55, 0.035, 0xc6c2b9, steel)
            part(a + sign * 0.097, 1.128, 0.133, 0.036, 0.302, 0.062, 0x5e6467, steel)
          }
          const [x, z] = pt(a, 0.112)
          b.wall(
            x,
            1.742,
            z,
            1.243,
            0.264,
            yaw,
            umedaFaceMaterial(
              { jp: '関係者以外立入禁止', en: 'Staff Only', icons: ['noEntry'], align: 'center' },
              1.243,
              0.264,
              'alert',
              'Interchange staff only',
            ),
          )
        } else if (j % 18 === 9) {
          for (let k = 0; k < 19; k++)
            part(u, 0.491 + k * 0.054, 0.029, pitch - 0.22, 0.033, 0.091, 0x777572, steel, details)
        }
      }
      const interval = hs ? 0.107 : 0.557
      if (i % 2 || jr || hs)
        for (let k = interval; k < 3.65; k += interval)
          part(0, k, 0, len * 0.999, 0.015, 0.069, 0xa29f98, steel, details)
    },
  )
  b.finish(114)
  details.finish(56)
}

function lanternColumns(g: T.Group) {
  const b = new Batch(g)
  const { honedMarble } = jrPbr()
  const paper = new T.MeshStandardMaterial({ color: 0xece1cf, emissive: 0xac8d69, roughness: 0.47 })
  for (const [x, z] of lanterns) {
    b.block(x, 1.93, z, 1.003, 3.863, 1.066, 0xffffff, honedMarble)
    for (let i = 0; i < 4; i++) {
      const yaw = (i * pi) / 2
      const pt = (a: number, c: number) => localPoint(x, z, yaw, a, c)
      const cover = i % 2 ? 0.514 : 0.546
      const [X, Z] = pt(0, cover)
      b.block(X, 1.916, Z, 1.048, 3.81, 0.066, metal, steel, yaw)
      b.block(X, 1.924, Z, 0.908, 3.41, 0.092, 0xffffff, paper, yaw)
      for (let j = -2; j <= 2; j++) {
        const [a, c] = pt(j * 0.162, cover + 0.072)
        b.block(a, 1.924, c, 0.016, 3.395, 0.021, metal, steel, yaw)
      }
      for (const h of [0.633, 0.691, 1.9, 2.4, 2.459, 3.23]) {
        const [a, c] = pt(0, cover + 0.072)
        b.block(a, h, c, 0.917, 0.024, 0.022, metal, steel, yaw)
      }
      for (const d of [-1, 1]) {
        const [a, c] = pt(d * 0.443, cover + 0.067),
          [u, v] = pt(-d * 0.443, cover + 0.067)
        b.pipe(a, 1.844, c, u, 2.78, v, 0.037, metal, steel, true)
      }
    }
    b.block(x, 0.102, z, 1.156, 0.21, 1.216, 0x565354, steel)
    b.block(x, 3.871, z, 1.195, 0.223, 1.251, 0x443f3b, steel)
    contact(b, x, 0.023, z, 2.81, 2.81)
  }
  b.finish(84)
}

export function undergroundDetails(scene: T.Scene) {
  const printed = new Map<string, T.Material>()
  const blocks = closedCores.map((core) => {
    const { site, x, z, code } = core
    const [a, c] = localPoint(site.x, site.z, site.yaw, x, z)
    const group = new T.Group()
    group.position.set(a, -6, c)
    group.rotation.y = site.yaw
    group.name = code + ' paid hall wall'
    scene.add(group)
    if (!printed.has(code)) printed.set(code, lineBoard(stations.find((s) => s.code === code)!))
    sidePanels(group, core, printed.get(code)!)
    return group
  })
  const east = new T.Group()
  east.position.y = -12
  east.name = 'Hanshin East lanterns'
  scene.add(east)
  lanternColumns(east)
  const well = new T.Group()
  well.position.y = -6
  scene.add(well)
  const signs = new Batch(well)
  for (const [x, z, angle] of [
    [144.16, 141, 0],
    [150.85, 175.7, pi],
  ]) {
    umedaHangingSign(signs, {
      x,
      y: 3.14,
      z,
      rot: angle,
      w: 5.36,
      h: 0.78,
      ceilingY: 4.21,
      theme: 'hanshin',
      front: {
        jp: '阪神電車 大阪梅田駅 東口',
        en: 'Hanshin Railway  Osaka-Umeda Sta.  East Gate',
        floor: 'B2',
        badges: ['HS'],
        icons: ['train'],
        arrow: 'down',
      },
      back: {
        theme: 'umedaExit',
        jp: 'ホワイティうめだ・御堂筋線・JR大阪駅',
        en: 'Whity Umeda / Midosuji Line / JR Osaka Sta.',
        badges: ['M16', 'JR'],
        arrow: 'up',
      },
    })
  }
  signs.finish(97)
  return (p: Pos) => {
    const below = p.y < -0.75 && p.y >= -12.2
    east.visible = well.visible = below && Math.hypot(p.x - 142, p.z - 155) < 99
    for (const g of blocks)
      g.visible = below && p.y > -11 && Math.hypot(p.x - g.position.x, p.z - g.position.z) < 161
  }
}
