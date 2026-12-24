import * as T from 'three'
import { glass, glow, label, solid, steel, warm } from '../../../core/art.ts'
import { JR, JR_LINES, signMaterial } from '../signage/index.ts'
import { platformTactileLinks } from './boardingArt.ts'
import type { Bay } from './platformRoof.ts'
import type { Platform } from './rail.ts'
import {
  platformAeds,
  platformBenches,
  platformControlCores,
  platformEmergencyUnits,
  platformKiosks,
  platformOverheadSafety,
  platformStaffBooths,
  platformVendingBanks,
  platformWaitingRooms,
  type EmergencyUnitSpec,
  type OverheadSafetySpec,
  type PlatformAedSpec,
  type PlatformBenchSpec,
  type PlatformKioskSpec,
  type SmokeControlCoreSpec,
  type StaffBoothSpec,
  type VendingBankSpec,
  type WaitingRoomSpec,
} from './platformAmenitiesLayout.ts'

const charcoal = 0x2a3137
const frameAlum = 0x9aa4a9
const brightAlum = 0xcfd6d8
const cedar = 0xb98552
const cedarDark = 0x7c5432
const ceilingOff = 0xe9ece8

const beaconDomeGeo = new T.CylinderGeometry(0.055, 0.064, 0.135, 14)

function waitingRoomFascia(w: number, h: number, underground: boolean) {
  const key = `plat-waiting-fascia-${underground ? 'ug' : 'el'}-${w.toFixed(2)}`
  return signMaterial(
    key,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = underground ? '#1d2630' : '#242b33'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = underground ? '#5ec2e6' : JR_LINES.A.bg
      c.fillRect(0, ch - Math.max(4, ch * 0.14), cw, Math.max(4, ch * 0.14))
      const pad = ch * 0.18
      const bsz = ch * 0.6
      c.fillStyle = '#f5f6f2'
      c.beginPath()
      c.roundRect(pad, (ch - bsz) * 0.44, bsz * 1.15, bsz, 6)
      c.fill()
      label(c, '待', pad + bsz * 0.575, (ch - bsz) * 0.44 + bsz * 0.52, bsz * 0.66, '#182028', 800, 'center')
      const cx = cw * 0.52
      label(c, '待合室　Waiting Room', cx, ch * 0.36, ch * 0.34, '#ffffff', 760, 'center', cw * 0.72)
      label(c, '空調完備・禁煙　Air-Conditioned · Non-Smoking', cx, ch * 0.72, ch * 0.19, '#c7d2dc', 540, 'center', cw * 0.74)
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 128,
      name: underground ? 'Umekita waiting room fascia' : 'Platform waiting room fascia',
      theme: 'jrDark',
      texts: ['待合室', 'Waiting Room'],
      role: 'platform-waiting-fascia',
    },
  )
}

function kioskFascia(k: PlatformKioskSpec, w: number, h: number) {
  return signMaterial(
    `plat-kiosk-fascia-${k.id}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#f8f8f4'
      c.fillRect(0, 0, cw, ch)
      // Authentic JR Osaka Platform 1/2 7-Eleven Kiosk horizontal tri-color wrap stripes
      const sh = ch * 0.1
      c.fillStyle = '#f08300'
      c.fillRect(0, ch * 0.22, cw, sh)
      c.fillStyle = '#008651'
      c.fillRect(0, ch * 0.36, cw, sh)
      c.fillStyle = '#d9281c'
      c.fillRect(0, ch * 0.5, cw, sh)
      // Center protruding white backlit "7-ELEVEN Kiosk" emblem panel (blue "Kiosk")
      const boxW = cw * 0.44
      const boxX = (cw - boxW) * 0.5
      c.fillStyle = '#ffffff'
      c.fillRect(boxX, ch * 0.06, boxW, ch * 0.88)
      c.strokeStyle = '#c8cdd0'
      c.lineWidth = 4
      c.strokeRect(boxX, ch * 0.06, boxW, ch * 0.88)
      label(c, '7', boxX + boxW * 0.24, ch * 0.43, ch * 0.52, '#d9281c', 880, 'center')
      label(c, 'ELEVEN', boxX + boxW * 0.24, ch * 0.43, ch * 0.13, '#008651', 860, 'center', boxW * 0.26)
      label(c, 'Kiosk', boxX + boxW * 0.64, ch * 0.42, ch * 0.34, '#0068b7', 860, 'center', boxW * 0.5)
      label(c, k.jp, cw * 0.5, ch * 0.78, ch * 0.16, '#263038', 700, 'center', boxW * 0.92)
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 160,
      name: `Platform kiosk ${k.id}`,
      theme: 'oscLight',
      texts: ['7-ELEVEN Kiosk', k.jp, k.en],
      role: 'platform-kiosk-fascia',
    },
  )
}

function kioskEndFascia(w: number, h: number) {
  return signMaterial(
    `plat-kiosk-end-fascia-${w.toFixed(2)}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#f6f7f4'
      c.fillRect(0, 0, cw, ch)
      // Wrap authentic 7-Eleven horizontal orange/green/red stripes cleanly around ±X fascia ends
      const sh = ch * 0.1
      c.fillStyle = '#f08300'
      c.fillRect(0, ch * 0.22, cw, sh)
      c.fillStyle = '#008651'
      c.fillRect(0, ch * 0.36, cw, sh)
      c.fillStyle = '#d9281c'
      c.fillRect(0, ch * 0.5, cw, sh)
    },
    {
      pxPerMeter: 240,
      maxW: 512,
      maxH: 144,
      name: 'Platform 1/2 7-Eleven Kiosk end fascia wrap',
      theme: 'oscLight',
      texts: [],
      role: 'platform-kiosk-end-fascia',
    },
  )
}

function kioskEndSign(w: number, h: number) {
  return signMaterial(
    'plat-kiosk-end-side-sign',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#d2d7da'
      c.lineWidth = 6
      c.strokeRect(3, 3, cw - 6, ch - 6)
      // Top & bottom tri-color bars matching 2f_platform_1_2_kiosk_7eleven.jpg
      const bh = ch * 0.036
      for (const baseY of [ch * 0.04, ch * 0.85]) {
        c.fillStyle = '#f08300'
        c.fillRect(10, baseY, cw - 20, bh)
        c.fillStyle = '#008651'
        c.fillRect(10, baseY + bh + 4, cw - 20, bh)
        c.fillStyle = '#d9281c'
        c.fillRect(10, baseY + (bh + 4) * 2, cw - 20, bh)
      }
      label(c, '7', cw * 0.5, ch * 0.34, cw * 0.72, '#d9281c', 880, 'center')
      label(c, 'ELEVEN', cw * 0.5, ch * 0.34, cw * 0.16, '#008651', 860, 'center', cw * 0.72)
      label(c, 'Kiosk', cw * 0.5, ch * 0.57, cw * 0.34, '#0068b7', 860, 'center', cw * 0.82)
      label(c, 'キヨスク', cw * 0.5, ch * 0.7, cw * 0.2, '#222a32', 760, 'center', cw * 0.82)
      label(c, '1番のりば', cw * 0.5, ch * 0.79, cw * 0.16, '#48525a', 680, 'center', cw * 0.82)
    },
    {
      pxPerMeter: 360,
      maxW: 208,
      maxH: 520,
      name: 'Platform 1/2 7-Eleven Kiosk illuminated side sign',
      theme: 'oscLight',
      texts: ['7-ELEVEN Kiosk', 'キヨスク', '1番のりば'],
      role: 'platform-kiosk-side-sign',
    },
  )
}

