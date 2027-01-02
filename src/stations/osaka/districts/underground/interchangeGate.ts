import * as T from 'three'
import { Batch, contact, glow, steel } from '../../../../core/art.ts'
import { gatePrints, type GatePrints } from '../../signage/interchangeSigns.ts'
import { umedaFaceMaterial } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'

export type GateDesign = {
  code: 'M16' | 'T20' | 'Y11' | 'HS01' | 'JR-H44'
  name: string
  en: string
  line: string
  color: string
  exit: string
  mode: 'in' | 'out' | 'both' | 'am'
  width: number
  lanes: number
}

const black = 0x1b2129,
  silver = 0xc8cdcf,
  pearl = 0xe4e4df,
  navy = 0x12377a,
  blue = 0x0163ba
const sheet = new T.PlaneGeometry(),
  column = new T.CylinderGeometry(0.5, 0.5, 1, 28)
const floor = -Math.PI / 2

// The rounded reader end projects well past the kick plate on the real machines.
// Extrude in the depth/height plane so the stainless sides stay uninterrupted.
function housingGeometry() {
  const side = new T.Shape()
  side.moveTo(-0.78, 0.064)
  side.lineTo(0.78, 0.064)
  side.lineTo(0.78, 0.26)
  side.bezierCurveTo(0.78, 0.39, 1, 0.37, 1, 0.52)
  side.lineTo(1, 0.739)
  side.quadraticCurveTo(1, 0.824, 0.898, 0.84)
  side.lineTo(0.814, 0.849)
  side.lineTo(0.765, 0.93)
  side.quadraticCurveTo(0.714, 1, 0.55, 1)
  side.lineTo(-0.55, 1)
  side.quadraticCurveTo(-0.81, 1, -0.85, 0.879)
  side.lineTo(-0.93, 0.84)
  side.quadraticCurveTo(-1, 0.806, -1, 0.729)
  side.lineTo(-1, 0.51)
  side.bezierCurveTo(-1, 0.37, -0.78, 0.39, -0.78, 0.26)
  side.closePath()
  const geo = new T.ExtrudeGeometry(side, {
    depth: 0.296,
    curveSegments: 3,
    bevelSegments: 1,
    bevelThickness: 0.014,
    bevelSize: 0.012,
  })
  return geo.translate(0, 0, -0.148).rotateY(-Math.PI / 2)
}
const housing = housingGeometry()

function gateFrame(s: GateDesign) {
  const staff =
    s.exit === '西改札口' || s.exit === '中北西改札' || s.exit === '中南改札' || s.exit === '西口' ? 1 : -1
  const lantern = s.code === 'HS01' && s.exit === '東口'
  const split =
    lantern ||
    (s.code === 'T20' && s.exit !== '中東改札') ||
    (s.code === 'M16' && s.exit !== '北改札') ||
    (s.code === 'Y11' && s.exit === '南改札') ||
    (s.code === 'JR-H44' && s.exit === '西改札口')
  const gap = split ? (lantern ? 1.82 : 1.32) : 0
  return { staff, gap, half: (s.lanes * 1.02 + 0.24 + gap) / 2 }
}
export function gateStripX(s: GateDesign) {
  const { staff, half } = gateFrame(s)
  return staff * (half - 0.63)
}

