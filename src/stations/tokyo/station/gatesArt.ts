import * as T from 'three'
import { Batch, canvas, contact, glass, glow, label, solid, steel, steelGray } from '../../../core/art.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import { fareWalls, gates } from '../layout.ts'
import { concourseObstacles, type TicketGate } from './concourseLayout.ts'

const PITCH = 1.62
const LANES = Array.from({ length: 8 }, (_, i) => (i - 3.5) * PITCH)

// --- Single-draw-call UV Atlas for all 10 gate headers, IC indicators, booths, & Shinkansen portals ---
class GateAtlas {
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

  addQuad(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    ry: number,
    rx: number,
    px: number,
    py: number,
    pw: number,
    ph: number,
  ) {
    const base = this.pos.length / 3
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, 0, 'YXZ'))
    const nVec = new T.Vector3(0, 0, 1).applyMatrix4(m)
    const pVec = new T.Vector3()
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
      pVec.set(lx, ly, 0).applyMatrix4(m)
      this.pos.push(x + pVec.x, y + pVec.y, z + pVec.z)
      this.norm.push(nVec.x, nVec.y, nVec.z)
      this.uv.push(u, v)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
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
    this.addQuad(x, y, z, w, h, rot, 0, px, py, pw, ph)
  }

  build(map: T.CanvasTexture, name: string) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    geo.setIndex(this.idx)
    geo.computeBoundingSphere()
    const mat = new T.MeshBasicMaterial({ map, toneMapped: false })
    const mesh = new T.Mesh(geo, mat)
    mesh.name = name
    return mesh
  }
}