function kioskShowcase(w: number, h: number) {
  return signMaterial(
    'plat-kiosk-shelf-7eleven',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#edf3f5'
      c.fillRect(0, 0, cw, ch)
      // Left 60%: chilled beverages & bottled teas; Right 40%: onigiri, sandwiches & snacks
      const splitX = cw * 0.58
      c.fillStyle = '#d8e8f0'
      c.fillRect(0, 0, splitX - 4, ch)
      c.fillStyle = '#f6f2e8'
      c.fillRect(splitX + 4, 0, cw - splitX - 4, ch)
      const rows = 4
      const rowH = ch / rows
      const drinkPalette = ['#1d8242', '#df3b2c', '#186bb5', '#f2b71d', '#f5f4ef', '#4fa8c9']
      const snackPalette = ['#e8832c', '#d83f35', '#2a7b4f', '#f4d35e', '#8c532c', '#f5f2e6']
      for (let r = 0; r < rows; r++) {
        const y = r * rowH
        c.fillStyle = '#bcc8ce'
        c.fillRect(0, y + rowH - 8, cw, 8)
        for (let i = 0; i < 10; i++) {
          const x = 6 + i * ((splitX - 16) / 10)
          const bw = (splitX - 16) / 10 - 6
          c.fillStyle = drinkPalette[(i + r * 3) % drinkPalette.length]
          c.fillRect(x, y + rowH * 0.2, bw, rowH * 0.68)
          c.fillStyle = '#ffffff66'
          c.fillRect(x + 2, y + rowH * 0.24, bw * 0.26, rowH * 0.56)
        }
        for (let i = 0; i < 7; i++) {
          const x = splitX + 10 + i * ((cw - splitX - 18) / 7)
          const bw = (cw - splitX - 18) / 7 - 6
          c.fillStyle = snackPalette[(i + r * 2) % snackPalette.length]
          c.fillRect(x, y + rowH * 0.24, bw, rowH * 0.64)
        }
      }
      c.fillStyle = '#008651'
      c.fillRect(splitX - 3, 0, 6, ch)
    },
    {
      pxPerMeter: 220,
      maxW: 768,
      maxH: 384,
      name: 'Platform 1/2 7-Eleven Kiosk display',
      theme: 'oscLight',
      texts: [],
      role: 'platform-kiosk-display',
    },
  )
}

function staffBoothFascia(s: StaffBoothSpec, w: number, h: number) {
  return signMaterial(
    `plat-staff-fascia-${s.id}`,
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#1e262e'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = JR_LINES.A.bg
      c.fillRect(0, ch - Math.max(5, ch * 0.16), cw, Math.max(5, ch * 0.16))
      const pad = ch * 0.16
      const bw = ch * 0.88
      const bh = ch * 0.56
      c.fillStyle = '#0072bc'
      c.beginPath()
      c.roundRect(pad, (ch - bh) * 0.42, bw, bh, 6)
      c.fill()
      label(c, 'JR', pad + bw * 0.5, (ch - bh) * 0.42 + bh * 0.52, bh * 0.62, '#ffffff', 840, 'center')
      const cx = cw * 0.53
      label(c, '駅員詰所　Station Staff', cx, ch * 0.36, ch * 0.34, '#ffffff', 800, 'center', cw * 0.72)
      label(c, `${s.jp} · 運行管理・ご案内`, cx, ch * 0.71, ch * 0.19, '#c7d4e0', 580, 'center', cw * 0.72)
    },
    {
      pxPerMeter: 240,
      maxW: 1024,
      maxH: 128,
      name: `Platform staff booth ${s.id}`,
      theme: 'jrDark',
      texts: ['駅員詰所', 'Station Staff', s.jp],
      role: 'platform-staff-booth-fascia',
    },
  )
}

function smokeControlFace(w: number, h: number) {
  return signMaterial(
    'plat-smoke-control-panel',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#d4d9dc'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#b9261d'
      c.fillRect(0, 0, cw, ch * 0.18)
      label(c, '排煙制御盤・防災設備', cw * 0.5, ch * 0.095, ch * 0.085, '#ffffff', 800, 'center', cw * 0.9)
      label(c, 'FR Smoke Extraction Control Core', cw * 0.5, ch * 0.24, ch * 0.055, '#22282f', 660, 'center', cw * 0.9)
      // Recessed mimic panel & green/amber/red status LEDs
      const px = cw * 0.1
      const py = ch * 0.3
      const pw = cw * 0.8
      const ph = ch * 0.34
      c.fillStyle = '#1f262d'
      c.fillRect(px, py, pw, ph)
      c.strokeStyle = '#6f7a82'
      c.lineWidth = 4
      c.strokeRect(px, py, pw, ph)
      const cols = ['#2ee58a', '#2ee58a', '#f2c12e', '#2ee58a', '#e83e32', '#2ee58a']
      for (let i = 0; i < cols.length; i++) {
        c.fillStyle = cols[i]
        c.beginPath()
        c.arc(px + (i + 0.5) * (pw / cols.length), py + ph * 0.36, Math.min(10, pw * 0.036), 0, Math.PI * 2)
        c.fill()
      }
      label(c, 'NORMAL · FAN STANDBY', cw * 0.5, py + ph * 0.76, ch * 0.048, '#9ce8c4', 700, 'center', pw * 0.9)
      // Lower stainless louver grille slats
      for (let y = ch * 0.7; y < ch * 0.94; y += ch * 0.036) {
        c.fillStyle = '#5d666d'
        c.fillRect(px, y, pw, ch * 0.016)
      }
    },
    {
      pxPerMeter: 260,
      maxW: 512,
      maxH: 640,
      name: 'FR smoke-extraction control panel',
      theme: 'oscLight',
      texts: ['排煙制御盤', 'FR Smoke Extraction Control Core'],
      role: 'platform-smoke-control-core',
    },
  )
}

function aedCabinetFace() {
  return signMaterial(
    'plat-aed-cabinet-face',
    0.34,
    0.44,
    (c, cw, ch) => {
      c.fillStyle = '#f8f8f5'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d32620'
      c.fillRect(0, 0, cw, ch * 0.24)
      label(c, 'AED', cw * 0.5, ch * 0.13, ch * 0.16, '#ffffff', 860, 'center')
      // Green heart with white lightning bolt emblem
      const cx = cw * 0.5
      const cy = ch * 0.49
      const r = cw * 0.22
      c.fillStyle = '#008c47'
      c.beginPath()
      c.arc(cx - r * 0.45, cy - r * 0.15, r * 0.55, 0, Math.PI * 2)
      c.arc(cx + r * 0.45, cy - r * 0.15, r * 0.55, 0, Math.PI * 2)
      c.moveTo(cx - r * 0.96, cy)
      c.lineTo(cx, cy + r * 1.15)
      c.lineTo(cx + r * 0.96, cy)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.moveTo(cx + r * 0.08, cy - r * 0.45)
      c.lineTo(cx - r * 0.28, cy + r * 0.08)
      c.lineTo(cx + r * 0.02, cy + r * 0.08)
      c.lineTo(cx - r * 0.12, cy + r * 0.58)
      c.lineTo(cx + r * 0.32, cy - r * 0.04)
      c.lineTo(cx + r * 0.02, cy - r * 0.04)
      c.closePath()
      c.fill()
      // Bilingual bottom strip
      c.fillStyle = '#181c22'
      c.fillRect(cw * 0.08, ch * 0.74, cw * 0.84, ch * 0.2)
      label(c, '自動体外式除細動器', cw * 0.5, ch * 0.81, ch * 0.056, '#ffffff', 740, 'center', cw * 0.78)
      label(c, 'Automated Defibrillator', cw * 0.5, ch * 0.895, ch * 0.044, '#cfd8e0', 600, 'center', cw * 0.78)
    },
    {
      pxPerMeter: 520,
      maxW: 256,
      maxH: 320,
      name: 'Platform AED cabinet face',
      theme: 'alert',
      texts: ['AED', '自動体外式除細動器'],
      role: 'platform-aed-cabinet',
    },
  )
}

