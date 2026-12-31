import * as T from 'three'
import { Batch, canvas, label, onResetArt, random, steel } from '../../../core/art.ts'
import { contactHeight, type StockId } from './rail.ts'
import { jrPbr } from '../station/jrPbrPalette.ts'
import { railCoolers, roofDeck as deck, type Cooler } from './railCoolers.ts'

// Numbers are the passenger-facing car numbers within each rolling-stock
// formation. A second collector (Tozai running, spare or frost service) is
// stowed at Osaka. The split, in contrast, counts bodies from the west.
export type Roof = {
  readonly cooler: Cooler
  readonly collector: 'single' | 'cross'
  readonly live: readonly number[]
  readonly folded: readonly number[]
  readonly split?: number
}

const mainLine = [2, 5, 8, 10, 12] as const

export function roofEquipment(stock: StockId, cars: number, trackNumber: number): Roof {
  switch (stock) {
    case '323':
      return { cooler: 708, collector: 'single', live: [2, 5, 8], folded: [2] }
    case '225-loop':
      return { cooler: 708, collector: 'single', live: [2, 4, 6, 8], folded: [], split: 4 }
    case '221':
      return cars >= 8
        ? { cooler: 701, collector: 'cross', live: [2, 4, 6, 8], folded: [], split: 4 }
        : { cooler: 701, collector: 'cross', live: [3, 6], folded: [] }
    case '321':
      return { cooler: 708, collector: 'cross', live: [2, 5, 7], folded: [2, 5, 7] }
    case '225-main':
      if (cars >= 12) {
        return trackNumber === 8
          ? { cooler: 705, collector: 'cross', live: mainLine, folded: [], split: 8 }
          : { cooler: 708, collector: 'single', live: mainLine, folded: trackNumber === 10 ? [2, 10] : [], split: 8 }
      }
      return { cooler: 705, collector: 'cross', live: [2, 5, 8], folded: [] }
    case '223-6000':
      return { cooler: 705, collector: 'cross', live: [2, 4, 6, 8], folded: [2, 4, 6, 8], split: 4 }
    case '287-red':
      return { cooler: 704, collector: 'single', live: [2, 4, 7], folded: [2, 4, 7], split: 4 }
    case '287-ocean':
    case '289-blue':
      return { cooler: 704, collector: 'single', live: [2, 5], folded: [] }
    case '683':
      return { cooler: 704, collector: 'single', live: [2, 4, 8], folded: [] }
    case '281':
      return { cooler: 703, collector: 'cross', live: [2, 5, 9], folded: [], split: 3 }
    case 'hot7000':
    case 'kiha189':
      // Diesel railcars (Super Hakuto / Hamakaze / RakuRaku Biwako 4): no pantographs.
      return { cooler: 704, collector: 'single', live: [], folded: [] }
    case 'hc85':
      // JR Central HC85 series hybrid express (Hida 25, 2+2 coupled 4-car consist): no pantographs.
      return { cooler: 704, collector: 'single', live: [], folded: [], split: cars >= 4 ? 2 : undefined }
    case '285':
      return { cooler: 704, collector: 'single', live: [3, 5, 9, 11], folded: [], split: 6 }
  }
}

const iron = 0x353c41
const silver = 0xbec2bc
const rib = 0x697378
const copper = 0x936142
const joint = new T.CylinderGeometry(0.5, 0.5, 1, 8)
const sheet = new T.BoxGeometry()
// Only the top face carries the full pressed pattern. The skirt is plain.
for (let i = 0; i < sheet.attributes.uv.count; i++) {
  if (sheet.attributes.normal.getY(i) < 1) sheet.attributes.uv.setXY(i, 0.04, 0.5)
}
const metal = new Map<'short' | 'long' | 'airport', T.MeshStandardMaterial>()
onResetArt(() => {
  for (const m of metal.values()) {
    m.map?.dispose()
    m.dispose()
  }
  metal.clear()
})

