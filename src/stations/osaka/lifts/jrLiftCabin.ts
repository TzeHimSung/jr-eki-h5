import * as T from 'three'
import { canvas, glow, label, random, rod16, steel } from '../../../core/art.ts'
import { cabinLayer } from '../../../core/lift.ts'
import { Shop, pi, print, type Print } from '../districts/interiors/interiorArt.ts'

type Trim = {
  name: string
  leaf: T.Material
  directory: Print
  captions: Record<string, [string, string]>
}

const sides = [-1, 1] as const
const graphite = 0x282f35,
  chrome = 0xc9cece
const blue = '#00599a',
  white = '#f6f9fa',
  black = '#111c24'

function steelPanel(doors = false) {
  const w = doors ? 960 : 320,
    h = doors ? 1792 : 640
  const map = canvas(w, h, (c) => {
    const r = random(479)
    const sheen = c.createLinearGradient(0, 0, w, w * 0.08)
    const tones = doors
      ? ['#a8b3bb', '#d9dfe2', '#f0f0e9', '#c8cdd2', '#f5f4ef', '#d6d8da', '#aeb9c0']
      : ['#919aa1', '#d2d4d3', '#e7e4de', '#a9b0b5', '#dadeda', '#edf0ed', '#909a9d']
    tones.forEach((s, i) => sheen.addColorStop(i / (tones.length - 1), s))
    c.fillStyle = sheen
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w * 10; i++) {
      c.fillStyle = i % 2 ? '#fafafa18' : '#1827340e'
      c.fillRect(r() * w, r() * (h + 130) - 130, 0.3 + r(), 20 + r() * 110)
    }
    const shade = c.createLinearGradient(0, 0, 0, h)
    shade.addColorStop(0, '#14212a88')
    shade.addColorStop(0.09, '#fffbe644')
    shade.addColorStop(0.73, '#c6ced000')
    shade.addColorStop(1, '#222c3c94')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
    if (!doors) return

    // Enamel waist band, rubber seals and wired, dark vision panels.
    // The leaves must stay opaque when the camera isolates the moving car.
    c.fillStyle = blue
    c.fillRect(0, 942, w, 46)
    c.fillStyle = '#66b8d4'
    c.fillRect(0, 994, w, 9)
    c.fillStyle = '#364046'
    c.fillRect(0, 1634, w, 4)
    c.fillRect(474, 0, 12, h)
    for (const x of [240, 720]) {
      for (const [inset, fill] of [
        [0, '#f3f6fa'],
        [4, '#656c71'],
        [10, '#182129'],
      ] as const) {
        c.fillStyle = fill
        c.beginPath()
        c.roundRect(x - 129 + inset, 180 + inset, 258 - inset * 2, 710 - inset * 2, 38 - inset)
        c.fill()
      }
      c.save()
      c.beginPath()
      c.roundRect(x - 111, 198, 222, 674, 22)
      c.clip()
      const tint = c.createLinearGradient(0, 192, 0, 884)
      tint.addColorStop(0, '#2a404d')
      tint.addColorStop(0.21, '#5a727e')
      tint.addColorStop(0.6, '#344957')
      tint.addColorStop(1, '#1e2b38')
      c.fillStyle = tint
      c.fillRect(x - 119, 190, 238, 694)
      c.strokeStyle = '#a6c1ca40'
      c.lineWidth = 1.7
      c.beginPath()
      for (const d of sides) {
        for (let y = -64; y < 1160; y += 52) {
          c.moveTo(x - 120, y)
          c.lineTo(x + 120, y + d * 240)
        }
      }
      c.stroke()
      c.transform(1, 0, -0.36, 1, 164, 0)
      c.fillStyle = '#dff7ff17'
      c.fillRect(x - 92, 160, 42, 760)
      c.fillRect(x - 42, 160, 11, 760)
      c.restore()
      c.fillStyle = '#f6f3df'
      c.fillRect(x - 115, 745, 230, 58)
      c.fillStyle = '#ffba0c'
      c.beginPath()
      c.moveTo(x - 87, 752)
      c.lineTo(x - 65, 795)
      c.lineTo(x - 109, 795)
      c.fill()
      label(c, '!', x - 87, 782, 28, black, 850, 'center')
      label(c, 'ドアにご注意', x + 22, 775, 27, black, 700, 'center')
    }
  })
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.41,
    metalness: 0.24,
    emissive: 0x888985,
    emissiveMap: map,
  })
}

