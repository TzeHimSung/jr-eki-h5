import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, steel } from '../../../core/art.ts'
import { label } from '../../../core/canvas.ts'
import { signMaterial } from '../../../kit/signage/canvas.ts'
import {
  drawArrow,
  drawCityZoneMark,
  drawFloorCircle,
  drawLineBadgeSpec,
  drawPictogram,
  reverseArrow,
} from '../../../kit/signage/glyphs.ts'
import { hangingLightboxMesh } from '../../../kit/signage/hardware.ts'
import type { ArrowDir, Ink, LineBadgeSpec, PictogramKind, SignHardwareTheme } from '../../../kit/signage/types.ts'
import { platforms, tracks, type TokyoTrack } from '../rail/rail.ts'

export const JR_EAST_THEME = {
  green: '#008c45',
  dark: '#191d23',
  darkHi: '#242a33',
  white: '#f8f7f1',
  exitYellow: '#f5b800',
  exitInk: '#15181e',
  hardware: {
    frame: 0x242830,
    cabinet: 0x353b44,
    rod: 0x484f59,
  } satisfies SignHardwareTheme,
} as const

export type TokyoJrLineId = 'JC' | 'JK' | 'JY' | 'JU' | 'JT' | 'JO' | 'JE'

export const TOKYO_LINE_BADGES: Record<TokyoJrLineId, LineBadgeSpec> = {
  JC: {
    code: 'JC',
    bg: '#f15a22',
    fg: '#ffffff',
    band: '#f15a22',
    bandLo: '#d14714',
    bandInk: '#ffffff',
    jp: '中央線快速',
    en: 'Chuo Line Rapid',
  },
  JK: {
    code: 'JK',
    bg: '#00b2e5',
    fg: '#14171c',
    band: '#00b2e5',
    bandLo: '#0093bf',
    bandInk: '#14171c',
    jp: '京浜東北線',
    en: 'Keihin-Tohoku Line',
  },
  JY: {
    code: 'JY',
    bg: '#9acd32',
    fg: '#14171c',
    band: '#9acd32',
    bandLo: '#7ea822',
    bandInk: '#14171c',
    jp: '山手線',
    en: 'Yamanote Line',
  },
  JU: {
    code: 'JU',
    bg: '#f68b1e',
    fg: '#ffffff',
    band: '#f68b1e',
    bandLo: '#d9720e',
    bandInk: '#ffffff',
    jp: '上野東京ライン',
    en: 'Ueno-Tokyo Line',
  },
  JT: {
    code: 'JT',
    bg: '#f68b1e',
    fg: '#ffffff',
    band: '#f68b1e',
    bandLo: '#d9720e',
    bandInk: '#ffffff',
    jp: '東海道線',
    en: 'Tokaido Line',
  },
  JO: {
    code: 'JO',
    bg: '#0067c0',
    fg: '#ffffff',
    band: '#0067c0',
    bandLo: '#005199',
    bandInk: '#ffffff',
    jp: '横須賀・総武快速線',
    en: 'Yokosuka / Sobu Rapid',
  },
  JE: {
    code: 'JE',
    bg: '#c9242f',
    fg: '#ffffff',
    band: '#c9242f',
    bandLo: '#a31a23',
    bandInk: '#ffffff',
    jp: '京葉線',
    en: 'Keiyo Line',
  },
}

