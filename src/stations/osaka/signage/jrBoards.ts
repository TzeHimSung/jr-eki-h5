import * as T from 'three'
import { label } from '../../../core/canvas.ts'
import { signMaterial } from './canvas.ts'
import {
  drawArrow,
  drawCityMark,
  drawFloorCircle,
  drawJrMonogram,
  drawLineBadge,
  drawOperatorBadge,
  drawPictogram,
  type ArrowDir,
  type Ink,
  type PictogramKind,
} from './glyphs.ts'
import { JR, JR_LINES, type JrLineCode, type OperatorBadgeId } from './palette.ts'

export type StationNeighbour = {
  readonly reading: string
  readonly english: string
}

export type JrNameplateSpec = {
  readonly trackNumber: number
  readonly line: JrLineCode
  readonly left?: StationNeighbour
  readonly right?: StationNeighbour
  readonly arrowSide: 'left' | 'right'
  readonly name?: string
}

// Unified real-world JR West illuminated station nameplate (2.40 x 0.84 m,
// face 2.288 x 0.736 m) covering all 15 tracks (1-11 & 21-24).
export function jrStationNameplate(spec: JrNameplateSpec): T.MeshBasicMaterial {
  const line = JR_LINES[spec.line]
  const key = [
    'jr-nameplate',
    spec.trackNumber,
    spec.line,
    spec.left?.reading ?? '-',
    spec.right?.reading ?? '-',
    spec.arrowSide,
  ].join('|')
  const texts = ['大　阪', 'おおさか', 'Ōsaka']
  if (spec.left) texts.push(spec.left.reading, spec.left.english)
  if (spec.right) texts.push(spec.right.reading, spec.right.english)

  return signMaterial(
    key,
    2.288,
    0.736,
    (c, w, h) => {
      const splitY = h * 0.72
      const topGrad = c.createLinearGradient(0, 0, 0, splitY)
      topGrad.addColorStop(0, '#fffde6')
      topGrad.addColorStop(1, '#f7efda')
      c.fillStyle = topGrad
      c.fillRect(0, 0, w, splitY)

      const bandGrad = c.createLinearGradient(0, splitY, 0, h)
      bandGrad.addColorStop(0, line.band)
      bandGrad.addColorStop(1, line.bandLo)
      c.fillStyle = bandGrad
      c.fillRect(0, splitY, w, h - splitY)

      // Subtle hairline separating upper lightbox and bottom line band
      c.fillStyle = 'rgba(0,0,0,0.08)'
      c.fillRect(0, splitY - 1, w, 2)

      // JR monogram upper-left & blue Osaka city-zone square ("阪") upper-right
      const scale = w / 1536
      drawJrMonogram(c, 280 * scale, 48 * scale, 1.31 * scale, JR.jrBlue)
      drawCityMark(c, 1455 * scale, 80 * scale, 87 * scale, JR.jrBlue, '#fffced')

      label(c, '大　阪', w * 0.5, 124 * scale, 174 * scale, '#101015', 850, 'center')
      label(c, 'おおさか', 601 * scale, 277 * scale, 68 * scale, '#101015', 780, 'center')
      label(c, 'Ōsaka', 954 * scale, 277 * scale, 76 * scale, '#101015', 720, 'center', 260 * scale)

      const ink = line.bandInk
      const drawNeighbour = (stop: StationNeighbour, x: number, align: CanvasTextAlign, maxW: number) => {
        label(c, stop.reading, x, splitY + (h - splitY) * 0.36, 47 * scale, ink, 700, align, maxW)
        label(c, stop.english, x, splitY + (h - splitY) * 0.73, 38 * scale, ink, 540, align, maxW)
      }

      if (spec.left) {
        const x = spec.arrowSide === 'left' ? 168 * scale : 54 * scale
        drawNeighbour(spec.left, x, 'left', 340 * scale)
      }
      if (spec.right) {
        const x = spec.arrowSide === 'right' ? w - 168 * scale : w - 54 * scale
        drawNeighbour(spec.right, x, 'right', 340 * scale)
      }

      // Full-height vector arrow ONLY on the departing side
      const arrowX = spec.arrowSide === 'right' ? w - 92 * scale : 92 * scale
      const arrowY = splitY + (h - splitY) * 0.5
      drawArrow(c, arrowX, arrowY, 96 * scale, spec.arrowSide, ink)
    },
    {
      pxPerMeter: 560,
      maxW: 1536,
      maxH: 512,
      name: spec.name ?? `JR nameplate ${spec.trackNumber}`,
      theme: 'jrWhite',
      arrows: [spec.arrowSide],
      texts,
      role: 'jr-station-nameplate',
    },
  )
}

