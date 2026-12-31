import * as T from 'three'
import { Batch, canvas, glass, glow, label, random, solid, steel, steelGray } from '../../../core/art.ts'
import { cabinLayer, liftFloor, type LiftRide } from '../../../core/lift.ts'
import { localPoint, type Pos } from '../../../core/world.ts'
import { tokyoLifts, type TokyoLift } from './index.ts'

const PI = Math.PI
const SIDES = [-1, 1] as const

// --- Minimal single-draw-call UV Atlas for lift plaques, pictograms, & shared live LED indicators ---
class LiftAtlas {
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
    const hw = w * 0.5
    const hh = h * 0.5
    const u0 = (px + 0.5) / this.W
    const u1 = (px + pw - 0.5) / this.W
    const v1 = 1 - (py + 0.5) / this.H
    const v0 = 1 - (py + ph - 0.5) / this.H
    const pts: readonly [number, number, number, number][] = [
      [-hw, -hh, u0, v0],
      [hw, -hh, u1, v0],
      [hw, hh, u1, v1],
      [-hw, hh, u0, v1],
    ]
    for (const [lx, ly, u, v] of pts) {
      this.pos.push(x + lx * c, y + ly, z - lx * s)
      this.norm.push(s, 0, c)
      this.uv.push(u, v)
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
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

// Brushed stainless elevator door texture with recessed dark sight glass & yellow safety mark
function brushedDoorMaterial() {
  const rng = random(20261215)
  const map = canvas(384, 1280, (c) => {
    const g = c.createLinearGradient(0, 0, 384, 0)
    g.addColorStop(0, '#969da2')
    g.addColorStop(0.2, '#dadbd4')
    g.addColorStop(0.55, '#b8bcc0')
    g.addColorStop(0.92, '#a4a8ab')
    g.addColorStop(1, '#7e8388')
    c.fillStyle = g
    c.fillRect(0, 0, 384, 1280)
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = rng() < 0.5 ? '#faf6ef20' : '#26303814'
      c.fillRect(0, rng() * 1280, rng() * 384, 0.5 + rng() * 0.9)
    }
    // Recessed vertical safety vision glass
    for (const [pad, col] of [
      [0, '#727a80'],
      [4, '#f0f2ee'],
      [10, '#1e242a'],
      [18, '#2d3f4c'],
    ] as const) {
      c.fillStyle = col
      c.beginPath()
      c.roundRect(102 + pad, 176 + pad, 180 - pad * 2, 780 - pad * 2, 26)
      c.fill()
    }
    // Subtle diagonal glass highlight
    c.fillStyle = '#c8ecff22'
    c.beginPath()
    c.moveTo(120, 360)
    c.lineTo(264, 224)
    c.lineTo(264, 420)
    c.lineTo(120, 560)
    c.fill()
    // JR East Tokyo green accent waist stripe & yellow door caution sticker
    c.fillStyle = '#009944'
    c.fillRect(0, 992, 384, 24)
    c.fillStyle = '#ffd238'
    c.fillRect(108, 1034, 168, 56)
    label(c, 'ドアに注意', 192, 1062, 26, '#14181c', 800, 'center', 152)
    // Lower stainless kick plate ribs
    for (let i = 0; i < 10; i++) {
      c.fillStyle = i % 2 ? '#687075' : '#b2b8bc'
      c.fillRect(8, 1178 + i * 9, 368, 7)
    }
  })
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.32,
    metalness: 0.46,
  })
}

