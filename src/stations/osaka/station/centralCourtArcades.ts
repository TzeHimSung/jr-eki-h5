import * as T from 'three'
import { Batch, canvas, contact, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import {
  hangingLightbox,
  signMaterial,
  umedaFaceMaterial,
  umedaHangingSign,
} from '../signage/index.ts'
import {
  COURT_BOUNDS,
  EAST_PASSAGE_BOUNDS,
  INTERIOR_CEILING_Y,
  INTERIOR_FLOOR_Y,
  courtTenants,
  eastPassagePanels,
  souvenirIslands,
  type CourtTenantSpec,
} from './centralServiceLayout.ts'

const pi = Math.PI
const charcoal = 0x2a2c31
const walnut = 0x3b2a22
const oak = 0xaa7f52
const warmCream = 0xeee7da
const silver = 0xc5cacd
const goldTrim = 0xc5a468
const downlightGeo = new T.CylinderGeometry(0.5, 0.5, 1, 14)

const stoneMat = new T.MeshStandardMaterial({
  roughness: 0.52,
  metalness: 0.08,
  emissive: 0x38322a,
  emissiveIntensity: 0.24,
})

const clearGlass = new T.MeshStandardMaterial({
  color: 0xa8c8d0,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  metalness: 0.38,
  roughness: 0.12,
})

function warmGlossTileMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#ece4d6'
    c.fillRect(0, 0, 512, 512)
    // Subtle warm marble veining & crisp tile grid (1f_entree_marche_souvenir_islands_2026.webp)
    c.fillStyle = '#e5dccb'
    c.fillRect(0, 0, 256, 256)
    c.fillRect(256, 256, 256, 256)
    c.strokeStyle = '#c8bfb0'
    c.lineWidth = 3
    for (let k = 0; k <= 512; k += 128) {
      c.beginPath()
      c.moveTo(k, 0)
      c.lineTo(k, 512)
      c.moveTo(0, k)
      c.lineTo(512, k)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({ map, roughness: 0.22, metalness: 0.1 })
}

function eastPassageFloorMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#dbd7ce'
    c.fillRect(0, 0, 512, 512)
    // Dark architectural runner border accents on edges
    c.fillStyle = '#33363c'
    c.fillRect(22, 0, 18, 512)
    c.fillRect(472, 0, 18, 512)
    c.strokeStyle = '#b4b0a7'
    c.lineWidth = 2.5
    for (let y = 0; y <= 512; y += 128) {
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(512, y)
      c.stroke()
    }
    for (let x = 64; x < 512; x += 128) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x, 512)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({ map, roughness: 0.34, metalness: 0.08 })
}

function cofferedCeilingMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#f4f0e8'
    c.fillRect(0, 0, 512, 512)
    // Gold-trimmed architectural ceiling coffers (1f_entree_marche_souvenir_islands_2026.webp)
    c.strokeStyle = '#c4a66a'
    c.lineWidth = 8
    c.strokeRect(24, 24, 464, 464)
    c.strokeStyle = '#dcd4c4'
    c.lineWidth = 4
    c.strokeRect(48, 48, 416, 416)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.48,
    metalness: 0.12,
    emissive: 0x3b362e,
    emissiveIntensity: 0.28,
  })
}

function drawFloorPlane(
  group: T.Group,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mat: T.Material,
  name: string,
) {
  const mesh = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat)
  mesh.name = name
  mesh.rotation.x = -pi / 2
  mesh.position.set((x0 + x1) / 2, INTERIOR_FLOOR_Y, (z0 + z1) / 2)
  mesh.receiveShadow = true
  group.add(mesh)
}

function entreeWavyFascia(key: string, worldW: number, worldH: number, title = 'Entrée Marché') {
  return signMaterial(
    `entree-wavy-${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      // Sculptural horizontal silver-grey wavy metallic relief backdrop (1f_entree_marche_osaka_facade_2026.webp)
      const bg = c.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, '#cfd2d6')
      bg.addColorStop(0.5, '#e5e7ea')
      bg.addColorStop(1, '#bcc0c5')
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      for (let row = 0; row < 12; row++) {
        const y0 = (row / 12) * h
        c.strokeStyle = row % 2 === 0 ? 'rgba(255,255,255,0.62)' : 'rgba(110,115,122,0.34)'
        c.lineWidth = Math.max(2, h * 0.025)
        c.beginPath()
        for (let x = 0; x <= w; x += 18) {
          const wy = y0 + Math.sin(x * 0.035 + row * 0.9) * (h * 0.022)
          if (x === 0) c.moveTo(x, wy)
          else c.lineTo(x, wy)
        }
        c.stroke()
      }
      // Black OSAKA emblem square + brushed dark serif "Entrée Marché / アントレ マルシェ"
      const box = h * 0.52
      const bx = w * 0.14
      const by = (h - box) * 0.44
      c.fillStyle = '#181a1e'
      c.fillRect(bx, by, box, box)
      label(c, 'OSAKA', bx + box / 2, by + box * 0.52, box * 0.25, '#f2f3f5', 700, 'center', box * 0.88)
      c.font = `600 ${Math.round(h * 0.44)}px Georgia, serif`
      c.fillStyle = '#1a1c20'
      c.textAlign = 'left'
      c.textBaseline = 'middle'
      c.fillText(title, bx + box + w * 0.025, h * 0.44, w * 0.66)
      label(c, 'アントレ マルシェ 大阪店', w * 0.54, h * 0.81, h * 0.18, '#26292e', 700, 'center', w * 0.6)
    },
    {
      pxPerMeter: 220,
      maxW: 1536,
      maxH: 384,
      lit: true,
      name: `Entree Marche wavy fascia ${key}`,
      theme: 'jrWhite',
      texts: ['OSAKA', title, 'アントレ マルシェ 大阪店'],
      role: 'fascia',
    },
  )
}

function omiyageSevenHeader(key: string, worldW: number, worldH: number) {
  return signMaterial(
    `omiyage-711-${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, w, h)
      // Classic 7-ELEVEN Heart-in orange / green / red accent stripe at bottom
      const barH = Math.max(5, h * 0.1)
      c.fillStyle = '#f2781e'
      c.fillRect(0, h - barH, w * 0.34, barH)
      c.fillStyle = '#0c8248'
      c.fillRect(w * 0.34, h - barH, w * 0.33, barH)
      c.fillStyle = '#d9222a'
      c.fillRect(w * 0.67, h - barH, w * 0.33, barH)
      label(c, 'おみやげ', w * 0.24, h * 0.46, h * 0.54, '#cc2c42', 820, 'center', w * 0.36)
      label(c, '7-ELEVEN', w * 0.6, h * 0.46, h * 0.54, '#0c8248', 880, 'center', w * 0.38)
      label(c, 'Heart-in', w * 0.88, h * 0.48, h * 0.3, '#e8681c', 760, 'center', w * 0.2)
    },
    {
      pxPerMeter: 260,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: `Omiyage 7-Eleven portal ${key}`,
      theme: 'jrWhite',
      texts: ['おみやげ', '7-ELEVEN', 'Heart-in'],
      role: 'fascia',
    },
  )
}

