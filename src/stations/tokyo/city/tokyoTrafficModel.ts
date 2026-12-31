export type TokyoVehicleKind = 'JPNTaxi' | 'YellowTaxi' | 'MarunouchiShuttle' | 'JRHighwayCoach' | 'TokyoSedan'

export const TOKYO_FLEET: Record<TokyoVehicleKind, readonly [width: number, length: number, height: number]> = {
  JPNTaxi: [1.78, 4.42, 1.75],
  YellowTaxi: [1.76, 4.58, 1.5],
  MarunouchiShuttle: [2.42, 10.2, 2.95],
  JRHighwayCoach: [2.5, 11.8, 3.45],
  TokyoSedan: [1.82, 4.72, 1.44],
}

export type SignalAspect = 'green' | 'amber' | 'red'

// Deterministic Sotobori-dori crosswalk traffic signal cycle (36 s period):
// At t = 0..10 s, vehicles hold RED behind the 3 pedestrian crosswalks so offline audits
// (t = 0) and pedestrians crossing Sotobori-dori always enjoy 100% clear crosswalks.
// From t = 10..32 s, vehicles get GREEN and glide smoothly through; t = 32..36 s AMBER.
export function sotoboriSignal(time: number): SignalAspect {
  const cycle = 36
  const t = ((time % cycle) + cycle) % cycle
  if (t < 10) return 'red'
  if (t < 32) return 'green'
  return 'amber'
}

type PathPt = readonly [x: number, z: number]

type TrafficCorridor = {
  readonly id: string
  readonly closed: boolean
  readonly points: readonly PathPt[]
  readonly stopDistances?: readonly number[]
  readonly useSotoboriSignal?: boolean
  readonly vehicles: readonly {
    readonly kind: TokyoVehicleKind
    readonly s0: number
    readonly speed: number
    readonly tint?: number
  }[]
}

type PreparedSegment = {
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  readonly dx: number
  readonly dz: number
  readonly yaw: number
  readonly len: number
  readonly sStart: number
}

type PreparedCorridor = TrafficCorridor & {
  readonly segments: readonly PreparedSegment[]
  readonly totalLength: number
}

export type TrafficSample = {
  readonly id: string
  readonly corridor: string
  readonly kind: TokyoVehicleKind
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly speed: number
  readonly braking: boolean
  readonly tint: number
}

export const DEFAULT_VEHICLE_TINT: Record<TokyoVehicleKind, number> = {
  JPNTaxi: 0x243b5e,
  YellowTaxi: 0xf0be28,
  MarunouchiShuttle: 0xc82832,
  JRHighwayCoach: 0xf4f7fb,
  TokyoSedan: 0xd4dce6,
}

