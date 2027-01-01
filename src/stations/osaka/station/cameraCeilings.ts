import { westBanks } from './platformAccess.ts'
import { waitingCeiling } from '../rail/waitingRoomLayout.ts'
import { inRing, localPoint, rampPoint, runAtRise, type Point, type Ramp, type WalkMap } from '../../../core/world.ts'
import { ramps as layoutRamps } from '../layout.ts'
import { upperEdge, barchica } from '../districts/west/barchicaLayout.ts'
import {
  INOGATE_6F_CEIL_CLEAR,
  INOGATE_6F_CEIL_TOP,
  inogate6fCeilingRing,
  inogate6fEscalatorRamps,
} from '../districts/west/inogate6fLayout.ts'
import { express } from './jrStandsLayout.ts'
import { deli, deliStair, loftEdge, midoNoodles, midoHeart, bookStudio, midoEpisode, midoIkari } from './eastCourtLayout.ts'
import { northHeart,northCoffee } from './jrNorthShops.ts'
import { linksPlan, linksC, deckEdges } from '../districts/east/linksLayout.ts'
import { arcade } from '../districts/east/eastLayout.ts'
import { basement, marketPlan } from '../districts/east/hankyuMarketLayout.ts'
import { apple, books, corner, muji, snack, tea } from '../districts/interiors/interiorLayout.ts'
import soffits from '../generated/soffits.json' with { type: 'json' }
import { eastHall, transfers } from '../districts/underground/transferLayout.ts'
import { screens, southBlades, south14, south15, south16, sunDecks } from '../districts/south/sunLayout.ts'
import { northRoof, diningEdge, escalatorSigns, flightX, blades, upperEdges } from '../districts/north/northRoofLayout.ts'
import { LUCUA_B2_CAMERA_CLEAR, lucuaB2Outline, lucuaB2Ramps } from '../districts/north/lucuaUndergroundLinks.ts'
import {
  HANKYU_9F_CAMERA_CLEAR,
  HANKYU_9F_Y,
  HANKYU_10F_CAMERA_CLEAR,
  HANKYU_10F_Y,
  HANKYU_ATRIUM_VOID,
  hankyuEscalatorRamps,
  hankyuUpperOutline,
} from '../districts/south/hankyuUpperLinks.ts'
import { hankyuMidLowCameraCeilings } from '../districts/south/hankyuMidLowLayout.ts'
import { hankyuMidHighCameraCeilings } from '../districts/south/hankyuMidHighLayout.ts'
import { hankyuTopCameraCeilings, hankyuTopPlan } from '../districts/south/hankyuTopLayout.ts'
import { diamorGalleryWells } from '../districts/underground/diamorEastLayout.ts'
import { centralCameraRooms } from './centralServiceLayout.ts'
import { southCourtCamera } from './southCourtLayout.ts'
import { eastDiningBounds } from './eastDiningLayout.ts'
import { menyaOsakaCutSpec } from './menyaLayout.ts'
import { islandCeiling } from './centralIslandsLayout.ts'
import { lostFlight } from './lostPropertyLayout.ts'
import { busCenterCeiling } from './busTicketCenterLayout.ts'
import { ekiMarcheCameraCeilings } from '../districts/station/ekiMarcheLayout.ts'
import { crostCameraCeilings } from '../districts/underground/crostLayout.ts'
import { westGateCameraCeilings } from './westGateLayout.ts'
import { plazaCeiling } from './southPlazaLayout.ts'
import { umekitaLaboCameraCeilings } from './umekitaLaboLayout.ts'
import { m2CameraCeilings } from './m2AmenitiesLayout.ts'
import { lucua1100MidCameraCeilings } from '../districts/north/lucua1100MidLayout.ts'
import { lucuaEastMidCameraCeilings } from '../districts/north/lucuaEastMidLayout.ts'
import { lucua1100UpperCameraCeilings } from '../districts/north/lucua1100UpperLayout.ts'
import {
  lucuaEastUpper6fRamps,
  lucuaEastUpperCameraCeilings,
} from '../districts/north/lucuaEastUpperLayout.ts'
import { daimaruBasementCameraCeilings } from '../districts/south/daimaruBasementLayout.ts'
import { daimaruLowCameraCeilings } from '../districts/south/daimaruLowLayout.ts'
import {
  daimaruMid3to6Ramps,
  daimaruMidCameraCeilings,
} from '../districts/south/daimaruMidLayout.ts'
import {
  lucuaSouth8to10Ramps,
  lucuaSouth1011CameraCeilings,
} from '../districts/south/lucuaSouth1011Layout.ts'
import {
  lucuaSouth11to12Ramps,
  lucuaSouth1213CameraCeilings,
} from '../districts/south/lucuaSouth1213Layout.ts'
import { granviaCameraCeilings } from '../districts/south/granviaLayout.ts'
import {
  HANSHIN_8F_OUTLINE,
  HANSHIN_9F_OUTLINE,
  HANSHIN_11F_OUTLINE,
  HANSHIN_CEIL_SPECS,
  HANSHIN_MID_OUTLINE,
} from '../districts/south/hanshinUpperCore.ts'
import { hanshinB2CameraCeilings } from '../districts/south/hanshinB2Layout.ts'
import { hanshinMidPlan } from '../districts/south/hanshinMidLayout.ts'
import { hanshinUpperPlan } from '../districts/south/hanshinUpperLayout.ts'
import { linksMidCameraCeilings } from '../districts/east/linksMidLayout.ts'
import { linksUpperCameraCeilings } from '../districts/east/linksUpperLayout.ts'
import { linksRespireCameraCeilings } from '../districts/east/linksRespireLayout.ts'
import { hepFiveCameraCeilings } from '../districts/east/hepFiveLayout.ts'
import { hepNavioCameraCeilings } from '../districts/east/hepNavioLayout.ts'
import { nuChayamachiCameraCeilings } from '../districts/east/nuChayamachiLayout.ts'
import { estFoodhallCameraCeilings } from '../districts/east/estFoodhallLayout.ts'
import { kitteUpperCameraCeilings } from '../districts/west/kitteUpperLayout.ts'
import { ggoSouthUpperCameraCeilings } from '../districts/umekita/ggoSouthUpperLayout.ts'
import { gfoSouthB1CameraCeilings } from '../districts/umekita/gfoSouthB1Layout.ts'
import { gfoSouthMidCameraCeilings } from '../districts/umekita/gfoSouthMidLayout.ts'
import {
  gfoSouth6fEscalatorRamps,
  gfoSouthTopCameraCeilings,
} from '../districts/umekita/gfoSouthTopLayout.ts'
import { gfoNorthB1CameraCeilings } from '../districts/umekita/gfoNorthB1Layout.ts'
import { gfoNorthMidCameraCeilings } from '../districts/umekita/gfoNorthMidLayout.ts'
import {
  gfoNorth5fEscalatorRamps,
  gfoNorthTopCameraCeilings,
} from '../districts/umekita/gfoNorthTopLayout.ts'
import { gfoInterContinentalCameraCeilings } from '../districts/umekita/gfoInterContinentalLayout.ts'
import { ggoNorthUpperCameraCeilings } from '../districts/umekita/ggoNorthUpperLayout.ts'
import { greenPlaceCameraCeilings } from '../districts/umekita/greenPlaceLayout.ts'
import { CARILLON_10F_HALL_BOUNDS } from '../lifts/carillonLiftLayout.ts'