// Vertical column nameplate ("おおさか" / "大阪" / "Osaka") matched to each
// platform's real JR West line color bar.
export function jrColumnNameplate(lineCode: JrLineCode, keySuffix = ''): T.MeshBasicMaterial {
  const line = JR_LINES[lineCode]
  return signMaterial(
    `jr-col-nameplate|${lineCode}|${keySuffix}`,
    0.321,
    1.284,
    (c, w, h) => {
      const topH = h * 0.72
      const barH = h * 0.044
      c.fillStyle = '#faf9f2'
      c.fillRect(0, 0, w, topH)
      c.fillStyle = line.band
      c.fillRect(0, topH, w, barH)
      c.fillStyle = JR.jrBlue
      c.fillRect(0, topH + barH, w, h - topH - barH)

      const chars = Array.from('おおさか')
      const step = (topH * 0.84) / chars.length
      for (const [i, ch] of chars.entries()) {
        label(c, ch, w * 0.5, topH * 0.14 + i * step, w * 0.56, '#141920', 700, 'center')
      }
      const footMid = topH + barH + (h - topH - barH) * 0.5
      label(c, '大阪', w * 0.5, footMid - h * 0.046, w * 0.34, '#ffffff', 720, 'center', w * 0.88)
      label(c, 'Osaka', w * 0.5, footMid + h * 0.046, w * 0.25, '#ffffff', 620, 'center', w * 0.88)
    },
    {
      pxPerMeter: 500,
      maxW: 256,
      maxH: 768,
      name: `JR column nameplate ${lineCode}`,
      theme: 'jrWhite',
      texts: ['おおさか', '大阪', 'Osaka'],
      role: 'jr-column-nameplate',
    },
  )
}

export type JrPillarEntry = {
  readonly jp: string
  readonly en?: string
  readonly floor?: string
  readonly arrow: 'left' | 'right'
  readonly kind?: 'exit' | 'transfer' | 'facility'
  readonly badges?: readonly OperatorBadgeId[]
  readonly icon?: PictogramKind
}