function buildGateAtlasTexture() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#14191f'
    c.fillRect(0, 0, 2048, 2048)

    // 1. All 12 JR Gate Overhead Fascia Headers: 2 cols x 6 rows, each 1024 x 96 (10.67:1 true aspect -> y in [0, 576])
    gates.forEach((g, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = col * 1024
      const y = row * 96
      c.fillStyle = '#141920'
      c.fillRect(x, y, 1024, 96)
      // JR East green accent bar along bottom
      c.fillStyle = '#009944'
      c.fillRect(x, y + 88, 1024, 8)
      // JR East emblem box (crisp square proportions)
      c.fillStyle = '#009944'
      c.fillRect(x + 28, y + 14, 62, 62)
      label(c, 'JR', x + 59, y + 45, 36, '#ffffff', 900, 'center')
      label(c, '東京駅', x + 108, y + 34, 24, '#d8e4ee', 700, 'left', 110)
      label(c, 'Tokyo', x + 108, y + 64, 18, '#9ab2c6', 600, 'left', 110)
      // Divider line
      c.fillStyle = '#485460'
      c.fillRect(x + 226, y + 14, 3, 64)
      // Gate Japanese & English Name
      label(c, g.name, x + 252, y + 36, 40, '#ffffff', 800, 'left', 740)
      label(c, g.en, x + 254, y + 70, 21, '#e2edf6', 600, 'left', 740)
    })

    // 2. [0, 600, 2048, 192] JR East Shinkansen Transfer Header (10.67:1 panoramic aspect — Tracks 20-23 Green #00805a)
    {
      const y = 600
      c.fillStyle = '#f2f7f4'
      c.fillRect(0, y, 2048, 192)
      c.fillStyle = '#00805a'
      c.fillRect(0, y, 2048, 22)
      c.fillRect(0, y + 178, 2048, 14)
      // Crisp 1:1 square Shinkansen nose pictogram box
      c.fillStyle = '#00805a'
      c.beginPath()
      c.roundRect(42, y + 36, 124, 124, 16)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.ellipse(104, y + 98, 36, 44, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#00805a'
      c.fillRect(76, y + 76, 56, 18)
      // Track range pill on right
      c.fillStyle = '#00805a'
      c.beginPath()
      c.roundRect(1716, y + 38, 290, 120, 14)
      c.fill()
      label(c, '20–23', 1861, y + 82, 58, '#ffffff', 900, 'center')
      label(c, '番線  TRACKS', 1861, y + 134, 24, '#d2f5e6', 700, 'center')
      label(c, '東北・山形・秋田・北海道・上越・北陸新幹線   乗換口', 200, y + 78, 52, '#0c241b', 800, 'left', 1480)
      label(c, 'Tohoku / Yamagata / Akita / Hokkaido / Joetsu / Hokuriku Shinkansen Transfer', 202, y + 138, 30, '#1b4a38', 650, 'left', 1480)
    }

    // 3. [0, 816, 2048, 192] JR Central Tokaido Shinkansen Transfer Header (10.67:1 panoramic aspect — Tracks 14-19 Blue #0066cc)
    {
      const y = 816
      c.fillStyle = '#f2f6fb'
      c.fillRect(0, y, 2048, 192)
      c.fillStyle = '#0066cc'
      c.fillRect(0, y, 2048, 22)
      c.fillStyle = '#ff6b00'
      c.fillRect(0, y + 178, 2048, 14)
      // Crisp 1:1 square JR Central Shinkansen badge
      c.fillStyle = '#0066cc'
      c.beginPath()
      c.roundRect(42, y + 36, 124, 124, 16)
      c.fill()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.ellipse(104, y + 98, 36, 44, 0, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#0066cc'
      c.fillRect(76, y + 76, 56, 18)
      // Track range pill on right
      c.fillStyle = '#0066cc'
      c.beginPath()
      c.roundRect(1716, y + 38, 290, 120, 14)
      c.fill()
      label(c, '14–19', 1861, y + 82, 58, '#ffffff', 900, 'center')
      label(c, '番線  JR CENTRAL', 1861, y + 134, 24, '#d8ebff', 700, 'center')
      label(c, '東海道・山陽新幹線   のりかえ口', 200, y + 78, 58, '#0d2240', 800, 'left', 1480)
      label(c, 'Tokaido / Sanyo Shinkansen Transfer Gate  (Nozomi / Hikari / Kodama)', 202, y + 138, 30, '#1a4278', 650, 'left', 1480)
    }

    // 4. [0, 1080, 256, 384] Gate LED Green Arrow Entry Indicator (`↑` + yellow caution)
    {
      const x = 0
      const y = 1080
      c.fillStyle = '#11161d'
      c.fillRect(x, y, 256, 384)
      c.fillStyle = '#092418'
      c.fillRect(x + 14, y + 14, 228, 220)
      label(c, '↑', x + 128, y + 122, 176, '#38ff8c', 900, 'center')
      c.fillStyle = '#ffd332'
      c.fillRect(x + 10, y + 248, 236, 92)
      label(c, 'IC / きっぷ', x + 128, y + 294, 34, '#16181c', 800, 'center')
      label(c, 'PASS', x + 128, y + 362, 26, '#ffd332', 700, 'center')
    }

    // 5. [256, 1080, 256, 384] Gate LED Blue IC-Only Indicator (`IC` + yellow caution)
    {
      const x = 256
      const y = 1080
      c.fillStyle = '#11161d'
      c.fillRect(x, y, 256, 384)
      c.fillStyle = '#0086e6'
      c.fillRect(x + 14, y + 14, 228, 220)
      label(c, 'IC', x + 128, y + 122, 148, '#f0faff', 900, 'center')
      c.fillStyle = '#ffd332'
      c.fillRect(x + 10, y + 248, 236, 92)
      label(c, 'IC 専用', x + 128, y + 294, 42, '#16181c', 800, 'center')
      label(c, 'Suica / PASMO', x + 128, y + 362, 24, '#7cd8ff', 700, 'center')
    }

    // 6. [512, 1080, 256, 384] Gate LED Red Cross No-Entry Indicator (`×`)
    {
      const x = 512
      const y = 1080
      c.fillStyle = '#11161d'
      c.fillRect(x, y, 256, 384)
      c.fillStyle = '#280e12'
      c.fillRect(x + 14, y + 14, 228, 220)
      label(c, '×', x + 128, y + 122, 176, '#ff4842', 900, 'center')
      c.fillStyle = '#d9382e'
      c.fillRect(x + 10, y + 248, 236, 92)
      label(c, '通行不可', x + 128, y + 294, 40, '#ffffff', 800, 'center')
      label(c, 'NO ENTRY', x + 128, y + 362, 24, '#ff7d78', 700, 'center')
    }

    // 7. [768, 1080, 256, 384] Glowing Blue Suica / IC Card Reader Tap Pad
    {
      const x = 768
      const y = 1080
      const g = c.createRadialGradient(x + 128, y + 178, 12, x + 128, y + 178, 122)
      g.addColorStop(0, '#e8ffff')
      g.addColorStop(0.55, '#5ae8ff')
      g.addColorStop(0.8, '#08a8ff')
      g.addColorStop(1, '#101824')
      c.fillStyle = g
      c.fillRect(x, y, 256, 384)
      label(c, 'Suica', x + 128, y + 148, 56, '#0b3878', 900, 'center')
      label(c, 'IC', x + 128, y + 216, 62, '#007a3d', 900, 'center')
      label(c, 'タッチしてください', x + 128, y + 332, 24, '#ffffff', 700, 'center')
    }

    // 8. [1024, 1080, 384, 920] Luminous Milky-Glass JR Tokyo Gate Column (like b1_marunouchi_ug_gates_01.jpg!)
    {
      const x = 1024
      const y = 1080
      const g = c.createLinearGradient(x, y, x, y + 920)
      g.addColorStop(0, '#fffdf4')
      g.addColorStop(0.75, '#f2ead6')
      g.addColorStop(1, '#ded4bc')
      c.fillStyle = g
      c.fillRect(x, y, 384, 920)
      c.fillStyle = '#1d242b'
      c.fillRect(x + 28, y + 148, 328, 608)
      c.fillStyle = '#009944'
      c.fillRect(x + 104, y + 188, 176, 98)
      label(c, 'JR', x + 192, y + 237, 68, '#ffffff', 900, 'center')
      label(c, '東京駅', x + 192, y + 344, 62, '#ffffff', 800, 'center')
      label(c, 'Tokyo Station', x + 192, y + 404, 34, '#d2e2f0', 600, 'center')
      c.fillStyle = '#009944'
      c.fillRect(x + 56, y + 448, 272, 6)
      label(c, 'JR線  JR Lines', x + 192, y + 514, 34, '#ffffff', 700, 'center')
      label(c, '新幹線 Shinkansen', x + 192, y + 586, 32, '#8cd6ff', 700, 'center')
      label(c, '成田エクスプレス', x + 192, y + 656, 30, '#ff8e7a', 700, 'center')
      label(c, 'Suica / IC', x + 192, y + 716, 26, '#7df0b8', 700, 'center')
    }

    // 9. [1424, 1080, 624, 440] Fare Adjustment Machine (`のりこし精算機`) Front UI
    {
      const x = 1424
      const y = 1080
      c.fillStyle = '#e8c438'
      c.fillRect(x, y, 624, 106)
      label(c, 'のりこし精算機  ·  IC チャージ', x + 312, y + 53, 38, '#1b1d20', 800, 'center', 580)
      c.fillStyle = '#252c34'
      c.fillRect(x, y + 106, 624, 334)
      c.fillStyle = '#d8f0f4'
      c.fillRect(x + 42, y + 136, 360, 224)
      c.fillStyle = '#007a3d'
      c.fillRect(x + 42, y + 136, 360, 44)
      label(c, '精算・チャージをお選びください', x + 222, y + 158, 22, '#ffffff', 700, 'center', 340)
      c.fillStyle = '#1875c4'
      c.fillRect(x + 62, y + 200, 150, 64)
      c.fillStyle = '#0a944a'
      c.fillRect(x + 230, y + 200, 150, 64)
      label(c, 'Suica チャージ', x + 137, y + 232, 20, '#ffffff', 700, 'center', 140)
      label(c, 'のりこし精算', x + 305, y + 232, 20, '#ffffff', 700, 'center', 140)
      label(c, 'FARE ADJUSTMENT', x + 222, y + 320, 22, '#1b2d3c', 700, 'center')
      // IC card tray indicator on right
      c.fillStyle = '#1464b0'
      c.fillRect(x + 436, y + 170, 148, 156)
      label(c, 'IC', x + 510, y + 248, 62, '#ffffff', 900, 'center')
    }

    // 10. [1424, 1540, 624, 460] Staffed Gate Booth (`有人改札 · JR`) Glass Decal & Route Info
    {
      const x = 1424
      const y = 1540
      c.fillStyle = '#f4f2ea'
      c.fillRect(x, y, 624, 460)
      c.fillStyle = '#1b2632'
      c.fillRect(x, y, 624, 88)
      c.fillStyle = '#009944'
      c.fillRect(x + 24, y + 18, 86, 52)
      label(c, 'JR', x + 67, y + 44, 34, '#ffffff', 900, 'center')
      label(c, 'きっぷ・ご案内   Information', x + 132, y + 44, 32, '#ffffff', 750, 'left', 470)
      const lines: readonly [string, string, string][] = [
        ['1・2', '#f15a22', '中央線快速  Chuo Rapid'],
        ['3–6', '#9acd32', '山手線・京浜東北線  Yamanote / KT'],
        ['7–10', '#f68b1e', '上野東京ライン・東海道線'],
        ['20–23', '#00805a', '東北・上越・北陸新幹線'],
        ['14–19', '#0066cc', '東海道・山陽新幹線'],
      ]
      lines.forEach(([num, col, txt], i) => {
        const ry = y + 128 + i * 64
        c.fillStyle = col
        c.beginPath()
        c.roundRect(x + 28, ry - 22, 112, 44, 8)
        c.fill()
        label(c, num, x + 84, ry, 28, '#ffffff', 800, 'center', 100)
        label(c, txt, x + 158, ry, 26, '#1c242c', 700, 'left', 440)
      })
    }
  })
}