// Camera sweeps need the suspended ceilings (including recessed fixtures)
// and their vertical returns, not just the structural decks a storey above.
export const cameraCeilings: WalkMap['cameraCeilings'] = soffits.map((rings) => ({
  y: -6 + 3.56,
  top: 0,
  rings: rings as Point[][],
}))
function ceilingWell(r: Ramp, length = r.length): Point[] {
  const corner = (s: number, t: number): Point => {
    const { x, z } = rampPoint(r, t, s * r.w)
    return [x, z]
  }
  const first = corner(-1, 0)
  return [first, corner(1, 0), corner(1, length), corner(-1, length), first]
}

function room(
  outline: Point[],
  y: number,
  clear: number,
  top: number,
  ramps: Ramp[] = [],
  holes: Point[][] = [],
) {
  const rings = [[...outline, outline[0]]]
  for (const h of holes) rings.push([...h, h[0]])
  for (const r of ramps.filter((r) => r.from.y === y)) rings.push(ceilingWell(r))

  cameraCeilings.push({ y: y + clear, top, rings })
}
function cafeRoom(site: { x:number; z:number; yaw:number; width:number; depth:number }, edge = 0) {
  const { x, z, yaw, width, depth } = site
  const point = (u: number, v: number) => localPoint(x, z, yaw, u, v)
  return [
    point(-width / 2, -edge),
    point(width / 2, -edge),
    point(width / 2, -depth),
    point(-width / 2, -depth),
  ]
}
const northWindows = linksPlan.at(linksC)
for (const y of [0, 6])
  room(
    [
      [-3.6, 0.04],
      [86.4, 0.04],
      [86.4, 6.18],
      [-3.6, 6.18],
    ].map(([u, v]) => northWindows.point(u, v)),
    y,
    3.405,
    y + 6,
  )
