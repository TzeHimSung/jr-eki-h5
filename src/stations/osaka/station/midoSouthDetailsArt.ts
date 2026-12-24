import * as T from 'three'
import { Batch, canvas, glass, glow, label, solid, steel, warm } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import {
  drawArrow,
  drawFloorCircle,
  drawOperatorBadge,
  drawPictogram,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../signage/index.ts'
import { northHallWestSigns } from '../signage/jrWaymarks.ts'
import {
  atriumSprinklerPiers,
  escalator62Spec,
  faceRecognitionGates,
  historyGalleryPanels,
  lucua1100West2fEntry,
  mannekenCounter,
  menyaOsakaCutSpec,
  midoPaidFacilities,
  oVisionRearTwinSheets,
  southGate2fDirectoryPiers,
  southGateBigSheet,
  southGatePublicFacilities,
  type HistoryGalleryPanel,
  type WallFacilitySpec,
} from './midoSouthDetailsLayout.ts'

const pi = Math.PI
const darkFrame = 0x262930
const brushed = 0xc5cacd
const silver = 0xb8bec2
const granite = 0x6b6762
const oak = 0xa78056
const bronze = 0x6e5945
const champagne = 0xb89f7d
const fareNavy = 0x223850
const fareYellow = 0xedc01c

const clearGlass = new T.MeshStandardMaterial({
  color: 0xa6c8d4,
  transparent: true,
  opacity: 0.28,
  depthWrite: false,
  metalness: 0.45,
  roughness: 0.14,
})

const plane = new T.PlaneGeometry()

function yawOf(face: WallFacilitySpec['face']) {
  return face === 'south' ? 0 : face === 'north' ? pi : face === 'east' ? pi / 2 : -pi / 2
}

// ── Shared Material Helpers (strictly FrontSide, aspect-matched) ──

function checkeredTileMaterial() {
  const map = canvas(512, 512, (c) => {
    const step = 64
    for (let y = 0; y < 512; y += step) {
      for (let x = 0; x < 512; x += step) {
        const darkCell = ((x + y) / step) % 2 === 0
        c.fillStyle = darkCell ? '#5d5b58' : '#e6e1d5'
        c.fillRect(x, y, step, step)
        c.strokeStyle = '#9a968c44'
        c.lineWidth = 2
        c.strokeRect(x + 1, y + 1, step - 2, step - 2)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(3, 5)
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.48,
    metalness: 0.08,
  })
}

function stripedTerrazzoMaterial() {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#e8e2d6'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 64) {
      c.fillStyle = y % 128 === 0 ? '#d8cfc0' : '#efeae0'
      c.fillRect(0, y, 512, 26)
      c.fillStyle = '#b9b0a1'
      c.fillRect(0, y + 26, 512, 3)
    }
    for (let x = 0; x < 512; x += 128) {
      c.fillStyle = '#aba39666'
      c.fillRect(x, 0, 2, 512)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(6, 2)
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.52,
    metalness: 0.06,
  })
}

function aedPlaqueMat(worldW: number, worldH: number) {
  return signMaterial(
    'jr-aed-cabinet-plaque',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#cc2229'
      c.fillRect(0, 0, w, h * 0.52)
      // White heart + green lightning AED mark
      const cx = w * 0.22
      const cy = h * 0.26
      const r = h * 0.14
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(cx - r * 0.55, cy - r * 0.2, r * 0.65, 0, pi * 2)
      c.arc(cx + r * 0.55, cy - r * 0.2, r * 0.65, 0, pi * 2)
      c.moveTo(cx - r * 1.15, cy + r * 0.05)
      c.lineTo(cx, cy + r * 1.25)
      c.lineTo(cx + r * 1.15, cy + r * 0.05)
      c.fill()
      label(c, 'AED', w * 0.64, h * 0.28, h * 0.34, '#ffffff', 860, 'center', w * 0.58)
      label(c, '自動体外式除細動器', w * 0.5, h * 0.72, h * 0.16, '#23272d', 740, 'center', w * 0.9)
      label(c, 'DEFIBRILLATOR', w * 0.5, h * 0.9, h * 0.11, '#cc2229', 680, 'center', w * 0.9)
    },
    {
      pxPerMeter: 512,
      maxW: 384,
      maxH: 256,
      lit: true,
      name: 'AED cabinet sign',
      theme: 'jrWhite',
      texts: ['AED', 'DEFIBRILLATOR'],
      role: 'safety-aed',
    },
  )
}

