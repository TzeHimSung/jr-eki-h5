import { label, random, steel } from '../../../core/art.ts'
import { print, side, type Shop } from '../districts/interiors/interiorArt.ts'

// Local z, centre height, paper width and height, from the foot (F) to the
// landing (A). The last sheets overlap in plan, but not in elevation.
const mounts = [
  [1.85, 3, 3.6, 1.1],
  [4.6, 3.98, 1.78, 0.9],
  [6.43, 4.8, 1.78, 0.9],
  [8.26, 5.63, 1.78, 0.9],
  [9.49, 6.57, 1.78, 0.9],
  [10.71, 7.68, 2.4, 1.1],
]

const series = {
  5: [
    ['海へ、列車で。', 'SETOUCHI BY RAIL', 'train', '#ffdfa6', '#de7053', '#154258'],
    ['神戸', 'KOBE', 'port', '#a8e4e3', '#329aaa', '#0f4053'],
    ['明石', 'AKASHI', 'bridge', '#ffcede', '#bb7181', '#422c50'],
    ['姫路', 'HIMEJI', 'castle', '#ffea98', '#e99a45', '#1d4a45'],
    ['尾道', 'ONOMICHI', 'pagoda', '#ffc199', '#d75b4d', '#522640'],
    ['瀬戸内', 'SETOUCHI', 'sail', '#aee8f5', '#42b3cb', '#133d68'],
  ],
  7: [
    ['冬の車窓', 'WINTER BY RAIL', 'train', '#164679', '#568cbf', '#092845'],
    ['京都', 'KYOTO', 'pagoda', '#592d55', '#c26077', '#351d46'],
    ['大津', 'OTSU', 'sail', '#125760', '#4ca6ad', '#0f344e'],
    ['彦根', 'HIKONE', 'castle', '#424287', '#807dbb', '#202349'],
    ['湖北', 'KOHOKU', 'pines', '#185861', '#5398a1', '#152c3d'],
    ['湖西', 'KOSEI', 'gate', '#294473', '#737ebe', '#141f44'],
  ],
} as const
type Motif = (typeof series)[5 | 7][number][2]

