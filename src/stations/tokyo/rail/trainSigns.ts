// Single source of truth for JR Tokyo Station train front & side full-color LED
// displays across all 20 elevated tracks (Conventional 1-10, JR East Shinkansen 20-23,
// JR Central Tokaido/Sanyo Shinkansen 14-19), including coupled Shinkansen consists.
// Pure Canvas2D + TypeScript (zero Three.js imports) so Node tests import it directly.
import { label } from '../../../core/canvas.ts'
import type { TokyoStockId, TokyoTrip } from './timetable.ts'

export type TokyoSignStyle = 'jreCommuter' | 'jreExpress' | 'shinkansen'

export type TokyoSignSlot = {
  readonly style: TokyoSignStyle
  readonly lineCode?: string
  readonly lineColor?: string
  readonly serviceJp: string
  readonly serviceEn: string
  readonly trainNumber?: string
  readonly destJp: string
  readonly destEn: string
  readonly seatJp?: string
  readonly primaryColor: string
  readonly textColor: string
}

export type TokyoSignPlan = {
  /** Primary side & cab slot (standard cars / Hayabusa / Yamabiko / Reserved) */
  readonly slot0: TokyoSignSlot
  /** Secondary side slot (coupled Komachi / Tsubasa, Double-Deck Green Car, or Non-Reserved) */
  readonly slot1: TokyoSignSlot
  /** True when the consist splits into two coupled Shinkansen services */
  readonly split: boolean
}

function commuterLineBadge(trip: TokyoTrip): readonly [string, string] | undefined {
  if (trip.track === 1 || trip.track === 2) return ['JC', '#f15a22']
  if (trip.track === 3 || trip.track === 6) return ['JK', '#00b2e5']
  if (trip.track === 4 || trip.track === 5) return ['JY', '#80c241']
  if (trip.track === 7) return ['JU', '#f68b1e']
  if (trip.track === 8) return ['JJ', '#00b261']
  if (trip.track === 9 || trip.track === 10) return ['JT', '#f68b1e']
  return undefined
}

function hexColor(n: number) {
  return '#' + n.toString(16).padStart(6, '0')
}

export function resolveTokyoSigns(trip: TokyoTrip): TokyoSignPlan {
  // 1. Coupled JR East Shinkansen: Hayabusa + Komachi (Track 20)
  if (trip.service === 'はやぶさ・こまち') {
    const hayabusa: TokyoSignSlot = {
      style: 'shinkansen',
      serviceJp: 'はやぶさ',
      serviceEn: 'Hayabusa',
      trainNumber: trip.trainNumber,
      destJp: '新函館北斗',
      destEn: 'Shin-Hakodate-Hokuto',
      seatJp: '全車指定席',
      primaryColor: '#00805a',
      textColor: '#ffffff',
    }
    const komachi: TokyoSignSlot = {
      style: 'shinkansen',
      serviceJp: 'こまち',
      serviceEn: 'Komachi',
      trainNumber: trip.trainNumber,
      destJp: '秋田',
      destEn: 'Akita',
      seatJp: '全車指定席',
      primaryColor: '#e6007e',
      textColor: '#ffffff',
    }
    return { slot0: hayabusa, slot1: komachi, split: true }
  }

  // 2. Coupled JR East Shinkansen: Yamabiko + Tsubasa (Track 21)
  if (trip.service === 'やまびこ・つばさ') {
    const yamabiko: TokyoSignSlot = {
      style: 'shinkansen',
      serviceJp: 'やまびこ',
      serviceEn: 'Yamabiko',
      trainNumber: trip.trainNumber,
      destJp: '仙台',
      destEn: 'Sendai',
      seatJp: '指定席',
      primaryColor: '#009944',
      textColor: '#ffffff',
    }
    const tsubasa: TokyoSignSlot = {
      style: 'shinkansen',
      serviceJp: 'つばさ',
      serviceEn: 'Tsubasa',
      trainNumber: trip.trainNumber,
      destJp: '山形',
      destEn: 'Yamagata',
      seatJp: '全車指定席',
      primaryColor: '#e86c16',
      textColor: '#ffffff',
    }
    return { slot0: yamabiko, slot1: tsubasa, split: true }
  }

  // 3. All other Shinkansen (N700S Nozomi/Hikari/Kodama, E5, E7)
  if (trip.kind === 'shinkansen') {
    const isNozomi = trip.service === 'のぞみ'
    const isHakutaka = trip.service === 'はくたか'
    const isNasuno = trip.service === 'なすの'
    const isTanigawa = trip.service === 'たにがわ'
    const primary = isNozomi
      ? '#f5c400'
      : isHakutaka
        ? '#d62a20'
        : isNasuno
          ? '#0072bc'
          : isTanigawa
            ? '#2674b8'
            : hexColor(trip.color)
    const textColor = isNozomi ? '#141820' : '#ffffff'
    const allReserved = trip.nonReserved.includes('全車指定')
    const base: TokyoSignSlot = {
      style: 'shinkansen',
      serviceJp: trip.service,
      serviceEn: trip.serviceEn,
      trainNumber: trip.trainNumber,
      destJp: trip.destination,
      destEn: trip.english,
      seatJp: allReserved ? '全車指定席' : '指定席',
      primaryColor: primary,
      textColor,
    }
    const secondary: TokyoSignSlot = allReserved
      ? { ...base, seatJp: 'グリーン車' }
      : { ...base, seatJp: '自由席' }
    return { slot0: base, slot1: secondary, split: false }
  }

  // 4. Conventional Limited Express (E257 Odoriko / Shonan)
  if (trip.kind === 'express') {
    const cleanName = trip.service.replace(/^特急\s*/, '')
    const cleanEn = trip.serviceEn.replace(/^Ltd\.\s*Exp\.\s*/, '')
    const base: TokyoSignSlot = {
      style: 'jreExpress',
      serviceJp: cleanName,
      serviceEn: cleanEn,
      trainNumber: trip.trainNumber,
      destJp: trip.destination,
      destEn: trip.english,
      seatJp: '全車指定席',
      primaryColor: cleanName === '踊り子' ? '#d62a20' : '#1b6ec2',
      textColor: '#ffffff',
    }
    const green: TokyoSignSlot = { ...base, seatJp: 'グリーン車' }
    return { slot0: base, slot1: green, split: false }
  }

  // 5. JR East Commuter / Suburban lines (E233-0, E233-1000, E235, E233-3000)
  const badge = commuterLineBadge(trip)
  const isKeihinRapid = trip.stock === 'e233-1000' && trip.kind === 'rapid'
  const primary = isKeihinRapid ? '#e03c6e' : hexColor(trip.color)
  const textColor = trip.stock === 'e235' ? '#141a10' : '#ffffff'
  const base: TokyoSignSlot = {
    style: 'jreCommuter',
    lineCode: badge?.[0],
    lineColor: badge?.[1],
    serviceJp: trip.service,
    serviceEn: trip.serviceEn,
    destJp: trip.destination,
    destEn: trip.english,
    primaryColor: primary,
    textColor,
  }
  const greenDeck: TokyoSignSlot =
    trip.stock === 'e233-3000' ? { ...base, seatJp: 'グリーン車' } : base
  return { slot0: base, slot1: greenDeck, split: false }
}

