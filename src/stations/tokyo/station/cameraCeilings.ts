import { rampPoint, type Point, type Ramp, type WalkMap } from '../../../core/world.ts'
import soffits from '../generated/soffits.json' with { type: 'json' }
import { ramps as allRamps } from '../layout.ts'
import { KITTE_BOUNDS } from '../districts/marunouchi/kitteLayout.ts'
import { DEEP_ZONES } from '../districts/underground/deepLinesLayout.ts'
import { GRANDROOF_DECK } from '../districts/yaesu/yaesuDeckLayout.ts'
import { YAESU_EAST_BOUNDS } from '../districts/yaesu/yaesuEastLayout.ts'
import { CONCOURSE_ZONES, MARUNOUCHI_BUILDING } from './concourseLayout.ts'

// Camera ceiling planes keep the third-person shoulder boom cleanly below suspended
// soffits and elevated viaduct slabs while punching exact holes over every stair/escalator well.
export const cameraCeilings: WalkMap['cameraCeilings'] = (soffits as Point[][][]).map((rings) => ({
  y: -6 + 3.65,
  top: 0,
  rings,
}))

function room(outline: Point[], y: number, clear: number, top: number, ramps: readonly Ramp[] = []) {
  const rings: Point[][] = [[...outline, outline[0]]]
  for (const r of ramps) {
    if (r.from.y !== y) continue
    const hole: Point[] = []
    for (const [s, t] of [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ]) {
      const p = rampPoint(r, t * r.length, s * (r.w + 0.12))
      hole.push([p.x, p.z])
    }
    rings.push([...hole, hole[0]])
  }
  cameraCeilings.push({ y: y + clear, top, rings })
}

function rectOutline(x0: number, z0: number, x1: number, z1: number): Point[] {
  return [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
}

function rampsInBox(y: number, x0: number, z0: number, x1: number, z1: number) {
  return allRamps.filter(
    (r) =>
      r.from.y === y &&
      r.from.x >= x0 - 1 &&
      r.from.x <= x1 + 1 &&
      r.from.z >= z0 - 1 &&
      r.from.z <= z1 + 1,
  )
}

// 1F Paid Concourse ceiling under elevated 2F/3F rail viaducts (cut around all 1F -> 2F/3F ramps).
const paid1f = CONCOURSE_ZONES.paid1f
room(
  rectOutline(paid1f.x0, paid1f.z0, paid1f.x1, paid1f.z1),
  0,
  4.5,
  6.0,
  rampsInBox(0, paid1f.x0, paid1f.z0, paid1f.x1, paid1f.z1),
)

// 1F Keiyo South Portal Vestibule
const kv1 = DEEP_ZONES.keiyo1fVestibule
room(rectOutline(kv1.x0, kv1.z0, kv1.x1, kv1.z1), 0, 3.65, 5.2)

// 1F North Free Passage ceiling under northern viaduct approach spans.
const nfp = CONCOURSE_ZONES.northFreePassage
room(rectOutline(nfp.x0, nfp.z0, nfp.x1, nfp.z1), 0, 4.5, 6.0)

// 1F Marunouchi Central Gate Hall & North/South Gate Vestibules.
const cgh = CONCOURSE_ZONES.centralGateHall
room(rectOutline(cgh.x0, cgh.z0, cgh.x1, cgh.z1), 0, 4.8, 6.0)
const ngv = CONCOURSE_ZONES.northGateVestibule
room(rectOutline(ngv.x0, ngv.z0, ngv.x1, ngv.z1), 0, 4.8, 6.0)
const sgv = CONCOURSE_ZONES.southGateVestibule
room(rectOutline(sgv.x0, sgv.z0, sgv.x1, sgv.z1), 0, 4.8, 6.0)

// 1F Marunouchi North & South Octagonal Domes: 22 m atrium ceiling so cameras look straight up freely.
const nd = MARUNOUCHI_BUILDING.northDome
room(rectOutline(nd.x0, nd.z0, nd.x1, nd.z1), 0, MARUNOUCHI_BUILDING.domeInteriorHeight, 23.0)
const sd = MARUNOUCHI_BUILDING.southDome
room(rectOutline(sd.x0, sd.z0, sd.x1, sd.z1), 0, MARUNOUCHI_BUILDING.domeInteriorHeight, 23.0)

// 1F Ceiling beneath the newly built Yaesu GrandRoof 2F Pedestrian Deck (with exact cutouts for the 3 1F->2F ramps!)
const grDeck = GRANDROOF_DECK
room(
  rectOutline(grDeck.x0, grDeck.z0, grDeck.x1, grDeck.z1),
  0,
  4.6,
  6.0,
  rampsInBox(0, grDeck.x0, grDeck.z0, grDeck.x1, grDeck.z1),
)
// 2F GrandRoof Deck sail headroom ceiling (y = 6 + 5.2 = 11.2 m under the soaring PTFE sail)
room(rectOutline(grDeck.x0, grDeck.z0, grDeck.x1, grDeck.z1), 6, 5.2, 12.2)

// Deep Underground Ceilings: B2 (y = -12), B4 (y = -18), B5 (y = -24), punching holes for all ascending ramps!
for (const z of [
  DEEP_ZONES.sobuB2Hall,
  DEEP_ZONES.keiyoB2Corridor,
  DEEP_ZONES.keiyoB2PaidConcourse,
  DEEP_ZONES.keiyoB2MarunouchiPub,
  DEEP_ZONES.keiyoB2YaesuPub,
  DEEP_ZONES.keiyoB2SouthPubBypass,
  DEEP_ZONES.sobuB4Concourse,
  DEEP_ZONES.keiyoPlat12,
  DEEP_ZONES.keiyoPlat34,
  DEEP_ZONES.sobuPlat12,
  DEEP_ZONES.sobuPlat34,
]) {
  room(
    rectOutline(z.x0, z.z0, z.x1, z.z1),
    z.y,
    3.65,
    z.y + 4.4,
    rampsInBox(z.y, z.x0, z.z0, z.x1, z.z1),
  )
}

// KITTE Marunouchi 1F under 2F Gallery Ring (central atrium void stays open to 21 m skylight!) + 2F high skylight headroom
const kb = KITTE_BOUNDS
for (const r of [
  { x0: -92, z0: 84, x1: -76, z1: 148 },
  { x0: -130, z0: 84, x1: -118, z1: 148 },
  { x0: -118, z0: 84, x1: -92, z1: 96 },
  { x0: -118, z0: 134, x1: -92, z1: 148 },
]) {
  room(rectOutline(r.x0, r.z0, r.x1, r.z1), 0, 4.5, 5.9, rampsInBox(0, r.x0, r.z0, r.x1, r.z1))
}
room(rectOutline(kb.x0, kb.z0, kb.x1, kb.z1), 6, 14.8, 21.8)

// East Yaesu Redevelopment: TOFROM YAESU & Tokyo Midtown Yaesu B2, 1F, 2F indoor ceilings
for (const box of [YAESU_EAST_BOUNDS.tofrom, YAESU_EAST_BOUNDS.midtown]) {
  for (const ly of [-12, 0, 6]) {
    room(
      rectOutline(box.x0, box.z0, box.x1, box.z1),
      ly,
      3.65,
      ly + 4.4,
      rampsInBox(ly, box.x0, box.z0, box.x1, box.z1),
    )
  }
}
