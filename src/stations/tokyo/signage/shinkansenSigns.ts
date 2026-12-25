import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, steel } from '../../../core/art.ts'
import { label } from '../../../core/canvas.ts'
import { signMaterial } from '../../../kit/signage/canvas.ts'
import {
  drawArrow,
  drawCityZoneMark,
  drawJrMonogram,
  drawPictogram,
  reverseArrow,
} from '../../../kit/signage/glyphs.ts'
import { hangingLightboxMesh } from '../../../kit/signage/hardware.ts'
import type { ArrowDir, SignHardwareTheme } from '../../../kit/signage/types.ts'
import { platforms, tracks, type TokyoTrack } from '../rail/rail.ts'

const SHK_EAST_GREEN = '#00805a'
const SHK_CENTRAL_BLUE = '#0066cc'
const SHK_CENTRAL_ORANGE = '#f36c21'

const SHK_HARDWARE: SignHardwareTheme = {
  frame: 0x222831,
  cabinet: 0x323944,
  rod: 0x48505c,
}

// JR Central Tokaido Shinkansen (14-19) backlit station nameplate with orange JR monogram
// and orange directional bar pointing South toward Shinagawa (matching real Tokyo photo!).
export function jrCentralShinkansenNameplate(faceSign: 1 | -1): T.MeshBasicMaterial {
  // faceSign > 0 faces +X (South +Z is screen-right); faceSign < 0 faces -X (South +Z is screen-left).
  const arrowDir: 'left' | 'right' = faceSign > 0 ? 'right' : 'left'
  return signMaterial(
    `tyo-jrc-nameplate|${arrowDir}`,
    2.35,
    0.82,
    (c, w, h) => {
      c.fillStyle = '#fdfaf2'
      c.fillRect(0, 0, w, h)
      // Subtle warm-beige top border
      c.fillStyle = '#e8e2d2'
      c.fillRect(0, 0, w, 6)
      // JR Central signature ORANGE JR monogram upper-left
      drawJrMonogram(c, w * 0.045, h * 0.1, h / 240, SHK_CENTRAL_ORANGE)
      // Tokyo metropolitan zone badges [山][区]
      drawCityZoneMark(c, w * 0.86, h * 0.44, h * 0.14, '山', '#1a1e24', '#ffffff')
      drawCityZoneMark(c, w * 0.92, h * 0.44, h * 0.14, '区', '#1a1e24', '#ffffff')
      // Bold station Kanji + Furigana + Romaji
      label(c, '東　京', w * 0.5, h * 0.25, h * 0.28, '#14171c', 840, 'center', w * 0.45)
      label(c, 'とうきょう', w * 0.5, h * 0.49, h * 0.11, '#14171c', 740, 'center', w * 0.34)
      label(c, 'Tōkyō', w * 0.5, h * 0.65, h * 0.115, '#14171c', 720, 'center', w * 0.26)
      // Iconic JR Central orange directional stripe pointing toward Shinagawa
      const barY = h * 0.72
      c.fillStyle = SHK_CENTRAL_ORANGE
      c.fillRect(0, barY, w, h * 0.065)
      drawArrow(c, arrowDir === 'right' ? w * 0.94 : w * 0.06, barY + h * 0.032, h * 0.15, arrowDir, SHK_CENTRAL_ORANGE)
      const nx = arrowDir === 'right' ? w * 0.87 : w * 0.13
      const align: CanvasTextAlign = arrowDir === 'right' ? 'right' : 'left'
      label(c, 'しながわ', nx, h * 0.84, h * 0.095, '#1b1f26', 720, align, w * 0.3)
      label(c, 'Shinagawa', nx, h * 0.94, h * 0.075, '#3b414a', 600, align, w * 0.3)
    },
    {
      pxPerMeter: 440,
      maxW: 1024,
      maxH: 384,
      name: 'JR Central Tokaido Shinkansen nameplate',
      theme: 'jrCentral',
      arrows: [arrowDir],
      texts: ['東京', 'Tōkyō', 'Shinagawa'],
      role: 'jr-central-nameplate',
    },
  )
}