function machines(b: Batch, d: Batch, s: GateDesign, p: GatePrints) {
  const jr = s.code === 'JR-H44',
    hs = s.code === 'HS01'
  const { staff, gap, half } = gateFrame(s)
  const wide = staff < 0 ? 0 : s.lanes - 1
  const icGate = s.code === 'M16' && s.exit !== '南改札'
  const cut = s.exit === '北東改札' ? 2 : Math.ceil(s.lanes / 2)
  const skin = hs ? 0xa4aaae : jr ? 0xc3c9cc : 0xd1cebf
  b.block(0, 0.011, 0, 2 * half + 0.48, 0.018, 2.23, hs ? 0x45484b : jr ? 0xc5c8c8 : 0xddd7c5)
  function machine(x: number, i: number, entry: boolean, ic: boolean) {
    const trim = jr ? blue : hs ? (ic ? 0xfac72a : navy) : ic ? 0x3546a5 : 0xc52e43
    b.block(x, 0, 0, 1, 1, 1, skin, steel, 0, 0, 0, housing)
    b.block(x, 0.062, 0, 0.343, 0.083, 1.636, black)
    b.block(x, 1.003, -0.068, 0.325, 0.074, 1.282, black, steel)
    b.block(x, 1.046, -0.064, 0.158, 0.036, 1.202, hs ? trim : jr ? blue : 0x3d4448, steel)
    b.block(x, 0.638, 1.017, 0.309, 0.35, 0.048, i < 0 ? black : trim)
    d.block(x, 0.188, 0.797, 0.285, 0.188, 0.027, hs ? black : silver, steel)
    for (const y of [0.14, 0.17, 0.2]) d.block(x + 0.033, y, 0.813, 0.133, 0.01, 0.015, 0x64686c)
    for (const side of [-1, 1]) {
      d.block(x + 0.163 * side, 0.626, 0, 0.007, 0.009, 1.911, 0x535559)
      d.block(x + 0.163 * side, 0.921, -0.129, 0.009, 0.037, 1.208, black)
      b.block(x + 0.168 * side, 0.639, 0.636, 0.027, 0.353, 0.446, 0x34383b)
      b.block(x + 0.184 * side, 0.644, 0.622, 0.018, 0.32, 0.38, jr ? 0x184280 : 0xffbc2a, steel)
    }
    d.block(x, 0.997, 0.659, 0.279, 0.064, 0.29, black, steel, 0, 0.29)
    d.block(x, 1.033, 0.666, 0.21, 0.223, 1, 0xffffff, p.reader(), 0, floor + 0.29, 0, sheet)
    d.block(x, 0.865, 0.898, 0.201, 0.024, 0.065, 0xf2c736)
    d.block(x, 0.881, 0.897, 0.147, 0.011, 0.026, black)
    if (i >= 0) {
      b.block(x - 0.065, 0.668, 1.045, 0.164, 0.238, 0.017, black)
      b.wall(x - 0.065, 0.687, 1.056, 0.151, 0.152, 0, p.indicator(entry))
      b.block(x - 0.066, 0.584, 1.057, 0.119, 0.021, 0.012, entry ? 0x75e445 : 0xff192f, glow)
      d.block(x + 0.081, 0.65, 1.048, 0.091, 0.253, 0.016, 0xe8ece2)
      d.block(x + 0.081, 0.688, 1.059, 0.072, 0.139, 0.012, ic ? navy : 0x1497a0)
    }
    contact(b, x, 0, 0, 0.69, 2.46)
  }
  let x = -half,
    pier = 0
  machine(x, -1, false, false)
  for (let i = 0; i < s.lanes; i++) {
    if (gap && i === cut) {
      pier = x + gap / 2
      x += gap
      machine(x, -1, false, false)
    }
    const pitch = i === wide ? 1.26 : 1.02,
      center = x + pitch / 2
    const order = staff < 0 ? i : s.lanes - 1 - i
    const entry = s.mode === 'in' || (s.mode !== 'out' && order < Math.ceil(s.lanes * 0.57))
    const arch = icGate && i === wide
    const ic = entry && !arch && order % 3 !== 0
    machine(x + pitch, i, entry, ic)
    for (const side of [-1, 1]) {
      const edge = center + side * (pitch / 2 - 0.174)
      const span = (pitch - 0.37) * (side === 1 ? 0.53 : 0.47)
      const leaf = jr ? 0x285bad : hs && side === -1 ? navy : 0xffbe2c
      // The open pair folds along the case; closed leaves meet off-centre.
      const yaw = entry ? side * 1.49 : 0
      b.block(
        edge - ((side * span) / 2) * Math.cos(yaw),
        0.642,
        0.48 + (span / 2) * Math.sin(Math.abs(yaw)),
        span,
        0.297,
        0.048,
        leaf,
        steel,
        yaw,
      )
      if (!entry)
        d.block(edge - side * span * 0.5, 0.643, 0.51, span * 0.54, 0.048, 0.018, jr ? silver : 0xe17b23)
      if (arch) {
        b.block(edge, 1.644, 0.218, 0.106, 1.27, 0.15, pearl, steel)
        b.block(edge, 1.616, 0.301, 0.083, 0.38, 0.025, 0xebf7ff, glow)
        b.block(edge, 0.582, 0.708, 0.043, 0.77, 0.051, 0x1567ec, glow)
      }
    }
    if (arch) b.block(center, 2.277, 0.218, pitch - 0.26, 0.115, 0.15, pearl, steel)
    if (ic) d.block(center, 0.028, 2.171, 0.71, 0.484, 1, 0xffffff, p.decal(), 0, floor, 0, sheet)
    if (i === wide) {
      b.block(center, 0.02, 2.25, 0.337, 0.018, 2.106, 0xe5b432)
      for (let j = -2; j <= 2; j++) d.block(center + j * 0.066, 0.034, 2.25, 0.026, 0.014, 2.086, 0xffdb58)
    }
    x += pitch
  }
  if (s.mode === 'out')
    b.block(0, 0.028, 2.577, 2.175, 0.499, 1, 0xffffff, p.restriction(), 0, floor, 0, sheet)
  return { edge: half + 0.25, pier: gap ? pier : undefined, staff }
}