// Vertical/horizontal platform pillar exit & transfer strip (upgraded from 1-2
// calibrated layout and generalized across all 8 islands).
export function jrPillarStrip(
  key: string,
  worldW: number,
  worldH: number,
  entries: readonly JrPillarEntry[],
  name = 'JR pillar directions',
): T.MeshBasicMaterial {
  const texts: string[] = []
  const arrows: ArrowDir[] = []
  for (const e of entries) {
    texts.push(e.jp)
    if (e.en) texts.push(e.en)
    if (e.floor) texts.push(e.floor)
    arrows.push(e.arrow)
  }

  return signMaterial(
    `jr-pillar|${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      const n = Math.max(1, entries.length)
      const pad = Math.max(6, h * 0.025)
      const gap = Math.max(4, h * 0.018)
      const rowH = (h - pad * 2 - gap * (n - 1)) / n

      for (const [i, e] of entries.entries()) {
        const y0 = pad + i * (rowH + gap)
        const cy = y0 + rowH / 2
        const bg = e.kind === 'transfer' ? JR.whiteBg : e.kind === 'facility' ? JR.darkBgHi : JR.exitBg
        const fg = e.kind === 'facility' ? JR.darkInk : JR.exitInk
        c.fillStyle = bg
        c.fillRect(pad, y0, w - pad * 2, rowH)

        const arrowSize = Math.min(rowH * 0.56, w * 0.14)
        const arrowX = e.arrow === 'left' ? pad + arrowSize * 0.72 : w - pad - arrowSize * 0.72
        drawArrow(c, arrowX, cy, arrowSize, e.arrow, fg)

        let leftX = e.arrow === 'left' ? pad + arrowSize * 1.45 : pad + rowH * 0.24
        const rightX = e.arrow === 'right' ? w - pad - arrowSize * 1.45 : w - pad - rowH * 0.24

        if (e.floor) {
          const diam = rowH * 0.62
          drawFloorCircle(c, leftX + diam / 2, cy, diam, e.floor, '#14161a', '#ffffff')
          leftX += diam + rowH * 0.18
        }
        if (e.icon) {
          const isz = rowH * 0.56
          drawPictogram(c, leftX + isz / 2, cy, isz, e.icon, fg, bg)
          leftX += isz + rowH * 0.18
        }
        if (e.badges && e.badges.length > 0) {
          const bsz = rowH * 0.54
          for (const bId of e.badges) {
            drawOperatorBadge(c, leftX + bsz / 2, cy, bsz, bId)
            leftX += bsz + rowH * 0.14
          }
        }
        const availW = Math.max(40, rightX - leftX)
        if (e.en) {
          label(c, e.jp, leftX, cy - rowH * 0.17, rowH * 0.36, fg, 760, 'left', availW)
          label(c, e.en, leftX, cy + rowH * 0.24, rowH * 0.23, fg, 560, 'left', availW)
        } else {
          label(c, e.jp, leftX, cy + rowH * 0.02, rowH * 0.44, fg, 780, 'left', availW)
        }
      }
    },
    {
      pxPerMeter: 560,
      maxW: 768,
      maxH: 768,
      name,
      theme: 'jrExit',
      arrows,
      texts,
      role: 'jr-pillar-strip',
    },
  )
}

export type JrSplitSection = {
  readonly tone: 'exit' | 'transfer' | 'dark'
  readonly weight?: number
  readonly arrow?: ArrowDir
  readonly arrowSide?: 'left' | 'right'
  readonly floor?: string
  readonly jp: string
  readonly en?: string
  readonly sub?: string
  readonly badges?: readonly OperatorBadgeId[]
  readonly icons?: readonly PictogramKind[]
  readonly trackNum?: string
}

// Authentic JR West slim single-frame multi-section sign (e.g. warm-white
// transfer/facility block paired cleanly with bright-yellow exit block).
export function jrSplitBoard(
  key: string,
  worldW: number,
  worldH: number,
  sections: readonly JrSplitSection[],
  name = 'JR directional sign',
): T.MeshBasicMaterial {
  const texts: string[] = []
  const arrows: ArrowDir[] = []
  for (const s of sections) {
    texts.push(s.jp)
    if (s.en) texts.push(s.en)
    if (s.sub) texts.push(s.sub)
    if (s.floor) texts.push(s.floor)
    if (s.trackNum) texts.push(s.trackNum)
    if (s.arrow) arrows.push(s.arrow)
  }

  return signMaterial(
    `jr-split|${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      const totalWeight = sections.reduce((sum, s) => sum + (s.weight ?? 1), 0)
      let curX = 0

      for (const [idx, s] of sections.entries()) {
        const sw = (w * (s.weight ?? 1)) / totalWeight
        const bg = s.tone === 'exit' ? JR.exitBg : s.tone === 'transfer' ? JR.whiteBg : JR.darkBg
        const fg = s.tone === 'dark' ? JR.darkInk : JR.exitInk
        const muted = s.tone === 'dark' ? JR.darkMuted : '#2d3138'
        c.fillStyle = bg
        c.fillRect(curX, 0, sw + 0.5, h)

        if (idx > 0) {
          c.fillStyle = s.tone === 'dark' && sections[idx - 1].tone === 'dark' ? '#49505c' : '#14161a'
          c.fillRect(curX - 2, 0, 4, h)
        }

        const padX = Math.max(14, h * 0.14)
        let left = curX + padX
        let right = curX + sw - padX
        const cy = h * 0.5

        if (s.arrow) {
          const asz = Math.min(h * 0.54, sw * 0.18)
          const side = s.arrowSide ?? (s.arrow === 'right' || s.arrow === 'upRight' || s.arrow === 'turnRight' ? 'right' : 'left')
          if (side === 'left') {
            drawArrow(c, left + asz * 0.5, cy, asz, s.arrow, fg)
            left += asz + padX * 0.72
          } else {
            drawArrow(c, right - asz * 0.5, cy, asz, s.arrow, fg)
            right -= asz + padX * 0.72
          }
        }

        if (s.floor) {
          const diam = h * 0.52
          drawFloorCircle(c, left + diam / 2, cy, diam, s.floor, s.tone === 'dark' ? '#ffffff' : '#14161a', s.tone === 'dark' ? '#14161a' : '#ffffff')
          left += diam + padX * 0.72
        }

        if (s.trackNum) {
          const nw = Math.min(h * 0.85, sw * 0.22)
          label(c, s.trackNum, left + nw * 0.48, cy + h * 0.03, h * 0.62, fg, 840, 'center', nw)
          left += nw + padX * 0.5
        }

        if (s.badges && s.badges.length > 0) {
          const bsz = h * 0.44
          for (const bId of s.badges) {
            drawOperatorBadge(c, left + bsz / 2, cy, bsz, bId)
            left += bsz + padX * 0.42
          }
          left += padX * 0.2
        }

        if (s.icons && s.icons.length > 0) {
          const isz = h * 0.48
          for (const icon of s.icons) {
            drawPictogram(c, right - isz / 2, cy, isz, icon, fg, bg)
            right -= isz + padX * 0.5
          }
        }

        const avail = Math.max(40, right - left)
        if (s.en && s.sub) {
          label(c, s.jp, left, h * 0.29, h * 0.31, fg, 780, 'left', avail)
          label(c, s.en, left, h * 0.59, h * 0.2, muted, 560, 'left', avail)
          label(c, s.sub, left, h * 0.83, h * 0.16, muted, 520, 'left', avail)
        } else if (s.en) {
          label(c, s.jp, left, h * 0.36, h * 0.36, fg, 780, 'left', avail)
          label(c, s.en, left, h * 0.74, h * 0.22, muted, 560, 'left', avail)
        } else {
          label(c, s.jp, left, cy + h * 0.02, h * 0.44, fg, 800, 'left', avail)
        }

        curX += sw
      }
    },
    {
      pxPerMeter: 320,
      maxW: 1536,
      maxH: 384,
      name,
      theme: sections.every((s) => s.tone === 'exit') ? 'jrExit' : 'jrDark',
      arrows,
      texts,
      role: 'jr-split-board',
    },
  )
}