// --- Sculpted JR East stainless automatic ticket gate housing (strictly inside 1.64 x 0.32 m fixture) ---
function createCabinetGeo() {
  const s = new T.Shape()
  s.moveTo(-0.6, 0.06)
  s.lineTo(0.6, 0.06)
  s.lineTo(0.6, 0.24)
  s.bezierCurveTo(0.6, 0.32, 0.69, 0.33, 0.69, 0.42)
  s.lineTo(0.77, 0.42)
  s.lineTo(0.77, 0.72)
  s.lineTo(0.69, 0.72)
  s.lineTo(0.69, 0.82)
  s.quadraticCurveTo(0.69, 0.9, 0.6, 0.9)
  s.lineTo(-0.6, 0.9)
  s.quadraticCurveTo(-0.69, 0.9, -0.69, 0.82)
  s.lineTo(-0.69, 0.72)
  s.lineTo(-0.77, 0.72)
  s.lineTo(-0.77, 0.42)
  s.lineTo(-0.69, 0.42)
  s.bezierCurveTo(-0.69, 0.33, -0.6, 0.32, -0.6, 0.24)
  s.closePath()
  return new T.ExtrudeGeometry(s, {
    depth: 0.256,
    curveSegments: 4,
    bevelSegments: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008,
  }).translate(0, 0, -0.128)
}