// Each cut-paper silhouette is drawn around its own horizon at (0, 0).
function landmark(c: CanvasRenderingContext2D, motif: Motif, ink: string, winter: boolean) {
  const ivory = '#fff8dd',
    red = '#e94525',
    gold = '#ffbc46'
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function shape(color: string, ...coords: number[]) {
    c.beginPath()
    for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1])
    c.fillStyle = color
    c.fill()
  }
  if (motif === 'train') {
    rect(ink, -480, -4, 680, 9)
    for (let x = -420; x < 170; x += 60) {
      rect(ink, x, 4, 9, 51)
      shape(ink, x - 10, 3, x + 19, 3, x + 4, 16)
    }
    for (const x of [-143, -47, 49]) {
      rect(ink, x + 8, -9, 78, 6)
      rect(ink, x + 12, -43, 36, 5)
      rect(ivory, x, -39, 94, 31)
      rect(winter ? gold : red, x, -21, 94, 7)
      for (let j = 0; j < 7; j++) rect(ink, x + 3 + j * 13, -35, 10, 11)
      for (const dx of [14, 66]) rect(ink, x + dx, -39, 1, 30)
    }
    shape(ivory, 143, -39, 156, -27, 159, -8, 143, -8)
    shape(ink, 143, -36, 147, -36, 158, -23, 143, -23)
    rect(gold, 151, -18, 7, 4)
  } else if (motif === 'port') {
    rect(ink, 20, -5, 61, 6)
    for (const s of [-1, 1]) {
      shape(red, 27 * s, 0, 9 * s, -43, 19 * s, -83, 13 * s, -83, 4 * s, -43, 19 * s, 0)
      shape(red, 24 * s, 0, -9 * s, -46, 16 * s, -83, 11 * s, -83, -13 * s, -46, 18 * s, 0)
    }
    rect(red, -22, -94, 44, 14)
    rect(ink, -21, -91, 42, 6)
    shape(ivory, 23, -6, 61, -49, 75, -6)
    shape(ink, 34, -6, 59, -34, 66, -6)
  } else if (motif === 'bridge') {
    rect(ink, -190, -20, 315, 6)
    for (const x of [-57, 51]) rect(ink, x, -78, 6, 80)
    c.strokeStyle = ink
    c.lineWidth = 2.5
    c.beginPath()
    for (let x = -120; x <= 120; x += 3) {
      const top = Math.abs(x) <= 54 ? -35 - 40 * (x / 54) ** 2 : -75 + (55 * (Math.abs(x) - 54)) / 66
      c.lineTo(x, top)
      if (x % 9 === 0) rect(ink, x, top, 1, -20 - top)
    }
    c.stroke()
  } else if (motif === 'castle' || motif === 'pagoda') {
    const castle = motif === 'castle'
    if (castle) {
      for (const x of [-50, 50]) {
        rect(ivory, x - 13, -21, 26, 21)
        shape(ink, x - 20, -19, x, -33, x + 20, -19)
        rect(ink, x - 4, -13, 8, 9)
      }
      rect(gold, -10, -83, 20, 4)
    } else rect(ink, -2, -105, 4, 75)
    for (let j = 0; j < (castle ? 3 : 5); j++) {
      const span = (castle ? 55 : 48) - 6 * j,
        y = -j * (castle ? 25 : 17)
      rect(castle ? ivory : red, -span * 0.65, y - 15, span * 1.3, 16)
      for (let x = -span * 0.5; x < span * 0.52; x += 9) rect(ink, x, y - 9, 4, 8)
      shape(
        ink,
        -span,
        y - 16,
        -span * 0.7,
        y - 16,
        0,
        y - 32,
        span * 0.7,
        y - 16,
        span,
        y - 16,
        span * 0.8,
        y - 10,
        -span * 0.8,
        y - 10,
      )
      if (winter) shape(ivory, -span, y - 16, 0, y - 32, span, y - 16, 0, y - 27)
    }
    rect(ink, -64, -3, 128, 6)
  } else if (motif === 'sail') {
    shape(ink, -48, -7, 47, -7, 32, 5, -36, 5)
    rect(ink, -2, -97, 3, 92)
    shape(ivory, -6, -90, -6, -12, -53, -12)
    shape(winter ? gold : red, 5, -79, 40, -12, 5, -12)
  } else if (motif === 'gate') {
    for (const x of [-32, 24]) rect(red, x, -72, 8, 80)
    rect(red, -42, -58, 84, 6)
    rect(red, -46, -72, 92, 9)
    shape(ink, -54, -81, 0, -76, 54, -81, 49, -71, -49, -71)
    rect(gold, -4, -69, 8, 15)
  } else {
    for (const [x, h] of [
      [-44, 69],
      [36, 83],
      [-7, 106],
    ]) {
      for (let j = 0; j < 3; j++) {
        const y = -h + j * h * 0.25,
          r = h * (0.17 + j * 0.06)
        shape(ink, x, y, x + r, y + h / 2, x - r, y + h / 2)
        shape(ivory, x, y, x + r / 2, y + h / 4, x, y + h / 6, x - r / 2, y + h / 4)
      }
    }
  }
}

export function jrEscalatorPosters(b: Shop, platform: 5 | 7, halfWidth: number): void {
  const winter = platform === 7
  for (const [i, [z, y, w, h]] of mounts.entries()) {
    const [jp, en, motif, sky, ridge, ink] = series[platform][i]
    const poster = print(Math.round(w * 208), Math.round(h * 208), (c, width, height) => {
      const scale = height / 180,
        W = width / scale,
        type = winter ? '#fff9de' : ink,
        rng = random(platform * 100 + i)
      c.scale(scale, scale)
      c.fillStyle = sky
      c.fillRect(0, 0, W, 180)
      c.fillStyle = winter ? '#ffe398' : '#fff6d8'
      c.beginPath()
      c.arc(W * 0.82, 59, 36, 0, 2 * Math.PI)
      c.fill()
      for (const layer of [0, 1]) {
        c.fillStyle = layer ? ink : ridge
        c.globalAlpha = layer ? 0.55 : 1
        c.beginPath()
        c.moveTo(0, 180)
        for (let x = 0; x < W + 20; x += 20) {
          const crest = Math.max(0, x / W - 0.33)
          c.lineTo(x, 118 + layer * 14 - crest * (winter ? 110 : 70) * rng())
        }
        c.lineTo(W, 180)
        c.fill()
      }
      c.globalAlpha = 1
      c.fillStyle = ridge
      c.fillRect(0, 134, W, 46)
      for (let j = 0; j < 95; j++) {
        c.fillStyle = j % 3 ? '#ffffff69' : ink
        c.fillRect(W * rng(), 134 + rng() * 45, 22 * rng(), 1.5)
      }
      c.save()
      c.translate(W * (motif === 'train' ? 0.708 : 0.743), 134)
      landmark(c, motif, ink, winter)
      c.restore()
      if (winter) {
        c.fillStyle = '#fffefeab'
        for (let j = 0; j < 73; j++) {
          const d = 1 + rng() * 2.1
          c.fillRect(W * (0.47 + rng() * 0.53), rng() * 179, d, d)
        }
      }
      label(c, jp, 22, 55, 49, type, 800, 'left', W * 0.45)
      label(c, en, 25, 94, 16, type, 700)
    })
    for (const s of [-1, 1]) {
      b.block(s * (halfWidth - 0.011), y, z, 0.022, h + 0.024, w + 0.024, 0x697073, steel)
      b.stamp(poster, s * (halfWidth - 0.026), y, z, w, h, -s * side)
    }
  }
}