// The original store has a fabric roof over its perimeter deck, not
// between its two road bridges and the station. Use its lower chord.
for (let j = 1; j < deckEdges.length; j++) {
  if (j > 19 && j < 26) continue
  const [a, b] = deckEdges[j - 1],
    [c, d] = deckEdges[j]
  room([a, b, d, c], 6, 3.035, 10.06)
}
room(cafeRoom(deli, loftEdge), 0, 2.67, 3, [deliStair])
room(cafeRoom(deli), 3, 2.386, 6)
for (const unit of [midoNoodles,midoHeart,bookStudio,midoEpisode,midoIkari,northHeart,northCoffee]) {
  const clear=unit===midoNoodles || unit===midoHeart ? 2.221 : unit===northCoffee ? 2.41 : 2.687
  room(cafeRoom(unit.site),0,clear,unit===northCoffee?2.68:4.02)
}
room(cafeRoom(express), express.y, 3.76, express.y + express.height)
room(
  basement.map((q) => marketPlan.at(arcade).point(...q)),
  -12,
  3.64,
  -6,
  marketPlan.ramps,
)
room(eastHall, -12, 3.67, -6, transfers.ramps)
room(lucuaB2Outline, -12, LUCUA_B2_CAMERA_CLEAR, -6, [...lucuaB2Ramps])
for (const well of diamorGalleryWells) room(well, -6, 3.92, 0)
room(
  diningEdge,
  39,
  3.42,
  45,
  northRoof.ramps.filter((r) => r.from.z > -100),
)
room(
  [
    [-26.78, -104],
    [19.74, -104],
    [19.74, -99.68],
    [-26.78, -99.68],
  ],
  39,
  3.29,
  45,
)
// The round reveal starts partway up the long flight. Keep the boom
// inside the rim until the camera is above the 10F floor.
const edge: Point[] = [
  [-26.78, -75.73],
  [-26.78, -102.91],
  [19.86, -102.91],
  [19.86, -75.73],
]
const slot: Point[] = []
for (let i = 0; i <= 24; i++) {
  const t = (i * Math.PI) / 24
  slot.push([flightX - 1.92 * Math.cos(t), -90.03 + 3.51 * Math.sin(t)])
}
slot.push([flightX + 1.92, -99.03], [flightX - 1.92, -99.03])
cameraCeilings.push({
  y: 37.57,
  top: 39,
  rings: [
    [...edge, edge[0]],
    [...slot, slot[0]],
  ],
})
function plate(x: number, y: number, z: number, w: number, d: number, height: number) {
  room(
    [
      [x - w / 2, z - d / 2],
      [x + w / 2, z - d / 2],
      [x + w / 2, z + d / 2],
      [x - w / 2, z + d / 2],
    ],
    y - height / 2,
    0,
    y + height / 2,
  )
}
for (const [y, z] of escalatorSigns) plate(flightX, y + 3.073, z, 4.22, 0.212, 1.221)
plate(-21.711, 42.522, -109.44, 0.307, 6.054, 0.83)
for (const { x, y, z, width, yaw } of [...blades, ...southBlades]) {
  const d = Math.abs(Math.sin(yaw)) > 0.5
  plate(x, y, z, d ? 0.217 : width + 0.095, d ? width + 0.095 : 0.217, width * 0.211 + 0.081)
}
for (const { x, y, z, width, finish } of upperEdges) {
  if (finish === 'door') plate(x, y + 3.872, z, width, 0.547, 2.233)
}
plate(-51.607, 48.101, -82.24, 6.86, 0.174, 0.752)
room(
  [
    [-13.6, -86.4],
    [20.4, -86.4],
    [20.4, -57],
    [-13.6, -57],
  ],
  45,
  4.39,
  50,
)
room(
  [
    [-90.55, -95.59],
    [-31.67, -95.59],
    [-31.67, -72.36],
    [-90.55, -72.36],
  ],
  45,
  3.86,
  50,
)
for (const y of [12, 15, 18])
  room(
    upperEdge,
    y,
    y === 18 ? 3.25 : 2.56,
    y === 18 ? 21.85 : y + 3,
    y === 18 ? [...barchica.ramps, ...inogate6fEscalatorRamps] : barchica.ramps,
  )
