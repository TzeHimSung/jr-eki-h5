// Survey control points in the same metre frame as public/street.json.
// Elevation is the stepping plane: the top of the rail is 1.075 m below it.
export type Point = [number, number]
type Section = [x: number, z: number, width: number]
export type Platform = {
  number: number
  y: number
  from: number
  to: number
  sections: Section[]
  points: Point[]
  path: Point[]
}

// Cubic Hermite in world X. The shared derivatives also keep the rolling
// stock tangent to the track through the joins between surveyed sections.
function sample(rows: number[][], x: number, column: number, approach = false) {
  let k = 1
  while (k + 1 < rows.length && x > rows[k][0]) k++
  const a = rows[k - 1],
    b = rows[k]
  const prev = rows[k - 2] ?? a,
    next = rows[k + 1] ?? b
  const span = b[0] - a[0]
  const u = (x - a[0]) / span
  const v = (b[column] - a[column]) / span
  // Weight the short station chords more than the long approach chords.
  function tangent(p: number[], q: number[], r: number[]) {
    if (!approach || p === q || q === r) return (r[column] - p[column]) / (r[0] - p[0])
    const h = q[0] - p[0],
      k = r[0] - q[0]
    return ((k * (q[column] - p[column])) / h + (h * (r[column] - q[column])) / k) / (h + k)
  }
  const left = tangent(prev, a, b)
  const right = tangent(a, b, next)
  const c = 3 * v - 2 * left - right
  const d = left + right - 2 * v
  return {
    value: a[column] + span * u * (left + u * (c + u * d)),
    slope: left + u * (2 * c + 3 * u * d),
  }
}

export function platformAt(p: Platform, x: number, lateral = 0) {
  x = Math.min(p.to, Math.max(p.from, x))
  const z = sample(p.sections, x, 1)
  const yaw = -Math.atan(z.slope)
  return {
    x: x + Math.sin(yaw) * lateral,
    y: p.y,
    z: z.value + Math.cos(yaw) * lateral,
    yaw,
    width: sample(p.sections, x, 2).value,
  }
}

function point(p: { x: number; z: number }): Point {
  return [p.x, p.z]
}

function island(number: number, sections: Section[]): Platform {
  const from = sections[0][0],
    to = sections[sections.length - 1][0]
  const p: Platform = {
    number,
    from,
    to,
    y: number < 21 ? 6 : -12,
    sections,
    points: [],
    path: [],
  }
  const n = Math.ceil((to - from) / 4)
  const north: Point[] = []
  for (let i = 0; i <= n; i++) {
    const x = from + (i * (to - from)) / n
    const center = platformAt(p, x)
    p.path.push(point(center))
    p.points.push(point(platformAt(p, x, center.width / 2)))
    north.push(point(platformAt(p, x, -center.width / 2)))
  }
  p.points.push(...north.reverse())
  return p
}

// w728097835, w944715211..207. Controls are [X, south lip, north lip].
// Smooth the former, narrow platform tails into the new West Gate landings.
function upper(number: number, edges: Section[]) {
  return island(
    number,
    edges.map(([x, s, n]) => [x, (s + n) / 2, s - n]),
  )
}

