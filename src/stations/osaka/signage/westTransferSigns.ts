import * as T from 'three'
import { canvas, label, steel, type Batch } from '../../../core/art.ts'
import { onward } from './jrWaymarks.ts'
import { transferLegend } from './westPlatformSigns.ts'
import {
  liftWall,
  linkHall,
  linkPiers,
  transferLifts,
  umekitaBank,
  westBank,
} from '../station/westTransferLayout.ts'
import {
  JR,
  JR_LINES,
  drawArrow,
  drawFloorCircle,
  drawLineBadge,
  drawPictogram,
  hangingLightbox,
  signMaterial,
  type JrLineCode,
} from './index.ts'

const black = JR.darkBg,
  white = JR.whiteBg,
  gold = JR.exitBg
const graphite = 0x292b2d,
  metal = 0x888e91
type Ink = CanvasRenderingContext2D
type Service = [string, JrLineCode | '', string, string]
const services: Service[] = [
  ['1・2', 'O', '大阪環状線', 'Osaka Loop Line'],
  ['3・4', 'G', 'JR宝塚線', 'JR Takarazuka Line'],
  ['5・6', 'A', 'JR神戸線', 'JR Kobe Line'],
  ['7–10', 'A', 'JR京都線', 'JR Kyoto Line'],
  ['11', '', '特急サンダーバード', 'THUNDERBIRD'],
]
function lines(c: Ink) {
  for (const [i, [number, code, jp, en]] of services.entries()) {
    const x = 188 + i * 282
    if (i > 0) {
      c.fillStyle = '#474e5a'
      c.fillRect(x - 6, 30, 3, 212)
    }
    label(c, number, x + 132, 76, 102, white, 680, 'center', 240)
    if (code) {
      drawLineBadge(c, x + 36, 184, 52, code)
    }
    const left = x + (code ? 70 : 12)
    label(c, jp, left, 166, 33, white, 700, 'left', 194)
    label(c, en, left, 204, 24, JR.darkMuted, 540, 'left', 198)
  }
}

// Yellow fields point to exits, not to the trains. Westbound walkers
// see the grouped platform spans, northbound walkers see HARUKA / F.
function directory(north: boolean, descending: boolean) {
  const map = canvas(2560, 272, (c) => {
    c.fillStyle = north ? white : black
    c.fillRect(0, 0, 2560, 272)
    const dir = descending ? 'down' : 'up'
    drawArrow(c, 92, 136, 128, dir, north ? JR.exitInk : white)
    if (north) {
      transferLegend(c, 218, 0, 614, 272)
    } else lines(c)
    const start = north ? 882 : 1608
    c.fillStyle = gold
    c.fillRect(start, 0, 2560 - start, 272)
    drawArrow(c, start + 82, 136, 128, dir, JR.exitInk)
    const title = north ? 'うめきた地下出口' : '西出口'
    label(c, title, start + 188, 72, 86, JR.exitInk, 760, 'left', north ? 738 : 307)
    label(
      c,
      north ? 'Umekita Underground Exit' : 'West Exit',
      start + 188,
      160,
      50,
      JR.exitInk,
      620,
      'left',
      north ? 716 : 270,
    )
    label(c, north ? '우메키타 지하 출구' : '서쪽 출구', start + 190, 222, 32, '#24272e', 580)
    const badge = north ? 1876 : 2158
    drawFloorCircle(c, badge, 74, 102, north ? 'B1' : '1F', JR.exitInk, gold)
    const [a, A, b, B] = onward[north ? 'うめきた地下口' : '西口']
    for (const [y, jp, en] of [
      [64, a, A],
      [194, b, B],
    ] as const) {
      const x = badge + 86,
        w = 2524 - x
      label(c, jp, x, y - 14, 44, JR.exitInk, 720, 'left', w)
      label(c, en, x, y + 34, 30, '#24272e', 560, 'left', w)
    }
  })
  return new T.MeshBasicMaterial({ name: north ? 'To Umekita' : 'To West Gate', map, toneMapped: false })
}

function blade(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  top: number,
  front: T.Material,
  back: T.Material,
  rodScales: readonly number[] = [-0.4, 0, 0.4],
) {
  const h = (w * 272) / 2560
  b.block(x, y, z, w + 0.096, h + 0.085, 0.176, graphite, steel)
  for (const d of [-1, 1]) {
    b.wall(x, y, z + d * 0.092, w, h, d < 0 ? Math.PI : 0, d > 0 ? front : back)
    b.block(x, y + d * (h / 2 + 0.028), z, w + 0.118, 0.04, 0.197, metal, steel)
  }
  for (const scale of rodScales) {
    const u = x + scale * w
    const base = y + h / 2 + 0.031
    b.block(u, (base + top) / 2, z, 0.059, top - base, 0.058, graphite, steel)
    b.block(u, top - 0.02, z, 0.262, 0.044, 0.166, metal, steel)
    b.block(u, base + 0.028, z, 0.193, 0.08, 0.123, graphite, steel)
    for (const j of [-1, 1])
      b.pipe(u + j * 0.068, base + 0.04, z, u + j * 0.02, base + 0.152, z, 0.014, metal, steel)
  }
}

