import * as T from 'three'
import { Batch, canvas, glow, halo, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { MARUNOUCHI_BUILDING } from './concourseLayout.ts'

// Apply world-space repeating UVs to instanced BoxGeometry batches so masonry,
// slate roofs, and granite trim never stretch across varying architectural spans.
function tileInstancedMaterial(
  mat: T.MeshStandardMaterial,
  tileU: number,
  tileV: number,
  key: string,
) {
  mat.customProgramCacheKey = () => key
  mat.onBeforeCompile = (shader) => {
    const tu = tileU.toFixed(3)
    const tv = tileV.toFixed(3)
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec2 scaled=uv*max(vec2(.15),vec2(abs(normal.x)>.7?s.z:s.x,abs(normal.y)>.7?s.z:s.y)/vec2(${tu},${tv}));
        #ifdef USE_MAP
          vMapUv=scaled;
        #endif
        #ifdef USE_EMISSIVEMAP
          vEmissiveMapUv=scaled;
        #endif
      #endif`,
    )
  }
  return mat
}

// =============================================================================
// 1. PROCEDURAL TATSUNO KINGO ARCHITECTURAL TEXTURES (created per visit)
// =============================================================================
function drawBrickField(
  c: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  w: number,
  h: number,
  brickW: number,
  brickH: number,
  seed: number,
) {
  c.fillStyle = '#bfb4a6' // lime mortar bed
  c.fillRect(x0, y0, w, h)
  const palette = ['#8f3728', '#9c3f2e', '#7e2f22', '#a64633', '#863324', '#943c2b']
  let s = seed
  const next = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
  const rows = Math.ceil(h / brickH)
  const cols = Math.ceil(w / brickW) + 1
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (brickW * 0.5)
    const py = y0 + r * brickH
    for (let col = -1; col < cols; col++) {
      const px = x0 + col * brickW + offset
      if (px + brickW < x0 || px > x0 + w) continue
      c.fillStyle = palette[Math.floor(next() * palette.length)]
      c.fillRect(px + 1, py + 1, brickW - 2, brickH - 2)
    }
  }
}

