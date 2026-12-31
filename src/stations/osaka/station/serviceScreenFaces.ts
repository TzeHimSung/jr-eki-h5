import { label } from '../../../core/art.ts'
import { clockText } from '../rail/rail.ts'

type Ink = CanvasRenderingContext2D
type Painter = (c: Ink, w: number, h: number, frame: number, minute: number) => void
const face = (width: number, height: number, period: number, paint: Painter, range = 14) => ({
  width,
  height,
  period,
  paint,
  range,
})
const ink = '#173040'
function box(c: Ink, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color
  c.fillRect(x, y, w, h)
}

const tickets = [
  ['新幹線', '特急列車', '普通乗車券', 'お受け取り', '入場券', 'IC カード'],
  ['Shinkansen', 'Limited Express', 'Local Tickets', 'Pick-up', 'Entry Ticket', 'IC Card'],
]
const local = [
  ['普通乗車券', '定期券', '入場券', 'IC カード'],
  ['Local Tickets', 'Commuter Pass', 'Entry Ticket', 'IC Card'],
]
const reservations = [
  ['ネット予約', 'e5489', 'EXサービス', 'JR-WEST ONLINE'],
  ['Reservations', 'e5489', 'EX Service', 'JR-WEST ONLINE'],
]
const credit = [
  ['新幹線', '特急列車', '指定席', 'お受け取り'],
  ['Shinkansen', 'Limited Express', 'Reserved Seats', 'Pick-up'],
]
const highwayBus = [
  ['東京・関東', '金沢・北陸', '四国・中国', 'IC・予約発券'],
  ['Tokyo & Kanto', 'Kanazawa', 'Shikoku & West', 'IC & Collect'],
]
const cash = [
  ['お引き出し', '残高照会', 'お預け入れ', 'その他'],
  ['Withdrawal', 'Balance', 'Deposit', 'Other'],
]

// Group the original menu categories by the equipment actually fitted.
// These are attract screens, not requests for a PIN, payment or booking.
function choices(title: [string, string], pages: string[][], color: string, hours?: [number, number], bank = false) {
  return face(bank ? 236 : 304, bank ? 176 : 240, bank ? 6 : 10, (c, w, h, f, minute) => {
    const page = f % 2
    box(c, 0, 0, w, h, '#e5f1ee')
    box(c, 0, 0, w, h * 0.217, color)
    label(c, title[page], w * 0.5, h * 0.113, h * 0.109, '#fff', 750, 'center', w * 0.92)
    if (hours && (minute < hours[0] || minute >= hours[1])) {
      label(c, page ? 'Closed' : '取扱時間終了', w / 2, h * 0.56, h * 0.131, ink, 740, 'center', w * 0.9)
      return
    }
    const menu = pages[page],
      row = (h * 0.588) / (menu.length / 2)
    const highlights = ['#175494', '#1f6f9d', '#237183', '#347c58', '#366398', '#287e95']
    for (const [i, name] of menu.entries()) {
      const x = w * (0.027 + (i % 2) * 0.485),
        y = h * 0.262 + Math.floor(i / 2) * row
      box(c, x, y, w * 0.459, row - h * 0.024, bank ? (i % 2 ? '#d0e5f3' : '#cbe0d0') : highlights[i])
      label(c, name, x + w * 0.229, y + row * 0.447, h * 0.091, bank ? ink : '#fff', 710, 'center', w * 0.416)
    }
    label(c, '日本語   English   中文   한국어', w * 0.5, h * 0.924, h * 0.062, ink, 650, 'center', w * 0.909)
  })
}

function buttons(top: string, sub: string, options: [string, string, string, string], color: string) {
  return face(228, 158, 8, (c, w, h, f) => {
    const en = f % 2 === 1
    box(c, 0, 0, w, h, '#eaf4f6')
    box(c, 0, 0, w, 53, color)
    label(c, en ? sub : top, w / 2, 27, 27, '#ffffff', 760, 'center', w * 0.91)
    for (let i = 0; i < 2; i++) {
      const x = 9 + 107 * i
      box(c, x, 68, 101, 75, i ? '#32658d' : '#267867')
      label(c, options[Number(en) * 2 + i], x + 50, 105, 24, '#f3f9fc', 720, 'center', 93)
    }
  })
}