// Official JR West × Osaka Metro Midosuji Exit 9 escalator wall sheet campaign
// (spec_jr_osaka_escalator_walls.pdf p.2 & spec_jr_osaka_sp_spots.pdf p.8):
// Separate framed layout: 4 large (H 1.030 × W 1.456 m) + 10 stepped medium
// (H 0.697 × W 0.977 m) = 14 posters (7 on West wall A, 7 on East wall B).
type Exit9Card = readonly [jp: string, en: string, sub: string, skyA: string, skyB: string, accent: string, motif: 'midosuji' | 'castle' | 'tower' | 'water' | 'train' | 'shrine' | 'lantern']

const exit9WestCards: readonly Exit9Card[] = [
  ['御堂筋イルミネーション', 'MIDOSUJI ILLUMINATION', 'OSAKA WINTER LIGHTS', '#141f48', '#2c488f', '#ffcf62', 'midosuji'],
  ['うめきた・梅田', 'UMEDA & UMEKITA', 'OSAKA STATION CITY', '#1b476b', '#529ec4', '#ffd882', 'tower'],
  ['中之島アート', 'NAKANOSHIMA', 'MUSEUM & RIVERFRONT', '#1e425e', '#48889e', '#f5b856', 'water'],
  ['大阪城公園', 'OSAKA CASTLE', 'HISTORIC LANDMARK', '#204d49', '#5ca689', '#ffdb84', 'castle'],
  ['心斎橋', 'SHINSAIBASHI', 'SHOPPING ARCADE', '#47214c', '#9c4c7a', '#ffd27d', 'lantern'],
  ['なんば・道頓堀', 'NAMBA & DOTONBORI', 'MIDOSUJI LINE SOUTH', '#3b1c30', '#a83c48', '#ffcf5c', 'lantern'],
  ['天王寺・あべの', 'TENNOJI & ABENO', 'SOUTH OSAKA VIEWS', '#183763', '#3b7bb8', '#ffd980', 'tower'],
]

const exit9EastCards: readonly Exit9Card[] = [
  ['御堂筋線で、大阪へ。', 'OSAKA METRO MIDOSUJI', 'DIRECT FROM UMEDA', '#7a1922', '#c82d38', '#ffe39b', 'train'],
  ['冬の京都・嵐山', 'KYOTO ARASHIYAMA', 'JR KYOTO LINE', '#4a2140', '#a84f68', '#ffd898', 'shrine'],
  ['古都・奈良の旅', 'HISTORIC NARA', 'YAMATOJI ACCESS', '#21453e', '#589476', '#ffe092', 'castle'],
  ['敦賀のりかえ 北陸の旅', 'HOKURIKU SHINKANSEN', 'FUKUI · KANAZAWA · TOYAMA', '#173e68', '#3c85bd', '#9ce6ff', 'train'],
  ['関西空港へ 特急はるか', 'LIMITED EXPRESS HARUKA', 'DIRECT TO KANSAI AIRPORT', '#152f59', '#386ea8', '#ffe08a', 'train'],
  ['南紀白浜・和歌山', 'WAKAYAMA SHIRAHAMA', 'KUROSHIO COASTAL RAIL', '#145269', '#3ca6b8', '#ffdf90', 'water'],
  ['OSAKA STATION CITY', 'WINTER PROMENADE', 'UMEDA GATEWAY 2026', '#182442', '#3c5c9c', '#ffda80', 'midosuji'],
]