function cladding(kind: 'short' | 'long' | 'airport') {
  const cached = metal.get(kind)
  if (cached) return cached
  const map = canvas(2048, 256, (c) => {
    const r = random(225)
    c.fillStyle = kind === 'airport' ? '#e0e2e2' : '#acb0ae'
    c.fillRect(0, 0, 2048, 256)
    for (let z = 0; z < 256; z++) {
      if (z < 75 || z > 180) {
        c.fillStyle = [
          '#484e518c',
          '#696f733a',
          '#fbfcfad6',
          '#f9fffa52',
          '#a8adaf22',
          '#54565a21',
          '#62686f50',
        ][z % 7]
        c.fillRect(0, z, 2048, 1)
      }
      c.fillStyle = z % 3 ? '#25232012' : '#ffffff1a'
      for (let i = 0; i < 10; i++) c.fillRect(2048 * r(), z, 115 * r(), 1)
    }
    for (const z of [5, 248]) {
      c.fillStyle = '#495152'
      c.fillRect(0, z, 2048, 3)
      c.fillStyle = '#e4e6e4'
      for (let x = 7; x < 2048; x += 21) c.fillRect(x, z, 2, 2)
    }
    // Grime collects under the skirts. Keep the space between the two
    // packaged units clean, including the mark on the 281 trailers.
    for (const x of kind === 'long' ? [1024] : [655, 1393]) {
      c.save()
      c.translate(x, 128)
      c.scale(kind === 'long' ? 3.46 : 1.93, 1)
      const shadow = c.createRadialGradient(0, 0, 43, 0, 0, 132)
      shadow.addColorStop(0, '#1d1f20ca')
      shadow.addColorStop(0.72, '#2f322fa6')
      shadow.addColorStop(1, '#39393600')
      c.fillStyle = shadow
      c.fillRect(-132, -132, 264, 264)
      c.restore()
    }
    if (kind === 'airport') label(c, 'JR', 1024, 125, 188, '#345997', 900, 'center', 245)
  })
  map.anisotropy = 8
  const m = new T.MeshPhysicalMaterial({ map, roughness: 0.47, metalness: 0.46, anisotropy: 0.34 })
  metal.set(kind, m)
  return m
}

// Unit height, with its lower ferrule at y = 0 for both roof and line fittings.
export const ceramicInsulatorGeo = new T.LatheGeometry(
  [
    [0.029, 0],
    [0.029, 0.08],
    [0.063, 0.11],
    [0.04, 0.23],
    [0.063, 0.32],
    [0.04, 0.46],
    [0.063, 0.55],
    [0.04, 0.67],
    [0.063, 0.76],
    [0.032, 0.89],
    [0.032, 1],
  ].map(([x, y]) => new T.Vector2(x, y)),
  7,
)

function insulator(b: Batch, x: number, z: number, height: number) {
  b.block(x, deck + 0.019, z, 0.19, 0.04, 0.165, iron, steel)
  b.block(x, deck + 0.036, z, 1, height - 0.057, 1, 0xe2e2d6, jrPbr().paintedSteel, 0, 0, 0, ceramicInsulatorGeo)
  b.block(x, deck + height - 0.015, z, 0.096, 0.036, 0.096, rib, steel)
}

function pantograph(b: Batch, x: number, end: number, cross: boolean, raised: boolean) {
  const { paintedSteel } = jrPbr()
  const center = x + end * 7.39
  const X = (u: number) => center + end * u
  const top = raised ? contactHeight : 3.265
  const base = 3.014
  const knee = base + (top - 0.092 - base) * 0.46
  const bar = (a: number, y: number, z: number, u: number, Y: number, Z: number, w: number, color = iron) =>
    b.pipe(X(a), y, z, X(u), Y, Z, w, color, paintedSteel, true)
  for (const s of [-1, 1]) {
    for (const z of [-0.48, 0.48]) insulator(b, X(s * 0.71), z, 0.197)
    b.block(center, base - 0.013, s * 0.48, 1.74, 0.069, 0.07, rib, steel)
    b.block(X(s * 0.633), base - 0.01, 0, 0.096, 0.065, 1.12, iron, paintedSteel)
    b.block(X(s * 0.43), deck + 0.029, 0.73, 0.53, 0.062, 0.14, 0xa8adaf, steel)
  }
  b.block(center, base, 0, 1.51, 0.09, 0.25, 0x444a4d, paintedSteel)
  if (cross) {
    // WPS27: each lower frame crosses the opposite frame before the knee.
    for (const s of [-1, 1]) {
      for (const side of [-1, 1]) {
        const z = (s > 0 ? 0.366 : 0.275) * side
        bar(s * 0.6, base, z, -s * 1.03, knee, z, 0.049)
        bar(-s * 1.03, knee, z, s * -0.036, top - 0.069, side * 0.307, 0.037, rib)
      }
      b.block(X(-s * 1.03), knee, 0, 0.088, 0.837, 0.088, iron, steel, 0, Math.PI / 2, 0, joint)
    }
  } else {
    // WPS28's main arm folds back towards the middle of the contact head.
    const reach = raised ? 1.126 : 1.189
    bar(-0.54, base, 0, reach, knee, 0, 0.084)
    bar(-0.62, base, -0.129, reach - 0.085, knee - 0.044, -0.129, 0.028, rib)
    b.block(X(reach), knee, 0, 0.133, 0.287, 0.133, rib, steel, 0, Math.PI / 2, 0, joint)
    for (const s of [-1, 1]) bar(reach, knee, s * 0.046, 0, top - 0.068, s * 0.23, 0.041, iron)
    bar(reach - 0.099, knee + 0.012, 0, -0.058, top - 0.109, 0, 0.022, rib)
  }
  b.block(center, top - 0.066, 0, 0.149, 0.074, 1.363, rib, steel)
  for (const s of [-1, 1]) {
    b.block(X(s * 0.056), top - 0.015, 0, 0.054, 0.03, 1.359, 0x252725, steel)
    bar(0, top - 0.063, s * 0.652, 0, top - 0.078, s * 0.88, 0.04)
    bar(0, top - 0.078, s * 0.88, 0, top - 0.206, s * 1.023, 0.042)
  }
  // Roof feeder and insulator strap return to the body at the car end.
  bar(-0.634, base, 0.418, -0.882, base, 0.796, 0.041, copper)
  bar(-0.882, base, 0.796, 1.84, deck + 0.085, 0.796, 0.042, copper)
  b.block(X(1.85), deck + 0.048, 0.796, 0.21, 0.11, 0.17, iron, paintedSteel)
}