function exchange(n: number) {
  return face(204, 150, 10, (c, w, h, f) => {
    box(c, 0, 0, w, h, '#eff5ed')
    box(c, 0, 0, w, h * 0.23, '#075299')
    label(c, 'JR-WEST', w / 2, h * 0.127, h * 0.146, '#f1fffc', 730, 'center')
    label(c, f % 2 ? 'お受け取り' : 'E-Ticket', w / 2, h * 0.405, h * 0.184, '#1a374c', 760, 'center')
    label(c, 'XA' + n, w / 2, h * 0.747, h * 0.285, '#153623', 800, 'center')
  })
}

function reader(c: Ink, w: number, h: number, f: number) {
  box(c, 0, 0, w, h, '#15384b')
  box(c, 4, 4, w - 8, 31, '#23779e')
  label(c, 'ICOCA', w / 2, 20, 23, '#ddf5fc', 760, 'center', w * 0.9)
  label(c, f % 2 ? 'IC CARD' : 'タッチ', w / 2, 63, 27, '#ffffff', 780, 'center', w * 0.89)
  box(c, 10, h - 16, w - 20, 8, f % 2 ? '#86eeab' : '#62eafa')
}

// West, middle and east sections of the *same* seven-window Central hall.
// Keep one active call per board; the next ticket goes to the oldest call.
export const callSections = [
  { windows: [1, 2], initial: 204 },
  { windows: [3, 4, 5], initial: 207 },
  { windows: [6, 7], initial: 211 },
] as const
function callBoard(c: Ink, w: number, h: number, f: number, minute: number) {
  const span = w / callSections.length
  const last = callSections.at(-1)!.initial
  box(c, 0, 0, w, h, '#142d4c')
  box(c, 0, 0, w, h * 0.28, '#1b6eb8')
  for (const [i, { windows, initial }] of callSections.entries()) {
    const x = span * i
    label(c, 'お呼出し番号  ·  Now Serving', x + span / 2, h * 0.14, h * 0.17, '#ffffff', 740, 'center', span * 0.91)
    if (minute < hall[0] || minute >= hall[1]) {
      label(c, '本日の受付は終了しました', x + span / 2, h * 0.62, h * 0.2, '#ffe8b0', 760, 'center', span * 0.86)
      continue
    }
    const step = Math.ceil((f - i) / callSections.length)
    const turn = (step - 1) * callSections.length + i + 1
    const n = step > 0 ? (last + turn) % 1000 : initial
    box(c, x + span * 0.04, h * 0.34, span * 0.55, h * 0.59, '#0e1d30')
    label(c, String(n).padStart(3, '0'), x + span * 0.315, h * 0.64, h * 0.5, '#ffe27a', 840, 'center', span * 0.5)
    label(c, '窓口  ' + windows[step % windows.length], x + span * 0.79, h * 0.62, h * 0.26, '#bfe2ff', 710, 'center', span * 0.34)
    if (turn === f) box(c, x + span * 0.04, h * 0.92, span * 0.55, h * 0.032, '#6ad7ac')
  }
}