room(inogate6fCeilingRing, 22, INOGATE_6F_CEIL_CLEAR, INOGATE_6F_CEIL_TOP, [...inogate6fEscalatorRamps])
for (const { y, w, h, d, site } of [apple, muji, tea, books, corner, snack]) {
  const corners: Point[] = [
    [-w / 2, -d],
    [w / 2, -d],
    [w / 2, 0],
    [-w / 2, 0],
  ]
  room(
    corners.map((q) => localPoint(site.x, site.z, site.yaw, ...q)),
    y,
    h - 0.54,
    y + h,
  )
}
room(
  [
    [36.939, 61.53],
    [53.08, 61.53],
    [53.08, 83.552],
    [36.939, 83.552],
  ],
  0,
  4.608,
  6,
)
plate(53.937, 2.416, 72.807, 0.347, 21.837, 4.832)
room(
  [
    [46.679, 65.318],
    [53.934, 65.318],
    [53.934, 72.641],
    [46.679, 72.641],
  ],
  65,
  4.026,
  70,
)
room(south14, 56, 3.35, 60, sunDecks.ramps)
room(
  south15,
  60,
  4.19,
  65,
  sunDecks.ramps.filter((r) => r.paired),
)
room(south16, 65, 4.29, 70, sunDecks.ramps)
for (const { x, y, z, width, finish } of screens)
  if (finish === 'door') plate(x, y + 3.736, z, width, 0.53, 2.27)
// Hankyu Dept 3F–13F surrounding corridor ceilings, cutting out the central
// 28 x 48 m Festival Plaza atrium void (and departing escalator wells) so the
// camera soars freely inside the 4-storey atrium (9F–12F) and Grand Staircase.
{
  const voidRing = [...HANKYU_ATRIUM_VOID, HANKYU_ATRIUM_VOID[0]]
  const toRampHole = (r: Ramp): Point[] => {
    const hole: Point[] = []
    for (const [s, t] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const p = rampPoint(r, t * r.length, s * r.w)
      hole.push([p.x, p.z])
    }
    return [...hole, hole[0]]
  }
  const escHoles = hankyuEscalatorRamps.map(toRampHole)
  const esc10Holes = hankyuTopPlan.ramps.filter((r) => r.from.y === HANKYU_10F_Y).map(toRampHole)
  cameraCeilings.push({
    y: HANKYU_9F_Y + HANKYU_9F_CAMERA_CLEAR,
    top: HANKYU_10F_Y,
    rings: [[...hankyuUpperOutline, hankyuUpperOutline[0]], voidRing, ...escHoles],
  })
  cameraCeilings.push({
    y: HANKYU_10F_Y + HANKYU_10F_CAMERA_CLEAR,
    top: 44.6,
    rings: [[...hankyuUpperOutline, hankyuUpperOutline[0]], voidRing, ...esc10Holes],
  })
  cameraCeilings.push({
    y: 54.8,
    top: 56.0,
    rings: [voidRing],
  })
  for (const c of [...hankyuMidLowCameraCeilings, ...hankyuMidHighCameraCeilings]) {
    room([...c.outline], c.y, c.clear, c.top, [...c.ramps])
  }
  for (const c of hankyuTopCameraCeilings) {
    room([...c.outline], c.y, c.clear, c.top, [...c.ramps], c.holes?.length ? c.holes.map((h) => [...h]) : undefined)
  }
}
// Covered soffit overhangs along the 3F North Gate sky corridor (north half
// under the 5F podium z∈[-58,-52], east junction under 4F, plus southeast arcade)
// and the 3F Atrium observation lift lobby canopy.
for (const [x0, z0, x1, z1, clear, top] of [
  [-120, -57.6, -26.4, -52.0, 5.15, 18],
  [16.24, -65.0, 52.0, -59.25, 4.1, 16.4],
  [17.7, -76.0, 19.86, -64.8, 3.15, 16.4],
  [47.5, -57.6, 116.4, -52.0, 5.15, 18],
  [116.2, -54.6, 127.6, -49.6, 5.15, 18],
] as const)
  room(
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    12,
    clear,
    top,
  )