function curicoDisplayMat(variant: number, worldW: number, worldH: number) {
  const accent = ['#0088cc', '#29a356', '#e6781e'][variant % 3]
  const title = ['curico', 'ICOCA', 'DRINKS'][variant % 3]
  return signMaterial(
    `jr-curico-window-${variant}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f3f7fa'
      c.fillRect(0, 0, w, h)
      c.fillStyle = accent
      c.fillRect(0, 0, w, h * 0.16)
      label(c, title, w * 0.5, h * 0.085, h * 0.095, '#ffffff', 820, 'center', w * 0.86)
      const palette = ['#2d7c46', '#2196d4', '#6b4228', '#e88b1e', '#d12c38', '#44a852']
      for (let row = 0; row < 3; row++) {
        const ry = h * (0.22 + row * 0.25)
        c.fillStyle = '#cad2da'
        c.fillRect(w * 0.05, ry + h * 0.17, w * 0.9, h * 0.04)
        for (let col = 0; col < 5; col++) {
          const bx = w * (0.1 + col * 0.17)
          const colTone = palette[(row * 5 + col + variant * 2) % palette.length]
          c.fillStyle = colTone
          c.beginPath()
          c.roundRect(bx, ry + h * 0.03, w * 0.12, h * 0.135, 6)
          c.fill()
          c.fillStyle = '#ffffff'
          c.fillRect(bx + w * 0.03, ry + h * 0.006, w * 0.06, h * 0.025)
          c.fillStyle = '#1b5f96'
          c.fillRect(bx + w * 0.01, ry + h * 0.18, w * 0.1, h * 0.022)
        }
      }
    },
    {
      pxPerMeter: 320,
      maxW: 320,
      maxH: 384,
      lit: true,
      name: `CURICO display ${variant}`,
      theme: 'jrWhite',
      texts: [title],
      role: 'vending-display',
    },
  )
}

function policeHeaderMat(worldW: number, worldH: number) {
  return signMaterial(
    'mido-railway-police-header',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#1d2430'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d4af37'
      c.fillRect(0, 0, w, 6)
      c.fillRect(0, h - 6, w, 6)
      // Golden police sunburst crest on left
      const cx = w * 0.09
      const cy = h * 0.5
      const r = h * 0.3
      c.fillStyle = '#e0bc48'
      c.beginPath()
      for (let i = 0; i < 10; i++) {
        const a = (i * pi) / 5 - pi / 2
        const rad = i % 2 === 0 ? r : r * 0.48
        const px = cx + Math.cos(a) * rad
        const py = cy + Math.sin(a) * rad
        if (i === 0) c.moveTo(px, py)
        else c.lineTo(px, py)
      }
      c.closePath()
      c.fill()
      label(c, '大阪府警察  鉄道警察隊', w * 0.54, h * 0.39, h * 0.4, '#ffffff', 780, 'center', w * 0.78)
      label(c, 'OSAKA PREFECTURAL RAILWAY POLICE', w * 0.54, h * 0.79, h * 0.21, '#e6d39c', 600, 'center', w * 0.78)
    },
    {
      pxPerMeter: 260,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: 'Midosuji Railway Police header',
      theme: 'jrDark',
      texts: ['大阪府警察 鉄道警察隊', 'OSAKA PREFECTURAL RAILWAY POLICE'],
      role: 'station-facility',
    },
  )
}

function drawWallFacility(parent: T.Group, f: WallFacilitySpec) {
  const g = new T.Group()
  g.name = 'MidoSouth facility ' + f.id
  g.position.set(f.x, f.y, f.z)
  g.rotation.y = yawOf(f.face)
  parent.add(g)

  const b = new Batch(g)
  const isEW = f.face === 'east' || f.face === 'west'
  const w = isEW ? f.d : f.w
  const d = isEW ? f.w : f.d
  const h = f.h
  const front = d / 2

  if (f.kind === 'bench') {
    b.block(0, 0.44, 0.04, w - 0.14, 0.075, d - 0.18, oak)
    b.block(0, 0.72, -front + 0.14, w - 0.14, 0.4, 0.075, oak)
    for (let x = -w / 2 + 0.42; x <= w / 2 - 0.4; x += 1.2) {
      b.block(x, 0.22, 0.04, 0.075, 0.44, d - 0.24, darkFrame, steel)
      b.block(x, 0.56, 0.04, 0.04, 0.22, d - 0.26, brushed, steel)
    }
    b.finish(72)
    return
  }

  if (f.kind === 'aed') {
    b.block(0, 1.24, 0, w - 0.04, 0.98, d - 0.04, 0xf2f4f5, steel)
    b.block(0, 1.54, front - 0.01, w - 0.08, 0.28, 0.04, 0xcc2229)
    b.block(0, 1.12, front - 0.008, w - 0.12, 0.42, 0.025, 0x9fc2cf, clearGlass)
    // Red defibrillator carrying case visible inside the glazed door
    b.block(0, 1.12, front - 0.08, w * 0.48, 0.28, 0.1, 0xd42a2a)
    b.block(w * 0.24, 1.66, front + 0.012, 0.045, 0.045, 0.02, 0x4ef57a, glow)
    const signW = Math.min(0.62, w - 0.06)
    const signH = 0.36
    b.wall(0, 1.66, front + 0.022, signW, signH, 0, aedPlaqueMat(signW, signH))
    // Lower pedestal column to floor
    b.block(0, 0.38, -0.02, w - 0.12, 0.76, d - 0.08, 0xd8dce0, steel)
    b.finish(70)
    return
  }

  if (f.kind === 'curico') {
    const count = f.count ?? 3
    const slotW = (w - 0.44) / count
    // Integrated blue bottle/can recycle bin at right end
    const binX = w / 2 - 0.22
    b.block(binX, 0.46, 0, 0.36, 0.92, d - 0.18, 0x1e6ca8, steel)
    b.block(binX, 0.94, 0.04, 0.38, 0.08, d - 0.16, 0xd8e6f2, steel)
    for (let i = 0; i < count; i++) {
      const mx = -w / 2 + 0.04 + (i + 0.5) * slotW
      const mw = slotW - 0.06
      const canopyTone = [0x0088cc, 0x269e54, 0xe0751c][i % 3]
      b.block(mx, h / 2, -0.02, mw, h - 0.04, d - 0.06, 0xf2f4f6, steel)
      b.block(mx, h - 0.14, front - 0.01, mw, 0.24, 0.06, canopyTone)
      b.block(mx, 0.24, front - 0.02, mw - 0.08, 0.24, 0.06, 0x24282e)
      const dispW = mw - 0.1
      const dispH = 0.96
      b.wall(mx, 1.24, front + 0.022, dispW, dispH, 0, curicoDisplayMat(i, dispW, dispH))
      // Glowing ICOCA tap reader
      b.block(mx + mw * 0.24, 0.62, front + 0.014, 0.14, 0.14, 0.025, 0x3ec2f0, glow)
    }
    b.finish(75)
    return
  }

  if (f.kind === 'fareBooth') {
    b.block(0, h / 2, -0.04, w, h, d - 0.08, 0xd8d4ca)
    b.block(0, h - 0.19, front - 0.01, w, 0.38, 0.1, darkFrame, steel)
    const signW = Math.min(w - 0.4, 4.4)
    const signH = 0.34
    b.wall(
      0,
      h - 0.19,
      front + 0.052,
      signW,
      signH,
      0,
      umedaFaceMaterial(
        {
          jp: f.titleJp ?? 'のりこし精算機',
          en: f.titleEn ?? 'Fare Adjustment',
          icons: ['ticket'],
          align: 'center',
        },
        signW,
        signH,
        'jrDark',
        `Fare booth ${f.id}`,
      ),
    )
    const count = f.count ?? 3
    const pitch = Math.min(1.18, (w - 0.4) / count)
    for (let i = 0; i < count; i++) {
      const mx = (i - (count - 1) / 2) * pitch
      b.block(mx, 0.94, front - 0.16, 0.9, 1.84, 0.28, fareNavy, steel)
      b.block(mx, 1.86, front - 0.14, 0.92, 0.18, 0.3, fareYellow, solid)
      b.block(mx, 1.36, front + 0.008, 0.54, 0.4, 0.02, 0xd8f2ff, glow)
      b.block(mx, 0.94, front + 0.016, 0.62, 0.13, 0.07, silver, steel)
    }
    b.finish(78)
    return
  }

  if (f.kind === 'granviaLockers') {
    b.block(0, h / 2, -0.04, w, h, d - 0.08, 0x454950, steel)
    b.block(0, h - 0.18, front - 0.01, w, 0.36, 0.1, darkFrame, steel)
    b.block(0, h - 0.37, front + 0.02, w - 0.16, 0.026, 0.05, warm, glow)
    const signW = w - 0.44
    const signH = 0.3
    b.wall(
      0,
      h - 0.18,
      front + 0.052,
      signW,
      signH,
      0,
      umedaFaceMaterial(
        {
          jp: 'コインロッカー · ICOCA対応',
          en: 'Coin Lockers · Cash & IC Card',
          icons: ['locker'],
          align: 'center',
        },
        signW,
        signH,
        'osc',
        'Granvia 1F Coin Lockers',
      ),
    )
    const cols = 6
    const colW = (w - 0.24) / cols
    for (let c = 0; c < cols; c++) {
      const lx = -w / 2 + 0.12 + (c + 0.5) * colW
      if (c === 2) {
        // Central glowing ICOCA touchscreen locker payment console
        b.block(lx, 1.12, front - 0.02, colW - 0.06, 1.56, 0.06, 0x262d36, steel)
        b.block(lx, 1.32, front + 0.018, colW - 0.16, 0.42, 0.02, 0xd8f0ff, glow)
        b.block(lx, 0.88, front + 0.018, 0.16, 0.16, 0.02, 0x3ec2f0, glow)
        continue
      }
      for (let r = 0; r < 4; r++) {
        b.block(
          lx,
          0.26 + r * 0.42,
          front - 0.01,
          colW - 0.05,
          0.37,
          0.04,
          (c + r) % 2 === 0 ? brushed : 0xadb4bc,
          steel,
        )
      }
    }
    b.finish(80)
    return
  }

  // Railway Police glass office frontage (midoRailwayPolice)
  b.block(0, h / 2, -front + 0.12, w, h, 0.24, 0xded9ce)
  for (const s of [-1, 1]) {
    b.block(s * (w / 2 - 0.12), h / 2, 0, 0.24, h, d, 0xd8d3c8)
  }
  b.block(0, h - 0.34, 0, w, 0.68, d, darkFrame, steel)
  b.block(0, h - 0.7, front - 0.04, w - 0.24, 0.036, 0.08, 0xfff3d8, glow)
  // Glowing interior office backdrop & service counter visible behind glass
  b.block(0, 1.44, -front + 0.32, w - 0.64, 2.52, 0.06, 0xf2eee4)
  b.block(0, 2.74, -0.05, w - 0.56, 0.05, d - 0.42, 0xfff6e0, glow)
  b.block(-0.75, 0.52, -0.1, 3.6, 1.0, 0.64, 0x4b423b)
  b.block(-0.75, 1.04, -0.1, 3.64, 0.05, 0.72, 0xe8e2d6)
  // Storefront glazing + brushed aluminum mullions + frosted privacy band + sliding entry bay
  b.block(0, 1.42, front - 0.06, w - 0.44, 2.8, 0.034, 0x9ec0ce, clearGlass)
  b.block(0, 1.18, front - 0.03, w - 1.85, 0.26, 0.016, 0xe6edf0)
  for (let i = -2; i <= 2; i++) {
    b.block(i * (w / 4.4), 1.42, front - 0.05, 0.07, 2.84, 0.11, brushed, steel)
  }
  b.block(0, 0.08, front - 0.04, w - 0.2, 0.16, 0.12, darkFrame, steel)
  // Iconic glowing red police beacon lamp beside the right entrance bay
  const lampX = w / 2 - 0.42
  b.block(lampX, 2.32, front + 0.06, 0.08, 0.12, 0.16, darkFrame, steel)
  b.block(lampX, 2.48, front + 0.12, 0.18, 0.22, 0.18, 0xe82424, glow)
  // Header plaque
  const headW = w - 0.4
  const headH = 0.54
  b.wall(0, h - 0.34, front + 0.024, headW, headH, 0, policeHeaderMat(headW, headH))
  b.finish(85)
}

// ── 2. Outside Midosuji South Exit: Manneken JR Osaka Station Belgian Waffle Counter ──

function mannekenHeaderMat(worldW: number, worldH: number, compact = false) {
  return signMaterial(
    compact ? 'manneken-header-side' : 'manneken-header-front',
    worldW,
    worldH,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, 0, h)
      grad.addColorStop(0, '#d86624')
      grad.addColorStop(1, '#b54916')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#4a2514'
      c.fillRect(0, 0, w, 8)
      c.fillRect(0, h - 8, w, 8)
      // Golden Belgian waffle-grid round badge on left
      if (!compact) {
        const cx = w * 0.1
        const cy = h * 0.5
        const r = h * 0.34
        c.fillStyle = '#f6c453'
        c.beginPath()
        c.arc(cx, cy, r, 0, pi * 2)
        c.fill()
        c.strokeStyle = '#6c3412'
        c.lineWidth = 4
        for (let k = -2; k <= 2; k++) {
          c.beginPath()
          c.moveTo(cx + k * r * 0.32, cy - r * 0.65)
          c.lineTo(cx + k * r * 0.32, cy + r * 0.65)
          c.moveTo(cx - r * 0.65, cy + k * r * 0.32)
          c.lineTo(cx + r * 0.65, cy + k * r * 0.32)
          c.stroke()
        }
      }
      const tx = compact ? w * 0.5 : w * 0.55
      label(c, 'Manneken  マネケン', tx, h * 0.42, h * 0.42, '#fff9ec', 820, 'center', w * (compact ? 0.9 : 0.76))
      label(c, 'BELGIAN WAFFLE  ·  ベルギーワッフル', tx, h * 0.8, h * 0.2, '#ffe8b8', 640, 'center', w * (compact ? 0.9 : 0.76))
    },
    {
      pxPerMeter: 280,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: compact ? 'Manneken side header' : 'Manneken front header',
      theme: 'osc',
      texts: ['Manneken', 'マネケン', 'BELGIAN WAFFLE'],
      role: 'retail-fascia',
    },
  )
}

function mannekenMenuMat(worldW: number, worldH: number) {
  return signMaterial(
    'manneken-backlit-menu-2026',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#331c12'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d46322'
      c.fillRect(0, 0, w, h * 0.18)
      label(c, '焼きたてベルギーワッフル  FRESHLY BAKED WAFFLES', w * 0.5, h * 0.095, h * 0.1, '#fff8e8', 760, 'center', w * 0.94)
      const items = [
        ['プレーン', 'Plain', '¥170', '#e8a84a'],
        ['メープル', 'Maple', '¥190', '#cf8432'],
        ['チョコレート', 'Chocolate', '¥200', '#5a301e'],
        ['宇治抹茶', 'Uji Matcha', '¥200', '#4f7a38'],
        ['季節限定いちご', 'Strawberry', '¥210', '#d85c74'],
      ] as const
      for (const [i, [jp, en, price, tone]] of items.entries()) {
        const cx = w * (0.1 + i * 0.2)
        // Waffle disc illustration
        c.fillStyle = '#f8e9cc'
        c.beginPath()
        c.arc(cx, h * 0.44, h * 0.18, 0, pi * 2)
        c.fill()
        c.fillStyle = tone
        c.beginPath()
        c.arc(cx, h * 0.44, h * 0.145, 0, pi * 2)
        c.fill()
        label(c, jp, cx, h * 0.72, h * 0.095, '#fff9ee', 740, 'center', w * 0.18)
        label(c, en, cx, h * 0.83, h * 0.068, '#dfcdb4', 560, 'center', w * 0.18)
        label(c, price, cx, h * 0.93, h * 0.085, '#ffcf6b', 780, 'center', w * 0.16)
      }
    },
    {
      pxPerMeter: 300,
      maxW: 1152,
      maxH: 320,
      lit: true,
      name: 'Manneken backlit menu',
      theme: 'osc',
      texts: ['Manneken', 'FRESHLY BAKED WAFFLES'],
      role: 'retail-menu',
    },
  )
}

function buildManneken(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Manneken JR Osaka Station'
  g.position.set(mannekenCounter.x, mannekenCounter.y, mannekenCounter.z)
  g.rotation.y = mannekenCounter.yaw
  scene.add(g)

  const b = new Batch(g)
  const { w, d, h } = mannekenCounter
  const front = d / 2
  const cocoa = 0x4b2818
  const caramel = 0xc95a20
  const warmWood = 0x8e5630
  const cream = 0xf7eee0

  // Rear solid enclosure, side flanks & ceiling canopy
  b.block(0, h / 2, -front + 0.12, w, h, 0.24, cocoa)
  for (const s of [-1, 1]) {
    b.block(s * (w / 2 - 0.12), h / 2, 0, 0.24, h, d, cocoa)
    b.block(s * (w / 2 - 0.06), h - 0.36, 0, 0.14, 0.72, d + 0.04, caramel)
  }
  b.block(0, h - 0.36, 0, w + 0.04, 0.72, d + 0.04, caramel)
  b.block(0, h - 0.03, 0, w + 0.1, 0.07, d + 0.1, cocoa, steel)
  b.block(0, h - 0.74, front - 0.08, w - 0.2, 0.035, 0.14, 0xffe4b0, glow)

  // Illuminated front & side Manneken header boards (FrontSide only)
  b.wall(0, h - 0.36, front + 0.045, w - 0.44, 0.62, 0, mannekenHeaderMat(w - 0.44, 0.62, false))
  const sideHeader = mannekenHeaderMat(d - 0.34, 0.56, true)
  for (const s of [-1, 1]) {
    b.wall(s * (w / 2 + 0.045), h - 0.36, 0, d - 0.34, 0.56, (s * pi) / 2, sideHeader)
  }

  // Front service counter + glowing wood kick + heated Belgian waffle glass showcase
  b.block(0, 0.47, front - 0.36, w - 0.48, 0.94, 0.68, warmWood)
  b.block(0, 0.08, front - 0.01, w - 0.44, 0.16, 0.06, 0x2a1a12, steel)
  b.block(0, 0.94, front - 0.34, w - 0.46, 0.055, 0.74, cream)
  b.block(0, 0.9, front + 0.01, w - 0.54, 0.02, 0.035, 0xffd896, glow)

  // Heated brass-framed glass waffle display vitrine on center-right (strictly inside w)
  const caseW = w - 2.16
  const caseX = w / 2 - 0.34 - caseW / 2
  b.block(caseX, 1.24, front - 0.04, caseW, 0.56, 0.024, 0xd8eef5, clearGlass)
  b.block(caseX, 1.52, front - 0.34, caseW, 0.024, 0.62, 0xd8eef5, clearGlass)
  b.block(caseX, 1.52, front - 0.04, caseW + 0.04, 0.04, 0.05, 0xc7a05a, steel)
  b.block(caseX, 1.49, front - 0.08, caseW - 0.08, 0.016, 0.03, 0xffe4a8, glow)
  for (const sx of [caseX - caseW / 2, caseX, caseX + caseW / 2]) {
    b.block(sx, 1.24, front - 0.04, 0.04, 0.58, 0.05, 0xc7a05a, steel)
  }
  // Stepped golden waffle trays stocked with sculpted Liege waffles
  const waffleTones = [0xdba046, 0xc47e2c, 0x5c301c, 0x537b36, 0xd96278]
  const waffleCount = Math.max(6, Math.floor((caseW - 0.28) / 0.28))
  for (let tier = 0; tier < 2; tier++) {
    const ty = 1.0 + tier * 0.2
    const tz = front - 0.2 - tier * 0.22
    b.block(caseX, ty, tz, caseW - 0.16, 0.024, 0.2, 0xc7a05a, steel)
    for (let k = 0; k < waffleCount; k++) {
      const wx = caseX - caseW / 2 + 0.2 + ((caseW - 0.4) * k) / Math.max(1, waffleCount - 1)
      b.block(wx, ty + 0.045, tz, 0.14, 0.055, 0.14, waffleTones[(k + tier * 2) % waffleTones.length])
      b.block(wx, ty + 0.085, tz, 0.12, 0.04, 0.12, waffleTones[(k + tier * 2) % waffleTones.length])
    }
  }

  // Cashier POS register on left counter bay
  const posX = -w / 2 + 0.88
  b.block(posX, 1.08, front - 0.36, 0.42, 0.26, 0.36, 0x262220, steel)
  b.block(posX, 1.22, front - 0.32, 0.36, 0.22, 0.04, 0xd8f0ff, glow, 0, -0.25)

  // Back stainless waffle-iron bench + illuminated back menu board + gift box display
  b.block(0, 0.46, -front + 0.54, w - 0.54, 0.92, 0.6, brushed, steel)
  for (const ix of [-1.05, -0.35, 0.35, 1.05]) {
    b.block(ix, 0.98, -front + 0.54, 0.4, 0.14, 0.4, 0x2d2b2a, steel)
  }
  const menuW = Math.min(3.54, w - 0.96)
  b.block(0, 1.94, -front + 0.28, menuW + 0.1, 0.94, 0.07, cocoa, steel)
  b.wall(0, 1.94, -front + 0.33, menuW, 0.88, 0, mannekenMenuMat(menuW, 0.88))

  // Warm interior ceiling downlights
  for (const lx of [-1.35, 0, 1.35]) {
    b.block(lx, h - 0.74, -0.1, 0.26, 0.04, 0.26, 0xffe9bc, glow)
  }
  b.finish(85)
  return g
}

// ── 3. South Gate Big Sheet (H1.80 x W6.40 m) & Osaka 1st-5th Gen History Gallery ──

function southGateBigSheetMat() {
  return signMaterial(
    'south-gate-big-sheet-640x180',
    southGateBigSheet.sheetW,
    southGateBigSheet.sheetH,
    (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, w, h)
      sky.addColorStop(0, '#102145')
      sky.addColorStop(0.45, '#1d4c8a')
      sky.addColorStop(0.82, '#2d76b8')
      sky.addColorStop(1, '#e89d58')
      c.fillStyle = sky
      c.fillRect(0, 0, w, h)
      // Golden dome skyline sweep across the 6.4 m banner
      c.strokeStyle = '#ffdf9466'
      c.lineWidth = 6
      c.beginPath()
      c.moveTo(0, h * 0.78)
      c.quadraticCurveTo(w * 0.5, h * 0.12, w, h * 0.74)
      c.stroke()
      // Decorative twilight stars
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 197 + 41) % 97) * 0.01 * w
        const sy = ((i * 89 + 17) % 58) * 0.01 * h
        c.fillStyle = i % 3 === 0 ? '#ffe7a0' : '#ffffffaa'
        c.beginPath()
        c.arc(sx, sy, i % 4 === 0 ? 4 : 2.2, 0, pi * 2)
        c.fill()
      }
      drawOperatorBadge(c, w * 0.08, h * 0.5, h * 0.42, 'JR')
      label(c, 'OSAKA STATION CITY  ·  SOUTH GATE', w * 0.52, h * 0.32, h * 0.22, '#ffffff', 820, 'center', w * 0.72)
      label(c, 'つながる、ひろがる、大阪駅の冬。', w * 0.52, h * 0.64, h * 0.17, '#ffebc2', 700, 'center', w * 0.72)
      label(c, 'DAIMARU UMEDA  ·  HOTEL GRANVIA OSAKA  ·  LUCUA OSAKA', w * 0.52, h * 0.86, h * 0.09, '#d6eaff', 580, 'center', w * 0.78)
    },
    {
      pxPerMeter: 200,
      maxW: 1280,
      maxH: 384,
      lit: true,
      name: 'South Gate Big Sheet 6.4x1.8m',
      theme: 'osc',
      texts: ['OSAKA STATION CITY', 'SOUTH GATE'],
      role: 'media-bigsheet',
    },
  )
}

function historyPanelMat(panel: HistoryGalleryPanel) {
  return signMaterial(
    `osc-history-gallery-${panel.gen}`,
    0.96,
    2.24,
    (c, w, h) => {
      c.fillStyle = '#f6f2e8'
      c.fillRect(0, 0, w, h)
      // Top dark architectural gallery band
      c.fillStyle = '#252326'
      c.fillRect(0, 0, w, h * 0.15)
      c.fillStyle = '#c5a46c'
      c.fillRect(0, h * 0.15, w, 6)
      label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.055, w * 0.068, '#e8d7b6', 700, 'center', w * 0.88)
      label(c, 'HISTORY & GALLERY', w * 0.5, h * 0.112, w * 0.082, '#ffffff', 800, 'center', w * 0.88)

      // Generation numeral & year range
      label(c, panel.gen, w * 0.22, h * 0.24, w * 0.18, '#b89254', 820, 'center')
      label(c, panel.years, w * 0.66, h * 0.24, w * 0.095, '#34302d', 740, 'center', w * 0.52)

      // Archival framed illustration window (h * 0.31 .. h * 0.68)
      const ix = w * 0.08
      const iy = h * 0.31
      const iw = w * 0.84
      const ih = h * 0.36
      const sepia = c.createLinearGradient(ix, iy, ix, iy + ih)
      if (panel.gen === '5th') {
        sepia.addColorStop(0, '#1c3a66')
        sepia.addColorStop(0.65, '#4674a6')
        sepia.addColorStop(1, '#d8b482')
      } else {
        sepia.addColorStop(0, '#ded3be')
        sepia.addColorStop(0.68, '#c9b79c')
        sepia.addColorStop(1, '#7a6855')
      }
      c.fillStyle = sepia
      c.fillRect(ix, iy, iw, ih)
      c.strokeStyle = '#3a342e'
      c.lineWidth = 4
      c.strokeRect(ix, iy, iw, ih)

      // Generation-specific architectural silhouette
      const base = iy + ih * 0.86
      c.fillStyle = panel.gen === '5th' ? '#1c2432' : '#4a3629'
      if (panel.gen === '1st') {
        // 1874 Red-brick Gothic station with twin turrets & pitched gables
        c.fillStyle = '#8b3e2b'
        c.fillRect(ix + iw * 0.1, base - ih * 0.34, iw * 0.8, ih * 0.34)
        c.fillRect(ix + iw * 0.34, base - ih * 0.54, iw * 0.32, ih * 0.2)
        c.beginPath()
        c.moveTo(ix + iw * 0.3, base - ih * 0.54)
        c.lineTo(ix + iw * 0.5, base - ih * 0.72)
        c.lineTo(ix + iw * 0.7, base - ih * 0.54)
        c.fill()
      } else if (panel.gen === '2nd') {
        // 1901 Renaissance dome station with verdigris dome & grand central arch
        c.fillStyle = '#6c665d'
        c.fillRect(ix + iw * 0.08, base - ih * 0.36, iw * 0.84, ih * 0.36)
        c.fillStyle = '#4e7c6c'
        c.beginPath()
        c.arc(ix + iw * 0.5, base - ih * 0.36, iw * 0.2, pi, 0)
        c.fill()
        c.fillStyle = '#ded3be'
        c.beginPath()
        c.arc(ix + iw * 0.5, base, iw * 0.11, pi, 0)
        c.fill()
      } else if (panel.gen === '3rd') {
        // 1940 Elevated modernist horizontal stone terminal
        c.fillStyle = '#635c54'
        c.fillRect(ix + iw * 0.06, base - ih * 0.44, iw * 0.88, ih * 0.44)
        c.fillStyle = '#e5dac6'
        for (let r = 0; r < 3; r++) {
          c.fillRect(ix + iw * 0.12, base - ih * (0.37 - r * 0.11), iw * 0.76, ih * 0.05)
        }
      } else if (panel.gen === '4th') {
        // 1979 Acty Osaka high-rise + podium
        c.fillStyle = '#5c5854'
        c.fillRect(ix + iw * 0.06, base - ih * 0.24, iw * 0.88, ih * 0.24)
        c.fillStyle = '#756f68'
        c.fillRect(ix + iw * 0.24, base - ih * 0.72, iw * 0.52, ih * 0.48)
        c.fillStyle = '#ddd5c5'
        for (let r = 0; r < 6; r++) {
          c.fillRect(ix + iw * 0.28, base - ih * (0.68 - r * 0.075), iw * 0.44, ih * 0.03)
        }
      } else {
        // 2011 5th Gen Osaka Station City grand soaring glass dome roof
        c.fillStyle = '#2a364a'
        c.fillRect(ix + iw * 0.06, base - ih * 0.58, iw * 0.2, ih * 0.58)
        c.fillRect(ix + iw * 0.74, base - ih * 0.64, iw * 0.2, ih * 0.64)
        c.strokeStyle = '#ffebb8'
        c.lineWidth = 7
        c.beginPath()
        c.moveTo(ix + iw * 0.18, base - ih * 0.44)
        c.quadraticCurveTo(ix + iw * 0.5, base - ih * 0.74, ix + iw * 0.82, base - ih * 0.44)
        c.stroke()
      }

      // Bilingual archival captions
      label(c, panel.jpTitle, w * 0.5, h * 0.74, w * 0.095, '#262321', 780, 'center', w * 0.86)
      label(c, panel.enTitle, w * 0.5, h * 0.795, w * 0.052, '#6a5b48', 620, 'center', w * 0.86)
      c.fillStyle = '#c5a46c'
      c.fillRect(w * 0.16, h * 0.83, w * 0.68, 2)
      label(c, panel.summaryJp, w * 0.5, h * 0.88, w * 0.045, '#423c36', 540, 'center', w * 0.86)
      c.fillStyle = '#252326'
      c.fillRect(0, h * 0.955, w, h * 0.045)
      label(c, 'JR WEST  ·  OSAKA STATION', w * 0.5, h * 0.978, w * 0.042, '#d8c39b', 620, 'center')
    },
    {
      pxPerMeter: 360,
      maxW: 384,
      maxH: 896,
      lit: false,
      name: `OSC History Gallery ${panel.gen}`,
      theme: 'oscLight',
      texts: [panel.jpTitle, panel.enTitle, panel.years],
      role: 'history-gallery',
    },
  )
}

function buildSouthGatePlaza(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'South Gate Plaza Big Sheet and History Gallery'
  scene.add(g)

  // Public AED & Granvia 1F coin locker bank
  for (const f of southGatePublicFacilities) drawWallFacility(g, f)

  const b = new Batch(g)
  // South Gate Big Sheet (H1.80 x W6.40 m) mounted on South Gate north wall facing South (+Z)
  const bs = southGateBigSheet
  b.block(bs.x, 0.44, bs.z, bs.w, 0.88, bs.d, granite)
  b.block(bs.x, bs.centerY, bs.z, bs.w, bs.sheetH + 0.24, bs.d, 0x3b4046, steel)
  b.block(bs.x, bs.centerY + bs.sheetH / 2 + 0.16, bs.z + 0.14, bs.w - 0.16, 0.07, 0.26, darkFrame, steel)
  b.block(bs.x, bs.centerY + bs.sheetH / 2 + 0.11, bs.z + 0.18, bs.w - 0.36, 0.024, 0.08, 0xfff3d8, glow)
  b.wall(bs.x, bs.centerY, bs.z + bs.d / 2 + 0.025, bs.sheetW, bs.sheetH, 0, southGateBigSheetMat())

  // OSAKA STATION CITY HISTORY & GALLERY (1st-5th gen) mounted 0.025+ m proud on both
  // North (-Z) and South (+Z) faces of the 5 existing 1.50 x 1.50 m granite Granvia piers.
  const pierHalf = 0.75
  for (const panel of historyGalleryPanels) {
    const mat = historyPanelMat(panel)
    for (const s of [-1, 1]) {
      const fz = panel.z + s * (pierHalf + 0.028)
      b.block(panel.x, 1.62, fz, 1.04, 2.34, 0.044, brushed, steel)
      b.block(panel.x, 2.8, fz + s * 0.03, 0.98, 0.024, 0.06, 0xfff3d8, glow)
      b.wall(panel.x, 1.62, fz + s * 0.028, 0.96, 2.24, s > 0 ? 0 : pi, mat)
    }
  }
  b.finish(105)
  return g
}

// ── 4. 2026 Face-Recognition Gates (3F Bridge Gate #7 & B1 Umekita Gate #5) ──

function drawFaceScanIcon(
  c: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  ink: string,
) {
  const r = size * 0.42
  c.save()
  c.strokeStyle = ink
  c.lineWidth = Math.max(3, size * 0.08)
  c.lineCap = 'round'
  // 4 corner scan brackets
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      c.beginPath()
      c.moveTo(cx + sx * r, cy + sy * r * 0.45)
      c.lineTo(cx + sx * r, cy + sy * r)
      c.lineTo(cx + sx * r * 0.45, cy + sy * r)
      c.stroke()
    }
  }
  // Minimalist smiling face silhouette inside brackets
  c.beginPath()
  c.arc(cx, cy - r * 0.06, r * 0.48, 0, pi * 2)
  c.stroke()
  c.fillStyle = ink
  c.beginPath()
  c.arc(cx - r * 0.18, cy - r * 0.14, r * 0.07, 0, pi * 2)
  c.arc(cx + r * 0.18, cy - r * 0.14, r * 0.07, 0, pi * 2)
  c.fill()
  c.beginPath()
  c.arc(cx, cy - r * 0.02, r * 0.22, 0.2 * pi, 0.8 * pi)
  c.stroke()
  c.restore()
}

function faceFloorDecalMat() {
  return signMaterial(
    'jr-face-gate-floor-decal-2026',
    0.94,
    1.56,
    (c, w, h) => {
      // Authentic 2026 JR West pink + blue face-recognition lane floor sticker
      c.fillStyle = '#006fb9'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#d9286c'
      c.fillRect(10, 10, w - 20, h * 0.52)
      c.fillStyle = '#ffffff'
      c.fillRect(10, h * 0.52 + 10, w - 20, h * 0.25)
      // Forward directional chevrons pointing toward gate (top of texture)
      drawArrow(c, w * 0.5, h * 0.12, w * 0.26, 'up', '#ffffff')
      drawFaceScanIcon(c, w * 0.5, h * 0.34, w * 0.34, '#ffffff')
      label(c, '顔認証専用', w * 0.5, h * 0.62, w * 0.16, '#c81f5f', 820, 'center', w * 0.86)
      label(c, 'Face Recognition', w * 0.5, h * 0.72, w * 0.09, '#193556', 700, 'center', w * 0.86)
      label(c, '事前登録が必要です', w * 0.5, h * 0.86, w * 0.088, '#ffffff', 720, 'center', w * 0.88)
      label(c, 'Registered Users Only', w * 0.5, h * 0.94, w * 0.064, '#d8eeff', 580, 'center', w * 0.88)
    },
    {
      pxPerMeter: 360,
      maxW: 384,
      maxH: 640,
      lit: true,
      name: '2026 Face Recognition lane floor decal',
      theme: 'jrWhite',
      texts: ['顔認証専用', 'Face Recognition'],
      role: 'face-gate-floor',
    },
  )
}

function faceHeaderMat(worldW: number, worldH: number) {
  return signMaterial(
    'jr-face-gate-overhead-header-2026',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#0068b4'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#e02d73'
      c.fillRect(0, 0, w, Math.max(5, h * 0.11))
      drawFaceScanIcon(c, w * 0.12, h * 0.54, h * 0.64, '#ffffff')
      label(c, '顔認証改札機', w * 0.52, h * 0.4, h * 0.38, '#ffffff', 820, 'center', w * 0.62)
      label(c, 'Face Recognition Gate', w * 0.52, h * 0.78, h * 0.22, '#dff2ff', 620, 'center', w * 0.62)
      drawArrow(c, w * 0.89, h * 0.54, h * 0.54, 'down', '#ffffff')
    },
    {
      pxPerMeter: 360,
      maxW: 640,
      maxH: 160,
      lit: true,
      name: '2026 Face Recognition overhead camera header',
      theme: 'jrDark',
      arrows: ['down'],
      texts: ['顔認証改札機', 'Face Recognition Gate'],
      role: 'face-gate-header',
    },
  )
}

function faceNoticeMat(jpSub: string, enSub: string, worldW: number, worldH: number) {
  return signMaterial(
    `jr-face-gate-notice-${enSub}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#f5f9fc'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0068b4'
      c.fillRect(0, 0, w, h * 0.28)
      c.fillStyle = '#d9286c'
      c.fillRect(0, h * 0.28, w, h * 0.025)
      drawFaceScanIcon(c, w * 0.5, h * 0.11, w * 0.28, '#ffffff')
      label(c, '顔認証改札機', w * 0.5, h * 0.22, w * 0.115, '#ffffff', 820, 'center', w * 0.9)
      label(c, jpSub, w * 0.5, h * 0.36, w * 0.072, '#005a9e', 740, 'center', w * 0.9)
      label(c, enSub, w * 0.5, h * 0.42, w * 0.052, '#3b4b5c', 600, 'center', w * 0.9)
      const steps = [
        ['1', '事前に顔情報を登録', 'Advance registration required'],
        ['2', '正面のカメラを見る', 'Look toward overhead lens'],
        ['3', 'そのまま歩いて通過', 'Walk straight through lane'],
      ] as const
      for (const [i, [num, jp, en]] of steps.entries()) {
        const sy = h * (0.52 + i * 0.145)
        c.fillStyle = '#0068b4'
        c.beginPath()
        c.arc(w * 0.14, sy, w * 0.065, 0, pi * 2)
        c.fill()
        label(c, num, w * 0.14, sy + 1, w * 0.075, '#ffffff', 800, 'center')
        label(c, jp, w * 0.24, sy - h * 0.02, w * 0.064, '#1f2833', 720, 'left', w * 0.72)
        label(c, en, w * 0.24, sy + h * 0.032, w * 0.044, '#506070', 540, 'left', w * 0.72)
      }
      c.fillStyle = '#e02d73'
      c.fillRect(w * 0.06, h * 0.91, w * 0.88, h * 0.062)
      label(c, 'ICカード・きっぷは他レーンへ', w * 0.5, h * 0.942, w * 0.052, '#ffffff', 720, 'center', w * 0.84)
    },
    {
      pxPerMeter: 380,
      maxW: 320,
      maxH: 448,
      lit: true,
      name: `Face Recognition notice ${enSub}`,
      theme: 'jrWhite',
      texts: ['顔認証改札機', jpSub, enSub],
      role: 'face-gate-notice',
    },
  )
}