function souvenirPoster(key: string, titleJp: string, subEn: string, bgTop: string, bgBot: string, badge: string) {
  return signMaterial(
    `em-poster-${key}`,
    1.16,
    1.62,
    (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, bgTop)
      g.addColorStop(1, bgBot)
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = 'rgba(255,255,255,0.92)'
      c.beginPath()
      c.roundRect(w * 0.14, h * 0.08, w * 0.72, h * 0.14, 12)
      c.fill()
      label(c, badge, w * 0.5, h * 0.15, h * 0.075, '#b8252e', 800, 'center', w * 0.66)
      // Stylized illustrated souvenir box circle
      c.fillStyle = '#fff9ec'
      c.beginPath()
      c.arc(w * 0.5, h * 0.48, w * 0.31, 0, pi * 2)
      c.fill()
      c.fillStyle = '#d98a38'
      c.beginPath()
      c.arc(w * 0.5, h * 0.48, w * 0.22, 0, pi * 2)
      c.fill()
      label(c, titleJp, w * 0.5, h * 0.78, h * 0.095, '#ffffff', 820, 'center', w * 0.88)
      label(c, subEn, w * 0.5, h * 0.89, h * 0.055, '#ffeec8', 600, 'center', w * 0.88)
    },
    { pxPerMeter: 240, lit: true, name: `Entree Marche poster ${key}`, theme: 'jrWhite', role: 'poster' },
  )
}