// JR East signature green swinging ticket-gate flap (origin at hinge)
function createFlapGeo() {
  const s = new T.Shape()
  s.moveTo(0, -0.16)
  s.lineTo(0.56, -0.16)
  s.quadraticCurveTo(0.6, -0.16, 0.6, -0.12)
  s.lineTo(0.6, 0.12)
  s.quadraticCurveTo(0.6, 0.16, 0.56, 0.16)
  s.lineTo(0, 0.16)
  s.closePath()
  const geo = new T.ExtrudeGeometry(s, {
    depth: 0.018,
    curveSegments: 4,
    bevelSize: 0.004,
    bevelThickness: 0.003,
    bevelSegments: 1,
  })
  const normal = geo.getAttribute('normal')
  const col = new T.BufferAttribute(new Float32Array(normal.count * 3), 3)
  const jrGreen = new T.Color(0x0b9b4d)
  const whiteEdge = new T.Color(0xf4f8f5)
  for (let i = 0; i < col.count; i++) {
    const c = Math.abs(normal.getZ(i)) > 0.9 ? jrGreen : whiteEdge
    col.setXYZ(i, c.r, c.g, c.b)
  }
  geo.setAttribute('color', col)
  return geo.translate(0, 0, -0.009).rotateY(-Math.PI / 2)
}

