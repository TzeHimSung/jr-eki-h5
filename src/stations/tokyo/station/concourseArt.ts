import * as T from 'three'
import {
  Batch,
  canvas,
  cube,
  glass,
  glow,
  label,
  solid,
  steel,
  steelGray,
  warm,
} from '../../../core/art.ts'
import {
  beltCenter,
  beltDirections,
  beltHalfWidth,
  newelHalfWidth,
  railOffsets,
  rampPoint,
  type Pos,
  type Ramp,
  type Wall,
} from '../../../core/world.ts'
import { tokyoLifts } from '../lifts/index.ts'
import { upperRails } from '../world.ts'
import {
  CONCOURSE_ZONES,
  concourseColumns,
  concourseRamps,
} from './concourseLayout.ts'

// --- Minimal single-draw-call UV atlas batch for crisp architectural signage & screens ---
type Box2D = { x0: number; z0: number; x1: number; z1: number }

class AtlasMeshBuilder {
  private pos: number[] = []
  private norm: number[] = []
  private uv: number[] = []
  private idx: number[] = []
  private W: number
  private H: number

  constructor(width: number, height: number) {
    this.W = width
    this.H = height
  }

  addWall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    rot: number,
    px: number,
    py: number,
    pw: number,
    ph: number,
  ) {
    const base = this.pos.length / 3
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    const nx = s
    const nz = c
    const hw = w * 0.5
    const hh = h * 0.5
    const u0 = (px + 0.5) / this.W
    const u1 = (px + pw - 0.5) / this.W
    const v1 = 1 - (py + 0.5) / this.H
    const v0 = 1 - (py + ph - 0.5) / this.H
    const corners: readonly [number, number, number, number][] = [
      [-hw, -hh, u0, v0],
      [hw, -hh, u1, v0],
      [hw, hh, u1, v1],
      [-hw, hh, u0, v1],
    ]
    for (const [lx, ly, u, v] of corners) {
      this.pos.push(x + lx * c, y + ly, z - lx * s)
      this.norm.push(nx, 0, nz)
      this.uv.push(u, v)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }

  build(map: T.CanvasTexture, name: string, doubleSide = false) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.idx)
    geo.computeBoundingSphere()
    const mat = new T.MeshBasicMaterial({
      map,
      toneMapped: false,
      side: doubleSide ? T.DoubleSide : T.FrontSide,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    return mesh
  }
}

function subtractBoxes(base: Box2D, cuts: readonly Box2D[]): Box2D[] {
  let rects: Box2D[] = [base]
  for (const c of cuts) {
    const next: Box2D[] = []
    for (const r of rects) {
      if (c.x1 <= r.x0 || c.x0 >= r.x1 || c.z1 <= r.z0 || c.z0 >= r.z1) {
        next.push(r)
        continue
      }
      if (r.x0 < c.x0) next.push({ x0: r.x0, z0: r.z0, x1: c.x0, z1: r.z1 })
      if (r.x1 > c.x1) next.push({ x0: c.x1, z0: r.z0, x1: r.x1, z1: r.z1 })
      const ix0 = Math.max(r.x0, c.x0)
      const ix1 = Math.min(r.x1, c.x1)
      if (r.z0 < c.z0) next.push({ x0: ix0, z0: r.z0, x1: ix1, z1: c.z0 })
      if (r.z1 > c.z1) next.push({ x0: ix0, z0: c.z1, x1: ix1, z1: r.z1 })
    }
    rects = next
  }
  return rects.filter((r) => r.x1 - r.x0 > 0.08 && r.z1 - r.z0 > 0.08)
}

function rampWellCut(r: Ramp, latPad: number, endPad: number): Box2D {
  const x0 = Math.min(r.from.x, r.to.x)
  const x1 = Math.max(r.from.x, r.to.x)
  const z0 = Math.min(r.from.z, r.to.z)
  const z1 = Math.max(r.from.z, r.to.z)
  const alongX = Math.abs(r.dx) > Math.abs(r.dz)
  return {
    x0: x0 - (alongX ? endPad : r.w + latPad),
    x1: x1 + (alongX ? endPad : r.w + latPad),
    z0: z0 - (alongX ? r.w + latPad : endPad),
    z1: z1 + (alongX ? r.w + latPad : endPad),
  }
}

// --- Custom shaders for stair treads & single-draw-call GPU animated escalator steps ---
function stairTreadMaterial() {
  const material = solid.clone()
  material.name = 'Tokyo stair tread'
  material.customProgramCacheKey = () => material.name
  material.onBeforeCompile = (shader, renderer) => {
    solid.onBeforeCompile(shader, renderer)
    const vars = 'varying vec4 treadCoord; varying vec2 treadFace;\n'
    shader.vertexShader =
      vars +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      treadCoord=vec4(vec3(position.x,.5-position.y,.5+position.z)*sizeM,.5*sizeM.x);
      treadFace=max(vec2(normal.y,-normal.z),vec2(0.));`,
      )
    shader.fragmentShader =
      vars +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float sideDist=treadCoord.w-abs(treadCoord.x);
      float runDist=treadCoord.z;
      vec3 pixelWidth=max(fwidth(treadCoord.xyz),vec3(.0001));
      float trim=treadFace.x*smoothstep(.056,.064,sideDist);
      float grip=1.-smoothstep(.0215-.5*pixelWidth.z,.0215+.5*pixelWidth.z,abs(runDist-.042));
      float band=1.-smoothstep(.009-.5*pixelWidth.z,.009+.5*pixelWidth.z,abs(runDist-.095));
      outgoingLight*=1.-.82*grip*trim;
      float front=1.-smoothstep(.012-.5*pixelWidth.y,.012+.5*pixelWidth.y,treadCoord.y);
      float lip=treadFace.y*front*smoothstep(.056,.064,sideDist);
      outgoingLight=mix(outgoingLight,vec3(1.36,1.12,.68),max(lip,band*trim*min(1.,.018/pixelWidth.z)));
      #include <opaque_fragment>`,
      )
  }
  return material
}

function escalatorTreadMaterial(uTime: { value: number }) {
  const material = steel.clone()
  material.name = 'Tokyo escalator tread'
  material.customProgramCacheKey = () => material.name
  material.onBeforeCompile = (shader, renderer) => {
    steel.onBeforeCompile(shader, renderer)
    shader.uniforms.uEscTime = uTime
    const vHeader =
      'attribute float aBeltSpeed;\nuniform float uEscTime;\nvarying vec4 treadCoord;\nvarying vec2 treadFace;\n'
    const fHeader = 'varying vec4 treadCoord;\nvarying vec2 treadFace;\n'
    shader.vertexShader =
      vHeader +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      vec3 sizeM=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      treadCoord=vec4(vec3(position.x,.5-position.y,.5+position.z)*sizeM,.5*sizeM.x);
      treadFace=max(vec2(normal.y,-normal.z),vec2(0.));
      float escStep=aBeltSpeed>0. ? fract(uEscTime*aBeltSpeed) : -fract(uEscTime*(-aBeltSpeed));
      transformed.y+=escStep;
      transformed.z+=escStep;`,
      )
    shader.fragmentShader =
      fHeader +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float sideDist=treadCoord.w-abs(treadCoord.x);
      float runDist=treadCoord.z;
      vec3 pixelWidth=max(fwidth(treadCoord.xyz),vec3(.0001));
      float band=1.-smoothstep(.038-.5*pixelWidth.z,.038+.5*pixelWidth.z,runDist);
      float side=1.-smoothstep(.022-.5*pixelWidth.x,.022+.5*pixelWidth.x,abs(sideDist-.046));
      float front=1.-smoothstep(.017-.5*pixelWidth.y,.017+.5*pixelWidth.y,treadCoord.y);
      float paint=treadFace.x*max(band,side)+treadFace.y*front;
      outgoingLight=mix(outgoingLight,vec3(2.22,1.26,.045),paint);
      #include <opaque_fragment>`,
      )
  }
  return material
}