// 3F Bridge Gate paid concourse slatted white soffit (y=17.09..17.19), split
// around ovalSoffit (x∈[11, 19], z∈[-59, -41.4]) to stay cleanly clear of it.
for (const [x0, z0, x1, z1] of [
  [6.15, -41.4, 34.35, 46.2],
  [19.0, -59.0, 34.35, -41.4],
  [6.15, -59.0, 11.0, -41.4],
] as const)
  room(
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    12,
    4.95,
    17.32,
  )
// South Gate 2F/3F transfer landing ribbed silver soffit (y=10.76, downlights 10.68).
for (const [x0, z0, x1, z1] of [
  [-13.8, 74.2, 9.2, 80.4],
  [-10.55, 69.8, -5.25, 74.2],
  [-11.5, 64.5, -5.25, 69.8],
] as const)
  room(
    [
      [x0, z0],
      [x1, z0],
      [x1, z1],
      [x0, z1],
    ],
    6,
    4.55,
    11.4,
  )
// 1F Central Service Core, Central Court / Entree Marche, Eki Marche Osaka & Sakurabashi Paid Hall ceilings
const noodleBar=menyaOsakaCutSpec.center
for (const r of [...centralCameraRooms,
  {x0:noodleBar.x-noodleBar.depth,x1:noodleBar.x,z0:noodleBar.z-noodleBar.width/2,
    z1:noodleBar.z+noodleBar.width/2,y:0,clear:2.231,top:noodleBar.height},
  southCourtCamera,
  { ...eastDiningBounds, clear:4.03, top:4.3 },
  islandCeiling,
  { ...lostFlight, clear:2.69, top:3.11 },
  busCenterCeiling,
  ...plazaCeiling.map(r => ({ ...r, y: -6, clear: 3.56, top: 0 })),
  { x0:-47.83,x1:-41.36,z0:-66.35,z1:-60.14,y:0,clear:2.856,top:3.28 },
])
  room(
    [
      [r.x0, r.z0],
      [r.x1, r.z0],
      [r.x1, r.z1],
      [r.x0, r.z1],
    ],
    r.y,
    r.clear,
    r.top,
  )