// Static plaque + accessibility pictogram atlas for all 23 Tokyo Station lifts
function buildLiftStaticAtlas() {
  return canvas(2048, 2048, (c) => {
    c.fillStyle = '#182028'
    c.fillRect(0, 0, 2048, 2048)

    // 23 lift header plaques in 2 columns x 12 rows (each 1024 x 84 -> y in [0, 1008], strictly above 1040!)
    tokyoLifts.forEach((lift, idx) => {
      const col = idx % 2
      const row = Math.floor(idx / 2)
      const x = col * 1024
      const y = row * 84
      const bg = lift.paid ? '#141e28' : '#f5d248'
      const fg = lift.paid ? '#ffffff' : '#181c22'
      const sub = lift.paid ? '#b8cee0' : '#323842'
      c.fillStyle = bg
      c.fillRect(x, y, 1024, 84)
      c.fillStyle = lift.paid ? '#009944' : '#1b242e'
      c.fillRect(x, y, 18, 84)
      // Elevator pictogram badge
      c.strokeStyle = fg
      c.lineWidth = 5
      c.strokeRect(x + 36, y + 10, 64, 64)
      label(c, 'EV', x + 68, y + 44, 32, fg, 900, 'center')
      // Stops range badge
      const floorRange = lift.numbers.map(liftFloor).join('・')
      c.fillStyle = lift.paid ? '#273848' : '#181c22'
      c.beginPath()
      c.roundRect(x + 122, y + 12, 218, 60, 11)
      c.fill()
      label(c, floorRange, x + 231, y + 42, 25, '#ffffff', 800, 'center', 202)
      // Lift Japanese & English name
      label(c, lift.name['zh-CN'], x + 360, y + 29, 28, fg, 800, 'left', 640)
      label(c, lift.name.en, x + 360, y + 62, 19, sub, 600, 'left', 640)
    })

    // [0, 1040, 256, 256] Wheelchair / Barrier-Free Accessibility Pictogram
    {
      const x = 0
      const y = 1040
      c.fillStyle = '#184480'
      c.fillRect(x, y, 256, 256)
      c.strokeStyle = '#ffffff'
      c.lineWidth = 16
      c.beginPath()
      c.arc(x + 98, y + 148, 56, 0.3, 4.15)
      c.stroke()
      c.beginPath()
      c.moveTo(x + 104, y + 72)
      c.lineTo(x + 112, y + 132)
      c.lineTo(x + 168, y + 132)
      c.lineTo(x + 196, y + 194)
      c.lineTo(x + 224, y + 188)
      c.moveTo(x + 108, y + 102)
      c.lineTo(x + 158, y + 102)
      c.stroke()
      c.fillStyle = '#ffffff'
      c.beginPath()
      c.arc(x + 106, y + 44, 20, 0, PI * 2)
      c.fill()
    }

    // [280, 1040, 384, 620] Priority Use Notice (`優先のお願い`)
    {
      const x = 280
      const y = 1040
      c.fillStyle = '#faf6ec'
      c.fillRect(x, y, 384, 620)
      c.fillStyle = '#007a3d'
      c.fillRect(x, y, 384, 92)
      label(c, '優先のお願い', x + 192, y + 46, 44, '#ffffff', 800, 'center', 340)
      label(c, 'エレベーターは', x + 192, y + 178, 34, '#1b2632', 700, 'center')
      label(c, 'お年寄り・お体の不自由な方', x + 192, y + 236, 26, '#1b2632', 700, 'center', 350)
      label(c, 'ベビーカーをご利用の方', x + 192, y + 286, 26, '#1b2632', 700, 'center', 350)
      label(c, '優先にご利用ください', x + 192, y + 356, 32, '#007a3d', 800, 'center', 350)
      c.fillStyle = '#184480'
      c.fillRect(x + 36, y + 416, 312, 8)
      label(c, 'PRIORITY USE', x + 192, y + 492, 40, '#184480', 800, 'center')
      label(c, 'JR EAST TOKYO STATION', x + 192, y + 562, 24, '#445262', 650, 'center')
    }
  })
}