function buildTenantShop(b: Batch, t: CourtTenantSpec) {
  const w = t.x1 - t.x0
  const d = t.z1 - t.z0
  const cx = (t.x0 + t.x1) / 2
  const cz = (t.z0 + t.z1) / 2
  const is551 = t.id === 'horai551'
  const isDeli = t.id === 'deliCafeCentral'
  const isOpaque = t.id === 'opaqueClip'

  // Structural tenant shell inset 0.06 m so exterior showcases & fascias fit strictly inside collision rect
  const shellColor = is551 ? 0xf7f5f2 : isDeli ? 0x3a251c : isOpaque ? 0xf3efe7 : 0xede4d8
  b.block(cx, 1.54, cz, w - 0.14, 3.08, d - 0.14, shellColor, stoneMat)
  b.block(cx, 3.58, cz, w - 0.04, 1.0, d - 0.04, is551 ? 0xc81d25 : isDeli ? 0x35221a : 0x2d2c2e, steel)
  b.block(cx, 4.16, cz, w - 0.04, 0.2, d - 0.04, charcoal, steel)
  contact(b, cx, 0, cz, w + 0.25, d + 0.25)

  const fasciaMat = (faceTag: string, fw: number, fh: number) =>
    signMaterial(
      `cc-tenant-${t.id}-${faceTag}`,
      fw,
      fh,
      (c, cw, ch) => {
        c.fillStyle = t.brandColor
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = t.accentColor
        c.fillRect(0, ch - Math.max(6, ch * 0.09), cw, Math.max(6, ch * 0.09))
        const darkBg = is551 || isDeli
        const fg = darkBg ? '#ffffff' : '#262320'
        const subFg = darkBg ? '#ffe8cf' : '#6b5b4a'
        if (is551) {
          c.fillStyle = '#ffffff'
          c.fillRect(cw * 0.04, ch * 0.14, cw * 0.24, ch * 0.68)
          label(c, '551', cw * 0.16, ch * 0.48, ch * 0.56, '#c81d25', 900, 'center', cw * 0.22)
          label(c, '蓬莱  HORAI', cw * 0.58, ch * 0.38, ch * 0.42, '#ffffff', 860, 'center', cw * 0.64)
          label(c, 'チルド専門売店  ·  Chilled Takeaway', cw * 0.58, ch * 0.76, ch * 0.21, '#ffe6e6', 640, 'center', cw * 0.64)
        } else {
          label(c, t.jp, cw * 0.5, ch * 0.38, ch * 0.42, fg, 800, 'center', cw * 0.9)
          label(c, t.en, cw * 0.5, ch * 0.76, ch * 0.22, subFg, 580, 'center', cw * 0.9)
        }
      },
      { pxPerMeter: 240, maxW: 1280, maxH: 320, lit: true, name: `Central Court ${t.id} ${faceTag}`, theme: 'jrDark', role: 'fascia' },
    )

  const showcaseMat = (faceTag: string, sw: number, sh: number) =>
    signMaterial(
      `cc-win-${t.id}-${faceTag}`,
      sw,
      sh,
      (c, cw, ch) => {
        if (is551) {
          // Bright chilled showcase filled with red & white 551 pork bun & shumai boxes
          c.fillStyle = '#f8f8f6'
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#c81d25'
          c.fillRect(0, 0, cw, ch * 0.18)
          label(c, 'お持ち帰り専用  チルド豚まん・焼売・餃子', cw * 0.5, ch * 0.09, ch * 0.08, '#ffffff', 780, 'center', cw * 0.92)
          for (let row = 0; row < 3; row++) {
            const ry = ch * (0.28 + row * 0.22)
            c.fillStyle = '#cfd4d8'
            c.fillRect(cw * 0.04, ry + ch * 0.14, cw * 0.92, 6)
            for (let col = 0; col < 6; col++) {
              const bx = cw * (0.07 + col * 0.15)
              c.fillStyle = (row + col) % 2 === 0 ? '#c81d25' : '#ffffff'
              c.fillRect(bx, ry, cw * 0.12, ch * 0.13)
              c.strokeStyle = '#c81d25'
              c.lineWidth = 3
              c.strokeRect(bx, ry, cw * 0.12, ch * 0.13)
              label(c, '551', bx + cw * 0.06, ry + ch * 0.065, ch * 0.065, (row + col) % 2 === 0 ? '#ffffff' : '#c81d25', 860, 'center')
            }
          }
          c.fillStyle = '#d9d4cc'
          c.fillRect(0, ch * 0.88, cw, ch * 0.12)
        } else if (isDeli) {
          // Warm golden bakery pastry & espresso showcase
          const g = c.createLinearGradient(0, 0, 0, ch)
          g.addColorStop(0, '#5a3927')
          g.addColorStop(0.45, '#b8834c')
          g.addColorStop(1, '#3a241b')
          c.fillStyle = g
          c.fillRect(0, 0, cw, ch)
          c.fillStyle = '#ffe5b0'
          c.fillRect(cw * 0.04, ch * 0.1, cw * 0.92, 6)
          for (let row = 0; row < 3; row++) {
            const ry = ch * (0.26 + row * 0.2)
            c.fillStyle = '#5c3c28'
            c.fillRect(cw * 0.06, ry + ch * 0.1, cw * 0.88, 8)
            for (let col = 0; col < 7; col++) {
              c.fillStyle = ['#e6b668', '#c87e3c', '#f2d294', '#9e5428'][col % 4]
              c.beginPath()
              c.ellipse(cw * (0.12 + col * 0.125), ry + ch * 0.06, cw * 0.042, ch * 0.042, 0, 0, pi * 2)
              c.fill()
            }
          }
          label(c, 'Fresh Baked Bread & Specialty Coffee', cw * 0.5, ch * 0.9, ch * 0.075, '#fff0d0', 700, 'center', cw * 0.9)
        } else {
          // Chic warm-lit boutique window (OPAQUE.CLIP or La Palette)
          const g = c.createLinearGradient(0, 0, 0, ch)
          g.addColorStop(0, isOpaque ? '#f6f1e8' : '#efe5d8')
          g.addColorStop(0.7, isOpaque ? '#e2d7c6' : '#d6c4ae')
          g.addColorStop(1, '#7a6856')
          c.fillStyle = g
          c.fillRect(0, 0, cw, ch)
          // Illuminated boutique garment / handbag racks
          c.fillStyle = '#b39562'
          c.fillRect(cw * 0.08, ch * 0.24, cw * 0.84, 5)
          const items = isOpaque ? ['#2c323d', '#dfd6c8', '#8c4b4e', '#4c5c52', '#c8b294'] : ['#5c3b28', '#c8a67a', '#26282c', '#9c4c48', '#e6dcd0']
          for (let k = 0; k < 5; k++) {
            c.fillStyle = items[k]
            c.fillRect(cw * (0.12 + k * 0.16), ch * 0.26, cw * 0.11, isOpaque ? ch * 0.44 : ch * 0.22)
          }
          c.fillStyle = '#38322c'
          c.fillRect(0, ch * 0.82, cw, ch * 0.18)
          label(c, `${t.jp}  ·  ${t.en}`, cw * 0.5, ch * 0.91, ch * 0.072, '#f5efe6', 680, 'center', cw * 0.92)
        }
      },
      { pxPerMeter: 200, maxW: 1024, maxH: 640, lit: true, name: `Central Court showcase ${t.id} ${faceTag}`, theme: 'jrWhite', role: 'window' },
    )

  for (const face of t.faces) {
    const isNS = face === 'N' || face === 'S'
    const faceLen = isNS ? w : d
    const signW = Math.max(2.2, faceLen - 0.36)
    const winW = Math.max(2.0, faceLen - 0.56)
    const rot = face === 'S' ? 0 : face === 'N' ? pi : face === 'E' ? pi / 2 : -pi / 2
    const ox = face === 'E' ? w / 2 : face === 'W' ? -w / 2 : 0
    const oz = face === 'S' ? d / 2 : face === 'N' ? -d / 2 : 0
    const nx = face === 'E' ? 1 : face === 'W' ? -1 : 0
    const nz = face === 'S' ? 1 : face === 'N' ? -1 : 0

    b.wall(cx + ox + nx * 0.015, 3.56, cz + oz + nz * 0.015, signW, 0.74, rot, fasciaMat(face, signW, 0.74))
    b.wall(cx + ox - nx * 0.03, 1.56, cz + oz - nz * 0.03, winW, 2.24, rot, showcaseMat(face, winW, 2.24))
    // Crisp stainless/bronze showcase counter ledge & upper glow bar
    b.block(
      cx + ox - nx * 0.02,
      2.74,
      cz + oz - nz * 0.02,
      isNS ? winW + 0.1 : 0.08,
      0.06,
      isNS ? 0.08 : winW + 0.1,
      0xffe9c2,
      glow,
    )
    if (is551) {
      // Stainless refrigerated counter shelf projection strictly within collision footprint
      b.block(
        cx + ox - nx * 0.04,
        0.92,
        cz + oz - nz * 0.04,
        isNS ? winW : 0.12,
        0.07,
        isNS ? 0.12 : winW,
        silver,
        steel,
      )
    }
  }
}