function slidingDoors(group: T.Group, leaf?: T.Material) {
  const material = leaf ?? steelPanel(true)
  // Compress the centre gaskets very slightly: exact edge-to-edge contact
  // can leak along the centre ray after a world rotation and translation.
  const halfLeaf = 0.297,
    closed = halfLeaf - 0.0001
  // JR splits one print across the centre seam. A separate per-leaf
  // design (such as the narrow HERBIS vision panel) needs the full UVs.
  const leaves = sides.flatMap((d) => {
    const geometry = new T.BoxGeometry(2 * halfLeaf, 2.232, 0.046)
    const uv = geometry.getAttribute('uv'),
      normal = geometry.getAttribute('normal')
    for (let i = 0; i < uv.count; i++) {
      const z = normal.getZ(i)
      if (!z) uv.setX(i, 0)
      else if (!leaf) uv.setX(i, (uv.getX(i) + (z * d > 0 ? 1 : 0)) / 2)
    }
    return sides.map((side) => {
      const leaf = new T.Mesh(geometry, material)
      leaf.position.set(d * closed, 1.116, side * 1.362)
      group.add(leaf)
      return { side, d, leaf }
    })
  })
  const light = new T.Mesh(
    new T.BoxGeometry(1.08, 0.009, 0.005),
    new T.MeshBasicMaterial({ color: 0x4cf7cb }),
  )
  light.visible = false
  group.add(light)
  return (openSide: 1 | -1, gap: number) => {
    const offset = T.MathUtils.lerp(closed, halfLeaf + 0.565, T.MathUtils.clamp(gap, 0, 1))
    for (const { side, d, leaf } of leaves) leaf.position.x = d * (side === openSide ? offset : closed)
    light.position.set(0, 2.2025, openSide * 1.243)
    light.visible = gap > 0
  }
}

function readout(captions?: Trim['captions']) {
  const map = canvas(624, 144, () => {})
  const c = map.image.getContext('2d')!
  let current = '',
    direction = 0,
    lastSub = ''
  function show(floor: string, motion: number, subtitle?: readonly [string, string]) {
    const subKey = subtitle ? subtitle[0] + '|' + subtitle[1] : ''
    if (floor === current && motion === direction && subKey === lastSub) return
    current = floor
    direction = motion
    lastSub = subKey
    c.clearRect(0, 0, 624, 144)
    const glass = c.createLinearGradient(0, 0, 0, 144)
    glass.addColorStop(0, '#304550')
    glass.addColorStop(0.46, '#13232b')
    glass.addColorStop(0.47, '#09141b')
    glass.addColorStop(1, '#0e1d26')
    c.fillStyle = glass
    c.fillRect(0, 0, 624, 144)
    if (motion) {
      c.fillStyle = motion > 0 ? '#83ffd1' : '#fff1c5'
      for (let i = 0; i < 9; i++) {
        const width = i < 5 ? 9 + i * 19 : 27
        c.fillRect(68 - width / 2, 67 + (i - 4) * 11 * motion, width, 10)
      }
    }
    label(c, floor, 214, 74, 114, '#ffbb48', 700, 'center', 176)
    c.fillStyle = '#69727d'
    c.fillRect(327, 20, 2, 104)
    const [jp, en] =
      subtitle ??
      captions?.[floor] ??
      (floor === 'B2'
        ? ['連絡通路', 'Transfer passage']
        : floor === 'B1'
          ? ['うめきた地下口', 'Umekita Gate']
          : floor === '2F'
            ? ['ホーム', 'Platforms']
            : floor === 'M2'
              ? ['中2階', 'Mezzanine']
              : ['改札階', 'Ticket Gates'])
    label(c, jp, 476, 51, 54, white, 650, 'center', 271)
    label(c, en, 476, 107, 32, '#b8d6e8', 550, 'center', 271)
    c.fillStyle = '#07203136'
    for (let y = 0; y < 144; y += 4) c.fillRect(0, y, 624, 1)
    map.needsUpdate = true
  }
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { material, show }
}