function suspended(b: Batch, x: number, y: number, z: number, w: number, h: number, print: T.Material) {
  const top = y + h / 2
  b.block(x, y, z, w + 0.083, h + 0.073, 0.17, black, steel)
  b.wall(x, y, z + 0.089, w, h, 0, print)
  for (const side of [-1, 1])
    b.block(x + side * w * 0.401, (top + 3.78) / 2, z, 0.04, 3.78 - top, 0.044, 0x50575a, steel)
}

function shell(b: Batch, d: Batch, s: GateDesign) {
  const plaster = archPlasterMat()
  const { brushedAluminum } = oscRetailPbr()
  const w = s.width - 0.034,
    hs = s.code === 'HS01',
    jr = s.code === 'JR-H44'
  const grid = (hs && s.exit === '東口') || (s.code === 'M16' && s.exit === '南改札')
  const stone = hs ? 0xf2eadc : s.code === 'T20' ? 0xf5f0eb : 0xf7f7f4
  b.block(0, 1.94, -7.4, w, 3.88, 0.141, stone, plaster)
  b.block(0, 0.105, -7.312, w, 0.21, 0.04, 0x7b8081, steel)
  for (let y = 0.25; y < 3.77; y += hs ? 0.109 : 0.571)
    d.block(0, y, -7.321, w - 0.03, 0.009, 0.025, hs ? 0x5e5249 : 0x878b8b, steel)
  for (let x = -w / 2 + 1.06; x < w / 2 - 0.09; x += hs ? 1.26 : 0.984)
    d.block(x, 1.93, -7.323, 0.009, 3.72, 0.019, 0x8c8984, steel)
  for (const side of [-1, 1]) {
    b.block(side * (w / 2 - 0.083), 1.94, -3.41, 0.166, 3.88, 7.98, stone, plaster)
    b.block(side * (w / 2 - 0.173), 0.11, -3.41, 0.038, 0.22, 7.98, 0x7d8282, steel)
    // Brushed stainless corner guards at front & rear jambs (strictly within [-w/2, w/2])
    for (const cz of [0.55, -7.31]) {
      b.block(side * (w / 2 - 0.166), 1.94, cz, 0.042, 3.86, 0.042, 0xcbd0d4, steel)
    }
  }
  // Brushed aluminum linear slatted ceiling (strictly within y <= 3.89)
  b.block(0, 3.825, -3.125, w, 0.126, 8.64, grid ? 0xbfc3c4 : 0xffffff, grid ? steel : brushedAluminum)
  const spacing = grid ? 1.052 : jr ? 0.147 : 0.268
  for (let x = -w / 2 + spacing; x < w / 2 - 0.07; x += spacing) {
    d.block(
      x,
      grid ? 3.711 : 3.752,
      -3.125,
      grid ? 0.079 : 0.022,
      grid ? 0.125 : 0.034,
      8.61,
      grid ? black : 0xffffff,
      grid ? steel : brushedAluminum,
    )
  }
  for (let j = 0; j < (grid ? 9 : 4); j++) {
    const z = 1.11 - j * (grid ? 1.053 : 2.74)
    b.block(
      0,
      grid ? 3.693 : 3.721,
      z,
      w,
      grid ? 0.117 : 0.082,
      grid ? 0.076 : 0.121,
      grid ? black : 0xffffff,
      grid ? steel : brushedAluminum,
    )
  }
  for (const z of [0.29, -2.12, -4.34, -6.72]) {
    const n = Math.floor(w / 3.27)
    for (let j = 0; j < n; j++) {
      const x = w * ((j + 0.5) / n - 0.5)
      if (grid && s.code === 'M16') {
        b.block(x, 3.567, z, 0.216, 0.16, 0.216, 0x51565b, steel, 0, 0, 0, column)
        b.block(x, 3.482, z, 0.177, 0.023, 0.177, 0xfff7ea, glow, 0, 0, 0, column)
      } else {
        b.block(x, 3.632, z, 2.61, 0.113, 0.252, grid ? black : 0x72787c, steel)
        b.block(x, 3.569, z, 2.506, 0.019, 0.18, hs ? 0xfff8eb : 0xe8f4ff, glow)
      }
    }
  }
  b.block(0, 0.007, -4.24, w, 0.014, 6.3, hs ? 0xe5e0d7 : 0xebe9e2, plaster)
  for (let z = -1.123; z > -7.36; z -= 0.61) d.block(0, 0.015, z, w, 0.003, 0.009, 0x8f918f)
  for (let x = -w / 2 + 0.61; x < w / 2 - 0.021; x += 0.61)
    d.block(x, 0.015, -4.24, 0.009, 0.003, 6.3, 0x8f918f)
}

