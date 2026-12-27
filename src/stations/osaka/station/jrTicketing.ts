import * as T from 'three'
import { Batch, canvas, label, steel, solid, glass, glow, contact } from '../../../core/art.ts'
import type { Rect } from '../../../core/world.ts'
import { equipmentAtGate, gateMachineSlots, infoOffset, midoTicketEnds, pickupSlots } from './gateServiceLayout.ts'
import type { TicketLine } from '../signage/jrWaymarks.ts'
import { umekitaMachines, umekitaOffice, umekitaTicketWall } from './umekitaServiceLayout.ts'
import { centralTicketBanks as centralBanks, centralTicketPitch } from './centralServiceLayout.ts'
import { JR, JR_LINES, drawLineBadge, jrTicketHeader, umedaFaceMaterial, type JrLineCode } from '../signage/index.ts'

type Print = (ctx: CanvasRenderingContext2D) => void
const ink = JR.exitInk,
  ivory = 0xe8e5da,
  black = 0x272a29
function face(w: number, h: number, draw: Print) {
  return new T.MeshBasicMaterial({ map: canvas(w, h, draw), toneMapped: false })
}

function bookingScreen() {
  return face(448, 352, (c) => {
    c.fillStyle = '#daebec'
    c.fillRect(0, 0, 448, 352)
    c.fillStyle = '#106744'
    c.fillRect(0, 0, 448, 54)
    label(c, 'きっぷを選択してください', 18, 26, 26, 'white')
    const items = ['新幹線', '特急列車', '普通乗車券', 'お受け取り', '入場券', 'IC カード']
    for (const [i, s] of items.entries()) {
      const x = 12 + (i % 2) * 215,
        y = 67 + Math.floor(i / 2) * 77
      c.fillStyle = ['#134592', '#1169a9', '#225c68', '#168455', '#406994', '#2388a1'][i]
      c.fillRect(x, y, 208, 70)
      label(c, s, x + 104, y + 34, 27, 'white', 660, 'center')
    }
    label(c, 'English    简体中文    繁體中文    한국어', 223, 323, 21, ink, 630, 'center', 424)
  })
}
function routeBands() {
  return face(1512, 338, (c) => {
    c.fillStyle = '#e8eae5'
    c.fillRect(0, 0, 1512, 338)
    c.fillStyle = '#1b292e'
    c.fillRect(0, 0, 1512, 55)
    label(c, 'JR線　路線案内', 21, 27, 33, 'white')
    label(c, 'JR Lines', 1491, 28, 24, 'white', 600, 'right')
    const circle = [
      '福島',
      '野田',
      '西九条',
      '弁天町',
      '大正',
      '芦原橋',
      '今宮',
      '新今宮',
      '天王寺',
      '寺田町',
      '桃谷',
      '鶴橋',
      '玉造',
      '森ノ宮',
      '大阪城公園',
      '京橋',
      '桜ノ宮',
      '天満',
    ]
    for (const [y, tint, stations] of [
      [
        126,
        '#1574bb',
        [
          '姫路',
          '明石',
          '神戸',
          '三ノ宮',
          '芦屋',
          '尼崎',
          '塚本',
          '大阪',
          '新大阪',
          '吹田',
          '茨木',
          '高槻',
          '山崎',
          '長岡京',
          '向日町',
          '桂川',
          '西大路',
          '京都',
        ],
      ],
      [253, '#d84432', circle],
    ] as const) {
      c.fillStyle = tint
      c.fillRect(0, y - 5, 1512, 10)
      for (const [j, s] of stations.entries()) {
        const x = 46 + j * 83
        c.fillStyle = s === '大阪' ? '#c81025' : ink
        c.fillRect(x - 9, y - 9, 18, 18)
        c.fillStyle = 'white'
        c.fillRect(x - 6, y - 6, 12, 12)
        label(c, s, x, y + (j % 2 ? -33 : 33), 24, s === '大阪' ? '#c81025' : ink, 620, 'center', 106)
      }
    }
  })
}
function itinerary() {
  return face(640, 824, (c) => {
    c.fillStyle = JR.whiteBg
    c.fillRect(0, 0, 640, 824)
    c.fillStyle = JR.darkBg
    c.fillRect(0, 0, 640, 80)
    label(c, '大阪駅　のりば案内', 29, 40, 38, '#ffffff', 740)
    const rows: [string, JrLineCode, string, string][] = [
      ['1・2', 'O', '大阪環状線', 'Osaka Loop Line'],
      ['3・4', 'G', 'JR宝塚線', 'JR Takarazuka Line'],
      ['5・6', 'A', 'JR神戸線', 'JR Kobe Line'],
      ['7–10', 'A', 'JR京都線', 'JR Kyoto Line'],
      ['11', 'A', '北陸方面　サンダーバード', 'Hokuriku / Thunderbird'],
      ['21・24', 'O', 'はるか・くろしお', 'Haruka / Kuroshio'],
      ['22・23', 'F', 'おおさか東線', 'Osaka Higashi Line'],
    ]
    for (const [i, [n, code, jp, en]] of rows.entries()) {
      const y = 138 + i * 96
      const line = JR_LINES[code]
      c.fillStyle = line.bg
      c.beginPath()
      c.roundRect(24, y - 34, 128, 68, 8)
      c.fill()
      label(c, n, 88, y + 2, 34, line.fg, 780, 'center', 118)
      drawLineBadge(c, 186, y, 48, code)
      label(c, jp, 224, y - 12, 33, ink, 700, 'left', 388)
      label(c, en, 225, y + 23, 22, '#3d424b', 540, 'left', 388)
    }
    c.fillStyle = '#828579'
    c.fillRect(26, 774, 583, 2)
    label(c, 'JR 西日本　　OSAKA STATION', 26, 799, 18, ink)
  })
}

