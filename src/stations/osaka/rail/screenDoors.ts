import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvas, glass, glow, label, steel, type Batch } from '../../../core/art.ts'
import { drawLedGrid, drawPictogram, signMaterial } from '../signage/index.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { bindGates } from './railMotion.ts'
import { TrackBatch } from './trackBatch.ts'
import {
  barrierExtent, carLength, clockText, jrVariants, nextDepartures, trackAt, trainState,
  formationDoors, seatClass, type Track, type TrainState,
} from './rail.ts'

type Opening = { x: number; car: number }
type Slot = { seam: number; x: number; opening: (Opening | undefined)[] }
const ink = 0x151b21

// Each 20 m block has C-A-A-A-C units. Four joints can turn into
// openings; no unit can move across the end of a block. The exact pitch
// is scaled for the same 20 m bodies used by carriages.ts.
const edges = [0, 3.15, 7.62, 12.38, 16.85, carLength]
const bays = 10
const west = -bays * carLength / 2
const half = 0.99

const cornice = new T.ExtrudeGeometry(new T.Shape([
  new T.Vector2(-0.022, -0.045), new T.Vector2(0.035, -0.045),
  new T.Vector2(0.056, -0.024), new T.Vector2(0.056, 0.025),
  new T.Vector2(0.038, 0.043), new T.Vector2(-0.022, 0.043),
]), { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5).rotateY(-Math.PI / 2)

function transom(b: Batch, side: number, z: number, extent: number, slots: Slot[]) {
  const { paintedSteel } = jrPbr()
  // Short sections keep the bevel against the curved fascia, clear of the LED atlas.
  const n = Math.ceil(2 * extent / 1.6)
  const length = 2 * extent / n
  for (let i = 0; i < n; i++) {
    const x = -extent + (i + 0.5) * length
    for (const y of [3.555, 4.08])
      b.block(x, y, z + side * 0.156, length - 0.006, 1, 1, 0xd6dcdd, steel,
        side > 0 ? 0 : Math.PI, 0, 0, cornice)
  }
  for (const { x } of slots) {
    b.block(x, 2.57, z + side * 0.169, 0.342, 0.082, 0.054, 0x56636c, paintedSteel)
    b.block(x, 2.567, z + side * 0.196, 0.303, 0.051, 0.012, ink, steel)
    for (const d of [-1, 1])
      b.block(x + d * 0.104, 2.566, z + side * 0.204, 0.033, 0.019, 0.007, 0x456b88, steel)
  }
}

function releasePocket(b: Batch, x: number, z: number, side: number) {
  const { paintedSteel } = jrPbr()
  const red = 0xe13024
  b.block(x, 1.26, z + side * 0.023, 0.196, 2.52, 0.146, ink, paintedSteel)
  b.block(x, 1.318, z + side * 0.106, 0.168, 0.292, 0.036, red, paintedSteel)
  b.block(x, 1.297, z + side * 0.124, 0.133, 0.203, 0.008, 0x22272b, steel)
  b.block(x, 1.431, z + side * 0.126, 0.109, 0.014, 0.007, 0xf6f2d7, paintedSteel)
  b.block(x, 1.355, z + side * 0.137, 0.109, 0.028, 0.027, 0xc6cfd3, steel)
  b.block(x, 1.302, z + side * 0.146, 0.039, 0.117, 0.021, red, paintedSteel, 0, -side * 0.22)
  b.block(x, 1.246, z + side * 0.158, 0.094, 0.026, 0.031, red, paintedSteel)
}

function programmes(t: Track) {
  const variants = jrVariants.get(t.number)!
  const slots: Slot[] = []
  for (let i = 0; i < bays; ++i) {
    for (let j = 1; j < edges.length - 1; ++j) {
      slots.push({ seam: i * 4 + j - 1, x: west + i * carLength + edges[j], opening: [] })
    }
  }
  for (const [k, variant] of variants.entries()) {
    for (const { s: x, car } of formationDoors(t, variant)) {
      const slot = slots.find((s) => Math.abs(s.x - x) < 0.55)
      if (!slot || slot.opening[k]) throw new Error('No screen joint for ' + variant.key + ' car ' + car)
      slot.opening[k] = { x, car }
    }
  }
  const which = (trip: TrainState['activeTrip']) =>
    variants.findIndex((v) => v.stock === trip.stock && v.cars === trip.cars)
  return { variants, slots, which }
}

type Programmes = ReturnType<typeof programmes>

function header(b: Batch, t: Track, p: Programmes) {
  const w = 560, h = 96, nx = 4, ny = bays
  const map = canvas(w * nx, h * ny, () => {})
  const ctx = map.image.getContext('2d')!
  const face = new T.MeshBasicMaterial({ map, toneMapped: false })
  face.name = 'Umekita 21 express boarding'
  face.userData.reactive = 0.8
  face.userData.signMeta = {
    key: 'screen-joint-headings', name: face.name, role: 'umekita-psd-header',
    worldW: 3.5 * nx, worldH: 0.6 * ny, canvasW: w * nx, canvasH: h * ny,
    texts: ['はるか', 'くろしお', '指定席'],
  }
  const plates = p.slots.map(({ seam, x }) => {
    const panel = new T.PlaneGeometry(3.5, 0.6)
    const pt = trackAt(t, x, t.side * 1.988)
    const uv = panel.attributes.uv
    for (let k = 0; k < uv.count; ++k) {
      uv.setXY(k, (seam % nx + 0.006 + 0.988 * uv.getX(k)) / nx,
        (ny - 1 - Math.floor(seam / nx) + 0.01 + 0.98 * uv.getY(k)) / ny)
    }
    return panel.rotateY(pt.yaw + Math.PI).translate(pt.x, 3.152, pt.z)
  })
  const signs = new T.Mesh(mergeGeometries(plates), face)
  signs.name = 'Boarding positions'
  b.parent.add(signs)

  return (rows: ReturnType<typeof nextDepartures>) => {
    ctx.fillStyle = '#10141c'
    ctx.fillRect(0, 0, map.image.width, map.image.height)
    for (const [i, { trip, departure }] of rows.entries()) {
      const k = p.which(trip)
      for (const { seam, opening } of p.slots) {
        const door = opening[k]
        if (!door) continue
        const x = (seam % nx) * w + (1 - i) * w / 2
        const y = Math.floor(seam / nx) * h
        ctx.fillStyle = '#252b35'
        ctx.fillRect(x + 3, y + 6, 274, 84)
        if (i === 0) {
          ctx.fillStyle = '#2dabd3'
          ctx.fillRect(x + 3, y + 82, 274, 9)
        }
        label(ctx, clockText(departure), x + 56, y + 46, 28, i ? '#eef4fe' : '#ffe689', 720, 'center', 96)
        label(ctx, trip.trainName || trip.service, x + 161, y + 33, 22, '#f3f7ff', 780, 'center', 111)
        const seat = seatClass(trip.stock, door.car)
        label(ctx, seat, x + 161, y + 65, 18, seat === '自由席' ? '#7dd6ff' : '#7ae6ab', 760, 'center', 91)
        ctx.fillStyle = '#f7f9fc'
        ctx.fillRect(x + 219, y + 18, 53, 59)
        label(ctx, String(door.car), x + 245, y + 47, 45, '#21253d', 820, 'center')
      }
    }
    drawLedGrid(ctx, 0, 0, map.image.width, map.image.height, 5)
    map.needsUpdate = true
  }
}

function portrait() {
  // Dynamic 65" portrait LCD display embedded in Track 21 PSD mullions (0.86 x 1.54 m -> 384 x 688)
  const lcdW = 384,
    lcdH = 688
  const lcdMap = canvas(lcdW, lcdH, () => {})
  const lcdCtx = lcdMap.image.getContext('2d')!
  const portraitMat = new T.MeshBasicMaterial({ map: lcdMap, toneMapped: false, side: T.FrontSide })
  portraitMat.name = 'Umekita Track 21 PSD 65-inch portrait LCD'
  portraitMat.userData.reactive = 0.8
  portraitMat.userData.signMeta = {
    key: 'screen-door-timetable',
    name: portraitMat.name,
    role: 'umekita-psd-portrait',
    worldW: 0.86,
    worldH: 1.54,
    canvasW: lcdW,
    canvasH: lcdH,
    texts: ['先発', '特急はるか', '関西空港 行'],
  }

  function paint(t1: TrainState['nextTrip'], t2: TrainState['nextTrip'], first: { departure: number },
    second: { departure: number }, boarding: boolean) {
    // Top header band
    lcdCtx.fillStyle = '#f3f5f8'
    lcdCtx.fillRect(0, 0, lcdW, 66)
    label(lcdCtx, '先発　Next Train', 24, 34, 26, '#171b22', 760, 'left', 336)
    // Train type badge + name
    lcdCtx.fillStyle = '#d62a20'
    lcdCtx.beginPath()
    lcdCtx.roundRect(22, 90, 118, 52, 8)
    lcdCtx.fill()
    label(lcdCtx, t1.service, 81, 116, 30, '#ffffff', 800, 'center', 108)
    label(lcdCtx, t1.trainName || t1.service, 156, 108, 34, '#ffffff', 780, 'left', 210)
    label(lcdCtx, t1.trainNameEn || t1.serviceEn, 156, 142, 20, '#c8d2de', 560, 'left', 210)
    // Bold yellow departure time
    label(lcdCtx, clockText(first.departure), 192, 224, 92, '#ffe84d', 820, 'center', 340)
    // Destination + airplane icon for Kansai-airport
    const isAirport = t1.stock === '281'
    if (isAirport) {
      drawPictogram(lcdCtx, 52, 326, 48, 'airplane', '#12161e', '#ffffff')
      label(lcdCtx, t1.destination + ' 行', 88, 322, 40, '#ffffff', 780, 'left', 278)
    } else {
      label(lcdCtx, t1.destination + ' 行', 192, 322, 42, '#ffffff', 780, 'center', 344)
    }
    label(lcdCtx, 'For ' + t1.english, 192, 372, 26, '#d4dce6', 600, 'center', 344)
    // Cyan status separator bar
    lcdCtx.fillStyle = boarding ? '#36e896' : '#48c9e8'
    lcdCtx.fillRect(22, 412, lcdW - 44, 8)
    label(
      lcdCtx,
      boarding ? 'ただいま乗車できます · Boarding' : `${t1.cars}両編成 · ${t1.cars} cars`,
      192,
      454,
      24,
      boarding ? '#5cffb2' : '#9ee5f8',
      680,
      'center',
      340,
    )
    // Following train footer section
    lcdCtx.fillStyle = '#1e2430'
    lcdCtx.fillRect(18, 502, lcdW - 36, 162)
    lcdCtx.fillStyle = '#f2f4f8'
    lcdCtx.fillRect(18, 502, lcdW - 36, 36)
    label(lcdCtx, '次発　Following', 32, 520, 20, '#181c22', 740, 'left', 300)
    label(lcdCtx, clockText(second.departure), 82, 582, 38, '#ffe84d', 760, 'center', 110)
    label(lcdCtx, t2.trainName || t2.service, 152, 578, 28, '#ffffff', 740, 'left', 200)
    label(lcdCtx, t2.destination + ' 行', 152, 626, 26, '#c8d6e4', 660, 'left', 200)
  }

  function update(rows: ReturnType<typeof nextDepartures>, moving: boolean, boarding: boolean) {
    lcdCtx.fillStyle = moving ? '#ffc933' : '#12161e'
    lcdCtx.fillRect(0, 0, lcdW, lcdH)
    if (moving) {
      lcdCtx.fillStyle = '#fff9ec'
      lcdCtx.beginPath()
      lcdCtx.moveTo(192, 87)
      lcdCtx.lineTo(101, 246)
      lcdCtx.lineTo(283, 246)
      lcdCtx.fill()
      label(lcdCtx, '!', 192, 191, 115, '#222019', 900, 'center')
      label(lcdCtx, 'ドアが動きます', 192, 304, 37, '#25231c', 760, 'center', 334)
      label(lcdCtx, 'ご注意ください', 192, 360, 37, '#25231c', 760, 'center', 334)
      label(lcdCtx, 'Doors moving', 192, 432, 32, '#30251e', 760, 'center', 334)
      for (let i = 0; i < 2; ++i) {
        lcdCtx.fillStyle = '#ef7c25'
        lcdCtx.fillRect(37 + 164*i, 527, 142, 160)
      }
    } else {
      const [first, second = first] = rows
      paint(first.trip, second.trip, first, second, boarding)
    }
    lcdMap.needsUpdate = true
  }
  return { portraitMat, update }
}

function stickers() {
  return signMaterial('screen-door-warning', 0.193, 0.23, (c, w, h) => {
    c.fillStyle = '#ffdb23'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#241e1c'
    c.beginPath()
    c.moveTo(w/2, 0.06*h)
    c.lineTo(0.17*w, 0.62*h)
    c.lineTo(0.83*w, 0.62*h)
    c.fill()
    label(c, '!', w/2, 0.431*h, h*0.34, '#ffdb23', 900, 'center')
    label(c, 'ご注意', w/2, 0.783*h, h*0.207, '#241e1c', 800, 'center', w*0.9)
  }, { theme: 'alert', texts: ['ご注意'], role: 'screen-caution' })
}

export function screenDoors(parent: T.Group, b: Batch, t: Track) {
  const p = programmes(t)
  const side = t.side, z = 1.805 * side, extent = barrierExtent(t)
  const face = portrait()
  const headerUpdate = header(b, t, p)
  const caution = stickers()
  const { matteRubber, frostedGlassPbr } = jrPbr()

  // Each batch shares one displacement per train formation. Closed centres
  // follow the track arc; open positions slide along that unit's tangent.
  const batches = new Map<string, { travel: number[]; group: T.Group; brush: TrackBatch }>()
  function brush(travel: number[], facing = 1) {
    const slide = travel.map((n) => Math.round(n * facing * 1000) / 1000)
    const key = slide.join(',')
    let g = batches.get(key)
    if (!g) {
      const group = new T.Group()
      parent.add(group)
      g = { travel: slide, group, brush: new TrackBatch(group, t) }
      batches.set(key, g)
    }
    return g.brush
  }
  function motion(block: number, edge: number, dir: number) {
    return p.variants.map((_, k) => {
      if (edge === 0 || edge === edges.length - 1) return 0
      const { x, opening } = p.slots[4 * block + edge - 1]
      return opening[k] ? opening[k].x - x + dir * half : 0
    })
  }

  // Fixed returns protect both ends beyond the 200 m operating screen.
  for (const d of [-1, 1]) {
    const w = extent + west
    b.block(d * (extent - w/2), 1.28, z, w, 2.56, 0.09, 0x67727d, steel)
    for (let u = -west; u < extent; u += 1.45)
      b.block(d * u, 1.25, z + side * 0.057, 0.052, 2.5, 0.063, ink)
  }
  for (const [y, h, color] of [[2.614, 0.188, 0xbfc7ca], [3.143, 0.871, ink], [3.837, 0.524, 0xc9d1d4]])
    b.block(0, y, z, 2 * extent, h, 0.317, color, steel)
  for (const y of [2.735, 3.792])
    b.block(0, y, z + 0.17 * side, 2 * extent, 0.057, 0.025, 0xf9f7eb, glow)
  transom(b, side, z, extent, p.slots)

  // Only the end joints of each C-A-A-A-C block are fixed for every stock.
  for (let i = 0; i <= bays; i++) releasePocket(b, west + i * carLength, z, side)
  for (let i = 0; i < bays; i++) {
    const x = west + carLength * i
    for (let j = 0; j < 5; ++j) {
      const u = x + edges[j], v = x + edges[j + 1]
      const a = motion(i, j, 1), c = motion(i, j + 1, -1)
      const travel = a.map((start, k) => (start + c[k]) / 2)
      const mid = (u + v)/2
      const wide = j > 0 && j < 4
      const w = wide ? 1.54 : 1.263
      const body = brush(travel)
      body.block(mid, 1.273, z + side * 0.056, w, 2.503, 0.159, ink, steel)
      body.block(mid, 0.052, z + side * 0.055, w + 0.024, 0.069, 0.186, 0x454c51, steel)
      body.block(mid, 1.304, z + side * 0.14, 0.936, 1.638, 0.037, 0x070a0f)
      // A plate rotated by pi has a reversed local X axis.
      brush(travel, side).wall(mid, 1.304, z + side * 0.167, 0.86, 1.54, Math.PI, face.portraitMat)
      for (const d of [-1, 1]) {
        const end = d < 0 ? u : v
        const dz = z + side * (d < 0 ? -0.086 : -0.131)
        const delta = d < 0 ? a : c
        const panel = brush(delta)
        const length = (v-u)/2
        panel.block(end - d * length/2, 1.26, dz, length, 2.52, 0.023, 0x8298a1, glass)
        panel.block(end - d * 0.023, 1.263, dz, 0.052, 2.525, 0.044, 0xffffff, matteRubber)
        panel.block(end - d * 0.039, 1.263, dz + side * 0.021, 0.019, 2.509, 0.006, 0x606a71, steel)
        for (const [y, height] of [[1.38, 0.067], [1.319, 0.013]])
          panel.block(end - d * length/2, y, dz + side * 0.014, length - 0.123, height, 0.003,
            0xffffff, frostedGlassPbr)
        panel.block(end - d * length/2, 0.811, dz, length - 0.04, 0.039, 0.035, ink)
        for (const y of [0.076, 2.43])
          panel.block(end - d * length/2, y, dz, length - 0.038, 0.119, 0.043, ink)
        brush(delta, side).wall(end - d * 0.18, 1.618, dz + side * 0.023, 0.193, 0.23, Math.PI, caution)
      }
    }
  }
  const slides = [...batches.values()].map(({ brush, travel, group }) => {
    brush.finish()
    return { travel, move: bindGates(group, Math.max(...travel.map(Math.abs))) }
  })
  const lamp = new T.MeshBasicMaterial({ color: 0xe8342e, toneMapped: false })
  lamp.name = 'Umekita Track 21 PSD door status lamp'
  lamp.userData.reactive = 0.8
  const lamps = p.variants.map((_, k) => {
    const group = new T.Group()
    parent.add(group)
    const lights = new TrackBatch(group,t)
    for (const { opening } of p.slots) {
      const at = opening[k]
      if (!at) continue
      lights.block(at.x, 2.657, z + side * 0.166, 0.764, 0.044, 0.024, ink, steel)
      lights.block(at.x, 2.657, z + side * 0.18, 0.728, 0.024, 0.01, 0xffffff, lamp)
    }
    lights.finish()
    return group
  })

  let lastKey = '', lastStatus = ''
  function update(state: TrainState, time: number) {
    const k = p.which(state.activeTrip)
    for (const { move, travel } of slides) move(travel[k] * state.doors)
    for (let j = 0; j < lamps.length; j++) lamps[j].visible = j === k
    const moving = state.doors > 0 && state.doors < 1
    const boarding = state.doors === 1
    const status = moving ? 'moving' : boarding ? 'boarding' : 'closed'
    const key = state.nextTrip.id + ':' + state.departure
    if (key === lastKey && lastStatus === status) return
    lamp.color.setHex(moving ? 0xffb224 : boarding ? 0x2be888 : 0xe8342e)
    const rows = nextDepartures(t.number, time, 2)
    if (lastKey !== key) headerUpdate(rows)
    face.update(rows, moving, boarding)
    lastKey = key
    lastStatus = status
  }
  update(trainState(t, 0), 0)
  return update
}