function paintJrEastNameplateCell(
  c: Ink,
  x0: number,
  y0: number,
  w: number,
  h: number,
  t: TokyoTrack,
  faceSign: 1 | -1,
) {
  const lineId = (t.lineCode in TOKYO_LINE_BADGES ? t.lineCode : 'JY') as TokyoJrLineId
  const badge = TOKYO_LINE_BADGES[lineId]
  const northOnLeft = faceSign > 0
  const leftStop = northOnLeft ? t.northNeighbor : t.southNeighbor
  const rightStop = northOnLeft ? t.southNeighbor : t.northNeighbor
  const arrowDir: 'left' | 'right' =
    (t.direction < 0 && northOnLeft) || (t.direction > 0 && !northOnLeft) ? 'left' : 'right'

  c.save()
  c.translate(x0, y0)
  const barY = h * 0.62
  const barH = h * 0.2
  c.fillStyle = '#fbfbf6'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#22262e'
  c.fillRect(0, 0, w, h * 0.08)

  // Three-letter station code box [TYO / JY 01] left of station name
  const codeX = w * 0.21
  const codeY = h * 0.14
  const codeW = h * 0.42
  const codeH = h * 0.42
  c.fillStyle = badge.bg
  c.beginPath()
  c.roundRect(codeX, codeY, codeW, codeH, h * 0.04)
  c.fill()
  c.fillStyle = '#181c22'
  c.beginPath()
  c.roundRect(codeX, codeY, codeW, codeH * 0.34, [h * 0.04, h * 0.04, 0, 0])
  c.fill()
  label(c, 'TYO', codeX + codeW / 2, codeY + codeH * 0.18, codeH * 0.25, '#ffffff', 820, 'center', codeW * 0.88)
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.roundRect(codeX + 4, codeY + codeH * 0.36, codeW - 8, codeH * 0.58, h * 0.025)
  c.fill()
  const [prefix, num] = t.stationCode.split(' ')
  label(c, prefix, codeX + codeW / 2, codeY + codeH * 0.53, codeH * 0.24, '#14171c', 820, 'center', codeW * 0.8)
  label(c, num ?? '01', codeX + codeW / 2, codeY + codeH * 0.78, codeH * 0.3, '#14171c', 860, 'center', codeW * 0.8)

  // Station Kanji + Furigana + Chinese/Korean + Tokyo [山][区] metropolitan marks
  label(c, '東　京', w * 0.5, h * 0.29, h * 0.27, '#14171c', 840, 'center', w * 0.34)
  label(c, 'とうきょう', w * 0.5, h * 0.5, h * 0.1, '#14171c', 740, 'center', w * 0.28)
  label(c, '东京  도쿄', w * 0.72, h * 0.32, h * 0.085, '#3b414a', 600, 'center', w * 0.16)
  drawCityZoneMark(c, w * 0.85, h * 0.28, h * 0.14, '山', '#181c22', '#ffffff')
  drawCityZoneMark(c, w * 0.91, h * 0.28, h * 0.14, '区', '#181c22', '#ffffff')

  // Signature JR East emerald-green horizontal arrow bar
  c.fillStyle = JR_EAST_THEME.green
  c.beginPath()
  if (arrowDir === 'right') {
    c.moveTo(0, barY)
    c.lineTo(w - h * 0.14, barY)
    c.lineTo(w, barY + barH / 2)
    c.lineTo(w - h * 0.14, barY + barH)
    c.lineTo(0, barY + barH)
  } else {
    c.moveTo(w, barY)
    c.lineTo(h * 0.14, barY)
    c.lineTo(0, barY + barH / 2)
    c.lineTo(h * 0.14, barY + barH)
    c.lineTo(w, barY + barH)
  }
  c.closePath()
  c.fill()

  c.fillStyle = badge.bg
  c.fillRect(w * 0.5 - barH * 0.55, barY, barH * 1.1, barH)

  label(c, 'Tōkyō', w * 0.5, h * 0.91, h * 0.115, '#14171c', 760, 'center', w * 0.26)
  if (leftStop) {
    const lx = arrowDir === 'left' ? w * 0.085 : w * 0.045
    label(c, leftStop.jp, lx, barY + barH * 0.52, barH * 0.66, '#ffffff', 760, 'left', w * 0.3)
    label(c, leftStop.en, lx, h * 0.91, h * 0.1, '#1e2228', 620, 'left', w * 0.3)
  }
  if (rightStop) {
    const rx = arrowDir === 'right' ? w * 0.915 : w * 0.955
    label(c, rightStop.jp, rx, barY + barH * 0.52, barH * 0.66, '#ffffff', 760, 'right', w * 0.3)
    label(c, rightStop.en, rx, h * 0.91, h * 0.1, '#1e2228', 620, 'right', w * 0.3)
  }
  c.restore()
}