function createBrickMaterial() {
  const map = canvas(512, 512, (c) => {
    drawBrickField(c, 0, 0, 512, 512, 32, 12, 1914)
    // Subtle Tatsuno horizontal white granite accent band every 128 px
    c.fillStyle = '#ddd6c8'
    c.fillRect(0, 120, 512, 16)
    c.fillRect(0, 376, 512, 16)
    c.fillStyle = '#b9b0a1'
    c.fillRect(0, 136, 512, 3)
    c.fillRect(0, 392, 512, 3)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return tileInstancedMaterial(
    new T.MeshStandardMaterial({ map, roughness: 0.78, metalness: 0.05 }),
    4.2,
    4.2,
    'tokyo-brick-course',
  )
}

function createGraniteMaterial() {
  const map = canvas(256, 256, (c) => {
    c.fillStyle = '#ded8cb'
    c.fillRect(0, 0, 256, 256)
    let s = 4812
    const next = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }
    // Ashlar granite block joints & fine Inada granite mineral speckle
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 64) {
        const dx = ((y / 32) % 2) * 32
        const v = 214 + Math.floor(next() * 16)
        c.fillStyle = `rgb(${v},${v - 5},${v - 14})`
        c.fillRect((x + dx) % 256, y, 63, 31)
      }
      c.fillStyle = '#b5aea0'
      c.fillRect(0, y, 256, 1)
    }
    for (let i = 0; i < 650; i++) {
      c.fillStyle = next() < 0.5 ? '#c4bdb060' : '#f4f0e860'
      c.fillRect(next() * 256, next() * 256, 2, 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return tileInstancedMaterial(
    new T.MeshStandardMaterial({ map, roughness: 0.66, metalness: 0.06 }),
    3.6,
    3.6,
    'tokyo-inada-granite',
  )
}

function createSlateMaterial() {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#26303d'
    c.fillRect(0, 0, 512, 512)
    let s = 9042
    const next = () => {
      s = (s * 1664525 + 1013904223) >>> 0
      return s / 4294967296
    }
    // Ogatsu natural slate roof courses
    for (let row = 0; row < 32; row++) {
      const y = row * 16
      const off = (row % 2) * 16
      for (let col = -1; col < 17; col++) {
        const shade = 36 + Math.floor(next() * 18)
        c.fillStyle = `rgb(${shade},${shade + 8},${shade + 18})`
        c.fillRect(col * 32 + off + 1, y + 1, 30, 14)
      }
      c.fillStyle = '#19202a'
      c.fillRect(0, y + 15, 512, 1)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return tileInstancedMaterial(
    new T.MeshStandardMaterial({ map, roughness: 0.58, metalness: 0.2 }),
    5.0,
    5.0,
    'tokyo-ogatsu-slate',
  )
}

// High-craft 3-story Tatsuno Kingo bay facade atlas (diffuse + evening emissive window glow)
// Draws 3 architectural window bays horizontally across 1024 px, spanning y = 0..17 m (or 2F-3F only).
function createFacadeMaterial(upperOnly: boolean) {
  const w = 1024
  const h = upperOnly ? 704 : 1024

  function paint(c: CanvasRenderingContext2D, emissive: boolean) {
    if (emissive) {
      c.fillStyle = '#000000'
      c.fillRect(0, 0, w, h)
    } else {
      drawBrickField(c, 0, 0, w, h, 18, 7, upperOnly ? 3021 : 1914)
    }

    // Story vertical coordinates in canvas space (top = 17 m cornice, bottom = 0 m or 5.2 m)
    const yCornice = 0
    const y3Top = 58
    const y3Bot = upperOnly ? 356 : 362
    const y2Bot = upperOnly ? 684 : 672
    const y1Bot = h

    if (!emissive) {
      // Top dentil cornice & balustrade (3F eaves at 17 m)
      c.fillStyle = '#e5dfd2'
      c.fillRect(0, yCornice, w, 46)
      c.fillStyle = '#b4ab9c'
      c.fillRect(0, 46, w, 8)
      for (let dx = 6; dx < w; dx += 20) {
        c.fillStyle = '#7c7468'
        c.fillRect(dx, 32, 9, 12)
      }

      // Continuous horizontal white Inada granite Tatsuno stringcourses
      const bands = upperOnly
        ? [y3Top + 72, y3Top + 188, y3Bot - 16, y3Bot + 96, y3Bot + 216, y2Bot - 10]
        : [y3Top + 72, y3Top + 188, y3Bot - 16, y3Bot + 96, y3Bot + 216, y2Bot - 18, y2Bot + 84, y2Bot + 190]
      for (const by of bands) {
        c.fillStyle = '#e3ddd0'
        c.fillRect(0, by, w, 15)
        c.fillStyle = '#a89f90'
        c.fillRect(0, by + 15, w, 3)
      }
      // Heavy belt courses separating 3F/2F and 2F/1F
      c.fillStyle = '#eae4d8'
      c.fillRect(0, y3Bot - 22, w, 28)
      c.fillStyle = '#999082'
      c.fillRect(0, y3Bot + 6, w, 5)
      if (!upperOnly) {
        c.fillStyle = '#eae4d8'
        c.fillRect(0, y2Bot - 22, w, 28)
        c.fillStyle = '#999082'
        c.fillRect(0, y2Bot + 6, w, 5)
        // Rusticated pale granite ground plinth (0..1.4 m)
        c.fillStyle = '#d3cbbd'
        c.fillRect(0, y1Bot - 76, w, 76)
        c.fillStyle = '#a9a194'
        for (let py = y1Bot - 76; py < y1Bot; py += 24) c.fillRect(0, py, w, 2)
      }

      // Subtle architectural golden uplight gradient near the base of each storey
      const uplight = c.createLinearGradient(0, h, 0, 0)
      uplight.addColorStop(0, 'rgba(255,196,112,0.22)')
      uplight.addColorStop(0.45, 'rgba(255,180,96,0.08)')
      uplight.addColorStop(1, 'rgba(255,170,84,0.02)')
      c.fillStyle = uplight
      c.fillRect(0, 0, w, h)
    }

    // Draw 3 rhythmic Tatsuno bays (pilasters + tall multi-pane arched/pedimented windows)
    const bayW = w / 3
    for (let i = 0; i < 3; i++) {
      const bx = i * bayW
      const cx = bx + bayW * 0.5

      // Vertical white granite Ionic pilasters dividing bays
      if (!emissive) {
        c.fillStyle = '#e2dcd0'
        c.fillRect(bx, y3Top, 28, h - y3Top)
        c.fillRect(bx + bayW - 28, y3Top, 28, h - y3Top)
        c.fillStyle = '#b9b0a1'
        c.fillRect(bx + 26, y3Top, 4, h - y3Top)
        c.fillRect(bx + bayW - 30, y3Top, 4, h - y3Top)
        // Ionic capitals at 3F top
        c.fillStyle = '#efe9dc'
        c.fillRect(bx - 4, y3Top - 4, 38, 22)
        c.fillRect(bx + bayW - 34, y3Top - 4, 38, 22)
      }

      // Helper to render one warm-lit Tatsuno window with cream stone surround & mullions
      const drawWindow = (
        wx: number,
        wy: number,
        ww: number,
        wh: number,
        arched: boolean,
        glowLevel: number,
      ) => {
        if (!emissive) {
          // Stone window frame + sill + keystone
          c.fillStyle = '#e6e0d4'
          c.fillRect(wx - 12, wy - 12, ww + 24, wh + 26)
          // Triangular or arched granite pediment head
          if (!arched) {
            c.beginPath()
            c.moveTo(wx - 18, wy - 10)
            c.lineTo(wx + ww / 2, wy - 36)
            c.lineTo(wx + ww + 18, wy - 10)
            c.closePath()
            c.fillStyle = '#ece6da'
            c.fill()
            c.strokeStyle = '#9f9687'
            c.lineWidth = 3
            c.stroke()
          } else {
            c.beginPath()
            c.arc(wx + ww / 2, wy + ww / 2, ww / 2 + 13, Math.PI, 0)
            c.fillStyle = '#e6e0d4'
            c.fill()
          }
          // Deep recessed window reveal
          c.fillStyle = '#382a20'
          c.fillRect(wx, wy, ww, wh)
        }

        // Warm lit interior glass pane (evening 18:18 hotel/concourse glow)
        const g = c.createLinearGradient(wx, wy, wx, wy + wh)
        if (emissive) {
          const a = Math.round(glowLevel * 255)
          const b = Math.round(glowLevel * 185)
          const d = Math.round(glowLevel * 96)
          g.addColorStop(0, `rgb(${Math.round(a * 0.65)},${Math.round(b * 0.6)},${Math.round(d * 0.55)})`)
          g.addColorStop(0.55, `rgb(${a},${b},${d})`)
          g.addColorStop(1, `rgb(${Math.round(a * 0.92)},${Math.round(b * 0.82)},${Math.round(d * 0.7)})`)
        } else {
          g.addColorStop(0, '#5a4330')
          g.addColorStop(0.5, '#d9a45b')
          g.addColorStop(1, '#ffe0a2')
        }
        c.fillStyle = g
        if (arched) {
          c.beginPath()
          c.arc(wx + ww / 2, wy + ww / 2, ww / 2 - 4, Math.PI, 0)
          c.lineTo(wx + ww - 4, wy + wh - 4)
          c.lineTo(wx + 4, wy + wh - 4)
          c.closePath()
          c.fill()
        } else {
          c.fillRect(wx + 4, wy + 4, ww - 8, wh - 8)
        }

        // White window sash mullions (darkened in emissive mask so mullions stay crisp!)
        c.fillStyle = emissive ? '#000000' : '#f1ece0'
        c.fillRect(wx + ww / 2 - 3, wy + 4, 6, wh - 8)
        c.fillRect(wx + 4, wy + wh * 0.36, ww - 8, 6)
        c.fillRect(wx + 4, wy + wh * 0.68, ww - 8, 5)
      }

      // 3F paired tall windows (restored Tokyo Station Hotel 3F)
      drawWindow(cx - 108, y3Top + 44, 88, 210, false, i === 1 ? 0.85 : 0.68)
      drawWindow(cx + 20, y3Top + 44, 88, 210, false, i === 2 ? 0.55 : 0.82)

      // 2F paired tall pedimented windows (Tokyo Station Hotel 2F)
      drawWindow(cx - 108, y3Bot + 52, 88, 212, false, i === 0 ? 0.88 : 0.72)
      drawWindow(cx + 20, y3Bot + 52, 88, 212, false, i === 1 ? 0.64 : 0.9)

      // 1F grand arched bay window (only on full-height facades)
      if (!upperOnly) {
        drawWindow(cx - 96, y2Bot + 42, 192, 224, true, 0.92)
      }
    }
  }

  const map = canvas(w, h, (c) => paint(c, false))
  const emissiveMap = canvas(w, h, (c) => paint(c, true))
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  emissiveMap.wrapS = emissiveMap.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({
    map,
    emissiveMap,
    emissive: new T.Color(0xffca7a),
    emissiveIntensity: 0.95,
    roughness: 0.74,
    metalness: 0.06,
  })
}

// =============================================================================
// 2. OCTAGONAL DOME INTERIOR TEXTURES (Cupola Relief + 2F/3F Gallery Drum)
// =============================================================================
// Faithful procedural rendering of the 2012 restored Marunouchi North/South Dome cupola:
// dark mahogany radial ribs, central carved rosette, 8 golden-ochre coffers,
// 8 white spreading eagle sculptures, 8 sage-green zodiac medallions & Hideyoshi kabuto keystones.
function createDomeCupolaMaterial() {
  const size = 1024
  const cx = size / 2
  const cy = size / 2
  const map = canvas(size, size, (c) => {
    // Cream-white octagonal outer surround
    c.fillStyle = '#ece6d6'
    c.fillRect(0, 0, size, size)

    // Outer octagonal spandrel background (warm ochre-gold)
    const octPath = (r: number, rot = Math.PI / 8) => {
      c.beginPath()
      for (let i = 0; i < 8; i++) {
        const a = rot + (i * Math.PI) / 4
        const px = cx + Math.cos(a) * r
        const py = cy + Math.sin(a) * r
        if (i === 0) c.moveTo(px, py)
        else c.lineTo(px, py)
      }
      c.closePath()
    }

    // Outer architectural cornice band
    octPath(496)
    c.fillStyle = '#f3eee2'
    c.fill()
    octPath(474)
    c.fillStyle = '#c8b05d'
    c.fill()
    octPath(452)
    c.strokeStyle = '#f7f3e8'
    c.lineWidth = 10
    c.stroke()

    // 8 golden-ochre main dome ceiling sectors with recessed coffered lighting gradient
    octPath(444)
    const g = c.createRadialGradient(cx, cy, 90, cx, cy, 450)
    g.addColorStop(0, '#c8a94f')
    g.addColorStop(0.55, '#dfca74')
    g.addColorStop(0.85, '#c4a74e')
    g.addColorStop(1, '#987c35')
    c.fillStyle = g
    c.fill()

    // Fine recessed white & gold molding borders inside each of the 8 cupola panels
    for (let i = 0; i < 8; i++) {
      const a0 = Math.PI / 8 + (i * Math.PI) / 4
      const a1 = a0 + Math.PI / 4
      const am = (a0 + a1) / 2
      c.save()
      c.beginPath()
      c.moveTo(cx + Math.cos(a0 + 0.06) * 145, cy + Math.sin(a0 + 0.06) * 145)
      c.lineTo(cx + Math.cos(a0 + 0.05) * 415, cy + Math.sin(a0 + 0.05) * 415)
      c.lineTo(cx + Math.cos(a1 - 0.05) * 415, cy + Math.sin(a1 - 0.05) * 415)
      c.lineTo(cx + Math.cos(a1 - 0.06) * 145, cy + Math.sin(a1 - 0.06) * 145)
      c.closePath()
      c.strokeStyle = '#f6f1e4'
      c.lineWidth = 7
      c.stroke()

      // Subtle classical coffer bead dots & warm cove highlight along outer arch
      c.fillStyle = '#f5efd9'
      c.beginPath()
      c.arc(cx + Math.cos(am) * 432, cy + Math.sin(am) * 432, 11, 0, Math.PI * 2)
      c.fill()

      // 8 sage-green circular zodiac relief medallions (干支レリーフ) in outer spandrel border
      const zx = cx + Math.cos(a0) * 462
      const zy = cy + Math.sin(a0) * 462
      c.beginPath()
      c.arc(zx, zy, 22, 0, Math.PI * 2)
      c.fillStyle = '#f6f1e3'
      c.fill()
      c.beginPath()
      c.arc(zx, zy, 16, 0, Math.PI * 2)
      c.fillStyle = '#4c7b67'
      c.fill()
      c.beginPath()
      c.arc(zx, zy, 8, 0, Math.PI * 2)
      c.fillStyle = '#f2ede0'
      c.fill()
      c.restore()
    }

    // 8 bold dark mahogany radial structural ribs + inner ring framing
    c.strokeStyle = '#3b2418'
    c.lineWidth = 22
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4
      c.beginPath()
      c.moveTo(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108)
      c.lineTo(cx + Math.cos(a) * 448, cy + Math.sin(a) * 448)
      c.stroke()
    }
    // Highlight bevel along each mahogany rib
    c.strokeStyle = '#5c3b28'
    c.lineWidth = 6
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4
      c.beginPath()
      c.moveTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116)
      c.lineTo(cx + Math.cos(a) * 440, cy + Math.sin(a) * 440)
      c.stroke()
    }

    // Octagonal mahogany inner ring connecting the 8 ribs
    octPath(436)
    c.strokeStyle = '#3a2216'
    c.lineWidth = 22
    c.stroke()

    // 8 gleaming white sculpted spreading eagles (鷲の彫刻) perched at the 8 inner octagon corners
    for (let i = 0; i < 8; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4
      c.save()
      c.translate(cx + Math.cos(a) * 392, cy + Math.sin(a) * 392)
      c.rotate(a + Math.PI / 2)
      // Spread wings
      c.fillStyle = '#f7f4ec'
      c.strokeStyle = '#b9b1a1'
      c.lineWidth = 2
      for (const side of [-1, 1]) {
        c.beginPath()
        c.moveTo(0, 8)
        c.quadraticCurveTo(side * 28, -22, side * 56, -8)
        c.quadraticCurveTo(side * 44, 14, side * 14, 24)
        c.closePath()
        c.fill()
        c.stroke()
      }
      // Sculpted eagle body, head & fanned tail feathers
      c.beginPath()
      c.ellipse(0, 6, 13, 24, 0, 0, Math.PI * 2)
      c.fill()
      c.beginPath()
      c.moveTo(-12, 26)
      c.lineTo(0, 44)
      c.lineTo(12, 26)
      c.closePath()
      c.fill()
      c.restore()
    }

    // Central carved dark mahogany circular rosette medallion (diameter ~250 px)
    c.beginPath()
    c.arc(cx, cy, 128, 0, Math.PI * 2)
    c.fillStyle = '#3e2519'
    c.fill()
    c.strokeStyle = '#6c4835'
    c.lineWidth = 6
    c.stroke()

    c.beginPath()
    c.arc(cx, cy, 102, 0, Math.PI * 2)
    c.fillStyle = '#533526'
    c.fill()
    c.strokeStyle = '#2d1910'
    c.lineWidth = 5
    c.stroke()

    // 16 radial carved rosette petals around central boss
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      c.save()
      c.translate(cx, cy)
      c.rotate(a)
      c.beginPath()
      c.ellipse(62, 0, 28, 8, 0, 0, Math.PI * 2)
      c.fillStyle = i % 2 === 0 ? '#6e4a38' : '#5e3d2d'
      c.fill()
      c.restore()
    }
    c.beginPath()
    c.arc(cx, cy, 28, 0, Math.PI * 2)
    c.fillStyle = '#7b5440'
    c.fill()
    c.strokeStyle = '#2c1810'
    c.lineWidth = 4
    c.stroke()
  })

  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: new T.Color(0xffe7bd),
    emissiveIntensity: 0.48,
    roughness: 0.72,
    metalness: 0.05,
  })
}