// --- Render all 10 JR Ticket Gates, Staffed Booths, Fare-Adjustment Machines, & Headers ---
function buildAllTicketGates(
  root: T.Group,
  b: Batch,
  atlas: GateAtlas,
) {
  const cabinetGeo = createCabinetGeo()
  const flapGeo = createFlapGeo()
  const flapMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.12 })

  const totalFlaps = gates.length * LANES.length * 4
  const flapMesh = new T.InstancedMesh(flapGeo, flapMat, totalFlaps)
  flapMesh.name = 'Tokyo JR Gate Swinging Flaps'
  flapMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  flapMesh.userData.slideReach = 0.66
  flapMesh.frustumCulled = false
  root.add(flapMesh)

  const silver = 0xcad0d2
  const graphite = 0x24292e
  const jrGreen = 0x0a944a
  const suicaBlue = 0x1680d4

  gates.forEach((g: TicketGate, gIdx: number) => {
    const { x, y, z, yaw, sign, min, max } = g
    const pt = (u: number, v: number): [number, number] => localPoint(x, z, yaw, u, v)

    // 1. 9 Automatic Ticket Gate Cabinets forming 8 open walkable lanes (strictly within 1.64 x 0.32 m)
    for (let i = -4; i <= 4; i++) {
      const v = i * PITCH
      const [cx, cz] = pt(0, v)
      b.block(cx, y, cz, 1, 1, 1, silver, steel, yaw, 0, 0, cabinetGeo)
      b.block(cx, y + 0.032, cz, 1.24, 0.064, 0.28, graphite, solid, yaw)
      b.block(cx, y + 0.915, cz, 1.24, 0.028, 0.26, graphite, steel, yaw)
      // Central glass-topped slim ridge divider
      b.block(cx, y + 0.96, cz, 1.18, 0.065, 0.024, 0x3b4248, steel, yaw)
      // Subtle JR East green vertical nose accent trim on both ends
      for (const d of [-1, 1]) {
        const [nx, nz] = pt(d * 0.72, v)
        b.block(nx, y + 0.81, nz, 0.12, 0.16, 0.25, jrGreen, steel, yaw)
      }
      contact(b, cx, y, cz, 1.9, 0.62)
    }

    // 2. Per-lane Glowing Blue Suica/IC Tap Pads + Green Arrow / Blue IC / Red X Indicators
    LANES.forEach((laneV, lIdx) => {
      const icOnly = lIdx >= 1 && lIdx <= 6
      for (const d of [-1, 1]) {
        // Right-hand side of cabinet serves this lane
        const vSide = laneV - d * (PITCH * 0.5 - 0.075)
        // Slanted glowing blue Suica/IC card tap pad on top deck (on passenger's right hand!)
        const [px, pz] = pt(d * 0.5, vSide)
        b.block(px, y + 0.935, pz, 0.21, 0.034, 0.132, icOnly ? suicaBlue : graphite, steel, yaw, 0, -d * 0.12)
        b.block(px, y + 0.955, pz, 0.15, 0.008, 0.114, 0x4ae6ff, glow, yaw, 0, -d * 0.12)
        const faceYaw = yaw + d * Math.PI * 0.5
        atlas.addQuad(px, y + 0.962, pz, 0.112, 0.148, faceYaw, -Math.PI * 0.5 + 0.12, 768, 1080, 256, 384)
        // Front vertical LED lane indicator (facing approaching passenger along d)
        const [ix, iz] = pt(d * 0.785, vSide)
        // Lane 0 is exit-only on public side (-sign); lane 7 is entry-only on paid side (+sign)
        const isRed = (lIdx === 0 && d === -sign) || (lIdx === LANES.length - 1 && d === sign)
        const atlasX = isRed ? 512 : icOnly ? 256 : 0
        atlas.addWall(ix, y + 0.57, iz, 0.128, 0.192, faceYaw, atlasX, 1080, 256, 384)
      }
      // Flush floor tactile threshold bar on approach (h = 0.016 m -> zero walk obstruction)
      for (const d of [-1, 1]) {
        const [tx, tz] = pt(d * 1.15, laneV)
        b.block(tx, y + 0.012, tz, 0.28, 0.016, 0.92, icOnly ? 0x2c78b8 : 0xdcb036, solid, yaw)
      }
    })

    // 3. Flanking Staffed Glass Booth (`有人改札`) & Fare-Adjustment Machine (`のりこし精算機`)
    // Strictly inside |v| in [6.66, min(|end|, 7.88)], |u| <= 0.72!
    const is1f = y === 0
    const capH = is1f ? 3.4 : 2.95
    for (const side of [-1, 1] as const) {
      const end = side < 0 ? min : max
      const limit = Math.abs(end)
      const boothInner = 6.66
      const boothOuter = Math.min(limit, 7.88)
      const boothSpan = boothOuter - boothInner
      if (boothSpan > 0.2) {
        const vMid = side * (boothInner + boothSpan * 0.5)
        const [bx, bz] = pt(0, vMid)
        // Brushed stainless structural booth frame + luminous milky-glass JR Tokyo pillar (inner face!)
        b.block(bx, y + capH * 0.5, bz, 1.42, capH, boothSpan - 0.04, 0x3b4248, steel, yaw)
        if (side > 0) {
          // Staffed Glass Booth (`有人改札`) with transparent glass front, warm interior glow & counter
          b.block(bx, y + 0.52, bz, 1.38, 1.02, boothSpan - 0.08, 0xd8d3c8, solid, yaw)
          b.block(bx, y + 1.82, bz, 1.38, 1.56, boothSpan - 0.08, 0x9ac4d2, glass, yaw)
          b.block(bx, y + 2.66, bz, 1.44, 0.12, boothSpan - 0.02, 0x2c3238, steel, yaw)
          b.block(bx, y + 2.55, bz, 1.1, 0.05, boothSpan - 0.24, 0xfff0cc, glow, yaw)
          // Route & info chart on outer public face of booth
          const [rx, rz] = pt(-sign * 0.725, vMid)
          atlas.addWall(rx, y + 1.54, rz, Math.min(boothSpan - 0.16, 1.04), 0.84, yaw + (-sign * Math.PI) / 2, 1424, 1540, 624, 460)
        } else {
          // Paid side: Fare Adjustment Machine (`のりこし精算機`); Public side: Milky JR Tokyo light column
          const [fx, fz] = pt(sign * 0.725, vMid)
          atlas.addWall(fx, y + 1.32, fz, Math.min(boothSpan - 0.14, 1.06), 0.96, yaw + (sign * Math.PI) / 2, 1424, 1080, 624, 440)
          const [px2, pz2] = pt(-sign * 0.725, vMid)
          atlas.addWall(px2, y + 1.56, pz2, Math.min(boothSpan - 0.14, 1.06), 2.58, yaw + (-sign * Math.PI) / 2, 1024, 1080, 384, 920)
        }
        // Luminous milky-glass JR Tokyo light column facing the gate lanes (at |v| = 6.66)
        const [lx, lz] = pt(0, side * (boothInner + 0.02))
        atlas.addWall(lx, y + 1.56, lz, 0.96, 2.56, yaw + (side > 0 ? Math.PI : 0), 1024, 1080, 384, 920)
      }

      // 4. Continuous Glass Fare Barrier Screens from boothOuter out to |end| (strictly inside |u| <= 0.20)
      if (limit > boothOuter + 0.08) {
        const barLen = limit - boothOuter
        const vBar = side * (boothOuter + barLen * 0.5)
        const [gx, gz] = pt(0, vBar)
        const barH = is1f ? 2.48 : 2.45
        b.block(gx, y + 0.12, gz, 0.24, 0.24, barLen, 0x4a5056, steel, yaw)
        b.block(gx, y + barH * 0.5 + 0.06, gz, 0.06, barH - 0.22, barLen - 0.04, 0x98bbc6, glass, yaw)
        b.block(gx, y + 1.24, gz, 0.14, 0.06, barLen, 0x9ba4aa, steel, yaw)
        b.block(gx, y + barH, gz, 0.18, 0.09, barLen, 0x525a62, steel, yaw)
        const posts = Math.max(1, Math.ceil(barLen / 1.9))
        for (let k = 0; k <= posts; k++) {
          const vp = side * (boothOuter + (barLen * k) / posts)
          const [px3, pz3] = pt(0, vp)
          b.block(px3, y + barH * 0.5, pz3, 0.11, barH, 0.07, 0x5d666e, steel, yaw)
        }
      }
    }

    // 5. Overhead Illuminated Bilingual Gate Header Fascia (flush beneath ceiling, strictly above cameraCeiling!)
    const headerY = is1f ? y + 4.76 : y + 3.82
    const headerH = is1f ? 0.5 : 0.34
    const headerSpan = 14.8
    const [hx, hz] = pt(0, 0)
    b.block(hx, headerY, hz, 0.34, headerH + 0.06, headerSpan, 0x181e26, steel, yaw)
    b.block(hx, headerY - headerH * 0.5 - 0.03, hz, 0.2, 0.032, headerSpan - 0.4, 0xfff3d8, glow, yaw)
    // Slim ceiling suspension brackets
    const ceilY = is1f ? 5.12 : y + 4.04
    const rodLen = Math.max(0.08, ceilY - (headerY + headerH * 0.5))
    for (const rv of [-6.4, -2.2, 2.2, 6.4]) {
      const [rx, rz] = pt(0, rv)
      b.block(rx, headerY + headerH * 0.5 + rodLen * 0.5, rz, 0.055, rodLen, 0.055, 0x5a636c, steel, yaw)
    }
    // Double-sided exact 1:1 gate header print from atlas (1024 x 96 -> 10.667:1 aspect ratio)
    const ax = (gIdx % 2) * 1024
    const ay = Math.floor(gIdx / 2) * 96
    const printW = headerH * (1024 / 96)
    for (const side of [-1, 1]) {
      const [sx, sz] = pt(side * 0.18, 0)
      atlas.addWall(sx, headerY, sz, printW, headerH, yaw + (side * Math.PI) / 2, ax, ay, 1024, 96)
    }
  })

  // Pre-build flap animation updater (updates ONLY lanes when their open factor changes)
  const lastOpen = new Float32Array(gates.length * LANES.length).fill(-1)
  const mat4 = new T.Matrix4()
  const rotY = new T.Matrix4()
  const posV = new T.Vector3()

  function updateFlaps(p: Pos) {
    let dirty = false
    for (let gIdx = 0; gIdx < gates.length; gIdx++) {
      const g = gates[gIdx]
      const onLevel = Math.abs(p.y - g.y) < 3.5
      const [u, v] = onLevel ? localPoint(0, 0, -g.yaw, p.x - g.x, p.z - g.z) : [99, 99]
      for (let lIdx = 0; lIdx < LANES.length; lIdx++) {
        const laneV = LANES[lIdx]
        const dist = onLevel ? Math.hypot(u, (v - laneV) * 1.35) : 99
        const open = 1 - T.MathUtils.smoothstep(dist, 1.6, 3.8)
        const key = gIdx * LANES.length + lIdx
        if (Math.abs(open - lastOpen[key]) < 0.002) continue
        lastOpen[key] = open
        dirty = true
        let inst = key * 4
        for (const end of [-1, 1]) {
          for (const side of [-1, 1]) {
            const localAngle = (side < 0 ? Math.PI : 0) + side * end * open * Math.PI * 0.5
            const [fx, fz] = localPoint(g.x, g.z, g.yaw, end * 0.16, laneV - side * (PITCH * 0.5 - 0.145))
            rotY.makeRotationY(g.yaw + localAngle)
            posV.set(fx, g.y + 0.58, fz)
            mat4.copy(rotY).setPosition(posV)
            flapMesh.setMatrixAt(inst++, mat4)
          }
        }
      }
    }
    if (dirty) flapMesh.instanceMatrix.needsUpdate = true
  }

  // Initialize all flaps in neutral closed position
  updateFlaps({ x: 9999, y: 9999, z: 9999 })
  return updateFlaps
}