function stairHead(b: Batch, x: number) {
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  // Only the upper edge of the descent is visible from this floor.
  b.block(x, 1.893, -7.263, 3.289, 3.77, 0.091, 0x8b9499, plaster)
  b.block(x, 2.793, -6.151, 3.508, 0.337, 2.304, 0xcad0ce, plaster, 0, -0.16)
  for (let j = 0; j < 3; j++) {
    b.block(x, 2.441 + j * 0.129, -6.909 + j * 0.789, 2.674, 0.051, 0.086, 0xd8ebf6, glow)
    b.block(x, 0.822 + j * 0.35, -7.206, 3.269, 0.019, 0.031, 0x4a5558)
  }
  b.block(x, 0.019, -5.946, 3.23, 0.01, 2.72, 0x494c52)
  b.block(x, 0.034, -4.262, 3.28, 0.027, 0.313, 0xf0c148)
  for (let i = 0; i < 9; i++) b.block(x, 0.027, -4.64 - i * 0.303, 3.194, 0.012, 0.042, 0x909398, steel)
  for (const side of [-1, 1]) {
    const u = x + side * 1.656
    b.block(u + 0.131 * side, 1.475, -6.127, 0.178, 2.947, 2.305, 0xd0d4d2, plaster)
    b.block(u + 0.131 * side, 1.474, -4.972, 0.185, 2.946, 0.054, silver, steel)
    b.block(u, 0.422, -5.831, 0.182, 0.825, 2.892, ARCH_GLASS_COLOR, lowIron)
    b.block(u, 0.113, -5.831, 0.228, 0.198, 2.892, silver, steel)
    b.block(u, 0.873, -5.831, 0.194, 0.085, 2.892, 0x687579, steel)
    b.pipe(u, 0.936, -4.401, u, 0.936, -7.277, 0.069, black)
    b.block(u, 0.455, -4.378, 0.166, 0.864, 0.112, silver, steel)
    b.block(u, 0.686, -4.314, 0.111, 0.119, 0.027, side < 0 ? 0x72f675 : 0xff3734, glow)
  }
  b.pipe(x, 0.128, -7.051, x, 1.014, -5.262, 0.067, silver, steel)
  b.pipe(x, 1.014, -5.262, x, 1.014, -4.581, 0.067, silver, steel)
  b.pipe(x, 1.014, -4.581, x, 0.026, -4.581, 0.062, silver, steel)
}

