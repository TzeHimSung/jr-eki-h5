import { rampPoint, type Point, type Ramp, type WalkMap } from '../../../core/world.ts'
import soffits from '../generated/soffits.json' with { type: 'json' }
import { ramps as allRamps } from '../layout.ts'
import { IMPERIAL_WEST_BOUNDS } from '../districts/marunouchi/imperialWestLayout.ts'
import { MARUNOUCHI_SPINE_BOUNDS } from '../districts/marunouchi/marunouchiSpineLayout.ts'
import { TOKIWABASHI_TERRACE_BOUNDS } from '../districts/north/tokiwabashiTerraceLayout.ts'
import { KITTE_BOUNDS } from '../districts/marunouchi/kitteLayout.ts'
import { MARU_BLDG_BOUNDS, SHIN_MARU_BOUNDS } from '../districts/marunouchi/maruShinMaruLayout.ts'
import { INTL_FORUM_BOUNDS, OAZO_BOUNDS } from '../districts/marunouchi/nakadoriOazoForumLayout.ts'
import { HERITAGE_WINGS } from '../districts/marunouchi/stationHeritageLayout.ts'
import { TOKIA_BOUNDS } from '../districts/marunouchi/tokiaLayout.ts'
import { DEEP_ZONES } from '../districts/underground/deepLinesLayout.ts'
import { DAIMARU_BOUNDS } from '../districts/yaesu/daimaruLayout.ts'
import { GRANTOKYO_SOUTH_BOUNDS } from '../districts/yaesu/granTokyoSouthLayout.ts'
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

// 1F Marunouchi Central Gate Hall & North/South Gate Vestibules (punching Twin Grand Heritage Staircases!).
const cgh = CONCOURSE_ZONES.centralGateHall
room(
  rectOutline(cgh.x0, cgh.z0, cgh.x1, cgh.z1),
  0,
  4.8,
  6.0,
  rampsInBox(0, cgh.x0, cgh.z0, cgh.x1, cgh.z1),
)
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

// Phase 4 Marunouchi West Indoor Ceilings:
// 1. Shin-Marunouchi Building 1F Atrium & 7F Indoor Lounge (East Terrace x:[-158,-142] stays 100% open sky!)
room(rectOutline(SHIN_MARU_BOUNDS.x0, SHIN_MARU_BOUNDS.z0, SHIN_MARU_BOUNDS.x1, SHIN_MARU_BOUNDS.z1), 0, 3.65, 4.4)
room(rectOutline(SHIN_MARU_BOUNDS.x0, SHIN_MARU_BOUNDS.z0, -158, SHIN_MARU_BOUNDS.z1), 26, 3.65, 30.4)
// 2. Marunouchi Building 1F Perimeter Ring (Maru Cube void [-180,-156] x [48,76] opens up to 21 m skylight!) & 5F Indoor Lounge
for (const r of [
  { x0: -194, z0: 36, x1: -180, z1: 88 },
  { x0: -156, z0: 36, x1: -142, z1: 88 },
  { x0: -180, z0: 36, x1: -156, z1: 48 },
  { x0: -180, z0: 76, x1: -156, z1: 88 },
]) {
  room(rectOutline(r.x0, r.z0, r.x1, r.z1), 0, 4.5, 5.5)
}
room(rectOutline(-180, 48, -156, 76), 0, 20.6, 21.8)
room(rectOutline(MARU_BLDG_BOUNDS.x0, MARU_BLDG_BOUNDS.z0, -158, MARU_BLDG_BOUNDS.z1), 22, 3.65, 26.4)
// 3. Marunouchi OAZO 1F OO Plaza (12 m high skylight) & Tokyo International Forum 1F Boat-Hull Glass Hall (30 m high!)
room(rectOutline(OAZO_BOUNDS.x0, OAZO_BOUNDS.z0, OAZO_BOUNDS.x1, OAZO_BOUNDS.z1), 0, 11.2, 12.4)
room(rectOutline(INTL_FORUM_BOUNDS.x0, INTL_FORUM_BOUNDS.z0, INTL_FORUM_BOUNDS.x1, INTL_FORUM_BOUNDS.z1), 0, 27.5, 31.0)

// Phase 5 Daimaru Tokyo Department Store 1F (under 2F Skybridge & Gallery, punched around 1F->2F ramp) & 2F ceilings
room(
  rectOutline(DAIMARU_BOUNDS.f1Entry.x0, DAIMARU_BOUNDS.f1Entry.z0, DAIMARU_BOUNDS.f1Entry.x1, DAIMARU_BOUNDS.f1Entry.z1),
  0,
  4.35,
  5.95,
)
room(
  rectOutline(DAIMARU_BOUNDS.f1Main.x0, DAIMARU_BOUNDS.f1Main.z0, DAIMARU_BOUNDS.f1Main.x1, DAIMARU_BOUNDS.f1Main.z1),
  0,
  4.35,
  5.95,
  rampsInBox(0, DAIMARU_BOUNDS.f1Main.x0, DAIMARU_BOUNDS.f1Main.z0, DAIMARU_BOUNDS.f1Main.x1, DAIMARU_BOUNDS.f1Main.z1),
)
room(
  rectOutline(DAIMARU_BOUNDS.f2Bridge.x0, DAIMARU_BOUNDS.f2Bridge.z0, DAIMARU_BOUNDS.f2Bridge.x1, DAIMARU_BOUNDS.f2Bridge.z1),
  0,
  4.5,
  5.95,
)
room(
  rectOutline(DAIMARU_BOUNDS.f2Bridge.x0, DAIMARU_BOUNDS.f2Bridge.z0, DAIMARU_BOUNDS.f2Bridge.x1, DAIMARU_BOUNDS.f2Bridge.z1),
  6,
  4.35,
  12.0,
)
room(
  rectOutline(DAIMARU_BOUNDS.f2Main.x0, DAIMARU_BOUNDS.f2Main.z0, DAIMARU_BOUNDS.f2Main.x1, DAIMARU_BOUNDS.f2Main.z1),
  6,
  4.35,
  12.0,
)