/**
 * Returns which atlas row (0 or 1) a given Tokyo coach side LED reads from.
 */
export function tokyoCarSignSlot(stock: TokyoStockId, visualCars: number, index: number): 0 | 1 {
  // E5 coupled consists (Hayabusa+Komachi / Yamabiko+Tsubasa):
  // North half (i < visualCars/2) = Komachi/Tsubasa (slot1); South half = Hayabusa/Yamabiko (slot0).
  if (stock === 'e5') return index < Math.floor(visualCars / 2) ? 1 : 0
  // E233-3000 Double-Deck Green Cars (Cars 4 & 5, indices 3 & 4) display Green Car emblem (slot1).
  if (stock === 'e233-3000' && (index === 3 || index === 4)) return 1
  // E257 Car 4 (index 3) is Green Car (slot1).
  if (stock === 'e257' && index === 3) return 1
  // N700S & E7: First 3 passenger cars show Non-Reserved / Green alternate slot (slot1).
  if (stock === 'n700s' || stock === 'e7') return index <= 3 ? 1 : 0
  return 0
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

function drawClover(c: Ctx, cx: number, cy: number, r: number, color: string) {
  c.fillStyle = color
  const d = r * 0.42
  const rad = r * 0.36
  for (const [dx, dy] of [
    [-d, -d],
    [d, -d],
    [-d, d],
    [d, d],
  ]) {
    c.beginPath()
    c.arc(cx + dx, cy + dy, rad, 0, Math.PI * 2)
    c.fill()
  }
  c.fillRect(cx - r * 0.1, cy + d * 0.6, r * 0.2, r * 0.55)
}

/**
 * Paints one 640 × 140 slot of a Tokyo track's 2-slot full-color LED atlas.
 */
export function paintTokyoSignSlot(c: Ctx, x: number, y: number, w: number, h: number, spec: TokyoSignSlot) {
  c.save()
  c.beginPath()
  c.rect(x, y, w, h)
  c.clip()

  c.fillStyle = '#080c12'
  c.fillRect(x, y, w, h)

  const pad = 6
  const gap = 8
  const leftW = spec.style === 'shinkansen' ? 276 : 254
  const lx = x + pad
  const ly = y + pad
  const bh = h - pad * 2
  const rx = lx + leftW + gap
  const rw = w - pad * 2 - leftW - gap

  // --- LEFT WINDOW: Service Type / Shinkansen Name / Line Code ---
  if (spec.style === 'shinkansen') {
    c.fillStyle = spec.primaryColor
    c.fillRect(lx, ly, leftW, bh)
    // Subtle top gloss bar
    c.fillStyle = 'rgba(255,255,255,0.16)'
    c.fillRect(lx, ly, leftW, 8)
    const name = spec.trainNumber ? `${spec.serviceJp} ${spec.trainNumber}` : spec.serviceJp
    label(c, name, lx + leftW * 0.5, ly + 44, name.length > 7 ? 38 : 44, spec.textColor, 820, 'center', leftW - 18)
    label(
      c,
      spec.serviceEn.toUpperCase(),
      lx + leftW * 0.5,
      ly + 96,
      23,
      spec.textColor === '#ffffff' ? '#eef6ff' : '#262b33',
      700,
      'center',
      leftW - 18,
    )
  } else if (spec.style === 'jreExpress') {
    c.fillStyle = '#0f1620'
    c.fillRect(lx, ly, leftW, bh)
    c.fillStyle = spec.primaryColor
    c.fillRect(lx, ly, leftW, 10)
    c.fillRect(lx, ly + bh - 8, leftW, 8)
    c.fillStyle = '#d62a20'
    c.beginPath()
    c.roundRect(lx + 10, ly + 20, 56, 26, 4)
    c.fill()
    label(c, '特急', lx + 38, ly + 33, 21, '#ffffff', 820, 'center', 50)
    const title = spec.trainNumber ? `${spec.serviceJp} ${spec.trainNumber}` : spec.serviceJp
    label(c, title, lx + leftW * 0.5 + 16, ly + 66, 38, '#fff7e0', 800, 'center', leftW - 44)
    label(c, spec.serviceEn, lx + leftW * 0.5, ly + 102, 20, '#9bd0ff', 640, 'center', leftW - 18)
  } else {
    // JR East Commuter full-color LED
    c.fillStyle = spec.primaryColor
    c.fillRect(lx, ly, leftW, bh)
    let tx0 = lx + 10
    if (spec.lineCode && spec.lineColor) {
      const sz = 52
      const bx = lx + 10
      const by = ly + (bh - sz) * 0.5
      // JR East iconic square line-code frame (colored border, white interior, black letters)
      c.fillStyle = '#ffffff'
      c.fillRect(bx, by, sz, sz)
      c.strokeStyle = spec.lineColor
      c.lineWidth = 6
      c.strokeRect(bx + 3, by + 3, sz - 6, sz - 6)
      label(c, spec.lineCode, bx + sz * 0.5, by + sz * 0.5 + 1, 26, '#141820', 840, 'center', sz - 10)
      tx0 = bx + sz + 8
    }
    const cx = (tx0 + lx + leftW - 8) * 0.5
    const mw = lx + leftW - 8 - tx0
    const jpSize = spec.serviceJp.length <= 3 ? 48 : spec.serviceJp.length <= 5 ? 36 : 30
    label(c, spec.serviceJp, cx, ly + 46, jpSize, spec.textColor, 820, 'center', mw)
    label(
      c,
      spec.serviceEn,
      cx,
      ly + 96,
      spec.serviceEn.length > 14 ? 17 : 20,
      spec.textColor === '#ffffff' ? '#f5f8fc' : '#26301c',
      660,
      'center',
      mw,
    )
  }

  // --- RIGHT WINDOW: Destination + Optional Seat Class Pill ---
  c.fillStyle = '#0b1119'
  c.fillRect(rx, ly, rw, bh)
  if (spec.seatJp) {
    const isGreen = spec.seatJp === 'グリーン車'
    const isFree = spec.seatJp === '自由席'
    const pillW = isGreen ? 132 : spec.seatJp.length > 3 ? 116 : 86
    c.fillStyle = isGreen ? '#1b7a43' : isFree ? '#007d94' : '#1b5da3'
    c.beginPath()
    c.roundRect(rx + 10, ly + 6, pillW, 26, 4)
    c.fill()
    if (isGreen) {
      drawClover(c, rx + 26, ly + 19, 11, '#f5d24c')
      label(c, spec.seatJp, rx + 84, ly + 19, 18, '#ffffff', 760, 'center', 94)
    } else {
      label(c, spec.seatJp, rx + 10 + pillW * 0.5, ly + 19, 18, '#ffffff', 760, 'center', pillW - 10)
    }
    const jpSize = spec.destJp.length <= 4 ? 54 : spec.destJp.length <= 6 ? 44 : 34
    label(c, spec.destJp, rx + rw * 0.5, ly + 64, jpSize, '#fff8e3', 780, 'center', rw - 20)
    label(c, spec.destEn, rx + rw * 0.5, ly + 108, 24, '#ffd784', 620, 'center', rw - 20)
  } else {
    const jpSize = spec.destJp.length <= 4 ? 62 : spec.destJp.length <= 7 ? 46 : 36
    label(c, spec.destJp, rx + rw * 0.5, ly + 48, jpSize, '#fff8e3', 780, 'center', rw - 20)
    label(c, spec.destEn, rx + rw * 0.5, ly + 102, 26, '#ffd784', 620, 'center', rw - 20)
  }

  // Subtle LED matrix scanlines
  c.fillStyle = 'rgba(6, 10, 16, 0.24)'
  for (let sy = y + 2; sy < y + h; sy += 4) c.fillRect(x, sy, w, 1)
  c.restore()
}
