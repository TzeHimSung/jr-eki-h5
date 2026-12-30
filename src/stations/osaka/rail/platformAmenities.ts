import { benchRows, benchHalf, benchHeight } from './platformSeating.ts'
import * as T from 'three'
import { canvas, glass, glow, label, solid, steel, warm } from '../../../core/art.ts'
import { context2D } from '../../../core/canvas.ts'
import type { Pos } from '../../../core/world.ts'
import { JR, JR_LINES, signMaterial } from '../signage/index.ts'
import { platformTactileLinks } from './boardingArt.ts'
import type { Bay } from './platformRoof.ts'
import { clockText, nextDepartures, surroundingDepartures, tracks, trainState, type Platform } from './rail.ts'
import { drinkDisplay } from '../station/drinkDisplay.ts'
import {
  platformAeds,
  platformBenches,
  platformControlCores,
  platformEmergencyUnits,
  platformOverheadSafety,
  platformStaffBooths,
  platformVendingBanks,
  type EmergencyUnitSpec,
  type OverheadSafetySpec,
  type PlatformAedSpec,
  type PlatformBenchSpec,
  type SmokeControlCoreSpec,
  type StaffBoothSpec,
  type VendingBankSpec,
} from './platformAmenitiesLayout.ts'

const charcoal = 0x2a3137
const frameAlum = 0x9aa4a9
const brightAlum = 0xcfd6d8
const ceilingOff = 0xe9ece8

const beaconDomeGeo = new T.CylinderGeometry(0.055, 0.064, 0.135, 14)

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
      drinkDisplay(c, pad, winY, cw - pad * 2, winH)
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

// Both monitor faces share a small per-visit canvas. These are authored
// timetable summaries; no camera feed or live operational data is used.
const monitorFaces = new T.BufferGeometry()
monitorFaces.setAttribute('position',new T.Float32BufferAttribute([-1,1].flatMap(side=>{
  const u=side*.315
  return [u-.19,-.12,0, u+.19,-.12,0, u+.19,.12,0, u-.19,.12,0]
}),3))
monitorFaces.setAttribute('uv',new T.Float32BufferAttribute([
  0,0,.499,0,.499,1,0,1, .501,0,1,0,1,1,.501,1,
],2))
monitorFaces.setIndex([0,1,2,0,2,3,4,5,6,4,6,7])