export const platforms = [
  upper(1, [
    [-177, 43, 32.3],
    [-154, 45.1, 32.6],
    [-112, 47.45, 32.6],
    [-39, 47.05, 32.5],
    [31, 46.6, 32.65],
    [67, 46.1, 32.7],
    [104, 43.7, 32.4],
  ]),
  upper(3, [
    [-201, 20.3, 14.5],
    [-170, 23.5, 14.5],
    [-138, 25, 14.55],
    [-38, 25.4, 14.53],
    [61, 25.35, 14.55],
    [95, 25.15, 14.43],
    [130, 23.2, 14.15],
  ]),
  upper(5, [
    [-245, 7.45, 1.3],
    [-206, 7.48, 0.65],
    [-170, 7.55, -1.92],
    [-139, 7.65, -2.8],
    [-37, 7.68, -2.73],
    [30, 7.59, -2.68],
    [96, 7.48, -2.5],
    [120, 7.14, -2.12],
    [151, 6.4, 0.32],
  ]),
  upper(7, [
    [-235, -9.67, -15.71],
    [-205, -9.66, -17.03],
    [-170, -9.66, -20.99],
    [-139, -9.62, -23.71],
    [-40, -9.47, -23.3],
    [72, -9.46, -23.4],
    [110, -9.53, -23.1],
    [142, -10.65, -20.5],
    [165, -10.9, -18.45],
  ]),
  upper(9, [
    [-249, -34.45, -40.8],
    [-207, -34.2, -40.72],
    [-170, -31.91, -40.67],
    [-138, -31.28, -40.52],
    [-40, -30.91, -40.46],
    [49, -30.78, -40.04],
    [120, -30.55, -39.68],
  ]),
  upper(11, [
    [-181, -47.8, -57.88],
    [-139, -48.12, -57.93],
    [-40, -48.08, -57.94],
    [66, -48.2, -57.92],
    [120, -48.09, -57.9],
  ]),
  // w695972639 / w695972638. Midpoints of opposing vertices and widths
  // measured normal to the chord, not their much larger north-south spread.
  island(21, [
    [-289.35, -107.2, 7.43],
    [-255, -118.85, 9.1],
    [-224.85, -131.6, 9.87],
    [-199.55, -144.6, 10.69],
    [-175.95, -158.75, 10.88],
    [-155.15, -172.65, 10.5],
    [-137, -186.1, 9.42],
    [-119.25, -201.2, 8.05],
    [-102.9, -216.85, 6.29],
  ]),
  island(23, [
    [-294.35, -121.45, 5.32],
    [-261.95, -134.55, 6.74],
    [-234.75, -147, 8.01],
    [-211.3, -159.65, 8.68],
    [-186.75, -174.6, 10.04],
    [-166.1, -188.75, 10.18],
    [-148.2, -201.9, 10.28],
    [-131.45, -215.85, 10.45],
    [-115.6, -231.05, 10.11],
  ]),
]

// Keep the middle display in the open bay between the lift and
// the descending stair enclosure of its own island.
export const undergroundBoardXs = (n: number) =>
  [-252.33, n === 21 ? -202.7 : -207.9, -173.6, -141.96]

export const platformFixtures = platforms.flatMap((p) => {
  const east = p.number >= 3 && p.number <= 9 ? 79.914 : 86
  // M2 stair 26 occupies the 3/4 seat bay. Keep the centre posts
  // clear of all westbound M2 stair mouths and their tactile landings.
  const anchors = p.y < 0
    ? [-264, -236, -182, -125]
    : [-216, -140, p.number === 3 ? -90.6 : p.number === 11 ? -89.55 : -118, -71, -1.45, east, 110, 138]
  return anchors
    .filter((x) => x > p.from + 5 && x < p.to - 5)
    .map((x) => ({ number: p.number, ...platformAt(p, x) }))
})

export type UmekitaB2PierSpec = {
  readonly id: string
  readonly platform: 21 | 23
  readonly x: number
  readonly z: number
  readonly y: -12
  readonly yaw: number
  readonly width: number
  readonly length: number
  readonly depth: number
  readonly lateral: number
  readonly kind: 'paired' | 'center'
  readonly trackSouth: 21 | 23
  readonly trackNorth: 22 | 24
  readonly hasInfoBoard: boolean
  readonly hasHydrant: boolean
}