function paidHall(b: Batch, d: Batch, s: GateDesign, p: GatePrints, edge: number, divider?: number) {
  const level = s.code === 'HS01' && s.exit === '東口',
    jr = s.code === 'JR-H44'
  const vending = s.code === 'T20' && s.exit === '南改札'
  const side =
    divider !== undefined ? -Math.sign(divider) : s.exit.includes('西') || s.exit === '中改札' ? -1 : 1
  const center = level ? 0 : Math.min(edge * 0.4, 2.187) * side
  if (!level) stairHead(b, center)
  if (s.mode !== 'out') {
    // Keep each destination board between the piers, not hidden by a
    // front column or a supplementary access notice on the same sightline.
    const span = divider === undefined ? Math.min(5.252, edge * 1.39) : Math.min(4.776, edge - 0.486)
    const offset = divider === undefined ? 0 : side * (edge - 0.166 - span / 2)
    suspended(b, offset, 2.493, -4.501, span, span / 6.74, p.platform())
  }
  if (level) {
    for (const [i, n] of [4, 3, 2, 1].entries()) {
      const x = (i - 1.5) * Math.min(4.41, edge * 0.592)
      b.block(x, 1.883, -5.862, 0.816, 3.766, 0.813, 0x252a30, steel)
      b.block(x, 1.253, -5.439, 0.824, 0.122, 0.053, n > 2 ? navy : 0xa3222d)
      b.wall(x, 1.748, -5.424, 0.592, 0.682, 0, p.number(n))
      b.block(x + 0.763, 0.027, -4.074, 0.254, 0.016, 5.66, 0xf3be51)
    }
  }
  for (const sign of [-1, 1]) {
    const x = sign * (edge + 0.261)
    const round = !jr && s.code !== 'HS01'
    if (round) {
      b.block(x, 1.873, -3.522, 0.741, 3.746, 0.741, pearl, archPlasterMat(), 0, 0, 0, column)
      b.block(x, 0.087, -3.522, 0.764, 0.17, 0.764, silver, steel, 0, 0, 0, column)
    } else {
      b.block(x, 1.874, -3.522, 0.719, 3.748, 0.754, jr ? pearl : black, jr ? archPlasterMat() : steel)
      b.block(x, 1.963, -3.522, 0.742, 0.118, 0.772, jr ? blue : navy)
    }
    const count = level ? 1 : jr ? 3 : sign === side ? 1 : 2
    for (let i = 0; i < count; i++) {
      if (vending && sign > 0) continue
      const u = sign * (2.54 + i * 1.029) + center
      if (Math.abs(u) > s.width / 2 - 0.75) break
      b.block(u, 1.568, -7.255, 0.993, 1.398, 0.133, 0x878b8c, steel)
      b.wall(u, 1.568, -7.18, 0.923, 1.314, 0, p.poster((i + (sign > 0 ? 1 : 0) + (jr ? 2 : 0)) % 3))
      d.block(u, 2.281, -7.147, 1.01, 0.061, 0.226, 0xa0a5a7, steel)
      d.block(u, 2.245, -7.086, 0.92, 0.021, 0.089, 0xffedd8, glow)
    }
  }
  if (vending) {
    for (const u of [center + 2.581, center + 3.801]) {
      b.block(u, 0.981, -6.828, 1.171, 1.925, 0.832, 0xc42230)
      b.block(u, 1.364, -6.391, 1.066, 0.924, 0.058, 0xececf0, glow)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 9; k++)
          d.block(
            u + (k - 4) * 0.109,
            1.104 + j * 0.265,
            -6.351,
            0.084,
            0.192,
            0.041,
            [0x427ea0, 0x668758, 0xc65f36][(k + j) % 3],
          )
      b.block(u, 0.433, -6.381, 0.872, 0.203, 0.077, black)
    }
  }
}

function lantern(b: Batch, d: Batch, p: GatePrints, x: number) {
  b.block(x, 1.856, 0.03, 1.127, 3.712, 1.09, 0xe6d6be)
  b.block(x, 1.952, 0.041, 1.143, 3.224, 1.112, 0x282221, steel)
  b.wall(x, 1.952, 0.607, 0.971, 3.101, 0, p.lantern())
  for (const side of [-1, 1]) {
    b.wall(x + side * 0.581, 1.952, 0.041, 0.936, 3.101, (side * Math.PI) / 2, p.lantern())
    for (const off of [0.088, 0.39])
      d.block(x + side * off, 1.952, 0.623, 0.022, 3.116, 0.036, 0x493e37, steel)
    d.pipe(x + side * 0.398, 3.047, 0.635, x - side * 0.398, 2.244, 0.635, 0.041, 0x413934, steel, true)
    d.pipe(x + side * 0.398, 2.816, 0.635, x - side * 0.398, 2.015, 0.635, 0.024, 0x413934, steel, true)
  }
  for (const y of [0.437, 0.582, 1.83, 2.145, 2.99, 3.389])
    d.block(x, y, 0.622, 0.999, 0.032, 0.041, black, steel)
  for (let i = -4; i <= 4; i++) d.block(x + i * 0.12, 0.167, 0.581, 0.011, 0.331, 0.016, 0x978573)
}