// --- Shared Live LED Floor Indicator Canvas (512 x 512 -> 2 x 12 cells for all 23 lift banks in 1 DC!) ---
function createSharedLedAtlas() {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#12181e'
    c.fillRect(0, 0, 512, 512)
  })
  const ctx = map.image.getContext('2d')!
  const lastText = Array<string>(tokyoLifts.length).fill('')

  function cellRect(bankIdx: number): [number, number, number, number] {
    const col = bankIdx % 2
    const row = Math.floor(bankIdx / 2)
    return [col * 256, row * 42, 256, 42]
  }

  function show(bankIdx: number, floorNum: number, arrow: number) {
    const text = liftFloor(floorNum) + (arrow > 0 ? ' ↑' : arrow < 0 ? ' ↓' : '')
    if (lastText[bankIdx] === text) return
    lastText[bankIdx] = text
    const [x, y, w, h] = cellRect(bankIdx)
    ctx.fillStyle = '#12181e'
    ctx.fillRect(x, y, w, h)
    label(ctx, text, x + w * 0.5, y + h * 0.5 + 1, 28, '#ffbb4a', 750, 'center', w - 24)
    map.needsUpdate = true
  }

  tokyoLifts.forEach((l, i) => show(i, l.numbers[0], 0))
  return { map, cellRect, show }
}