// Intermediate paired & centerline rectangular structural piers on Umekita B2
// islands (21/22 and 23/24), eliminating the 57 m unsupported span while keeping
// >= 2.6 m clear platform walkways and staying strictly clear of lifts AD/AE,
// escalators/stairs 94-97, waiting rooms, vending banks, departure boards,
// +/-2.25 m crowd lanes, and Track 21 PSD aprons.
const umekitaB2PierDefs: readonly {
  readonly platform: 21 | 23
  readonly anchorX: number
  readonly kind: 'paired' | 'center'
  readonly length: number
  readonly depth: number
  readonly lateral: number
  readonly hasInfoBoard: boolean
  readonly hasHydrant: boolean
}[] = [
  // Island 21/22 (south=+lateral=Track 21 red, north=-lateral=Track 22 blue-gray)
  { platform: 21, anchorX: -276.0, kind: 'center', length: 1.56, depth: 0.7, lateral: 0, hasInfoBoard: true, hasHydrant: true },
  { platform: 21, anchorX: -257.5, kind: 'center', length: 1.56, depth: 0.7, lateral: 0, hasInfoBoard: true, hasHydrant: false },
  { platform: 21, anchorX: -168.5, kind: 'paired', length: 1.84, depth: 0.48, lateral: 1.56, hasInfoBoard: true, hasHydrant: true },
  { platform: 21, anchorX: -148.5, kind: 'paired', length: 1.84, depth: 0.48, lateral: 1.56, hasInfoBoard: true, hasHydrant: true },
  { platform: 21, anchorX: -137.5, kind: 'center', length: 1.56, depth: 0.7, lateral: 0, hasInfoBoard: true, hasHydrant: true },
  { platform: 21, anchorX: -114.5, kind: 'center', length: 1.48, depth: 0.66, lateral: 0, hasInfoBoard: false, hasHydrant: false },
  // Island 23/24 (south=+lateral=Track 23 blue-gray, north=-lateral=Track 24 red)
  { platform: 23, anchorX: -276.0, kind: 'center', length: 1.48, depth: 0.64, lateral: 0, hasInfoBoard: true, hasHydrant: true },
  { platform: 23, anchorX: -257.5, kind: 'center', length: 1.54, depth: 0.68, lateral: 0, hasInfoBoard: true, hasHydrant: false },
  { platform: 23, anchorX: -168.5, kind: 'paired', length: 1.84, depth: 0.48, lateral: 1.56, hasInfoBoard: true, hasHydrant: true },
  { platform: 23, anchorX: -148.5, kind: 'paired', length: 1.84, depth: 0.48, lateral: 1.56, hasInfoBoard: true, hasHydrant: true },
  { platform: 23, anchorX: -137.5, kind: 'paired', length: 1.72, depth: 0.48, lateral: 1.56, hasInfoBoard: false, hasHydrant: true },
]

export const umekitaB2Piers: readonly UmekitaB2PierSpec[] = umekitaB2PierDefs.flatMap((def) => {
  const island = platforms.find((p) => p.number === def.platform)!
  const trackSouth: 21 | 23 = def.platform
  const trackNorth: 22 | 24 = def.platform === 21 ? 22 : 24
  const offsets = def.kind === 'paired' ? [-def.lateral, def.lateral] : [0]
  return offsets.map((lat) => {
    const pos = platformAt(island, def.anchorX, lat)
    const suffix = lat === 0 ? 'c' : lat > 0 ? 's' : 'n'
    return {
      id: `umekitaB2Pier_${def.platform}_${Math.abs(Math.round(def.anchorX))}_${suffix}`,
      platform: def.platform,
      x: pos.x,
      z: pos.z,
      y: -12 as const,
      yaw: pos.yaw,
      width: pos.width,
      length: def.length,
      depth: def.depth,
      lateral: lat,
      kind: def.kind,
      trackSouth,
      trackNorth,
      hasInfoBoard: def.hasInfoBoard && (lat <= 0),
      hasHydrant: def.hasHydrant && (lat >= 0),
    }
  })
})

// The older canopies are carried by single centre posts between the
// furniture bays. Keep the longer spans across the stairs and transfer wells.
export const platformPosts = platforms
  .filter((p) => p.y === 6)
  .flatMap((p) =>
    [-236, -203, -158, -129, -107, p.number === 1 ? -86.7 : -85, -61.4, -39, p.number > 1 && p.number < 11 ? -11.94 : -19, 53.2, 126, 151]
      .filter((x) => x > p.from + 5 && x < p.to - 5)
      .map((x) => ({ number: p.number, ...platformAt(p, x, p.number === 11 && x === -129 ? 1.02 : 0) })),
  )