// =============================================================================
// TOKYO EVENING TRAFFIC CORRIDORS (strictly outside walkable plazas at t = 0!)
// =============================================================================
const CORRIDOR_SPECS: readonly TrafficCorridor[] = [
  // 1. Sotobori-dori Southbound Express (x = 280.6, heading +Z from z = -238 to +238)
  // Crosswalks sit at z in [-62,-46], [-10,10], [46,62] -> s in [176,192], [228,248], [284,300].
  {
    id: 'sotobori-south-fast',
    closed: false,
    points: [
      [280.6, -238],
      [280.6, 238],
    ],
    stopDistances: [170, 222, 278],
    useSotoboriSignal: true,
    vehicles: [
      { kind: 'JPNTaxi', s0: 42, speed: 11.4 },
      { kind: 'TokyoSedan', s0: 108, speed: 11.8, tint: 0xd4dae2 },
      { kind: 'YellowTaxi', s0: 162, speed: 10.9 },
      { kind: 'JPNTaxi', s0: 214, speed: 11.2 },
      { kind: 'TokyoSedan', s0: 270, speed: 11.5, tint: 0x262c36 },
      { kind: 'JRHighwayCoach', s0: 332, speed: 9.6 },
      { kind: 'JPNTaxi', s0: 398, speed: 11.0 },
    ],
  },
  // 2. Sotobori-dori Southbound Local Bus/Taxi Lane (x = 284.6, heading +Z)
  {
    id: 'sotobori-south-local',
    closed: false,
    points: [
      [284.6, -238],
      [284.6, 238],
    ],
    stopDistances: [170, 222, 278],
    useSotoboriSignal: true,
    vehicles: [
      { kind: 'JRHighwayCoach', s0: 76, speed: 9.4 },
      { kind: 'MarunouchiShuttle', s0: 150, speed: 9.2 },
      { kind: 'YellowTaxi', s0: 205, speed: 10.4 },
      { kind: 'JPNTaxi', s0: 263, speed: 10.6 },
      { kind: 'TokyoSedan', s0: 364, speed: 10.8, tint: 0x3b4454 },
      { kind: 'YellowTaxi', s0: 432, speed: 10.5 },
    ],
  },
  // 3. Sotobori-dori Northbound Express (x = 289.4, heading -Z from z = +238 to -238)
  {
    id: 'sotobori-north-fast',
    closed: false,
    points: [
      [289.4, 238],
      [289.4, -238],
    ],
    stopDistances: [170, 222, 278],
    useSotoboriSignal: true,
    vehicles: [
      { kind: 'TokyoSedan', s0: 38, speed: 11.6, tint: 0xc8cfd8 },
      { kind: 'JPNTaxi', s0: 102, speed: 11.2 },
      { kind: 'YellowTaxi', s0: 162, speed: 10.8 },
      { kind: 'TokyoSedan', s0: 213, speed: 11.4, tint: 0x222730 },
      { kind: 'JPNTaxi', s0: 270, speed: 11.1 },
      { kind: 'MarunouchiShuttle', s0: 334, speed: 9.2 },
      { kind: 'JPNTaxi', s0: 406, speed: 11.3 },
    ],
  },
  // 4. Sotobori-dori Northbound Local Bus/Taxi Lane (x = 293.0, heading -Z)
  {
    id: 'sotobori-north-local',
    closed: false,
    points: [
      [293.0, 238],
      [293.0, -238],
    ],
    stopDistances: [170, 222, 278],
    useSotoboriSignal: true,
    vehicles: [
      { kind: 'JRHighwayCoach', s0: 74, speed: 9.5 },
      { kind: 'JPNTaxi', s0: 152, speed: 10.5 },
      { kind: 'YellowTaxi', s0: 204, speed: 10.3 },
      { kind: 'JPNTaxi', s0: 262, speed: 10.7 },
      { kind: 'JRHighwayCoach', s0: 356, speed: 9.4 },
      { kind: 'TokyoSedan', s0: 428, speed: 10.9, tint: 0x454f5e },
    ],
  },
  // 5. Yaesu-dori Eastbound (strictly non-walkable corridor x:[318,456], z:+6.5 between TOFROM & Midtown!)
  {
    id: 'yaesu-dori-east',
    closed: false,
    points: [
      [320, 6.5],
      [456, 6.5],
    ],
    vehicles: [
      { kind: 'JPNTaxi', s0: 18, speed: 9.8 },
      { kind: 'JRHighwayCoach', s0: 66, speed: 8.6 },
      { kind: 'TokyoSedan', s0: 112, speed: 10.4, tint: 0xd0d6de },
    ],
  },
  // 6. Yaesu-dori Westbound (strictly non-walkable corridor x:[456,318], z:-6.5)
  {
    id: 'yaesu-dori-west',
    closed: false,
    points: [
      [456, -6.5],
      [320, -6.5],
    ],
    vehicles: [
      { kind: 'YellowTaxi', s0: 24, speed: 9.6 },
      { kind: 'MarunouchiShuttle', s0: 72, speed: 8.5 },
      { kind: 'JPNTaxi', s0: 116, speed: 10.0 },
    ],
  },
  // 7. Marunouchi North Plaza Taxi & Shuttle Rotary (100% non-walkable x:[-136,-74], z:[-129,-84])
  {
    id: 'marunouchi-north-rotary',
    closed: true,
    points: [
      [-133, -126],
      [-76, -126],
      [-76, -86],
      [-133, -86],
    ],
    vehicles: [
      { kind: 'MarunouchiShuttle', s0: 18, speed: 6.4 },
      { kind: 'JPNTaxi', s0: 54, speed: 7.4 },
      { kind: 'YellowTaxi', s0: 96, speed: 7.2 },
      { kind: 'JPNTaxi', s0: 138, speed: 7.5 },
      { kind: 'TokyoSedan', s0: 170, speed: 7.6, tint: 0x252b34 },
    ],
  },
  // 8. Marunouchi South Dome Taxi Stand Loop (100% non-walkable x:[-110,-72], z:[67,81])
  {
    id: 'marunouchi-south-stand',
    closed: true,
    points: [
      [-109, 68.5],
      [-74, 68.5],
      [-74, 79.5],
      [-109, 79.5],
    ],
    vehicles: [
      { kind: 'JPNTaxi', s0: 14, speed: 5.8 },
      { kind: 'YellowTaxi', s0: 44, speed: 5.8 },
      { kind: 'JPNTaxi', s0: 74, speed: 5.8 },
    ],
  },
  // 9. Daimyo-Koji South / Brick Square Perimeter Loop (100% non-walkable x:[-187,-134], z:[94,174])
  {
    id: 'marunouchi-south-loop',
    closed: true,
    points: [
      [-136, 94],
      [-136, 174],
      [-186, 174],
      [-186, 94],
    ],
    vehicles: [
      { kind: 'MarunouchiShuttle', s0: 26, speed: 6.8 },
      { kind: 'JPNTaxi', s0: 82, speed: 7.8 },
      { kind: 'TokyoSedan', s0: 142, speed: 8.2, tint: 0xcbd2dc },
      { kind: 'YellowTaxi', s0: 204, speed: 7.6 },
    ],
  },
  // 10. Kajibashi-dori South Arterial Eastbound & Westbound (100% south of Forum z<=256 & Yaesu z<=128)
  {
    id: 'kajibashi-east',
    closed: false,
    points: [
      [-210, 270],
      [420, 270],
    ],
    vehicles: [
      { kind: 'JPNTaxi', s0: 45, speed: 12.2 },
      { kind: 'JRHighwayCoach', s0: 155, speed: 10.4 },
      { kind: 'TokyoSedan', s0: 270, speed: 12.6, tint: 0xd2d8e0 },
      { kind: 'YellowTaxi', s0: 410, speed: 11.8 },
      { kind: 'JPNTaxi', s0: 540, speed: 12.0 },
    ],
  },
  {
    id: 'kajibashi-west',
    closed: false,
    points: [
      [420, 263],
      [-210, 263],
    ],
    vehicles: [
      { kind: 'TokyoSedan', s0: 60, speed: 12.4, tint: 0x262c38 },
      { kind: 'JPNTaxi', s0: 190, speed: 11.9 },
      { kind: 'MarunouchiShuttle', s0: 325, speed: 9.8 },
      { kind: 'YellowTaxi', s0: 465, speed: 11.6 },
      { kind: 'JRHighwayCoach', s0: 575, speed: 10.2 },
    ],
  },
]