type Guide = [top: string, main: string, caption: string]
function information(a: Guide, b: Guide, closed?: { hours: [number, number]; text: Guide }) {
  return face(
    292,
    176,
    10,
    (c, w, h, f, minute) => {
      const [top, main, caption] =
        closed && (minute < closed.hours[0] || minute >= closed.hours[1]) ? closed.text : f % 2 ? b : a
      const backdrop = c.createLinearGradient(0, 0, 0, h)
      backdrop.addColorStop(0, '#0f4c85')
      backdrop.addColorStop(0.55, '#1969b2')
      backdrop.addColorStop(1, '#123d6b')
      c.fillStyle = backdrop
      c.fillRect(0, 0, w, h)
      box(c, 0, 0, w, 7, '#6ec6ff')
      label(c, top, w * 0.5, h * 0.252, h * 0.16, '#fff', 760, 'center', w * 0.9)
      label(c, main, w * 0.5, h * 0.537, h * 0.199, '#ffea99', 740, 'center', w * 0.904)
      label(c, caption, w * 0.5, h * 0.819, h * 0.136, '#d9efff', 610, 'center', w * 0.92)
      if (closed) box(c, w * 0.087, h - 6, w * 0.826, 3, f % 2 ? '#e3d291' : '#6ac8fe')
    },
    24,
  )
}

function travelGuide(station: boolean) {
  return face(
    224,
    station ? 308 : 378,
    10,
    (c, w, h, f) => {
      const en = f % 2 === 1
      box(c, 0, 0, w, h, station ? '#162534' : '#154a7f')
      box(c, 0, 0, w, h * 0.14, station ? '#ffd400' : '#2174b0')
      const title = station ? (en ? 'STATION GUIDE' : '駅構内・周辺ガイド') : 'DISCOVER OSAKA'
      label(c, title, w * 0.5, h * 0.072, 21, station ? ink : '#ffec99', 790, 'center', w * 0.93)
      const cards = station
        ? [
            ['3F', '連絡橋口', 'Bridge Gate'],
            ['5F', '時空の広場', 'Toki-no-Hiroba'],
            ['1F', '南ゲート広場', 'South Gate Plaza'],
          ]
        : [
            ['01', '大阪城', 'Osaka Castle'],
            ['02', '中之島', 'Nakanoshima'],
            ['03', '大阪湾', 'Osaka Bay'],
          ]
      for (const [i, card] of cards.entries()) {
        const y = h * (0.2 + i * 0.219)
        box(c, w * 0.051, y, w * 0.898, h * 0.183, '#f3fbfa')
        box(c, w * 0.051, y, w * 0.221, h * 0.183, ['#277ecd', '#298166', '#a95a21'][i])
        label(c, card[0], w * 0.16, y + h * 0.092, 20, 'white', 760, 'center', w * 0.19)
        label(c, card[en ? 2 : 1], w * 0.611, y + h * 0.069, 17, ink, 730, 'center', w * 0.611)
        label(c, card[en ? 1 : 2], w * 0.611, y + h * 0.131, 12, '#4b6577', 560, 'center', w * 0.601)
      }
      label(c, '日本語   EN   中文   한국어', w / 2, h * 0.925, 15, '#fff', 590, 'center', w * 0.917)
    },
    21,
  )
}