export type JrGateHeaderSpec = {
  readonly jp: string
  readonly en: string
  readonly multi?: string
  readonly mode: 'entry' | 'exit'
  readonly floor?: string
  readonly arrow?: ArrowDir
  readonly badges?: readonly OperatorBadgeId[]
  readonly showJrMark?: boolean
  readonly worldW: number
  readonly worldH: number
  readonly name?: string
}

// Real-world JR West ticket gate fascia (charcoal-black outside entry header /
// bright yellow inside exit header with floor circle & connecting transit badges).
export function jrGateHeader(spec: JrGateHeaderSpec): T.MeshBasicMaterial {
  const isExit = spec.mode === 'exit'
  const texts = [spec.jp, spec.en]
  if (spec.multi) texts.push(spec.multi)
  if (spec.floor) texts.push(spec.floor)

  return signMaterial(
    `jr-gate|${spec.mode}|${spec.jp}|${spec.en}|${spec.floor ?? ''}|${spec.arrow ?? ''}|${(spec.badges ?? []).join(',')}`,
    spec.worldW,
    spec.worldH,
    (c, w, h) => {
      const bg = isExit ? JR.exitBg : JR.darkBg
      const fg = isExit ? JR.exitInk : JR.darkInk
      const muted = isExit ? '#24272e' : JR.darkMuted
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      // Subtle top/bottom hairline finish matching JR West gate aluminum header
      c.fillStyle = isExit ? '#e5be00' : '#2f343e'
      c.fillRect(0, 0, w, Math.max(3, h * 0.03))
      c.fillRect(0, h - Math.max(3, h * 0.03), w, Math.max(3, h * 0.03))

      const pad = Math.max(18, h * 0.24)
      let left = pad
      let right = w - pad
      const cy = h * 0.5

      if (spec.showJrMark && !isExit) {
        const bsz = h * 0.56
        drawOperatorBadge(c, left + bsz / 2, cy, bsz, 'JR')
        left += bsz + pad * 0.7
      }
      if (spec.floor) {
        const diam = h * 0.54
        drawFloorCircle(c, left + diam / 2, cy, diam, spec.floor, isExit ? '#14161a' : '#ffffff', isExit ? '#ffffff' : '#14161a')
        left += diam + pad * 0.7
      }
      if (spec.arrow) {
        const asz = h * 0.52
        if (spec.arrow === 'right' || spec.arrow === 'upRight') {
          drawArrow(c, right - asz / 2, cy, asz, spec.arrow, fg)
          right -= asz + pad * 0.7
        } else {
          drawArrow(c, left + asz / 2, cy, asz, spec.arrow, fg)
          left += asz + pad * 0.7
        }
      }
      if (spec.badges && spec.badges.length > 0) {
        const bsz = h * 0.44
        for (let i = spec.badges.length - 1; i >= 0; i--) {
          drawOperatorBadge(c, right - bsz / 2, cy, bsz, spec.badges[i])
          right -= bsz + pad * 0.35
        }
        right -= pad * 0.3
      }

      const cx = (left + right) / 2
      const avail = Math.max(80, right - left)
      if (spec.multi) {
        label(c, spec.jp, cx, h * 0.3, h * 0.36, fg, 800, 'center', avail)
        label(c, spec.en, cx, h * 0.63, h * 0.21, muted, 580, 'center', avail)
        label(c, spec.multi, cx, h * 0.85, h * 0.16, muted, 500, 'center', avail)
      } else {
        label(c, spec.jp, cx, h * 0.37, h * 0.42, fg, 800, 'center', avail)
        label(c, spec.en, cx, h * 0.76, h * 0.24, muted, 580, 'center', avail)
      }
    },
    {
      pxPerMeter: 300,
      maxW: 1536,
      maxH: 384,
      name: spec.name ?? `JR gate ${spec.jp}`,
      theme: isExit ? 'jrExit' : 'jrDark',
      arrows: spec.arrow ? [spec.arrow] : [],
      texts,
      role: 'jr-gate-header',
    },
  )
}