function buildCentralCourt(parent: T.Group) {
  const g = new T.Group()
  g.name = 'JR Central Court & Entree Marche Osaka 1F'
  parent.add(g)
  const b = new Batch(g)

  // ── 1. Glossy Warm Cream Stone Floor + Stainless Threshold Strips ──
  drawFloorPlane(
    g,
    COURT_BOUNDS.x0 + 0.1,
    COURT_BOUNDS.x1 - 0.1,
    COURT_BOUNDS.z0 + 0.1,
    COURT_BOUNDS.z1 - 0.1,
    warmGlossTileMaterial(12, 8.5),
    'Entree Marche Warm Stone Floor',
  )
  for (const [x, z, w, d] of [
    [10.18, 12.9, 0.18, 4.6],
    [10.18, 19.8, 0.18, 6.0],
    [22.0, 9.18, 5.6, 0.18],
    [33.4, 9.18, 4.4, 0.18],
    [22.0, 33.82, 5.6, 0.18],
    [33.4, 33.82, 4.4, 0.18],
    [45.82, 19.4, 0.18, 7.6],
  ]) {
    b.block(x, 0.018, z, w, 0.018, d, silver, steel)
  }

  // ── 2. Gold-Trimmed Coffered White Ceiling (y = 4.20) + Warm Downlights + Perimeter Plenum Seal ──
  const cw = COURT_BOUNDS.x1 - COURT_BOUNDS.x0
  const cd = COURT_BOUNDS.z1 - COURT_BOUNDS.z0
  const ccx = (COURT_BOUNDS.x0 + COURT_BOUNDS.x1) / 2
  const ccz = (COURT_BOUNDS.z0 + COURT_BOUNDS.z1) / 2
  b.block(ccx, INTERIOR_CEILING_Y + 0.05, ccz, cw, 0.1, cd, 0xf4f0e8, cofferedCeilingMaterial(12, 8))
  // Recessed warm downlights across open retail aisles & Central Court Galleria
  for (let x = 12.0; x <= 44.0; x += 3.2) {
    for (let z = 11.2; z <= 32.0; z += 3.2) {
      if (x >= 35.6 && (z <= 15.6 || z >= 23.2)) continue
      b.block(x, INTERIOR_CEILING_Y - 0.018, z, 0.24, 0.03, 0.24, goldTrim, steel, 0, 0, 0, downlightGeo)
      b.block(x, INTERIOR_CEILING_Y - 0.036, z, 0.18, 0.016, 0.18, 0xfff7e2, glow, 0, 0, 0, downlightGeo)
    }
  }
  // Upper perimeter bulkheads closing cleanly from y=3.02..4.30 around entire Central Court
  for (const [bx, bz, w, d] of [
    [10.24, ccz, 0.44, cd],
    [45.76, ccz, 0.44, cd],
    [ccx, 9.24, cw, 0.44],
    [ccx, 33.76, cw, 0.44],
  ]) {
    b.block(bx, 3.66, bz, w, 1.28, d, charcoal, steel)
    b.block(bx, 3.01, bz, w > d ? w - 0.8 : 0.08, 0.03, w > d ? 0.08 : d - 0.8, 0xffecc6, glow)
  }

  // ── 3. Entree Marche Wavy Metallic Fascias & Backlit "おみやげ 7-ELEVEN" Portal Headers ──
  // West Facade (facing Central N-S Concourse, x = 9.99)
  b.wall(9.99, 3.56, 19.8, 12.6, 0.98, -pi / 2, entreeWavyFascia('west-main', 12.6, 0.98))
  b.wall(9.99, 3.56, 29.8, 7.2, 0.98, -pi / 2, entreeWavyFascia('west-south', 7.2, 0.98))
  // Lower white backlit "おみやげ 7-ELEVEN Heart-in" headers over both West open portals
  b.block(10.22, 2.74, 19.8, 0.36, 0.56, 6.0, 0xf8f9fa)
  b.wall(10.01, 2.74, 19.8, 5.8, 0.48, -pi / 2, omiyageSevenHeader('west-grand', 5.8, 0.48))
  b.block(10.22, 2.74, 12.9, 0.36, 0.56, 4.6, 0xf8f9fa)
  b.wall(10.01, 2.74, 12.9, 4.4, 0.48, -pi / 2, omiyageSevenHeader('west-nw', 4.4, 0.48))

  // North Facade (facing 22 m Central E-W Concourse, z = 8.99)
  b.wall(20.6, 3.56, 8.99, 18.8, 0.98, pi, entreeWavyFascia('north-em', 18.8, 0.98))
  b.block(22.0, 2.74, 9.22, 5.6, 0.56, 0.36, 0xf8f9fa)
  b.wall(22.0, 2.74, 9.01, 5.4, 0.48, pi, omiyageSevenHeader('north-em', 5.4, 0.48))
  // North Central Court Galleria Header (x∈[31.2, 35.6])
  b.wall(
    33.4,
    3.56,
    8.99,
    4.2,
    0.88,
    pi,
    umedaFaceMaterial(
      { jp: 'セントラルコート', en: 'Central Court · 551 / Shops', align: 'center' },
      4.2,
      0.88,
      'osc',
      'North Central Court Galleria header',
    ),
  )

  // South Facade (facing South Passage, z = 34.01)
  b.wall(20.6, 3.56, 34.01, 18.8, 0.98, 0, entreeWavyFascia('south-em', 18.8, 0.98))
  b.block(22.0, 2.74, 33.78, 5.6, 0.56, 0.36, 0xf8f9fa)
  b.wall(22.0, 2.74, 33.99, 5.4, 0.48, 0, omiyageSevenHeader('south-em', 5.4, 0.48))
  b.wall(
    33.4,
    3.56,
    34.01,
    4.2,
    0.88,
    0,
    umedaFaceMaterial(
      { jp: 'セントラルコート', en: 'Central Court · Souvenirs & Cafe', align: 'center' },
      4.2,
      0.88,
      'osc',
      'South Central Court Galleria header',
    ),
  )

  // East Central Court Grand Walk-Through Portal Header (x = 46.01, z∈[15.6, 23.2])
  b.wall(
    46.01,
    3.56,
    19.4,
    7.2,
    0.92,
    pi / 2,
    umedaFaceMaterial(
      { jp: 'セントラルコート · アントレマルシェ大阪', en: 'Central Court · Entree Marche Osaka', align: 'center' },
      7.2,
      0.92,
      'osc',
      'East Central Court portal header',
    ),
  )

  // ── 4. West Poster Pillars, Glazed Perimeter Walls & Refrigerated Chiller Walls ──
  // NW corner pier & walnut poster pillar #1
  b.block(10.36, 1.54, 9.8, 0.68, 3.08, 1.56, walnut)
  b.block(10.36, 1.54, 16.0, 0.68, 3.08, 1.56, walnut)
  b.wall(
    9.99,
    1.62,
    16.0,
    1.16,
    1.62,
    -pi / 2,
    souvenirPoster('hanarang', '大阪 花ラング', 'Osaka Flower Langue', '#d45a3b', '#7a2520', '大阪限定'),
  )
  // West Chiller Backing Wall (ccWallW_chiller: x∈[10.0, 11.2], z∈[22.8, 33.8])
  b.block(10.6, 1.54, 28.3, 1.16, 3.08, 10.96, walnut)
  // Exterior West side: poster #2 (z=23.5), clean walnut backing behind existing lockers (z∈[24.2,29.0]), SW souvenir window (z∈[29.4,33.2])
  b.wall(
    9.99,
    1.62,
    23.5,
    1.16,
    1.62,
    -pi / 2,
    souvenirPoster('takoyaki', '関西限定スイーツ', 'Kansai Gift Collection', '#2c6896', '#1b3552', '定番みやげ'),
  )
  b.wall(
    9.99,
    1.62,
    31.3,
    3.6,
    2.1,
    -pi / 2,
    signMaterial(
      'em-sw-window',
      3.6,
      2.1,
      (c, w, h) => {
        c.fillStyle = '#f6efe4'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#0c8248'
        c.fillRect(0, 0, w, h * 0.2)
        label(c, 'アントレマルシェ大阪  ·  大阪みやげ＆駅弁', w * 0.5, h * 0.1, h * 0.085, '#ffffff', 780, 'center', w * 0.92)
        for (let i = 0; i < 4; i++) {
          const x0 = w * (0.06 + i * 0.23)
          c.fillStyle = ['#d6483e', '#d69c38', '#2c6c4e', '#4c3858'][i]
          c.fillRect(x0, h * 0.3, w * 0.18, h * 0.44)
          label(c, ['赤福', '大阪銘菓', '抹茶菓子', '駅弁'][i], x0 + w * 0.09, h * 0.52, h * 0.095, '#fffaf0', 800, 'center', w * 0.16)
        }
        label(c, 'Souvenirs  ·  Bento  ·  7-ELEVEN Heart-in', w * 0.5, h * 0.88, h * 0.075, '#3b2e26', 640, 'center', w * 0.9)
      },
      { pxPerMeter: 220, lit: true, name: 'Entree Marche SW showcase', theme: 'jrWhite', role: 'window' },
    ),
  )

  // Interior Chilled Drink & Frozen Souvenir Wall (East face of ccWallW_chiller at x=11.21 & South face of ccWallN_emChiller at z=10.41)
  const chillerDisplayMat = (key: string, cw: number, ch: number, headingJp: string, headingEn: string) =>
    signMaterial(
      `em-chiller-${key}`,
      cw,
      ch,
      (c, w, h) => {
        c.fillStyle = '#e8f0f4'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#1f262c'
        c.fillRect(0, 0, w, h * 0.15)
        label(c, headingJp, w * 0.36, h * 0.075, h * 0.078, '#ffffff', 800, 'center', w * 0.62)
        label(c, headingEn, w * 0.8, h * 0.075, h * 0.056, '#bfe8ff', 600, 'center', w * 0.34)
        const bottleCols = ['#248a52', '#d4382c', '#e6a622', '#266cb8', '#8a4c28', '#eef3f6', '#d46a28']
        for (let row = 0; row < 4; row++) {
          const sy = h * (0.28 + row * 0.165)
          c.fillStyle = '#adb8c2'
          c.fillRect(10, sy + h * 0.05, w - 20, 6)
          const cols = Math.max(8, Math.floor(w / 46))
          for (let col = 0; col < cols; col++) {
            c.fillStyle = bottleCols[(row * 5 + col) % bottleCols.length]
            const bw = (w - 36) / cols
            c.fillRect(18 + col * bw + 3, sy - h * 0.075, bw - 6, h * 0.12)
          }
        }
        c.fillStyle = '#383e46'
        c.fillRect(0, h * 0.88, w, h * 0.12)
      },
      { pxPerMeter: 200, maxW: 1280, maxH: 512, lit: true, name: `Entree Marche chiller ${key}`, theme: 'jrWhite', role: 'chiller' },
    )
  b.wall(
    11.21,
    1.28,
    28.3,
    10.2,
    2.18,
    pi / 2,
    chillerDisplayMat('west-drinks', 10.2, 2.18, '冷たいお飲み物・冷凍おみやげ', 'Chilled Drinks & Frozen Gifts'),
  )
  // North refrigerated bento/drink backing wall (ccWallN_emChiller: x∈[24.8, 31.2], z∈[9.0, 10.4])
  b.block(28.0, 1.54, 9.7, 6.34, 3.08, 1.36, 0xf2eee6)
  b.wall(
    28.0,
    1.28,
    10.41,
    5.9,
    2.18,
    0,
    chillerDisplayMat('north-bento', 5.9, 2.18, '冷凍おみやげ・駅弁・おにぎり', 'Frozen Souvenirs & Bento'),
  )

  // North-West, South-West & South-Mid clear glazed shopfront walls showing the warm retail interior
  for (const [x0, x1, zPos] of [
    [10.72, 19.2, 9.3],
    [11.2, 19.2, 33.7],
    [24.8, 31.2, 33.7],
  ]) {
    const cx = (x0 + x1) / 2
    const len = x1 - x0
    b.block(cx, 1.54, zPos, len, 3.04, 0.08, 0xa8c8d0, clearGlass)
    b.block(cx, 0.22, zPos, len, 0.44, 0.14, walnut)
    b.block(cx, 3.0, zPos, len, 0.12, 0.14, walnut)
    for (let mx = x0 + 0.06; mx <= x1 - 0.05; mx += Math.max(2.0, len / 3)) {
      b.block(mx, 1.54, zPos, 0.08, 3.04, 0.12, walnut, steel)
    }
  }

  // ── 5. Brightly Lit Souvenir Display Islands (souvenirIslands, 1f_entree_marche_souvenir_islands_2026.webp) ──
  const boxColors = [0xd8463e, 0xe8b848, 0xf4ece0, 0x2c7852, 0xd47c8c, 0x8a5838]
  for (const [idx, isl] of souvenirIslands.entries()) {
    const w = isl.x1 - isl.x0
    const d = isl.z1 - isl.z0
    const cx = (isl.x0 + isl.x1) / 2
    const cz = (isl.z0 + isl.z1) / 2
    contact(b, cx, 0, cz, w + 0.35, d + 0.35)
    // Warm oak plinth base + tiered display shelves
    b.block(cx, 0.44, cz, w - 0.08, 0.88, d - 0.08, oak)
    b.block(cx, 0.08, cz, w - 0.04, 0.16, d - 0.04, walnut, steel)
    b.block(cx, 0.9, cz, w, 0.05, d, warmCream)
    // Stepped upper merchandising tier & illuminated gift-box stacks
    b.block(cx, 1.14, cz, w - 0.56, 0.44, d - 0.68, warmCream)
    b.block(cx, 1.38, cz, w - 0.48, 0.04, d - 0.6, 0xfff3d4, glow)
    // Neat stacks of colorful Osaka gift boxes & confectionery tins on both long sides
    const cols = Math.floor((w - 0.4) / 0.42)
    for (let c = 0; c < cols; c++) {
      const bx = isl.x0 + 0.32 + c * ((w - 0.64) / Math.max(1, cols - 1))
      for (const sz of [-0.62, 0.62]) {
        const hBox = 0.14 + ((c + idx) % 3) * 0.06
        b.block(bx, 0.93 + hBox / 2, cz + sz, 0.32, hBox, 0.42, boxColors[(c + idx) % boxColors.length])
      }
      b.block(bx, 1.48, cz, 0.28, 0.18, 0.36, boxColors[(c + idx + 2) % boxColors.length])
    }
    // Illuminated backlit island end-cap headers (strictly FrontSide on all sides!)
    const signMat = signMaterial(
      `em-island-sign-${isl.id}`,
      w - 0.24,
      0.56,
      (c, cw, ch) => {
        c.fillStyle = '#fbf7ef'
        c.fillRect(0, 0, cw, ch)
        c.fillStyle = isl.accent
        c.fillRect(0, 0, cw, ch * 0.24)
        label(c, 'OSAKA SOUVENIR', cw * 0.5, ch * 0.12, ch * 0.14, '#ffffff', 760, 'center', cw * 0.9)
        label(c, isl.titleJp, cw * 0.5, ch * 0.54, ch * 0.28, '#262320', 820, 'center', cw * 0.9)
        label(c, isl.titleEn, cw * 0.5, ch * 0.84, ch * 0.16, '#5c5248', 580, 'center', cw * 0.9)
      },
      { pxPerMeter: 260, lit: true, name: `Souvenir island ${isl.id}`, theme: 'jrWhite', role: 'island' },
    )
    b.wall(cx, 0.48, isl.z1 - 0.01, w - 0.24, 0.56, 0, signMat)
    b.wall(cx, 0.48, isl.z0 + 0.01, w - 0.24, 0.56, pi, signMat)
  }

  // ── 6. Multi-Lane Checkout Counter (emCashier: x∈[25.4, 28.6], z∈[25.6, 30.0]) + Suspended ¥ CASHIER Sign ──
  {
    const cx = 27.0
    const cz = 27.8
    contact(b, cx, 0, cz, 3.5, 4.7)
    // U-shaped checkout counter island with 4 POS lanes (2 facing West, 2 facing East)
    b.block(cx, 0.46, cz, 3.04, 0.92, 4.24, walnut)
    b.block(cx, 0.95, cz, 3.14, 0.06, 4.34, warmCream)
    b.block(cx, 0.14, cz, 3.1, 0.28, 4.3, charcoal, steel)
    // 4 POS touchscreen terminals + card readers + acrylic partitions
    for (const [rx, rz] of [
      [25.85, 26.6],
      [25.85, 29.0],
      [28.15, 26.6],
      [28.15, 29.0],
    ]) {
      b.block(rx, 1.14, rz, 0.34, 0.32, 0.44, 0x22252a, steel)
      b.block(rx + (rx < cx ? -0.18 : 0.18), 1.14, rz, 0.02, 0.22, 0.32, 0x8cc8ec, glow)
      b.block(rx, 1.24, rz + 0.42, 0.56, 0.54, 0.03, 0xa8c8d0, clearGlass)
    }
    // Iconic suspended "¥ CASHIER" sign hanging cleanly from y=4.20 ceiling (FrontSide pair!)
    const cashierMat = signMaterial(
      'em-hanging-cashier',
      1.76,
      0.58,
      (c, w, h) => {
        c.fillStyle = '#25272c'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#c5a468'
        c.fillRect(0, 0, w, 6)
        c.fillRect(0, h - 6, w, 6)
        label(c, '¥  CASHIER', w * 0.5, h * 0.42, h * 0.48, '#ffffff', 840, 'center', w * 0.88)
        label(c, 'お会計カウンター  ·  Tax-Free', w * 0.5, h * 0.8, h * 0.2, '#f5d99c', 620, 'center', w * 0.88)
      },
      { pxPerMeter: 300, lit: true, name: 'Entree Marche hanging cashier sign', theme: 'jrDark', role: 'hanging' },
    )
    hangingLightbox(b, {
      x: cx,
      y: 3.16,
      z: cz,
      w: 1.76,
      h: 0.58,
      rot: pi / 2,
      front: cashierMat,
      back: cashierMat,
      theme: 'jrDark',
      ceilingY: INTERIOR_CEILING_Y,
    })
  }

  // ── 7. 4 Verified 2026 East-Wing Arcade Tenants (551 Horai, OPAQUE.CLIP, La Palette, DELI CAFE KITCHEN) ──
  for (const tenant of courtTenants) {
    buildTenantShop(b, tenant)
  }

  b.finish(96)
  return g
}