// JR East Tohoku / Joetsu / Hokuriku Shinkansen (20-23) backlit station nameplate
// pointing North toward Ueno with emerald-green bar.
export function jrEastShinkansenNameplate(faceSign: 1 | -1): T.MeshBasicMaterial {
  // North (-Z) is screen-left when faceSign > 0 (+X), screen-right when faceSign < 0 (-X).
  const arrowDir: 'left' | 'right' = faceSign > 0 ? 'left' : 'right'
  return signMaterial(
    `tyo-jreast-shk-nameplate|${arrowDir}`,
    2.35,
    0.82,
    (c, w, h) => {
      c.fillStyle = '#fbfbf6'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#20262e'
      c.fillRect(0, 0, w, h * 0.08)
      drawJrMonogram(c, w * 0.05, h * 0.14, h / 250, SHK_EAST_GREEN)
      drawCityZoneMark(c, w * 0.86, h * 0.28, h * 0.14, '山', '#181c22', '#ffffff')
      drawCityZoneMark(c, w * 0.92, h * 0.28, h * 0.14, '区', '#181c22', '#ffffff')
      label(c, '東　京', w * 0.5, h * 0.29, h * 0.27, '#14171c', 840, 'center', w * 0.4)
      label(c, 'とうきょう', w * 0.5, h * 0.5, h * 0.105, '#14171c', 740, 'center', w * 0.3)

      const barY = h * 0.62
      const barH = h * 0.2
      c.fillStyle = SHK_EAST_GREEN
      c.beginPath()
      if (arrowDir === 'left') {
        c.moveTo(w, barY)
        c.lineTo(h * 0.14, barY)
        c.lineTo(0, barY + barH / 2)
        c.lineTo(h * 0.14, barY + barH)
        c.lineTo(w, barY + barH)
      } else {
        c.moveTo(0, barY)
        c.lineTo(w - h * 0.14, barY)
        c.lineTo(w, barY + barH / 2)
        c.lineTo(w - h * 0.14, barY + barH)
        c.lineTo(0, barY + barH)
      }
      c.closePath()
      c.fill()

      label(c, 'Tōkyō', w * 0.5, h * 0.91, h * 0.115, '#14171c', 760, 'center', w * 0.26)
      const nx = arrowDir === 'left' ? w * 0.09 : w * 0.91
      const align: CanvasTextAlign = arrowDir === 'left' ? 'left' : 'right'
      label(c, '上野', nx, barY + barH * 0.52, barH * 0.68, '#ffffff', 780, align, w * 0.3)
      label(c, 'Ueno', nx, h * 0.91, h * 0.105, '#1e2228', 640, align, w * 0.3)
    },
    {
      pxPerMeter: 440,
      maxW: 1024,
      maxH: 384,
      name: 'JR East Shinkansen nameplate',
      theme: 'jrEastShk',
      arrows: [arrowDir],
      texts: ['東京', 'Tōkyō', '上野', 'Ueno'],
      role: 'jr-east-shk-nameplate',
    },
  )
}

function shinkansenHeaderMaterial(
  key: string,
  worldW: number,
  worldH: number,
  spec: {
    readonly brand: 'east' | 'central' | 'both'
    readonly arrow?: ArrowDir
    readonly tracksLabel: string
    readonly jp: string
    readonly en: string
    readonly sub?: string
  },
): T.MeshBasicMaterial {
  return signMaterial(
    `tyo-shk-oh|${key}|${spec.arrow ?? ''}`,
    worldW,
    worldH,
    (c, w, h) => {
      const accent = spec.brand === 'central' ? SHK_CENTRAL_BLUE : SHK_EAST_GREEN
      c.fillStyle = '#f8f8f3'
      c.fillRect(0, 0, w, h)
      // Top color brand stripe (+ JR Central orange bottom pinstripe!)
      c.fillStyle = accent
      c.fillRect(0, 0, w, Math.max(8, h * 0.13))
      if (spec.brand === 'central') {
        c.fillStyle = SHK_CENTRAL_ORANGE
        c.fillRect(0, h - Math.max(6, h * 0.09), w, Math.max(6, h * 0.09))
      } else if (spec.brand === 'both') {
        c.fillStyle = SHK_CENTRAL_BLUE
        c.fillRect(w * 0.5, 0, w * 0.5, Math.max(8, h * 0.13))
      }

      const pad = Math.max(14, h * 0.16)
      let left = pad
      const cy = h * 0.54

      if (spec.arrow) {
        const asz = h * 0.48
        drawArrow(c, left + asz * 0.5, cy, asz, spec.arrow, '#15181e')
        left += asz + pad * 0.7
      }

      // Colored Shinkansen square icon(s)
      const isz = h * 0.52
      if (spec.brand === 'both') {
        for (const col of [SHK_EAST_GREEN, SHK_CENTRAL_BLUE]) {
          c.fillStyle = col
          c.beginPath()
          c.roundRect(left, cy - isz / 2, isz, isz, h * 0.06)
          c.fill()
          drawPictogram(c, left + isz / 2, cy, isz * 0.78, 'shinkansen', '#ffffff', col)
          left += isz + pad * 0.35
        }
      } else {
        c.fillStyle = accent
        c.beginPath()
        c.roundRect(left, cy - isz / 2, isz, isz, h * 0.06)
        c.fill()
        drawPictogram(c, left + isz / 2, cy, isz * 0.78, 'shinkansen', '#ffffff', accent)
        left += isz + pad * 0.65
      }

      // Track numbers badge on right side
      const badgeW = Math.min(w * 0.24, h * 1.65)
      const bx = w - pad - badgeW
      c.fillStyle = '#181c22'
      c.beginPath()
      c.roundRect(bx, h * 0.22, badgeW, h * 0.62, h * 0.07)
      c.fill()
      label(c, spec.tracksLabel, bx + badgeW / 2, cy, h * 0.34, '#ffffff', 840, 'center', badgeW * 0.88)

      const avail = Math.max(60, bx - left - pad * 0.6)
      if (spec.sub) {
        label(c, spec.jp, left, h * 0.34, h * 0.28, '#14171c', 820, 'left', avail)
        label(c, spec.en, left, h * 0.63, h * 0.19, '#2d333c', 600, 'left', avail)
        label(c, spec.sub, left, h * 0.84, h * 0.145, '#464d57', 540, 'left', avail)
      } else {
        label(c, spec.jp, left, h * 0.39, h * 0.32, '#14171c', 820, 'left', avail)
        label(c, spec.en, left, h * 0.75, h * 0.2, '#2d333c', 600, 'left', avail)
      }
    },
    {
      pxPerMeter: 300,
      maxW: 1280,
      maxH: 320,
      name: `Shinkansen overhead ${key}`,
      theme: 'shinkansen',
      role: 'shinkansen-overhead',
    },
  )
}