// A single set of faces serves the upright stations and both low panels.
// M2 is not a stop on every shaft and 1F isn't reachable from every car.
function floorKeys() {
  const map = canvas(600, 160, () => {})
  const c = map.image.getContext('2d')!
  let active = '',
    shown: readonly string[] = []
  function show(stops: readonly string[], selected: string) {
    if (selected === active && stops.length === shown.length && stops.every((s, i) => s === shown[i])) return
    active = selected
    shown = stops.slice()
    c.clearRect(0, 0, 600, 160)
    c.fillStyle = '#20272b'
    c.fillRect(0, 0, 600, 160)
    const spun = c.createLinearGradient(0, 8, 0, 152)
    for (const [i, tint] of ['#f5f8fb', '#879299', '#d1d7db', '#697277', '#dee6ed'].entries())
      spun.addColorStop(i / 4, tint)
    for (const [i, floor] of stops.entries()) {
      const x = 300 + (i - (stops.length - 1) / 2) * 194
      const lit = floor === active
      for (const [r, color] of [
        [77, '#070d10'],
        [73, spun],
        [65, '#1a2329'],
        [61, lit ? '#ffa629' : '#c5dfed'],
        [lit ? 52 : 56, '#19232a'],
      ] as const) {
        c.fillStyle = color
        c.beginPath()
        c.arc(x, 80, r, 0, 2 * pi)
        c.fill()
      }
      label(c, floor, x, 81, 61, lit ? '#ffcd68' : white, 700, 'center', 92)
    }
    map.needsUpdate = true
  }
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.userData.reactive = 0.8
  return { material, show }
}

function fittings(directory?: Print) {
  // The light from the diffusers and contact under the rail belong to the
  // car, not the street lighting. Both linings still fit in the decal atlas.
  const lining = print(516, 438, (c, w, h) => {
    const wash = c.createLinearGradient(0, 0, 0, h)
    wash.addColorStop(0, '#f7fcfa')
    wash.addColorStop(0.12, '#dce2df')
    wash.addColorStop(0.67, '#bcc5c6')
    wash.addColorStop(0.72, '#939fa2')
    wash.addColorStop(0.76, '#b9c1c2')
    wash.addColorStop(1, '#97a0a2')
    c.fillStyle = wash
    c.fillRect(0, 0, w, h)
    const edges = c.createLinearGradient(0, 0, w, 0)
    for (const t of [0, 0.5, 1]) edges.addColorStop(t, t === 0.5 ? '#16252800' : '#1625282b')
    c.fillStyle = edges
    c.fillRect(0, 0, w, h)
    for (const x of [172, 344]) {
      c.fillStyle = '#455761'
      c.fillRect(x, 0, 1.4, h)
      c.fillStyle = '#ffffffb3'
      c.fillRect(x + 2, 0, 1, h)
    }
  })
  const station =
    directory ??
    print(444, 532, (c, w, h) => {
      c.fillStyle = white
      c.fillRect(0, 0, w, h)
      c.fillStyle = blue
      c.fillRect(0, 0, w, 108)
      label(c, '大阪駅', 30, 54, 52, white, 720)
      label(c, 'Osaka Station', 412, 56, 26, white, 590, 'right', 188)
      c.fillStyle = black
      c.fillRect(73, 135, 298, 180)
      c.fillStyle = '#e0ebec'
      for (const x of [86, 225]) c.fillRect(x, 149, 133, 164)
      c.fillStyle = blue
      for (const d of sides) {
        c.save()
        c.translate(222, 227)
        c.scale(d, 1)
        c.fillRect(40, -10, 117, 20)
        c.beginPath()
        c.moveTo(152, -38)
        c.lineTo(194, 0)
        c.lineTo(152, 38)
        c.fill()
        c.restore()
      }
      label(c, 'エレベーター', 222, 374, 52, black, 700, 'center')
      label(c, 'Elevator', 222, 426, 33, black, 570, 'center')
      c.fillStyle = '#ffcf38'
      c.fillRect(0, 465, w, 67)
      label(c, 'ドアは両側にあります', 222, 498, 34, black, 720, 'center')
    })
  const access = print(160, 160, (c) => {
    c.fillStyle = blue
    c.fillRect(0, 0, 160, 160)
    c.fillStyle = c.strokeStyle = white
    c.beginPath()
    c.arc(57, 30, 14, 0, 2 * pi)
    c.fill()
    c.lineWidth = 11
    c.beginPath()
    c.arc(64, 99, 37, 0.06, 4.26)
    c.stroke()
    c.beginPath()
    c.moveTo(59, 46)
    c.lineTo(65, 85)
    c.lineTo(104, 85)
    c.lineTo(122, 124)
    c.lineTo(137, 118)
    c.moveTo(62, 61)
    c.lineTo(99, 61)
    c.stroke()
  })
  const speaker = print(310, 90, (c) => {
    c.fillStyle = '#909ca1'
    c.fillRect(0, 0, 310, 90)
    for (let i = 0; i < 24; i++)
      for (let j = 0; j < 6; j++) {
        const x = 10 + i * 12.5 + (j % 2) * 4, y = 12 + j * 13
        c.fillStyle = '#cbd4d8'
        c.beginPath()
        c.arc(x, y + 1.6, 4.3, 0, 2 * pi)
        c.fill()
        c.fillStyle = '#101920'
        c.beginPath()
        c.arc(x, y, 4.1, 0, 2 * pi)
        c.fill()
      }
  })
  const buttons = ['開', '閉', '非常'].map((s, i) =>
    print(160, 160, (c) => {
      c.strokeStyle = ['#80ffd3', '#b9d5ef', '#ffdb72'][i]
      c.lineWidth = 7
      c.beginPath()
      c.arc(80, 80, 71, 0, 2 * pi)
      c.stroke()
      label(c, s, 80, 81, i === 2 ? 48 : 76, i === 2 ? black : white, 700, 'center', 111)
    }),
  )
  return { lining, station, access, speaker, buttons }
}