export type JrTicketHeaderSpec = {
  readonly jp: string
  readonly en: string
  readonly kind: 'midori' | 'pickup' | 'regular' | 'office'
  readonly worldW: number
  readonly worldH: number
  readonly name?: string
}

// Official JR West Emerald Green (#007a3d) ticket office / reserved-seat
// machine headers with JIS ticket/seat pictogram.
export function jrTicketHeader(spec: JrTicketHeaderSpec): T.MeshBasicMaterial {
  const bg =
    spec.kind === 'pickup'
      ? JR.pickupGreen
      : spec.kind === 'regular'
        ? '#1a4f7a'
        : JR.green
  const accentBar =
    spec.kind === 'pickup'
      ? '#4ac7b0'
      : spec.kind === 'regular'
        ? '#58a8e2'
        : '#62cf8b'

  return signMaterial(
    `jr-ticket|${spec.kind}|${spec.jp}|${spec.en}`,
    spec.worldW,
    spec.worldH,
    (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = accentBar
      c.fillRect(0, h - Math.max(5, h * 0.08), w, Math.max(5, h * 0.08))

      const pad = Math.max(16, h * 0.24)
      const isz = h * 0.56
      const cy = h * 0.48
      drawPictogram(c, pad + isz / 2, cy, isz, 'ticket', '#ffffff', bg)

      const left = pad + isz + pad * 0.72
      const avail = Math.max(60, w - left - pad)
      label(c, spec.jp, left, h * 0.35, h * 0.38, '#ffffff', 780, 'left', avail)
      label(c, spec.en, left, h * 0.72, h * 0.21, '#e4f7ec', 540, 'left', avail)
    },
    {
      pxPerMeter: 320,
      maxW: 1280,
      maxH: 320,
      name: spec.name ?? `JR ticket ${spec.jp}`,
      theme: 'jrGreen',
      texts: [spec.jp, spec.en],
      role: 'jr-ticket-header',
    },
  )
}