// Single shared 4x4 atlas texture for Shinkansen platform overhead car-number signs (1-16号車),
// rendering ALL car markers across all 5 Shinkansen islands in ONE SINGLE DRAW CALL!
function carNumberAtlasMaterial(): T.MeshBasicMaterial {
  return signMaterial(
    'tyo-shk-car-number-atlas',
    2.4,
    1.2,
    (c, w, h) => {
      c.fillStyle = '#14181f'
      c.fillRect(0, 0, w, h)
      const cols = 4
      const rows = 4
      const cw = w / cols
      const ch = h / rows
      for (let i = 0; i < 16; i++) {
        const col = i % cols
        const row = Math.floor(i / cols)
        const x0 = col * cw
        const y0 = row * ch
        const carNum = i + 1
        const isGreen = carNum >= 8 && carNum <= 10
        const isNonRes = carNum <= 3
        c.fillStyle = '#181e26'
        c.fillRect(x0 + 3, y0 + 3, cw - 6, ch - 6)
        // Top accent bar: green for Green Car, blue for Non-Reserved, white for Reserved
        c.fillStyle = isGreen ? '#1b8a4b' : isNonRes ? '#0066cc' : '#dce3ec'
        c.fillRect(x0 + 3, y0 + 3, cw - 6, ch * 0.2)
        // Large car number square on left
        c.fillStyle = '#f8fafc'
        c.fillRect(x0 + 10, y0 + ch * 0.26, cw * 0.34, ch * 0.64)
        label(c, String(carNum), x0 + 10 + cw * 0.17, y0 + ch * 0.59, ch * 0.52, '#14181f', 860, 'center', cw * 0.3)
        // Bilingual car label on right
        label(c, `${carNum}号車`, x0 + cw * 0.71, y0 + ch * 0.45, ch * 0.28, '#ffffff', 780, 'center', cw * 0.48)
        label(
          c,
          isGreen ? 'Green Car' : isNonRes ? 'Non-Res.' : `Car No.${carNum}`,
          x0 + cw * 0.71,
          y0 + ch * 0.76,
          ch * 0.19,
          isGreen ? '#6ff5a8' : isNonRes ? '#7dc6ff' : '#cfd6de',
          620,
          'center',
          cw * 0.48,
        )
      }
    },
    {
      pxPerMeter: 420,
      maxW: 1024,
      maxH: 512,
      name: 'Shinkansen platform car-number markers atlas',
      theme: 'shinkansen',
      role: 'shinkansen-car-markers',
    },
  )
}

export type ShinkansenSignGroups = {
  readonly f1: T.Group
  readonly elevated: T.Group
}