function button(p: Shop, icons: ReturnType<typeof fittings>, i: number, x: number, y: number) {
  p.block(x, y, 0.035, 0.111, 0.019, 0.111, chrome, steel, 0, pi / 2, 0, rod16)
  p.block(x, y, 0.046, 0.094, 0.016, 0.094, [0x12895d, graphite, 0xffc533][i], steel, 0, pi / 2, 0, rod16)
  p.stamp(icons.buttons[i], x, y, 0.055, 0.094, 0.094)
}

// A faint image of the opposite lining under the polished silver keeps the
// mirror legible on the isolated cabin layer without a second scene pass.
function safetyGlass() {
  const map = canvas(192, 384, (c) => {
    const wash = c.createLinearGradient(0, 0, 70, 384)
    for (const [i, color] of ['#f7ffff', '#98aeb8', '#d6dfe0', '#a3b1b8', '#647989'].entries())
      wash.addColorStop(i / 4, color)
    c.fillStyle = wash
    c.fillRect(0, 0, 192, 384)
    c.fillStyle = '#415969'
    for (const x of [7, 124]) {
      c.beginPath()
      c.roundRect(x, 49, 60, 155, 9)
      c.fill()
    }
    c.fillStyle = '#33668a'
    c.fillRect(0, 239, 192, 11)
    c.fillStyle = '#43515d'
    c.fillRect(94, 0, 3, 384)
    c.transform(1, 0, -0.46, 1, 0, 0)
    c.fillStyle = '#ffffff45'
    for (const x of [122, 153, 271]) c.fillRect(x, 0, x === 122 ? 24 : 6, 384)
  })
  return new T.MeshStandardMaterial({
    name: 'JR cabin safety mirror', color: 0xe0edf3, metalness: 0.92, roughness: 0.13,
    emissive: 0xc8dae0, emissiveMap: map, emissiveIntensity: 0.45,
  })
}

const mirrorPane = new T.PlaneGeometry()
const elbow = new T.TorusGeometry(1, 0.34, 10, 6, pi / 2).rotateX(pi / 2)