// --- Moving Through-Car Tokyo Station Elevator Cabin (cabinLayer = 1, hidden when not riding) ---
function createTokyoLiftCabin() {
  const group = new T.Group()
  group.name = 'Tokyo Station lift cabin'
  const b = new Batch(group)

  const graphite = 0x262c34
  const chrome = 0xc9d0d4
  const ivoryPanel = 0xdce0de
  const jrGreen = 0x009944

  // Live interior LED floor readout canvas
  const readoutMap = canvas(512, 128, () => {})
  const readoutCtx = readoutMap.image.getContext('2d')!
  const readoutMat = new T.MeshBasicMaterial({ map: readoutMap, toneMapped: false })
  let lastReadout = ''
  const updateReadout = (floor: string, motion: number) => {
    const key = floor + ':' + motion
    if (key === lastReadout) return
    lastReadout = key
    readoutCtx.fillStyle = '#0c141a'
    readoutCtx.fillRect(0, 0, 512, 128)
    if (motion) {
      readoutCtx.fillStyle = '#ffae38'
      label(readoutCtx, motion > 0 ? '▲' : '▼', 76, 66, 68, '#ffae38', 800, 'center')
    }
    label(readoutCtx, floor, 196, 66, 92, '#ffbf4c', 800, 'center', 150)
    readoutCtx.fillStyle = '#5c6874'
    readoutCtx.fillRect(284, 18, 3, 92)
    const [jp, en] =
      floor === '7F'
        ? ['7F 丸の内ハウス テラス', '7F Shin-Maru Terrace']
        : floor === '6F'
          ? ['6F KITTE ガーデン', '6F KITTE Garden']
          : floor === '5F'
            ? ['5F 丸ビル展望テラス', '5F Marubiru Terrace']
            : floor === 'B5'
              ? ['総武地下ホーム', 'B5F Sobu Platforms']
              : floor === 'B4'
                ? ['地下4階・コンコース', 'B4F Deep Level']
                : floor === 'B2'
                  ? ['地下2階・バスターミナル/連絡', 'B2F Bus / Transfer']
                  : floor === 'B1'
                    ? ['地下1階・GRANSTA / 商業', 'B1F Concourse']
                    : floor === '3F'
                      ? ['中央線 1・2番線', 'Chuo Line 1-2']
                      : floor === '2F'
                        ? ['2階・ホーム / デッキ / 商業', '2F Platforms / Deck']
                        : ['1階・改札階 / 広場', '1F Concourse / Plaza']
    label(readoutCtx, jp, 398, 46, 34, '#ffffff', 750, 'center', 214)
    label(readoutCtx, en, 398, 92, 24, '#b8d4e8', 600, 'center', 214)
    readoutMap.needsUpdate = true
  }
  updateReadout('1F', 0)

  // Live interior floor button panel canvas (adapts cleanly to 2, 3, or 4 stops!)
  const buttonsMap = canvas(512, 144, () => {})
  const buttonsCtx = buttonsMap.image.getContext('2d')!
  const buttonsMat = new T.MeshBasicMaterial({ map: buttonsMap, toneMapped: false })
  let lastButtons = ''
  const updateButtons = (stops: readonly string[], dest: string) => {
    const key = stops.join(',') + '|' + dest
    if (key === lastButtons) return
    lastButtons = key
    buttonsCtx.fillStyle = '#242b32'
    buttonsCtx.fillRect(0, 0, 512, 144)
    const step = stops.length >= 4 ? 118 : 152
    const bw = stops.length >= 4 ? 98 : 116
    stops.forEach((fl, i) => {
      const cx = 256 + (i - (stops.length - 1) * 0.5) * step
      const lit = fl === dest
      buttonsCtx.fillStyle = lit ? '#ffae2b' : '#b8c4cc'
      buttonsCtx.beginPath()
      buttonsCtx.roundRect(cx - bw * 0.5, 16, bw, 112, 18)
      buttonsCtx.fill()
      buttonsCtx.fillStyle = '#141a20'
      buttonsCtx.beginPath()
      buttonsCtx.roundRect(cx - (bw - 18) * 0.5, 26, bw - 18, 92, 12)
      buttonsCtx.fill()
      label(buttonsCtx, fl, cx, 74, stops.length >= 4 ? 42 : 52, lit ? '#ffc85a' : '#ffffff', 800, 'center', bw - 24)
    })
    buttonsMap.needsUpdate = true
  }
  updateButtons(['B1', '1F'], '1F')

  // Tokyo Station interior elevator directory plaque
  const dirMat = new T.MeshBasicMaterial({
    toneMapped: false,
    map: canvas(384, 480, (c) => {
      c.fillStyle = '#faf8f2'
      c.fillRect(0, 0, 384, 480)
      c.fillStyle = '#009944'
      c.fillRect(0, 0, 384, 96)
      label(c, '東京駅', 28, 48, 48, '#ffffff', 800)
      label(c, 'Tokyo Station', 356, 52, 24, '#e6f6ec', 650, 'right')
      label(c, 'エレベーター', 192, 186, 46, '#141c24', 800, 'center')
      label(c, 'JR EAST ELEVATOR', 192, 240, 26, '#384654', 650, 'center')
      c.fillStyle = '#184480'
      c.fillRect(48, 286, 288, 6)
      label(c, 'ドアは両側にあります', 192, 356, 30, '#141c24', 750, 'center')
      c.fillStyle = '#ffd238'
      c.fillRect(0, 412, 384, 68)
      label(c, 'THROUGH-CAR ELEVATOR', 192, 446, 24, '#14181c', 750, 'center')
    }),
  })

  // Cabin floor, non-slip mat, ceiling frame & warm LED diffuser panels (2.40 x 2.46 x 2.82 m)
  b.block(0, 0.012, 0, 2.4, 0.024, 2.82, graphite, solid)
  b.block(0, 0.026, 0, 2.22, 0.008, 2.42, 0x86929b, solid)
  b.block(0, 2.46, 0, 2.4, 0.072, 2.82, chrome, steel)
  for (const s of SIDES) {
    for (let i = -1; i <= 1; i++) {
      b.block(s * 0.5, 2.41, i * 0.72, 0.92, 0.02, 0.66, 0xf8fcff, glow)
    }
    // Side walls with horizontal brushed stainless handrail & barrier-free low control strip
    const wx = s * 1.17
    b.block(wx, 1.23, 0, 0.05, 2.44, 2.82, ivoryPanel, steel)
    b.block(wx - s * 0.03, 0.14, 0, 0.02, 0.24, 2.74, chrome, steel)
    b.block(wx - s * 0.03, 2.34, 0, 0.02, 0.024, 2.5, 0xe8f6ff, glow)
    b.pipe(wx - s * 0.11, 0.86, -1.08, wx - s * 0.11, 0.86, 1.08, 0.042, chrome, steel)
    // Low side wheelchair control panel
    b.block(wx - s * 0.04, 1.06, 0, 0.03, 0.24, 0.96, graphite, steel)
    b.wall(wx - s * 0.06, 1.06, 0, 0.44, 0.125, -s * PI * 0.5, buttonsMat)

    // Both end walls (+Z and -Z through-car returns framing the 1.18 m wide sliding door opening)
    const wz = s * 1.405
    const inRot = s > 0 ? PI : 0
    for (const d of SIDES) {
      b.block(d * 0.89, 1.12, wz - s * 0.09, 0.62, 2.22, 0.08, ivoryPanel, steel)
      b.block(d * 0.59, 1.12, wz - s * 0.13, 0.03, 2.22, 0.02, graphite, steel)
    }
    // Upper transom & interior LED readout
    b.block(0, 2.33, wz - s * 0.09, 2.38, 0.22, 0.08, chrome, steel)
    b.block(0, 2.31, wz - s * 0.14, 0.78, 0.18, 0.02, graphite, steel)
    b.wall(0, 2.31, wz - s * 0.155, 0.66, 0.16, inRot, readoutMat)
    // Tokyo Station directory plaque on left jamb, upright button station on right jamb
    b.wall(-s * 0.88, 1.62, wz - s * 0.14, 0.36, 0.45, inRot, dirMat)
    b.block(s * 0.88, 1.38, wz - s * 0.14, 0.42, 1.16, 0.03, graphite, steel)
    b.wall(s * 0.88, 1.72, wz - s * 0.16, 0.34, 0.085, inRot, readoutMat)
    b.wall(s * 0.88, 1.32, wz - s * 0.16, 0.34, 0.096, inRot, buttonsMat)
    // Tactile yellow floor threshold bar inside each doorway
    b.block(0, 0.032, wz - s * 0.18, 1.14, 0.008, 0.04, 0xffc632, solid)
    // JR East green accent stripe on end jambs
    for (const d of SIDES) b.block(d * 0.89, 0.96, wz - s * 0.135, 0.6, 0.04, 0.012, jrGreen, solid)
  }

  b.finish()

  // Opaque animated sliding cabin doors at BOTH ends (+Z and -Z)
  const doorMat = brushedDoorMaterial()
  const halfLeaf = 0.296
  const closedX = halfLeaf - 0.001
  const leafGeo = new T.BoxGeometry(halfLeaf * 2, 2.22, 0.044)
  const leaves: { side: 1 | -1; d: 1 | -1; mesh: T.Mesh }[] = []
  for (const side of SIDES) {
    for (const d of SIDES) {
      const mesh = new T.Mesh(leafGeo, doorMat)
      mesh.position.set(d * closedX, 1.11, side * 1.35)
      group.add(mesh)
      leaves.push({ side, d, mesh })
    }
  }
  // Soft mint door-open safety strip overhead
  const openLamp = new T.Mesh(
    new T.BoxGeometry(1.06, 0.012, 0.012),
    new T.MeshBasicMaterial({ color: 0x4cf7cb }),
  )
  openLamp.visible = false
  group.add(openLamp)

  // Isolate entire cabin exclusively on cabinLayer (layer 1)
  group.traverse((o) => o.layers.set(cabinLayer))
  group.visible = false

  function set(
    openSide: 1 | -1,
    gap: number,
    floor: string,
    destination: string,
    motion: -1 | 0 | 1,
    stops: readonly string[],
  ) {
    const offset = T.MathUtils.lerp(closedX, halfLeaf + 0.56, T.MathUtils.clamp(gap, 0, 1))
    for (const { side, d, mesh } of leaves) {
      mesh.position.x = d * (side === openSide ? offset : closedX)
    }
    openLamp.position.set(0, 2.21, openSide * 1.24)
    openLamp.visible = gap > 0.01
    updateReadout(floor, motion)
    updateButtons(stops, floor === destination && !motion ? '' : destination)
  }

  return { group, set }
}