function aedBladeFace() {
  return signMaterial(
    'plat-aed-blade-sign',
    0.34,
    0.22,
    (c, cw, ch) => {
      c.fillStyle = '#008c47'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d32620'
      c.fillRect(0, 0, cw * 0.32, ch)
      // Crisp white '+' cross on red left badge
      c.fillStyle = '#ffffff'
      const cx = cw * 0.16
      const cy = ch * 0.5
      c.fillRect(cx - ch * 0.22, cy - ch * 0.07, ch * 0.44, ch * 0.14)
      c.fillRect(cx - ch * 0.07, cy - ch * 0.22, ch * 0.14, ch * 0.44)
      label(c, 'AED', cw * 0.66, ch * 0.52, ch * 0.56, '#ffffff', 860, 'center', cw * 0.6)
    },
    {
      pxPerMeter: 520,
      maxW: 256,
      maxH: 168,
      name: 'Platform AED blade sign',
      theme: 'jrGreen',
      texts: ['AED'],
      role: 'platform-aed-blade',
    },
  )
}

function emergencyStopPlate() {
  return signMaterial(
    'plat-emergency-stop-plate',
    0.32,
    0.52,
    (c, cw, ch) => {
      // Yellow/black diagonal hazard border frame
      c.fillStyle = '#f2c318'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#16191e'
      for (let x = -ch; x < cw + ch; x += 28) {
        c.beginPath()
        c.moveTo(x, ch)
        c.lineTo(x + 14, ch)
        c.lineTo(x + 14 + ch * 0.35, 0)
        c.lineTo(x + ch * 0.35, 0)
        c.closePath()
        c.fill()
      }
      // Inner crimson alert header & button surround
      const pad = 14
      c.fillStyle = '#c8241d'
      c.fillRect(pad, pad, cw - pad * 2, ch * 0.58)
      label(c, '非常ボタン', cw * 0.5, pad + ch * 0.11, ch * 0.1, '#ffffff', 860, 'center', cw - pad * 2.8)
      label(c, 'EMERGENCY STOP', cw * 0.5, pad + ch * 0.2, ch * 0.048, '#ffe26a', 760, 'center', cw - pad * 2.8)
      // Recessed target circle behind physical push button
      c.fillStyle = '#f7e17c'
      c.fillRect(cw * 0.2, pad + ch * 0.25, cw * 0.6, ch * 0.28)
      c.fillStyle = '#c8241d'
      c.beginPath()
      c.arc(cw * 0.5, pad + ch * 0.39, cw * 0.18, 0, Math.PI * 2)
      c.fill()
      // Lower stainless intercom grille & call label
      const iy = pad + ch * 0.61
      const ih = ch - iy - pad
      c.fillStyle = '#252c34'
      c.fillRect(pad, iy, cw - pad * 2, ih)
      c.fillStyle = '#aeb7be'
      for (let y = iy + 14; y < iy + ih * 0.56; y += 9) {
        c.fillRect(pad + 18, y, cw - pad * 2 - 36, 4)
      }
      label(c, 'インターホン · Intercom', cw * 0.5, iy + ih * 0.78, ch * 0.044, '#ffffff', 700, 'center', cw - pad * 2.6)
    },
    {
      pxPerMeter: 520,
      maxW: 256,
      maxH: 416,
      name: 'Platform emergency stop and intercom',
      theme: 'alert',
      texts: ['非常ボタン', 'EMERGENCY STOP', 'インターホン'],
      role: 'platform-emergency-stop',
    },
  )
}

function intercomCompactPlate() {
  return signMaterial(
    'plat-emergency-intercom-compact',
    0.26,
    0.22,
    (c, cw, ch) => {
      c.fillStyle = '#242b33'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#c8241d'
      c.fillRect(0, 0, cw, ch * 0.28)
      label(c, '非常インターホン', cw * 0.5, ch * 0.15, ch * 0.14, '#ffffff', 780, 'center', cw * 0.9)
      c.fillStyle = '#aeb8bf'
      for (let y = ch * 0.38; y < ch * 0.72; y += ch * 0.08) {
        c.fillRect(cw * 0.14, y, cw * 0.72, ch * 0.036)
      }
      label(c, 'Emergency Intercom', cw * 0.5, ch * 0.85, ch * 0.1, '#d2dbe2', 640, 'center', cw * 0.9)
    },
    {
      pxPerMeter: 520,
      maxW: 208,
      maxH: 176,
      name: 'Platform emergency intercom',
      theme: 'alert',
      texts: ['非常インターホン', 'Emergency Intercom'],
      role: 'platform-emergency-intercom',
    },
  )
}