// --- Shared high-craft canvas atlas for Phase-2 portals, 338" LED Vision, & murals ---
function buildConcourseAtlas() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#151920'
    c.fillRect(0, 0, 2048, 2048)

    // 1. [0, 0, 2048, 560] Iconic 338-inch Marunouchi LED Vision digital screen (3.66:1 exact panoramic fit!)
    {
      const g = c.createLinearGradient(0, 0, 2048, 560)
      g.addColorStop(0, '#0a1930')
      g.addColorStop(0.45, '#19355c')
      g.addColorStop(0.75, '#4c2c38')
      g.addColorStop(1, '#1a1a2e')
      c.fillStyle = g
      c.fillRect(0, 0, 2048, 560)
      // Golden Marunouchi dome arch graphic motif
      c.strokeStyle = '#ffd58444'
      c.lineWidth = 4
      for (let i = 0; i < 6; i++) {
        c.beginPath()
        c.arc(1680, 380, 80 + i * 48, Math.PI, Math.PI * 2)
        c.stroke()
      }
      // Subtle evening skyline bars
      c.fillStyle = '#ffffff14'
      for (let i = 0; i < 26; i++) {
        const h = 70 + ((i * 73) % 170)
        c.fillRect(70 + i * 74, 560 - h, 44, h)
      }
      // Warm evening gold ribbon
      const rib = c.createLinearGradient(0, 490, 2048, 490)
      rib.addColorStop(0, '#d64e36')
      rib.addColorStop(0.5, '#f2b857')
      rib.addColorStop(1, '#00805a')
      c.fillStyle = rib
      c.fillRect(0, 496, 2048, 16)
      // JR East Tokyo Station City emblem & headline
      c.fillStyle = '#009944'
      c.fillRect(72, 52, 118, 52)
      label(c, 'JR', 131, 78, 38, '#ffffff', 900, 'center')
      label(c, 'TOKYO STATION CITY', 214, 78, 34, '#e6eef8', 700, 'left', 700)
      label(c, '東京駅  丸の内大型LEDビジョン', 72, 204, 78, '#fff8eb', 800, 'left', 1520)
      label(c, 'MARUNOUCHI 338" VISION  ·  SOUBU & NARITA EXPRESS CONCOURSE', 72, 300, 38, '#ffd98a', 600, 'left', 1520)
      label(c, '横須賀線・総武快速線・成田エクスプレス  地下ホーム（B5F）二期開放予定', 72, 384, 34, '#d8e9ff', 600, 'left', 1520)
      label(c, '18:18   TOKYO WINTER ILLUMINATION 2026', 72, 452, 28, '#ffcf7d', 600, 'left', 900)
      // Subtle LED pixel scanlines
      c.fillStyle = '#00000018'
      for (let y = 0; y < 560; y += 6) c.fillRect(0, y, 2048, 1)
    }

    // Helper for crisp bilingual portal headers
    const drawPortalHeader = (
      x: number,
      y: number,
      w: number,
      h: number,
      accent: string,
      code: string,
      jp: string,
      en: string,
      sub: string,
    ) => {
      c.fillStyle = '#141b24'
      c.fillRect(x, y, w, h)
      c.fillStyle = accent
      c.fillRect(x, y, w, 24)
      c.fillRect(x, y + h - 12, w, 12)
      // Line code badge
      c.fillStyle = accent
      c.beginPath()
      c.roundRect(x + 36, y + 52, 136, h - 92, 16)
      c.fill()
      label(c, code, x + 104, y + h * 0.5 + 4, 62, '#ffffff', 900, 'center', 120)
      label(c, jp, x + 206, y + h * 0.36, 58, '#ffffff', 800, 'left', w - 240)
      label(c, en, x + 206, y + h * 0.65, 32, '#c8d6e5', 600, 'left', w - 240)
      label(c, sub, x + 206, y + h * 0.85, 24, '#ffd37a', 600, 'left', w - 240)
    }

    // 2. [0, 660, 1024, 260] Sobu Underground B5F Header
    drawPortalHeader(
      0,
      660,
      1024,
      260,
      '#0052a4',
      'JO',
      '総武地下のりば（B5F）',
      'Yokosuka / Sobu Rapid Line · Narita Express (B5F)',
      'Phase 2 Deep Underground Expansion — Coming Soon',
    )

    // 3. [1024, 660, 1024, 260] Keiyo Line B4F Header
    drawPortalHeader(
      1024,
      660,
      1024,
      260,
      '#c9252f',
      'JE',
      '京葉線・武蔵野線（B4F）',
      'Keiyo Line / Musashino Line Transfer (B4F)',
      'Phase 2 Deep Underground Transfer — Coming Soon',
    )

    // 4. [0, 940, 1024, 260] Tokyo Metro Marunouchi Line M17 Header
    drawPortalHeader(
      0,
      940,
      1024,
      260,
      '#f62e36',
      'M17',
      '東京メトロ 丸ノ内線 東京駅',
      'Tokyo Metro Marunouchi Line — M17 Transfer',
      'Phase 2 Metro Concourse Connection — Coming Soon',
    )

    // 5. [1024, 940, 1024, 260] Yaesu Underground / First Avenue Header
    drawPortalHeader(
      1024,
      940,
      1024,
      260,
      '#b88946',
      'B1',
      '八重洲地下街・東京駅一番街',
      'Yaesu Underground Mall / First Avenue Tokyo Station',
      'Phase 2 Yaesu Underground Retail — Coming Soon',
    )

    // 6. [0, 1220, 1024, 380] North Free Passage Heritage Mural 1 (Marunouchi 1914)
    {
      const x = 0
      const y = 1220
      const g = c.createLinearGradient(x, y, x + 1024, y + 380)
      g.addColorStop(0, '#f5efe4')
      g.addColorStop(1, '#e8dcc8')
      c.fillStyle = g
      c.fillRect(x, y, 1024, 380)
      c.fillStyle = '#8b3528'
      c.fillRect(x, y, 1024, 18)
      c.fillRect(x, y + 362, 1024, 18)
      // Stylized red-brick arch silhouette
      c.fillStyle = '#9c3e2e'
      for (let i = 0; i < 5; i++) {
        const ax = x + 64 + i * 116
        c.fillRect(ax, y + 110, 92, 220)
        c.fillStyle = '#f2e8d8'
        c.beginPath()
        c.arc(ax + 46, y + 178, 28, Math.PI, 0)
        c.lineTo(ax + 74, y + 300)
        c.lineTo(ax + 18, y + 300)
        c.fill()
        c.fillStyle = '#9c3e2e'
      }
      label(c, 'TOKYO STATION', x + 668, y + 128, 42, '#5a2219', 800, 'left', 330)
      label(c, 'SINCE 1914', x + 668, y + 182, 34, '#8b3528', 700, 'left', 330)
      label(c, '丸の内駅舎・北自由通路', x + 668, y + 244, 30, '#3a2b24', 700, 'left', 330)
      label(c, 'Marunouchi ↔ Yaesu Free Passage', x + 668, y + 292, 22, '#5e4b40', 500, 'left', 330)
    }

    // 7. [1024, 1220, 1024, 380] North Free Passage Transit / Shinkansen Mural 2
    {
      const x = 1024
      const y = 1220
      const g = c.createLinearGradient(x, y, x + 1024, y + 380)
      g.addColorStop(0, '#122238')
      g.addColorStop(1, '#1e3554')
      c.fillStyle = g
      c.fillRect(x, y, 1024, 380)
      const colors = ['#f15a22', '#00b2e5', '#9acd32', '#f68b1e', '#00805a', '#1b4f9c', '#0066cc']
      for (let i = 0; i < colors.length; i++) {
        c.fillStyle = colors[i]
        c.fillRect(x + 48, y + 54 + i * 40, 290, 22)
      }
      label(c, '東京駅  全線ガイド', x + 386, y + 120, 52, '#ffffff', 800, 'left', 600)
      label(c, 'Central Gateway of Japan Rail Network', x + 386, y + 190, 30, '#c8ddf5', 600, 'left', 600)
      label(c, '1–10 番線 在来線  ·  14–23 番線 新幹線', x + 386, y + 258, 30, '#ffd67d', 700, 'left', 600)
      label(c, 'Marunouchi  ↔  Yaesu GrandRoof', x + 386, y + 314, 24, '#9eb8d6', 500, 'left', 600)
    }

    // 8. [0, 1620, 200, 424] 1F B-Pillar Portrait Digital Signage (0.47:1 exact aspect matching 0.65 x 1.38 m!)
    {
      const x = 0
      const y = 1620
      const w = 200
      const h = 424
      const g = c.createLinearGradient(x, y, x, y + h)
      g.addColorStop(0, '#10243c')
      g.addColorStop(0.55, '#1c4066')
      g.addColorStop(1, '#0e1d30')
      c.fillStyle = g
      c.fillRect(x, y, w, h)
      c.fillStyle = '#009944'
      c.fillRect(x + 28, y + 24, 144, 48)
      label(c, 'JR EAST', x + 100, y + 48, 28, '#ffffff', 900, 'center')
      label(c, '東京駅', x + 100, y + 114, 42, '#fff8e8', 800, 'center')
      label(c, 'TOKYO', x + 100, y + 158, 24, '#b8d4f0', 700, 'center')
      c.fillStyle = '#f2b857'
      c.fillRect(x + 26, y + 190, 148, 4)
      label(c, 'GRANSTA', x + 100, y + 234, 30, '#ffe099', 800, 'center')
      label(c, '駅弁屋 祭', x + 100, y + 278, 28, '#ffffff', 750, 'center')
      label(c, '銀の鈴', x + 100, y + 320, 26, '#d8e8f8', 700, 'center')
      label(c, '1F · B1F', x + 100, y + 374, 24, '#ffd480', 700, 'center')
    }

    // 9. [300, 1640, 1500, 320] Yaesu GrandRoof Header Frieze (4.69:1 exact aspect!)
    {
      const x = 300
      const y = 1640
      const w = 1500
      const h = 320
      c.fillStyle = '#18212b'
      c.fillRect(x, y, w, h)
      c.fillStyle = '#009944'
      c.fillRect(x + 64, y + 84, 152, 152)
      label(c, 'JR', x + 140, y + 160, 84, '#ffffff', 900, 'center')
      label(c, '東京駅  八重洲口', x + 264, y + 122, 86, '#ffffff', 800, 'left', 1180)
      label(c, 'TOKYO STATION  ·  YAESU EXIT  ·  GRANROOF', x + 268, y + 220, 42, '#d8e6f4', 650, 'left', 1180)
    }
  })
}