function buildFaceRecognitionGates(scene: T.Scene) {
  const floorDecal = faceFloorDecalMat()
  const headerFace = faceHeaderMat(1.44, 0.2)

  const groups = faceRecognitionGates.map((fg) => {
    const g = new T.Group()
    g.name = 'JR 2026 Face Recognition Gate ' + fg.id
    g.position.set(fg.gateX, fg.gateY, fg.gateZ)
    g.rotation.y = fg.yaw
    scene.add(g)

    const b = new Batch(g)

    // 1. Pink/blue lane floor decals on BOTH public and paid approaches (u = ±1.76, strictly y = +0.025 m,
    //    well clear of the turnstile cabinet envelope u in [-0.82, +0.82]!).
    for (const d of [-1, 1]) {
      b.block(
        d * 1.76,
        0.025,
        fg.laneV,
        0.94,
        1.56,
        1,
        0xffffff,
        floorDecal,
        (d * pi) / 2,
        -pi / 2,
        0,
        plane,
      )
    }

    // 2. Compact suspended blue overhead camera header bar with twin inline lens bezels (NO old 2023 arch!).
    //    Mounted cleanly below live JR departure board & track sign sightlines (bezel bottom >= 2.02 m).
    const barW = 1.48
    const barH = 0.22
    const barD = 0.24
    b.block(0, fg.headerY, fg.laneV, barD, barH, barW, 0x0066b3, steel)
    // Twin inline optical camera bezel housing beneath the header bar
    b.block(0, fg.headerY - barH / 2 - 0.028, fg.laneV, 0.18, 0.056, 0.56, 0x1a1e24, steel)
    for (const d of [-1, 1]) {
      // Paired FrontSide overhead signs facing public & paid approaches
      b.wall(d * (barD / 2 + 0.018), fg.headerY, fg.laneV, 1.44, 0.2, (d * pi) / 2, headerFace)
      // Twin recessed dark camera lenses + subtle cyan status ring LEDs
      for (const lz of [-0.13, 0.13]) {
        b.block(d * 0.096, fg.headerY - barH / 2 - 0.028, fg.laneV + lz, 0.014, 0.044, 0.044, 0x0b0e12, steel)
        b.block(d * 0.104, fg.headerY - barH / 2 - 0.028, fg.laneV + lz, 0.01, 0.02, 0.02, 0x45d4ff, glow)
      }
    }
    // Slim stainless suspension rods cleanly connecting header top up to gate beam bottom
    const rodBot = fg.headerY + barH / 2
    const rodH = Math.max(0.08, fg.beamBottomY - rodBot)
    for (const rz of [-0.56, 0.56]) {
      b.block(0, rodBot + rodH / 2, fg.laneV + rz, 0.03, rodH, 0.03, brushed, steel)
    }

    // 3. Vertical blue notice panel mounted cleanly proud of the adjacent gate pillar
    const noticeFace = faceNoticeMat(fg.machineLabelJp, fg.machineLabelEn, 0.66, 0.92)
    const noticeYaw = (fg.sign * pi) / 2
    b.block(fg.noticeU, 1.56, fg.noticePillarV, 0.038, 0.98, 0.72, 0x005c9e, steel)
    b.wall(fg.noticeU + fg.sign * 0.026, 1.56, fg.noticePillarV, 0.66, 0.92, noticeYaw, noticeFace)

    b.finish(90)
    return { fg, g }
  })

  return (p: Pos) => {
    for (const { fg, g } of groups) {
      g.visible = Math.abs(p.y - fg.gateY) < 8 && Math.hypot(p.x - fg.gateX, p.z - fg.gateZ) < 90
    }
  }
}