function pier(b: Batch, d: Batch, s: GateDesign, p: GatePrints, x: number) {
  if (s.code === 'HS01' && s.exit === '東口') return lantern(b, d, p, x)
  const hs = s.code === 'HS01',
    jr = s.code === 'JR-H44'
  const round = s.code === 'Y11' || s.exit === '南改札' || s.exit === '北東改札' || s.exit === '北改札'
  const porcelain = s.code === 'T20' ? 0xf0e9e4 : pearl
  const w = jr || hs ? 0.79 : 0.768
  if (round) {
    b.block(x, 1.875, 0.102, w, 3.75, w, porcelain, archPlasterMat(), 0, 0, 0, column)
    b.block(x, 0.079, 0.102, w + 0.037, 0.158, w + 0.037, silver, steel, 0, 0, 0, column)
    for (const y of [0.98, 2.16, 3.06])
      d.block(x, y, 0.102, w + 0.012, 0.011, w + 0.012, 0x676b69, steel, 0, 0, 0, column)
    if (s.exit === '北改札' && s.code === 'M16')
      for (let i = 0; i < 28; i++) {
        const a = (i * Math.PI) / 14
        d.block(
          x + 0.385 * Math.cos(a),
          1.946,
          0.102 + 0.385 * Math.sin(a),
          0.025,
          3.581,
          0.025,
          0xd2d1c8,
          steel,
        )
      }
  } else {
    b.block(x, 1.871, 0.067, w, 3.742, 0.908, hs ? black : 0xf7f7f4, hs ? steel : archPlasterMat())
    for (const side of [-1, 1])
      d.block(x + side * (w / 2 - 0.017), 1.87, 0.523, 0.037, 3.733, 0.029, silver, steel)
    for (const y of [0.127, 1.056, 2.38, 3.412])
      d.block(x, y, 0.067, w + 0.008, 0.019, 0.917, 0x767675, steel)
    if (jr || hs) b.wall(x, 1.473, 0.55, 0.684, 1.776, 0, p.pier())
  }
}

function fascia(b: Batch, s: GateDesign, p: GatePrints, edge: number) {
  if (s.code === 'M16' && s.exit === '北改札') {
    b.block(0, 3.152, 0.368, 2 * edge + 1.367, 1.243, 1.426, 0x1b1f23, steel)
    b.wall(0, 3.118, 1.092, Math.min(2 * edge + 1, 8.762), 1.08, 0, p.name)
    const n = Math.floor(edge / 1.033)
    for (let j = -n; j <= n; j++) {
      b.block(j * 1.033, 2.521, 0.671, 0.186, 0.043, 0.186, 0xe1e8ed, glow, 0, 0, 0, column)
    }
  } else if (s.code === 'HS01' && s.exit === '東口') {
    suspended(b, -edge * 0.47, 2.943, 0.947, Math.min(6.134, edge), 0.767, p.name)
    suspended(b, edge * 0.5, 2.876, 0.753, 2.636, 0.544, p.tap())
  } else {
    const w = Math.min(7.417, 2 * edge + 0.147)
    const framed = s.mode === 'out' && s.code === 'Y11'
    if (framed) b.block(0, 3.207, 0.229, edge * 2, 1.134, 1.338, 0xf6f6f2, archPlasterMat())
    suspended(b, 0, s.mode === 'both' ? 2.946 : 3.181, 0.991, w, w / 8, p.name)
    if (s.mode === 'out') suspended(b, 0, 2.384, 0.768, 2.416, 0.462, p.restriction())
  }
}