// --- Yaesu GrandRoof 234m "Sail of Light" Curved PTFE Membrane Canopy ---
function buildGrandRoofSail(parent: T.Object3D, b: Batch) {
  const z0 = -117
  const z1 = 117
  const bays = 18 // 18 * 13m = 234m exact iconic span!
  const bayLen = (z1 - z0) / bays
  const xStart = 184.5
  const xEnd = 212.5
  const spanX = xEnd - xStart

  // Concave sweeping sail profile rising from station edge (y=11.8) to dramatic outer lip (y=16.8)
  const sailY = (u: number, z: number) => {
    const base = 11.8 + 5.0 * Math.pow(u, 1.32)
    // Gentle tensioned PTFE scallop between ribs
    const localBay = (((z - z0) % bayLen) + bayLen) % bayLen
    const v = localBay / bayLen
    const scallop = -0.22 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI)
    return base + scallop
  }

  const nx = 14
  const nz = bays * 4
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let iz = 0; iz <= nz; iz++) {
    const fz = iz / nz
    const z = z0 + fz * (z1 - z0)
    for (let ix = 0; ix <= nx; ix++) {
      const fx = ix / nx
      const x = xStart + fx * spanX
      positions.push(x, sailY(fx, z), z)
      uvs.push(fx * 5, fz * bays)
    }
  }
  const stride = nx + 1
  for (let iz = 0; iz < nz; iz++) {
    for (let ix = 0; ix < nx; ix++) {
      const a = iz * stride + ix
      const bIdx = a + 1
      const cIdx = a + stride
      const dIdx = cIdx + 1
      indices.push(a, cIdx, bIdx, bIdx, cIdx, dIdx)
    }
  }

  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()

  const ptfeMap = canvas(512, 512, (c) => {
    c.fillStyle = '#f5f2e9'
    c.fillRect(0, 0, 512, 512)
    // Subtle PTFE panel ribs & tension cables
    c.strokeStyle = '#c8c5bc'
    c.lineWidth = 6
    for (let i = 0; i <= 4; i++) {
      const p = i * 128
      c.beginPath()
      c.moveTo(p, 0)
      c.lineTo(p, 512)
      c.stroke()
    }
    c.strokeStyle = '#d5d2c8'
    c.lineWidth = 4
    c.strokeRect(2, 2, 508, 508)
  })
  ptfeMap.wrapS = ptfeMap.wrapT = T.RepeatWrapping

  const sailMat = new T.MeshStandardMaterial({
    map: ptfeMap,
    color: 0xfbf8f0,
    emissive: 0xffe4b8,
    emissiveIntensity: 0.34,
    roughness: 0.42,
    metalness: 0.08,
    side: T.DoubleSide,
  })
  const sailMesh = new T.Mesh(geo, sailMat)
  sailMesh.name = 'Yaesu GrandRoof 234m PTFE Sail'
  parent.add(sailMesh)

  // Raked diagonal steel masts & structural tension ribs (strictly OUTSIDE walkable x <= 214!)
  for (let i = 0; i <= bays; i++) {
    const z = z0 + i * bayLen
    // Outer raked steel mast rooted at x = 214.6 (0.6 m outside walkable promenade x = 214)
    const mastBaseX = 214.65
    const mastTopX = 211.8
    const mastTopY = 18.2
    b.pipe(mastBaseX, 0, z, mastTopX, mastTopY, z, 0.34, 0x9aa4ac, steel)
    b.block(mastBaseX, 0.32, z, 0.72, 0.64, 0.72, 0x434a52, steel)
    // Warm architectural uplight bollard washing the PTFE sail
    b.block(mastBaseX - 0.12, 0.68, z, 0.36, 0.08, 0.36, 0xffe4aa, glow)
    // Transverse curved tension ribs tracing the sail underside
    const ribPts = 6
    for (let k = 0; k < ribPts; k++) {
      const u0 = k / ribPts
      const u1 = (k + 1) / ribPts
      b.pipe(
        xStart + u0 * spanX,
        sailY(u0, z) - 0.14,
        z,
        xStart + u1 * spanX,
        sailY(u1, z) - 0.14,
        z,
        0.16,
        0xbfc7cd,
        steel,
      )
    }
    // Tie-back diagonal cable struts from mast peak to canopy spine & west facade anchor
    b.pipe(mastTopX, mastTopY, z, 198.5, sailY(0.5, z) - 0.16, z, 0.11, 0xadb5bc, steel)
    b.pipe(mastTopX, mastTopY, z, xStart, 11.75, z, 0.09, 0x959fa8, steel)
    // West facade diagonal support arm (starts above y = 5.4 m so gates & North Free Passage stay 100% clear)
    b.pipe(183.7, 5.4, z, 190.5, sailY(0.21, z) - 0.2, z, 0.2, 0x879199, steel)
  }

  // Longitudinal tension edge beams & warm LED strip along the GrandRoof spine
  b.pipe(xEnd, 16.72, z0, xEnd, 16.72, z1, 0.24, 0xd4dade, steel)
  b.pipe(xStart, 11.72, z0, xStart, 11.72, z1, 0.28, 0x8c969e, steel)
  b.block(196.5, 13.42, 0, 0.26, 0.08, z1 - z0 - 2, 0xfff0cc, glow)

  // Yaesu 2F pedestrian deck gallery fascia & glass parapet along x = 183.6 (y = 4.8..11.8 m, clear of 1F gates!)
  b.block(183.55, 5.15, 0, 1.1, 0.56, 248, 0xc9c6be, solid)
  b.block(183.95, 4.92, 0, 0.14, 0.07, 246, 0xffe9ba, glow)
  // Glass 2F balcony balustrade overlooking the Yaesu promenade
  b.block(183.98, 6.02, 0, 0.06, 1.16, 246, 0x8db7c8, glass)
  b.block(183.98, 6.62, 0, 0.12, 0.09, 246, 0xcfd6db, steel)
  // Sleek glazed curtain wall facade rising behind 2F deck up to GrandRoof soffit (y = 6.6..11.7 m)
  b.block(183.15, 9.15, 0, 0.18, 5.1, 246, 0x6c90a8, glass)
  b.block(183.25, 11.55, 0, 0.42, 0.36, 248, 0x3b444e, steel)
  for (let z = -120; z <= 120; z += 12) {
    b.block(183.35, 9.15, z, 0.22, 5.1, 0.22, 0x5c6670, steel)
  }
}