// ── 5. 2F Atrium Sprinkler Piers, O-Vision Rear Twin Sheets & LUCUA 1100 2F West Entry ──

function oVisionRearAdMat(idx: number) {
  const isWest = idx === 0
  return signMaterial(
    `atrium-ovision-rear-sheet-${idx}`,
    2.4,
    1.8,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, h)
      if (isWest) {
        grad.addColorStop(0, '#1d2d4e')
        grad.addColorStop(0.55, '#354f7a')
        grad.addColorStop(1, '#c89b62')
      } else {
        grad.addColorStop(0, '#5a2639')
        grad.addColorStop(0.55, '#a84464')
        grad.addColorStop(1, '#f2c89c')
      }
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#fff3d888'
      c.lineWidth = 6
      c.strokeRect(18, 18, w - 36, h - 36)
      label(c, isWest ? 'OSAKA STATION CITY' : 'LUCUA  ·  LUCUA 1100', w * 0.5, h * 0.24, h * 0.1, '#ffe8b8', 760, 'center', w * 0.84)
      label(c, isWest ? 'TWILIGHT FANTASY 2026' : 'WINTER COLLECTION', w * 0.5, h * 0.5, h * 0.13, '#ffffff', 840, 'center', w * 0.86)
      label(
        c,
        isWest ? '5F 時空の広場 · イルミネーション開催中' : '2F アトリウム広場から直結',
        w * 0.5,
        h * 0.72,
        h * 0.08,
        '#fff6e4',
        660,
        'center',
        w * 0.84,
      )
      label(
        c,
        isWest ? 'ATRIUM PLAZA 2F  →  TOKI-NO-HIROBA 5F' : 'NORTH GATE BUILDING  ·  JR OSAKA',
        w * 0.5,
        h * 0.86,
        h * 0.058,
        '#f4dec0',
        560,
        'center',
        w * 0.84,
      )
    },
    {
      pxPerMeter: 280,
      maxW: 768,
      maxH: 576,
      lit: true,
      name: `O-Vision rear ad sheet ${idx + 1}`,
      theme: 'osc',
      texts: [isWest ? 'TWILIGHT FANTASY 2026' : 'LUCUA 1100'],
      role: 'atrium-ad-sheet',
    },
  )
}