// --- Render all fareWalls (architectural glass & stainless fare-boundary partitions) ---
function buildFareWalls(b: Batch) {
  for (const w of fareWalls) {
    const cx = (w.x0 + w.x1) * 0.5
    const cz = (w.z0 + w.z1) * 0.5
    const spanX = w.x1 - w.x0
    const spanZ = w.z1 - w.z0
    const alongZ = spanZ > spanX
    const len = alongZ ? spanZ : spanX
    const thick = Math.min(alongZ ? spanX : spanZ, 0.28)
    // At x = 0 (Marunouchi Brick East Facade), keep barrier glazed & sleek (2.55 m) so brick arches stay open to view!
    const isMarunouchi1f = w.y === 0 && Math.abs(cx) < 0.5
    const h = isMarunouchi1f ? 2.55 : Math.min(w.height ?? 2.6, w.y < 0 ? 3.7 : 4.5)

    // Stainless base plinth, tempered clear glass barrier, transom & cap rail strictly inside [x0, x1] x [z0, z1]
    b.block(cx, w.y + 0.12, cz, alongZ ? thick : len, 0.24, alongZ ? len : thick, 0x454c54, steel)
    b.block(cx, w.y + h * 0.5 + 0.08, cz, alongZ ? 0.05 : len - 0.04, h - 0.24, alongZ ? len - 0.04 : 0.05, 0x90b6c4, glass)
    b.block(cx, w.y + 1.24, cz, alongZ ? 0.14 : len, 0.06, alongZ ? len : 0.14, 0x8d979f, steel)
    b.block(cx, w.y + h - 0.04, cz, alongZ ? thick * 0.85 : len, 0.09, alongZ ? len : thick * 0.85, 0x525a62, steel)

    const step = 2.2
    const n = Math.max(1, Math.ceil(len / step))
    for (let i = 0; i <= n; i++) {
      const f = i / n
      const px = alongZ ? cx : w.x0 + len * f
      const pz = alongZ ? w.z0 + len * f : cz
      b.block(px, w.y + h * 0.5, pz, alongZ ? 0.12 : 0.075, h, alongZ ? 0.075 : 0.12, 0x5b646c, steel)
    }
  }
}