// ── Activated East 7 m Passage (x∈[46, 53], z∈[-60, 46]) ──
function buildEastPassage(parent: T.Group) {
  const g = new T.Group()
  g.name = 'JR Central East 7m Passage 1F'
  parent.add(g)
  const b = new Batch(g)

  // 1. Clean walkable architectural floor runner + central tactile guide strip (x=49.5)
  drawFloorPlane(
    g,
    EAST_PASSAGE_BOUNDS.x0 + 0.04,
    EAST_PASSAGE_BOUNDS.x1 - 0.16,
    EAST_PASSAGE_BOUNDS.z0 + 0.4,
    EAST_PASSAGE_BOUNDS.z1 - 0.4,
    eastPassageFloorMaterial(1, 22),
    'East Passage Stone Floor',
  )
  // Yellow tactile strip guiding N-S traffic smoothly between North Concourse & South Passage
  b.block(49.5, 0.036, -7.0, 0.34, 0.016, 102.0, 0xe1a629)
  for (const rx of [-0.1, 0, 0.1]) {
    b.block(49.5 + rx, 0.047, -7.0, 0.028, 0.008, 102.0, 0xfeda56)
  }

  // 2. East Fare Wall Articulation along x=52.76 (granite kick-rail, warm sconces, 5 illuminated directory panels)
  b.block(52.78, 0.16, -7.0, 0.12, 0.32, 105.0, 0x383a40, steel)
  for (let z = -54; z <= 42; z += 12) {
    b.block(52.78, 2.24, z, 0.1, 0.64, 0.18, 0x6b402c, steel)
    b.block(52.72, 2.24, z, 0.04, 0.46, 0.12, 0xffecc6, glow)
  }
  for (const panel of eastPassagePanels) {
    b.block(52.68, 1.18, panel.z, 0.24, 2.34, 2.52, charcoal, steel)
    b.block(52.68, 0.12, panel.z, 0.3, 0.24, 2.58, 0x202226, steel)
    b.wall(
      52.53,
      1.32,
      panel.z,
      2.32,
      1.68,
      -pi / 2,
      signMaterial(
        `ep-dir-${panel.id}`,
        2.32,
        1.68,
        (c, w, h) => {
          c.fillStyle = '#24272d'
          c.fillRect(0, 0, w, h)
          c.fillStyle = '#e5b822'
          c.fillRect(0, 0, w, h * 0.22)
          label(c, panel.jp, w * 0.5, h * 0.11, h * 0.11, '#181a1e', 800, 'center', w * 0.92)
          label(c, panel.en, w * 0.5, h * 0.3, h * 0.072, '#e2e6ee', 600, 'center', w * 0.92)
          // Schematic 1F East Passage orientation diagram (generous box widths & explicit maxWidth padding)
          c.fillStyle = '#323740'
          c.fillRect(w * 0.06, h * 0.38, w * 0.88, h * 0.48)
          c.fillStyle = '#4e94d4'
          c.fillRect(w * 0.09, h * 0.46, w * 0.21, h * 0.32)
          label(c, '中央口', w * 0.195, h * 0.62, h * 0.072, '#ffffff', 760, 'center', w * 0.18)
          c.fillStyle = '#2d7a4e'
          c.fillRect(w * 0.34, h * 0.46, w * 0.32, h * 0.14)
          label(c, 'みどりの窓口', w * 0.5, h * 0.53, h * 0.052, '#ffffff', 720, 'center', w * 0.28)
          c.fillStyle = '#9e4c36'
          c.fillRect(w * 0.34, h * 0.64, w * 0.32, h * 0.14)
          label(c, 'セントラルコート', w * 0.5, h * 0.71, h * 0.048, '#ffffff', 720, 'center', w * 0.28)
          c.fillStyle = '#d4a62a'
          c.fillRect(w * 0.7, h * 0.46, w * 0.21, h * 0.32)
          label(c, '御堂筋', w * 0.805, h * 0.62, h * 0.072, '#181a1e', 760, 'center', w * 0.18)
          label(c, '↑ LUCUA / North     ·     ↓ Daimaru / South', w * 0.5, h * 0.93, h * 0.06, '#cfd5de', 600, 'center', w * 0.9)
        },
        { pxPerMeter: 240, lit: true, name: `East Passage directory ${panel.id}`, theme: 'jrDark', role: 'directory' },
      ),
    )
  }

  // 3. 4 Overhead Bilingual Directional Hanging Signs along x=49.5 (strictly FrontSide pairs, ceilingY=4.18)
  const eastSigns: readonly {
    z: number
    northJp: string
    northEn: string
    southJp: string
    southEn: string
  }[] = [
    {
      z: -46.0,
      northJp: '中央北口・ルクア・アトリウム広場',
      northEn: 'Central North Gate · LUCUA · Atrium',
      southJp: '中央きっぷうりば・アントレマルシェ・南口',
      southEn: 'Ticket Office · Entree Marche · South Gate',
    },
    {
      z: -8.0,
      northJp: 'Crosta大阪・お手洗い・ルクア',
      northEn: 'Crosta Baggage · Restrooms · LUCUA',
      southJp: 'セントラルコート・大丸梅田店・御堂筋方面',
      southEn: 'Central Court · Daimaru · Midosuji',
    },
    {
      z: 14.0,
      northJp: '中央きっぷうりば・観光案内所・ルクア',
      northEn: 'JR Ticket Office · Info Center · LUCUA',
      southJp: '中央南口・大丸梅田店・阪神電車',
      southEn: 'Central South Gate · Daimaru · Hanshin',
    },
    {
      z: 38.0,
      northJp: 'セントラルコート・中央口・ルクア',
      northEn: 'Central Court · Central Gate · LUCUA',
      southJp: '南口・大丸梅田店・地下街・御堂筋線',
      southEn: 'South Gate · Daimaru · Subway Midosuji',
    },
  ]

  for (const s of eastSigns) {
    umedaHangingSign(b, {
      x: 49.5,
      y: 3.16,
      z: s.z,
      w: 4.4,
      h: 0.6,
      rot: 0,
      ceilingY: 4.18,
      theme: 'jrDark',
      front: { jp: s.northJp, en: s.northEn, arrow: 'up', floor: '1F' },
      back: { jp: s.southJp, en: s.southEn, arrow: 'up', floor: '1F' },
      name: `East Passage hanging z=${s.z}`,
    })
  }

  b.finish(96)
  return g
}

export function centralCourtArcades(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'JR Central Court & East Passage 1F'
  scene.add(root)
  const courtGroup = buildCentralCourt(root)
  const eastGroup = buildEastPassage(root)

  return (p: Pos) => {
    const onFloor = p.y >= -4.5 && p.y <= 11.5
    courtGroup.visible = onFloor && p.x > -45 && p.x < 120 && Math.abs(p.z - 21.5) < 95
    eastGroup.visible = onFloor && p.x > -20 && p.x < 125 && Math.abs(p.z + 7) < 115
  }
}
