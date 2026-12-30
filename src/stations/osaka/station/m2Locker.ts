import { glow, label, steel } from '../../../core/art.ts'
import { plaque, Shop, windowGlass } from '../districts/interiors/interiorArt.ts'

const black = 0x25282d,
  white = 0xf3f3f0,
  alloy = 0xb3b7ba
const tags = ['S', 'M', 'L'].map((size) => plaque(size, '', '#245c8c', '#ffffff', 34, 35))
const cash = plaque('現金・IC', 'Cash / IC', '#ffe584', '#22252b', 156, 73)
const ic = plaque('ICカード専用', 'IC ONLY', '#236596', '#ffffff', 174, 73)
const title = plaque('コインロッカー', 'Coin Lockers', '#f0f1ee', '#2a363e', 458, 88)

export function lockerConsole(b: Shop) {
  const m = b.screen(228, 139, 6, (c, i) => {
    c.fillStyle = '#f4f7ef'
    c.fillRect(0, 0, 228, 139)
    c.fillStyle = '#26678b'
    c.fillRect(0, 0, 228, 39)
    label(c, i % 2 ? 'Coin Lockers' : 'コインロッカー', 114, 20, 23, '#fff', 700, 'center', 220)
    for (let j = 0; j < 2; j++) {
      c.fillStyle = j ? '#3567af' : '#2f8663'
      c.fillRect(7 + 110 * j, 48, 104, 63)
      label(
        c,
        i % 2 ? ['Store', 'Collect'][j] : ['預け入れ', '取り出し'][j],
        59 + 110 * j,
        79,
        22,
        '#fff',
        660,
        'center',
        96,
      )
    }
    label(c, 'ICOCA', 114, 126, 17, '#246998', 760, 'center')
  })
  m.name = 'M2 locker console'
  return m
}

export function m2Locker(
  b: Shop,
  w: number,
  d: number,
  ref: string,
  icOnly: boolean,
  screen: ReturnType<typeof lockerConsole>,
) {
  const front = d / 2
  const n = Math.floor(w / 0.83)
  const pitch = (w - 0.055) / (2 * n + 1)
  b.block(0, 1.117, -0.021, w - 0.012, 2.215, d - 0.089, alloy, steel)
  b.block(0, 0.078, front - 0.038, w - 0.026, 0.137, 0.082, black, steel)
  b.block(0, 2.122, front - 0.073, w - 0.019, 0.273, 0.195, white)
  b.block(0, 1.966, front + 0.022, w - 0.062, 0.025, 0.057, 0xecf9ff, glow)
  b.stamp(title, -0.26, 2.119, front + 0.032, 1.147, 0.201)
  b.stamp(icOnly ? ic : cash, 0.611, 2.119, front + 0.032, 0.436, 0.184)
  for (let j = -n; j <= n; j++) {
    const x = j * pitch
    if (!j) continue
    const count = j % 3 === 0 ? 4 : j < 0 ? 2 : 3,
      dh = 1.787 / count
    for (let i = 0; i < count; i++) {
      const y = 0.154 + (i + 0.5) * dh
      b.block(x, y, front - 0.027, pitch - 0.012, dh - 0.017, 0.082, white, steel)
      b.block(x + pitch * 0.31, y, front + 0.034, 0.047, 0.19, 0.061, black, steel)
      b.block(
        x + pitch * 0.31,
        y + 0.058,
        front + 0.068,
        0.024,
        0.029,
        0.016,
        (i + j) % 5 ? 0x26bf71 : 0xf17247,
        glow,
      )
      b.stamp(tags[4 - count], x - pitch * 0.29, y + dh * 0.28, front + 0.02, 0.064, 0.062)
      b.block(x, y + dh * 0.217, front + 0.018, pitch * 0.31, 0.026, 0.008, i % 2 ? 0xb7cae2 : 0xfbc257)
      for (let l = 0; l < 3; l++)
        b.block(x, y - dh * 0.386 + l * 0.017, front + 0.018, pitch * 0.32, 0.006, 0.007, alloy)
    }
  }
  b.block(0, 1.057, front - 0.022, pitch - 0.019, 1.797, 0.101, black, steel)
  b.stamp(plaque(ref, '', '#191c20', '#ffffff', 162, 88), 0, 1.785, front + 0.033, pitch - 0.036, 0.187)
  b.wall(0, 1.364, front + 0.044, pitch - 0.054, 0.211, 0, screen)
  b.block(0, 1.364, front + 0.056, pitch - 0.049, 0.219, 0.009, 0xbbddeb, windowGlass)
  b.block(0, 1.043, front + 0.046, 0.136, 0.115, 0.048, 0x168db7, steel)
  b.stamp(icOnly ? ic : cash, 0, 0.765, front + 0.036, pitch - 0.071, 0.134)
  for (const y of [0.612, 0.378]) {
    b.block(0, y, front + 0.061, 0.233, 0.062, 0.067, alloy, steel)
    b.block(0, y, front + 0.097, 0.175, 0.019, 0.008, black)
  }
}