// --- Render all 47 concourseRamps (static steel/glass/stairs in shared Batch + 1 GPU InstancedMesh for all 54 moving belts) ---
function buildAllRamps(
  parent: T.Object3D,
  b: Batch,
  stoneTread: T.Material,
  uEscTime: { value: number },
) {
  const stepEntries: { matrix: T.Matrix4; speed: number }[] = []
  const tmp = new T.Object3D()

  for (const r of concourseRamps) {
    const h = r.to.y - r.from.y
    const l = r.length
    const w = r.w
    const n = Math.round(h / 0.17)
    const rise = h / n
    const run = l / n
    const slope = Math.atan2(h, l)
    const span = Math.hypot(h, l)
    const yaw = Math.atan2(r.dx, r.dz)

    const placeBlock = (
      u: number,
      ly: number,
      v: number,
      bw: number,
      bh: number,
      bd: number,
      color: number,
      mat: T.Material = solid,
      pitch = 0,
    ) => {
      const p = rampPoint(r, v, u)
      b.block(p.x, r.from.y + ly, p.z, bw, bh, bd, color, mat, yaw, pitch, 0)
    }

    const placePipe = (
      u0: number,
      ly0: number,
      v0: number,
      u1: number,
      ly1: number,
      v1: number,
      diam: number,
      color: number,
      mat: T.Material = steel,
      rect = false,
    ) => {
      const p0 = rampPoint(r, v0, u0)
      const p1 = rampPoint(r, v1, u1)
      b.pipe(p0.x, r.from.y + ly0, p0.z, p1.x, r.from.y + ly1, p1.z, diam, color, mat, rect)
    }

    // Inclined structural steel underframe & architectural soffit cladding
    placeBlock(0, h * 0.5 - 0.31, l * 0.5, 2 * w, 0.34, span, 0x5c6872, steel, -slope)
    const underside = 0.31 + 0.19 / Math.cos(slope)
    placeBlock(0, h * 0.5 - underside, l * 0.5, 2 * w - 0.08, 0.04, span - 0.06, 0xcac8c0, solid, -slope)
    for (const d of [-1, 1]) {
      placeBlock(d * (w - 0.08), h * 0.5 - underside - 0.012, l * 0.5, 0.14, 0.044, span, 0x565c62, steel, -slope)
      placeBlock(d * (w - 0.18), h * 0.5 - underside - 0.026, l * 0.5, 0.042, 0.028, span - 0.4, 0xffe4ae, glow, -slope)
    }

    // Stringers, glass balustrades, steel handrails, and newel posts
    // Keep outer rails tucked inside landingEdges.top (length = r.length - 0.351) so marginClearance is 0!
    for (const lane of railOffsets(r)) {
      const outer = Math.abs(lane) === 1
      const u = outer ? Math.sign(lane) * (w - 0.025) : lane * w
      const vTop = outer ? l - 0.38 : l - 0.06
      const lyTop = (vTop / l) * h
      const railSpan = Math.hypot(lyTop, vTop - 0.06)
      const railMidV = (0.06 + vTop) * 0.5
      const railMidY = lyTop * 0.5
      // Inclined stringer curb, handrail under-glow, black moving rubber handrail / steel stair rail
      placePipe(u, 0.04, 0.05, u, lyTop + 0.04, vTop, 0.12, steelGray, steel, true)
      placePipe(u, 0.9, 0.06, u, lyTop + 0.9, vTop, 0.036, warm, glow)
      placePipe(u, 1.02, 0.06, u, lyTop + 1.02, vTop, 0.076, r.moving ? 0x192025 : 0x8d97a0, steel)

      if (r.moving) {
        // Tempered escalator balustrade glass + brushed stainless inner skirting
        placeBlock(u, railMidY + 0.49, railMidV, 0.044, 0.84, railSpan - 0.06, 0x8fc0c9, glass, -slope)
        placeBlock(u, railMidY + 0.1, railMidV, 0.11, 0.22, railSpan - 0.04, 0xc2c8cc, steel, -slope)
      } else {
        // Stair balustrade glass + slim stainless balusters
        placeBlock(u, railMidY + 0.48, railMidV, 0.04, 0.78, railSpan - 0.06, 0x8fb8c4, glass, -slope)
      }

      // Vertical posts along the stringer
      const stepPost = r.moving ? 8 : 5
      for (let i = 1; i < n - 1; i += stepPost) {
        if (i * run > vTop - 0.12) break
        placePipe(u, i * rise, i * run, u, i * rise + 1.0, i * run, 0.046, 0x9aa4ab, steel)
      }

      // Tucked newel housings strictly inside [0.05, vTop] so flat landings & upper corners stay 100% clear
      for (const k of [0, 1]) {
        const vCenter = k === 0 ? 0.28 : vTop - 0.22
        const vFace = k === 0 ? 0.06 : vTop - 0.02
        const ly = (vCenter / l) * h
        const lyFace = (vFace / l) * h
        placePipe(u, lyFace + 0.06, vFace, u, lyFace + 0.98, vFace, 0.074, r.moving ? 0x192025 : steelGray, steel)
        if (r.moving) {
          placeBlock(u, ly + 0.44, vCenter, newelHalfWidth * 1.5, 0.82, 0.4, 0xa2abb0, steel)
          // Green entry / Red no-entry status indicator lamp on newel end face
          const isUpLane = r.direction ? r.direction > 0 : u > 0
          const isEntry = isUpLane !== Boolean(k)
          placeBlock(
            u,
            lyFace + 0.42,
            k === 0 ? 0.05 : vTop,
            0.095,
            0.12,
            0.024,
            isEntry ? 0x52ffb0 : 0xff463a,
            glow,
          )
        }
      }
    }

    // Fixed stair treads (for pure 'stair' and center stair of 'mixed' banks)
    const hasFixedStair = !r.paired && !r.direction
    const stairW = r.moving ? w - 0.06 : 2 * w - 0.06
    if (hasFixedStair) {
      for (let j = 0; j < n; j++) {
        placeBlock(0, j * rise, (j + 0.5) * run, stairW, rise, run, 0xb2aca4, stoneTread)
      }
      // Flush floor tactile warning mats outside bottom & top steps (h <= 0.04 m -> zero walk obstruction)
      for (const k of [0, 1]) {
        const vMat = k === 0 ? -0.45 : l + 0.45
        placeBlock(0, k * h + 0.018, vMat, stairW - 0.16, 0.032, 0.34, 0xe8b236, solid)
      }
    }

    // Moving escalator belts (comb plates static in Batch; moving steps collected into 1 GPU InstancedMesh)
    if (r.moving) {
      for (const s of beltDirections(r)) {
        const uBelt = beltCenter(r, s)
        const ww = 2 * beltHalfWidth(r) - 0.11
        // Flush stainless comb plates at both landings (h <= 0.06 m)
        for (const k of [0, 1]) {
          const vComb = k === 0 ? -0.26 : l + 0.26
          placeBlock(uBelt, k * h + 0.024, vComb, ww + 0.02, 0.044, 0.52, steelGray, steel)
          placeBlock(uBelt, k * h + 0.048, k === 0 ? -0.06 : l + 0.06, ww - 0.02, 0.012, 0.08, 0xe8b42c, solid)
        }
        // Moving step instances: j=0..n-1 for upward (s=+1, shift 0..+1), j=1..n for downward (s=-1, shift 0..-1)
        const jStart = s > 0 ? 0 : 1
        const jEnd = s > 0 ? n : n + 1
        const speed = s * (1.03 / run)
        for (let j = jStart; j < jEnd; j++) {
          const p = rampPoint(r, (j + 0.5) * run, uBelt)
          tmp.position.set(p.x, r.from.y + j * rise, p.z)
          tmp.rotation.set(0, yaw, 0, 'YXZ')
          tmp.scale.set(ww, rise, run)
          tmp.updateMatrix()
          stepEntries.push({ matrix: tmp.matrix.clone(), speed })
        }
      }
    }
  }

  // Build single GPU-animated InstancedMesh for ALL 54 moving escalator belts (1 draw call!)
  const stepGeo = cube.clone()
  const speeds = new Float32Array(stepEntries.length)
  for (let i = 0; i < stepEntries.length; i++) speeds[i] = stepEntries[i].speed
  stepGeo.setAttribute('aBeltSpeed', new T.InstancedBufferAttribute(speeds, 1))

  const movingMat = escalatorTreadMaterial(uEscTime)
  const stepMesh = new T.InstancedMesh(stepGeo, movingMat, stepEntries.length)
  stepMesh.name = 'Tokyo moving escalator steps'
  stepMesh.userData.vertexMotion = true
  stepMesh.frustumCulled = false
  const stepColor = new T.Color(0x474f54)
  for (let i = 0; i < stepEntries.length; i++) {
    stepMesh.setMatrixAt(i, stepEntries[i].matrix)
    stepMesh.setColorAt(i, stepColor)
  }
  stepMesh.instanceMatrix.needsUpdate = true
  if (stepMesh.instanceColor) stepMesh.instanceColor.needsUpdate = true
  stepMesh.receiveShadow = true
  parent.add(stepMesh)
}