function emergencySosBlade() {
  return signMaterial(
    'plat-emergency-sos-blade',
    0.34,
    0.22,
    (c, cw, ch) => {
      // Authentic JR West two-tone blade: white left ('非常ボタン / Emergency Button'), red right ('SOS')
      c.fillStyle = '#f7f7f2'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#d22720'
      c.fillRect(cw * 0.52, 0, cw * 0.48, ch)
      label(c, '非常ボタン', cw * 0.26, ch * 0.32, ch * 0.2, '#161a20', 840, 'center', cw * 0.46)
      label(c, 'Emergency', cw * 0.26, ch * 0.58, ch * 0.13, '#252b33', 700, 'center', cw * 0.46)
      label(c, 'Button', cw * 0.26, ch * 0.76, ch * 0.13, '#252b33', 700, 'center', cw * 0.46)
      label(c, 'SOS', cw * 0.76, ch * 0.36, ch * 0.34, '#ffffff', 860, 'center', cw * 0.42)
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(cw * 0.76, ch * 0.72, ch * 0.14, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#d22720'
      c.beginPath()
      c.arc(cw * 0.76, ch * 0.72, ch * 0.075, 0, Math.PI * 2)
      c.fill()
    },
    {
      pxPerMeter: 520,
      maxW: 256,
      maxH: 168,
      name: 'Platform SOS emergency blade sign',
      theme: 'alert',
      texts: ['非常ボタン', 'SOS'],
      role: 'platform-emergency-sos-blade',
    },
  )
}

function itvMonitorFace(trackNumber: number) {
  return signMaterial(
    `plat-itv-monitor-t${trackNumber}`,
    1.18,
    0.52,
    (c, cw, ch) => {
      // Authentic JR West 4-screen portrait 24" Full-HD ITV conductor monitor housing (後/中後/中前/前)
      c.fillStyle = '#12151a'
      c.fillRect(0, 0, cw, ch)
      const pad = 12
      const gap = 14
      const gw = (cw - pad * 2 - gap * 3) / 4
      const gh = ch - pad * 2 - 22
      const camLabels = ['後', '中後', '中前', '前']
      for (let i = 0; i < 4; i++) {
        const gx = pad + i * (gw + gap)
        const gy = pad
        // Bright platform ceiling / sky top + concrete deck + silver train side + yellow tactile strip
        c.fillStyle = '#313a44'
        c.fillRect(gx, gy, gw, gh)
        c.fillStyle = '#7b8691'
        c.fillRect(gx, gy + gh * 0.3, gw, gh * 0.7)
        // Silver stainless train body on left side of portrait camera feed
        c.fillStyle = '#bfc8ce'
        c.beginPath()
        c.moveTo(gx, gy + gh * 0.12)
        c.lineTo(gx + gw * 0.46, gy + gh * 0.24)
        c.lineTo(gx + gw * 0.32, gy + gh)
        c.lineTo(gx, gy + gh)
        c.closePath()
        c.fill()
        // Train blue/red livery accent & glowing yellow tactile line
        c.fillStyle = '#0072bc'
        c.beginPath()
        c.moveTo(gx, gy + gh * 0.54)
        c.lineTo(gx + gw * 0.38, gy + gh * 0.56)
        c.lineTo(gx + gw * 0.36, gy + gh * 0.62)
        c.lineTo(gx, gy + gh * 0.61)
        c.closePath()
        c.fill()
        c.fillStyle = '#f5c72c'
        c.beginPath()
        c.moveTo(gx + gw * 0.58, gy + gh)
        c.lineTo(gx + gw * 0.66, gy + gh * 0.28)
        c.lineTo(gx + gw * 0.78, gy + gh * 0.28)
        c.lineTo(gx + gw * 0.78, gy + gh)
        c.closePath()
        c.fill()
        c.strokeStyle = '#5e6a74'
        c.lineWidth = 2
        c.strokeRect(gx, gy, gw, gh)
        // Crisp bottom camera position label pill
        c.fillStyle = '#e8ecee'
        c.fillRect(gx + gw * 0.22, gy + gh + 4, gw * 0.56, 16)
        label(c, `${trackNumber}-${camLabels[i]}`, gx + gw * 0.5, gy + gh + 12, 12, '#14181e', 780, 'center', gw * 0.52)
      }
    },
    {
      pxPerMeter: 440,
      maxW: 640,
      maxH: 280,
      name: `Track ${trackNumber} ITV 4-screen conductor monitor`,
      theme: 'jrDark',
      texts: [`ITV ${trackNumber}`],
      role: 'platform-itv-monitor',
    },
  )
}

function repeaterFace(trackNumber: number) {
  return signMaterial(
    `plat-departure-repeater-t${trackNumber}`,
    0.34,
    0.34,
    (c, cw, ch) => {
      c.fillStyle = '#15181d'
      c.fillRect(0, 0, cw, ch)
      c.strokeStyle = '#5a626a'
      c.lineWidth = 6
      c.strokeRect(6, 6, cw - 12, ch - 12)
      // Authentic JR West amber-yellow luminous circular LED repeater lens (出発反応標識)
      const cx = cw * 0.5
      const cy = ch * 0.45
      const r = cw * 0.29
      c.fillStyle = '#3a2b08'
      c.beginPath()
      c.arc(cx, cy, r + 6, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#ffcb2b'
      c.beginPath()
      c.arc(cx, cy, r, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#fff2a6'
      c.beginPath()
      c.arc(cx, cy, r * 0.62, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#e8e8e0'
      c.fillRect(cw * 0.18, ch * 0.8, cw * 0.64, ch * 0.14)
      label(c, `${trackNumber}出反`, cw * 0.5, ch * 0.875, ch * 0.11, '#14171c', 820, 'center', cw * 0.58)
    },
    {
      pxPerMeter: 480,
      maxW: 200,
      maxH: 200,
      name: `Track ${trackNumber} departure repeater`,
      theme: 'jrDark',
      texts: [`${trackNumber}出反`],
      role: 'platform-departure-repeater',
    },
  )
}

function safetyMirrorFace() {
  return signMaterial(
    'plat-curved-safety-mirror-face',
    0.64,
    0.44,
    (c, cw, ch) => {
      // Full-frame rounded-square convex safety mirror matching 2f_platform_mirror_departure_repeater.jpg:
      // crisp safety-orange perimeter rubber gasket + bright convex reflective glass with curved platform scene
      c.fillStyle = '#e86b1a'
      c.fillRect(0, 0, cw, ch)
      const rim = Math.round(Math.min(cw, ch) * 0.065)
      const rad = Math.round(Math.min(cw, ch) * 0.16)
      c.save()
      c.beginPath()
      c.roundRect(rim, rim, cw - rim * 2, ch - rim * 2, rad)
      c.clip()
      // Convex radial sheen + subtly barrel-curved canopy/train/platform reflection
      const grad = c.createLinearGradient(0, rim, 0, ch - rim)
      grad.addColorStop(0, '#c8d6e0')
      grad.addColorStop(0.32, '#8fa0ad')
      grad.addColorStop(0.54, '#5a6570')
      grad.addColorStop(0.84, '#7d878e')
      grad.addColorStop(1, '#555d64')
      c.fillStyle = grad
      c.fillRect(rim, rim, cw - rim * 2, ch - rim * 2)
      // Curved reflective silver train body & blue band on left half
      c.fillStyle = '#c5cfd6'
      c.beginPath()
      c.moveTo(rim, ch * 0.28)
      c.quadraticCurveTo(cw * 0.44, ch * 0.36, cw * 0.42, ch - rim)
      c.lineTo(rim, ch - rim)
      c.closePath()
      c.fill()
      c.fillStyle = '#0072bc'
      c.beginPath()
      c.moveTo(rim, ch * 0.62)
      c.quadraticCurveTo(cw * 0.42, ch * 0.64, cw * 0.42, ch * 0.7)
      c.lineTo(rim, ch * 0.69)
      c.closePath()
      c.fill()
      // Curved yellow platform safety tactile line on right half
      c.fillStyle = '#f2c12e'
      c.beginPath()
      c.moveTo(cw * 0.56, ch - rim)
      c.quadraticCurveTo(cw * 0.64, ch * 0.58, cw * 0.72, ch * 0.42)
      c.lineTo(cw * 0.8, ch * 0.42)
      c.quadraticCurveTo(cw * 0.74, ch * 0.6, cw * 0.72, ch - rim)
      c.closePath()
      c.fill()
      // Bright convex glass dome specular highlight across upper-left arc
      const glare = c.createRadialGradient(cw * 0.34, ch * 0.24, 6, cw * 0.38, ch * 0.32, cw * 0.55)
      glare.addColorStop(0, '#ffffffb0')
      glare.addColorStop(0.35, '#e8f4ff40')
      glare.addColorStop(1, '#ffffff00')
      c.fillStyle = glare
      c.fillRect(rim, rim, cw - rim * 2, ch - rim * 2)
      c.restore()
      // Inner dark rubber glass-seat trim ring
      c.strokeStyle = '#242930'
      c.lineWidth = 4
      c.beginPath()
      c.roundRect(rim, rim, cw - rim * 2, ch - rim * 2, rad)
      c.stroke()
    },
    {
      pxPerMeter: 500,
      maxW: 320,
      maxH: 224,
      name: 'Platform curved safety mirror face',
      theme: 'jrDark',
      texts: [],
      role: 'platform-safety-mirror',
    },
  )
}

function curicoFace(w: number, h: number) {
  return signMaterial(
    'plat-curico-vending-face',
    w,
    h,
    (c, cw, ch) => {
      c.fillStyle = '#f3f5f6'
      c.fillRect(0, 0, cw, ch)
      c.fillStyle = '#0072bc'
      c.fillRect(0, 0, cw, ch * 0.13)
      label(c, 'CURICO', cw * 0.08, ch * 0.068, ch * 0.06, '#ffffff', 820, 'left', cw * 0.48)
      c.fillStyle = '#0c4f8a'
      c.beginPath()
      c.roundRect(cw * 0.62, ch * 0.032, cw * 0.32, ch * 0.072, 6)
      c.fill()
      label(c, 'ICOCA', cw * 0.78, ch * 0.068, ch * 0.042, '#9ce4ff', 760, 'center', cw * 0.28)
      const pad = cw * 0.07
      const winY = ch * 0.16
      const winH = ch * 0.44
      c.fillStyle = '#dff0f7'
      c.fillRect(pad, winY, cw - pad * 2, winH)
      const colors = ['#1e7a3d', '#d93829', '#1f6db5', '#e8a825', '#7c4829', '#4aa8c7', '#f0f2f0']
      for (let r = 0; r < 3; r++) {
        const ry = winY + r * (winH / 3)
        c.fillStyle = '#9db4c0'
        c.fillRect(pad, ry + winH / 3 - 5, cw - pad * 2, 5)
        for (let i = 0; i < 7; i++) {
          const bx = pad + 8 + i * ((cw - pad * 2 - 16) / 7)
          const bw = (cw - pad * 2 - 16) / 7 - 5
          c.fillStyle = colors[(i + r * 2) % colors.length]
          c.fillRect(bx, ry + 10, bw, winH / 3 - 18)
          c.fillStyle = r === 2 ? '#e64233' : '#1b79c9'
          c.fillRect(bx, ry + winH / 3 - 10, bw, 5)
        }
      }
      c.fillStyle = '#252c33'
      c.fillRect(pad, ch * 0.64, cw - pad * 2, ch * 0.13)
      c.fillStyle = '#38b5ff'
      c.fillRect(cw * 0.64, ch * 0.665, cw * 0.22, ch * 0.08)
      c.fillStyle = '#1b2025'
      c.fillRect(pad, ch * 0.81, cw - pad * 2, ch * 0.14)
    },
    {
      pxPerMeter: 300,
      maxW: 384,
      maxH: 640,
      name: 'CURICO vending machine',
      theme: 'oscLight',
      texts: ['CURICO', 'ICOCA'],
      role: 'platform-vending',
    },
  )
}

function drawWaitingRoom(b: Bay, w: WaitingRoomSpec) {
  b.origin = { x: w.x, z: w.z, yaw: w.yaw }
  const L = w.length
  const D = w.depth
  const H = w.height
  const halfL = L / 2
  const halfD = D / 2
  const fasciaH = 0.34
  const glassTop = H - fasciaH
  const doorW = 1.24
  const sideGlassL = (L - doorW) / 2 - 0.1

  b.block(0, 0.03, 0, L, 0.06, D, 0xc3c6c2)
  b.block(0, 0.066, 0, L - 0.24, 0.012, D - 0.24, 0x9aa2a6)

  b.block(0, H - fasciaH / 2, 0, L, fasciaH, D, charcoal, steel)
  b.block(0, H - 0.015, 0, L + 0.08, 0.04, D + 0.08, frameAlum, steel)
  b.block(0, glassTop - 0.025, 0, L - 0.16, 0.04, D - 0.16, ceilingOff)
  for (const dz of [-0.36, 0.36]) {
    b.block(0, glassTop - 0.055, dz, L - 0.9, 0.024, 0.11, 0xfff2d8, glow)
  }
  b.block(0, glassTop - 0.05, 0, 1.4, 0.03, 0.36, 0x727a7f, steel)
  if (!w.underground) {
    b.block(0, H + 0.14, 0, 1.5, 0.24, 0.86, 0x879094, steel)
  }

  const fasciaMat = waitingRoomFascia(L - 0.12, fasciaH - 0.04, w.underground)
  for (const s of [-1, 1]) {
    b.wall(0, H - fasciaH / 2, s * (halfD + 0.022), L - 0.12, fasciaH - 0.04, s > 0 ? 0 : Math.PI, fasciaMat)
  }

  for (const s of [-1, 1]) {
    const z = s * (halfD - 0.04)
    for (const sx of [-1, 1]) {
      b.block(sx * (halfL - 0.045), glassTop / 2, z, 0.09, glassTop, 0.09, charcoal, steel)
      b.block(sx * (doorW / 2 + 0.04), glassTop / 2, z, 0.08, glassTop, 0.09, charcoal, steel)
      const midX = sx * (doorW / 2 + 0.08 + sideGlassL / 2)
      b.block(midX, glassTop / 2, z, 0.055, glassTop, 0.07, frameAlum, steel)
      b.block(midX, glassTop / 2 + 0.04, z, sideGlassL, glassTop - 0.16, 0.024, 0xa8c8d4, glass)
      b.block(midX, 1.12, z + s * 0.018, sideGlassL - 0.04, 0.055, 0.01, brightAlum, steel)
      b.block(midX, 0.14, z, sideGlassL, 0.12, 0.06, charcoal, steel)
    }
    b.block(0, 2.16, z, doorW, 0.08, 0.085, frameAlum, steel)
    b.block(0, 1.12, z - s * 0.015, doorW - 0.04, 2.02, 0.022, 0x9ec4d4, glass)
    b.block(0, 1.12, z + s * 0.008, doorW - 0.08, 0.05, 0.01, w.underground ? 0x5ec2e6 : 0x0072bc)
  }

  for (const sx of [-1, 1]) {
    const x = sx * (halfL - 0.04)
    b.block(x, glassTop / 2 + 0.06, 0, 0.024, glassTop - 0.22, D - 0.22, 0xa8c8d4, glass)
    b.block(x, 1.12, 0, 0.05, 0.055, D - 0.2, brightAlum, steel)
    b.block(x, 0.12, 0, 0.07, 0.11, D - 0.2, charcoal, steel)
    b.block(x, glassTop / 2, 0, 0.055, glassTop - 0.04, 0.06, frameAlum, steel)
  }

  for (const sx of [-1, 1]) {
    const bx = sx * (halfL - 0.34)
    b.block(bx, 0.44, 0, 0.44, 0.065, D - 0.38, cedar, solid)
    b.block(bx + sx * 0.18, 0.72, 0, 0.055, 0.38, D - 0.42, cedarDark, solid)
    b.block(bx, 0.24, 0, 0.3, 0.36, D - 0.62, charcoal, steel)
  }
  const sideBenchL = Math.max(0.8, sideGlassL - 0.32)
  for (const s of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const bx = sx * (doorW / 2 + 0.22 + sideBenchL / 2)
      const bz = s * (halfD - 0.34)
      b.block(bx, 0.44, bz, sideBenchL, 0.065, 0.42, cedar, solid)
      b.block(bx, 0.24, bz, sideBenchL - 0.2, 0.36, 0.26, charcoal, steel)
    }
  }
}

function drawPlatformKiosk(b: Bay, k: PlatformKioskSpec) {
  b.origin = { x: k.x, z: k.z, yaw: k.yaw }
  const L = k.length
  const D = k.depth
  const H = k.height
  const fasciaH = 0.56
  const bodyH = H - fasciaH

  // Compact open-front 7-Eleven Kiosk core (Platform 1/2): smooth enameled white metal panels
  // (matching 2f_platform_1_2_kiosk_7eleven.jpg), tri-color 7-Eleven stripe fascia wrapped on all 4 sides,
  // chilled drinks + snacks + POS register counter, and east staff door + vertical backlit side sign.
  b.block(0, 0.04, 0, L - 0.04, 0.08, D - 0.04, 0xe4e6e3, steel)
  b.block(0, 0.08 + (bodyH - 0.12) / 2, 0, L - 0.22, bodyH - 0.12, D - 0.32, 0xf3f4f1, steel)
  b.block(0, H - fasciaH / 2, 0, L, fasciaH, D, 0xf5f6f3, steel)
  b.block(0, H + 0.022, 0, L + 0.08, 0.04, D + 0.08, frameAlum, steel)

  const fasciaMat = kioskFascia(k, L - 0.08, fasciaH - 0.04)
  const endFasciaMat = kioskEndFascia(D - 0.08, fasciaH - 0.04)
  const endSignMat = kioskEndSign(0.54, 1.38)
  const shelfMat = kioskShowcase(L - 1.1, 1.1)
  for (const s of [-1, 1]) {
    const faceZ = s * (D / 2)
    b.wall(0, H - fasciaH / 2, faceZ + s * 0.024, L - 0.08, fasciaH - 0.04, s > 0 ? 0 : Math.PI, fasciaMat)
    // Open-front lower charcoal/white enameled base counter & brushed stainless serving ledge
    b.block(0, 0.46, faceZ - s * 0.08, L - 0.28, 0.78, 0.14, 0x2a353e, steel)
    b.block(0, 0.89, faceZ - s * 0.04, L - 0.2, 0.065, 0.26, 0xdce0e2, steel)
    // Warm under-canopy downlight bar
    b.block(0, bodyH - 0.045, faceZ - s * 0.05, L - 0.36, 0.04, 0.08, warm, glow)
    // Chilled drink & snack showcase wall offset cleanly from core
    b.wall(-0.28 * s, 1.54, faceZ - s * 0.13, L - 1.1, 1.1, s > 0 ? 0 : Math.PI, shelfMat)
    // Compact POS cash register + ICOCA card terminal on serving counter end
    const regX = s * (L * 0.5 - 0.56)
    b.block(regX, 1.07, faceZ - s * 0.07, 0.38, 0.26, 0.24, 0x22282f, steel)
    b.block(regX, 1.15, faceZ - s * 0.01, 0.26, 0.14, 0.04, 0x52c4ff, glow)
    b.block(regX - s * 0.26, 0.99, faceZ - s * 0.02, 0.12, 0.08, 0.12, 0x008651, steel)
  }
  // Smooth white enameled ±X end walls, wrapped tri-color end fascia, east staff door & illuminated side sign
  for (const sx of [-1, 1]) {
    const endX = sx * (L / 2)
    b.block(endX - sx * 0.05, 0.08 + (bodyH - 0.1) / 2, 0, 0.08, bodyH - 0.1, D - 0.14, 0xf4f5f2, steel)
    b.wall(endX + sx * 0.024, H - fasciaH / 2, 0, D - 0.08, fasciaH - 0.04, (sx * Math.PI) / 2, endFasciaMat)
    for (const sz of [-1, 1]) {
      b.block(sx * (L / 2 - 0.055), bodyH / 2, sz * (D / 2 - 0.055), 0.095, bodyH, 0.095, 0xd8dddf, steel)
    }
  }
  // East (+X) staff access door trim + handle and vertical illuminated 7-Eleven Kiosk side sign
  const eastX = L / 2
  b.block(eastX + 0.008, 1.06, -0.38, 0.022, 1.94, 0.72, 0x9aa4a9, steel)
  b.block(eastX + 0.016, 1.06, -0.38, 0.018, 1.86, 0.64, 0xf6f7f4, steel)
  b.block(eastX + 0.036, 1.02, -0.14, 0.028, 0.04, 0.11, 0x626b72, steel)
  b.block(eastX + 0.012, 1.46, 0.44, 0.032, 1.44, 0.6, 0xe8ecea, steel)
  b.wall(eastX + 0.048, 1.46, 0.44, 0.54, 1.38, Math.PI / 2, endSignMat)
}

function drawStaffBooth(b: Bay, s: StaffBoothSpec) {
  b.origin = { x: s.x, z: s.z, yaw: s.yaw }
  const L = s.length
  const D = s.depth
  const H = s.height
  const halfL = L / 2
  const halfD = D / 2
  const fasciaH = 0.36
  const glassTop = H - fasciaH

  // Base floor curb & ceiling soffit + warm duty lighting
  b.block(0, 0.03, 0, L, 0.06, D, 0x5c6368)
  b.block(0, H - fasciaH / 2, 0, L, fasciaH, D, charcoal, steel)
  b.block(0, H + 0.022, 0, L + 0.08, 0.04, D + 0.08, frameAlum, steel)
  b.block(0, glassTop - 0.03, 0, L - 0.2, 0.04, D - 0.2, ceilingOff)
  b.block(0, glassTop - 0.065, 0, L - 1.1, 0.024, 0.18, 0xf2f8ff, glow)

  // Illuminated JR West 駅員詰所 fascia on both track-facing sides
  const fasciaMat = staffBoothFascia(s, L - 0.12, fasciaH - 0.04)
  for (const side of [-1, 1]) {
    b.wall(0, H - fasciaH / 2, side * (halfD + 0.024), L - 0.12, fasciaH - 0.04, side > 0 ? 0 : Math.PI, fasciaMat)
    const wz = side * (halfD - 0.045)
    // Lower brushed-steel waist wall (y=0.08..0.96) + panoramic tempered observation glass (y=0.98..2.46)
    b.block(0, 0.52, wz, L - 0.2, 0.88, 0.072, 0x869096, steel)
    b.block(0, 0.98, wz, L - 0.18, 0.055, 0.095, charcoal, steel)
    b.block(0, 1.72, wz, L - 0.24, 1.42, 0.024, 0xa8c8d8, glass)
    // Corner & central vertical steel mullions
    for (const mx of [-halfL + 0.05, 0, halfL - 0.05]) {
      b.block(mx, glassTop / 2, wz, 0.09, glassTop - 0.06, 0.095, charcoal, steel)
    }
  }
  // End walls: -X solid service panel wall (hosts emergency button/intercom), +X glazed staff door
  b.block(-halfL + 0.05, glassTop / 2, 0, 0.085, glassTop - 0.06, D - 0.22, 0x768086, steel)
  b.block(halfL - 0.05, 0.52, 0, 0.07, 0.88, D - 0.24, 0x869096, steel)
  b.block(halfL - 0.05, 1.68, 0, 0.024, 1.38, D - 0.34, 0xa8c8d8, glass)
  b.block(halfL - 0.05, 2.18, 0, 0.08, 0.06, D - 0.24, frameAlum, steel)

  // Detailed duty interior visible through panoramic glass:
  // Operations desk, twin CCTV/CTC monitors, PA microphone, desk intercom, chair & signal flag rack
  b.block(-0.55, 0.74, 0, 2.2, 0.065, D - 0.62, 0xc7c2b6, solid)
  for (const dx of [-1.45, 0.35]) {
    b.block(dx, 0.39, 0, 0.08, 0.64, D - 0.7, charcoal, steel)
  }
  for (const mx of [-1.05, -0.42]) {
    b.block(mx, 0.96, -0.14, 0.44, 0.3, 0.04, 0x1d2228, steel)
    b.block(mx, 0.96, -0.11, 0.38, 0.24, 0.012, 0x62d4ff, glow)
    b.block(mx, 0.79, -0.14, 0.07, 0.08, 0.07, charcoal, steel)
  }
  // PA console & grounded desk holder containing rolled red & green JR hand signal flags
  b.block(0.18, 0.82, 0.08, 0.32, 0.1, 0.22, 0x353d44, steel)
  b.block(-1.46, 0.86, 0.32, 0.14, 0.17, 0.2, 0x2e363d, steel)
  b.block(-1.46, 1.12, 0.36, 0.024, 0.46, 0.024, 0xd93829, steel)
  b.block(-1.46, 1.12, 0.28, 0.024, 0.46, 0.024, 0x008c47, steel)
  // Duty swivel chair
  b.block(0.95, 0.46, 0.06, 0.46, 0.08, 0.46, 0x263848, solid)
  b.block(1.16, 0.72, 0.06, 0.07, 0.44, 0.42, 0x263848, solid)
  b.block(0.95, 0.25, 0.06, 0.09, 0.36, 0.09, charcoal, steel)
}

function drawSmokeControlCore(b: Bay, c: SmokeControlCoreSpec) {
  b.origin = { x: c.x, z: c.z, yaw: c.yaw }
  const L = c.length
  const D = c.depth
  const H = c.height

  // Brushed stainless/light-gray FR smoke-extraction cabinet core & dark structural base
  b.block(0, 0.07, 0, L, 0.14, D, charcoal, steel)
  b.block(0, 0.14 + (H - 0.3) / 2, 0, L - 0.06, H - 0.3, D - 0.06, 0xb8c0c4, steel)
  b.block(0, H - 0.08, 0, L + 0.04, 0.16, D + 0.04, 0x454e55, steel)
  // Corner framing posts & top exhaust collector manifold
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.block(sx * (L / 2 - 0.04), H / 2, sz * (D / 2 - 0.04), 0.085, H - 0.14, 0.085, charcoal, steel)
    }
  }
  b.block(0, H + 0.16, 0, L - 0.56, 0.28, D - 0.46, 0x7c868b, steel)

  // Illuminated control cabinet mimic panels on both track-facing sides
  const panelMat = smokeControlFace(1.26, 1.56)
  for (const s of [-1, 1]) {
    const faceZ = s * (D / 2 - 0.01)
    b.wall(0, 1.48, faceZ + s * 0.025, 1.26, 1.56, s > 0 ? 0 : Math.PI, panelMat)
  }
}

function drawVendingBank(b: Bay, v: VendingBankSpec) {
  b.origin = { x: v.x, z: v.z, yaw: v.yaw }
  const faceMat = curicoFace(0.82, 1.72)
  for (const ux of [-0.72, 0.18]) {
    b.block(ux, 0.94, 0, 0.84, 1.88, 0.78, 0xeaecee, steel)
    b.block(ux, 1.9, 0, 0.86, 0.05, 0.8, 0x0072bc, steel)
    b.block(ux, 0.05, 0, 0.82, 0.1, 0.76, charcoal, steel)
    for (const s of [-1, 1]) {
      b.wall(ux, 0.96, s * 0.415, 0.82, 1.72, s > 0 ? 0 : Math.PI, faceMat)
    }
  }
  const rx = 0.95
  b.block(rx, 0.47, 0, 0.56, 0.94, 0.72, 0x5c666d, steel)
  b.block(rx, 0.96, 0, 0.58, 0.08, 0.74, 0x2f373d, steel)
  const binColors = [0x1c7ed6, 0xe03131, 0xf08c00]
  for (const [i, col] of binColors.entries()) {
    const bz = (i - 1) * 0.21
    b.block(rx, 1.01, bz, 0.44, 0.04, 0.15, col)
  }
  b.block(-0.27, 1.94, 0, 1.74, 0.04, 0.12, JR.frame, steel)
}

function drawBenchCluster(b: Bay, bench: PlatformBenchSpec) {
  b.origin = { x: bench.x, z: bench.z, yaw: bench.yaw }
  const seatColor = bench.underground ? 0x677f8b : 0x4d777c
  // Authentic JR West back-to-back longitudinal platform bench (2x2 seats facing along platform axis,
  // matching transport.ts's anti-drunk-walk orientation with stainless armrests & dark pedestal frame).
  b.block(0, 0.035, 0, 2.74, 0.07, 0.72, 0x464d52, steel)
  b.block(0, 0.34, 0, 2.66, 0.075, 0.78, 0xa8b2b5, steel)
  for (const px of [-0.95, 0, 0.95]) {
    b.block(px, 0.19, 0, 0.12, 0.26, 0.56, 0x6f7a7e, steel)
  }
  for (const side of [-1, 1]) {
    for (const u of [0.36, 1.04]) {
      const cx = side * u
      for (const z of [-0.21, 0.21]) {
        b.block(cx, 0.43, z, 0.45, 0.095, 0.39, seatColor, solid, 0, 0, side * 0.06)
        b.block(cx - side * 0.22, 0.67, z, 0.075, 0.45, 0.38, seatColor, solid, 0, 0, side * 0.13)
      }
      for (const z of [-0.41, 0, 0.41]) {
        b.pipe(cx + side * 0.12, 0.39, z, cx + side * 0.12, 0.57, z, 0.026, 0x768086, steel)
        b.pipe(cx + side * 0.12, 0.57, z, cx - side * 0.19, 0.59, z, 0.036, brightAlum, steel)
      }
    }
  }
}

function drawAedCabinet(b: Bay, aed: PlatformAedSpec) {
  b.origin = { x: aed.x, z: aed.z, yaw: aed.yaw }
  const dir = aed.mount === 'post-west' ? -1 : 1
  const cabDepth = dir === -1 ? 0.11 : 0.18
  const cx = dir === -1 ? -0.233 : 0.355
  const cabW = 0.36
  const cabH = 0.48
  const cy = 1.48

  // Compact standoff brackets mounting cabinet cleanly clear of column face (zero coplanar overlap;
  // post-west max protrusion <= 0.300 m so post raycast clearance >= 0.51 m).
  for (const dy of [-0.15, 0.15]) {
    b.block(cx - dir * (cabDepth * 0.5 + 0.015), cy + dy, 0, 0.026, 0.04, 0.22, charcoal, steel)
  }
  // Red/white AED steel wall cabinet + clear door border + green status LED
  b.block(cx, cy, 0, cabDepth, cabH, cabW, 0xf6f6f2, steel)
  b.block(cx, cy + cabH * 0.5 + 0.022, 0, cabDepth + 0.014, 0.04, cabW + 0.02, 0xd32620, steel)
  b.block(cx, cy - cabH * 0.5 - 0.018, 0, cabDepth + 0.014, 0.03, cabW + 0.02, 0xd32620, steel)
  b.block(cx + dir * (cabDepth * 0.5 + 0.008), cy + cabH * 0.38, cabW * 0.34, 0.014, 0.035, 0.035, 0x2df084, glow)
  const faceMat = aedCabinetFace()
  b.wall(cx + dir * (cabDepth * 0.5 + 0.012), cy, 0, 0.34, 0.44, (dir * Math.PI) / 2, faceMat)

  // High-visibility perpendicular '+ AED' double-sided blade sign projecting sideways (+Z)
  // into the platform aisle with faces aimed ±X down the platform (visible from both ends!).
  const bladeMat = aedBladeFace()
  const bladeY = dir === -1 ? 2.62 : 2.12
  const bladeX = dir === -1 ? 0 : cx
  const bladeZ = dir === -1 ? 0.38 : 0.36
  b.block(bladeX, bladeY, bladeZ, 0.036, 0.24, 0.36, 0x1e252b, steel)
  b.block(bladeX, bladeY, bladeZ - 0.17, 0.07, 0.26, 0.06, charcoal, steel)
  for (const s of [-1, 1]) {
    b.wall(bladeX + s * 0.04, bladeY, bladeZ, 0.34, 0.22, (s * Math.PI) / 2, bladeMat)
  }
}

function drawEmergencyUnit(b: Bay, unit: EmergencyUnitSpec) {
  b.origin = { x: unit.x, z: unit.z, yaw: unit.yaw }
  const mx = unit.mountOffsetX

  if (unit.hasButton) {
    // Full yellow/black hazard frame + red emergency stop box + physical push button + intercom on -X face
    // (flush-mounted on post web: max -X tip at -0.304 m -> post raycast clearance >= 0.506 m).
    const cy = 1.48
    const boxD = unit.host === 'post' ? 0.068 : 0.08
    b.block(mx + boxD * 0.5 + 0.014, cy, 0, 0.024, 0.44, 0.24, charcoal, steel)
    b.block(mx, cy, 0, boxD, 0.54, 0.34, 0xc8241d, steel)
    b.wall(mx - boxD * 0.5 - 0.022, cy, 0, 0.32, 0.52, -Math.PI / 2, emergencyStopPlate())
    // Tactile proud red mushroom push-button & protective bezel
    b.block(mx - boxD * 0.5 - 0.038, cy + 0.042, 0, 0.028, 0.092, 0.092, 0xe82a20, glow)
    if (unit.host === 'post') {
      // Authentic JR West two-tone '非常ボタン / SOS' perpendicular blade sign projecting sideways (+Z)
      // at y = 2.62 m (bottom 2.50 m > headroom & pillar strips, < red/white stripe), facing ±X down the platform!
      const sosY = 2.62
      const sosZ = 0.38
      const sosMat = emergencySosBlade()
      b.block(0, sosY, sosZ, 0.036, 0.24, 0.36, 0x20262c, steel)
      b.block(0, sosY, sosZ - 0.17, 0.068, 0.26, 0.06, charcoal, steel)
      for (const s of [-1, 1]) {
        b.wall(s * 0.04, sosY, sosZ, 0.34, 0.22, (s * Math.PI) / 2, sosMat)
      }
    }
  } else if (unit.hasIntercom) {
    // Compact emergency intercom panel mounted cleanly below transport.ts's existing fixture stop box
    const iy = 1.18
    b.block(mx + 0.05, iy, 0, 0.06, 0.18, 0.22, charcoal, steel)
    b.block(mx, iy, 0, 0.09, 0.24, 0.28, 0x262d35, steel)
    b.wall(mx - 0.068, iy, 0, 0.26, 0.22, -Math.PI / 2, intercomCompactPlate())
  }

  if (unit.hasBeacon) {
    // Column-top / booth-top red flashing emergency alarm lamp (非常報知灯)
    const by = unit.beaconY
    const bx = unit.host === 'post' ? -0.28 : unit.host === 'fixture' ? -0.34 : mx + 0.24
    if (unit.host === 'post' || unit.host === 'fixture') {
      b.block(bx * 0.65, by - 0.09, 0, Math.abs(bx) * 0.9, 0.042, 0.065, charcoal, steel)
    }
    b.block(bx, by - 0.065, 0, 0.14, 0.05, 0.14, 0x20262c, steel)
    b.block(bx, by + 0.03, 0, 1, 1, 1, 0xff2820, glow, 0, 0, 0, beaconDomeGeo)
    b.block(bx, by + 0.112, 0, 0.12, 0.022, 0.12, 0x252b31, steel)
  }
}

function drawOverheadSafety(b: Bay, item: OverheadSafetySpec) {
  b.origin = { x: item.x, z: item.z, yaw: item.yaw }
  const y = item.mountY
  const ceilY = item.ceilingY

  if (item.kind === 'itv') {
    // Overhead suspended 4-screen portrait ITV conductor monitor (ITVモニター), bottom >= 2.84 m
    const boxW = 1.24
    const boxH = 0.56
    const boxD = 0.22
    const rodH = Math.max(0.36, ceilY - (y + boxH * 0.5))
    for (const dz of [-0.38, 0.38]) {
      b.block(0, y + boxH * 0.5 + rodH * 0.5, dz, 0.044, rodH, 0.044, frameAlum, steel)
    }
    b.block(0, ceilY - 0.02, 0, 0.16, 0.04, 0.96, charcoal, steel)
    // Weatherproof matte-charcoal monitor enclosure + deep angled sun-hood
    b.block(0, y, 0, boxD, boxH, boxW, 0x1a2026, steel)
    b.block(0, y + boxH * 0.5 + 0.026, 0, boxD + 0.22, 0.036, boxW + 0.04, 0x2d353c, steel)
    const mat = itvMonitorFace(item.trackNumber)
    // Twin back-to-back FrontSide 4-screen portrait displays facing both platform ends
    for (const d of [-1, 1]) {
      b.wall(d * (boxD * 0.5 + 0.022), y, 0, 1.18, 0.52, (d * Math.PI) / 2, mat)
    }
  } else if (item.kind === 'repeater') {
    // Suspended JR West departure repeater (出発反応標識), bottom >= 3.04 m
    const sz = 0.38
    const depth = 0.14
    const rodH = Math.max(0.35, ceilY - (y + sz * 0.5))
    b.block(0, y + sz * 0.5 + rodH * 0.5, 0, 0.048, rodH, 0.048, frameAlum, steel)
    b.block(0, ceilY - 0.02, 0, 0.14, 0.04, 0.18, charcoal, steel)
    b.block(0, y, 0, depth, sz, sz, 0x1b2026, steel)
    b.block(0, y + sz * 0.5 + 0.02, 0, depth + 0.1, 0.028, sz + 0.04, 0x353e46, steel)
    const mat = repeaterFace(item.trackNumber)
    for (const d of [-1, 1]) {
      b.wall(d * (depth * 0.5 + 0.022), y, 0, 0.34, 0.34, (d * Math.PI) / 2, mat)
    }
  } else {
    // Curved safety convex mirror (安全確認用カーブミラー), bottom >= 2.82 m:
    // slim matte dark-gray metal back shell, orange front bezel + top visor hood, full-frame convex mirror face
    const faceDir = -item.direction
    const rodH = Math.max(0.4, ceilY - (y + 0.24))
    b.block(0, y + 0.24 + rodH * 0.5, 0, 0.046, rodH, 0.046, frameAlum, steel)
    b.block(0, ceilY - 0.02, 0, 0.14, 0.04, 0.18, charcoal, steel)
    // Slim dark-gray weatherproof back housing + front safety-orange perimeter bezel
    b.block(0, y, 0, 0.06, 0.46, 0.66, 0x343b42, steel)
    b.block(faceDir * 0.034, y, 0, 0.016, 0.48, 0.68, 0xe86b1a, steel)
    // Full-frame rounded-square convex mirror face (FrontSide, zero bare white corners)
    b.wall(faceDir * 0.056, y, 0, 0.64, 0.44, (faceDir * Math.PI) / 2, safetyMirrorFace())
    // Front-only orange anti-glare top visor hood
    b.block(faceDir * 0.095, y + 0.252, 0, 0.14, 0.028, 0.7, 0xe86b1a, steel)
  }
}

export function platformAmenities(b: Bay, p: Platform) {
  for (const w of platformWaitingRooms) {
    if (w.platform === p.number) drawWaitingRoom(b, w)
  }
  for (const k of platformKiosks) {
    if (k.platform === p.number) drawPlatformKiosk(b, k)
  }
  for (const s of platformStaffBooths) {
    if (s.platform === p.number) drawStaffBooth(b, s)
  }
  for (const c of platformControlCores) {
    if (c.platform === p.number) drawSmokeControlCore(b, c)
  }
  for (const v of platformVendingBanks) {
    if (v.platform === p.number) drawVendingBank(b, v)
  }
  for (const bench of platformBenches) {
    if (bench.platform === p.number) drawBenchCluster(b, bench)
  }
  for (const aed of platformAeds) {
    if (aed.platform === p.number) drawAedCabinet(b, aed)
  }
  for (const unit of platformEmergencyUnits) {
    if (unit.platform === p.number) drawEmergencyUnit(b, unit)
  }
  for (const item of platformOverheadSafety) {
    if (item.platform === p.number) drawOverheadSafety(b, item)
  }
  platformTactileLinks(b.parent, p)
}