// Surveyed throat envelopes, from south to north. Keep independent clearances
// past the points: this service model does not simulate shared turnouts.
const west = [
  [-910, 56.9, 48.4, -15, -19.5, -24, -28.5, -33, -37.5, -42, -46.5, -51],
  [-810, 54.8, 49, 30.1, 26, 21.9, 17.8, 13.7, 9.6, 5.5, 1.4, -2.7],
  [-735, 55, 50.9, 43.8, 40, 36.2, 32.4, 28.6, 24.8, 21, 17.2, 13.4],
  [-660, 57.2, 52.1, 46.4, 42.6, 38.8, 35, 31.2, 27.4, 23.6, 19.8, 16],
  [-600, 53, 45, 41, 37.3, 33.5, 29.7, 26, 22.3, 18.6, 14.9, 11.2],
  [-490, 41.5, 33, 27.7, 24, 19.8, 13.2, 7.65, 3, -1, -5, -9],
  [-425, 34.9, 22.1, 18, 14.1, 10.2, 3.2, -4, -9, -13, -17, -21],
  [-361, 32.3, 19.1, 15.7, 12.3, 7.5, 1.5, -8.3, -14.8, -24, -30, -33.6],
  [-304, 34, 22.1, 17.2, 13.35, 9.2, -1, -7.4, -15, -30.8, -39.2, -43.5],
  [-252, 38.7, 26.5, 19.1, 12.88, 9.1, -1, -7.5, -16, -32.6, -42.3, -46.1],
  [-213, 41.9, 30.2, 21.1, 12.88, 9.1, -1, -7.5, -16, -32.6, -42.3, -46.35],
]
const east = [
  [148, 39.3, 26.8, 22.6, 11.78, 7.75, -1.5, -9, -21, -27.6, -39.8, -44.7],
  [177, 34.6, 23.3, 18.9, 10.12, 6.55, -0.2, -9.1, -19.2, -25.5, -37.7, -42.25],
  [216, 27.1, 19.3, 14.7, 9.6, 5.6, -0.97, -7.5, -16.2, -20.7, -30.7, -34.8],
  [253, 23.3, 17.8, 13.5, 8.8, 4.7, 0.65, -5.6, -11.5, -15.5, -22.1, -26.1],
  [300, 21.7, 17, 13.25, 9.1, 5.2, 1.4, -2.45, -6.3, -10.1, -14.1, -18],
  [353, 21.25, 17.1, 13.35, 9.6, 5.85, 2.1, -1.65, -5.4, -9.15, -12.9, -16.65],
  [409, 21.86, 17.68, 13.8, 10.1, 6.4, 2.7, -1, -4.7, -8.4, -12.1, -15.8],
  [460, 25.36, 21.1, 10.6, 6.9, 3.2, -0.5, -4.2, -7.9, -11.6, -15.3, -19],
  [522, 32.8, 28.7, -4, -7.9, -11.8, -15.7, -19.6, -23.5, -27.4, -31.3, -35.2],
  [600, 41.7, 37.5, -36, -40.3, -44.6, -48.9, -53.2, -57.5, -61.8, -66.1, -70.4],
  [660, 41, 36.8, -77, -82, -87, -92, -97, -102, -107, -112, -117],
  [740, 35.6, 31.5, -163, -169.6, -176.2, -182.8, -189.4, -196, -202.6, -209.2, -215.8],
  [820, 33.7, 29.5, -271, -277.6, -284.2, -290.8, -297.4, -304, -310.6, -317.2, -323.8],
  [880, 41.5, 37.3, -348, -354.6, -361.2, -367.8, -374.4, -381, -387.6, -394.2, -400.8],
]
const tunnelWest = [
  [-440, -73, -79, -84, -90],
  [-362, -84.9, -91.7, -96.8, -103.1],
  [-318, -93.65, -103.21, -108.6, -116.55],
]
const tunnelEast = [
  [-84, -230.65, -242.2, -255.9, -275.1],
  [-47, -278.4, -289.4, -306.8, -326.55],
  [-17, -324, -338, -354.3, -374],
]