// Local Z is measured from the finished wall. Quarter bends turn back into
// flush sockets instead of leaving snagging ends next to the doorway.
function handrail(b: Shop, halfRun: number) {
  const y = 0.85, reach = 0.096, radius = 0.06
  b.block(0, y, reach, 0.041, 2 * halfRun, 0.041, chrome, steel, 0, 0, pi / 2, rod16)
  for (const s of sides) {
    const x = s * (halfRun + radius)
    b.block(s * halfRun, y, reach - radius, radius, radius, radius, chrome, steel, s > 0 ? 0 : -pi / 2, 0, 0, elbow)
    b.block(x, y, 0.006, 0.076, 0.016, 0.076, chrome, steel, 0, pi / 2, 0, rod16)
    b.block(x, y, 0.024, 0.041, 0.024, 0.041, chrome, steel, 0, pi / 2, 0, rod16)
    if (halfRun > 0.8) {
      b.block(s * 0.38, y, 0.005, 0.067, 0.014, 0.067, chrome, steel, 0, pi / 2, 0, rod16)
      b.block(s * 0.38, y, 0.048, 0.03, 0.08, 0.03, chrome, steel, 0, pi / 2, 0, rod16)
    }
  }
}

function finishes(style?: Trim) {
  return {
    metal: steelPanel(),
    mirror: safetyGlass(),
    floor: floorKeys(),
    indicator: readout(style?.captions),
    icons: fittings(style?.directory),
  }
}

type Finishes = ReturnType<typeof finishes>

// Local +Z points into the car at each end. The doors run behind the
// returns, with a short overlap on all four edges of the opening.
function endWall(b: Shop, { metal, mirror, floor, indicator, icons }: Finishes) {
  b.block(0, 0.021, 0.109, 1.314, 0.023, 0.214, chrome, steel)
  for (const z of [0.024, 0.052, 0.08, 0.108]) b.block(0, 0.033, z, 1.18, 0.003, 0.009, graphite)
  b.block(0, 0.033, 0.188, 1.133, 0.003, 0.032, 0xffc42d)
  for (const d of sides) {
    b.block(d * 0.885, 1.107, 0.11, 0.638, 2.214, 0.077, 0xffffff, metal)
    b.block(d * 0.581, 1.104, 0.148, 0.032, 2.208, 0.018, graphite)
    b.block(d * 0.592, 1.106, 0.158, 0.007, 2.211, 0.005, 0xffc332)
    b.block(d * 0.865, 0.114, 0.151, 0.529, 0.174, 0.012, chrome, steel)
  }
  b.block(0, 2.316, 0.112, 2.396, 0.242, 0.081, chrome, metal)
  b.block(0, 2.3, 0.157, 0.801, 0.184, 0.016, graphite)
  b.wall(0, 2.3, 0.167, 0.675, 0.156, 0, indicator.material)
  // Either end can be the rear. Keep the mirror and rail entirely on the
  // fixed return opposite the upright COP, never across the through doors.
  const rear = b.at({ x: -0.86, z: 0.149, yaw: 0 })
  handrail(rear, 0.146)
  const tilt = 0.065
  rear.block(0, 1.52, 0.004, 0.425, 0.821, 0.014, graphite, steel)
  rear.block(0, 1.88, 0.029, 0.425, 0.081, 0.058, graphite, steel)
  rear.soft(0, 1.52, 0.042, 0.478, 0.942, 0.025, chrome, steel, 0, tilt)
  rear.block(0, 1.52, 0.056, 0.442, 0.89, 0.004, graphite, steel, 0, tilt)
  rear.block(0, 1.52, 0.059, 0.43, 0.878, 1, 0xffffff, mirror, 0, tilt, 0, mirrorPane)

  const p = b.at({ x: 0.86, z: 0.147, yaw: 0 })
  p.soft(0, 1.392, 0.009, 0.437, 1.254, 0.026, chrome, steel)
  p.block(0, 1.392, 0.022, 0.404, 1.2, 0.012, graphite)
  p.stamp(icons.speaker, 0, 1.897, 0.03, 0.239, 0.069)
  p.wall(0, 1.753, 0.031, 0.364, 0.084, 0, indicator.material)
  button(p, icons, 2, 0, 1.549)
  p.wall(0, 1.299, 0.031, 0.36, 0.096, 0, floor.material)
  button(p, icons, 0, -0.081, 1.09)
  button(p, icons, 1, 0.081, 1.09)
  p.block(0, 0.867, 0.03, 0.345, 0.006, 0.005, chrome, steel)
}