function dutyDisplay(b:Bay,s:StaffBoothSpec) {
  const map=canvas(384,120,()=>{})
  const c=context2D(map.image)
  const material=new T.MeshBasicMaterial({map,toneMapped:false})
  material.name='Platform duty '+s.platform
  material.userData.reactive=0.8
  b.block(-.735,.96,-.106,1,1,1,0xffffff,material,0,0,0,monitorFaces)
  const lines=tracks.filter(t=>t.number===s.platform||t.number===s.platform+1)
  const title={approach:'接近',stopped:'停車中',depart:'発車',away:'次発'}
  let sampled=-1, previous=''
  const update=(time:number,p:Pos)=>{
    const second=Math.floor(time)
    if(second===sampled || Math.abs(s.y-p.y)>2.2 || (p.x-s.x)**2+(p.z-s.z)**2>18**2) return
    sampled=second
    const now=clockText(time)
    const status=lines.map(t=>{
      const {phase}=trainState(t,time)
      const pair=surroundingDepartures(t.number,time)
      const run=phase==='depart'?pair.prev:pair.next
      return {n:t.number,phase,dest:run.trip.destination,when:clockText(run.departure)}
    })
    // Track 11 has no opposite face. Its second screen carries the
    // following departure, not a duplicate of the departing train.
    if (status.length===1) {
      const run=nextDepartures(s.platform,time,2)[status[0].phase==='depart'?0:1]
      status.push({n:s.platform,phase:'away',dest:run.trip.destination,when:clockText(run.departure)})
    }
    const key=now+' '+status.map(row=>row.phase+row.dest+row.when).join('/')
    if(key===previous) return
    previous=key
    c.fillStyle='#102231'
    c.fillRect(0,0,384,120)
    for(let i=0;i<2;i++){
      const row=status[i], x=i*192
      const next=i>=lines.length
      const color=next?'#91bdca':row.phase==='stopped'?'#5dedb0':'#ffd986'
      c.fillStyle='#224061'
      c.fillRect(x+2,2,188,34)
      label(c,row.n+' 番',x+12,19,21,'#f8fcfe',680,'left',75)
      label(c,now,x+181,19,23,'#aff1ff',720,'right',82)
      label(c,next?'次発':title[row.phase],x+12,59,25,color,740,'left',83)
      label(c,row.when,x+181,59,24,'#f7f7f7',710,'right',82)
      label(c,row.dest,x+96,94,22,'#fff8d4',690,'center',169)
    }
    map.needsUpdate=true
  }
  update(0,s)
  return update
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
    b.block(0, 0.515, wz, L - 0.17, 0.896, 0.072, 0x869096, steel)
    b.block(0, 0.98, wz, L - 0.18, 0.055, 0.095, charcoal, steel)
    b.block(0, 1.727, wz, L - 0.173, 1.454, 0.024, 0xa8c8d8, glass)
    b.block(0, glassTop - 0.031, wz, L - 0.153, 0.071, 0.096, frameAlum, steel)
    // Corner & central vertical steel mullions
    for (const mx of [-halfL + 0.05, 0, halfL - 0.05]) {
      b.block(mx, glassTop / 2, wz, 0.09, glassTop - 0.06, 0.095, charcoal, steel)
    }
  }
  // End walls: -X solid service panel wall (hosts emergency button/intercom), +X glazed staff door
  b.block(-halfL + 0.05, glassTop / 2, 0, 0.085, glassTop, D - 0.169, 0x768086, steel)
  const doorX = halfL - 0.05
  b.block(doorX, 0.515, 0, 0.07, 0.896, D - 0.239, 0x869096, steel)
  b.block(doorX, 1.727, 0, 0.024, 1.454, D - 0.247, 0xa8c8d8, glass)
  for (const h of [0.978, 2.18, glassTop - 0.03]) b.block(doorX, h, 0, 0.081, 0.067, D - 0.219, frameAlum, steel)
  for (const s of [-1, 1])
    b.block(doorX, glassTop / 2, s * (halfD - 0.121), 0.087, glassTop - 0.008, 0.079, charcoal, steel)
  b.block(doorX + 0.031, 1.152, halfD - 0.209, 0.034, 0.427, 0.028, frameAlum, steel)
  b.block(doorX + 0.046, 1.157, halfD - 0.236, 0.021, 0.249, 0.033, charcoal, steel)

  // Detailed duty interior visible through panoramic glass:
  // Operations desk, twin CCTV/CTC monitors, PA microphone, desk intercom, chair & signal flag rack
  b.block(-0.55, 0.74, 0, 2.2, 0.065, D - 0.62, 0xc7c2b6, solid)
  for (const dx of [-1.45, 0.35]) {
    b.block(dx, 0.39, 0, 0.08, 0.64, D - 0.7, charcoal, steel)
  }
  for (const mx of [-1.05, -0.42]) {
    b.block(mx, 0.96, -0.14, 0.44, 0.3, 0.04, 0x1d2228, steel)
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
  return dutyDisplay(b,s)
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

// The wooden recess on 11 contains a pink frozen-dessert machine
// beside the light curico cabinet. The print and product art are local.
function iceFace() {
  return signMaterial('platform-ice-display', 0.82, 1.72, (c, w, h) => {
    c.fillStyle = '#b91b61'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#241633'
    c.fillRect(w*0.054, h*0.049, w*0.894, h*0.61)
    const flavours = ['#ed82a4', '#a4e7ea', '#dcc595', '#c6d079', '#edb568', '#83644f']
    for (let j = 0; j < 4; ++j) for (let i = 0; i < 3; ++i) {
      const x = w * (0.19 + i * 0.241), y = h * (0.13 + j * 0.146)
      c.fillStyle = '#fff6e3'
      c.fillRect(x - 0.107*w, y - h*0.061, 0.215*w, 0.126*h)
      c.fillStyle = flavours[(i + j * 2) % flavours.length]
      c.beginPath()
      c.arc(x, y - h*0.016, w*0.057, 0, 2*Math.PI)
      c.fill()
      c.fillStyle = i % 2 ? '#362458' : '#ed7fa5'
      c.fillRect(x-w*0.054, y, w*0.108, h*0.025)
      c.fillStyle = '#644443'
      c.fillRect(x-w*0.078, y + h*0.045, w*0.156, h*0.006)
    }
    c.fillStyle = '#7ce6e8'
    c.fillRect(w*0.816, h*0.258, w*0.108, h*0.072)
    label(c, 'ICE CREAM', w*0.5, h*0.727, w*0.143, '#fff6ef', 840, 'center', w*0.86)
    c.fillStyle = '#291833'
    c.fillRect(w*0.126, h*0.814, w*0.748, h*0.109)
    c.fillStyle = '#ffeefd'
    c.fillRect(w*0.18, h*0.82, w*0.64, 3)
  }, { pxPerMeter: 350, name: 'Ice cream · Platform 11', theme: 'oscLight', role: 'platform-ice', texts: ['ICE CREAM'] })
}

function drawVendingBank(b: Bay, v: VendingBankSpec) {
  b.origin = v
  const ice = v.devices.some((a) => a.kind === 'ice')
  if (ice) {
    const walnut = 0x553b31
    b.block(0, 1.23, -0.411, v.length, 2.46, 0.07, walnut)
    b.block(-1.205, 1.1, 0, 0.093, 2.2, 0.86, walnut)
    b.block(0.658, 1.1, 0, 0.052, 2.2, 0.86, walnut)
    b.block(0.982, 1.55, -0.18, 0.558, 1.05, 0.42, walnut)
    for (let j = 0; j < 6; j++)
      b.block(-0.27, 1.969 + j * 0.036, 0.344, 1.786, 0.033, 0.052, 0xb1a89c, steel)
    b.block(0, 2.359, 0, 2.52, 0.38, 0.866, walnut)
    b.wall(0, 2.36, 0.444, 2.41, 0.337, 0,
      signMaterial('platform-11-ice-header', 2.41, 0.337, (c, w, h) => {
        c.fillStyle = '#f0eacc'
        c.fillRect(0, 0, w, h)
        label(c, '自動販売機', w/2, h*0.318, h*0.546, '#192025', 840, 'center', w*0.84)
        c.fillStyle = '#4c8b46'
        c.fillRect(0, h*0.65, w, h*0.35)
        label(c, 'Vending machine    自动售货机    자동판매기', w/2, h*0.82, h*0.232, '#fff', 650, 'center', w*0.95)
      }, { lit: true, theme: 'oscLight', role: 'platform-vending', texts: ['自動販売機'] }))
    b.wall(-1.26, 1.37, 0, 0.64, 0.96, -Math.PI/2, iceFace())
  }
  for (const device of v.devices) {
    const ux = device.u
    if (device.kind === 'recycle') {
      b.block(ux, 0.47, 0, 0.56, 0.94, 0.72, 0x5c666d, steel)
      b.block(ux, 0.96, 0, 0.58, 0.08, 0.74, 0x2f373d, steel)
      for (const [i, color] of [0x1c7ed6, 0xe03131, 0xf08c00].entries())
        b.block(ux, 1.01, (i - 1) * 0.21, 0.44, 0.04, 0.15, color)
      continue
    }
    const pink = device.kind === 'ice'
    b.block(ux, 0.94, 0, 0.84, 1.88, 0.78, pink ? 0xb91b61 : 0xeaecee, steel)
    b.block(ux, 1.9, 0, 0.86, 0.05, 0.8, pink ? 0x402336 : 0x0072bc, steel)
    b.block(ux, 0.05, 0, 0.82, 0.1, 0.76, charcoal, steel)
    b.wall(ux, 0.96, 0.415, 0.82, 1.72, 0, pink ? iceFace() : curicoFace(0.82, 1.72))
    // Only the product window is behind a clear cover. The payment
    // reader and the collection flap stay on the outer metal cabinet.
    const paneTop = pink ? 1.742 : 1.548,
      paneBase = pink ? 0.727 : 0.784,
      paneW = pink ? 0.689 : 0.723
    const cx = ux - (pink ? 0.042 : 0)
    b.block(cx, (paneBase + paneTop) / 2, 0.433, paneW, paneTop - paneBase, 0.016, 0xc7e6ea, glass)
    for (const side of [-1, 1])
      b.block(
        cx + (side * paneW) / 2,
        (paneBase + paneTop) / 2,
        0.432,
        0.015,
        paneTop - paneBase,
        0.025,
        brightAlum,
        steel,
      )
    for (const y of [paneBase, paneTop]) b.block(cx, y, 0.433, paneW, 0.018, 0.024, frameAlum, steel)
    b.block(ux, 0.374, 0.431, 0.606, 0.026, 0.029, brightAlum, steel)
    b.block(ux, 0.194, 0.431, 0.604, 0.031, 0.026, frameAlum, steel)
    if (!pink) {
      b.block(ux + 0.19, 0.572, 0.428, 0.191, 0.142, 0.017, 0x82dbff, glow)
      b.block(ux - 0.119, 0.604, 0.425, 0.182, 0.023, 0.009, brightAlum, steel)
      b.block(ux - 0.119, 0.6, 0.433, 0.157, 0.009, 0.009, charcoal)
    }
    if (!ice) for (let i = 0; i < 6; ++i) b.block(ux, 0.26 + 0.04 * i, -0.394, 0.617, 0.016, 0.014, frameAlum, steel)
  }
  b.block(-0.27, 1.94, 0, 1.74, 0.04, 0.12, JR.frame, steel)
}

function drawBenchCluster(b: Bay, bench: PlatformBenchSpec) {
  b.origin = { x: bench.x, z: bench.z, yaw: bench.yaw }
  const seatColor = bench.underground ? 0x677f8b : 0x4d777c
  // Keep the frames under each row, leaving the footwells clear.
  for (const side of [-1, 1]) {
    for (const u of benchRows) {
      const cx = side * u
      b.block(cx, 0.035, 0, 0.398, 0.07, 0.72, 0x464d52, steel)
      b.block(cx, 0.19, 0, 0.12, 0.26, 0.56, 0x6f7a7e, steel)
      b.block(cx, 0.34, 0, 0.382, 0.077, 0.78, 0xa8b2b5, steel)
      for (const z of [-benchHalf, benchHalf]) {
        b.block(cx, benchHeight - 0.0475, z, 0.45, 0.095, 0.39, seatColor, solid, 0, 0, side * 0.06)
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
  const west = aed.mount === 'post-west'
  b.origin = { x: aed.x, z: aed.z, yaw: aed.yaw - (west ? 0 : Math.PI / 2) }
  const dir = aed.mount === 'fixture-south' ? 1 : -1
  const cabDepth = dir === -1 ? 0.11 : 0.18
  const cx = west ? -0.233 : dir === -1 ? -0.26 : 0.355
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

  // The blade still reads along the tracks, independent of cabinet orientation.
  b.origin = aed
  const bladeMat = aedBladeFace()
  const side = aed.mount === 'post-north' ? -1 : 1
  const bladeY = west ? 2.62 : 3.057
  const bladeX = 0
  const bladeZ = side * 0.405
  b.block(bladeX, bladeY, bladeZ, 0.036, 0.24, 0.36, 0x1e252b, steel)
  b.block(bladeX, bladeY, bladeZ - side * 0.17, 0.07, 0.26, 0.06, charcoal, steel)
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
    b.wall(mx, iy, -0.153, 0.26, 0.22, Math.PI, intercomCompactPlate())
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
  const staff = platformStaffBooths.find((s) => s.platform === p.number)
  const update = staff && drawStaffBooth(b, staff)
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
  return update
}