function lucua1100HeroSignMat(worldW: number, worldH: number) {
  return signMaterial(
    'lucua1100-west-2f-hero-sign',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#252126'
      c.fillRect(0, 0, w, h)
      // Subtle champagne-bronze border matching 2f_atrium_lucua1100_west_glass_entry_2025.webp
      c.strokeStyle = '#c9ae88'
      c.lineWidth = 6
      c.strokeRect(8, 8, w - 16, h - 16)
      // Glowing signature rose-pink LUCUA 1100 wordmark
      c.shadowColor = '#ff72aa'
      c.shadowBlur = 18
      label(c, 'LUCUA  1100', w * 0.5, h * 0.44, h * 0.46, '#ff86b8', 820, 'center', w * 0.88)
      c.shadowBlur = 0
      label(c, 'ルクア イーレ 2F  ·  WEST ENTRANCE', w * 0.5, h * 0.83, h * 0.17, '#f7e5cf', 620, 'center', w * 0.86)
    },
    {
      pxPerMeter: 180,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: 'LUCUA 1100 2F West Hero Sign',
      theme: 'osc',
      texts: ['LUCUA 1100', 'ルクア イーレ 2F'],
      role: 'mall-entrance',
    },
  )
}

function lucua1100BoutiqueBackdropMat(worldW: number, worldH: number) {
  return signMaterial(
    'lucua1100-west-2f-boutique-backdrop-v2',
    worldW,
    worldH,
    (c, w, h) => {
      // Warm champagne travertine & illuminated luxury atrium boutique interior
      // matching 2f_atrium_lucua1100_west_glass_entry_2025.webp.
      const bg = c.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, '#362c24')
      bg.addColorStop(0.24, '#5e4c3d')
      bg.addColorStop(0.68, '#b89f80')
      bg.addColorStop(1, '#dfd2bd')
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)

      // Upper warm coffered boutique ceiling with linear recessed LED strips
      c.fillStyle = '#473a2f'
      c.fillRect(0, 0, w, h * 0.26)
      for (const cy of [h * 0.08, h * 0.17]) {
        c.fillStyle = '#fff5dc'
        c.fillRect(w * 0.05, cy, w * 0.9, h * 0.022)
      }

      // Perspective polished limestone boutique floor at bottom
      const floorY = h * 0.78
      const flGrad = c.createLinearGradient(0, floorY, 0, h)
      flGrad.addColorStop(0, '#c8b69b')
      flGrad.addColorStop(1, '#ede3d2')
      c.fillStyle = flGrad
      c.fillRect(0, floorY, w, h - floorY)
      c.strokeStyle = '#9c886e66'
      c.lineWidth = 2
      for (let i = 1; i < 10; i++) {
        const px = (w * i) / 10
        c.beginPath()
        c.moveTo(w * 0.5 + (px - w * 0.5) * 0.72, floorY)
        c.lineTo(px, h)
        c.stroke()
      }

      // Five architectural champagne-gold boutique display alcoves with backlit cosmetics shelves
      const alcoves = 5
      for (let i = 0; i < alcoves; i++) {
        const ax = w * (0.04 + i * 0.188)
        const aw = w * 0.162
        const ay = h * 0.28
        const ah = h * 0.48
        const isCenter = i === 2
        // Warm brass alcove surround
        c.fillStyle = isCenter ? '#2f2620' : '#6c5845'
        c.fillRect(ax, ay, aw, ah)
        // Soft golden illuminated interior wash
        const wash = c.createLinearGradient(ax, ay, ax, ay + ah)
        wash.addColorStop(0, isCenter ? '#ffebc4' : '#fff5de')
        wash.addColorStop(0.55, isCenter ? '#e6c89c' : '#eed8b4')
        wash.addColorStop(1, isCenter ? '#a68b6c' : '#cbb28f')
        c.fillStyle = wash
        c.fillRect(ax + aw * 0.07, ay + ah * 0.06, aw * 0.86, ah * 0.88)
        // Illuminated horizontal display shelving & warm luxury product silhouettes
        for (let r = 0; r < 3; r++) {
          const sy = ay + ah * (0.26 + r * 0.22)
          c.fillStyle = '#755e49'
          c.fillRect(ax + aw * 0.12, sy, aw * 0.76, h * 0.012)
          c.fillStyle = '#fff9e6'
          c.fillRect(ax + aw * 0.12, sy - h * 0.008, aw * 0.76, h * 0.006)
          for (let p = 0; p < 5; p++) {
            const bx = ax + aw * (0.16 + p * 0.145)
            const bh = ah * (0.08 + ((i + p + r) % 3) * 0.025)
            c.fillStyle = (p + r) % 2 === 0 ? '#5c4636' : '#c79a66'
            c.fillRect(bx, sy - bh - h * 0.008, aw * 0.08, bh)
          }
        }
        // Champagne marble display counter island in foreground
        c.fillStyle = '#f5eee2'
        c.fillRect(ax + aw * 0.14, floorY - h * 0.1, aw * 0.72, h * 0.1)
        c.fillStyle = '#b4946c'
        c.fillRect(ax + aw * 0.14, floorY - h * 0.105, aw * 0.72, h * 0.012)
      }
      label(c, 'ISSETAN COSMETICS  ·  FASHION  ·  LIFESTYLE', w * 0.5, h * 0.215, h * 0.044, '#f7e5c4', 640, 'center', w * 0.84)
    },
    {
      pxPerMeter: 100,
      maxW: 1024,
      maxH: 512,
      lit: true,
      name: 'LUCUA 1100 2F boutique interior',
      theme: 'oscLight',
      texts: ['LUCUA 1100'],
      role: 'mall-backdrop',
    },
  )
}