for (const c of ekiMarcheCameraCeilings) room(c.outline, c.y, c.clear, c.top)
for (const c of crostCameraCeilings) room(c.outline, c.y, c.clear, c.top, c.ramps ? [...c.ramps] : [])
// The last treads span the street. A hole crossing the outer ceiling
// ring can cause ear clipping to bridge otherwise open wells too.
room(waitingCeiling.outline, waitingCeiling.y, waitingCeiling.clear, waitingCeiling.top)
for (const c of westGateCameraCeilings) {
  const holes = c.id === 'westGatePaidHallCeiling'
    ? [...westBanks.values()].flat().map((r) => ceilingWell(r, runAtRise(r, c.top + 0.4)).slice(0, -1))
    : []
  room(c.outline, c.y, c.clear, c.top, [], holes)
}
const b2Ramps = layoutRamps.filter((r) => r.from.y === -12)
for (const c of umekitaLaboCameraCeilings)
  room(
    c.outline,
    c.y,
    c.clear,
    c.top,
    c.y === -12 ? b2Ramps.filter((r) => inRing(c.outline, r.from.x, r.from.z)) : [],
  )
{
  type Box2 = readonly [x0: number, x1: number, z0: number, z1: number]
  const subtractBox = (b: Box2, h: Box2): Box2[] => {
    const [x0, x1, z0, z1] = b
    const [hx0, hx1, hz0, hz1] = h
    if (x1 <= hx0 + 0.02 || x0 >= hx1 - 0.02 || z1 <= hz0 + 0.02 || z0 >= hz1 - 0.02) return [b]
    const out: Box2[] = []
    if (x0 < hx0 - 0.02) out.push([x0, hx0, z0, z1])
    if (x1 > hx1 + 0.02) out.push([hx1, x1, z0, z1])
    const mx0 = Math.max(x0, hx0),
      mx1 = Math.min(x1, hx1)
    if (mx1 - mx0 > 0.04) {
      if (z0 < hz0 - 0.02) out.push([mx0, mx1, z0, hz0])
      if (z1 > hz1 + 0.02) out.push([mx0, mx1, hz1, z1])
    }
    return out
  }
  const m2UpperRamps = layoutRamps.filter((r) => r.from.y === 3)
  const rampBoxes: Box2[] = m2UpperRamps.map((r) => {
    const corners = [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ].map(([s, t]) => rampPoint(r, t * r.length, s * r.w))
    return [
      Math.min(...corners.map((p) => p.x)),
      Math.max(...corners.map((p) => p.x)),
      Math.min(...corners.map((p) => p.z)),
      Math.max(...corners.map((p) => p.z)),
    ]
  })
  for (const c of m2CameraCeilings) {
    // Midosuji Loop M2 and 11-Track M2 keep their real y=5.62..5.64 soffits in midoLanding.ts
    // governed smoothly by cameraClip (preventing a premature y=5.42 plenum snap on Bank 46).
    if (c.id === 'midoLoopM2Ceiling' || c.id === 'mido11M2Ceiling') continue
    let tiles: Box2[] = [
      [
        Math.min(...c.outline.map((p) => p[0])),
        Math.max(...c.outline.map((p) => p[0])),
        Math.min(...c.outline.map((p) => p[1])),
        Math.max(...c.outline.map((p) => p[1])),
      ],
    ]
    for (const hole of rampBoxes) tiles = tiles.flatMap((t) => subtractBox(t, hole))
    for (const [x0, x1, z0, z1] of tiles)
      room(
        [
          [x0, z0],
          [x1, z0],
          [x1, z1],
          [x0, z1],
        ],
        c.y,
        c.clear,
        c.top,
      )
  }
}
for (const c of lucua1100MidCameraCeilings) room(c.outline, c.y, c.clear, c.top)
for (const c of lucuaEastMidCameraCeilings)
  room(c.outline, c.y, c.clear, c.top, c.y === 22 ? [...c.ramps, ...lucuaEastUpper6fRamps] : [...c.ramps])
for (const c of lucua1100UpperCameraCeilings) room(c.outline, c.y, c.clear, c.top, [...c.ramps])
for (const c of lucuaEastUpperCameraCeilings) room(c.outline, c.y, c.clear, c.top, [...c.ramps])
for (const c of daimaruBasementCameraCeilings) room(c.outline, c.y, c.clear, c.top, [...c.ramps])
for (const c of daimaruLowCameraCeilings)
  room(
    c.outline,
    c.y,
    c.clear,
    c.top,
    c.id === 'daimaru3fMainCeiling' ? [...c.ramps, ...daimaruMid3to6Ramps] : [...c.ramps],
  )
for (const c of daimaruMidCameraCeilings)
  room(
    c.outline,
    c.y,
    c.clear,
    c.top,
    c.id === 'daimaru8fMainCeiling' ? [...c.ramps, ...lucuaSouth8to10Ramps] : [...c.ramps],
  )
for (const c of lucuaSouth1011CameraCeilings)
  room(
    c.outline,
    c.y,
    c.clear,
    c.top,
    c.id === 'lucuaSouth11fMainCeiling' ? [...c.ramps, ...lucuaSouth11to12Ramps] : [...c.ramps],
  )