function paintExit9Poster(card: Exit9Card, w: number, h: number, seed: number) {
  const [jp, en, sub, skyA, skyB, accent, motif] = card
  const cw = Math.round(w * 280)
  const ch = Math.round(h * 280)
  return print(cw, ch, (c, width, height) => {
    const rng = random(seed)
    const grad = c.createLinearGradient(0, 0, width, height)
    grad.addColorStop(0, skyA)
    grad.addColorStop(1, skyB)
    c.fillStyle = grad
    c.fillRect(0, 0, width, height)

    // Graphic horizon band + atmospheric glow
    const horizon = height * 0.68
    c.fillStyle = accent + '2e'
    c.beginPath()
    c.arc(width * 0.78, height * 0.34, height * 0.32, 0, Math.PI * 2)
    c.fill()

    c.fillStyle = '#0d152266'
    c.fillRect(0, horizon, width, height - horizon)

    // Clean original vector silhouette per motif
    c.save()
    c.translate(width * 0.73, horizon)
    const s = height / 280
    c.scale(s, s)
    if (motif === 'midosuji') {
      // Tree-lined illuminated Midosuji boulevard with golden bokeh orbs
      for (let i = -3; i <= 3; i++) {
        const tx = i * 32
        c.fillStyle = '#182235'
        c.fillRect(tx - 3, -52, 6, 52)
        c.fillStyle = accent + 'cc'
        c.beginPath()
        c.arc(tx, -62, 18 - Math.abs(i) * 1.4, 0, Math.PI * 2)
        c.fill()
      }
      for (let k = 0; k < 28; k++) {
        c.fillStyle = k % 2 ? '#fff4cc' : accent
        c.beginPath()
        c.arc(-110 + rng() * 220, -105 + rng() * 98, 1.8 + rng() * 3.2, 0, Math.PI * 2)
        c.fill()
      }
    } else if (motif === 'tower') {
      // Twin skyscrapers & sky bridge silhouette
      c.fillStyle = '#152030'
      for (const [bx, bw, bh] of [
        [-90, 32, 84],
        [-48, 36, 128],
        [4, 36, 128],
        [50, 34, 92],
      ]) {
        c.fillRect(bx, -bh, bw, bh)
        c.fillStyle = accent
        for (let y = -bh + 10; y < -10; y += 12) {
          c.fillRect(bx + 5, y, bw - 10, 4)
        }
        c.fillStyle = '#152030'
      }
      c.fillStyle = '#d9e7f5'
      c.fillRect(-52, -112, 96, 14)
    } else if (motif === 'castle') {
      // Tiered castle keep silhouette
      c.fillStyle = '#142028'
      c.fillRect(-68, -22, 136, 22)
      for (let t = 0; t < 4; t++) {
        const tw = 96 - t * 18
        const ty = -24 - t * 24
        c.fillStyle = '#f8f4e8'
        c.fillRect(-tw * 0.42, ty - 18, tw * 0.84, 18)
        c.fillStyle = '#1f4540'
        c.beginPath()
        c.moveTo(-tw * 0.62, ty - 16)
        c.lineTo(0, ty - 30)
        c.lineTo(tw * 0.62, ty - 16)
        c.closePath()
        c.fill()
      }
      c.fillStyle = accent
      c.fillRect(-10, -124, 20, 6)
    } else if (motif === 'train') {
      // Streamlined express nose + speed lines
      c.fillStyle = '#f5f7fa'
      c.beginPath()
      c.moveTo(-110, -14)
      c.lineTo(70, -14)
      c.quadraticCurveTo(108, -14, 114, -26)
      c.quadraticCurveTo(96, -54, 48, -58)
      c.lineTo(-110, -58)
      c.closePath()
      c.fill()
      c.fillStyle = accent
      c.fillRect(-110, -30, 212, 8)
      c.fillStyle = '#1c2838'
      for (let wIdx = 0; wIdx < 5; wIdx++) c.fillRect(-98 + wIdx * 28, -50, 20, 14)
      c.fillRect(46, -50, 32, 14)
      c.fillStyle = '#101824'
      c.fillRect(-120, -12, 240, 8)
    } else if (motif === 'water') {
      // Arched river bridge + shimmering reflections
      c.strokeStyle = '#f5f6f8'
      c.lineWidth = 6
      c.beginPath()
      c.arc(0, 4, 82, Math.PI, 0)
      c.stroke()
      c.fillStyle = '#162436'
      c.fillRect(-110, -14, 220, 12)
      for (let j = 0; j < 26; j++) {
        c.fillStyle = j % 3 === 0 ? accent : '#ffffff66'
        c.fillRect(-100 + rng() * 190, 8 + rng() * 54, 16 + rng() * 28, 2.5)
      }
    } else if (motif === 'shrine') {
      // Vermilion torii gate silhouette
      c.fillStyle = '#d43628'
      c.fillRect(-52, -96, 12, 96)
      c.fillRect(40, -96, 12, 96)
      c.fillRect(-68, -80, 136, 10)
      c.fillRect(-76, -104, 152, 14)
      c.fillStyle = '#1a1d24'
      c.fillRect(-82, -110, 164, 7)
    } else {
      // Glowing festive Osaka lanterns
      for (const [lx, ly, lr] of [
        [-58, -54, 24],
        [0, -68, 28],
        [60, -48, 24],
      ]) {
        c.fillStyle = accent
        c.beginPath()
        c.ellipse(lx, ly, lr * 0.78, lr, 0, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#231820'
        c.fillRect(lx - lr * 0.45, ly - lr - 4, lr * 0.9, 6)
        c.fillRect(lx - lr * 0.45, ly + lr - 2, lr * 0.9, 6)
      }
    }
    c.restore()

    // Left typography column with crisp readability bar
    c.fillStyle = accent
    c.fillRect(width * 0.05, height * 0.14, width * 0.015, height * 0.56)
    label(c, jp, width * 0.09, height * 0.30, height * 0.16, '#ffffff', 820, 'left', width * 0.54)
    label(c, en, width * 0.09, height * 0.52, height * 0.092, accent, 720, 'left', width * 0.54)
    label(c, sub, width * 0.09, height * 0.66, height * 0.068, '#e4ecf5', 600, 'left', width * 0.54)

    // Bottom sponsor hairline
    c.fillStyle = '#0e1622b0'
    c.fillRect(0, height * 0.84, width, height * 0.16)
    label(c, 'JR OSAKA  ×  OSAKA METRO', width * 0.06, height * 0.92, height * 0.065, '#f2f5fa', 680, 'left', width * 0.64)
    label(c, 'UMEDA', width * 0.94, height * 0.92, height * 0.065, accent, 760, 'right', width * 0.25)
  })
}

export function midoExit9EscalatorPosters(
  b: Shop,
  centerX: number,
  fromZ: number,
  toZ: number,
  halfWidth: number,
): void {
  // Escalator descends south from (toZ=16.3, y=0) to (fromZ=28.3, y=-6).
  // Exact 14-poster layout (7 per wall): top large (1.456×1.030), 5 stepped
  // medium (0.977×0.697), bottom large (1.456×1.030).
  const run = fromZ - toZ // 12.0 m
  const treadY = (z: number) => -6 * Math.max(0, Math.min(1, (z - toZ) / run))
  const slots: readonly [z: number, y: number, w: number, h: number][] = [
    [toZ + 0.95, 1.82, 1.456, 1.03],
    [toZ + 2.55, treadY(toZ + 2.55) + 2.02, 0.977, 0.697],
    [toZ + 3.85, treadY(toZ + 3.85) + 2.02, 0.977, 0.697],
    [toZ + 5.15, treadY(toZ + 5.15) + 2.02, 0.977, 0.697],
    [toZ + 6.45, treadY(toZ + 6.45) + 2.02, 0.977, 0.697],
    [toZ + 7.75, treadY(toZ + 7.75) + 2.02, 0.977, 0.697],
    [fromZ - 1.5, -3.02, 1.456, 1.03],
  ]

  // Granite side walls sit at centerX ± (halfWidth + 0.02); mount slim satin
  // aluminum frames cleanly >= 0.028 m proud of the wall face (zero z-fighting,
  // and bottom edge stays >= 0.27 m above the 1.08 m escalator handrail).
  for (const [i, [z, y, w, h]] of slots.entries()) {
    const westPoster = paintExit9Poster(exit9WestCards[i], w, h, 900 + i * 17)
    const eastPoster = paintExit9Poster(exit9EastCards[i], w, h, 950 + i * 19)

    // West wall A (inner wall face at centerX - halfWidth - 0.02, facing +X)
    const wxFrame = centerX - halfWidth + 0.014
    b.block(wxFrame, y, z, 0.024, h + 0.044, w + 0.044, 0x565a5e, steel)
    b.stamp(westPoster, wxFrame + 0.016, y, z, w, h, side)

    // East wall B (inner wall face at centerX + halfWidth + 0.02, facing -X)
    const exFrame = centerX + halfWidth - 0.014
    b.block(exFrame, y, z, 0.024, h + 0.044, w + 0.044, 0x565a5e, steel)
    b.stamp(eastPoster, exFrame - 0.016, y, z, w, h, -side)
  }
}