// Phase 6 TOKIA 1F West Galleria Canopy (keeping open-air Sunken Plaza x >= -106 100% open to sky!)
room(rectOutline(TOKIA_BOUNDS.x0, TOKIA_BOUNDS.z0, -106, TOKIA_BOUNDS.z1), 0, 4.4, 5.8)

// Phase 6 GranTokyo South Tower 1F (including under 2F Skybridge, punched around 1F->2F ramp) & 2F ceilings
room(
  rectOutline(
    GRANTOKYO_SOUTH_BOUNDS.f1Entry.x0,
    GRANTOKYO_SOUTH_BOUNDS.f1Entry.z0,
    GRANTOKYO_SOUTH_BOUNDS.f1Entry.x1,
    GRANTOKYO_SOUTH_BOUNDS.f1Entry.z1,
  ),
  0,
  4.35,
  5.95,
)
room(
  rectOutline(
    GRANTOKYO_SOUTH_BOUNDS.f1Main.x0,
    GRANTOKYO_SOUTH_BOUNDS.f1Main.z0,
    GRANTOKYO_SOUTH_BOUNDS.f1Main.x1,
    GRANTOKYO_SOUTH_BOUNDS.f1Main.z1,
  ),
  0,
  4.35,
  5.95,
  rampsInBox(
    0,
    GRANTOKYO_SOUTH_BOUNDS.f1Main.x0,
    GRANTOKYO_SOUTH_BOUNDS.f1Main.z0,
    GRANTOKYO_SOUTH_BOUNDS.f1Main.x1,
    GRANTOKYO_SOUTH_BOUNDS.f1Main.z1,
  ),
)
room(
  rectOutline(
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.x0,
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.z0,
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.x1,
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.z1,
  ),
  0,
  4.5,
  5.95,
)
room(
  rectOutline(
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.x0,
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.z0,
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.x1,
    GRANTOKYO_SOUTH_BOUNDS.f2Bridge.z1,
  ),
  6,
  4.35,
  12.0,
)
room(
  rectOutline(
    GRANTOKYO_SOUTH_BOUNDS.f2Main.x0,
    GRANTOKYO_SOUTH_BOUNDS.f2Main.z0,
    GRANTOKYO_SOUTH_BOUNDS.f2Main.x1,
    GRANTOKYO_SOUTH_BOUNDS.f2Main.z1,
  ),
  6,
  4.35,
  12.0,
)

// Phase 7 Walkable 1F & 2F Marunouchi Red-Brick Heritage Interiors (Tokyo Station Gallery & The Tokyo Station Hotel)
for (const b1f of [
  HERITAGE_WINGS.gallery1f,
  HERITAGE_WINGS.gallery1fDomeArch,
  HERITAGE_WINGS.gallery1fPlazaPortal,
  HERITAGE_WINGS.hotel1f,
  HERITAGE_WINGS.hotel1fDomeArch,
  HERITAGE_WINGS.hotel1fPlazaPortal,
]) {
  room(rectOutline(b1f.x0, b1f.z0, b1f.x1, b1f.z1), 0, 4.45, 5.95, rampsInBox(0, b1f.x0, b1f.z0, b1f.x1, b1f.z1))
}
for (const b2f of [
  HERITAGE_WINGS.gallery2f,
  HERITAGE_WINGS.gallery2fBalcony,
  HERITAGE_WINGS.hotel2f,
  HERITAGE_WINGS.hotel2fBalcony,
]) {
  room(rectOutline(b2f.x0, b2f.z0, b2f.x1, b2f.z1), 6, 4.55, 12.0)
}

// Phase 8 Nijubashi Square 1F European Colonnade ceiling (keeping Marunouchi Terrace, Gyoko West & Wadakura Park 100% open sky!)
const ns = IMPERIAL_WEST_BOUNDS.nijubashiSquare
room(rectOutline(ns.x0, ns.z0, ns.x1, ns.z1), 0, 4.45, 5.95)

// Phase 10 Tokiwabashi Tower 1F Lobby (punched for 1F->2F ramp) & 2F Indoor Dining Hall (keeping 2F West Overlook Deck open sky!)
const tk1 = TOKIWABASHI_TERRACE_BOUNDS.f1Lobby
room(rectOutline(tk1.x0, tk1.z0, tk1.x1, tk1.z1), 0, 4.45, 5.95, rampsInBox(0, tk1.x0, tk1.z0, tk1.x1, tk1.z1))
const tk2 = TOKIWABASHI_TERRACE_BOUNDS.f2Terrace
room(rectOutline(TOKIWABASHI_TERRACE_BOUNDS.f2IndoorX0, tk2.z0, tk2.x1, tk2.z1), 6, 4.2, 12.0)

// Phase 11 Marunouchi 1914 2F Grand Heritage Spine (Toraya Tokyo, Imperial Axis Grand Lounge, Bar Oak & Inner Dome Balconies)
for (const sp of [
  MARUNOUCHI_SPINE_BOUNDS.spine2f,
  MARUNOUCHI_SPINE_BOUNDS.northDomeInnerBalcony,
  MARUNOUCHI_SPINE_BOUNDS.southDomeInnerBalcony,
]) {
  room(rectOutline(sp.x0, sp.z0, sp.x1, sp.z1), 6, 4.65, 12.0)
}
