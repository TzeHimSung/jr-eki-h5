import * as T from 'three'
import { label, random, steel } from '../../../core/art.ts'
import { pi, plaque, print, Shop, windowGlass } from '../districts/interiors/interiorArt.ts'

const pale = '#fff6da'
export const deliTitle = plaque('DELI CAFE', '', '#201f1f', pale, 1016, 198)

// The opening moves with approach distance in the local shop frame so that
// sprinting, reversing and teleporting use the same two leaf positions.
export function cafeDoors(g: T.Group, center: number, half: number) {
  const leaves: T.Group[] = []
  const soot = 0x302d2e
  const automatic = plaque('自動', 'AUTO', '#fffef8', '#243549', 116, 72)
  for (const k of [-1, 1]) {
    const pane = new T.Group()
    pane.userData.slideClosedX = center + k * half * 0.5
    pane.userData.slideOpenX = center + k * half * 1.5
    pane.position.set(pane.userData.slideClosedX, 0, -0.23)
    leaves.push(pane)
    g.add(pane)
    const leaf = new Shop(pane)
    leaf.block(0, 1.31, 0, half, 2.574, 0.031, 0xd4edf0, windowGlass)
    for (const d of [-1, 1]) leaf.block(d * (half / 2 - 0.029), 1.319, 0, 0.056, 2.607, 0.086, soot, steel)
    for (const y of [0.078, 2.592]) leaf.block(0, y, 0, half - 0.012, 0.092, 0.095, soot, steel)
    leaf.block(0, 1.13, 0, half - 0.032, 0.046, 0.046, 0xf7e9de)
    leaf.stamp(automatic, -k * (half / 2 - 0.184), 1.217, 0.036, 0.193, 0.124)
    leaf.compile()
  }
  return (u: number, v: number, dy: number) => {
    const t = Math.abs(dy) > 1 ? 0 : T.MathUtils.clamp((4.36 - Math.hypot(u - center, v + 0.14)) * 0.59, 0, 1)
    const f = t * t * (3 - 2 * t)
    for (const leaf of leaves)
      leaf.position.x = T.MathUtils.lerp(leaf.userData.slideClosedX, leaf.userData.slideOpenX, f)
  }
}

function menu(title: string, dishes: string[], color: string) {
  return print(492, 318, (c, w, h) => {
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    label(c, title, 245, 54, 50, pale, 710, 'center', 439)
    c.fillStyle = '#ebd4af'
    c.fillRect(26, 101, w - 52, 2)
    for (const [j, v] of dishes.entries()) {
      c.fillStyle = '#e6b073'
      c.fillRect(30, 137 + j * 62, 9, 9)
      label(c, v, 61, 140 + j * 62, 33, pale, 600, 'left', 394)
    }
  })
}
export const menus = [
  menu('コーヒー', ['ブレンド', 'カフェラテ', 'カプチーノ'], '#362f2a'),
  menu('ドリンク', ['アールグレイ', '抹茶ラテ', 'オレンジジュース'], '#524833'),
  menu('パスタ', ['カルボナーラ', 'トマトソース', 'ボロネーゼ'], '#713c30'),
  menu('サンドイッチ', ['ミックスサンド', 'たまごサンド', 'ハム＆チーズ'], '#3c4b43'),
]

// Original illustrated product cards for the shop's recessed display cases.
function feature(food: number) {
  return print(385, 580, (c, w, h) => {
    c.fillStyle = ['#283b31', '#5d3028', '#2d292b'][food]
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#d5b887'
    c.lineWidth = 2
    c.strokeRect(12, 12, w - 24, h - 24)
    function oval(x: number, y: number, rx: number, ry: number, ink: string, r = 0) {
      c.fillStyle = ink
      c.beginPath()
      c.ellipse(x, y, rx, ry, r, 0, 2 * pi)
      c.fill()
    }
    label(c, ['BAKERY', 'PASTA', 'COFFEE'][food], w / 2, 82, 63, pale, 690, 'center', 312)
    label(c, ['焼きたてパン', 'パスタ', 'カフェラテ'][food], w / 2, 453, 42, pale, 730, 'center', 329)
    label(c, 'DELI CAFE', w / 2, 517, 26, '#ebbd75', 610, 'center')
    oval(189, 304, 158, 111, '#170e08')
    oval(187, 279, 158, 117, '#ead2ad')
    oval(187, 269, 157, 116, '#fff4d5')
    oval(187, 272, 129, 93, '#ded1b4')
    if (food === 0) {
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.366,
          x = 187 + i * 41,
          y = 236 + i * i * 12
        oval(x, y + 11, 31 - Math.abs(i) * 3, 79 - 18 * Math.abs(i), '#904820', a)
        oval(x, y, 31 - Math.abs(i) * 3, 74 - 18 * Math.abs(i), '#e39635', a)
        oval(x - 6, y - 11, 21 - Math.abs(i) * 3, 55 - 15 * Math.abs(i), '#ffc265', a)
      }
    } else if (food === 1) {
      oval(187, 273, 124, 87, '#bb4f28')
      const rng = random(343)
      for (let i = 0; i < 36; i++) {
        c.beginPath()
        c.ellipse(132 + rng() * 108, 226 + rng() * 89, 49, 36, rng(), 0, 1.65 * pi)
        c.strokeStyle = i % 2 ? '#ffce74' : '#ed9142'
        c.lineWidth = 4
        c.stroke()
      }
      for (let i = 0; i < 8; i++) oval(114 + rng() * 127, 220 + rng() * 83, 12, 9, '#984023')
      for (let i = -1; i <= 1; i++)
        oval(188 + i * 16, 236 + 6 * i * i, 13, 28, i % 2 ? '#458733' : '#5caa3b', i * 0.96)
    } else {
      oval(288, 265, 46, 22, '#ece0c6')
      oval(288, 265, 34, 11, '#b79261')
      oval(178, 277, 103, 87, '#b4a792')
      oval(178, 254, 103, 84, '#fff8e2')
      oval(178, 254, 92, 75, '#a8683d')
      for (let i = -3; i <= 3; i++) oval(178, 218 + i * 12, 55 - Math.abs(i) * 12, 11, '#ffeabd')
      oval(178, 235, 5, 58, '#fff3ca')
    }
  })
}
export const features = [feature(0), feature(2), feature(1)]