// Single 2x5 atlas for all 10 JR East conventional station nameplates (1 draw call total!)
function jrEastNameplateAtlas(convTracks: readonly TokyoTrack[]): T.MeshBasicMaterial {
  return signMaterial(
    'tyo-jreast-nameplate-atlas',
    4.6,
    3.9,
    (c, w, h) => {
      c.fillStyle = '#181c22'
      c.fillRect(0, 0, w, h)
      const cols = 2
      const rows = 5
      const cw = w / cols
      const ch = h / rows
      for (let i = 0; i < Math.min(10, convTracks.length); i++) {
        const t = convTracks[i]
        const col = i % cols
        const row = Math.floor(i / cols)
        const faceSign: 1 | -1 = t.side < 0 ? -1 : 1
        paintJrEastNameplateCell(c, col * cw + 2, row * ch + 2, cw - 4, ch - 4, t, faceSign)
      }
    },
    {
      pxPerMeter: 360,
      maxW: 1536,
      maxH: 1280,
      name: 'JR East Tokyo Station Nameplates Atlas (Tracks 1-10)',
      theme: 'jrEastWhite',
      role: 'jr-east-nameplate-atlas',
    },
  )
}

export function jrEastStationNameplate(t: TokyoTrack, faceSign: 1 | -1): T.MeshBasicMaterial {
  return signMaterial(
    `tyo-jreast-nameplate|${t.number}|${faceSign}`,
    2.3,
    0.78,
    (c, w, h) => paintJrEastNameplateCell(c, 0, 0, w, h, t, faceSign),
    {
      pxPerMeter: 440,
      maxW: 1024,
      maxH: 384,
      name: `JR East nameplate Track ${t.number}`,
      theme: 'jrEastWhite',
      role: 'jr-east-nameplate',
    },
  )
}

export type JrEastSignSection = {
  readonly tone: 'exit' | 'white' | 'dark' | 'green'
  readonly weight?: number
  readonly arrow?: ArrowDir
  readonly arrowSide?: 'left' | 'right'
  readonly lines?: readonly TokyoJrLineId[]
  readonly icon?: PictogramKind
  readonly floor?: string
  readonly trackNum?: string
  readonly jp: string
  readonly en: string
  readonly sub?: string
}