export function buildShinkansenSigns(scene: T.Scene): ShinkansenSignGroups {
  const f1 = new T.Group()
  f1.name = 'signs-shinkansen-1f'
  const elevated = new T.Group()
  elevated.name = 'signs-shinkansen-2f'
  scene.add(f1, elevated)

  const b1F = new Batch(f1)
  const b2F = new Batch(elevated)

  // =========================================================================
  // 1. 1F SHINKANSEN APPROACH & TRANSFER CONCOURSE WAYFINDING
  // Placed strictly clear of concourse's transfer gate headers at x = 95 & x = 131!
  // =========================================================================
  // Approach board on Central Passage west of x=95 (x = 87, z = 0)
  const bothF = shinkansenHeaderMaterial('1f-both-f', 5.2, 0.66, {
    brand: 'both',
    arrow: 'up',
    tracksLabel: '14–23',
    jp: '新幹線 乗換口（東北・北陸・東海道）',
    en: 'Shinkansen Transfer (Tohoku / Hokuriku / Tokaido)',
    sub: '新干线换乘口（20–23 东北·北陆 / 14–19 东海道）',
  })
  const bothB = shinkansenHeaderMaterial('1f-both-b', 5.2, 0.66, {
    brand: 'both',
    arrow: 'down',
    tracksLabel: '1–10',
    jp: 'JR 在来線・丸の内方面',
    en: 'JR Conventional Lines / Marunouchi',
  })
  hangingLightboxMesh(b1F, {
    x: 87,
    y: 3.55,
    z: 0,
    w: 5.2,
    h: 0.66,
    rot: -Math.PI / 2,
    front: bothF,
    back: bothB,
    ceilingY: 4.6,
    theme: SHK_HARDWARE,
  })

  // JR East Shinkansen 1F Hall (x = 113, between 20-21 & 22-23 stairs)
  const eastConcourseF = shinkansenHeaderMaterial('1f-east-f', 5.0, 0.64, {
    brand: 'east',
    arrow: 'up',
    tracksLabel: '20–23',
    jp: '東北・北海道・秋田・山形・上越・北陸新幹線',
    en: 'Tohoku / Hokkaido / Akita / Joetsu / Hokuriku Shinkansen',
  })
  const eastConcourseB = shinkansenHeaderMaterial('1f-east-b', 5.0, 0.64, {
    brand: 'central',
    arrow: 'up',
    tracksLabel: '14–19',
    jp: '東海道・山陽新幹線（名古屋・京都・新大阪）',
    en: 'Tokaido / Sanyo Shinkansen (Nagoya / Shin-Osaka)',
  })
  for (const z of [-83, 0, 83]) {
    hangingLightboxMesh(b1F, {
      x: 113,
      y: 3.55,
      z,
      w: 5.0,
      h: 0.64,
      rot: -Math.PI / 2,
      front: eastConcourseB,
      back: eastConcourseF,
      ceilingY: 4.6,
      theme: SHK_HARDWARE,
    })
  }

  // JR Central Tokaido Shinkansen 1F Hall (x = 149 & x = 167, Central/North/South passages)
  const centralF = shinkansenHeaderMaterial('1f-central-f', 5.0, 0.64, {
    brand: 'central',
    arrow: 'up',
    tracksLabel: '14–19',
    jp: '東海道・山陽新幹線 のりば',
    en: 'Tokaido / Sanyo Shinkansen Platforms 14–19',
    sub: 'のぞみ・ひかり・こだま  Nozomi / Hikari / Kodama',
  })
  const centralB = shinkansenHeaderMaterial('1f-central-b', 5.0, 0.64, {
    brand: 'central',
    arrow: reverseArrow('up'),
    tracksLabel: '八重洲',
    jp: '八重洲口・JR在来線 のりかえ',
    en: 'Yaesu Exit / JR Conventional Transfer',
  })
  for (const x of [149, 167]) {
    for (const z of [-83, 0, 83]) {
      hangingLightboxMesh(b1F, {
        x,
        y: 3.55,
        z,
        w: 5.0,
        h: 0.64,
        rot: -Math.PI / 2,
        front: centralF,
        back: centralB,
        ceilingY: 4.6,
        theme: SHK_HARDWARE,
      })
    }
  }

  // =========================================================================
  // 2. 2F SHINKANSEN PLATFORM NAMEPLATES, EXIT HEADERS & CAR-NUMBER MARKERS
  // =========================================================================
  const shkIslands = platforms.filter((p) => p.shinkansen)
  const carMarkerGeos: T.BufferGeometry[] = []

  const addCarMarkerQuad = (
    carIdx: number,
    wx: number,
    wy: number,
    wz: number,
    mw: number,
    mh: number,
    rotY: number,
  ) => {
    const col = carIdx % 4
    const row = Math.floor(carIdx / 4)
    const g = new T.PlaneGeometry(mw, mh)
    const uv = g.attributes.uv
    for (let k = 0; k < uv.count; k++) {
      const u = (col + 0.02 + uv.getX(k) * 0.96) / 4
      const v = (3 - row + 0.02 + uv.getY(k) * 0.96) / 4
      uv.setXY(k, u, v)
    }
    carMarkerGeos.push(g.rotateY(rotY).translate(wx, wy, wz))
  }

  // Shared overhead platform exit headers (1 for JR East 20-23, 1 for JR Central 14-19)
  const platEastMat = shinkansenHeaderMaterial('2f-plat-east', 4.0, 0.62, {
    brand: 'east',
    arrow: 'down',
    tracksLabel: '20–23',
    jp: '東北・上越・北陸新幹線 / 出口・在来線',
    en: 'JR East Shinkansen · Concourse & Exits',
  })
  const platCentralMat = shinkansenHeaderMaterial('2f-plat-central', 4.0, 0.62, {
    brand: 'central',
    arrow: 'down',
    tracksLabel: '14–19',
    jp: '東海道・山陽新幹線 / 出口・在来線',
    en: 'Tokaido Shinkansen · Concourse & Exits',
  })

  for (const p of shkIslands) {
    const isCentral = p.number >= 14 && p.number <= 19
    const ceilY = 11.45
    const npEast = isCentral ? jrCentralShinkansenNameplate(1) : jrEastShinkansenNameplate(1)
    const npWest = isCentral ? jrCentralShinkansenNameplate(-1) : jrEastShinkansenNameplate(-1)

    // Backlit Shinkansen station nameplates suspended down platform centerline
    for (const z of [-56, 56]) {
      hangingLightboxMesh(b2F, {
        x: p.x,
        y: p.y + 3.55,
        z,
        w: 2.35,
        h: 0.82,
        rot: Math.PI / 2,
        front: npEast,
        back: npWest,
        ceilingY: ceilY,
        theme: SHK_HARDWARE,
      })
    }

    // Overhead platform header sign above stairs (z = ±36)
    const platMat = isCentral ? platCentralMat : platEastMat
    for (const z of [-36, 36]) {
      hangingLightboxMesh(b2F, {
        x: p.x,
        y: p.y + 3.65,
        z,
        w: 4.0,
        h: 0.62,
        rot: 0,
        front: platMat,
        back: platMat,
        ceilingY: ceilY,
        theme: SHK_HARDWARE,
      })
    }

    // Overhead car-number markers along both sides of every Shinkansen platform (1-10 / 1-12 / 1-16)
    const westTrack = tracks.find((t) => t.number === p.tracks[0])!
    const totalDisplayCars = isCentral ? 16 : westTrack.cars
    const visualCars = westTrack.visualCars
    for (let i = 0; i < visualCars; i++) {
      // Map visual car index smoothly to authentic display car number (1..16 on Tokaido!)
      const displayCar = isCentral
        ? Math.min(16, Math.max(1, Math.round((i / (visualCars - 1)) * (totalDisplayCars - 1)) + 1))
        : i + 1
      const z = (i - (visualCars - 1) / 2) * 25
      // Place markers cleanly at x = p.x ± 3.65 (above waiting edge, y = 9.15 m, bottom = 8.93 m)
      for (const sx of [-1, 1]) {
        const mx = p.x + sx * 3.65
        const my = p.y + 3.15
        b2F.block(mx, my, z, 0.72, 0.36, 0.08, SHK_HARDWARE.cabinet, steel)
        b2F.pipe(mx, my + 0.18, z, mx, ceilY, z, 0.025, SHK_HARDWARE.rod, steel)
        addCarMarkerQuad(displayCar - 1, mx, my, z + 0.048, 0.68, 0.32, 0)
        addCarMarkerQuad(displayCar - 1, mx, my, z - 0.048, 0.68, 0.32, Math.PI)
      }
    }
  }

  b1F.finish()
  b2F.finish()

  if (carMarkerGeos.length) {
    const markerMesh = new T.Mesh(mergeGeometries(carMarkerGeos), carNumberAtlasMaterial())
    markerMesh.name = 'tokyo-shinkansen-car-markers'
    elevated.add(markerMesh)
  }

  for (const grp of [f1, elevated]) {
    grp.traverse((o) => {
      if (o instanceof T.Mesh) o.castShadow = false
    })
  }

  return { f1, elevated }
}