// Restored 2F-3F Octagonal Interior Drum Wall (butter-yellow ochre plaster, crisp white Roman arches,
// black-dot archivolts, Hideyoshi kabuto helmet keystones, vertical sword reliefs, sage-green zodiac medallions,
// and warm-lit teal-green mullioned balcony windows).
function createDomeDrumMaterial() {
  const w = 1024
  const h = 512

  function paint(c: CanvasRenderingContext2D, emissive: boolean) {
    if (emissive) {
      c.fillStyle = '#000000'
      c.fillRect(0, 0, w, h)
    } else {
      c.fillStyle = '#d3be74' // authentic warm ochre-yellow plaster
      c.fillRect(0, 0, w, h)

      // Top white ornate classical dentil cornice & frieze
      c.fillStyle = '#f4efe3'
      c.fillRect(0, 0, w, 46)
      for (let x = 8; x < w; x += 22) {
        c.fillStyle = '#c4bba9'
        c.fillRect(x, 26, 10, 14)
      }
      // Mid-level horizontal molding dividing 3F relief arch (top) from 2F balcony arcade (bottom)
      c.fillStyle = '#f2ede0'
      c.fillRect(0, 246, w, 24)
      c.fillStyle = '#b4ab9a'
      c.fillRect(0, 270, w, 6)
      // Bottom cream plinth band
      c.fillStyle = '#ece6d8'
      c.fillRect(0, h - 22, w, 22)

      // Grand 3F semicircular white Roman arch spanning the facet
      c.strokeStyle = '#f7f3e8'
      c.lineWidth = 30
      c.beginPath()
      c.arc(w / 2, 248, 224, Math.PI, 0)
      c.stroke()
      // Authentic black/charcoal circular bead studs inside the archivolt (matching Kajima photo #4!)
      for (let i = 1; i <= 15; i++) {
        const a = Math.PI + (i * Math.PI) / 16
        c.fillStyle = '#2d3336'
        c.beginPath()
        c.arc(w / 2 + Math.cos(a) * 224, 248 + Math.sin(a) * 224, 6.5, 0, Math.PI * 2)
        c.fill()
      }

      // Hideyoshi Kabuto helmet keystone (兜キーストーン) crowning the central arch
      c.fillStyle = '#faf7ef'
      c.strokeStyle = '#bbb2a0'
      c.lineWidth = 3
      c.beginPath()
      c.moveTo(w / 2 - 34, 48)
      c.lineTo(w / 2 + 34, 48)
      c.lineTo(w / 2 + 24, 122)
      c.lineTo(w / 2 - 24, 122)
      c.closePath()
      c.fill()
      c.stroke()
      // Crown crest
      c.beginPath()
      c.arc(w / 2, 48, 22, Math.PI, 0)
      c.fill()
      c.stroke()

      // Two sage-green & white zodiac relief medallions (干支レリーフ) in the upper left/right spandrels
      for (const mx of [136, w - 136]) {
        c.beginPath()
        c.arc(mx, 126, 56, 0, Math.PI * 2)
        c.fillStyle = '#f6f2e7'
        c.fill()
        c.beginPath()
        c.arc(mx, 126, 42, 0, Math.PI * 2)
        c.fillStyle = '#4c7b67'
        c.fill()
        // White sculpted zodiac emblem silhouette
        c.fillStyle = '#f2ede0'
        c.beginPath()
        c.arc(mx, 126, 20, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#4c7b67'
        c.beginPath()
        c.arc(mx + 6, 122, 10, 0, Math.PI * 2)
        c.fill()
      }

      // Flanking white classical fluted pilasters + vertical sword-shaped reliefs (剣型レリーフ)
      for (const px of [24, 332, w - 364, w - 56]) {
        c.fillStyle = '#f5f1e6'
        c.fillRect(px, 52, 32, h - 74)
        c.fillStyle = '#cfc7b6'
        c.fillRect(px + 13, 80, 6, h - 120)
        // Sword hilt ornament at upper pilaster
        c.fillStyle = '#e9e3d4'
        c.fillRect(px - 6, 104, 44, 10)
      }
    }

    // 3 tall arched/rectangular 2F & 3F teal-framed balcony gallery windows glowing warmly
    for (const [wx, wy, ww, wh] of [
      [118, 292, 174, 192],
      [408, 286, 208, 198],
      [732, 292, 174, 192],
    ]) {
      if (!emissive) {
        c.fillStyle = '#f3eee2'
        c.fillRect(wx - 14, wy - 12, ww + 28, wh + 20)
        c.fillStyle = '#3c5c50' // historic dark teal-green wood frame
        c.fillRect(wx, wy, ww, wh)
      }
      c.fillStyle = emissive ? '#d69d52' : '#f2c87d'
      c.fillRect(wx + 12, wy + 12, ww - 24, wh - 24)
      // Teal mullion crossbars
      c.fillStyle = emissive ? '#000000' : '#3c5c50'
      c.fillRect(wx + ww / 2 - 5, wy + 12, 10, wh - 24)
      c.fillRect(wx + 12, wy + wh * 0.34, ww - 24, 8)
      c.fillRect(wx + 12, wy + wh * 0.66, ww - 24, 8)
    }
  }

  const map = canvas(w, h, (c) => paint(c, false))
  const emissiveMap = canvas(w, h, (c) => paint(c, true))
  return new T.MeshStandardMaterial({
    map,
    emissiveMap,
    emissive: new T.Color(0xffd28c),
    emissiveIntensity: 0.72,
    roughness: 0.72,
    metalness: 0.05,
  })
}

// Clerestory lantern window ring (used on both interior & exterior dome attic tiers)
function createClerestoryMaterial() {
  const w = 512
  const h = 256
  function paint(c: CanvasRenderingContext2D, emissive: boolean) {
    c.fillStyle = emissive ? '#000000' : '#4a3122'
    c.fillRect(0, 0, w, h)
    if (!emissive) {
      c.fillStyle = '#d4be74'
      c.fillRect(16, 20, w - 32, h - 40)
    }
    for (let i = 0; i < 4; i++) {
      const wx = 34 + i * 116
      c.fillStyle = emissive ? '#f6c776' : '#ffe2a6'
      c.fillRect(wx, 42, 82, 168)
      c.fillStyle = emissive ? '#000000' : '#3d281b'
      c.fillRect(wx + 38, 42, 6, 168)
      c.fillRect(wx, 120, 82, 6)
    }
  }
  const map = canvas(w, h, (c) => paint(c, false))
  const emissiveMap = canvas(w, h, (c) => paint(c, true))
  return new T.MeshStandardMaterial({
    map,
    emissiveMap,
    emissive: new T.Color(0xffd486),
    emissiveIntensity: 0.9,
    roughness: 0.65,
    metalness: 0.08,
  })
}

// =============================================================================
// 3. CUSTOM CURVED OCTAGONAL CUPOLA GEOMETRIES (1 DC for both exterior domes, 1 DC for interiors)
// =============================================================================
function createExteriorCupolaGeo() {
  // Graceful curved Neo-Baroque octagonal slate dome silhouette (y local 0..9.2 m)
  const profile = [
    new T.Vector2(11.8, 0.0),
    new T.Vector2(11.4, 2.2),
    new T.Vector2(10.0, 4.8),
    new T.Vector2(7.6, 7.1),
    new T.Vector2(4.4, 8.6),
    new T.Vector2(2.6, 9.2),
  ]
  const geo = new T.LatheGeometry(profile, 8)
  geo.rotateY(Math.PI / 8)
  geo.computeVertexNormals()
  return geo
}

function createInteriorCupolaGeo(radius: number) {
  // Shallow octagonal vaulted cupola ceiling facing downward (-Y) with planar radial UVs
  const rings = [
    [radius, 0.0],
    [radius * 0.78, 0.9],
    [radius * 0.42, 1.55],
    [0.0, 1.8],
  ] as const
  const pos: number[] = []
  const uv: number[] = []
  const ix: number[] = []
  const segs = 8
  for (let r = 0; r < rings.length; r++) {
    const [rad, dy] = rings[r]
    for (let i = 0; i < segs; i++) {
      const a = Math.PI / 8 + (i * Math.PI) / 4
      const x = Math.cos(a) * rad
      const z = Math.sin(a) * rad
      pos.push(x, dy, z)
      uv.push(0.5 + (x / radius) * 0.49, 0.5 + (z / radius) * 0.49)
    }
  }
  for (let r = 0; r < rings.length - 1; r++) {
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs
      const a = r * segs + i
      const b = r * segs + next
      const c = (r + 1) * segs + i
      const d = (r + 1) * segs + next
      // Winding facing downward (-Y) so players on 1F looking straight up see the restored cupola!
      ix.push(a, b, d, a, d, c)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return geo
}

// =============================================================================
// 4. MAIN 335 m MARUNOUCHI RED BRICK STATION BUILDER
// =============================================================================
export function marunouchiBrick(scene: T.Object3D): (time: number, pos: Pos) => void {
  const root = new T.Group()
  root.name = 'marunouchi-brick'
  scene.add(root)

  const b = new Batch(root)
  const brickMat = createBrickMaterial()
  const graniteMat = createGraniteMaterial()
  const slateMat = createSlateMaterial()
  const facadeFullMat = createFacadeMaterial(false)
  const facadeUpperMat = createFacadeMaterial(true)
  const domeCupolaMat = createDomeCupolaMaterial()
  const domeDrumMat = createDomeDrumMaterial()
  const clerestoryMat = createClerestoryMaterial()

  const copperMat = new T.MeshStandardMaterial({ color: 0x4b6a5e, roughness: 0.42, metalness: 0.58 })
  const sageIronMat = new T.MeshStandardMaterial({ color: 0x6f7c66, roughness: 0.52, metalness: 0.36 })
  const darkIronMat = new T.MeshStandardMaterial({ color: 0x22262b, roughness: 0.45, metalness: 0.65 })
  const warmBronzeMat = new T.MeshStandardMaterial({ color: 0x4c3a2b, roughness: 0.42, metalness: 0.55 })
  const skylightGlassMat = new T.MeshStandardMaterial({
    color: 0x8eb3c9,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
    roughness: 0.12,
    metalness: 0.55,
    side: T.DoubleSide,
  })
  const cupolaGeo = createExteriorCupolaGeo()
  const interiorCupolaGeo = createInteriorCupolaGeo(10.8)
  const sphereGeo = new T.SphereGeometry(0.5, 16, 12)

  const WEST_X = -23.92
  const EAST_X = -0.24
  const EAVE_H = MARUNOUCHI_BUILDING.eaveHeight // 17 m

  // Helper: tile facade bay panels evenly along Z on West (-PI/2) or East (+PI/2) face.
  function addFacadeRun(
    x: number,
    z0: number,
    z1: number,
    y0: number,
    y1: number,
    facingEast: boolean,
    upperOnly: boolean,
  ) {
    const len = z1 - z0
    const count = Math.max(1, Math.round(len / 11.4))
    const step = len / count
    const mat = upperOnly ? facadeUpperMat : facadeFullMat
    const rot = facingEast ? Math.PI / 2 : -Math.PI / 2
    const h = y1 - y0
    const ym = (y0 + y1) / 2
    for (let i = 0; i < count; i++) {
      const zm = z0 + (i + 0.5) * step
      b.wall(x, ym, zm, step + 0.02, h, rot, mat)
    }
    // Crisp projecting granite eaves cornice at y = 17 m & subtle warm uplight strip at 5.5 m
    const out = facingEast ? 0.22 : -0.22
    b.block(x + out, EAVE_H + 0.1, (z0 + z1) / 2, 0.55, 0.55, len + 0.2, 0xeae4d8, graniteMat)
    if (!upperOnly) {
      // Subtle golden architectural floodlight glow strips tucked along the stone plinth
      for (let z = z0 + 4; z < z1 - 2; z += 11.4) {
        b.block(x + (facingEast ? 0.04 : -0.04), 0.34, z, 0.08, 0.14, 1.4, 0xffd088, glow)
      }
    }
  }

  // Helper: pitched mansard slate roof + copper ridge cresting + rhythmic dormer windows
  function addSlateRoof(x0: number, x1: number, z0: number, z1: number, baseH = EAVE_H, ridgeH = 21.8) {
    const xm = (x0 + x1) / 2
    const zm = (z0 + z1) / 2
    const spanX = x1 - x0
    const len = z1 - z0
    const rise = ridgeH - baseH
    // Stepped mansard profile (lower steep slate mansard + upper ridge cap)
    b.block(xm, baseH + rise * 0.28, zm, spanX + 0.7, rise * 0.56, len + 0.3, 0xffffff, slateMat)
    b.block(xm, baseH + rise * 0.72, zm, spanX * 0.68, rise * 0.44, len - 0.6, 0xffffff, slateMat)
    b.block(xm, ridgeH + 0.28, zm, 0.5, 0.55, len - 1.2, 0x5c7c6f, copperMat)
    // Decorative roof ridge cresting finials
    for (let z = z0 + 4; z <= z1 - 4; z += 8.2) {
      // West & east slate dormer windows along roof slope
      for (const sx of [x0 + 0.5, x1 - 0.5]) {
        b.block(sx, baseH + 1.5, z, 1.4, 2.2, 1.8, 0xffffff, slateMat)
        b.block(sx + (sx < xm ? -0.74 : 0.74), baseH + 1.4, z, 0.1, 1.25, 1.05, 0xffd488, glow)
        b.block(sx, baseH + 2.75, z, 1.6, 0.32, 2.0, 0x5a7a6e, copperMat)
      }
    }
  }

  // ===========================================================================
  // A. WALKABLE HOLLOW 2F CENTRAL BRICK WINGS + WALKABLE 1F-2F HERITAGE END WINGS
  //    Central Spine [-92.9, +92.9]: 1F keeps exact gate halls/solid bases; 2F (y=6..11.65)
  //    is 100% hollow across x:[-22,-2] for Toraya Tokyo, Hotel Grand Lounge & Bar Oak!
  //    North End Wing [-167.5, -123.1]: Tokyo Station Gallery (1F & 2F Exposed 1914 Brick Halls)
  //    South End Wing [123.1, 167.5]: The Tokyo Station Hotel (1F Classic Lobby & 2F Corridor)
  // ===========================================================================
  const centralWings: readonly [number, number][] = [
    [-71.9, -26.1], // North-Central Wing (Toraya Tokyo 2F)
    [26.1, 71.9], // South-Central Wing (Bar Oak & Classic Corridor 2F)
  ]
  for (const [z0, z1] of centralWings) {
    const zm = (z0 + z1) / 2
    const len = z1 - z0
    // 1F Solid Masonry Base strictly below 2F floor (y = 0..5.85 m)
    b.block((WEST_X + EAST_X) / 2, 2.925, zm, EAST_X - WEST_X - 0.14, 5.85, len, 0xffffff, brickMat)
    // 2F Hollow Perimeter Walls (x:[-23.92,-22.24] & x:[-1.76,-0.24], y = 5.85..11.65 m)
    b.block(-23.08, 8.75, zm, 1.64, 5.8, len, 0xffffff, brickMat)
    b.block(-1.0, 8.75, zm, 1.52, 5.8, len, 0xffffff, brickMat)
    // 3F Solid Attic Crown (y = 11.65..17.0 m)
    b.block((WEST_X + EAST_X) / 2, (11.65 + EAVE_H) * 0.5, zm, EAST_X - WEST_X - 0.14, EAVE_H - 11.65, len, 0xffffff, brickMat)
    addFacadeRun(WEST_X - 0.02, z0, z1, 0, EAVE_H, false, false)
    addFacadeRun(EAST_X + 0.02, z0, z1, 0, EAVE_H, true, false)
    addSlateRoof(WEST_X, EAST_X, z0, z1)
  }

  // Walkable Hollow Heritage End Wings (strictly framing x:[-22,-2], |z|:[125,165] + 1F Plaza & Dome Portals!)
  for (const [z0, z1, portalZ0, portalZ1, domeEdgeZ] of [
    [-167.5, -123.1, -150.2, -141.8, -123.95], // North End Wing (Tokyo Station Gallery)
    [123.1, 167.5, 141.8, 150.2, 123.95], // South End Wing (The Tokyo Station Hotel)
  ] as const) {
    const zm = (z0 + z1) / 2
    const len = z1 - z0
    // West outer masonry wall (x in [-23.92, -22.24]), opening 1F Plaza Portal across [portalZ0, portalZ1]!
    b.block(-23.08, EAVE_H / 2, (z0 + portalZ0) * 0.5, 1.64, EAVE_H, portalZ0 - z0, 0xffffff, brickMat)
    b.block(-23.08, EAVE_H / 2, (portalZ1 + z1) * 0.5, 1.64, EAVE_H, z1 - portalZ1, 0xffffff, brickMat)
    b.block(-23.08, (5.3 + EAVE_H) * 0.5, (portalZ0 + portalZ1) * 0.5, 1.64, EAVE_H - 5.3, portalZ1 - portalZ0, 0xffffff, brickMat)
    addFacadeRun(WEST_X - 0.02, z0, portalZ0, 0, EAVE_H, false, false)
    addFacadeRun(WEST_X - 0.02, portalZ0, portalZ1, 5.3, EAVE_H, false, true)
    addFacadeRun(WEST_X - 0.02, portalZ1, z1, 0, EAVE_H, false, false)
    // East outer masonry wall (x in [-1.76, -0.24], full height)
    b.block(-1.0, EAVE_H / 2, zm, 1.52, EAVE_H, len, 0xffffff, brickMat)
    addFacadeRun(EAST_X + 0.02, z0, z1, 0, EAVE_H, true, false)
    // Far outer North / South gable solid backing (strictly outside |z| <= 165!)
    const endMidZ = z0 < 0 ? -166.35 : 166.35
    b.block((WEST_X + EAST_X) / 2, EAVE_H / 2, endMidZ, EAST_X - WEST_X - 0.14, EAVE_H, 2.3, 0xffffff, brickMat)
    // Dome-side flanking masonry cheeks (x:[-23.92,-17.65] & [-10.35,-0.24]) + upper lintel above 2F Dome Arch (y:11.4..17)
    b.block(-20.78, EAVE_H / 2, domeEdgeZ, 6.26, EAVE_H, 1.7, 0xffffff, brickMat)
    b.block(-5.3, EAVE_H / 2, domeEdgeZ, 10.1, EAVE_H, 1.7, 0xffffff, brickMat)
    b.block(-14.0, (11.4 + EAVE_H) * 0.5, domeEdgeZ, 7.6, EAVE_H - 11.4, 1.7, 0xffffff, brickMat)
    // 3F Solid Attic Crown (y = 11.65..17.0 m) cleanly sealing the 2F heritage ceiling beneath the slate roof!
    b.block((WEST_X + EAST_X) / 2, (11.65 + EAVE_H) * 0.5, zm, EAST_X - WEST_X - 0.24, EAVE_H - 11.65, len - 0.1, 0xffffff, brickMat)
    addSlateRoof(WEST_X, EAST_X, z0, z1)
  }

  // North & South end gable walls at z = -167.5 and z = +167.5 + octagonal corner turret pavilions
  for (const dir of [-1, 1] as const) {
    const zEnd = dir * 167.5
    b.wall((WEST_X + EAST_X) / 2, EAVE_H / 2, zEnd + dir * 0.03, EAST_X - WEST_X, EAVE_H, dir < 0 ? Math.PI : 0, facadeFullMat)
    // Corner turret pavilions on far N/S west corners (strictly inside z in [-167.5, 167.5], x >= -23.92)
    const zt = dir * 163.0
    b.block(-20.4, 19.6, zt, 7.0, 5.2, 8.6, 0xffffff, brickMat)
    b.block(-20.4, 22.8, zt, 6.2, 2.2, 7.6, 0xffffff, slateMat)
    b.block(-20.4, 24.4, zt, 3.4, 1.2, 4.2, 0xffffff, slateMat)
    b.pipe(-20.4, 25.0, zt, -20.4, 27.6, zt, 0.16, 0x5c7d70, copperMat)
  }

  // North & South Intermediate Gable Pavilions (北切妻部 / 南切妻部, peak height 23 m at z = +/-54)
  for (const gz of [-54, 54]) {
    // Upper gable brick projection kept strictly outside walkable 2F interior (x <= -22.5!)
    b.block(-23.45, 12.6, gz, 1.9, 13.8, 15.6, 0xffffff, brickMat)
    b.block(-24.42, 18.6, gz, 0.5, 1.8, 16.0, 0xeae4d8, graniteMat)
    // Steep pyramidal dark-slate gable crown rising to 23 m + copper finial
    b.block(-12.2, 19.8, gz, 24.6, 3.6, 15.2, 0xffffff, slateMat)
    b.block(-12.2, 22.1, gz, 18.0, 1.8, 10.6, 0xffffff, slateMat)
    b.block(-12.2, 23.2, gz, 9.0, 0.9, 5.4, 0x56776a, copperMat)
    b.pipe(-20.0, 23.0, gz, -20.0, 26.2, gz, 0.18, 0x5c7d70, copperMat)
    b.pipe(-4.2, 23.0, gz, -4.2, 26.2, gz, 0.18, 0x5c7d70, copperMat)
  }

  // ===========================================================================
  // B. GATE VESTIBULE SPANS (z in [-92.9, -72.1] and [72.1, 92.9])
  // Keep x in [-18, 0] 100% open below y = 5.3 m for 1F gates & lifts, AND hollow
  // 2F (y = 5.85..11.65, x:[-22,-2]) with dome-facing arch portals at z = +/-92.9!
  // ===========================================================================
  for (const [z0, z1, domeEdgeZ] of [
    [-92.9, -72.1, -93.15],
    [72.1, 92.9, 93.15],
  ] as const) {
    const zm = (z0 + z1) / 2
    const len = z1 - z0
    // 1F West solid wall slice strictly outside vestibule (x in [-23.92, -18.12], y = 0..5.85 m)
    b.block(-21.02, 2.925, zm, 5.76, 5.85, len, 0xffffff, brickMat)
    // 2F Hollow Perimeter Walls (x:[-23.92,-22.24] & x:[-1.76,-0.24], y = 5.85..11.65 m)
    b.block(-23.08, 8.75, zm, 1.64, 5.8, len, 0xffffff, brickMat)
    b.block(-1.0, 8.75, zm, 1.52, 5.8, len, 0xffffff, brickMat)
    // Inner Dome-Side 2F Masonry Cheeks at z = +/-93.15 leaving 2F Dome Balcony Arch x:[-17.65,-10.35] open!
    b.block(-20.78, (5.85 + EAVE_H) * 0.5, domeEdgeZ, 6.26, EAVE_H - 5.85, 0.9, 0xffffff, brickMat)
    b.block(-5.3, (5.85 + EAVE_H) * 0.5, domeEdgeZ, 10.1, EAVE_H - 5.85, 0.9, 0xffffff, brickMat)
    b.block(-14.0, (11.4 + EAVE_H) * 0.5, domeEdgeZ, 7.6, EAVE_H - 11.4, 0.9, 0xffffff, brickMat)
    // 3F Solid Attic Crown (y = 11.65..17.0 m)
    b.block((WEST_X + EAST_X) / 2, (11.65 + EAVE_H) * 0.5, zm, EAST_X - WEST_X - 0.14, EAVE_H - 11.65, len, 0xffffff, brickMat)
    addFacadeRun(WEST_X - 0.02, z0, z1, 0, EAVE_H, false, false)
    addFacadeRun(EAST_X + 0.02, z0, z1, 5.3, EAVE_H, true, true)
    addSlateRoof(WEST_X, EAST_X, z0, z1)
  }

  // ===========================================================================
  // C. CENTRAL ROYAL PAVILION & IMPERIAL CARRIAGE PORTICO (z in [-26.1, +26.1])
  // ===========================================================================
  const rp = MARUNOUCHI_BUILDING.royalPortico // x in [-29, -18.5], z in [-8.5, 8.5]

  // 1F Royal Portico (御車寄) strictly inside fixture footprint x in [-28.92, -18.58], z in [-8.42, 8.42]
  b.block(-23.75, 0.24, 0, 10.2, 0.48, 16.6, 0xd8d0c2, graniteMat) // granite carriage plinth
  // Low granite balustrade flanking the ceremonial carriage entrance
  for (const side of [-1, 1] as const) {
    b.block(-24.2, 0.85, side * 7.85, 8.8, 0.78, 0.55, 0xe4ded2, graniteMat)
    // Twin banded brick & granite monumental portico corner piers crowned with white granite cupolas
    b.block(-26.4, 4.8, side * 5.6, 2.3, 9.6, 2.3, 0xffffff, brickMat)
    for (const bandY of [1.6, 3.2, 4.8, 6.4, 8.0, 9.4]) {
      b.block(-26.4, bandY, side * 5.6, 2.42, 0.42, 2.42, 0xeae4d8, graniteMat)
    }
    // Paired hemispherical stone cupolas topping the Royal Portico piers
    b.block(-26.4, 10.2, side * 5.6, 2.15, 2.1, 2.15, 0xebe6db, graniteMat, 0, 0, 0, sphereGeo)
    b.pipe(-26.4, 11.2, side * 5.6, -26.4, 12.1, side * 5.6, 0.14, 0x5c7d70, copperMat)
    // Paired Tuscan white granite portico columns
    b.pipe(-26.2, 0.48, side * 2.9, -26.2, 7.6, side * 2.9, 0.68, 0xebe6da, graniteMat)
    b.pipe(-23.8, 0.48, side * 2.9, -23.8, 7.6, side * 2.9, 0.68, 0xebe6da, graniteMat)
  }
  // Royal Portico entablature, stepped triangular classical pediment & recessed Imperial bronze portal
  // Kept strictly outside x <= -22.5 so the walkable 2F Grand Central Lounge stays 100% unobstructed!
  b.block(-25.05, 7.65, 0, 4.9, 0.96, 13.6, 0xe9e3d7, graniteMat)
  b.block(-26.4, 8.65, 0, 1.4, 1.0, 9.2, 0xefe9dd, graniteMat)
  b.block(-26.4, 9.45, 0, 1.4, 0.65, 5.2, 0xefe9dd, graniteMat)
  b.block(-26.4, 10.0, 0, 1.4, 0.45, 2.2, 0xefe9dd, graniteMat)
  // Recessed 1F Imperial vestibule backing capped cleanly below 2F floor (y = 0..5.75 m!)
  b.block(-20.05, 2.875, 0, 2.8, 5.75, 15.4, 0xffffff, brickMat)
  b.block(-21.52, 2.8, 0, 0.18, 4.6, 5.8, 0x4b3828, warmBronzeMat)
  b.block(-21.62, 2.8, 0, 0.08, 3.8, 4.6, 0xffd58e, glow)
  // Iconic dark granite "東京駅" monument tablet inside the portico forecourt edge
  b.block(rp.x0 + 0.55, 0.78, 4.6, 0.75, 1.15, 2.1, 0x3b3d42, steel)
  b.block(rp.x0 + 0.55, 0.78, -4.6, 0.75, 1.15, 2.1, 0x4b4a48, steel)

  // 1F flanking west brick piers of Central Gate Hall (strictly inside fixtures x in [-24,-22], |z| in [21,26])
  for (const side of [-1, 1] as const) {
    b.block(-23.0, 2.8, side * 23.5, 1.84, 5.6, 4.84, 0xffffff, brickMat)
    b.block(-23.0, 0.7, side * 23.5, 1.9, 1.4, 4.9, 0xe4ded2, graniteMat)
    // Solid East brick cheeks flanking Marunouchi Central Gate (strictly inside fareWalls x in [-0.16, 0.16])
    b.block(0.0, 2.65, side * 20.3, 0.26, 5.3, 11.4, 0xffffff, brickMat)
  }

  // Central Pavilion 2F Hollow Imperial Axis Grand Lounge (y = 5.85..11.65) + 3F Attic Crown (y = 11.65..17.6)!
  // West wall opens tall transparent panoramic arched window bay across z:[-7.2, 7.2] overlooking Gyoko-dori!
  b.block(-23.08, 8.75, -16.65, 1.64, 5.8, 18.9, 0xffffff, brickMat)
  b.block(-23.08, 8.75, 16.65, 1.64, 5.8, 18.9, 0xffffff, brickMat)
  b.block(-23.08, 6.45, 0, 1.64, 1.2, 14.4, 0xffffff, brickMat) // lower window sill parapet (y=5.85..7.05)
  b.block(-23.08, 11.2, 0, 1.64, 0.9, 14.4, 0xffffff, brickMat) // upper window transom (y=10.75..11.65)
  b.block(-23.1, 8.9, 0, 0.12, 3.65, 14.2, 0x9ec0d4, skylightGlassMat) // crystal-clear Gyoko-dori panoramic glass!
  for (const wz of [-4.6, 0, 4.6]) b.block(-23.08, 8.9, wz, 0.34, 3.7, 0.32, 0xeee8da, graniteMat)
  b.block(-1.0, 8.75, 0, 1.52, 5.8, 52.2, 0xffffff, brickMat) // East wall of 2F Central Pavilion
  // 3F Solid Attic Crown (y = 11.65..17.6 m)
  b.block((WEST_X + EAST_X) / 2, 14.625, 0, EAST_X - WEST_X - 0.12, 5.95, 52.2, 0xffffff, brickMat)
  addFacadeRun(WEST_X - 0.02, -26.1, -7.2, 5.3, EAVE_H, false, true)
  addFacadeRun(WEST_X - 0.02, -7.2, 7.2, 11.4, EAVE_H, false, true)
  addFacadeRun(WEST_X - 0.02, 7.2, 26.1, 5.3, EAVE_H, false, true)
  addFacadeRun(EAST_X + 0.02, -26.1, 26.1, 5.3, EAVE_H, true, true)

  // Twin flanking white-granite square towers (z = +/-15.2, rising to 25.0 m, strictly outside x <= -22.5!)
  for (const side of [-1, 1] as const) {
    const tz = side * 15.2
    b.block(-23.55, 14.5, tz, 2.1, 18.2, 5.6, 0xffffff, brickMat)
    b.block(-23.55, 20.8, tz, 2.4, 4.6, 6.0, 0xe9e3d7, graniteMat)
    b.block(-23.55, 23.9, tz, 2.0, 1.9, 5.0, 0xffffff, slateMat)
    b.pipe(-23.55, 24.8, tz, -23.55, 27.6, tz, 0.14, 0x5c7d70, copperMat)
  }

  // Monumental Central Arched Pediment (28 m central roof peak + glowing round oculus)
  b.block(-23.6, 17.6, 0, 2.8, 12.0, 14.2, 0xffffff, brickMat)
  b.block(-24.3, 14.8, 0, 1.8, 6.4, 9.2, 0xe9e3d7, graniteMat)
  b.block(-24.45, 20.2, 0, 1.5, 9.2, 11.6, 0x9b3e2d, brickMat, 0, 0, 0, sphereGeo) // arched pediment crown
  b.block(-24.85, 20.2, 0, 0.7, 7.6, 9.6, 0xebe5d9, graniteMat, 0, 0, 0, sphereGeo) // granite archivolt frame
  b.block(-25.1, 20.0, 0, 0.35, 3.2, 3.2, 0xffd992, glow, 0, 0, 0, sphereGeo) // glowing central oculus window!
  // Steep dark-slate Central Pavilion hipped roof rising to 28 m
  b.block(-12.2, 20.4, 0, 24.8, 6.8, 46.0, 0xffffff, slateMat)
  b.block(-12.2, 24.8, 0, 17.2, 3.8, 34.0, 0xffffff, slateMat)
  b.block(-12.2, 27.2, 0, 9.2, 1.8, 22.0, 0xffffff, slateMat)
  b.block(-12.2, 28.35, 0, 0.55, 0.9, 20.5, 0x5b7c6e, copperMat)
  b.pipe(-12.2, 28.4, -10.0, -12.2, 31.2, -10.0, 0.18, 0x5c7d70, copperMat)
  b.pipe(-12.2, 28.4, 10.0, -12.2, 31.2, 10.0, 0.18, 0x5c7d70, copperMat)
  // East trackside central glazed guest-lounge roof highlight (visible from 3F Chuo Line)
  b.block(-1.2, 18.8, 0, 2.8, 3.8, 18.0, 0xa8cae0, skylightGlassMat)
  b.block(-0.15, 20.4, 0, 0.4, 3.6, 12.0, 0xeae4d8, graniteMat)

  // ===========================================================================
  // D. NORTH & SOUTH OCTAGONAL DOMES (centers (-14, -108) & (-14, +108), h = 22/35 m)
  // ZERO 1F interior blocking columns; soaring octagonal 2F/3F drum + restored cupola!
  // ===========================================================================
  for (const dome of [MARUNOUCHI_BUILDING.northDome, MARUNOUCHI_BUILDING.southDome]) {
    const isNorth = dome.z < 0
    const cz = dome.z
    const cx = dome.x // -14

    // 1. 1F West Corner Piers STRICTLY inside registered fixture boxes x in [-28, -24]
    const pierZs = isNorth ? [-119.5, -97.0] : [97.0, 119.5]
    const pierDs = isNorth ? [6.84, 7.84] : [7.84, 6.84]
    for (let i = 0; i < 2; i++) {
      const pz = pierZs[i]
      const pd = pierDs[i]
      b.block(-26.0, 8.6, pz, 3.84, 17.2, pd, 0xffffff, brickMat)
      b.block(-26.0, 0.75, pz, 3.9, 1.5, pd + 0.04, 0xe4ded2, graniteMat)
      b.block(-26.0, 5.8, pz, 3.94, 0.52, pd + 0.08, 0xebe5d9, graniteMat)
      b.block(-26.0, 11.4, pz, 3.94, 0.52, pd + 0.08, 0xebe5d9, graniteMat)
      // Engaged white granite cylindrical corner oriel turrets (strictly above y = 6.0 m!)
      const turretZ = pz + (i === 0 ? (isNorth ? 2.4 : -2.4) : isNorth ? -2.8 : 2.8)
      b.pipe(-27.8, 6.2, turretZ, -27.8, 17.4, turretZ, 1.9, 0xeee9dd, graniteMat)
      b.block(-27.8, 17.6, turretZ, 2.0, 1.8, 2.0, 0x3b4856, slateMat, 0, 0, 0, sphereGeo)
      b.pipe(-27.8, 18.4, turretZ, -27.8, 21.4, turretZ, 0.14, 0x5c7d70, copperMat)
    }

    // 1F Exterior West Dome Entrance Canopy (strictly at y = 5.9..6.2 m, above steep camera pitch!)
    b.block(-26.2, 6.05, cz, 4.4, 0.28, 16.0, 0xb8c3ca, steel)
    b.block(-26.2, 5.9, cz, 4.0, 0.06, 14.6, 0x9bc0d6, skylightGlassMat)

    // 1F Interior Perimeter Walls strictly OUTSIDE walkable box [-24, 0] x [cz-15, cz+15]
    // Partial inner cheek wall between dome and gate vestibule (x in [-24, -18.1])
    b.block(-21.05, 3.0, cz + (isNorth ? 15.15 : -15.15), 5.8, 6.0, 0.3, 0xe8e2d5, graniteMat)
    // East interior wall: South Dome sealed full 30 m; North Dome ONLY sealed on z in [-107.9, -93.1]
    // (leaving z in [-123, -108] 100% OPEN to the North Free Passage!)
    if (isNorth) {
      b.block(0.0, 3.0, -100.5, 0.26, 6.0, 14.7, 0xe6e0d2, graniteMat)
    } else {
      b.block(0.0, 3.0, 108.0, 0.26, 6.0, 30.0, 0xe6e0d2, graniteMat)
    }

    // 2. Coffered 1F Perimeter Surround Soffit strictly BELOW y = 6.0 m (y = 5.58..5.94) framing the open octagonal well
    // (Four surround perimeter beams cleanly clearing the walkable 2F North & South Dome Overlook Balconies!)
    b.block(-12.0, 5.76, cz - 13.0, 24.4, 0.36, 4.4, 0xefe9d8, graniteMat)
    b.block(-12.0, 5.76, cz + 13.0, 24.4, 0.36, 4.4, 0xefe9d8, graniteMat)
    b.block(-25.8, 5.76, cz, 4.2, 0.36, 29.6, 0xefe9d8, graniteMat)
    b.block(-1.6, 5.76, cz, 3.4, 0.36, 29.6, 0xefe9d8, graniteMat)

    // 3. Soaring 2F–3F Octagonal Interior Drum (y = 6.0..21.6 m, zero floor obstacles!)
    const R_IN = 10.9
    const facetInW = 2 * R_IN * Math.tan(Math.PI / 8) + 0.14
    const R_CLER = 9.4
    const facetClerW = 2 * R_CLER * Math.tan(Math.PI / 8) + 0.12

    for (let k = 0; k < 8; k++) {
      // Flat octagonal faces align to cardinal directions (0, 45, 90, ... deg),
      // matching Kajima restoration photos where arches face W/E/N/S and ribs/eagles sit at corners.
      const a = (k * Math.PI) / 4
      const sn = Math.sin(a)
      const cs = Math.cos(a)
      // Open BOTH outer & inner walkable 2F dome viewing gallery arches (k=0 South & k=4 North on both domes!)
      const isBalconyFacet = k === 0 || k === 4

      // Sage-green molded octagonal entablature & mezzanine balustrade ring (y = 6.0..7.2 m)
      b.block(
        cx + sn * (R_IN - 0.35),
        6.55,
        cz + cs * (R_IN - 0.35),
        facetInW - 0.1,
        1.15,
        0.75,
        0x78876e,
        sageIronMat,
        a,
      )
      // Warm luminous indirect cove-light strip tucked beneath the mezzanine entablature
      b.block(
        cx + sn * (R_IN - 0.65),
        6.08,
        cz + cs * (R_IN - 0.65),
        facetInW - 0.6,
        0.1,
        0.12,
        0xffe4ad,
        glow,
        a,
      )

      // 2F-3F Restored Octagonal Interior Gallery Walls (open y = 7.15..11.4 on the walkable 2F Dome Balconies!)
      b.wall(
        cx + sn * R_IN,
        isBalconyFacet ? 14.52 : 12.4,
        cz + cs * R_IN,
        facetInW,
        isBalconyFacet ? 6.26 : 10.5,
        a + Math.PI,
        domeDrumMat,
      )

      // Dark wrought-iron 3F viewing gallery railing + cream balcony ledge at y = 7.7 m & 12.2 m
      if (!isBalconyFacet) {
        b.block(
          cx + sn * (R_IN - 0.45),
          7.7,
          cz + cs * (R_IN - 0.45),
          facetInW - 0.4,
          0.12,
          0.1,
          0x252a30,
          darkIronMat,
          a,
        )
      }
      b.block(
        cx + sn * (R_IN - 0.45),
        12.2,
        cz + cs * (R_IN - 0.45),
        facetInW - 0.25,
        0.34,
        0.55,
        0xf0eadc,
        graniteMat,
        a,
      )

      // White classical cornice shelf stepping in to the clerestory lantern ring at y = 17.65 m
      b.block(
        cx + sn * ((R_IN + R_CLER) / 2),
        17.65,
        cz + cs * ((R_IN + R_CLER) / 2),
        facetInW,
        0.55,
        1.8,
        0xf3eee2,
        graniteMat,
        a,
      )

      // Clerestory lantern ring (y = 17.8..21.6 m, facing INWARD)
      b.wall(
        cx + sn * R_CLER,
        19.65,
        cz + cs * R_CLER,
        facetClerW,
        3.85,
        a + Math.PI,
        clerestoryMat,
      )

      // 4. Exterior Octagonal Drum Facets (y = 6.2..19.2 m; raised above y = 12.0 m over the 2F balcony portal!)
      const R_OUT = 13.4
      const facetOutW = 2 * R_OUT * Math.tan(Math.PI / 8) + 0.25
      b.block(
        cx + sn * R_OUT,
        isBalconyFacet ? 15.6 : 12.7,
        cz + cs * R_OUT,
        facetOutW,
        isBalconyFacet ? 7.2 : 13.0,
        1.2,
        0xffffff,
        brickMat,
        a,
      )
      // Exterior 2F-3F textured facade overlay on outer dome walls
      if (!isBalconyFacet) {
        b.wall(
          cx + sn * (R_OUT + 0.64),
          11.6,
          cz + cs * (R_OUT + 0.64),
          facetOutW,
          11.4,
          a,
          facadeUpperMat,
        )
      }
      // Exterior octagonal stone parapet cornice at y = 19.35 m
      b.block(
        cx + sn * (R_OUT + 0.2),
        19.35,
        cz + cs * (R_OUT + 0.2),
        facetOutW + 0.4,
        0.65,
        1.8,
        0xebe5d9,
        graniteMat,
        a,
      )

      // Exterior octagonal attic clerestory stage (y = 19.6..24.3 m, r = 11.1 m)
      const R_ATTIC = 11.1
      const facetAtticW = 2 * R_ATTIC * Math.tan(Math.PI / 8) + 0.2
      b.block(
        cx + sn * R_ATTIC,
        21.95,
        cz + cs * R_ATTIC,
        facetAtticW,
        4.7,
        1.0,
        0xffffff,
        brickMat,
        a,
      )
      b.wall(
        cx + sn * (R_ATTIC + 0.54),
        22.0,
        cz + cs * (R_ATTIC + 0.54),
        facetAtticW * 0.88,
        3.4,
        a,
        clerestoryMat,
      )

      // Exterior curved cupola copper ridge ribs at the 8 corners (22.5 + k*45 deg)
      const aCorner = Math.PI / 8 + (k * Math.PI) / 4
      b.pipe(
        cx + Math.sin(aCorner) * 11.6,
        24.4,
        cz + Math.cos(aCorner) * 11.6,
        cx + Math.sin(aCorner) * 2.6,
        33.4,
        cz + Math.cos(aCorner) * 2.6,
        0.24,
        0x5b7b6e,
        copperMat,
      )
      // Oval gold-rimmed dormer oculus centered on each of the 8 curved slate dome facets
      b.block(
        cx + sn * 9.3,
        27.8,
        cz + cs * 9.3,
        2.1,
        2.4,
        1.1,
        0xe9e3d5,
        graniteMat,
        a,
      )
      b.block(cx + sn * 9.88, 27.9, cz + cs * 9.88, 1.35, 1.5, 0.36, 0xffdc96, glow, a, 0, 0, sphereGeo)
    }

    // Exterior monumental semicircular brick & granite entrance gables with glowing oculus on West, East & outer N/S
    for (const [gx, gz, rot] of [
      [cx - 13.9, cz, -Math.PI / 2],
      [cx + 13.8, cz, Math.PI / 2],
      [cx, cz + (isNorth ? -13.9 : 13.9), isNorth ? Math.PI : 0],
    ] as const) {
      b.block(gx, 16.4, gz, 10.4, 5.2, 1.2, 0xffffff, brickMat, rot)
      b.block(gx, 19.0, gz, 10.2, 6.2, 1.35, 0x993d2c, brickMat, rot, 0, 0, sphereGeo)
      b.block(
        gx + Math.sin(rot) * 0.44,
        19.0,
        gz + Math.cos(rot) * 0.44,
        8.4,
        5.0,
        0.72,
        0xebe5d8,
        graniteMat,
        rot,
        0,
        0,
        sphereGeo,
      )
      b.block(
        gx + Math.sin(rot) * 0.72,
        18.8,
        gz + Math.cos(rot) * 0.72,
        3.1,
        3.1,
        0.34,
        0xffd890,
        glow,
        rot,
        0,
        0,
        sphereGeo,
      )
    }

    // 5. Restored Interior Octagonal Cupola Ceiling (y = 21.4..23.2 m, facing downward!)
    b.block(cx, 21.4, cz, 1, 1, 1, 0xffffff, domeCupolaMat, 0, 0, 0, interiorCupolaGeo)

    // 6. Exterior Curved Octagonal Slate Dome Cupola (y = 24.2..33.4 m) + Lantern & 35 m Copper Spire!
    b.block(cx, 24.2, cz, 1, 1, 1, 0xffffff, slateMat, 0, 0, 0, cupolaGeo)
    // Crown cupola lantern & tall copper finial reaching exact architectural peak y = 35.0 m
    b.pipe(cx, 33.2, cz, cx, 34.0, cz, 4.4, 0x5c7d70, copperMat)
    b.block(cx, 33.8, cz, 2.4, 1.2, 2.4, 0xffe0a0, glow, 0, 0, 0, sphereGeo)
    b.pipe(cx, 33.9, cz, cx, MARUNOUCHI_BUILDING.domeTopHeight + 2.4, cz, 0.24, 0x628576, copperMat)
  }

  // ===========================================================================
  // E. EAST TRACKSIDE RESTORED SKYLIGHT GLAZING ROOF (x in [-0.1, 4.6], y = 5.4..6.6 m)
  // Bridges cleanly from the restored East brick facade over the 1F concourse edge
  // while staying well below 3F Chuo Line viaduct (y = 8.8..10 m) and west of Track 1!
  // ===========================================================================
  const skyTilt = Math.atan2(1.2, 4.7)
  const skyWidth = Math.hypot(4.7, 1.2)
  b.block(2.25, 6.0, 0, skyWidth, 0.08, 184, 0xa8cde0, skylightGlassMat, 0, 0, -skyTilt)
  // Rhythmic slender steel skylight rafters every 6 m + longitudinal ridge purlins
  for (let z = -90; z <= 90; z += 6) {
    b.pipe(-0.1, 6.62, z, 4.6, 5.42, z, 0.14, 0x485461, steel, true)
  }
  b.block(0.05, 6.62, 0, 0.26, 0.26, 184, 0x485461, steel)
  b.block(4.55, 5.42, 0, 0.28, 0.3, 184, 0x485461, steel)

  b.finish()

  // ===========================================================================
  // F. SIX SIGNATURE WARM ARCHITECTURAL ACCENT HALOS (low draw-call evening glow)
  // ===========================================================================
  const accentHalos: readonly [number, number, number, number][] = [
    [-25.4, 20.0, 0, 9.5], // Central pediment glowing oculus
    [-23.5, 4.2, 0, 7.5], // Imperial Royal Portico lantern glow
    [-28.6, 18.8, -108, 8.5], // North Dome west arched oculus
    [-28.6, 18.8, 108, 8.5], // South Dome west arched oculus
    [-14.0, 34.0, -108, 7.0], // North Dome 35 m lantern crown
    [-14.0, 34.0, 108, 7.0], // South Dome 35 m lantern crown
  ]
  const haloGroup = new T.Group()
  haloGroup.name = 'marunouchi-halos'
  haloGroup.userData.cameraIgnore = true
  for (const [hx, hy, hz, size] of accentHalos) halo(haloGroup, hx, hy, hz, size)
  root.add(haloGroup)

  return (time: number, pos: Pos) => {
    // Subtle evening architectural glow breathing & hide exterior halos when underground on B1
    const visible = pos.y > -3
    haloGroup.visible = visible
    if (visible) {
      const pulse = 1 + 0.03 * Math.sin(time * 0.9)
      for (let i = 0; i < haloGroup.children.length; i++) {
        const s = accentHalos[i][3] * pulse
        haloGroup.children[i].scale.set(s, s, 1)
      }
    }
  }
}