// --- Upper stairwell guard railings (from world.ts landingEdges.top) ---
function buildLandingGuards(b: Batch, rails: readonly Wall[]) {
  for (const rail of rails) {
    const { x: x0, z: z0, X, Z, y } = rail
    const len = Math.hypot(X - x0, Z - z0)
    if (len < 0.08) continue
    const yaw = Math.atan2(z0 - Z, X - x0)
    const cx = (x0 + X) * 0.5
    const cz = (z0 + Z) * 0.5
    b.block(cx, y + 0.54, cz, len, 0.98, 0.048, 0x86abb8, glass, yaw)
    b.block(cx, y + 0.04, cz, len + 0.01, 0.14, 0.105, 0x5c6369, steel, yaw)
    b.block(cx, y + 1.05, cz, len + 0.01, 0.068, 0.102, steelGray, steel, yaw)
    b.block(cx, y + 0.93, cz, len + 0.01, 0.032, 0.072, 0xa8aeb2, steel, yaw)
    const n = Math.max(1, Math.ceil(len / 1.8))
    for (let k = 0; k <= n; k++) {
      const u = x0 + ((X - x0) * k) / n
      const v = z0 + ((Z - z0) * k) / n
      b.block(u, y + 0.54, v, 0.064, 1.09, 0.072, 0x596268, steel, yaw)
    }
  }
}