function windows(b: Batch, d: Batch, s: GateDesign, x: number, w: number) {
  const plaster = archPlasterMat()
  const lowIron = archGlass()
  const intercom = s.code === 'JR-H44' && s.exit === '東改札口'
  const trim = s.code === 'HS01' ? 0x293a47 : s.code === 'JR-H44' ? blue : 0x1b3988
  const theme = s.code === 'HS01' ? 'hanshin' : s.code === 'JR-H44' ? 'jrDark' : 'metro'
  const boardWidth = Math.min(w - 0.129, 3.109)
  const boardHeight = boardWidth * 0.212
  const title = umedaFaceMaterial(
    intercom
      ? { jp: 'インターホン', en: 'Intercom', align: 'center' }
      : { jp: 'ごあんない', en: 'Information', icons: ['info'], align: 'center' },
    boardWidth,
    boardHeight,
    theme,
    `Interchange ${s.code} ${intercom ? 'intercom' : 'info'}`,
  )
  b.block(x, 1.89, -1.484, w, 3.78, 0.159, 0xd8d9d4, plaster)
  b.block(x, 1.602, -1.381, w * 0.815, 0.802, 0.082, 0x39434c)
  b.block(x, 0.454, -0.482, w, 0.908, 2.049, 0xb8bbb7, steel)
  b.block(x, 3.012, -0.481, w, 1.53, 2.046, 0xf6f6f2, plaster)
  b.block(x, 2.249, 0.41, w, 0.083, 0.312, trim, steel)
  b.block(x, 2.225, -0.159, w * 0.792, 0.039, 0.169, 0xfff8d9, glow)
  b.block(x, 0.913, 0.47, w + 0.08, 0.112, 0.871, silver, steel)
  b.block(x, 0.835, 0.558, w, 0.051, 0.111, trim)
  b.block(x, 1.612, 0.458, w - 0.077, 1.33, 0.022, ARCH_GLASS_COLOR, lowIron)
  for (const side of [-1, 1]) {
    b.block(x + side * (w / 2 - 0.061), 1.597, -0.499, 0.121, 1.441, 2.061, silver, steel)
    b.block(x + side * w * 0.256, 1.569, 0.484, 0.059, 1.34, 0.068, silver, steel)
    d.block(x + side * w * 0.271, 1.882, -1.326, w * 0.212, 0.142, 0.046, 0x9da5a7)
    d.block(x + side * w * 0.271, 1.63, -1.326, w * 0.212, 0.07, 0.046, 0xc6d4d7)
  }
  b.block(x, 1.847, 0.488, w, 0.063, 0.068, silver, steel)
  b.block(x, 2.742, 0.573, boardWidth + 0.061, boardHeight + 0.05, 0.107, black)
  b.wall(x, 2.742, 0.643, boardWidth, boardHeight, 0, title)
  b.block(x - 0.241, 1.177, -0.125, 0.076, 0.432, 0.125, black)
  b.block(x - 0.241, 1.346, -0.105, 0.58, 0.401, 0.077, 0x293036, steel, 0.254)
  b.block(x + 0.258, 1.192, 0.611, 0.298, 0.443, 0.184, intercom ? 0xf3c13e : 0x13899c)
  d.block(x + 0.258, 1.241, 0.714, 0.247, 0.217, 0.043, black)
  d.block(x + 0.258, 1.251, 0.741, 0.197, 0.143, 0.023, 0x93c5dc, glow)
  d.block(x + 0.258, 1.06, 0.714, 0.091, 0.041, 0.033, 0xd9ef72, glow)
}

function ticketBank(b: Batch, d: Batch, s: GateDesign, p: GatePrints, x: number, w: number) {
  const n = Math.max(1, Math.floor(w / 1.04)),
    pitch = w / n
  const hs = s.code === 'HS01',
    jr = s.code === 'JR-H44'
  const back = hs ? 0x31363a : jr ? 0x607071 : 0x778185
  const trim = hs ? 0x154c97 : jr ? 0x308070 : 0x192886
  b.block(x, 1.879, -0.569, w, 3.758, 1.839, back)
  b.block(x, 0.372, 0.441, w, 0.742, 0.358, back, steel)
  b.block(x, 0.719, 0.665, w, 0.082, 0.557, silver, steel)
  b.block(x, 3.366, 0.424, w, 0.74, 0.273, back)
  b.block(x, 2.962, 0.564, w, 0.04, 0.158, 0xffefd5, glow)
  b.block(x, 2.381, 0.482, w, 1.19, 0.176, black, steel, 0, 0.133)
  b.block(x, 2.368, 0.58, w - 0.069, 1.094, 1, 0xffffff, p.route(), 0, 0.133, 0, sheet)
  for (let i = 0; i < n; i++) {
    const u = x + pitch * (i + 0.5) - w / 2
    b.block(u, 1.238, 0.564, 0.922, 0.961, 0.392, 0xe2e3df, steel, 0, -0.252)
    b.block(u, 1.334, 0.779, 0.651, 0.501, 0.095, black, steel, 0, -0.252)
    b.block(u, 1.348, 0.828, 0.584, 0.399, 1, 0xffffff, p.screen(), 0, -0.252, 0, sheet)
    d.block(u, 1.649, 0.682, 0.811, 0.105, 0.043, trim, steel, 0, -0.252)
    b.block(u, 0.887, 0.826, 0.853, 0.244, 0.198, 0xd7d6d1, steel)
    b.block(u - 0.14, 0.89, 0.934, 0.426, 0.133, 0.093, black)
    b.block(u - 0.14, 0.922, 0.986, 0.382, 0.024, 0.019, 0x7cee86, glow)
    d.block(u + 0.248, 0.893, 0.948, 0.193, 0.094, 0.082, trim)
    d.block(u + 0.248, 0.893, 0.993, 0.142, 0.016, 0.014, 0xffe47a, glow)
    d.block(u + 0.367, 1.286, 0.79, 0.047, 0.236, 0.039, trim, steel, 0, -0.252)
    d.block(u, 0.378, 0.631, pitch - 0.063, 0.587, 0.029, 0x666d71, steel)
  }
}