function ekiVision() {
  const panel = face(1536, 342, (c) => {
    c.fillStyle = '#f9f0cf'
    c.fillRect(0, 0, 1536, 342)
    c.fillStyle = '#254938'
    c.fillRect(0, 0, 456, 342)
    label(c, 'ÉKI MARCHÉ', 226, 105, 59, '#fff7ed', 720, 'center', 403)
    label(c, 'OSAKA', 226, 174, 34, '#fbddb1', 610, 'center')
    label(c, 'エキマルシェ大阪', 226, 257, 37, '#fff7ed', 500, 'center')
    // A seasonal house graphic, not a reproduction of a live advertisement.
    for (const [x, y, radius] of [
      [1295, 191, 205],
      [1466, 23, 112],
    ]) {
      c.fillStyle = '#184435'
      c.beginPath()
      c.arc(x, y, radius, 0, 2 * Math.PI)
      c.fill()
      for (let i = 0; i < 24; i++) {
        const phase = i * 2.39996,
          d = Math.sqrt(i) * radius * 0.176
        c.fillStyle = ['#f8d389', '#d45329', '#f2e6b6', '#75a342', '#c07e31'][i % 5]
        c.beginPath()
        c.ellipse(
          x + Math.cos(phase) * d,
          y + Math.sin(phase) * d,
          0.23 * radius,
          0.118 * radius,
          phase,
          0,
          Math.PI * 2,
        )
        c.fill()
      }
    }
    label(c, 'キッチンマルシェ', 782, 111, 64, '#95361e', 680, 'center', 529)
    label(c, 'KITCHEN MARCHÉ', 782, 196, 44, '#254938', 600, 'center')
    label(c, '大阪駅　1F', 782, 267, 32, '#254938', 540, 'center')
  })
  panel.name = 'Ekimaru Vision'
  return panel
}