function pierGuide(north: boolean) {
  const map = canvas(496, 1240, (c) => {
    c.fillStyle = black
    c.fillRect(0, 0, 496, 1240)
    c.fillStyle = gold
    c.fillRect(0, 0, 496, 235)
    label(c, north ? 'うめきた地下出口' : '西出口', 30, 58, 50, JR.exitInk, 760, 'left', 340)
    label(c, north ? 'Umekita Underground Exit' : 'West Exit', 30, 118, 28, '#24272e', 600, 'left', 340)
    drawFloorCircle(c, 74, 184, 72, north ? 'B1' : '1F', JR.exitInk, gold)
    drawArrow(c, 424, 118, 88, 'up', JR.exitInk)
    if (north) {
      transferLegend(c, 0, 251, 496, 228)
      for (const [j, [n, lineCode, jp, en]] of [
        ['21', 'O', '関西空港・和歌山', 'Kansai-airport / Wakayama'],
        ['22・23', 'F', 'おおさか東線', 'Osaka Higashi Line'],
        ['24', 'A', '新大阪・京都', 'Shin-Osaka / Kyoto'],
      ].entries() as IterableIterator<[number, [string, JrLineCode, string, string]]>) {
        const y = 566 + j * 201
        label(c, n, 29, y - 29, 58, white, 740)
        drawLineBadge(c, 260, y - 34, 54, lineCode)
        label(c, jp, 29, y + 37, 40, white, 700, 'left', 350)
        label(c, en, 29, y + 93, 27, JR.darkMuted, 560, 'left', 350)
        drawArrow(c, 428, y + 20, 72, 'up', white)
        c.fillStyle = '#4a505c'
        c.fillRect(26, y + 144, 445, 2)
      }
    } else {
      for (const [i, [n, code, jp, en]] of services.entries()) {
        const y = 344 + i * 192
        label(c, n, 21, y - 39, 64, white, 700)
        if (code) {
          // Uses drawLineBadge so G renders high-contrast black ink on yellow!
          drawLineBadge(c, 254, y - 44, 62, code)
        }
        label(c, jp, 23, y + 26, 38, white, 700, 'left', 346)
        label(c, en, 24, y + 68, 26, JR.darkMuted, 540, 'left', 344)
        drawArrow(c, 425, y, 76, 'up', white)
        c.fillStyle = '#4a505c'
        c.fillRect(24, y + 98, 446, 2)
      }
    }
  })
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function accessibleLiftFace(toUmekita: boolean, departing: boolean) {
  const key = `west-transfer-lift-${toUmekita ? 'umekita' : 'west'}-${departing ? 'depart' : 'arrive'}`
  const texts = toUmekita
    ? [
        '21–24',
        'うめきた地下口',
        'Umekita Underground Exit',
        'B1',
        departing ? 'うめきたエレベーター乗換 約60m' : 'うめきたエレベーター',
        departing ? 'Accessible Lift ~60m' : 'Direct Lift to B1',
      ]
    : [
        '1–11',
        '西口',
        'West Exit',
        '1F',
        departing ? '西口エレベーター乗換 約60m' : '西口エレベーター',
        departing ? 'Accessible Lift ~60m' : 'Direct Lift to 1F',
      ]
  return signMaterial(
    key,
    2.84,
    0.56,
    (c, w, h) => {
      const splitX = Math.round(w * 0.44)
      const leftBg = toUmekita ? white : black
      const leftFg = toUmekita ? JR.exitInk : white
      const leftSub = toUmekita ? '#343942' : JR.darkMuted
      c.fillStyle = leftBg
      c.fillRect(0, 0, splitX, h)

      drawArrow(c, w * 0.055, h * 0.5, h * 0.48, 'up', leftFg)

      // Unified accessibility badge: wheelchair + elevator pictograms
      const badgeX = w * 0.112
      const badgeY = h * 0.14
      const badgeW = w * 0.128
      const badgeH = h * 0.72
      c.fillStyle = '#174a96'
      c.beginPath()
      c.roundRect(badgeX, badgeY, badgeW, badgeH, h * 0.06)
      c.fill()
      drawPictogram(c, badgeX + badgeW * 0.27, h * 0.5, h * 0.36, 'wheelchair', '#ffffff', '#174a96')
      c.fillStyle = 'rgba(255,255,255,0.34)'
      c.fillRect(badgeX + badgeW * 0.51, badgeY + h * 0.12, 2, badgeH - h * 0.24)
      drawPictogram(c, badgeX + badgeW * 0.76, h * 0.5, h * 0.36, 'elevator', '#ffffff', '#174a96')

      const tx = w * 0.254
      const tAvail = splitX - tx - w * 0.014
      label(c, toUmekita ? '21–24' : '1–11', tx, h * 0.34, h * 0.3, leftFg, 800, 'left', tAvail * 0.6)
      label(c, '番のりば', tx + tAvail * 0.62, h * 0.37, h * 0.135, leftSub, 660, 'left', tAvail * 0.38)
      if (toUmekita) {
        const bsz = h * 0.175
        drawLineBadge(c, tx + bsz * 0.5, h * 0.72, bsz, 'F')
        label(c, 'おおさか東線', tx + bsz + 10, h * 0.66, h * 0.11, leftFg, 700, 'left', tAvail - bsz - 12)
        label(c, 'HARUKA · KUROSHIO', tx + bsz + 10, h * 0.84, h * 0.08, leftSub, 560, 'left', tAvail - bsz - 12)
      } else {
        const bsz = h * 0.16
        const codes: readonly JrLineCode[] = ['O', 'G', 'A']
        for (const [i, code] of codes.entries()) {
          drawLineBadge(c, tx + bsz * 0.5 + i * (bsz + 8), h * 0.72, bsz, code)
        }
        const after = tx + codes.length * (bsz + 8) + 4
        label(c, 'JR Lines', after, h * 0.73, h * 0.095, leftSub, 580, 'left', Math.max(40, splitX - after - 10))
      }

      // Right yellow JR exit & transfer guidance block
      c.fillStyle = gold
      c.fillRect(splitX, 0, w - splitX, h)
      c.fillStyle = '#14161a'
      c.fillRect(splitX - 2, 0, 4, h)

      drawFloorCircle(c, splitX + w * 0.056, h * 0.5, h * 0.48, toUmekita ? 'B1' : '1F', JR.exitInk, gold)

      const ex = splitX + w * 0.114
      const eAvail = w - ex - w * 0.022
      label(c, toUmekita ? 'うめきた地下口' : '西口・西出口', ex, h * 0.25, h * 0.24, JR.exitInk, 820, 'left', eAvail)
      label(
        c,
        toUmekita ? 'Umekita Underground Exit' : 'West Exit · Platforms 1–11',
        ex,
        h * 0.53,
        h * 0.135,
        '#24272e',
        620,
        'left',
        eAvail,
      )

      const pillY = h * 0.69
      const pillH = h * 0.22
      c.fillStyle = black
      c.beginPath()
      c.roundRect(ex, pillY, eAvail, pillH, h * 0.03)
      c.fill()
      const pillCy = pillY + pillH * 0.52
      const jpSub = departing
        ? toUmekita
          ? 'うめきたエレベーター乗換 約60m'
          : '西口エレベーター乗換 約60m'
        : toUmekita
          ? 'うめきたエレベーター（B1直通）'
          : '西口エレベーター（1F直通）'
      const enSub = departing
        ? 'Accessible Lift ~60m'
        : toUmekita
          ? 'Direct Lift to B1'
          : 'Direct Lift to 1F'
      label(c, jpSub, ex + 14, pillCy, h * 0.1, gold, 740, 'left', eAvail * 0.58)
      label(c, enSub, ex + eAvail - 14, pillCy, h * 0.088, '#f8f7f2', 580, 'right', eAvail * 0.36)
    },
    {
      pxPerMeter: 460,
      maxW: 1280,
      maxH: 320,
      name: `Accessible transfer lift sign ${toUmekita ? 'Umekita' : 'West Gate'}`,
      theme: 'jrDark',
      arrows: ['up'],
      texts,
      role: 'jr-accessible-transfer',
    },
  )
}

function accessibleLiftSigns(b: Batch, ceiling: number) {
  // Opposite-facing accessible hanging signs directly in front of B2 lifts AB (z≈-63) & AC (z≈-115.25).
  // Front (rot=0, normal +Z) is seen looking NORTH (-Z); Back (rot=π, normal -Z) is seen looking SOUTH (+Z).
  const abX = transferLifts[0].x
  const acX = transferLifts[1].x
  const signY = -8.7
  const signW = 2.84
  const signH = 0.56

  // Lift AB (z=-58.23, B2 door faces -Z north): departing north -> Umekita (~60m); approaching south -> West Gate lift.
  hangingLightbox(b, {
    x: abX,
    y: signY,
    z: -63.05,
    w: signW,
    h: signH,
    rot: 0,
    front: accessibleLiftFace(true, true),
    back: accessibleLiftFace(false, false),
    ceilingY: ceiling,
    depth: 0.11,
    rods: 2,
    theme: 'jrDark',
  })

  // Lift AC (z=-120.35, B2 door faces +Z south): approaching north -> Umekita lift; departing south -> West Gate (~60m).
  hangingLightbox(b, {
    x: acX,
    y: signY,
    z: -115.25,
    w: signW,
    h: signH,
    rot: 0,
    front: accessibleLiftFace(true, false),
    back: accessibleLiftFace(false, true),
    ceilingY: ceiling,
    depth: 0.11,
    rods: 2,
    theme: 'jrDark',
  })
}

function distancePlaqueFace(umekitaOnLeft: boolean, liftAisle: boolean) {
  const key = `west-transfer-dist-${umekitaOnLeft ? 'ul' : 'ur'}-${liftAisle ? 'lift' : 'main'}`
  const texts = [
    '西口まで 約100m',
    'Approx. 100m to West Gate',
    'うめきた地下口・21–24番のりばまで 約80m',
    'Approx. 80m to Umekita Platforms 21–24',
  ]
  return signMaterial(
    key,
    2.24,
    0.52,
    (c, w, h) => {
      c.fillStyle = black
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#3c424c'
      c.fillRect(0, 0, w, 4)
      c.fillStyle = gold
      c.fillRect(0, h - 6, w, 6)

      const half = w * 0.5
      c.fillStyle = '#4a505c'
      c.fillRect(half - 1.5, h * 0.1, 3, h * 0.8)

      const drawHalf = (x0: number, dir: 'left' | 'right', isUmekita: boolean) => {
        const pad = w * 0.018
        const arrowSize = h * 0.42
        const arrowCx = dir === 'left' ? x0 + pad + arrowSize * 0.5 : x0 + half - pad - arrowSize * 0.5
        drawArrow(c, arrowCx, h * 0.5, arrowSize, dir, isUmekita ? white : gold)

        const contentL = dir === 'left' ? x0 + pad + arrowSize + pad * 0.9 : x0 + pad * 1.1
        const contentR = dir === 'right' ? x0 + half - pad - arrowSize - pad * 0.9 : x0 + half - pad * 1.1
        const avail = Math.max(80, contentR - contentL)

        // Header line with floor/line badge + optional wheelchair icon in lift corridor
        let hx = contentL
        const bsz = h * 0.18
        drawFloorCircle(c, hx + bsz * 0.5, h * 0.23, bsz, isUmekita ? 'B1' : '1F', gold, JR.exitInk)
        hx += bsz + 8
        if (liftAisle) {
          drawPictogram(c, hx + bsz * 0.5, h * 0.23, bsz * 0.95, 'wheelchair', '#7cc4ff', black)
          hx += bsz + 8
        }
        const headAvail = Math.max(60, contentR - hx)
        label(
          c,
          isUmekita ? 'うめきた地下口・21–24番のりばまで' : '西口・1–11番のりばまで',
          hx,
          h * 0.24,
          h * 0.115,
          isUmekita ? white : gold,
          740,
          'left',
          headAvail,
        )

        // Prominent distance callout
        const distText = isUmekita ? '約80m' : '約100m'
        label(c, distText, contentL, h * 0.56, h * 0.255, isUmekita ? '#ffffff' : gold, 840, 'left', avail * 0.48)
        label(
          c,
          isUmekita ? 'うめきた地下口まで' : '西口まで',
          contentL + avail * 0.5,
          h * 0.58,
          h * 0.115,
          JR.darkMuted,
          620,
          'left',
          avail * 0.5,
        )

        // Pure English subtitle
        label(
          c,
          isUmekita ? 'Approx. 80m to Umekita Platforms 21–24' : 'Approx. 100m to West Gate',
          contentL,
          h * 0.83,
          h * 0.088,
          '#d4dae3',
          560,
          'left',
          avail,
        )
      }

      drawHalf(0, 'left', umekitaOnLeft)
      drawHalf(half, 'right', !umekitaOnLeft)
    },
    {
      pxPerMeter: 460,
      maxW: 1152,
      maxH: 320,
      name: `Corridor distance plaque ${umekitaOnLeft ? 'east' : 'west'}`,
      theme: 'jrDark',
      arrows: ['left', 'right'],
      texts,
      role: 'jr-corridor-distance',
    },
  )
}

function corridorDistancePlaques(b: Batch) {
  const y = linkHall.y + 1.72
  const w = 2.24
  const h = 0.52
  const eastMain = distancePlaqueFace(true, false)
  const westMain = distancePlaqueFace(false, false)
  const eastLift = distancePlaqueFace(true, true)
  const westLift = distancePlaqueFace(false, true)

  const mount = (xWall: number, z: number, inward: -1 | 1, mat: T.MeshBasicMaterial) => {
    const rot = inward > 0 ? Math.PI / 2 : -Math.PI / 2
    // Backing centered 0.034 m off wall datum (proud of 0.022 m vertical seam strips),
    // FrontSide graphic face at 0.054 m (0.0425 m proud of finished enamel wall -> zero z-fighting).
    b.block(xWall + inward * 0.034, y, z, 0.024, h + 0.044, w + 0.048, graphite, steel)
    b.block(xWall + inward * 0.038, y + h / 2 + 0.024, z, 0.028, 0.014, w + 0.054, metal, steel)
    b.block(xWall + inward * 0.038, y - h / 2 - 0.024, z, 0.028, 0.014, w + 0.054, metal, steel)
    b.wall(xWall + inward * 0.054, y, z, w, h, rot, mat)
  }

  // East wall (x=-175, inward=-1, rot=-π/2 -> left=-Z Umekita, right=+Z West Gate)
  for (const z of [-85.62, -94.3, -114.55]) mount(linkHall.x1, z, -1, eastMain)
  // West wall (x=-191, inward=+1, rot=+π/2 -> left=+Z West Gate, right=-Z Umekita)
  mount(linkHall.x0, -73.6, 1, westLift)
  for (const z of [-94.3, -110.55]) mount(linkHall.x0, z, 1, westMain)
  // South lift corridor east partition wall (x=liftWall=-187, inward=-1, rot=-π/2)
  mount(liftWall, -69.7, -1, eastLift)
}

export function hydrantCabinetFace() {
  return signMaterial(
    'west-transfer-hydrant-intercom',
    0.86,
    1.54,
    (c, w, h) => {
      // Brushed stainless steel recessed cabinet surface
      const bg = c.createLinearGradient(0, 0, w, 0)
      bg.addColorStop(0, '#c7cbcf')
      bg.addColorStop(0.28, '#d9dcdf')
      bg.addColorStop(0.65, '#bfc4c8')
      bg.addColorStop(1, '#aeb3b8')
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)

      c.strokeStyle = '#5c6168'
      c.lineWidth = 4
      c.strokeRect(4, 4, w - 8, h - 8)

      // Crimson fire hydrant header band
      const headH = h * 0.115
      c.fillStyle = '#c8231e'
      c.fillRect(10, 10, w - 20, headH)
      label(c, '消 火 栓', w * 0.5, 10 + headH * 0.42, headH * 0.5, '#ffffff', 840, 'center', w - 40)
      label(c, 'FIRE HYDRANT', w * 0.5, 10 + headH * 0.81, headH * 0.23, '#ffe4df', 660, 'center', w - 40)

      // Upper emergency fire alarm + intercom compartment
      const upY = 10 + headH + 10
      const upH = h * 0.255
      c.fillStyle = '#c2c6ca'
      c.fillRect(12, upY, w - 24, upH)
      c.strokeStyle = '#52575e'
      c.lineWidth = 3
      c.strokeRect(12, upY, w - 24, upH)
      c.fillStyle = '#52575e'
      c.fillRect(w * 0.5 - 1.5, upY + 6, 3, upH - 12)

      // Left: Fire alarm push-button ("発信機")
      const lCx = w * 0.265
      const btnCy = upY + upH * 0.43
      const btnR = Math.min(w * 0.115, upH * 0.23)
      c.fillStyle = '#e8eaec'
      c.beginPath()
      c.arc(lCx, btnCy, btnR * 1.18, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#cf241f'
      c.beginPath()
      c.arc(lCx, btnCy, btnR, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(lCx, btnCy, btnR * 0.48, 0, Math.PI * 2)
      c.fill()
      label(c, '押す', lCx, btnCy + 1, btnR * 0.44, '#b81d18', 800, 'center', btnR * 0.85)
      label(c, '発信機', lCx, upY + upH * 0.77, upH * 0.12, '#1d2026', 760, 'center', w * 0.4)
      label(c, 'FIRE ALARM', lCx, upY + upH * 0.9, upH * 0.08, '#464b54', 600, 'center', w * 0.4)

      // Right: Emergency intercom ("非常通報装置")
      const rCx = w * 0.735
      const grW = w * 0.3
      const grH = upH * 0.32
      c.fillStyle = '#2d3138'
      c.beginPath()
      c.roundRect(rCx - grW / 2, upY + upH * 0.14, grW, grH, 6)
      c.fill()
      c.fillStyle = '#6c727c'
      for (let i = 0; i < 5; i++) {
        c.fillRect(rCx - grW * 0.38, upY + upH * 0.19 + i * (grH * 0.15), grW * 0.76, 3)
      }
      c.fillStyle = '#d93526'
      c.beginPath()
      c.roundRect(rCx - grW * 0.22, upY + upH * 0.51, grW * 0.44, upH * 0.14, 5)
      c.fill()
      label(c, '通話', rCx, upY + upH * 0.58, upH * 0.09, '#ffffff', 760, 'center', grW * 0.4)
      label(c, '非常通報装置', rCx, upY + upH * 0.77, upH * 0.11, '#b81e19', 780, 'center', w * 0.42)
      label(c, 'EMERGENCY INTERCOM', rCx, upY + upH * 0.9, upH * 0.068, '#464b54', 600, 'center', w * 0.42)

      // Lower recessed hose cabinet door
      const lowY = upY + upH + 12
      const lowH = h - lowY - 12
      c.fillStyle = '#c8ccd0'
      c.fillRect(14, lowY, w - 28, lowH)
      c.strokeStyle = '#555a61'
      c.lineWidth = 3
      c.strokeRect(14, lowY, w - 28, lowH)

      c.fillStyle = '#c8231e'
      c.fillRect(24, lowY + 18, w - 48, 8)
      label(c, '屋内消火栓', w * 0.5, lowY + lowH * 0.28, w * 0.105, '#b81e19', 820, 'center', w - 64)
      label(c, 'INDOOR FIRE HYDRANT', w * 0.5, lowY + lowH * 0.39, w * 0.052, '#3a3f47', 640, 'center', w - 64)

      // Recessed door handle cavity
      c.fillStyle = '#6c7178'
      c.beginPath()
      c.roundRect(w - 56, lowY + lowH * 0.44, 24, lowH * 0.22, 4)
      c.fill()
      c.fillStyle = '#383c42'
      c.fillRect(w - 50, lowY + lowH * 0.47, 12, lowH * 0.16)

      // Bottom safety inspection notice plate
      const plateY = lowY + lowH * 0.76
      c.fillStyle = '#f2f3f0'
      c.fillRect(36, plateY, w - 72, lowH * 0.16)
      c.strokeStyle = '#8b9098'
      c.lineWidth = 2
      c.strokeRect(36, plateY, w - 72, lowH * 0.16)
      label(c, '非常時以外は触れないでください', w * 0.5, plateY + lowH * 0.058, w * 0.044, '#1e2228', 700, 'center', w - 92)
      label(c, 'FOR EMERGENCY USE ONLY', w * 0.5, plateY + lowH * 0.118, w * 0.038, '#555b64', 600, 'center', w - 92)
    },
    {
      pxPerMeter: 480,
      maxW: 512,
      maxH: 768,
      lit: false,
      name: 'B2 transfer fire hydrant cabinet',
      theme: 'alert',
      texts: ['消火栓', 'FIRE HYDRANT', '非常通報装置', 'EMERGENCY INTERCOM', 'FOR EMERGENCY USE ONLY'],
      role: 'jr-safety-cabinet',
    },
  )
}

function portalNorthHeaderFace() {
  return signMaterial(
    'umekita-b1-transfer-portal-north',
    5.6,
    0.54,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#22262d')
      grad.addColorStop(1, '#14171c')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#6c727d'
      c.fillRect(0, 0, w, 3)
      c.fillRect(0, h - 3, w, 3)

      const splitX = Math.round(w * 0.735)
      drawArrow(c, w * 0.036, h * 0.5, h * 0.52, 'down', '#ffffff')

      // JR exit yellow pill badge
      const pillX = w * 0.07
      const pillW = w * 0.146
      const pillH = h * 0.72
      const pillY = (h - pillH) * 0.5
      c.fillStyle = gold
      c.beginPath()
      c.roundRect(pillX, pillY, pillW, pillH, 8)
      c.fill()
      drawFloorCircle(c, pillX + pillH * 0.42, h * 0.5, pillH * 0.62, '1F', JR.exitInk, gold)
      const ptX = pillX + pillH * 0.82
      const ptW = pillW - pillH * 0.88
      label(c, '西出口', ptX, h * 0.37, h * 0.25, JR.exitInk, 820, 'left', ptW)
      label(c, 'West Exit', ptX, h * 0.68, h * 0.145, '#24272e', 620, 'left', ptW)

      // Line badges O / G / A
      const bsz = h * 0.3
      const bx0 = pillX + pillW + w * 0.018
      const codes: readonly JrLineCode[] = ['O', 'G', 'A']
      for (const [i, code] of codes.entries()) {
        drawLineBadge(c, bx0 + bsz * 0.5 + i * (bsz + 9), h * 0.5, bsz, code)
      }

      const tx = bx0 + codes.length * (bsz + 9) + w * 0.012
      const tAvail = splitX - tx - w * 0.016
      label(c, '1–11番のりば・西口連絡通路', tx, h * 0.36, h * 0.3, '#f8f7f2', 820, 'left', tAvail)
      label(c, 'West Gate Transfer · Platforms 1–11', tx, h * 0.73, h * 0.175, '#cfd5de', 580, 'left', tAvail)

      // Right accessible transfer lift cue pointing west (-X) toward Lift AC
      c.fillStyle = '#4a505c'
      c.fillRect(splitX, h * 0.14, 3, h * 0.72)
      c.fillStyle = '#1d222b'
      c.fillRect(splitX + 3, 3, w - splitX - 3, h - 6)

      const accX = splitX + w * 0.016
      const accH = h * 0.56
      const accW = accH * 1.78
      c.fillStyle = '#174a96'
      c.beginPath()
      c.roundRect(accX, (h - accH) * 0.5, accW, accH, 6)
      c.fill()
      drawPictogram(c, accX + accW * 0.27, h * 0.5, accH * 0.72, 'wheelchair', '#ffffff', '#174a96')
      drawPictogram(c, accX + accW * 0.74, h * 0.5, accH * 0.72, 'elevator', '#ffffff', '#174a96')

      const lx = accX + accW + 14
      const arrowCx = w - w * 0.028
      const lAvail = Math.max(80, arrowCx - h * 0.26 - lx)
      label(c, 'エレベーター', lx, h * 0.37, h * 0.21, '#f8f7f2', 780, 'left', lAvail)
      label(c, 'Lift (B2)', lx, h * 0.71, h * 0.155, '#cfd5de', 580, 'left', lAvail)
      drawArrow(c, arrowCx, h * 0.5, h * 0.4, 'right', gold)
    },
    {
      pxPerMeter: 300,
      maxW: 1536,
      maxH: 256,
      name: 'Umekita B1 transfer portal header',
      theme: 'jrDark',
      arrows: ['down', 'right'],
      texts: [
        '1–11番のりば・西口連絡通路',
        'West Gate Transfer · Platforms 1–11',
        '西出口',
        'West Exit',
        '1F',
        'エレベーター',
        'Lift (B2)',
      ],
      role: 'jr-portal-header',
    },
  )
}

function portalSouthLintelFace() {
  return signMaterial(
    'umekita-b1-transfer-portal-south',
    3.0,
    0.28,
    (c, w, h) => {
      const splitX = Math.round(w * 0.56)
      // Left: JR Exit Yellow to Umekita B1 Concourse & Gate
      c.fillStyle = gold
      c.fillRect(0, 0, splitX, h)
      drawArrow(c, w * 0.036, h * 0.5, h * 0.5, 'up', JR.exitInk)
      drawFloorCircle(c, w * 0.088, h * 0.5, h * 0.5, 'B1', JR.exitInk, gold)
      const lx = w * 0.125
      const lAvail = splitX - lx - w * 0.02
      label(c, 'うめきた地下出口', lx, h * 0.36, h * 0.33, JR.exitInk, 820, 'left', lAvail)
      label(c, 'Umekita Underground Exit · B1 Concourse', lx, h * 0.74, h * 0.17, '#24272e', 600, 'left', lAvail)

      // Right: Charcoal Platform 21-24 transfer cue (NW = upLeft)
      c.fillStyle = black
      c.fillRect(splitX, 0, w - splitX, h)
      c.fillStyle = '#14161a'
      c.fillRect(splitX - 2, 0, 4, h)
      drawArrow(c, splitX + w * 0.038, h * 0.5, h * 0.48, 'upLeft', '#ffffff')
      drawLineBadge(c, splitX + w * 0.084, h * 0.5, h * 0.38, 'F')
      drawPictogram(c, splitX + w * 0.124, h * 0.5, h * 0.34, 'airplane', '#ffffff', black)
      const rx = splitX + w * 0.154
      const rAvail = w - rx - w * 0.02
      label(c, '21–24番のりば', rx, h * 0.36, h * 0.32, '#ffffff', 820, 'left', rAvail)
      label(c, 'Platforms 21–24 · HARUKA · KUROSHIO', rx, h * 0.74, h * 0.165, '#cfd5de', 560, 'left', rAvail)
    },
    {
      pxPerMeter: 340,
      maxW: 1536,
      maxH: 256,
      name: 'Umekita B1 transfer exit lintel',
      theme: 'jrExit',
      arrows: ['up', 'upLeft'],
      texts: [
        'うめきた地下出口',
        'Umekita Underground Exit · B1 Concourse',
        'B1',
        '21–24番のりば',
        'Platforms 21–24 · HARUKA · KUROSHIO',
      ],
      role: 'jr-portal-lintel',
    },
  )
}

function cornerWayfindingFace(side: 'west' | 'east', worldW: number) {
  const isWest = side === 'west'
  const toEscalator = isWest ? 'left' : 'right'
  const texts = isWest
    ? [
        '1–11番のりば・西口連絡通路',
        'West Gate Transfer · Platforms 1–11',
        '西出口',
        'West Exit',
        '1F',
        'B2 連絡エレベーター',
        'Accessible Transfer Lift (B2 · West Gate)',
      ]
    : [
        '1–11番のりば・西口連絡通路',
        'West Gate Transfer · Platforms 1–11',
        '西出口',
        'West Exit',
        '1F',
        'うめきた地下口・21–24番のりば',
        'Umekita Underground Gate · Platforms 21–24',
        'B1',
      ]

  return signMaterial(
    `umekita-b1-corner-wayfinding-${side}`,
    worldW,
    1.65,
    (c, w, h) => {
      c.fillStyle = black
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#8b919a'
      c.fillRect(0, 0, w, 5)
      c.fillStyle = '#3c424c'
      c.fillRect(0, h - 5, w, 5)

      const splitY = Math.round(h * 0.6)
      const padX = w * 0.036

      // Upper Primary Block: West Gate / Platforms 1-11 Transfer Escalators
      const arrowSize = h * 0.21
      const arrowCx = toEscalator === 'left' ? padX + arrowSize * 0.5 : w - padX - arrowSize * 0.5
      drawArrow(c, arrowCx, splitY * 0.5, arrowSize, toEscalator, gold)

      const colL = toEscalator === 'left' ? padX + arrowSize + padX * 0.85 : padX
      const colR = toEscalator === 'right' ? w - padX - arrowSize - padX * 0.85 : w - padX
      const avail = Math.max(200, colR - colL)

      // Top badge row: yellow West Exit 1F pill + O/G/A line squares + escalator/stairs pictograms
      const pillH = h * 0.145
      const pillY = h * 0.065
      const pillW = avail * 0.34
      c.fillStyle = gold
      c.beginPath()
      c.roundRect(colL, pillY, pillW, pillH, 8)
      c.fill()
      drawFloorCircle(c, colL + pillH * 0.44, pillY + pillH * 0.5, pillH * 0.66, '1F', JR.exitInk, gold)
      label(c, '西出口', colL + pillH * 0.86, pillY + pillH * 0.36, pillH * 0.4, JR.exitInk, 820, 'left', pillW - pillH * 0.96)
      label(c, 'West Exit', colL + pillH * 0.86, pillY + pillH * 0.74, pillH * 0.24, '#24272e', 620, 'left', pillW - pillH * 0.96)

      const bsz = pillH * 0.74
      let bx = colL + pillW + 22
      for (const code of ['O', 'G', 'A'] as const) {
        drawLineBadge(c, bx + bsz * 0.5, pillY + pillH * 0.5, bsz, code)
        bx += bsz + 10
      }
      drawPictogram(c, colR - bsz * 1.65, pillY + pillH * 0.5, bsz * 0.96, 'escalatorDown', '#f8f7f2', black)
      drawPictogram(c, colR - bsz * 0.5, pillY + pillH * 0.5, bsz * 0.96, 'stairs', '#f8f7f2', black)

      // Bold bilingual transfer title
      label(c, '1–11番のりば・西口連絡通路', colL, h * 0.315, h * 0.115, '#ffffff', 840, 'left', avail)
      label(c, 'West Gate Transfer · Platforms 1–11', colL, h * 0.43, h * 0.064, '#d4dae3', 600, 'left', avail)
      label(
        c,
        '大阪環状線 · JR宝塚線 · JR神戸線 · JR京都線 · 特急サンダーバード',
        colL,
        h * 0.515,
        h * 0.044,
        gold,
        660,
        'left',
        avail,
      )

      // Horizontal separator
      c.fillStyle = '#404652'
      c.fillRect(padX, splitY, w - padX * 2, 4)

      // Lower Secondary Block
      const lowY = splitY + 4
      const lowH = h - lowY - 5
      const lowCy = lowY + lowH * 0.5

      if (isWest) {
        // Points right (+Z) directly down the lift aisle to Lift AC
        c.fillStyle = '#172332'
        c.fillRect(0, lowY, w, lowH)
        const rArrowCx = w - padX - arrowSize * 0.45
        drawArrow(c, rArrowCx, lowCy, arrowSize * 0.84, 'right', gold)

        const accH = lowH * 0.56
        const accW = accH * 1.95
        c.fillStyle = '#174a96'
        c.beginPath()
        c.roundRect(padX, lowCy - accH * 0.5, accW, accH, 8)
        c.fill()
        drawPictogram(c, padX + accW * 0.27, lowCy, accH * 0.72, 'wheelchair', '#ffffff', '#174a96')
        drawPictogram(c, padX + accW * 0.74, lowCy, accH * 0.72, 'elevator', '#ffffff', '#174a96')

        const tx = padX + accW + 24
        const tAvail = rArrowCx - arrowSize * 0.5 - tx - 14
        label(c, 'B2 連絡エレベーター', tx, lowY + lowH * 0.3, lowH * 0.26, '#ffffff', 800, 'left', tAvail)
        label(
          c,
          'Accessible Transfer Lift (B2 · West Gate)',
          tx,
          lowY + lowH * 0.6,
          lowH * 0.155,
          '#d4dae3',
          580,
          'left',
          tAvail,
        )
        label(
          c,
          '車いす・ベビーカーの方はB2でエレベーター乗換',
          tx,
          lowY + lowH * 0.83,
          lowH * 0.115,
          gold,
          620,
          'left',
          tAvail,
        )
      } else {
        // East flank: guides back north (-Z -> right) into Umekita B1 concourse & 21-24
        c.fillStyle = '#20242c'
        c.fillRect(0, lowY, w, lowH)
        const rArrowCx = w - padX - arrowSize * 0.45
        drawArrow(c, rArrowCx, lowCy, arrowSize * 0.84, 'right', '#ffffff')

        const iconSz = lowH * 0.44
        drawFloorCircle(c, padX + iconSz * 0.5, lowCy, iconSz, 'B1', gold, JR.exitInk)
        drawLineBadge(c, padX + iconSz * 1.65, lowCy, iconSz * 0.9, 'F')
        drawPictogram(c, padX + iconSz * 2.7, lowCy, iconSz * 0.84, 'airplane', '#ffffff', '#20242c')

        const tx = padX + iconSz * 3.35
        const tAvail = rArrowCx - arrowSize * 0.5 - tx - 14
        label(c, 'うめきた地下口・21–24番のりば', tx, lowY + lowH * 0.3, lowH * 0.25, gold, 800, 'left', tAvail)
        label(
          c,
          'Umekita Underground Gate · Platforms 21–24',
          tx,
          lowY + lowH * 0.6,
          lowH * 0.15,
          '#d4dae3',
          580,
          'left',
          tAvail,
        )
        label(
          c,
          'グランフロント大阪 · うめきたグリーンプレイス · HARUKA',
          tx,
          lowY + lowH * 0.83,
          lowH * 0.115,
          '#c5ccd6',
          580,
          'left',
          tAvail,
        )
      }
    },
    {
      pxPerMeter: 300,
      maxW: 1152,
      maxH: 576,
      name: `Umekita B1 corner wayfinding wall ${side}`,
      theme: 'jrDark',
      arrows: isWest ? ['left', 'right'] : ['right'],
      texts,
      role: 'jr-corner-wayfinding',
    },
  )
}

function portalJambBadgeFace() {
  return signMaterial(
    'umekita-b1-portal-jamb-badge',
    0.15,
    0.45,
    (c, w, h) => {
      c.fillStyle = black
      c.fillRect(0, 0, w, h)
      c.fillStyle = gold
      c.fillRect(0, 0, w, 10)
      label(c, 'B2', w * 0.5, h * 0.16, w * 0.42, gold, 840, 'center', w * 0.86)
      c.fillStyle = '#4a505c'
      c.fillRect(w * 0.16, h * 0.25, w * 0.68, 2)
      for (const [i, ch] of [...'連絡通路'].entries()) {
        label(c, ch, w * 0.5, h * (0.35 + i * 0.128), w * 0.31, '#f8f7f2', 760, 'center')
      }
      label(c, 'WEST', w * 0.5, h * 0.89, w * 0.185, '#cfd5de', 660, 'center', w * 0.86)
    },
    {
      pxPerMeter: 640,
      maxW: 256,
      maxH: 512,
      minSide: 96,
      name: 'Umekita B1 portal jamb badge',
      theme: 'jrDark',
      texts: ['B2', '連絡通路', 'WEST'],
      role: 'jr-portal-badge',
    },
  )
}

function umekitaPortalSigns(b: Batch) {
  const { x, y, z } = umekitaBank.to // (-183, -6, -134)
  // North portal header fascia (facing -Z into Umekita B1 concourse, cleanly above z=-135.51 blade)
  b.wall(x, y + 3.96, z - 0.195, 5.6, 0.54, Math.PI, portalNorthHeaderFace())
  // South exit lintel (facing +Z toward riders ascending out of umekitaBank onto B1, strictly below sloped ribs)
  b.wall(x, y + 3.74, z + 0.155, 3.0, 0.28, 0, portalSouthLintelFace())
  // Vertical eye-level accent plaques on both charcoal portal jambs (clear of inner vertical LED trim)
  const jambBadge = portalJambBadgeFace()
  for (const s of [-1, 1]) {
    b.wall(x + s * (umekitaBank.w + 0.096), y + 1.52, z - 0.195, 0.15, 0.45, Math.PI, jambBadge)
  }
  // West & East corner wayfinding walls mounted proudly on the charcoal headhouse flanks
  // West flank (x=-186.25, rot=-π/2): faces Platforms 21-24 & Lift AC corridor
  b.wall(x - umekitaBank.w - 0.15, y + 1.85, z + 2.8, 3.8, 1.65, -Math.PI / 2, cornerWayfindingFace('west', 3.8))
  // East flank (x=-179.75, rot=+π/2): faces Umekita Ticket Gate & east B1 concourse
  b.wall(x + umekitaBank.w + 0.15, y + 1.85, z + 2.6, 3.6, 1.65, Math.PI / 2, cornerWayfindingFace('east', 3.6))
}

export function linkWayfinding(b: Batch, ceiling: number) {
  const north = directory(true, false),
    south = directory(false, false)
  // Keep all the information between the row of piers and the east wall.
  for (const z of [-91, -107]) blade(b, -180.17, -8.72, z, 7.68, ceiling, north, south)
  for (const r of [westBank, umekitaBank]) {
    const at = r.to
    const west = r === westBank
    const z = at.z + r.dz * 1.51
    blade(
      b,
      at.x,
      at.y + 3.08,
      z,
      7.65,
      west ? at.y + 3.94 : at.y + 4.29,
      west ? directory(true, true) : north,
      west ? south : directory(false, true),
      // Keep the B1 Umekita blade suspended by two outer rods (x=-186.37 / -179.63)
      // outside the charcoal portal header so zero center rod cuts the fascia text.
      west ? [-0.4, 0, 0.4] : [-0.44, 0.44],
    )
  }
  const guides = [pierGuide(false), pierGuide(true)]
  for (const { x, z, w, d } of [linkPiers[0], linkPiers[linkPiers.length - 1]]) {
    for (const s of [-1, 1]) {
      b.block(x, -10.215, z + s * (d / 2 - 0.022), w - 0.078, 2.242, 0.056, graphite, steel)
      b.wall(x, -10.215, z + s * (d / 2 + 0.008), w - 0.115, 2.13, s === 1 ? 0 : Math.PI, guides[+(s > 0)])
    }
  }
  accessibleLiftSigns(b, ceiling)
  corridorDistancePlaques(b)
  umekitaPortalSigns(b)
}