// --- 1F & B1F Concourse Ceilings, LED Light Troughs, Walls, Columns, & Sealed Phase-2 Portals ---
function buildConcourseArchitecture(b: Batch, atlas: AtlasMeshBuilder) {
  // 1. 1F Paid Concourse Ceiling (y = 5.10 m, LED troughs at y = 4.90 m > cameraCeiling 4.5 m)
  const cuts1f: Box2D[] = []
  for (const r of concourseRamps) {
    if (r.from.y === 0) cuts1f.push(rampWellCut(r, 0.18, 0.55))
  }
  for (const lift of tokyoLifts) {
    if (lift.levels.includes(0) && lift.levels.some((lv) => lv > 0)) {
      const hw = lift.shaft.yaw ? lift.shaft.depth * 0.5 : lift.shaft.width * 0.5
      const hd = lift.shaft.yaw ? lift.shaft.width * 0.5 : lift.shaft.depth * 0.5
      cuts1f.push({ x0: lift.x - hw - 0.12, x1: lift.x + hw + 0.12, z0: lift.z - hd - 0.12, z1: lift.z + hd + 0.12 })
    }
  }

  const paid1fCeilingTiles = subtractBoxes({ x0: 0.1, z0: -93.0, x1: 183.9, z1: 93.0 }, cuts1f)
  for (const t of paid1fCeilingTiles) {
    const cx = (t.x0 + t.x1) * 0.5
    const cz = (t.z0 + t.z1) * 0.5
    const w = t.x1 - t.x0
    const d = t.z1 - t.z0
    b.block(cx, 5.14, cz, w, 0.18, d, 0xd8dad6, solid)
  }
  // Crisp dark-steel stairwell coaming frames around each 1F->2F/3F ceiling opening
  for (const c of cuts1f) {
    const cx = (c.x0 + c.x1) * 0.5
    const cz = (c.z0 + c.z1) * 0.5
    const w = c.x1 - c.x0
    const d = c.z1 - c.z0
    b.block(cx, 4.98, c.z0, w + 0.16, 0.24, 0.12, 0x3b434b, steel)
    b.block(cx, 4.98, c.z1, w + 0.16, 0.24, 0.12, 0x3b434b, steel)
    b.block(c.x0, 4.98, cz, 0.12, 0.24, d, 0x3b434b, steel)
    b.block(c.x1, 4.98, cz, 0.12, 0.24, d, 0x3b434b, steel)
  }

  // 1F Warm LED linear light troughs along the 3 E-W passages & structural bays (clipped against cuts1f)
  const troughZs = [-83, -64, -36, -6, 6, 36, 64, 83]
  for (const tz of troughZs) {
    const segs = subtractBoxes({ x0: 2.0, z0: tz - 0.28, x1: 182.0, z1: tz + 0.28 }, cuts1f)
    for (const s of segs) {
      const len = s.x1 - s.x0
      if (len < 1.2) continue
      const cx = (s.x0 + s.x1) * 0.5
      b.block(cx, 4.98, tz, len, 0.12, 0.52, 0x454e56, steel)
      b.block(cx, 4.90, tz, len - 0.16, 0.036, 0.28, Math.abs(tz) <= 8 ? 0xfff5df : 0xfff1d2, glow)
    }
  }
  // Transverse structural ceiling ribs every 18 m across 1F Paid Concourse
  for (const rx of [12, 30, 48, 66, 84, 104, 122, 140, 158, 176]) {
    const segs = subtractBoxes({ x0: rx - 0.16, z0: -92.5, x1: rx + 0.16, z1: 92.5 }, cuts1f)
    for (const s of segs) {
      if (s.z1 - s.z0 < 1.0) continue
      b.block(rx, 4.99, (s.z0 + s.z1) * 0.5, 0.24, 0.14, s.z1 - s.z0, 0xbec4c8, steel)
    }
  }

  // 1F Marunouchi Gate Vestibule Ceilings (flush with cameraCeilings y=4.8, top=6.0; outside Domes!)
  for (const v of [
    CONCOURSE_ZONES.centralGateHall,
    CONCOURSE_ZONES.northGateVestibule,
    CONCOURSE_ZONES.southGateVestibule,
  ]) {
    const x0 = v.x0 + 0.5
    const x1 = v.x1 - 0.15
    const cx = (x0 + x1) * 0.5
    const cz = (v.z0 + v.z1) * 0.5
    const w = x1 - x0
    const d = v.z1 - v.z0
    b.block(cx, 5.14, cz, w, 0.18, d, 0xe4ddd0, solid)
    for (let z = v.z0 + 4; z <= v.z1 - 4; z += 6) {
      b.block(cx, 4.99, z, w - 1.2, 0.11, 0.42, 0x4b4640, steel)
      b.block(cx, 4.92, z, w - 1.6, 0.034, 0.24, 0xffeed0, glow)
    }
  }

  // 2. 1F North Free Passage (x in [0, 184], z in [-124, -108]) — Corridor Walls, Lockers, Murals, Ceiling
  const nfp = CONCOURSE_ZONES.northFreePassage
  const nfpCx = (nfp.x0 + nfp.x1) * 0.5
  const nfpCz = (nfp.z0 + nfp.z1) * 0.5
  const nfpLen = nfp.x1 - nfp.x0
  // Modular acoustic ceiling & dual continuous warm LED channels (y = 4.90 > cameraCeiling 4.5 m)
  b.block(nfpCx, 5.12, nfpCz, nfpLen - 0.2, 0.22, nfp.z1 - nfp.z0 + 0.6, 0xd8dad6, solid)
  for (const lz of [-119.8, -112.2]) {
    b.block(nfpCx, 4.96, lz, nfpLen - 2, 0.12, 0.48, 0x3b434b, steel)
    b.block(nfpCx, 4.88, lz, nfpLen - 2.4, 0.036, 0.26, 0xfff3d8, glow)
  }
  for (let x = 8; x <= 176; x += 12) {
    b.block(x, 4.98, nfpCz, 0.22, 0.14, 15.6, 0xb8bec2, steel)
  }
  // North & South corridor walls recessed strictly OUTSIDE [-124, -108] so walkable space is 100% clear
  for (const [wz, facing] of [
    [-124.28, 1],
    [-107.72, -1],
  ] as const) {
    b.block(nfpCx, 2.55, wz, nfpLen - 0.2, 5.1, 0.32, 0x565450, solid)
    b.block(nfpCx, 0.16, wz + facing * 0.17, nfpLen - 0.4, 0.32, 0.04, 0x36383b, steel)
    b.block(nfpCx, 4.65, wz + facing * 0.17, nfpLen - 0.4, 0.08, 0.06, 0xffe8bc, glow)
    // Vertical brushed bronze pilasters every 10 m
    for (let x = 4; x <= 180; x += 10) {
      b.block(x, 2.55, wz + facing * 0.18, 0.28, 5.08, 0.08, 0x3d3b38, steel)
    }
  }
  // South wall recessed coin locker banks (matching 1f_north_free_passage_01.jpg!)
  for (let x = 14; x <= 170; x += 20) {
    b.block(x, 1.38, -107.88, 7.6, 2.18, 0.08, 0x262a2e, steel)
    b.block(x, 2.72, -107.88, 7.6, 0.44, 0.06, 0x363b40, steel)
    for (let col = -3; col <= 3; col++) {
      const lx = x + col * 1.04
      b.block(lx, 1.38, -107.93, 0.94, 2.02, 0.03, 0xd8d7d0, steel)
      b.block(lx + 0.36, 1.56, -107.95, 0.04, 0.08, 0.02, (col + x) % 3 === 0 ? 0xff7048 : 0x4ef08a, glow)
    }
  }
  // North wall backlit Tokyo Station City architectural murals & glazed showcases
  for (let i = 0; i < 8; i++) {
    const mx = 16 + i * 21.5
    b.block(mx, 1.95, -124.08, 6.2, 2.38, 0.08, 0x2a2f36, steel)
    const isHeritage = i % 2 === 0
    atlas.addWall(
      mx,
      1.95,
      -124.03,
      5.92,
      2.18,
      0,
      isHeritage ? 0 : 1024,
      1220,
      1024,
      380,
    )
    // Subtle translucent glass cover over mural
    b.block(mx, 1.95, -124.02, 6.0, 2.24, 0.02, 0xa8ccd8, glass)
  }
  // Flush yellow tactile paving strip along North Free Passage (h = 0.02 m -> zero clearance impact)
  b.block(nfpCx, 0.014, nfpCz, nfpLen - 4, 0.022, 0.36, 0xe4ae2e, solid)

  // 3. 1F Paid Concourse North & South Perimeter Walls (recessed outside z = ±93)
  for (const [wz, facing] of [
    [-93.26, 1],
    [93.26, -1],
  ] as const) {
    b.block(92, 2.55, wz, 183.6, 5.1, 0.28, 0xc8c7c0, solid)
    b.block(92, 0.18, wz + facing * 0.15, 183.6, 0.36, 0.05, 0x454a50, steel)
    b.block(92, 4.68, wz + facing * 0.15, 183.6, 0.07, 0.05, 0xffe8bd, glow)
    for (let x = 6; x <= 178; x += 12) {
      b.block(x, 2.55, wz + facing * 0.16, 0.28, 5.05, 0.08, 0x5c646c, steel)
    }
  }

  // 4. B1F Ceilings (y = -2.02 m, LED troughs at y = -2.24 m > cameraCeiling -2.35 m)
  const cutsB1: Box2D[] = []
  for (const r of concourseRamps) {
    if (r.from.y === -6) cutsB1.push(rampWellCut(r, 0.24, 0.72))
  }
  for (const lift of tokyoLifts) {
    if (lift.levels.includes(-6)) {
      const hw = lift.shaft.yaw ? lift.shaft.depth * 0.5 : lift.shaft.width * 0.5
      const hd = lift.shaft.yaw ? lift.shaft.width * 0.5 : lift.shaft.depth * 0.5
      cutsB1.push({ x0: lift.x - hw - 0.14, x1: lift.x + hw + 0.14, z0: lift.z - hd - 0.14, z1: lift.z + hd + 0.14 })
    }
  }
  // Reserve recessed skylight coffers for Square Zero & Silver Bell (dressed by granstaArt.ts!)
  const sz = CONCOURSE_ZONES.squareZero
  cutsB1.push({ x0: sz.x0 + 0.6, x1: sz.x1 - 0.6, z0: sz.z0 + 0.6, z1: sz.z1 - 0.6 })
  const sb = CONCOURSE_ZONES.silverBell
  cutsB1.push({ x0: sb.x - 3.6, x1: sb.x + 3.6, z0: sb.z - 3.6, z1: sb.z + 3.6 })

  const b1CeilRects: Box2D[] = [
    { x0: -44, z0: -130, x1: -8, z1: 130 },
    { x0: -8, z0: -90, x1: 134, z1: 90 },
    { x0: 134, z0: -40, x1: 206, z1: 40 },
  ]
  for (const zone of b1CeilRects) {
    for (const t of subtractBoxes(zone, cutsB1)) {
      b.block((t.x0 + t.x1) * 0.5, -1.96, (t.z0 + t.z1) * 0.5, t.x1 - t.x0, 0.18, t.z1 - t.z0, 0xe4dfd4, solid)
    }
  }
  // B1 Stairwell coaming trims around B1->1F ramp openings
  for (const r of concourseRamps) {
    if (r.from.y !== -6) continue
    const c = rampWellCut(r, 0.24, 0.72)
    const cx = (c.x0 + c.x1) * 0.5
    const cz = (c.z0 + c.z1) * 0.5
    b.block(cx, -2.1, c.z0, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x3b4248, steel)
    b.block(cx, -2.1, c.z1, c.x1 - c.x0 + 0.16, 0.2, 0.12, 0x3b4248, steel)
    b.block(c.x0, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x3b4248, steel)
    b.block(c.x1, -2.1, cz, 0.12, 0.2, c.z1 - c.z0, 0x3b4248, steel)
  }

  // B1 Warm recessed LED light troughs (at y = -2.22 m, cleanly above cameraCeiling -2.35 m)
  // Marunouchi UG Free Passage N-S strips
  for (const lx of [-34, -20]) {
    for (const s of subtractBoxes({ x0: lx - 0.24, z0: -126, x1: lx + 0.24, z1: 126 }, cutsB1)) {
      if (s.z1 - s.z0 < 1.5) continue
      b.block(lx, -2.14, (s.z0 + s.z1) * 0.5, 0.44, 0.1, s.z1 - s.z0, 0x454b52, steel)
      b.block(lx, -2.21, (s.z0 + s.z1) * 0.5, 0.24, 0.03, s.z1 - s.z0 - 0.2, 0xfff2d8, glow)
    }
  }
  // Gransta B1 Paid E-W gallery light troughs
  for (const lz of [-74, -42, -10, 10, 42, 74]) {
    for (const s of subtractBoxes({ x0: -6, z0: lz - 0.24, x1: 132, z1: lz + 0.24 }, cutsB1)) {
      if (s.x1 - s.x0 < 1.5) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.1, 0.44, 0x48443f, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.24, 0xffeed0, glow)
    }
  }
  // Yaesu UG Forecourt E-W light troughs
  for (const lz of [-24, -8, 8, 24]) {
    for (const s of subtractBoxes({ x0: 136, z0: lz - 0.24, x1: 204, z1: lz + 0.24 }, cutsB1)) {
      if (s.x1 - s.x0 < 1.5) continue
      b.block((s.x0 + s.x1) * 0.5, -2.14, lz, s.x1 - s.x0, 0.1, 0.44, 0x454b52, steel)
      b.block((s.x0 + s.x1) * 0.5, -2.21, lz, s.x1 - s.x0 - 0.2, 0.03, 0.24, 0xfff3dc, glow)
    }
  }

  // 5. B1F Perimeter Architectural Walls (strictly recessed outside walkable extents)
  const addB1Wall = (x0: number, z0: number, x1: number, z1: number, inwardDir: 'E' | 'W' | 'N' | 'S') => {
    const cx = (x0 + x1) * 0.5
    const cz = (z0 + z1) * 0.5
    const len = Math.hypot(x1 - x0, z1 - z0)
    const alongZ = Math.abs(z1 - z0) > Math.abs(x1 - x0)
    const w = alongZ ? 0.26 : len
    const d = alongZ ? len : 0.26
    const ox = inwardDir === 'E' ? 0.14 : inwardDir === 'W' ? -0.14 : 0
    const oz = inwardDir === 'S' ? 0.14 : inwardDir === 'N' ? -0.14 : 0
    b.block(cx, -4.0, cz, w, 4.1, d, 0xd8d2c6, solid)
    b.block(cx + ox, -5.82, cz + oz, alongZ ? 0.05 : len, 0.36, alongZ ? len : 0.05, 0x46484c, steel)
    b.block(cx + ox, -2.28, cz + oz, alongZ ? 0.05 : len, 0.07, alongZ ? len : 0.05, 0xffe8bd, glow)
    const step = 10
    const n = Math.max(1, Math.floor(len / step))
    for (let i = 0; i <= n; i++) {
      const f = i / n
      const px = x0 + (x1 - x0) * f + ox
      const pz = z0 + (z1 - z0) * f + oz
      b.block(px, -4.0, pz, alongZ ? 0.08 : 0.24, 4.05, alongZ ? 0.24 : 0.08, 0x5c5750, steel)
    }
  }
  // Marunouchi UG Free perimeter
  addB1Wall(-44.24, -130, -44.24, 130, 'E')
  addB1Wall(-44, -130.24, -8, -130.24, 'S')
  addB1Wall(-44, 130.24, -8, 130.24, 'N')
  addB1Wall(-7.76, -130, -7.76, -90, 'W')
  addB1Wall(-7.76, 90, -7.76, 130, 'W')
  // Gransta B1 Paid perimeter
  addB1Wall(-8, -90.24, 134, -90.24, 'S')
  addB1Wall(-8, 90.24, 134, 90.24, 'N')
  addB1Wall(134.24, -90, 134.24, -40, 'W')
  addB1Wall(134.24, 40, 134.24, 90, 'W')
  // Yaesu UG Forecourt perimeter
  addB1Wall(134, -40.24, 206, -40.24, 'S')
  addB1Wall(134, 40.24, 206, 40.24, 'N')
  addB1Wall(206.24, -40, 206.24, 40, 'W')

  // 6. Structural Columns (1F & B1F, strictly inside col.size footprint!)
  for (const col of concourseColumns) {
    const s = col.size - 0.02
    const h = col.height
    const is1f = col.y === 0
    // Architectural dark bronze-charcoal clad core (1F) / warm limestone-bronze clad core (B1)
    b.block(col.x, col.y + h * 0.5, col.z, s, h, s, is1f ? 0x3b4048 : 0xc4bcb0, is1f ? steel : solid)
    // Brushed stainless base kickplate & ceiling capital collar
    b.block(col.x, col.y + 0.18, col.z, col.size, 0.36, col.size, 0x4c5259, steel)
    b.block(col.x, col.y + h - 0.12, col.z, col.size, 0.22, col.size, 0x5c646d, steel)
    // Vertical warm LED light reveals on E/W corners
    for (const dx of [-1, 1]) {
      b.block(
        col.x + dx * (s * 0.49),
        col.y + h * 0.5,
        col.z,
        0.025,
        h - 0.85,
        0.06,
        0xffeac0,
        glow,
      )
    }
    // Iconic Tokyo Station B-Pillar illuminated portrait signage screens on 1F columns (1:1 aspect!)
    if (is1f) {
      for (const dz of [-1, 1]) {
        const faceZ = col.z + dz * (s * 0.505)
        atlas.addWall(col.x, col.y + 1.85, faceZ, s * 0.78, 1.38, dz > 0 ? 0 : Math.PI, 0, 1620, 200, 424)
      }
    }
  }

  // 7. Sealed Phase-2 Transfer Portals (recessed cleanly outside walkable space / inside obstacle footprint!)
  const addSealedPortal = (
    x: number,
    y: number,
    z: number,
    w: number,
    rot: number,
    accent: number,
    atlasX: number,
    atlasY: number,
  ) => {
    const c = Math.cos(rot)
    const s = Math.sin(rot)
    const off = (u: number, n: number): [number, number] => [x + u * c + n * s, z - u * s + n * c]
    // Deep architectural dark portal surround (recessed behind the wall face along -normal)
    const [bx, bz] = off(0, -0.06)
    b.block(bx, y + 1.9, bz, w + 0.7, 3.8, 0.18, 0x262c34, steel, rot)
    // Flanking brushed stainless jamb piers
    for (const d of [-1, 1]) {
      const [px, pz] = off(d * (w * 0.5 + 0.22), 0.02)
      b.block(px, y + 1.88, pz, 0.36, 3.76, 0.2, 0x626b74, steel, rot)
      const [lx, lz] = off(d * (w * 0.5 + 0.22), 0.12)
      b.block(lx, y + 1.88, lz, 0.05, 3.3, 0.03, 0xffe8ba, glow, rot)
    }
    // Translucent frosted security glass shutter bays (Phase 2 closed look)
    const [gx, gz] = off(0, 0.02)
    b.block(gx, y + 1.38, gz, w - 0.1, 2.72, 0.06, 0x89a8b8, glass, rot)
    for (let u = -w * 0.36; u <= w * 0.36 + 0.01; u += w * 0.18) {
      const [mx, mz] = off(u, 0.03)
      b.block(mx, y + 1.38, mz, 0.07, 2.72, 0.08, 0x737d86, steel, rot)
    }
    // Line-color illuminated accent bar & backlit bilingual Phase-2 header board
    const [hx, hz] = off(0, 0.06)
    b.block(hx, y + 3.22, hz, w + 0.4, 1.06, 0.16, 0x1b212a, steel, rot)
    const [ax, az] = off(0, 0.14)
    b.block(ax, y + 2.66, az, w + 0.32, 0.08, 0.04, accent, glow, rot)
    const [sx, sz] = off(0, 0.15)
    const signH = 0.94
    const signW = Math.min(w - 0.12, signH * (1024 / 260))
    atlas.addWall(sx, y + 3.22, sz, signW, signH, rot, atlasX, atlasY, 1024, 260)
  }

  // (A) Sobu Underground B5F Grand Escalator Portal + Iconic 338" Marunouchi LED Vision!
  // Mounted flush on south face of granstaB1NorthWest (x in [4, 15], z = -24, facing +Z South toward sobuGateLobby)
  {
    const sx = 9.5
    const sy = -6
    const sz = -24.16
    // Dark bronze architectural housing strictly inside granstaB1NorthWest (x in [4,15], z <= -24)
    b.block(sx, sy + 1.9, sz - 0.12, 10.6, 3.8, 0.24, 0x1f242c, steel)
    // Iconic 338-inch Marunouchi LED Vision luminous screen (7.60 x 2.08 m -> exact 3.66:1 aspect!)
    b.block(sx, sy + 2.54, sz + 0.02, 7.9, 2.24, 0.1, 0x14181e, steel)
    atlas.addWall(sx, sy + 2.54, sz + 0.08, 7.6, 2.08, 0, 0, 0, 2048, 560)
    // Warm architectural LED halo frame around 338" Vision screen
    b.block(sx, sy + 3.7, sz + 0.06, 8.2, 0.06, 0.06, 0xffe4a8, glow)
    // Sealed Sobu B5F escalator shutter & Sobu header strip directly beneath screen
    b.block(sx, sy + 0.68, sz + 0.03, 7.6, 1.32, 0.08, 0x728fa4, glass)
    for (const dx of [-3.2, -1.6, 0, 1.6, 3.2]) {
      b.block(sx + dx, sy + 0.68, sz + 0.05, 0.07, 1.32, 0.08, 0x56606a, steel)
    }
    b.block(sx, sy + 1.36, sz + 0.07, 7.8, 0.08, 0.06, 0x0066cc, glow)
    // Compact Sobu B5F badge sign mounted beside the 338" screen (exact 1:1 aspect: 1024x260)
    atlas.addWall(sx - 4.58, sy + 2.54, sz + 0.06, 1.12, 0.285, 0, 0, 660, 1024, 260)
    atlas.addWall(sx + 4.58, sy + 2.54, sz + 0.06, 1.12, 0.285, 0, 0, 660, 1024, 260)
  }

  // (B) Keiyo Line B4F Transfer Portal — 1F South Passage (z = 93.12, facing -Z North) & B1 South Wall
  addSealedPortal(48, 0, 93.12, 8.2, Math.PI, 0xc9252f, 1024, 660)
  addSealedPortal(48, -6, 90.1, 7.4, Math.PI, 0xc9252f, 1024, 660)

  // (C) Tokyo Metro Marunouchi Line M17 Portal — B1 Marunouchi UG West Wall (x = -44.1, z = 0, facing +X East)
  addSealedPortal(-44.1, -6, 0, 8.4, Math.PI * 0.5, 0xf62e36, 0, 940)

  // (D) Yaesu Underground / First Avenue Portal — B1 Yaesu UG East Wall (x = 206.1, z = 0, facing -X West)
  addSealedPortal(206.1, -6, 0, 10.4, -Math.PI * 0.5, 0xd4a456, 1024, 940)

  // (E) Yaesu GrandRoof exterior frieze sign centered cleanly in bay z = -6.5 (clear of z = 0/-13 steel struts, 1:1 aspect!)
  const grSignH = 1.88
  const grSignW = grSignH * (1500 / 320) // 8.81 m exact 1:1 fit inside 13 m bay [-13, 0]
  b.block(183.78, 7.85, -6.5, 0.24, grSignH + 0.28, grSignW + 0.5, 0x18212b, steel)
  atlas.addWall(183.94, 7.85, -6.5, grSignW, grSignH, Math.PI * 0.5, 300, 1640, 1500, 320)
}

export function concourseArt(scene: T.Object3D): (time: number, pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo Concourse Architecture'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new AtlasMeshBuilder(2048, 2048)
  const stoneTread = stairTreadMaterial()
  const uEscTime = { value: 0 }

  buildAllRamps(root, b, stoneTread, uEscTime)
  buildLandingGuards(b, upperRails)
  buildConcourseArchitecture(b, atlas)
  buildGrandRoofSail(root, b)

  b.finish()

  const atlasMap = buildConcourseAtlas()
  const atlasMesh = atlas.build(atlasMap, 'Tokyo Concourse Signage & 338 Vision Atlas')
  root.add(atlasMesh)

  return (time: number, _pos: Pos) => {
    uEscTime.value = time
  }
}