export function jrEastOverheadMaterial(
  key: string,
  worldW: number,
  worldH: number,
  sections: readonly JrEastSignSection[],
  name = 'JR East overhead sign',
): T.MeshBasicMaterial {
  return signMaterial(
    `tyo-jreast-oh|${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = JR_EAST_THEME.dark
      c.fillRect(0, 0, w, h)
      const total = sections.reduce((sum, s) => sum + (s.weight ?? 1), 0)
      let x = 0
      for (const [idx, s] of sections.entries()) {
        const sw = (w * (s.weight ?? 1)) / total
        const bg =
          s.tone === 'exit'
            ? JR_EAST_THEME.exitYellow
            : s.tone === 'white'
              ? JR_EAST_THEME.white
              : s.tone === 'green'
                ? JR_EAST_THEME.green
                : JR_EAST_THEME.dark
        const fg = s.tone === 'exit' || s.tone === 'white' ? JR_EAST_THEME.exitInk : '#f8f9fa'
        const muted = s.tone === 'exit' || s.tone === 'white' ? '#2c3138' : '#ccd3dc'
        c.fillStyle = bg
        c.fillRect(x, 0, sw + 0.5, h)
        if (s.tone === 'dark') {
          c.fillStyle = JR_EAST_THEME.green
          c.fillRect(x, 0, sw, Math.max(5, h * 0.07))
        }
        if (idx > 0) {
          c.fillStyle = '#14171c'
          c.fillRect(x - 2, 0, 4, h)
        }

        const pad = Math.max(12, h * 0.14)
        let left = x + pad
        let right = x + sw - pad
        const cy = h * 0.52

        if (s.arrow) {
          const asz = Math.min(h * 0.52, sw * 0.16)
          const side =
            s.arrowSide ?? (s.arrow === 'right' || s.arrow === 'upRight' ? 'right' : 'left')
          if (side === 'left') {
            drawArrow(c, left + asz * 0.5, cy, asz, s.arrow, fg)
            left += asz + pad * 0.65
          } else {
            drawArrow(c, right - asz * 0.5, cy, asz, s.arrow, fg)
            right -= asz + pad * 0.65
          }
        }

        if (s.floor) {
          const d = h * 0.52
          drawFloorCircle(c, left + d / 2, cy, d, s.floor, fg, bg)
          left += d + pad * 0.55
        }

        if (s.trackNum) {
          const nw = Math.min(h * 0.85, sw * 0.24)
          const lineColor = s.lines?.[0] ? TOKYO_LINE_BADGES[s.lines[0]].bg : JR_EAST_THEME.green
          const lineFg = s.lines?.[0] ? TOKYO_LINE_BADGES[s.lines[0]].fg : '#ffffff'
          c.fillStyle = lineColor
          c.beginPath()
          c.roundRect(left, h * 0.15, nw, h * 0.72, h * 0.07)
          c.fill()
          label(c, s.trackNum, left + nw / 2, cy, h * (s.trackNum.length > 2 ? 0.36 : 0.48), lineFg, 840, 'center', nw * 0.88)
          left += nw + pad * 0.55
        }

        if (s.lines && s.lines.length > 0 && !s.trackNum) {
          const bsz = h * 0.48
          for (const lid of s.lines) {
            drawLineBadgeSpec(c, left + bsz / 2, cy, bsz, TOKYO_LINE_BADGES[lid])
            left += bsz + pad * 0.35
          }
          left += pad * 0.15
        }

        if (s.icon) {
          const isz = h * 0.5
          drawPictogram(c, right - isz / 2, cy, isz, s.icon, fg, bg)
          right -= isz + pad * 0.5
        }

        const avail = Math.max(40, right - left)
        if (s.sub) {
          label(c, s.jp, left, h * 0.3, h * 0.31, fg, 800, 'left', avail)
          label(c, s.en, left, h * 0.6, h * 0.2, muted, 600, 'left', avail)
          label(c, s.sub, left, h * 0.83, h * 0.15, muted, 520, 'left', avail)
        } else {
          label(c, s.jp, left, h * 0.37, h * 0.37, fg, 800, 'left', avail)
          label(c, s.en, left, h * 0.75, h * 0.22, muted, 580, 'left', avail)
        }
        x += sw
      }
    },
    {
      pxPerMeter: 280,
      maxW: 1280,
      maxH: 320,
      name,
      theme: 'jrEast',
      role: 'jr-east-overhead',
    },
  )
}

function flipSections(sections: readonly JrEastSignSection[]): JrEastSignSection[] {
  return [...sections].reverse().map((s) => ({
    ...s,
    arrow: reverseArrow(s.arrow),
    arrowSide: s.arrowSide ? (s.arrowSide === 'left' ? 'right' : 'left') : undefined,
  }))
}

export type JrEastSignGroups = {
  readonly b1: T.Group
  readonly f1: T.Group
  readonly elevated: T.Group
}

export function buildJrEastSigns(scene: T.Scene): JrEastSignGroups {
  const b1 = new T.Group()
  b1.name = 'signs-jreast-b1'
  const f1 = new T.Group()
  f1.name = 'signs-jreast-1f'
  const elevated = new T.Group()
  elevated.name = 'signs-jreast-elevated'
  scene.add(b1, f1, elevated)

  const bB1 = new Batch(b1)
  const b1F = new Batch(f1)
  const bPl = new Batch(elevated)

  const hang = (
    b: Batch,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rot: number,
    ceilingY: number,
    key: string,
    frontSections: readonly JrEastSignSection[],
    backSections?: readonly JrEastSignSection[],
  ) => {
    const front = jrEastOverheadMaterial(`${key}-f`, w, h, frontSections, key)
    const back = jrEastOverheadMaterial(`${key}-b`, w, h, backSections ?? flipSections(frontSections), key)
    hangingLightboxMesh(b, {
      x,
      y,
      z,
      w,
      h,
      rot,
      front,
      back,
      ceilingY,
      theme: JR_EAST_THEME.hardware,
    })
  }

  // =========================================================================
  // 1. 1F CONCOURSE & PASSAGE OVERHEAD SIGNS (y = 3.55 m, bottom = 3.24 m, ceiling = 4.60 m)
  // =========================================================================
  // 1F Central Passage (z = 0): facing East (+PI/2) & West (-PI/2)
  hang(
    b1F,
    18,
    3.55,
    0,
    5.4,
    0.62,
    -Math.PI / 2,
    4.6,
    '1f-central-west',
    [
      { tone: 'white', weight: 1.15, arrow: 'up', lines: ['JC', 'JK', 'JY'], jp: '1–6番線 中央・山手・京浜東北', en: 'Platforms 1–6 Chuo / Yamanote' },
      { tone: 'exit', weight: 0.85, arrow: 'up', jp: '八重洲中央口', en: 'Yaesu Central Exit', sub: '八重洲中央出口' },
    ],
    [
      { tone: 'exit', weight: 1.0, arrow: 'up', jp: '丸の内中央口', en: 'Marunouchi Central Exit', sub: '丸之内中央出口' },
      { tone: 'white', weight: 1.0, arrow: 'right', lines: ['JC'], jp: '1・2番線 中央線', en: 'Platforms 1–2 Chuo Line' },
    ],
  )
  hang(
    b1F,
    56,
    3.55,
    0,
    5.6,
    0.62,
    -Math.PI / 2,
    4.6,
    '1f-central-mid',
    [
      { tone: 'white', weight: 1.05, arrow: 'up', lines: ['JU', 'JT'], jp: '7–10番線 上野東京・東海道線', en: 'Platforms 7–10 Tokaido Line' },
      { tone: 'green', weight: 0.95, arrow: 'up', icon: 'shinkansen', jp: '新幹線 のりば', en: 'Shinkansen Transfer' },
    ],
    [
      { tone: 'white', weight: 1.05, arrow: 'up', lines: ['JC', 'JK', 'JY'], jp: '1–6番線 中央・山手・京浜東北', en: 'Platforms 1–6' },
      { tone: 'exit', weight: 0.95, arrow: 'up', jp: '丸の内中央口', en: 'Marunouchi Central Exit' },
    ],
  )
  // 1F North & South Passages (z = ±83)
  for (const [z, labelJp, labelEn, id] of [
    [-83, '丸の内北口・北自由通路', 'Marunouchi North / Free Passage', 'north'],
    [83, '丸の内南口・南ドーム', 'Marunouchi South / South Dome', 'south'],
  ] as const) {
    hang(
      b1F,
      24,
      3.55,
      z,
      5.0,
      0.58,
      -Math.PI / 2,
      4.6,
      `1f-${id}-w`,
      [
        { tone: 'white', weight: 1.1, arrow: 'up', lines: ['JK', 'JY', 'JT'], jp: '3–10番線 在来線', en: 'JR Conventional Lines' },
        { tone: 'exit', weight: 0.9, arrow: 'up', jp: z < 0 ? '八重洲北口' : '八重洲南口', en: z < 0 ? 'Yaesu North Exit' : 'Yaesu South Exit' },
      ],
      [
        { tone: 'exit', weight: 1.0, arrow: 'up', jp: labelJp, en: labelEn },
        { tone: 'white', weight: 1.0, arrow: 'left', lines: ['JC'], jp: '1・2番線 中央線', en: 'Chuo Line 3F' },
      ],
    )
    hang(
      b1F,
      74,
      3.55,
      z,
      4.8,
      0.58,
      -Math.PI / 2,
      4.6,
      `1f-${id}-e`,
      [
        { tone: 'green', weight: 1.1, arrow: 'up', icon: 'shinkansen', jp: '新幹線 乗換口', en: 'Shinkansen Transfer' },
        { tone: 'exit', weight: 0.9, arrow: 'up', jp: z < 0 ? '八重洲北口' : '八重洲南口', en: z < 0 ? 'Yaesu North Exit' : 'Yaesu South Exit' },
      ],
      [
        { tone: 'white', weight: 1.0, arrow: 'up', lines: ['JY', 'JK', 'JC'], jp: '1–6番線・丸の内側', en: 'Platforms 1–6 / Marunouchi' },
        { tone: 'exit', weight: 1.0, arrow: 'up', jp: labelJp, en: labelEn },
      ],
    )
  }

  // 1F North Free Passage (public free E-W link, z = -116) — reuse one shared material pair!
  for (const x of [36, 92, 148]) {
    hang(
      b1F,
      x,
      3.55,
      -116,
      4.8,
      0.58,
      -Math.PI / 2,
      4.6,
      '1f-nfree-shared',
      [
        { tone: 'exit', weight: 1.0, arrow: 'up', jp: '八重洲北口・グランルーフ', en: 'Yaesu North / GrandRoof', sub: '北自由通路（免费通道）' },
        { tone: 'white', weight: 0.9, arrow: 'right', icon: 'train', jp: 'JR線 のりば', en: 'JR Lines Gates' },
      ],
      [
        { tone: 'exit', weight: 1.0, arrow: 'up', jp: '丸の内北口・丸の内北ドーム', en: 'Marunouchi North Dome', sub: '北自由通路（免费通道）' },
        { tone: 'white', weight: 0.9, arrow: 'left', icon: 'train', jp: 'JR線 のりば', en: 'JR Lines Gates' },
      ],
    )
  }

  // 1F Platform Stairhead Track Headers on paid concourse (1-2 through 9-10)
  const platStairHeaders: readonly [x: number, num: string, lines: readonly TokyoJrLineId[], jp: string, en: string][] = [
    [12, '1・2', ['JC'], '中央線快速（3F）', 'Chuo Line Rapid · 3F'],
    [30, '3・4', ['JK', 'JY'], '京浜東北（北）・山手（内）', 'Keihin-Tohoku / Yamanote'],
    [48, '5・6', ['JY', 'JK'], '山手（外）・京浜東北（南）', 'Yamanote / Keihin-Tohoku'],
    [66, '7・8', ['JU'], '上野東京ライン', 'Ueno-Tokyo Line'],
    [84, '9・10', ['JT'], '東海道線・特急踊り子', 'Tokaido Line / Odoriko'],
  ]
  for (const [px, num, lines, jp, en] of platStairHeaders) {
    const mat = jrEastOverheadMaterial(
      `1f-stair-${num}`,
      3.6,
      0.58,
      [{ tone: 'dark', arrow: 'up', trackNum: num, lines, jp, en }],
      `Platform ${num} stair header`,
    )
    // Mounted neatly above the Central Passage north/south stairs (z = ±8.2, y = 3.55 m)
    for (const sz of [-8.2, 8.2]) {
      hangingLightboxMesh(b1F, {
        x: px,
        y: 3.55,
        z: sz,
        w: 3.6,
        h: 0.58,
        rot: sz < 0 ? 0 : Math.PI,
        front: mat,
        back: mat,
        ceilingY: 4.6,
        theme: JR_EAST_THEME.hardware,
      })
    }
  }

  // =========================================================================
  // 2. B1F CONCOURSE OVERHEAD SIGNS (y = -2.85 m, bottom = -3.13 m, ceiling = -1.60 m)
  // =========================================================================
  hang(
    bB1,
    -26,
    -2.85,
    0,
    4.6,
    0.54,
    0,
    -1.6,
    'b1-marunouchi-free',
    [
      { tone: 'exit', weight: 1.0, arrow: 'up', floor: 'B1', jp: '動輪の広場・丸の内地下南口', en: 'Wheel Plaza / Marunouchi UG South' },
      { tone: 'white', weight: 0.95, arrow: 'left', icon: 'train', jp: '丸の内地下中央口', en: 'Marunouchi UG Central Gate' },
    ],
    [
      { tone: 'exit', weight: 1.0, arrow: 'up', floor: 'B1', jp: '丸の内地下北口・大手町方面', en: 'Marunouchi UG North' },
      { tone: 'white', weight: 0.95, arrow: 'right', icon: 'train', jp: '丸の内地下中央口', en: 'Marunouchi UG Central Gate' },
    ],
  )
  hang(
    bB1,
    42,
    -2.85,
    0,
    5.2,
    0.54,
    -Math.PI / 2,
    -1.6,
    'b1-gransta-mid',
    [
      { tone: 'white', weight: 1.05, arrow: 'up', floor: 'B1', jp: '銀の鈴広場・八重洲地下中央口', en: 'Silver Bell / Yaesu UG Central' },
      { tone: 'dark', weight: 0.95, arrow: 'up', floor: '1F', icon: 'escalatorUp', jp: '1F 在来線・新幹線', en: '1F JR Lines & Shinkansen' },
    ],
    [
      { tone: 'white', weight: 1.0, arrow: 'up', jp: 'スクエア ゼロ・GRANSTA B1', en: 'Square Zero / GRANSTA B1' },
      { tone: 'exit', weight: 1.0, arrow: 'up', jp: '丸の内地下中央口・総武線', en: 'Marunouchi UG / Sobu Line' },
    ],
  )
  hang(
    bB1,
    102,
    -2.85,
    0,
    4.8,
    0.54,
    -Math.PI / 2,
    -1.6,
    'b1-silver-bell',
    [
      { tone: 'exit', weight: 1.0, arrow: 'up', jp: '八重洲地下中央口', en: 'Yaesu UG Central Exit' },
      { tone: 'white', weight: 0.9, arrow: 'right', jp: '銀の鈴広場', en: 'Silver Bell Plaza' },
    ],
    [
      { tone: 'white', weight: 1.0, arrow: 'up', jp: 'GRANSTA TOKYO・丸の内方面', en: 'GRANSTA / Marunouchi' },
      { tone: 'dark', weight: 0.9, arrow: 'up', floor: '1F', icon: 'stairs', jp: '1F 連絡・新幹線', en: '1F Shinkansen & JR Lines' },
    ],
  )

  // =========================================================================
  // 3. ELEVATED CONVENTIONAL PLATFORM SIGNS (Tracks 1-10, y + 3.45 m)
  // Uses a single shared 2x5 nameplate atlas (1 draw call for all 10 tracks!)
  // =========================================================================
  const sharedExitMat = jrEastOverheadMaterial(
    'plat-exit-shared',
    3.8,
    0.58,
    [
      { tone: 'exit', weight: 1.05, arrow: 'down', icon: 'stairs', jp: '中央口・北口・南口', en: 'Central / North / South Exits' },
      { tone: 'green', weight: 0.95, arrow: 'down', icon: 'shinkansen', jp: '新幹線 のりかえ', en: 'Shinkansen Transfer' },
    ],
    'JR East platform exit sign',
  )
  const convTracks = tracks.filter((t) => !t.shinkansen)
  const convIslands = platforms.filter((p) => !p.shinkansen)
  const nameplateGeos: T.BufferGeometry[] = []

  const addNameplateFace = (
    cellIdx: number,
    wx: number,
    wy: number,
    wz: number,
    rotY: number,
  ) => {
    const col = cellIdx % 2
    const row = Math.floor(cellIdx / 2)
    const g = new T.PlaneGeometry(2.3, 0.78)
    const uv = g.attributes.uv
    for (let k = 0; k < uv.count; k++) {
      const u = (col + 0.008 + uv.getX(k) * 0.984) / 2
      const v = (4 - row + 0.015 + uv.getY(k) * 0.97) / 5
      uv.setXY(k, u, v)
    }
    nameplateGeos.push(g.rotateY(rotY).translate(wx, wy, wz))
  }

  for (const [islandIdx, p] of convIslands.entries()) {
    const ceilY = p.y === 10 ? p.y + 5.05 : p.y + 4.82
    const westCell = islandIdx * 2
    const eastCell = islandIdx * 2 + 1

    // Illuminated JR East station nameplates ("東京 / Tōkyō / Kanda — Yurakucho") along island centerline
    for (const z of [-54, 54]) {
      const ny = p.y + 3.45
      // Housing box + suspension rods batched into bPl
      bPl.block(p.x, ny, z, 0.12, 0.84, 2.36, JR_EAST_THEME.hardware.cabinet, steel)
      for (const dz of [-0.85, 0.85]) {
        bPl.pipe(p.x, ny + 0.42, z + dz, p.x, ceilY, z + dz, 0.032, JR_EAST_THEME.hardware.rod, steel)
      }
      // East face (+X, rotY = +PI/2) & West face (-X, rotY = -PI/2) packed in ONE atlas draw call!
      addNameplateFace(eastCell, p.x + 0.068, ny, z, Math.PI / 2)
      addNameplateFace(westCell, p.x - 0.068, ny, z, -Math.PI / 2)
    }

    // Platform overhead exit & transfer directional sign above central axis (z = ±36)
    for (const z of [-36, 36]) {
      hangingLightboxMesh(bPl, {
        x: p.x,
        y: p.y + 3.55,
        z,
        w: 3.8,
        h: 0.58,
        rot: 0,
        front: sharedExitMat,
        back: sharedExitMat,
        ceilingY: ceilY,
        theme: JR_EAST_THEME.hardware,
      })
    }
  }

  bB1.finish()
  b1F.finish()
  bPl.finish()

  if (nameplateGeos.length) {
    const npMesh = new T.Mesh(mergeGeometries(nameplateGeos), jrEastNameplateAtlas(convTracks))
    npMesh.name = 'tokyo-jreast-nameplates'
    elevated.add(npMesh)
  }

  for (const grp of [b1, f1, elevated]) {
    grp.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = false
    })
  }

  return { b1, f1, elevated }
}