function lucua1100PylonMat() {
  return signMaterial(
    'lucua1100-west-2f-pylon-portrait',
    0.5,
    1.56,
    (c, w, h) => {
      c.fillStyle = '#24201f'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c8aa74'
      c.fillRect(0, 0, w, 10)
      drawFloorCircle(c, w * 0.5, h * 0.11, w * 0.34, '2F', '#ffd400', '#1d1b1a')
      label(c, 'LUCUA 1100', w * 0.5, h * 0.22, w * 0.14, '#ff86b8', 820, 'center', w * 0.88)
      label(c, 'ルクア イーレ', w * 0.5, h * 0.275, w * 0.115, '#ffffff', 760, 'center', w * 0.88)
      label(c, 'WEST ENTRANCE', w * 0.5, h * 0.32, w * 0.075, '#dccbb2', 600, 'center', w * 0.88)
      const rows = [
        ['3F', 'ファッション'],
        ['2F', 'コスメ・雑貨'],
        ['1F', 'ファッション'],
        ['B2', 'バルチカ'],
      ] as const
      for (const [i, [fl, jp]] of rows.entries()) {
        const ry = h * (0.43 + i * 0.105)
        c.fillStyle = '#47403c'
        c.fillRect(w * 0.1, ry - h * 0.042, w * 0.8, 2)
        label(c, fl, w * 0.22, ry, w * 0.11, fl === '2F' ? '#ffd400' : '#c8aa74', 780, 'center')
        label(c, jp, w * 0.62, ry, w * 0.09, '#f6f2ea', 640, 'center', w * 0.58)
      }
      drawArrow(c, w * 0.5, h * 0.89, w * 0.26, 'up', '#ffffff')
      label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.96, w * 0.064, '#c8aa74', 640, 'center')
    },
    {
      pxPerMeter: 512,
      maxW: 256,
      maxH: 800,
      lit: true,
      name: 'LUCUA 1100 2F directory pylon portrait',
      theme: 'osc',
      arrows: ['up'],
      texts: ['LUCUA 1100', 'ルクア イーレ', '2F'],
      role: 'osc-directory',
    },
  )
}

function buildAtriumDetails(scene: T.Scene) {
  const g = new T.Group()
  g.name = '2F Atrium Sprinkler Piers, O-Vision Rear Sheets and LUCUA 1100 West Entry'
  scene.add(g)
  const b = new Batch(g)

  // 1. 4 Stainless-Steel Sprinkler Piers (h = 3.275 / 3.516 m per spec_osc_atrium_plaza_ovision.pdf p.3-4)
  for (const sp of atriumSprinklerPiers) {
    const baseY = 6
    if (sp.hasPlinth) {
      b.block(sp.x, baseY + 0.11, sp.z, sp.w + 0.04, 0.22, sp.d + 0.04, granite)
    } else {
      b.block(sp.x, baseY + 0.08, sp.z, sp.w + 0.02, 0.16, sp.d + 0.02, darkFrame, steel)
    }
    b.block(sp.x, baseY + sp.h / 2, sp.z, sp.w - 0.02, sp.h - 0.08, sp.d - 0.02, brushed, steel)
    // Architectural horizontal panel reveal seams
    for (const ry of [1.1, 2.2, sp.h - 0.14]) {
      b.block(sp.x, baseY + ry, sp.z, sp.w, 0.018, sp.d, 0x6f757a, steel)
    }
    // Top water-cannon sprinkler collar & chrome/brass nozzle dome
    b.block(sp.x, baseY + sp.h - 0.04, sp.z, sp.w + 0.03, 0.08, sp.d + 0.03, 0x454a50, steel)
    b.block(sp.x, baseY + sp.h + 0.08, sp.z, 0.16, 0.14, 0.16, silver, steel)
    b.block(sp.x, baseY + sp.h + 0.17, sp.z, 0.1, 0.06, 0.1, 0xc7a35a, steel)
  }

  // 2. O-Vision Rear Twin Illuminated Ad Sheets (H1.80 x W2.40 m x 2, facing South +Z)
  for (const [idx, sheet] of oVisionRearTwinSheets.entries()) {
    b.block(sheet.x, sheet.y, sheet.z - 0.036, sheet.w + 0.12, sheet.h + 0.12, 0.056, darkFrame, steel)
    b.block(sheet.x, sheet.y + sheet.h / 2 + 0.06, sheet.z - 0.004, sheet.w, 0.022, 0.03, 0xfff3d8, glow)
    b.wall(sheet.x, sheet.y, sheet.z, sheet.w, sheet.h, 0, oVisionRearAdMat(idx))
  }

  // 3. Champagne-Gold/Bronze Glass Curtain-Wall Entry to LUCUA 1100 2F West
  //    Visual envelope clamped cleanly under the North Gate podium ceiling soffit (y = 11.28, x <= -27.08)
  //    so the glowing rose-pink LUCUA 1100 sign sits prominently in the upper glass transom with zero overhang!
  const lw = lucua1100West2fEntry
  const vx0 = lw.x0 // -38.0
  const vx1 = -27.08
  const cx = (vx0 + vx1) / 2 // -32.54
  const spanW = vx1 - vx0 // 10.92
  const vh = 5.24 // y = 6.0 .. 11.24 (flush below y = 11.28 soffit)
  const baseY = lw.y // 6.0
  const frontZ = lw.z + lw.depth / 2 // -103.19

  // Recessed warm luxury boutique interior backdrop behind the glass curtain wall
  b.block(cx, baseY + vh / 2, lw.z - 0.28, spanW, vh, 0.16, 0x3b312a)
  b.wall(cx, baseY + vh / 2, lw.z - 0.17, spanW - 0.24, vh - 0.16, 0, lucua1100BoutiqueBackdropMat(spanW - 0.24, vh - 0.16))

  // Low-iron glazed curtain wall + champagne-gold vertical mullions & horizontal transoms
  b.block(cx, baseY + vh / 2, frontZ - 0.08, spanW - 0.16, vh - 0.14, 0.04, 0xc6dce2, clearGlass)
  const bays = 6
  for (let i = 0; i <= bays; i++) {
    const mx = vx0 + (spanW * i) / bays
    const major = i === 0 || i === bays || i === 2 || i === 4
    b.block(mx, baseY + vh / 2, frontZ - 0.04, major ? 0.14 : 0.08, vh, major ? 0.22 : 0.15, major ? champagne : bronze, steel)
  }
  for (const ty of [8.86, 11.16]) {
    b.block(cx, ty, frontZ - 0.03, spanW, 0.14, 0.22, champagne, steel)
  }

  // Signature glowing pure-white canopy lintel projecting over the 2F automatic glass doors (strictly inside [-38.0, -27.08])
  b.block(cx, 8.88, frontZ + 0.32, spanW, 0.28, 0.82, 0xf7f5ef)
  b.block(cx, 8.73, frontZ + 0.32, spanW - 0.36, 0.028, 0.64, 0xfff8e6, glow)

  // Automatic bronze-framed entrance sliding doors (center 2 bays)
  b.block(cx, 6.015, frontZ + 0.36, 3.7, 0.022, 0.88, 0x3c3937)
  for (const dx of [-0.94, 0.94]) {
    b.block(cx + dx, 7.38, frontZ + 0.01, 1.72, 2.66, 0.045, 0xa8ced6, clearGlass)
    b.block(cx + dx, 6.1, frontZ + 0.02, 1.72, 0.16, 0.06, bronze, steel)
    b.block(cx + dx - Math.sign(dx) * 0.72, 7.22, frontZ + 0.06, 0.045, 0.86, 0.055, champagne, steel)
  }
  // Glowing rose-pink LUCUA 1100 hero sign prominently in the upper glass transom (y = 10.08, cleanly below 11.28 soffit!)
  b.block(cx, 10.08, frontZ + 0.04, 5.92, 1.16, 0.09, bronze, steel)
  b.wall(cx, 10.08, frontZ + 0.102, 5.8, 1.06, 0, lucua1100HeroSignMat(5.8, 1.06))

  // Left freestanding bronze OSC / LUCUA 1100 2F directory pylon (true portrait signMaterial)
  const py = lw.directoryPylon
  b.block(py.x, baseY + py.h / 2, py.z, py.w, py.h, py.d, 0x2f2a27, steel)
  b.block(py.x, baseY + 0.12, py.z, py.w + 0.06, 0.24, py.d + 0.06, bronze, steel)
  b.block(py.x, baseY + py.h - 0.05, py.z, py.w + 0.04, 0.08, py.d + 0.04, champagne, steel)
  b.block(py.x, baseY + py.h - 0.12, py.z, py.w + 0.06, 0.03, py.d + 0.06, 0xfff3d8, glow)
  const pylonFace = lucua1100PylonMat()
  b.wall(py.x, baseY + 1.48, py.z + py.d / 2 + 0.022, 0.5, 1.56, 0, pylonFace)
  b.wall(py.x + py.w / 2 + 0.022, baseY + 1.48, py.z, 0.5, 1.56, pi / 2, pylonFace)

  b.finish(110)
  return g
}