export function jrTicketing() {
  const screen = bookingScreen(),
    routes = routeBands(),
    legend = itinerary()
  // Coordinates on the casework: h above finished floor, t along the wall,
  // n out into the concourse. The deeper 1F office reuses the same fittings.
  function counter(b: Batch, y: number, side: number, x: number, z: number) {
    const angle = (side * Math.PI) / 2
    function block(
      t: number,
      h: number,
      n: number,
      w: number,
      H: number,
      d: number,
      color: number,
      mat: T.Material = solid,
    ) {
      b.block(x + side * n, y + h, z - side * t, d, H, w, color, mat)
    }
    function print(t: number, h: number, n: number, w: number, H: number, material: T.Material) {
      b.wall(x + side * n, y + h, z - side * t, w, H, angle, material)
    }
    function machine(t: number, plus: boolean, collect = false) {
      block(t, 0.853, 0.316, 1.12, 1.704, 0.374, 0xbebfb6, steel)
      block(t, 0.135, 0.508, 1.092, 0.21, 0.05, 0x4a5052)
      // Recessed screen, projecting ledge, return well and reader surround.
      block(t, 1.205, 0.509, 1.075, 0.817, 0.062, collect ? 0x79ad35 : 0x303836)
      block(t - 0.089, 1.23, 0.547, 0.671, 0.526, 0.032, 0x96c6ae, steel)
      print(t - 0.089, 1.229, 0.57, 0.6, 0.472, screen)
      block(t - 0.089, 1.526, 0.55, 0.688, 0.052, 0.031, 0x139466)
      block(t, 0.856, 0.56, 1.066, 0.062, 0.221, 0x818b88, steel)
      block(t, 0.54, 0.526, 1.022, 0.507, 0.068, collect ? 0xc8d9bc : 0x4c5754)
      block(t - 0.12, 0.516, 0.571, 0.531, 0.123, 0.037, 0x111716)
      block(t - 0.12, 0.448, 0.616, 0.603, 0.032, 0.133, 0x697571, steel)
      for (const [a, h, width] of [
        [0.323, 0.685, 0.25],
        [-0.113, 0.68, 0.348],
        [0.372, 1.199, 0.178],
      ]) {
        block(t + a, h, 0.588, width, 0.085, 0.056, 0x121613)
        block(t + a, h + 0.032, 0.619, width * 0.92, 0.016, 0.012, 0x78eb90, glow)
      }
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++)
          block(t + 0.32 + i * 0.043, 1.09 - j * 0.041, 0.567, 0.037, 0.031, 0.027, 0xa6aba6, steel)
      if (plus) {
        block(t + 0.362, 1.442, 0.58, 0.21, 0.245, 0.082, black)
        block(t + 0.362, 1.442, 0.622, 0.186, 0.187, 0.02, 0x84beda, glow)
        block(t - 0.509, 1.397, 0.604, 0.059, 0.342, 0.114, 0x252426)
        for (const dy of [-1, 1]) block(t - 0.509, 1.397 + dy * 0.152, 0.626, 0.083, 0.08, 0.12, 0x1d1f21)
      }
    }
    function pair(t: number) {
      block(t, 1.91, 0.31, 1.19, 0.393, 0.51, 0xd8dbcf)
      print(
        t,
        1.91,
        0.57,
        1.146,
        0.343,
        jrTicketHeader({ jp: 'みどりの受取機', en: 'Ticket Pick-up', kind: 'pickup', worldW: 1.146, worldH: 0.343 }),
      )
      machine(t, false, true)
    }
    function bank(pass: boolean, collect = false) {
      block(0, 1.088, 0.11, 6.48, 2.175, 0.561, ivory)
      block(0, 1.915, 0.446, 6.42, 0.408, 0.216, 0x333735)
      for (const [i,t] of gateMachineSlots.entries()) {
        if (collect && i === 0) {
          pair(t)
          continue
        }
        machine(t, false)
        const title = i === gateMachineSlots.length - 1 && pass ? '定期券' : 'みどりの券売機'
        print(
          t,
          1.921,
          0.56,
          1.203,
          0.337,
          jrTicketHeader({
            jp: title,
            en: title === '定期券' ? 'Commuter Pass' : 'Reserved Seat Tickets',
            kind: title === '定期券' ? 'regular' : 'midori',
            worldW: 1.203,
            worldH: 0.337,
          }),
        )
      }
      block(0, 2.154, 0.47, 6.48, 0.053, 0.39, black, steel)
      block(0, 2.115, 0.586, 6.422, 0.031, 0.065, 0xfff8e6, glow)
    }
    function information(t: number, width: number, jp: string, en: string) {
      block(t, 0.426, 0.176, width, 0.839, 0.701, 0xacaca1, steel)
      block(t, 0.132, 0.52, width - 0.012, 0.213, 0.063, black)
      block(t, 0.859, 0.319, width, 0.077, 0.714, ivory, steel)
      block(t, 1.918, 0.103, width, 0.464, 0.535, 0x2a2c2c)
      print(
        t,
        1.917,
        0.377,
        width - 0.08,
        0.365,
        jp === 'みどりの窓口'
          ? jrTicketHeader({ jp, en, kind: 'office', worldW: width - 0.08, worldH: 0.365 })
          : umedaFaceMaterial({ jp, en, icons: ['info'], align: 'left' }, width - 0.08, 0.365, 'jrDark'),
      )
      for (const i of [-0.5, 0, 0.5])
        block(t + (width - 0.07) * i, 1.296, 0.37, 0.065, 0.852, 0.072, 0x818483, steel)
      for (const d of [-1, 1]) {
        const a = t + width * 0.25 * d
        block(a, 1.362, 0.367, width * 0.5 - 0.09, 0.612, 0.017, 0xa7c2c6, glass)
        block(a, 1.078, 0.125, 0.106, 0.366, 0.083, 0x434643, steel)
        block(a, 1.206, 0.155, 0.469, 0.263, 0.069, black)
        block(a, 1.214, 0.199, 0.414, 0.222, 0.017, 0x709aad, glow)
        block(a + 0.29, 0.946, 0.485, 0.197, 0.078, 0.184, 0x375748)
        block(a + 0.29, 0.991, 0.485, 0.148, 0.014, 0.126, 0x96ceec, glow)
      }
    }
    function chart(t: number, w: number) {
      block(t, 1.226, 0.284, w, 1.85, 0.175, 0x444a4c, steel)
      print(t, 1.226, 0.378, w - 0.104, 1.741, legend)
      block(t, 2.16, 0.384, w + 0.029, 0.035, 0.096, 0xf7f5ed, glow)
    }
    function lockers() {
      block(0, 1.088, 0.072, 6.51, 2.169, 0.524, 0x262927)
      for (let i = -5; i <= 5; i++)
        for (let n = 0; n < 3; n++) {
          const t = i * 0.564,
            h = n * 0.643 + 0.421
          block(t, h, 0.413, 0.547, 0.628, 0.191, 0x3e4441, steel)
          block(t + 0.207, h + 0.098, 0.52, 0.058, 0.157, 0.032, 0x1a1e1e)
          block(t + 0.207, h + 0.155, 0.54, 0.039, 0.025, 0.012, (i + n) % 3 ? 0x8ad78e : 0xff8048, glow)
          block(t - 0.147, h + 0.223, 0.515, 0.176, 0.061, 0.019, 0xacae9d)
        }
      print(
        0,
        2.064,
        0.529,
        2.48,
        0.214,
        umedaFaceMaterial({ jp: 'コインロッカー', en: 'Coin Lockers', icons: ['locker'] }, 2.48, 0.214, 'jrDark'),
      )
    }
    function gateMachines(side: number) {
      pair(side * pickupSlots[0])
      const t = side * pickupSlots[1]
      block(t, 1.91, 0.31, 1.19, 0.393, 0.51, 0xd8dbcf)
      print(
        t,
        1.91,
        0.57,
        1.146,
        0.343,
        jrTicketHeader({
          jp: 'みどりの券売機',
          en: 'クレジットカード専用',
          kind: 'midori',
          worldW: 1.146,
          worldH: 0.343,
        }),
      )
      machine(t, false, true)
    }
    function customBank(
      specs: readonly { jp: string; en: string; kind: 'midori' | 'pickup' | 'regular'; plus?: boolean }[],
      pitch = 1.22,
      banner?: { jp: string; en: string },
    ) {
      const span = specs.length * pitch + 0.24
      block(0, 1.088, 0.11, span, 2.175, 0.56, ivory)
      block(0, 1.915, 0.446, span - 0.06, 0.408, 0.216, 0x333735)
      for (let i = 0; i < specs.length; i++) {
        const s = specs[i]
        const t = (i - (specs.length - 1) / 2) * pitch
        const isPickup = s.kind === 'pickup'
        machine(t, !!s.plus, isPickup)
        print(
          t,
          1.921,
          0.565,
          pitch - 0.04,
          0.337,
          jrTicketHeader({
            jp: s.jp,
            en: s.en,
            kind: s.kind,
            worldW: pitch - 0.04,
            worldH: 0.337,
            name: `Central ${s.jp} ${i}`,
          }),
        )
      }
      block(0, 2.154, 0.47, span, 0.053, 0.39, black, steel)
      block(0, 2.115, 0.586, span - 0.08, 0.031, 0.065, 0xfff8e6, glow)
      if (banner) {
        block(0, 2.43, 0.28, span, 0.5, 0.36, 0x262930, steel)
        print(
          0,
          2.43,
          0.485,
          span - 0.16,
          0.42,
          umedaFaceMaterial(
            { jp: banner.jp, en: banner.en, icons: ['ticket'], align: 'center' },
            span - 0.16,
            0.42,
            'jrDark',
            `Central bank ${banner.jp}`,
          ),
        )
      }
    }
    return { block, print, machine, bank, customBank, information, chart, lockers, gateMachines }
  }

  function undergroundTickets(b: Batch, y: number) {
    const { v, w, d } = umekitaOffice
    for (const side of [-1, 1]) {
      const window = counter(b, y, side, 0, v)
      window.block(0, 0.436, 0.704, d - 0.08, 0.872, 0.36, 0x979c9d, steel)
      window.block(0, 0.895, 0.7, d - 0.04, 0.052, 0.47, black, steel)
      window.block(0, 1.612, 0.51, d - 0.16, 1.24, 0.04, 0xbad5d9, glass)
      for (const t of [-1.66, -0.61, 0.61, 1.66])
        window.block(t, 1.554, 0.53, 0.052, 1.33, 0.082, 0x686966, steel)
      window.block(0, 2.492, 0.63, d - 0.036, 0.566, 0.45, black)
      window.print(0, 2.492, 0.869, d - 0.21, 0.512,
        umedaFaceMaterial({ jp: 'ご案内', en: 'Information', icons: ['info'], align: 'center' },
          d - 0.21, 0.512, 'jrDark', 'Umekita station office'))
    }
    for (const s of [-1, 1])
      b.block(0, y + 1.387, v + s * (d / 2 - 0.068), w - 0.033, 2.77, 0.112, 0x5c6066, steel)
    b.block(0, y + 2.86, v, w, 0.148, d, 0xbcc2c0, steel)
    b.block(0, y + 2.783, v, 0.74, 0.015, d - 0.3, 0xfff9e8, glow)

    const { block, print, machine } = counter(b, y, 1, 0, umekitaTicketWall)
    block(0, 1.948, 0.105, 6.48, 3.895, 0.54, 0xc9cacc, steel)
    block(0, 3.88, 0.49, 6.52, 0.174, 0.61, black, steel)
    block(0, 3.771, 0.622, 6.44, 0.044, 0.09, 0xf9feff, glow)
    for (const t of [-1.585, 1.585]) {
      block(t, 2.97, 0.442, 3.162, 1.53, 0.148, 0x737b7b, steel)
      print(t, 2.97, 0.524, 3.102, 1.445, routes)
    }
    block(0, 0.69, 0.532, 6.44, 0.09, 0.392, black, steel)
    for (const a of umekitaMachines) {
      const { t, kind, jp, en } = a
      const info = kind === 'info'
      block(t, 1.936, 0.454, 1.17, 0.383, 0.17, info ? black : a.color, steel)
      const label = info
        ? umedaFaceMaterial({ jp, en, icons: ['info'], align: 'center' }, 1.129, 0.327, 'jrDark', 'Umekita AI Information')
        : jrTicketHeader({ jp, en, kind: kind === 'regular' ? 'regular' : 'midori', worldW: 1.129, worldH: 0.327 })
      print(t, 1.936, 0.546, 1.129, 0.327, label)
      if (info) {
        block(t, 1.219, 0.416, 1.147, 0.975, 0.105, 0x10191f, steel)
        block(t, 0.809, 0.596, 0.868, 0.134, 0.28, a.color, steel)
        for (const side of [-1, 1]) {
          block(t + side * 0.407, 1.263, 0.549, 0.085, 0.952, 0.194, a.color, steel)
          block(t + side * 0.405, 1.267, 0.656, 0.018, 0.946, 0.02, 0x668dff, glow)
          block(t + side * 0.383, 0.977, 0.693, 0.024, 0.18, 0.017, 0x997eff, glow)
        }
        print(t, 1.273, 0.51, 0.603, 0.748, umedaFaceMaterial(
          { jp: 'ご案内', en: 'AyumI', icons: ['info'], align: 'center' }, 0.603, 0.748, 'jrWhite', 'AyumI panel'))
      } else {
        machine(t, kind === 'plus')
        if (kind === 'midori')
          print(t, 1.638, 0.567, 0.872, 0.113, umedaFaceMaterial(
            { jp: '指定席・定期券', en: 'Reserved seats · Commuter Pass', align: 'center' },
            0.872, 0.113, 'jrDark', 'Umekita commuter passes'))
        for (const s of [-1, 1]) {
          block(t + s * 0.498, 1.227, 0.579, 0.034, 0.91, 0.05, a.color, glow)
        }
      }
    }
  }

  function place(b: Batch, g: TicketLine) {
    const { y, sign } = g
    if (g.id === 'umekita') {
      undergroundTickets(b, y)
      const lining = counter(b, y, sign, 0, -g.counterV)
      lining.block(0, 1.6, 0.074, 6.496, 3.2, 0.466, 0x898b89, steel)
      b.wall(-0.18, y + 1.552, -g.counterV, 4.81, 1.081, -Math.PI / 2, routes)
      return
    }
    if (g.id === 'midosuji')
      for (const end of midoTicketEnds) {
        const bank = counter(b, y, sign, 0, end - g.z)
        bank.bank(false, end > 0)
        bank.block(0, 2.666, 0.244, 6.483, 0.924, 0.336, 0x222426)
        bank.print(
          0,
          2.666,
          0.423,
          6.374,
          0.854,
          jrTicketHeader({
            jp: 'みどりの券売機',
            en: '指定席・自由席特急券　Reserved Seat Tickets',
            kind: 'midori',
            worldW: 6.374,
            worldH: 0.854,
          }),
        )
      }
    for (const d of [-1, 1]) {
      const bay = counter(b, y, sign, 0, d * g.counterV)
      const use = equipmentAtGate(g,d)
      if (use === 'tickets') bay.bank(true)
      else if (use === 'lockers') bay.lockers()
      else {
        bay.block(0, 1.076, 0.012, 6.5, 2.147, 0.351, ivory)
        const s = sign * d
        if (use === 'office') {
          bay.information(infoOffset*s, 3.9, 'ご案内', 'Information')
          if (g.id === 'central') bay.gateMachines(s)
          else bay.chart(-1.816 * s, 1.4)
        } else if (use === 'maps') {
          for (let i = -1; i <= 1; i++) bay.chart(i * 1.845, 1.388)
        }
      }
      // The paid face should show a route guide instead of the back
      // of the green vending machines.
      if (g.id === 'ekiMarche' && d === 1)
        b.wall(-sign * 0.202, y + 1.442, d * g.counterV, 4.5, 1, (-sign * Math.PI) / 2, ekiVision())
      else b.wall(-sign * 0.202, y + 1.489, d * g.counterV, 4.81, 1.081, (-sign * Math.PI) / 2, routes)
    }
  }

  // Opposite the Central Gate rather than straddling it. The counter,
  // ticket machines and Tourist Information share the original footprint.
  function office(scene: T.Object3D, a: Rect) {
    const g = new T.Group(),
      b = new Batch(g)
    g.name = 'JR Central ticket hall'
    scene.add(g)
    const x = a.x0,
      z = a.z0,
      h = 4.01,
      d = a.z1 - z,
      w = a.x1 - x
    // Recess core slightly inside north/south/east faces so stone pilasters,
    // signage lightboxes, ATM niches and locker bays stay strictly within a.x0..a.x1, a.z0..a.z1.
    const coreX0 = x + 3.61
    const coreX1 = a.x1 - 0.18
    const coreZ0 = z + 0.18
    const coreZ1 = a.z1 - 0.18
    b.block((coreX0 + coreX1) / 2, h / 2, (coreZ0 + coreZ1) / 2, coreX1 - coreX0, h, coreZ1 - coreZ0, 0xd8d3c8)
    // Architectural stone cladding, bronze plinths & warm cornice light strips on north/south/east facades
    for (const [sideZ, signZ, rot] of [
      [z + 0.09, -1, Math.PI],
      [a.z1 - 0.09, 1, 0],
    ] as const) {
      const spanW = coreX1 - coreX0
      const spanCx = (coreX0 + coreX1) / 2
      b.block(spanCx, 0.18, sideZ, spanW, 0.36, 0.14, 0x48443d, steel)
      b.block(spanCx, 3.74, sideZ, spanW, 0.44, 0.14, 0xb4a588)
      b.block(spanCx, 3.48, sideZ + signZ * 0.03, spanW - 0.4, 0.055, 0.04, 0xffecc6, glow)
      for (let px = coreX0 + 0.4; px <= coreX1 - 0.3; px += 4.5) {
        b.block(px, h / 2, sideZ, 0.34, h - 0.04, 0.16, ivory)
        b.block(px, 0.28, sideZ + signZ * 0.01, 0.38, 0.54, 0.16, 0x48443d, steel)
      }
      if (signZ > 0) {
        // South face (z = -13, facing the 22 m Central E-W concourse): JR West travel & map lightboxes
        const southSign = umedaFaceMaterial(
          { jp: 'JR大阪駅 きっぷうりば・みどりの窓口・観光案内所', en: 'JR Tickets · Midori-no-Madoguchi · Travel Service Center', icons: ['ticket', 'info'], align: 'center' },
          8.6,
          0.74,
          'jrDark',
          'Central service south fascia',
        )
        b.block(spanCx, 3.02, a.z1 - 0.05, 8.8, 0.84, 0.08, 0x262a31, steel)
        b.wall(spanCx, 3.02, a.z1 - 0.008, 8.6, 0.74, rot, southSign)
        // Center the 3 JR route/platform lightboxes cleanly inside full 4.5 m pilaster bays
        // (pilasters sit at coreX0 + 0.4 + k*4.5 -> bays centered at k=1.5, 3.5, 5.5).
        for (const [idx, k] of [1.5, 3.5, 5.5].entries()) {
          const lx = coreX0 + 0.4 + k * 4.5
          b.block(lx, 1.66, a.z1 - 0.06, 4.02, 1.68, 0.08, 0x3b4048, steel)
          b.wall(lx, 1.66, a.z1 - 0.016, 3.84, 1.48, rot, idx === 1 ? routes : legend)
        }
      } else {
        // North face (z = -43, facing Central North concourse): ATM / Foreign Exchange & Coin Locker bays
        const atmSign = umedaFaceMaterial(
          { jp: 'ATM・外貨両替・コインロッカー', en: 'ATM · Currency Exchange · Coin Lockers', icons: ['locker'], align: 'center' },
          7.6,
          0.66,
          'jrDark',
          'Central service north fascia',
        )
        b.block(spanCx - 5.2, 3.04, z + 0.05, 7.8, 0.74, 0.08, 0x262a31, steel)
        b.wall(spanCx - 5.2, 3.04, z + 0.008, 7.6, 0.66, rot, atmSign)
        for (let k = 0; k < 4; k++) {
          const ax = coreX0 + 3.2 + k * 2.1
          b.block(ax, 1.24, z + 0.1, 1.32, 2.12, 0.16, 0x2b3c4d, steel)
          b.block(ax, 1.54, z + 0.018, 0.78, 0.56, 0.02, 0xd4eef9, glow)
          b.block(ax, 0.86, z + 0.03, 0.86, 0.16, 0.06, 0x9aa3aa, steel)
        }
        // Embedded stainless coin locker bank on east half of north wall
        const lx0 = coreX0 + 15.2
        b.block(lx0 + 6.4, 1.28, z + 0.11, 12.6, 2.18, 0.15, 0x5c6268, steel)
        for (let c = 0; c < 12; c++) {
          const bx = lx0 + 0.65 + c * 1.02
          for (let r = 0; r < 4; r++) {
            b.block(bx, 0.52 + r * 0.48, z + 0.028, 0.88, 0.41, 0.03, c % 3 === 0 ? 0xc8ccd0 : 0xb5bcc2, steel)
          }
        }
      }
    }
    // East face (x = a.x1 = 46): clean stone piers & horizontal bands
    const eastX = a.x1 - 0.09
    b.block(eastX, 0.18, z + d / 2, 0.14, 0.36, d - 0.36, 0x48443d, steel)
    b.block(eastX, 3.74, z + d / 2, 0.14, 0.44, d - 0.36, 0xb4a588)
    b.block(eastX + 0.03, 3.48, z + d / 2, 0.04, 0.055, d - 0.6, 0xffecc6, glow)
    for (let pz = z + 2; pz <= a.z1 - 2; pz += 5.2) {
      b.block(eastX, h / 2, pz, 0.16, h - 0.04, 0.34, ivory)
    }
    for (const edge of [z + 0.085, a.z1 - 0.085]) b.block(x + 1.805, h / 2, edge, 3.61, h, 0.17, ivory)
    b.block(x + 1.807, 3.661, z + d / 2, 3.614, 0.698, d, 0xb4a588)
    for (let i = 0; i < 10; i++) {
      const v = z + 1.5 + 3 * i
      b.block(x + 1.822, 3.303, v, 3.433, 0.054, 2.978, 0xe8e6dd)
      b.block(x + 1.125, 3.268, v, 0.25, 0.042, 2.327, 0xfdf0ca, glow)
      b.block(x + 3.595, 1.624, v, 0.086, 3.249, 2.982, 0xb1afa5)
      b.block(x + 0.276, 0.111, v, 0.31, 0.209, 3, 0x4e4a43, steel)
      b.block(x + 0.152, 2.715, v, 0.286, 1.146, 3, ivory)
    }
    for (const i of [0, 8.24, 15.46, 23.15, 30]) {
      const v = z + Math.max(0.25, Math.min(i, d - 0.25))
      b.block(x + 0.39, 1.687, v, 0.723, 3.375, 0.48, ivory)
      b.block(x + 0.391, 0.297, v, 0.759, 0.583, 0.5, 0x48443d)
    }
    const office = counter(b, 0, -1, x + 0.71, z + 4.118)
    office.information(0, 7.182, '鉄道・観光案内所', 'Travel Service Center OSAKA')
    const machines = counter(b, 0, -1, x + 0.71, a.z1 - 3.742)
    machines.bank(false, false)
    machines.print(
      0,
      2.694,
      0.705,
      5.938,
      0.981,
      umedaFaceMaterial({ jp: '自動きっぷうりば', en: 'Tickets', icons: ['ticket'] }, 5.938, 0.981, 'jrDark'),
    )
    for (const center of [11.817, 19.349]) {
      const booth = counter(b, 0, -1, x + 0.71, z + center)
      booth.information(0, 6.528, 'みどりの窓口', 'JR Ticket Office')
      booth.print(
        0,
        2.714,
        0.71,
        5.172,
        0.813,
        umedaFaceMaterial({ jp: '中央きっぷうりば', en: 'Tickets', icons: ['ticket'] }, 5.172, 0.813, 'jrDark'),
      )
      for (const t of [-2.28, -0.75, 0.75, 2.28]) {
        booth.block(t, 0.449, -1.47, 1.433, 0.889, 0.754, 0xcac6b8)
        booth.block(t, 0.961, -1.66, 0.833, 0.178, 0.442, 0x373f47)
        booth.block(t, 1.872, -2.825, 1.12, 1.338, 0.029, 0x874741)
        booth.print(t, 1.876, -2.792, 1.042, 1.214, legend)
      }
    }
    contact(b, x + 0.377, 0, z + d * 0.5, 0.742, d)
    b.finish(92)
  }

  // Coordinated 1F Central Service Core ticket machine banks for the walk-in glass hall
  // (all housings sit strictly inside svTicket_westBank & svTicket_eastBank collision rects).
  function centralTicketBanks(b: Batch) {
    // 1. West back-to-back island (svTicket_westBank: x∈[12.2, 14.6], z∈[-21.3, -16.1])
    b.block(13.4, 1.34, -18.7, 0.88, 2.68, 5.14, 0xd8d3c8)
    b.block(13.4, 0.16, -18.7, 0.96, 0.32, 5.18, 0x3b3d42, steel)
    b.block(13.4, 2.68, -18.7, 1.56, 0.08, 5.18, 0x2b2e34, steel)
    for (const endZ of [-21.25, -16.15]) {
      b.block(13.4, 1.34, endZ, 1.52, 2.68, 0.1, ivory)
      b.block(13.4, 0.35, endZ, 1.56, 0.7, 0.12, 0x3d3f44, steel)
    }

    for (const row of centralBanks) {
      const fascia = row.id === 'W'
        ? { jp: '自動きっぷうりば・5489 / EX', en: 'Automatic Ticket Machines' }
        : { jp: '指定席・特急券・5489 / EX きっぷ受取', en: 'Reserved Seat Tickets and Pick-up' }
      counter(b, 0, row.side, row.x, row.z).customBank(row.machines, centralTicketPitch, fascia)
    }
    contact(b, 13.4, 0, -18.7, 2.6, 5.4)
    contact(b, 44.55, 0, -23.6, 1.5, 4.1)
  }

  return { place, office, centralTicketBanks, legend, routes }
}