const gate: [number, number] = [330, 1420]
const hall: [number, number] = [360, 1320]
export const centralOfficeHours = hall
  .map((m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'))
  .join('–')
const blue = '#175f8c',
  green = '#146b51'

export const serviceFaces = {
  ticket: choices(['きっぷを選択してください', 'Tickets'], tickets, green, gate),
  localGate: face(192, 146, 8, (c, w, h, f) => {
    const en = f % 2 === 1
    box(c, 0, 0, w, h, '#e8f2f3')
    box(c, 0, 0, w, 41, blue)
    label(c, en ? 'Local tickets' : '普通乗車券', 96, 21, 22, 'white', 720, 'center')
    for (const i of [0, 1]) {
      const x = 8 + i * 90
      box(c, x, 50, 85, 59, i ? blue : green)
      label(c, en ? ['Ticket', 'IC Card'][i] : ['きっぷ', 'IC カード'][i], x + 42, 80, 18, 'white', 710, 'center', 76)
    }
    label(c, '日本語  EN  中文  한국어', 96, 127, 13, ink, 630, 'center', 174)
  }),
  plus: face(184, 146, 10, (c, w, h, f, minute) => {
    const en = f % 2 === 1
    box(c, 0, 0, w, h, '#e6f1ed')
    box(c, 0, 0, w, 36, green)
    label(c, en ? 'Ticket Machine Plus' : 'みどりの券売機プラス', 92, 18, 16, 'white', 720, 'center', 170)
    if (minute < 330 || minute >= 1380) {
      label(c, en ? 'Closed' : '取扱時間終了', 92, 91, 19, ink, 690, 'center')
      return
    }
    box(c, 8, 44, 168, 43, blue)
    label(c, en ? 'Reserved seats' : '指定席・お受け取り', 92, 65, 16, '#f6faff', 720, 'center')
    const operator = minute >= 480 && minute < 1200
    box(c, 8, 93, 168, 43, operator ? green : '#486678')
    label(
      c,
      operator ? (en ? 'Operator' : 'オペレーター') : en ? 'Self-service' : '自動案内',
      92,
      114,
      15,
      'white',
      720,
      'center',
    )
  }),
  ayumi: face(112, 146, 8, (c, w, h, f) => {
    box(c, 0, 0, w, h, '#f6f8fb')
    box(c, 0, 0, w, 30, '#253a91')
    label(c, 'AyumI', 56, 15, 19, 'white', 720, 'center')
    const choices = [
      ['ご案内', 'Information'],
      ['のりかえ', 'Transfers'],
      ['駅構内図', 'Station map'],
    ]
    for (const [i, title] of choices.entries()) {
      box(c, 6, 36 + i * 36, 100, 30, i === f % 3 ? '#227d8a' : '#38569d')
      label(c, title[f % 2], 56, 51 + i * 36, 14, 'white', 630, 'center', 89)
    }
  }),
  chilled: face(96, 184, 8, (c, w, h, f) => {
    box(c, 0, 0, w, h, '#f1f9fb')
    label(c, 'COLD+', 48, 20, 22, '#215474', 810, 'center')
    for (let i = 0; i < 6; i++) {
      const x = 7 + (i % 2) * 43,
        y = 40 + Math.floor(i / 2) * 38
      box(c, x, y, 39, 32, ['#953944', '#494c30', '#232d3d'][(i + f) % 3])
      box(c, x + 2, y + 2, 35, 13, '#ffdda1')
      for (let j = 0; j < 3; j++)
        box(c, x + 3 + j * 11, y + 3, 10, 11, ['#fffcef', '#bd5145', '#57804b'][(i + j + f) % 3])
      label(c, String(i + 1 + 6 * (f % 3)).padStart(2, '0'), x + 19, y + 24, 12, 'white', 640, 'center')
    }
    label(c, f % 2 ? 'EKIBEN' : '旅弁当', 48, 168, 15, ink, 750, 'center')
  }),
  work: face(
    152,
    92,
    10,
    (c, w, h, f) => {
      box(c, 0, 0, w, h, '#15354c')
      box(c, 0, 0, 8, h, '#249178')
      label(c, 'STATION BOOTH', 79, 25, 14, '#b2dbda', 650, 'center')
      label(c, clockText(f * 10), 79, 58, 32, '#fafaf5', 580, 'center')
    },
    4,
  ),
  officeTicket: choices(['きっぷを選択してください', 'Tickets'], tickets, green, hall),
  pickup: choices(['ご予約のきっぷのお受け取り', 'Collect tickets'], reservations, green, gate),
  officePickup: choices(['5489・EX 受取', 'Collect tickets'], reservations, green, hall),
  pass: choices(
    ['定期券', 'Commuter Pass'],
    [
      ['新規', '継続'],
      ['New Pass', 'Renewal'],
    ],
    blue,
    [330, 1380],
  ),
  localTicket: choices(['定期券・乗車券', 'Passes & Tickets'], local, blue, hall),
  credit: choices(['クレジットカード専用', 'Credit cards only'], credit, green),
  xa1: exchange(1),
  xa2: exchange(2),
  fare: buttons('のりこし精算', 'Fare adjustment', ['きっぷ', 'IC カード', 'Ticket', 'IC Card'], '#204379'),
  charge: buttons('チャージ', 'Add value', ['ICOCA', 'IC カード', 'ICOCA', 'IC Card'], '#18639a'),
  atm: choices(['ATM', 'ATM'], cash, blue, undefined, true),
  locker: buttons('コインロッカー', 'Coin lockers', ['預け入れ', '取り出し', 'Store', 'Collect'], '#315678'),
  parcel: buttons('受取ロッカー', 'Smart locker', ['荷物', '受け取り', 'Luggage', 'Pick-up'], '#b14322'),
  reader: face(132, 98, 6, reader, 9),
  window: information(['JR WEST', 'きっぷうりば', 'Ticket Office'], ['JR WEST', '指定席', 'Reserved Seats'], {
    hours: hall,
    text: ['JR WEST', '受付終了', centralOfficeHours],
  }),
  gateInfo: information(['JR WEST', 'ご案内', 'Information'], ['乗換案内', 'JR 大阪駅', 'OSAKA STATION']),
  travel: information(['日本旅行', 'TiS 大阪', 'Travel Service'], ['日本旅行', 'JR-WEST RAIL PASS', 'TiS OSAKA']),
  queue: face(256 * callSections.length, 100, 20, callBoard, 30),
  visitor: travelGuide(false),
  map: travelGuide(true),
  south: information(
    ['OSAKA STATION CITY', 'サウスゲート', 'South Gate Building'],
    ['3F', '大丸梅田店', 'Daimaru Umeda'],
  ),
  plaza: information(['5F', '時空の広場', 'Toki-no-Hiroba'], ['1F', '南ゲート広場', 'South Gate Plaza']),
  north: face(
    292,
    176,
    10,
    (c, w, h, f, m) => {
      const isOpen = m >= 600 && m < 1080
      const time = clockText(f * 10)
      box(c, 0, 0, w, h, '#115789')
      box(c, 0, 0, w, 7, '#6ec6ff')
      label(c, 'OSAKA STATION CITY', w / 2, 37, 21, '#fff', 770, 'center', 264)
      label(c, isOpen ? 'フロア・施設案内' : '本日の受付終了', w / 2, 86, 30, '#ffea99', 720, 'center', 262)
      label(c, '10:00–18:00    ' + time, w / 2, 138, 24, '#e4f6ff', 680, 'center', 268)
    },
    24,
  ),
  transit: information(
    ['周辺交通・乗換案内', 'JR · 阪急 · 阪神', 'Transit & Transfer Info'],
    ['Osaka Metro', '御堂筋線 · 谷町線', '四つ橋線'],
  ),
  prayer: information(
    ['祈祷室受付', '1F 南ゲート広場', 'Prayer Room Reception'],
    ['祈祷室受付', '最終受付 17:30', 'Prayer Room Reception'],
    { hours: [600, 1050], text: ['祈祷室受付', '受付終了', 'Reception closed · 17:30'] },
  ),
  busTicket: face(192, 146, 10, (c, w, h, f, minute) => {
    const page = f % 2
    box(c, 0, 0, w, h, '#e8f1f6')
    box(c, 0, 0, w, 32, '#0f5396')
    label(c, page ? 'Highway Bus Tickets' : '高速バス乗車券', w / 2, 16, 16, '#fff', 750, 'center', w * 0.92)
    if (minute < 375 || minute >= 1430) {
      label(c, page ? 'Closed' : '取扱時間終了', w / 2, 84, 19, ink, 740, 'center', w * 0.9)
      return
    }
    const menu = highwayBus[page]
    const colors = ['#155494', '#1d6f9c', '#237183', '#2e7a56']
    for (const [i, name] of menu.entries()) {
      const x = 6 + (i % 2) * 92
      const y = 39 + Math.floor(i / 2) * 42
      box(c, x, y, 88, 37, colors[i])
      label(c, name, x + 44, y + 18, 13, '#fff', 710, 'center', 80)
    }
    label(c, '日本語  EN  中文  한국어', w / 2, 135, 11, ink, 640, 'center', 176)
  }),
}
export type ScreenKind = keyof typeof serviceFaces