function prepareCorridors(): readonly PreparedCorridor[] {
  return CORRIDOR_SPECS.map((spec) => {
    const pts = spec.closed ? [...spec.points, spec.points[0]] : spec.points
    const segments: PreparedSegment[] = []
    let total = 0
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1]
      const [x1, z1] = pts[i]
      const len = Math.hypot(x1 - x0, z1 - z0)
      if (len < 0.01) continue
      const dx = (x1 - x0) / len
      const dz = (z1 - z0) / len
      segments.push({
        x0,
        z0,
        x1,
        z1,
        dx,
        dz,
        yaw: Math.atan2(dx, dz),
        len,
        sStart: total,
      })
      total += len
    }
    return { ...spec, segments, totalLength: total }
  })
}

const PREPARED_CORRIDORS = prepareCorridors()

function evalCorridor(c: PreparedCorridor, sRaw: number) {
  const L = c.totalLength
  const s = ((sRaw % L) + L) % L
  let seg = c.segments[c.segments.length - 1]
  for (const cand of c.segments) {
    if (s <= cand.sStart + cand.len) {
      seg = cand
      break
    }
  }
  const local = s - seg.sStart
  let yaw = seg.yaw
  if (c.closed && c.segments.length > 1) {
    const idx = c.segments.indexOf(seg)
    const blend = 3.5
    if (local > seg.len - blend) {
      const next = c.segments[(idx + 1) % c.segments.length]
      const t = (local - (seg.len - blend)) / (blend * 2)
      let d = next.yaw - seg.yaw
      while (d > Math.PI) d -= Math.PI * 2
      while (d < -Math.PI) d += Math.PI * 2
      yaw = seg.yaw + d * t
    } else if (local < blend) {
      const prev = c.segments[(idx - 1 + c.segments.length) % c.segments.length]
      const t = 0.5 + local / (blend * 2)
      let d = seg.yaw - prev.yaw
      while (d > Math.PI) d -= Math.PI * 2
      while (d < -Math.PI) d += Math.PI * 2
      yaw = prev.yaw + d * t
    }
  }
  return {
    x: seg.x0 + seg.dx * local,
    z: seg.z0 + seg.dz * local,
    yaw,
  }
}