// --- Build all 10 Tokyo Station Hoistways, Active-Side Door Frames, Solid Back Walls, & Animated Hoistway Doors ---
export function tokyoLiftArt(scene: T.Object3D): (time: number, pos: Pos, ride?: LiftRide) => void {
  const root = new T.Group()
  root.name = 'Tokyo Station Accessible Lifts'
  scene.add(root)

  const b = new Batch(root)
  const staticAtlas = new LiftAtlas(2048, 2048)
  const ledAtlas = new LiftAtlas(512, 512)
  const led = createSharedLedAtlas()

  type StopDoorRef = {
    bankIdx: number
    lift: TokyoLift
    y: number
    rot: number
    d: number
    instLeft: number
    instRight: number
  }
  const stopDoors: StopDoorRef[] = []

  const ink = 0x222830
  const silver = 0xcad0d2
  const trim = 0x8f979e
  const jrGreen = 0x009944

  tokyoLifts.forEach((lift, bankIdx) => {
    const { shaft, levels } = lift
    const w = shaft.width * 0.5 // 1.30 m
    const d = shaft.depth * 0.5 // 1.50 m
    const plaqueX = (bankIdx % 2) * 1024
    const plaqueY = Math.floor(bankIdx / 2) * 84
    const [ledX, ledY, ledW, ledH] = led.cellRect(bankIdx)

    levels.forEach((y, stopIdx) => {
      const nextY = levels[stopIdx + 1]
      const h = nextY !== undefined ? nextY - y : 3.65
      const side = shaft.sides[stopIdx]
      // Align local +Z with this floor's ACTIVE opening side, local -Z with the SOLID non-opening back wall!
      const rot = shaft.yaw + (side === 1 ? 0 : PI)
      const pt = (u: number, v: number): [number, number] => localPoint(lift.x, lift.z, rot, u, v)

      const blockLocal = (
        u: number,
        ly: number,
        v: number,
        bw: number,
        bh: number,
        bd: number,
        color: number,
        mat: T.Material = steel,
      ) => {
        const [wx, wz] = pt(u, v)
        b.block(wx, y + ly, wz, bw, bh, bd, color, mat, rot)
      }

      const wallLocal = (
        target: LiftAtlas,
        u: number,
        ly: number,
        v: number,
        bw: number,
        bh: number,
        localYaw: number,
        px: number,
        py: number,
        pw: number,
        ph: number,
      ) => {
        const [wx, wz] = pt(u, v)
        target.addWall(wx, y + ly, wz, bw, bh, rot + localYaw, px, py, pw, ph)
      }

      // 1. SOLID Non-Opening Back Wall (local z = -d, strictly NO doors & NO call buttons!)
      blockLocal(0, h * 0.5, -d + 0.05, w * 2 - 0.02, h, 0.09, y >= 6 ? 0xbec6ca : 0xe4e0d8, steel)
      blockLocal(0, 0.14, -d + 0.04, w * 2, 0.24, 0.11, ink, steel)
      blockLocal(0, 2.26, -d + 0.04, w * 2, 0.08, 0.11, trim, steel)
      wallLocal(staticAtlas, 0, 1.56, -d - 0.005, 0.46, 0.74, PI, 280, 1040, 384, 620)

      // 2. Panoramic Glass & Stainless Steel Side Walls (local x = ±w)
      for (const s of SIDES) {
        const sx = s * (w - 0.04)
        // Corner structural stainless columns
        blockLocal(sx, h * 0.5, d - 0.06, 0.09, h, 0.11, trim, steel)
        blockLocal(sx, h * 0.5, -d + 0.06, 0.09, h, 0.11, trim, steel)
        // Tempered glass hoistway side sheet
        blockLocal(sx, h * 0.5, 0, 0.045, h - 0.24, d * 2 - 0.24, 0x8eb8c8, glass)
        // Horizontal stainless transoms & base curb
        for (const ly of [0.14, 1.15, 2.26, h - 0.1]) {
          blockLocal(sx, ly, 0, 0.095, 0.085, d * 2 - 0.02, ink, steel)
        }
        // Side directional elevator header sign facing cross-corridors (exact 1:1 aspect: 1024x84!)
        wallLocal(staticAtlas, s * (w + 0.008), 2.48, 0, 2.38, 0.195, s * PI * 0.5, plaqueX, plaqueY, 1024, 84)
      }

      // 3. Top roof cap on topmost stop (or intermediate horizontal floor band)
      if (nextY === undefined) {
        blockLocal(0, h - 0.06, 0, w * 2, 0.12, d * 2, silver, steel)
        blockLocal(0, h + 0.04, 0, w * 2 - 0.14, 0.08, d * 2 - 0.14, 0x4b535b, steel)
      }

      // 4. ACTIVE Opening Side Door Frame (local z = +d, framing 1.20 x 2.20 m sliding doors!)
      // Left & right brushed stainless door jamb walls (u in [-1.29, -0.60] & [+0.60, +1.29])
      for (const s of SIDES) {
        blockLocal(s * 0.94, 1.15, d - 0.045, 0.68, 2.3, 0.08, y >= 6 ? 0x626b73 : 0xbdb9b0, steel)
        blockLocal(s * 0.605, 1.12, d - 0.03, 0.032, 2.24, 0.095, ink, steel)
        blockLocal(s * 0.96, 0.1, d - 0.01, 0.64, 0.18, 0.06, 0x454b52, steel)
        // Vertical warm LED jamb accent strip
        blockLocal(s * 1.22, 1.15, d - 0.004, 0.036, 2.04, 0.02, 0xfff4d6, glow)
      }
      // Door lintel & upper transom spanning full width above y + 2.22 m
      blockLocal(0, (h + 2.22) * 0.5, d - 0.05, w * 2, h - 2.22, 0.095, 0x383f47, steel)
      blockLocal(0, 2.21, d - 0.015, 1.2, 0.028, 0.08, 0xfff0ce, glow)
      // JR East green accent bar & bilingual illuminated overhead lift plaque (exact 1:1 aspect: 1024x84)
      blockLocal(0, 2.48, d - 0.01, 2.48, 0.28, 0.06, ink, steel)
      blockLocal(0, 2.65, d + 0.002, 2.48, 0.04, 0.04, jrGreen, glow)
      wallLocal(staticAtlas, 0, 2.48, d + 0.025, 2.38, 0.195, 0, plaqueX, plaqueY, 1024, 84)
      // Left jamb accessibility pictogram & priority notice
      wallLocal(staticAtlas, -0.94, 1.72, d + 0.002, 0.36, 0.36, 0, 0, 1040, 256, 256)
      wallLocal(staticAtlas, -0.94, 1.04, d + 0.002, 0.38, 0.62, 0, 280, 1040, 384, 620)
      // Right jamb live LED floor indicator + brushed steel call button box (exact 1:1 aspect: 256x42!)
      blockLocal(0.92, 1.76, d - 0.002, 0.5, 0.12, 0.045, ink, steel)
      wallLocal(ledAtlas, 0.92, 1.76, d + 0.025, 0.46, 0.075, 0, ledX, ledY, ledW, ledH)
      blockLocal(0.92, 1.16, d - 0.002, 0.24, 0.68, 0.05, silver, steel)
      blockLocal(0.92, 1.12, d + 0.024, 0.16, 0.32, 0.02, ink, steel)
      for (const dy of [-0.072, 0.072]) {
        blockLocal(0.92, 1.12 + dy, d + 0.036, 0.08, 0.08, 0.015, 0xffcb72, glow)
      }

      // 5. Flush yellow tactile threshold mat on the active landing (h = 0.025 m -> zero obstruction!)
      blockLocal(0, 0.016, d + shaft.approach, 1.54, 0.024, 0.4, 0xe4ae2e, solid)
      blockLocal(0, 0.014, d + shaft.approach * 0.5, 0.32, 0.018, shaft.approach - 0.38, 0xf2bf42, solid)

      const instLeft = stopDoors.length * 2
      stopDoors.push({
        bankIdx,
        lift,
        y,
        rot,
        d,
        instLeft,
        instRight: instLeft + 1,
      })
    })
  })

  b.finish()

  const staticTex = buildLiftStaticAtlas()
  root.add(staticAtlas.build(staticTex, 'Tokyo Lift Plaques & Notices'))
  root.add(ledAtlas.build(led.map, 'Tokyo Lift Live LED Indicators'))

  // Single InstancedMesh for ALL sliding hoistway doors across all 10 lifts (1 draw call!)
  const doorMat = brushedDoorMaterial()
  const doorGeo = new T.BoxGeometry(0.585, 2.19, 0.046)
  const doorMesh = new T.InstancedMesh(doorGeo, doorMat, stopDoors.length * 2)
  doorMesh.name = 'Tokyo Lift Hoistway Doors'
  doorMesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  doorMesh.userData.slideReach = 0.65
  doorMesh.frustumCulled = false
  root.add(doorMesh)

  const lastDoorOpen = new Float32Array(stopDoors.length).fill(-1)
  const tmp = new T.Object3D()

  function setStopDoor(idx: number, open: number) {
    if (Math.abs(open - lastDoorOpen[idx]) < 0.002) return false
    lastDoorOpen[idx] = open
    const ref = stopDoors[idx]
    const slideX = 0.293 + 0.58 * T.MathUtils.clamp(open, 0, 1)
    for (const [k, s] of [
      [ref.instLeft, -1],
      [ref.instRight, 1],
    ] as const) {
      const [wx, wz] = localPoint(ref.lift.x, ref.lift.z, ref.rot, s * slideX, ref.d - 0.068)
      tmp.position.set(wx, ref.y + 1.105, wz)
      tmp.rotation.set(0, ref.rot, 0, 'YXZ')
      tmp.scale.set(1, 1, 1)
      tmp.updateMatrix()
      doorMesh.setMatrixAt(k, tmp.matrix)
    }
    return true
  }

  for (let i = 0; i < stopDoors.length; i++) setStopDoor(i, 0)
  doorMesh.instanceMatrix.needsUpdate = true

  // Moving lift cabin on cabinLayer = 1
  const cabin = createTokyoLiftCabin()
  scene.add(cabin.group)

  return (_time: number, pos: Pos, ride?: LiftRide) => {
    cabin.group.visible = false
    let doorsDirty = false

    for (let bankIdx = 0; bankIdx < tokyoLifts.length; bankIdx++) {
      const lift = tokyoLifts[bankIdx]
      const active =
        ride &&
        (ride.lift === lift ||
          (Math.abs(ride.lift.x - lift.x) < 0.05 && Math.abs(ride.lift.z - lift.z) < 0.05))
          ? ride
          : undefined
      const docked = active && (active.y === active.from || active.y === active.to)

      // Update hoistway sliding doors for all stops of this lift bank
      for (let i = 0; i < stopDoors.length; i++) {
        if (stopDoors[i].bankIdx !== bankIdx) continue
        const targetOpen = docked && Math.abs(active.y - stopDoors[i].y) < 0.05 ? active.open : 0
        if (setStopDoor(i, targetOpen)) doorsDirty = true
      }

      if (!active) {
        // Show nearest floor to player on idle LEDs when nearby
        if (Math.hypot(pos.x - lift.x, pos.z - lift.z) < 60) {
          let best = 0
          for (let i = 1; i < lift.levels.length; i++) {
            if (Math.abs(lift.levels[i] - pos.y) < Math.abs(lift.levels[best] - pos.y)) best = i
          }
          led.show(bankIdx, lift.numbers[best], 0)
        }
        continue
      }

      const endY = active.y === active.from ? active.from : active.to
      const endIdx = lift.levels.indexOf(endY)
      const openSide = lift.shaft.sides[Math.max(0, endIdx)]
      const motion: -1 | 0 | 1 = active.moving ? (active.to > active.from ? 1 : -1) : 0
      led.show(bankIdx, active.floor, motion)

      cabin.group.visible = true
      cabin.group.rotation.y = lift.shaft.yaw
      cabin.group.position.set(lift.x, active.y, lift.z)
      const stopsText = lift.numbers.map(liftFloor)
      const toIdx = lift.levels.indexOf(active.to)
      cabin.set(
        openSide,
        docked ? active.open : 0,
        liftFloor(active.floor),
        stopsText[Math.max(0, toIdx)],
        motion,
        stopsText,
      )
    }

    if (doorsDirty) doorMesh.instanceMatrix.needsUpdate = true
  }
}