export type JrTrackRow = {
  readonly number: string
  readonly line: JrLineCode
  readonly extraLine?: JrLineCode
  readonly lineJp: string
  readonly destJp: string
  readonly destEn: string
}

// Concourse paid-side platform stairhead board (front face facing boarding
// passengers): charcoal-black, official O/G/A/F line squares, large track
// numbers, clear column separator and directional arrow.
export function jrPlatformEntryBoard(
  key: string,
  worldW: number,
  worldH: number,
  rows: readonly JrTrackRow[],
  arrow?: ArrowDir,
  name = 'JR platform entry',
): T.MeshBasicMaterial {
  const texts: string[] = []
  for (const r of rows) texts.push(r.number, r.lineJp, r.destJp, r.destEn)

  return signMaterial(
    `jr-plat-entry|${key}|${arrow ?? ''}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      const pad = Math.max(14, h * 0.12)
      let startX = pad
      if (arrow) {
        const asz = h * 0.54
        drawArrow(c, startX + asz * 0.5, h * 0.5, asz, arrow, JR.darkInk)
        startX += asz + pad * 0.85
      }
      const cols = Math.max(1, rows.length)
      const colW = (w - startX - pad) / cols

      for (const [i, r] of rows.entries()) {
        const x0 = startX + i * colW
        if (i > 0) {
          c.fillStyle = '#474e59'
          c.fillRect(x0 - 2, h * 0.12, 3, h * 0.76)
        }
        const inset = i > 0 ? pad * 0.7 : 0
        let cx = x0 + inset
        const line = JR_LINES[r.line]

        // Colored track number square + line letter badge(s)
        const numW = Math.min(h * 0.72, colW * 0.22)
        const numH = h * 0.74
        c.fillStyle = line.bg
        c.beginPath()
        c.roundRect(cx, (h - numH) / 2, numW, numH, h * 0.06)
        c.fill()
        label(c, r.number, cx + numW / 2, h * 0.52, h * (r.number.length > 1 ? 0.44 : 0.54), line.fg, 840, 'center', numW * 0.9)
        cx += numW + pad * 0.48

        const bsz = h * 0.36
        if (r.extraLine) {
          drawLineBadge(c, cx + bsz / 2, h * 0.31, bsz, r.line)
          drawLineBadge(c, cx + bsz / 2, h * 0.71, bsz, r.extraLine)
          cx += bsz + pad * 0.45
        } else {
          drawLineBadge(c, cx + bsz / 2, h * 0.5, bsz, r.line)
          cx += bsz + pad * 0.45
        }

        const avail = Math.max(60, x0 + colW - cx - pad * 0.5)
        label(c, r.lineJp, cx, h * 0.24, h * 0.22, '#e2e6ec', 620, 'left', avail)
        label(c, r.destJp, cx, h * 0.54, h * 0.25, '#ffffff', 760, 'left', avail)
        label(c, r.destEn, cx, h * 0.81, h * 0.16, '#c8ced6', 500, 'left', avail)
      }
    },
    {
      pxPerMeter: 340,
      maxW: 1536,
      maxH: 384,
      name,
      theme: 'jrDark',
      arrows: arrow ? [arrow] : [],
      texts,
      role: 'jr-platform-entry',
    },
  )
}

export function drawPlatformHeading(c: Ink, w: number, h: number, text: string, en: string) {
  label(c, text, w * 0.5, h * 0.38, h * 0.42, JR.darkInk, 780, 'center', w * 0.9)
  label(c, en, w * 0.5, h * 0.75, h * 0.23, JR.darkMuted, 540, 'center', w * 0.9)
}