// ── 6. 2F South Gate Concourse: Escalator #62, Hanging Signs, Terrazzo & Directory Piers ──

function sg2fDirectoryMat(id: string) {
  return signMaterial(
    `sg2f-directory-${id}`,
    0.78,
    1.56,
    (c, w, h) => {
      c.fillStyle = '#242120'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#c8aa74'
      c.fillRect(0, 0, w, 10)
      label(c, 'SOUTH GATE BLDG.', w * 0.5, h * 0.065, w * 0.082, '#e8d7b8', 720, 'center', w * 0.88)
      label(c, 'フロアガイド · Floor Guide', w * 0.5, h * 0.12, w * 0.068, '#ffffff', 760, 'center', w * 0.88)
      const rows = [
        ['5F', '時空の広場', 'Toki-no-Hiroba'],
        ['3F', 'JR連絡橋口・グランヴィア', 'Bridge Gate · Granvia'],
        ['2F', '大丸 2F・南ゲート連絡通路', 'Daimaru 2F · Skywalk'],
        ['1F', '南ゲート広場・水の時計', 'South Gate · Water Clock'],
        ['B1', '大丸食品・阪神・地下鉄', 'Daimaru Food · Subway'],
      ] as const
      for (const [i, [fl, jp, en]] of rows.entries()) {
        const ry = h * (0.23 + i * 0.145)
        c.fillStyle = '#47423e'
        c.fillRect(w * 0.06, ry - h * 0.052, w * 0.88, 2)
        drawFloorCircle(c, w * 0.16, ry, w * 0.18, fl, fl === '2F' ? '#ffd400' : '#c8aa74', '#1d1b1a')
        label(c, jp, w * 0.3, ry - h * 0.018, w * 0.068, '#ffffff', 720, 'left', w * 0.65)
        label(c, en, w * 0.3, ry + h * 0.028, w * 0.048, '#cfc9c0', 540, 'left', w * 0.65)
      }
      label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.955, w * 0.056, '#c8aa74', 660, 'center')
    },
    {
      pxPerMeter: 360,
      maxW: 320,
      maxH: 640,
      lit: true,
      name: `South Gate 2F directory pier ${id}`,
      theme: 'osc',
      texts: ['SOUTH GATE BLDG.', 'Floor Guide'],
      role: 'osc-directory',
    },
  )
}

function buildSouthGate2fAndEsc62(scene: T.Scene) {
  const g = new T.Group()
  g.name = '2F South Gate Concourse and Direct B1 Escalator'
  scene.add(g)
  const b = new Batch(g)

  // 1. Escalator #62 1F Side-Only Glass-and-Granite Pass-Through Enclosure (z in [100.8, 108.2])
  // Keep north & south throats 100% open so riders glide through unobstructed from B1 to 2F.
  const enc = escalator62Spec.groundEnclosure
  const hw = enc.w / 2 // 1.78
  const hd = enc.d / 2 // 3.70
  for (const sx of [-1, 1]) {
    b.block(enc.x + sx * (hw - 0.06), 0.44, enc.z, 0.12, 0.88, enc.d, granite)
    b.block(enc.x + sx * (hw - 0.05), 1.98, enc.z, 0.04, 2.2, enc.d - 0.14, 0xa8cad6, clearGlass)
    b.block(enc.x + sx * (hw - 0.06), 3.11, enc.z, 0.12, 0.12, enc.d, brushed, steel)
    for (const mz of [-hd + 0.06, -hd / 3, hd / 3, hd - 0.06]) {
      b.block(enc.x + sx * (hw - 0.06), 1.56, enc.z + mz, 0.11, 3.12, 0.11, brushed, steel)
    }
  }
  // Subtle bronze info plaque on the west 1F granite enclosure curb (never prints diagram #62)
  const escInfoMat = umedaFaceMaterial(
    {
      jp: '2F ↔ B1F 直通エスカレーター',
      en: 'Direct Escalator · 2F Concourse ↔ B1F',
      icons: ['escalatorDown'],
      align: 'center',
    },
    1.8,
    0.42,
    'osc',
    'Direct Escalator 1F enclosure plaque',
    false,
  )
  b.wall(enc.x - hw - 0.022, 0.56, enc.z, 1.8, 0.42, -pi / 2, escInfoMat)

  // 2. Escalator #62 Overhead Directional Signs on 2F (z = 118.6, clear of southGate.ts east-deck sign) and B1 (z = 94.0)
  umedaHangingSign(b, {
    x: escalator62Spec.x,
    y: 9.15,
    z: 118.6,
    w: 3.2,
    h: 0.62,
    rot: 0,
    ceilingY: 10.92,
    theme: 'osc',
    front: {
      jp: 'B1F 地下直通エスカレーター',
      en: 'Direct to B1F · Daimaru Food / Hanshin / Subway',
      floor: 'B1',
      badges: ['HS', 'M16'],
      icons: ['escalatorDown'],
      arrow: 'down',
    },
    back: {
      jp: '2F サウスゲート連絡通路・大丸 2F',
      en: '2F South Gate Concourse · Daimaru 2F',
      floor: '2F',
      arrow: 'up',
    },
    name: 'South Gate 2F direct B1 escalator sign',
  })

  umedaHangingSign(b, {
    x: escalator62Spec.x,
    y: -3.14,
    z: 94.0,
    w: 3.2,
    h: 0.58,
    rot: pi,
    ceilingY: -2.26,
    theme: 'osc',
    front: {
      jp: '2F サウスゲート連絡通路 直通',
      en: 'Direct to 2F South Gate · Daimaru / Bridge Gate',
      floor: '2F',
      badges: ['JR'],
      icons: ['escalatorUp'],
      arrow: 'up',
    },
    back: {
      jp: '阪神電車・地下鉄御堂筋線・大丸 B1',
      en: 'Hanshin · Midosuji Line · Daimaru B1',
      floor: 'B1',
      badges: ['HS', 'M16'],
      arrow: 'up',
    },
    name: 'South Gate B1 direct 2F escalator sign',
  })

  // 3. 2F South Gate North & South Corridor Hanging Directional Signs
  const sg2fSigns: {
    x: number
    z: number
    w: number
    front: { jp: string; en: string; badges?: ('JR' | 'HS' | 'HK' | 'M16')[]; icons?: ('elevator' | 'escalatorDown')[] }
    back: { jp: string; en: string; badges?: ('JR' | 'HS' | 'HK' | 'M16')[]; icons?: ('elevator' | 'escalatorDown')[] }
    name: string
  }[] = [
    {
      x: -12.0,
      z: 66.2,
      w: 3.4,
      front: { jp: 'ホテルグランヴィア大阪・西梅田方面', en: 'Hotel Granvia Osaka · West Umeda' },
      back: { jp: '3F 連絡橋口・大丸 2F・B1 直通', en: '3F Bridge Gate · Daimaru 2F · Direct B1', badges: ['JR'] },
      name: 'South Gate 2F north corridor west sign',
    },
    {
      x: 20.5,
      z: 66.2,
      w: 3.4,
      front: { jp: '3F 連絡橋口・1F 中央南口・グランヴィア', en: '3F Bridge Gate · 1F Central South · Granvia', badges: ['JR'] },
      back: { jp: '大丸梅田 2F・阪神百貨店・阪急方面', en: 'Daimaru 2F · Hanshin Dept. · Hankyu', badges: ['HS', 'HK'] },
      name: 'South Gate 2F north corridor center sign',
    },
    {
      x: 34.0,
      z: 66.2,
      w: 3.4,
      front: { jp: '3F 連絡橋口・JR大阪駅・時空の広場', en: '3F Bridge Gate · JR Osaka Sta. · 5F Plaza', badges: ['JR'] },
      back: { jp: '御堂筋歩道橋・阪急・阪神百貨店', en: 'Midosuji Skywalk · Hankyu / Hanshin', badges: ['HK', 'HS'] },
      name: 'South Gate 2F north corridor east sign',
    },
    {
      x: 18.0,
      z: 110.2,
      w: 3.6,
      front: { jp: 'ホテルグランヴィア・1F 中央南口', en: 'Hotel Granvia · 1F Central South Gate' },
      back: {
        jp: '南ゲート広場エレベーター・B1 直通エスカレーター',
        en: 'Plaza Lift · Direct B1 Escalator',
        badges: ['HS', 'M16'],
        icons: ['elevator', 'escalatorDown'],
      },
      name: 'South Gate 2F south promenade sign',
    },
  ]
  for (const s of sg2fSigns) {
    umedaHangingSign(b, {
      x: s.x,
      y: 9.24,
      z: s.z,
      w: s.w,
      h: 0.62,
      rot: pi / 2,
      ceilingY: 10.92,
      theme: 'osc',
      front: { ...s.front, floor: '2F', arrow: 'up' },
      back: { ...s.back, floor: '2F', arrow: 'up' },
      name: s.name,
    })
  }

  // 4. 2F South Gate Striped Terrazzo Floor Accents (y = 6.014, split cleanly around stairwells, piers, Lift U & #62)
  const terrazzo = stripedTerrazzoMaterial()
  const runners: [x: number, z: number, w: number, d: number][] = [
    [-13.8, 65.2, 8.4, 4.8], // North corridor west of Bridge Lift I (x in [-18.0, -9.6])
    [7.2, 65.2, 3.6, 4.8], // North corridor center bay between stairwells (x in [5.4, 9.0])
    [21.0, 65.2, 4.2, 4.8], // North corridor east of 1F->2F stair, west of sg2fNorthPier (x in [18.9, 23.1])
    [35.2, 65.2, 17.6, 4.8], // North corridor east of sg2fNorthPier (x in [26.4, 44.0])
    [16.0, 110.0, 19.2, 5.8], // South promenade west of Lift U (x in [6.4, 25.6])
    [49.2, 110.0, 8.0, 5.8], // South promenade east of #62 (x in [45.2, 53.2])
  ]
  for (const [rx, rz, rw, rd] of runners) {
    b.block(rx, 6.014, rz, rw, rd, 1, 0xffffff, terrazzo, 0, -pi / 2, 0, plane)
  }

  // 5. 2F South Gate Granite Directory Piers (sg2fNorthPier & sg2fSouthPier)
  for (const pier of southGate2fDirectoryPiers) {
    b.block(pier.x, pier.y + pier.h / 2, pier.z, pier.w, pier.h, pier.d, granite)
    b.block(pier.x, pier.y + 0.15, pier.z, pier.w + 0.06, 0.26, pier.d + 0.06, darkFrame, steel)
    b.block(pier.x, pier.y + pier.h - 0.11, pier.z, pier.w + 0.08, 0.18, pier.d + 0.08, darkFrame, steel)
    b.block(pier.x, pier.y + pier.h - 0.23, pier.z, pier.w + 0.06, 0.032, pier.d + 0.06, 0xfff3d8, glow)
    const dirMat = sg2fDirectoryMat(pier.id)
    for (const s of [-1, 1]) {
      b.block(pier.x + s * (pier.w / 2 + 0.018), pier.y + 1.56, pier.z, 0.036, 1.64, 0.84, darkFrame, steel)
      b.wall(pier.x + s * (pier.w / 2 + 0.042), pier.y + 1.56, pier.z, 0.78, 1.56, (s * pi) / 2, dirMat)
    }
  }

  b.finish(125)
  return g
}