// --- Render 1F Shinkansen Transfer Dividers & Overhead Portals (x ≈ 95 JR East Green & x ≈ 131 JR Central Blue) ---
function buildShinkansenPortals(b: Batch, atlas: GateAtlas) {
  const shinkWalls = concourseObstacles.filter((o) => o.kind === 'shinkansen-wall')

  for (const w of shinkWalls) {
    const cx = (w.x0 + w.x1) * 0.5
    const cz = (w.z0 + w.z1) * 0.5
    const width = w.x1 - w.x0
    const len = w.z1 - w.z0
    const h = w.height ?? 4.4
    const isEastTohoku = cx < 110
    const accent = isEastTohoku ? 0x00805a : 0x0066cc
    const secondary = isEastTohoku ? 0x62c898 : 0xff6b00

    // Sleek stainless & architectural glass partition wall strictly inside [w.x0, w.x1] x [w.z0, w.z1]
    b.block(cx, 0.2, cz, width - 0.08, 0.4, len - 0.04, 0x3b424a, steel)
    b.block(cx, h - 0.44, cz, width - 0.04, 0.88, len - 0.04, 0x202832, steel)
    b.block(cx, h - 0.9, cz, width - 0.02, 0.08, len - 0.04, accent, glow)
    b.block(cx, 2.0, cz, 0.08, 3.2, len - 0.12, 0x8eb8c8, glass)
    // Structural brushed stainless columns every 6 m
    const cols = Math.max(2, Math.round(len / 6))
    for (let i = 0; i <= cols; i++) {
      const pz = w.z0 + 0.25 + ((len - 0.5) * i) / cols
      b.block(cx, h * 0.5, pz, width - 0.14, h, 0.26, 0x737d86, steel)
    }

    // Authentic decorative Shinkansen Transfer Gate banks tucked strictly INSIDE the divider ends!
    // (Leaves all 6 baked transfer passageways 100% unobstructed while showing authentic transfer gate consoles!)
    for (const endZ of [w.z0 + 0.55, w.z1 - 0.55]) {
      b.block(cx, 0.56, endZ, width - 0.12, 0.96, 0.72, 0xc8cfd4, steel)
      b.block(cx, 1.06, endZ, width - 0.16, 0.05, 0.68, accent, steel)
      b.block(cx, 0.78, endZ, width - 0.06, 0.16, 0.24, secondary, glow)
      // Blue/green Suica/EX-IC card transfer reader glow
      for (const sx of [-1, 1]) {
        b.block(cx + sx * (width * 0.32), 1.09, endZ, 0.2, 0.02, 0.28, 0x4ae6ff, glow)
      }
    }
  }

  // Overhead Illuminated Shinkansen Transfer Portal Gantries spanning ALL 6 open passages!
  // Mounted flush beneath 1F ceiling (y = 4.78 m, bottom at 4.46 m >= cameraCeiling 4.5 m -> ZERO sightline hits!)
  const portalConfigs: readonly {
    x: number
    z0: number
    z1: number
    accent: number
    atlasY: number
    floorCol: number
  }[] = [
    // x = 95 JR East Tohoku / Joetsu / Hokuriku Shinkansen (Green #00805a)
    { x: 95, z0: -92.8, z1: -68.2, accent: 0x00805a, atlasY: 600, floorCol: 0x1b7a58 },
    { x: 95, z0: -15.8, z1: 15.8, accent: 0x00805a, atlasY: 600, floorCol: 0x1b7a58 },
    { x: 95, z0: 68.2, z1: 92.8, accent: 0x00805a, atlasY: 600, floorCol: 0x1b7a58 },
    // x = 131 JR Central Tokaido / Sanyo Shinkansen (Blue #0066cc)
    { x: 131, z0: -92.8, z1: -64.2, accent: 0x0066cc, atlasY: 816, floorCol: 0x1664b5 },
    { x: 131, z0: -17.8, z1: 17.8, accent: 0x0066cc, atlasY: 816, floorCol: 0x1664b5 },
    { x: 131, z0: 64.2, z1: 92.8, accent: 0x0066cc, atlasY: 816, floorCol: 0x1664b5 },
  ]

  for (const p of portalConfigs) {
    const cz = (p.z0 + p.z1) * 0.5
    const span = p.z1 - p.z0
    const signH = 0.54
    const signW = signH * (2048 / 192) // 5.76 m exact 1:1 aspect ratio matching 2048x192 atlas strip!
    // Continuous overhead dark-steel transfer gantry beam tucked flush beneath 1F ceiling (y = 4.79 m, bottom = 4.49 m)
    b.block(p.x, 4.79, cz, 0.42, 0.6, span, 0x1c232c, steel)
    b.block(p.x, 4.48, cz, 0.46, 0.045, span, p.accent, glow)
    b.block(p.x, 5.1, cz, 0.46, 0.045, span, 0xfff0d0, glow)
    // Double-sided exact 1:1 illuminated Shinkansen transfer header boards
    for (const sx of [-1, 1]) {
      atlas.addWall(p.x + sx * 0.22, 4.79, cz, signW, signH, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0, p.atlasY, 2048, 192)
    }
    // Flush floor colored transfer threshold band (h = 0.014 m -> zero obstruction)
    b.block(p.x, 0.01, cz, 0.56, 0.014, span - 0.6, p.floorCol, solid)
  }
}

export function gatesArt(scene: T.Object3D): (time: number, pos: Pos) => void {
  const root = new T.Group()
  root.name = 'Tokyo JR Ticket Gates & Shinkansen Portals'
  scene.add(root)

  const b = new Batch(root)
  const atlas = new GateAtlas(2048, 2048)

  const updateFlaps = buildAllTicketGates(root, b, atlas)
  buildFareWalls(b)
  buildShinkansenPortals(b, atlas)

  b.finish()

  const atlasTex = buildGateAtlasTexture()
  const atlasMesh = atlas.build(atlasTex, 'Tokyo Gates & Shinkansen Signage Atlas')
  root.add(atlasMesh)

  return (_time: number, pos: Pos) => {
    updateFlaps(pos)
  }
}