function wings(b: Batch, d: Batch, s: GateDesign, p: GatePrints, edge: number, staff: number) {
  const hs = s.code === 'HS01',
    east = hs && s.exit === '東口',
    jr = s.code === 'JR-H44'
  const start = edge + (east ? 1.24 : 0.89),
    end = s.width / 2 - 0.159
  const width = end - start
  for (const side of [-1, 1]) {
    const post = side * (edge + (east ? 0.608 : 0.441))
    pier(b, d, s, p, post)
    const length = Math.min(width, side === staff ? 4.317 : 5.406)
    const x = side * (start + length / 2)
    const tickets = s.mode !== 'out' && length > 2.73 && s.exit !== '百貨店口' && s.exit !== '中東改札'
    let remainder = width
    if ((side === staff && length >= 1.218) || tickets) {
      if (side === staff) windows(b, d, s, x, length)
      else ticketBank(b, d, s, p, x, length)
      remainder -= length
    }
    if (remainder > 0.002) {
      const u = side * (end - remainder / 2)
      b.block(u, 1.88, -0.476, remainder, 3.76, 2.112, hs ? 0xf2eadc : 0xf7f7f3, archPlasterMat())
      b.block(u, 0.095, 0.597, remainder, 0.19, 0.057, 0x8c9496, steel)
      for (let y = 0.213; y < 3.739; y += hs ? 0.117 : 0.584)
        d.block(u, y, 0.581, remainder, 0.012, 0.015, 0x8c8984, steel)
      if (east && remainder > 0.874) b.wall(u, 1.893, 0.614, 0.819, 2.095, 0, p.pier())
      else if (remainder > 0.968) {
        const posters = Math.min(2, Math.floor(remainder / 0.968))
        for (let j = 0; j < posters; j++) {
          const a = u + (j - (posters - 1) / 2) * 0.968
          b.block(a, 1.697, 0.616, 0.933, 1.331, 0.057, silver, steel)
          b.wall(a, 1.697, 0.654, 0.871, 1.266, 0, p.poster((j + 1) % 3))
        }
      }
    }
    if (side !== staff && (s.mode === 'am' || s.mode === 'in')) {
      const w = Math.min(3.651, width - 0.076)
      suspended(
        b,
        side * (start + width / 2),
        s.mode === 'am' ? 2.729 : 3.327,
        0.793,
        w,
        w * 0.214,
        p.restriction(),
      )
    }
    b.block(
      side * (start + width / 2),
      3.711,
      0.489,
      width,
      0.093,
      0.893,
      east ? 0xbfc3c4 : 0xffffff,
      east ? steel : oscRetailPbr().brushedAluminum,
    )
    b.block(side * (start + width / 2), 3.652, 0.787, width, 0.029, 0.122, 0xfff5df, glow)
    b.block(side * (end - 0.056), 1.857, 0.401, 0.166, 3.712, 0.606, hs ? 0xf2eadc : 0xf7f7f3, archPlasterMat())
    b.block(side * (end - 0.122), 1.857, 0.688, 0.036, 3.7, 0.036, 0xcbd0d4, steel)
  }
}

export function interchangeGate(g: T.Group, s: GateDesign) {
  const b = new Batch(g),
    d = new Batch(g),
    p = gatePrints(g, s)
  const { edge, staff, pier: divider } = machines(b, d, s, p)
  shell(b, d, s)
  paidHall(b, d, s, p, edge, divider)
  if (divider !== undefined) pier(b, d, s, p, divider)
  fascia(b, s, p, edge)
  wings(b, d, s, p, edge, staff)
  b.finish()
  d.finish(38)
}