function switchgear(b: Batch, x: number) {
  // On the 683-4000 the high voltage plant is carried on the SaHa 682,
  // separate from the traction motors in the neighbouring car.
  b.block(x, deck + 0.065, 0, 1.84, 0.129, 1.42, rib, steel)
  for (const z of [-0.384, 0.384]) {
    for (const dx of [-1.39, 1.39]) insulator(b, x + dx, z, 0.474)
    b.block(x, deck + 0.471, z, 2.87, 0.045, 0.044, copper, steel)
    b.block(x, deck + 0.306, z, 0.275, 0.354, 0.259, 0x4e5356, jrPbr().paintedSteel)
    b.block(x, deck + 0.464, z, 0.239, 0.086, 0.243, iron, steel)
  }
  b.block(x + 0.566, deck + 0.184, 0, 0.514, 0.161, 1.076, silver, steel)
}

export function warmRoofMaterials() {
  cladding('short')
  cladding('long')
  cladding('airport')
}

export function carRoof(
  b: Batch, x: number, stock: StockId, n: number, equipment: Roof,
  { nose, cut, crown = 9.79 }: { nose: number; cut: number; crown?: number },
) {
  const { collector, cooler, live, folded } = equipment
  const powered = live.includes(n)
  const trailer = stock === '281' && !powered
  const finish = cladding(trailer ? 'airport' : cooler === 704 ? 'long' : 'short')
  // Only the roof skin follows the cab joint. The wheelbase, collectors
  // and cooler mounts still use the original car datum.
  const center = x - nose * cut / 2
  b.block(center, 2.693, 0, 19.58 - cut, 0.173, 2.15, 0xffffff, finish, 0, 0, 0, sheet)
  railCoolers(b, x, cooler)
  for (const s of [-1, 1]) {
    b.block(center, 2.681, s * 1.328, 19.566 - cut, 0.058, 0.067, rib, steel)
    b.block(center, deck + 0.012, s * 1.055, 19.573 - cut, 0.035, 0.046, silver, steel)
    const joint = x + s * (9.684 - (s === nose ? cut : 0))
    b.block(joint, deck + 0.025, 0, 0.094, 0.049, 2.094, iron, jrPbr().paintedSteel)
    b.block(joint - s * 0.107, deck + 0.032, 0, 0.077, 0.062, 2.074, rib, steel)
  }
  if (nose) {
    const offset = Math.min(9.307, crown - 0.04)
    const u = x + nose * offset
    const paint = jrPbr().paintedSteel
    b.block(x + nose * Math.min(offset, crown - 0.23), deck + 0.043, 0, 0.52, 0.091, 0.327, rib, steel)
    b.block(u, deck + 0.139, 0, 0.313, 0.122, 0.142, silver, paint)
    b.block(u, deck + 0.269, 0, 0.095, 0.252, 0.089, 0xe5e2d6, paint)
    b.block(u, deck + 0.39, 0, 0.259, 0.055, 0.097, 0xd6d8d4, paint)
  }
  const end = stock === '281' ? 1 : -1
  if (powered) {
    pantograph(b, x, end, collector === 'cross', true)
    if (folded.includes(n)) pantograph(b, x, -end, collector === 'cross', false)
    if (stock === '683') switchgear(b, x + 6.974)
  }
  for (const s of [-1, 1]) {
    if (s === end ? powered : folded.includes(n) || (stock === '683' && powered)) continue
    const u = x + s * 6.618
    b.block(u, deck + 0.023, -0.038, 0.958, 0.048, 0.739, rib, jrPbr().paintedSteel)
    b.block(u, deck + 0.052, -0.038, 0.91, 0.035, 0.679, 0xadb1ae, steel)
    for (const z of [-0.288, 0.21]) b.block(u + s * 0.436, deck + 0.073, z, 0.081, 0.022, 0.092, iron, steel)
  }
}