function effectiveMotionTime(time: number): { readonly motionT: number; readonly braking: boolean } {
  if (time <= 0) return { motionT: 0, braking: true }
  const cycle = 36
  const redHold = 10
  const greenSpan = cycle - redHold
  const cycles = Math.floor(time / cycle)
  const rem = time - cycles * cycle
  if (rem <= redHold) return { motionT: cycles * greenSpan, braking: true }
  const g = rem - redHold
  let eased = g
  if (g < 2) eased = 0.25 * g * g
  else if (g > greenSpan - 2) {
    const tail = greenSpan - g
    eased = greenSpan - 0.25 * tail * tail
  } else {
    eased = 1 + (g - 2) * ((greenSpan - 2) / (greenSpan - 4))
  }
  return { motionT: cycles * greenSpan + eased, braking: g > greenSpan - 2.8 }
}

export function sampleTokyoTraffic(time: number): TrafficSample[] {
  const out: TrafficSample[] = []
  const sigMotion = effectiveMotionTime(time)
  for (const c of PREPARED_CORRIDORS) {
    const useSig = !!c.useSotoboriSignal
    const tMove = useSig ? sigMotion.motionT : Math.max(0, time)
    const sig = useSig ? sotoboriSignal(time) : 'green'
    for (let i = 0; i < c.vehicles.length; i++) {
      const v = c.vehicles[i]
      const rawS = (v.s0 + v.speed * tMove) % c.totalLength
      let s = rawS
      let braking = useSig && sigMotion.braking
      if (useSig && sig !== 'green' && c.stopDistances) {
        for (const stopS of c.stopDistances) {
          if (rawS > stopS - 11 && rawS < stopS + 1.5) {
            s = Math.min(rawS, stopS)
            braking = true
          }
        }
      }
      const pose = evalCorridor(c, s)
      out.push({
        id: `${c.id}:${i}`,
        corridor: c.id,
        kind: v.kind,
        x: pose.x,
        z: pose.z,
        yaw: pose.yaw,
        speed: braking ? 0 : v.speed,
        braking,
        tint: v.tint ?? DEFAULT_VEHICLE_TINT[v.kind],
      })
    }
  }
  return out
}