function sideWall(b: Shop, { metal, floor, indicator, icons }: Finishes) {
  b.stamp(icons.lining, 0, 1.278, 0.019, 2.532, 2.142)
  b.block(0, 0.121, 0.012, 2.524, 0.194, 0.027, chrome, metal)
  b.block(0, 2.381, 0.012, 2.522, 0.086, 0.027, chrome, steel)
  b.block(0, 2.357, 0.028, 2.422, 0.019, 0.012, 0xe4f6ff, glow)
  const p = b.at({ x: 0, z: 0.018, yaw: 0 })
  handrail(p, 1.004)
  p.block(-0.81, 1.665, 0.009, 0.396, 0.472, 0.019, graphite, steel)
  p.stamp(icons.station, -0.81, 1.665, 0.02, 0.382, 0.458)
  p.soft(0, 1.13, 0.009, 1.145, 0.326, 0.026, chrome, steel)
  p.block(0, 1.13, 0.022, 1.096, 0.28, 0.012, graphite)
  p.stamp(icons.access, -0.451, 1.13, 0.03, 0.13, 0.13)
  p.stamp(icons.speaker, -0.205, 1.2, 0.03, 0.238, 0.069)
  p.wall(0.164, 1.2, 0.031, 0.364, 0.084, 0, indicator.material)
  button(p, icons, 0, -0.28, 1.06)
  button(p, icons, 1, -0.13, 1.06)
  p.wall(0.164, 1.06, 0.031, 0.36, 0.096, 0, floor.material)
  button(p, icons, 2, 0.447, 1.06)
}

export function jrLiftCabin(style?: Trim) {
  const group = new T.Group(),
    b = new Shop(group),
    trim = finishes(style),
    slide = slidingDoors(group, style?.leaf)
  group.name = style?.name ?? 'JR platform cabin'
  b.block(0, 0.008, 0, 2.4, 0.016, 2.814, graphite)
  b.block(0, 0.018, 0, 2.242, 0.006, 2.405, 0x89979f)
  b.block(0, 2.452, 0, 2.4, 0.072, 2.814, chrome)
  b.block(0, 2.411, 0, 1.986, 0.024, 2.197, graphite)
  b.block(0, 2.389, 0, 0.026, 0.029, 2.185, chrome, steel)
  for (const z of [-1.08, -0.359, 0.359, 1.08])
    b.block(0, 2.39, z, 1.951, 0.026, 0.019, chrome, steel)
  for (const side of sides) {
    for (let i = -1; i <= 1; i++)
      b.block(side * 0.489, 2.397, i * 0.718, 0.949, 0.018, 0.695, i ? 0xfff2dd : 0xf6fbff, glow)
    b.block(side * 1.045, 2.407, 0, 0.138, 0.025, 2.202, graphite)
    for (let i = 0; i < 5; i++)
      b.block(side * (0.98 + i * 0.031), 2.391, 0, 0.014, 0.036, 2.18, chrome, steel, 0, 0, side * 0.28)
    b.block(side * 1.174, 1.22, 0, 0.036, 2.44, 2.814, graphite)
    endWall(b.at({ x: 0, z: side * 1.407, yaw: side > 0 ? pi : 0 }), trim)
    sideWall(b.at({ x: side * 1.156, z: 0, yaw: (-side * pi) / 2 }), trim)
  }
  b.compile()
  group.traverse((o) => o.layers.set(cabinLayer))

  function set(
    openSide: 1 | -1,
    gap: number,
    floor: string,
    destination: string,
    motion: -1 | 0 | 1,
    stops: readonly string[],
    subtitle?: readonly [string, string],
  ) {
    slide(openSide, gap)
    trim.indicator.show(floor, motion, subtitle)
    trim.floor.show(stops, floor === destination && !motion ? '' : destination)
  }
  return { group, set }
}