// B1 architectural ribbed soffit & downlights cleanly surrounding Escalator #62's B1 well
function buildEsc62B1Ceiling(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'Escalator 62 B1 Landing Ceiling'
  scene.add(g)
  const b = new Batch(g)
  const lb = escalator62Spec.b1Lobby
  const wellX0 = escalator62Spec.x - 1.84
  const wellX1 = escalator62Spec.x + 1.84
  const wellZ0 = escalator62Spec.fromZ - 0.35
  const cy = -2.24

  const panels: [number, number, number, number][] = [
    [lb.x0, lb.z0, wellX0, lb.z1], // West approach hall meeting Diagonal Corridor
    [wellX1, lb.z0, lb.x1, lb.z1], // East margin
    [wellX0, lb.z0, wellX1, wellZ0], // North landing throat
  ]
  for (const [x0, z0, x1, z1] of panels) {
    const pw = x1 - x0
    const pd = z1 - z0
    if (pw <= 0.05 || pd <= 0.05) continue
    b.block((x0 + x1) / 2, cy, (z0 + z1) / 2, pw, 0.14, pd, 0xe7e4dd)
  }
  // Brushed aluminum escalator-well fascia surround (Y+ = -2.20, Y- = -2.40: cleanly offset from ceiling [-2.31, -2.17])
  b.block(wellX0, cy - 0.06, (wellZ0 + lb.z1) / 2, 0.1, 0.2, lb.z1 - wellZ0, brushed, steel)
  b.block(wellX1, cy - 0.06, (wellZ0 + lb.z1) / 2, 0.1, 0.2, lb.z1 - wellZ0, brushed, steel)
  b.block(escalator62Spec.x, cy - 0.06, wellZ0, wellX1 - wellX0, 0.2, 0.1, brushed, steel)
  // Recessed LED downlights & warm linear light bar across B1 approach
  b.block(36.8, cy - 0.085, 95.5, 0.18, 0.036, 13.4, 0xfff5de, glow)
  for (const lx of [40.8, 42.8]) {
    for (const lz of [89.4, 92.2]) {
      b.block(lx, cy - 0.095, lz, 0.24, 0.03, 0.24, darkFrame, steel)
      b.block(lx, cy - 0.115, lz, 0.17, 0.018, 0.17, 0xfff5de, glow)
    }
  }
  b.finish(80)
  return g
}

// 2025-03-10 renovated Menya Osaka upper light-timber slat valance + rounded
// white-wood うどん・そば header sign mounted flush on stand #5's upper front face
// (keeps midoCases.ts / jrStands.ts strictly inside their tested booth envelopes).
function menya2025FasciaMat(worldW: number, worldH: number) {
  return signMaterial(
    'menya-osaka-2025-wood-header',
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#fcf8ee'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#c8a678'
      c.lineWidth = 6
      c.strokeRect(4, 4, w - 8, h - 8)
      for (let x = 18; x < w - 18; x += 18) {
        c.fillStyle = '#b993621a'
        c.fillRect(x, 8, 2, h - 16)
      }
      for (const [sx, sy, txt] of [
        [w * 0.065, h * 0.16, '麺家'],
        [w * 0.85, h * 0.22, '大阪'],
      ] as const) {
        const bw = h * 0.58
        c.fillStyle = '#b8321b'
        c.beginPath()
        c.roundRect(sx, sy, bw, bw, 8)
        c.fill()
        c.strokeStyle = '#f8e6cb'
        c.lineWidth = 3
        c.strokeRect(sx + 5, sy + 5, bw - 10, bw - 10)
        label(c, txt, sx + bw / 2, sy + bw / 2, bw * 0.46, '#fff9ee', 760, 'center', bw * 0.86)
      }
      label(c, 'うどん・そば', w * 0.5, h * 0.42, h * 0.52, '#2d1f1a', 820, 'center', w * 0.58)
      label(c, 'SANUKI UDON  ·  SOBA  ·  MENYA OSAKA', w * 0.5, h * 0.82, h * 0.14, '#7a593c', 650, 'center', w * 0.58)
    },
    {
      pxPerMeter: 260,
      maxW: 1152,
      maxH: 192,
      lit: true,
      name: 'Menya Osaka 2025 wooden header sign',
      theme: 'oscLight',
      texts: ['うどん・そば', '麺家', '大阪', 'MENYA OSAKA'],
      role: 'retail-fascia',
    },
  )
}

function buildMenya2025Valance(parent: T.Group) {
  const c = menyaOsakaCutSpec.center
  const g = new T.Group()
  g.name = 'Menya Osaka 2025 timber valance'
  g.position.set(c.x, 0, c.z)
  g.rotation.y = c.yaw
  parent.add(g)
  const b = new Batch(g)
  const w = c.width - 0.18
  const hinoki = 0xdec299
  const paleOak = 0xd3af80
  // Sits cleanly proud of jrStands.ts stand #5's fascia (z = -0.018) at local z = +0.02..+0.075
  b.block(0, 2.74, 0.022, w, 0.78, 0.032, 0xf4ecde)
  const slats = Math.floor((w - 0.24) / 0.13)
  for (let i = 0; i <= slats; i++) {
    const sx = -w / 2 + 0.12 + ((w - 0.24) * i) / slats
    b.block(sx, 2.74, 0.044, 0.054, 0.76, 0.028, i % 2 ? hinoki : paleOak)
  }
  b.block(0, 3.125, 0.036, w, 0.034, 0.056, 0x3b312a, steel)
  b.block(0, 2.35, 0.036, w, 0.034, 0.056, 0x3b312a, steel)
  b.block(0, 2.326, 0.03, w - 0.36, 0.018, 0.036, 0xffefd0, glow)
  // Rounded white-wood うどん・そば header plaque proud of the timber slats
  b.block(0, 2.74, 0.062, 4.18, 0.68, 0.022, 0xc7a374)
  b.wall(0, 2.74, 0.082, 4.1, 0.64, 0, menya2025FasciaMat(4.1, 0.64))
  b.finish(85)
}

// ── Main Entrypoint ──

export function midoSouthDetailsArt(scene: T.Scene) {
  // 1. Midosuji Paid Hall facilities + Menya 2025 timber valance + checkered floor tile extension
  const midoPaidGroup = new T.Group()
  midoPaidGroup.name = 'Midosuji Paid Hall Details'
  scene.add(midoPaidGroup)
  for (const f of midoPaidFacilities) drawWallFacility(midoPaidGroup, f)
  buildMenya2025Valance(midoPaidGroup)
  const tileBatch = new Batch(midoPaidGroup)
  const checker = checkeredTileMaterial()
  // Midosuji Gate paid throat (x in [97.6, 105.6], z in [-14.0, 0.4]) & South Gate paid throat (x in [77.6, 86.4], z in [38.2, 44.0])
  tileBatch.block(101.6, 0.014, -6.8, 8.0, 14.4, 1, 0xffffff, checker, 0, -pi / 2, 0, plane)
  tileBatch.block(82.0, 0.014, 41.1, 8.8, 5.8, 1, 0xffffff, checker, 0, -pi / 2, 0, plane)
  tileBatch.finish(95)

  // 2. Outside Midosuji South Exit: Manneken Belgian Waffle Counter
  const mannekenGroup = buildManneken(scene)

  // 3. South Gate Plaza Big Sheet, AED, Granvia 1F Lockers & Osaka 1st-5th Gen History Gallery
  const southGatePlazaGroup = buildSouthGatePlaza(scene)

  // 4. 2026 Face-Recognition Gates (Bridge Gate #7 & Umekita Gate #5)
  const updateFaceGates = buildFaceRecognitionGates(scene)

  // 5. 2F Atrium Sprinkler Piers, O-Vision Rear Twin Sheets & LUCUA 1100 2F West Entry
  const atrium2fGroup = buildAtriumDetails(scene)

  // 6. 2F South Gate Concourse, Escalator #62 Enclosure/Signs, Terrazzo & Directory Piers + B1 Ceiling
  const southGate2fGroup = buildSouthGate2fAndEsc62(scene)
  const esc62B1Ceil = buildEsc62B1Ceiling(scene)

  // 7. 1F North Hall West Wayfinding Signs
  const northHallSignsGroup = new T.Group()
  northHallSignsGroup.name = '1F North Hall West Wayfinding Signs'
  scene.add(northHallSignsGroup)
  const nhb = new Batch(northHallSignsGroup)
  northHallWestSigns(nhb)
  nhb.finish(95)

  return (p: Pos) => {
    midoPaidGroup.visible = p.y >= -2 && p.y <= 8 && p.x > 25 && p.x < 145 && p.z > -82 && p.z < 75
    mannekenGroup.visible = p.y >= -2 && p.y <= 8 && Math.hypot(p.x - mannekenCounter.x, p.z - mannekenCounter.z) < 95
    southGatePlazaGroup.visible = p.y >= -2 && p.y <= 10 && p.x > -88 && p.x < 135 && p.z > 18 && p.z < 155
    updateFaceGates(p)
    atrium2fGroup.visible = p.y >= 1 && p.y <= 24 && p.x > -72 && p.x < 45 && p.z > -135 && p.z < -42
    southGate2fGroup.visible = p.y >= -10 && p.y <= 16 && p.x > -42 && p.x < 92 && p.z > 32 && p.z < 150
    esc62B1Ceil.visible = p.y >= -10 && p.y < 1 && Math.hypot(p.x - escalator62Spec.x, p.z - 96) < 82
    northHallSignsGroup.visible = p.y >= -2 && p.y <= 8 && p.x > -215 && p.x < -25 && p.z > -108 && p.z < -25
  }
}