for (const c of lucuaSouth1213CameraCeilings) room(c.outline, c.y, c.clear, c.top, [...c.ramps])
for (const c of granviaCameraCeilings) room(c.outline, c.y, c.clear, c.top, [...c.ramps])
for (const c of kitteUpperCameraCeilings) room(c.outline, c.y, c.clear, c.top, [...c.ramps], c.holes)
for (const c of ggoSouthUpperCameraCeilings)
  room(c.outline, c.y, c.clear, c.top, c.ramps ? [...c.ramps] : [], c.holes)
for (const c of ggoNorthUpperCameraCeilings)
  room(c.outline, c.y, c.clear, c.top, c.ramps ? [...c.ramps] : [])
for (const c of [
  ...gfoSouthB1CameraCeilings,
  ...gfoSouthMidCameraCeilings,
  ...gfoSouthTopCameraCeilings,
  ...gfoNorthB1CameraCeilings,
  ...gfoNorthMidCameraCeilings,
  ...gfoNorthTopCameraCeilings,
  ...gfoInterContinentalCameraCeilings,
])
  room(
    c.outline,
    c.y,
    c.clear,
    c.top,
    c.id === 'gfoSouth6fCeiling'
      ? [...c.ramps, ...gfoSouth6fEscalatorRamps]
      : c.id === 'gfoNorth5fCeiling'
        ? [...c.ramps, ...gfoNorth5fEscalatorRamps]
        : [...c.ramps],
    c.holes,
  )
for (const c of greenPlaceCameraCeilings)
  room(c.outline, c.y, c.clear, c.top, c.ramps ? [...c.ramps] : [])
for (const c of hanshinB2CameraCeilings) room([...c.outline], c.y, c.clear, c.top, [...c.ramps])
const hanshinMidAndUpperRamps = [...hanshinMidPlan.ramps, ...hanshinUpperPlan.ramps]
for (const spec of [
  HANSHIN_CEIL_SPECS.F3,
  HANSHIN_CEIL_SPECS.F4,
  HANSHIN_CEIL_SPECS.F5,
  HANSHIN_CEIL_SPECS.F6,
  HANSHIN_CEIL_SPECS.F7,
]) {
  room([...HANSHIN_MID_OUTLINE], spec.floorY, spec.cameraClear, spec.topY, hanshinMidAndUpperRamps)
}
room(
  [...HANSHIN_8F_OUTLINE],
  HANSHIN_CEIL_SPECS.F8.floorY,
  HANSHIN_CEIL_SPECS.F8.cameraClear,
  HANSHIN_CEIL_SPECS.F8.topY,
  [...hanshinUpperPlan.ramps],
)
room(
  [...HANSHIN_9F_OUTLINE],
  HANSHIN_CEIL_SPECS.F9.floorY,
  HANSHIN_CEIL_SPECS.F9.cameraClear,
  HANSHIN_CEIL_SPECS.F9.topY,
  [...hanshinUpperPlan.ramps],
)
room(
  [...HANSHIN_11F_OUTLINE],
  HANSHIN_CEIL_SPECS.F11.floorY,
  HANSHIN_CEIL_SPECS.F11.cameraClear,
  HANSHIN_CEIL_SPECS.F11.topY,
  [...hanshinUpperPlan.ramps],
)
for (const c of [...linksMidCameraCeilings, ...linksUpperCameraCeilings, ...linksRespireCameraCeilings]) {
  room([...c.outline], c.y, c.clear, c.top, [...c.ramps])
}
for (const c of [
  ...hepFiveCameraCeilings,
  ...hepNavioCameraCeilings,
  ...nuChayamachiCameraCeilings,
  ...estFoodhallCameraCeilings,
]) {
  room(
    [...c.outline],
    c.y,
    c.clear,
    c.top,
    [...c.ramps],
    'holes' in c && c.holes ? c.holes.map((h) => [...h]) : undefined,
  )
}
room(
  [
    [CARILLON_10F_HALL_BOUNDS.x0, CARILLON_10F_HALL_BOUNDS.z0],
    [CARILLON_10F_HALL_BOUNDS.x1, CARILLON_10F_HALL_BOUNDS.z0],
    [CARILLON_10F_HALL_BOUNDS.x1, CARILLON_10F_HALL_BOUNDS.z1],
    [CARILLON_10F_HALL_BOUNDS.x0, CARILLON_10F_HALL_BOUNDS.z1],
  ],
  39,
  3.95,
  43.2,
)