export type Profile = {
  number: number
  y: number
  side: 1 | -1
  path: Point[]
  samples: { x: number; z: number; yaw: number; s: number }[]
  start: number
  end: number
  halfLength: number
}

export function profile(number: number): Profile {
  const side = number % 2 ? -1 : 1
  const p = platforms.find((p) => p.number === (side < 0 ? number : number - 1))!
  const path = p.path.map(([x]) => point(platformAt(p, x, -side * (platformAt(p, x).width / 2 + 1.61))))
  const below = p.y < 0
  const col = below ? number - 20 : number
  const before = (below ? tunnelWest : west).filter(([x]) => x < p.from - 9)
  const after = (below ? tunnelEast : east).filter(([x]) => x > p.to + 9)
  const controls: Point[] = [
    ...before.map((row): Point => [row[0], row[col]]),
    ...path,
    ...after.map((row): Point => [row[0], row[col]]),
  ]
  const samples: Profile['samples'] = []
  let length = 0
  let start = 0,
    end = 0,
    zero = 0
  for (let i = 0; i < controls.length; i++) {
    const [x, z] = controls[i]
    const prev = controls[i - 1]
    const stepSize = prev && (x <= -600 || prev[0] >= 600) ? 10 : 4
    const n = prev ? Math.ceil((x - prev[0]) / stepSize) : 1
    for (let step = 1; step <= n; step++) {
      const X = step === n ? x : prev[0] + ((x - prev[0]) * step) / n
      const result = sample(controls, X, 1, true)
      const Z = step === n ? z : result.value
      const last = samples[samples.length - 1]
      if (last) {
        const ds = Math.hypot(X - last.x, Z - last.z)
        if (last.x <= -12 && X > -12) zero = length + (ds * (-12 - last.x)) / (X - last.x)
        length += ds
      }
      samples.push({ x: X, z: Z, yaw: -Math.atan(result.slope), s: length })
    }
    if (i === before.length) start = length
    if (i === before.length + path.length - 1) end = length
  }
  if (below) zero = (start + end) / 2
  for (const item of samples) item.s -= zero
  return {
    number,
    y: p.y,
    side,
    path,
    samples,
    start: start - zero,
    end: end - zero,
    halfLength: (end - start) / 2,
  }
}

export function trackAt(t: Profile, metres: number, lateral = 0) {
  const a = t.samples
  let lo = 0,
    hi = a.length - 1
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1
    if (a[m].s <= metres) lo = m
    else hi = m
  }
  const p = a[lo],
    q = a[hi]
  const u = (metres - p.s) / (q.s - p.s)
  const yaw = p.yaw + (q.yaw - p.yaw) * Math.max(0, Math.min(1, u))
  return {
    x: p.x + u * (q.x - p.x) + lateral * Math.sin(yaw),
    y: t.y,
    z: p.z + u * (q.z - p.z) + lateral * Math.cos(yaw),
    yaw,
  }
}

export function nearestOnTrack(t: Profile, x: number, z: number) {
  let best = Infinity,
    along = 0,
    cross = 0
  for (let i = 1; i < t.samples.length; i++) {
    const a = t.samples[i - 1],
      b = t.samples[i]
    const dx = b.x - a.x,
      dz = b.z - a.z,
      ds = b.s - a.s
    const rx = x - a.x,
      rz = z - a.z
    const s = Math.max(0, Math.min(ds, (rx * dx + rz * dz) / ds))
    const d2 = (rx - (s * dx) / ds) ** 2 + (rz - (s * dz) / ds) ** 2
    if (d2 >= best) continue
    best = d2
    along = a.s + s
    cross = (rz * dx - rx * dz) / ds
  }
  return { along, cross }
}
