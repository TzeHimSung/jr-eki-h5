import { tisRoom } from './station/centralServiceLayout.ts'
import { fillDirection, indoorKey, resolveLightingZone } from './station/lightingZones.ts'
import { islandBounds } from './station/centralIslandsLayout.ts'
import { deliBounds } from './station/courtDiningLayout.ts'
import { entreeBounds } from './station/entreeLayout.ts'
import { pharmacyBounds } from './station/courtPharmacyLayout.ts'
import { paletteBounds } from './station/laPaletteLayout.ts'
import { indexPres, opaque } from './station/southCourtLayout.ts'
import { lostFlight } from './station/lostPropertyLayout.ts'
import { MeshStandardMaterial } from 'three'
import type { BakeIO, OfflineSceneContext, StationToolsAdapter } from '../../core/station.ts'
import { onRamp, wallBounds, type Area, type Pos, type Surface } from '../../core/world.ts'
import { exposedEdges, floorLookup } from '../../kit/edges.ts'
import { jointOpenings } from '../../kit/floorplan.ts'
import { transferBanks } from './station/westTransferLayout.ts'
import { umekitaPortals } from './station/umekitaAccess.ts'
import type { UrbanData } from '../../kit/city/types.ts'
import { cityBuildings, podiumHeight } from './city/cityProfile.ts'
import { diamorGalleryWells } from './districts/underground/diamorEastLayout.ts'
import { landingEdges, platformEdges } from './station/flightEdges.ts'
import { atriumVoid } from './districts/umekita/grandLayout.ts'
import { aobaVoid, lowerVoid } from './districts/umekita/greenPlaceLayout.ts'
import { HANKYU_ATRIUM_VOID } from './districts/south/hankyuUpperLinks.ts'
import { entCut, entWallID, herbisRoad } from './districts/west/herbisLayout.ts'
import { artVoid } from './districts/west/inogateLayout.ts'
import { areas, bridgeBanks, mezzanineBanks, westBanks, fixtures as layoutFixtures, gates, pavingHeights as levels, lifts, obstacles, ramps } from './layout.ts'
import { atriumFlights, atriumSteps, southBridgeTransfer } from './station/skyCorridorLayout.ts'
import { linksVoid } from './districts/east/linksLayout.ts'
import { u3Apron } from './districts/west/marubiruLayout.ts'
import { jointWells, midoLanding } from './station/midoLandingLayout.ts'
import { crostWells, crostOutline, crostCustomerRooms } from './districts/underground/crostLayout.ts'
import { umestCustomerRooms } from './station/westGateLayout.ts'
import { midoCorner } from './station/jrGateLayout.ts'
import { escalator62GroundCut } from './station/midoSouthDetailsLayout.ts'
import { plazaTurns } from './station/southPlazaLayout.ts'
import { lucua1100Floor2Cuts } from './districts/north/lucua1100MidLayout.ts'
import { platforms } from './rail/rail.ts'
import { postBases, postObstacles, streetPosts } from './city/streetPosts.ts'
import { surveySpots } from './surveySpots.ts'
import { markedRoad, roadWidth, trafficModel } from './city/traffic.ts'
import { crownRadius, diamorCircle, plazaCover } from './districts/underground/undergroundLayout.ts'
import { westDoorFrames } from './districts/west/westLayout.ts'
import * as world from './world.ts'

async function bakeOsaka(io: BakeIO) {
  const { pc, box, opening, union, ribbon, clearance, strip, bakeDualNavMeshes } = io.navBake
  const { surfaces: osm } = io.readAssetJson('walkways.json')
  const data: UrbanData = io.readAssetJson('street.json')
  const { landscape, street, crosswalks } = data
  const posts = postBases(streetPosts(data, trafficModel(data).lanes))
  const fixtures = [...layoutFixtures, ...postObstacles(posts)]
  io.writeGeneratedJson('generated/postBases.json', posts)

  const lakes = landscape.filter((a) =>
    ['w1576682310', 'w1576682327', 'w1313936495', 'w569366266', 'w501012850'].includes(a.id),
  )
  const parks = landscape.filter((a) => ['w1147393995', 'w1147393981', 'w385292810'].includes(a.id))
  const city = io.readAssetJson('city.json')
  const lod1 = io.readAssetJson('far.json')
  const envelopes: [number, number, [number, number][], string][] = []
  for (const b of cityBuildings(city.buildings, lod1)) {
    const base = podiumHeight(b)
    if (b.id.startsWith('bldg_9dcffdb5') || Math.hypot(...b.center) > 760 || base === Infinity) continue
    const top = Math.max(...b.faces.flat().map((p) => p[1]))
    if (top < 0.3 || b.footprint.length < 3) continue
    envelopes.push([base, top, b.footprint, b.id])
    if (b.id.startsWith(entWallID)) {
      const lower = pc.difference([b.footprint], [entCut])
      if (lower.length !== 1 || lower[0].length !== 1)
        throw Error('Check the HERBIS recess against the source outline')
      envelopes.push([0, base, lower[0][0].slice(0, -1), 'herbis-street'])
    }
  }
  fixtures.push(...westDoorFrames(envelopes.map(([, , ring, id]) => ({ ring, id }))))
  io.writeGeneratedJson('generated/envelopes.json', envelopes)

  const surfaces: Surface[] = []
  const ceiling: any[] = []
  const paidEast = areas.filter((a) => a.paid && a.y === 0 && a.x0 >= midoCorner.x0 && a.x1 === 108)
  const eastApertures = ramps.filter((r) => r.platform && r.from.x > midoCorner.x0 && r.from.y < 6)
  const hatch = pc.difference(
    union(paidEast.map(a=>box({ ...a, x1:120 }))),
    ...midoLanding.areas.map(box),
    ...eastApertures.map((r) => opening(r)),
    ...jointWells.map(box),
  )
  io.writeGeneratedJson('generated/midoCeiling.json', hatch)

  const roads = union([
    [u3Apron],
    ...street.filter(markedRoad).flatMap((a) => ribbon(a.points, roadWidth(a), 0.28)),
  ])
  const walks = union(crosswalks.flatMap((a) => ribbon(a.points, Math.max(a.width, 4.2), 2.65)))
  const trafficSpace = pc.difference(roads, walks)

  const openings = [
    ...jointWells, ...crostWells,
    ...[...bridgeBanks.values(), ...mezzanineBanks.values(), ...westBanks.values()].flatMap(jointOpenings),
    ...transferBanks.flatMap(({ flights }) => jointOpenings(flights)),
    ...umekitaPortals.flatMap(({ flights }) => jointOpenings(flights)),
    ...jointOpenings(southBridgeTransfer),
    ...jointOpenings([atriumSteps, atriumFlights[0]]),
  ]
  for (const y of levels) {
    const covered: any[] = []
    const cuts: any[] = ramps.filter((r) => r.to.y === y).map((r) => opening(r))
    for (const well of openings) if (well.y === y) cuts.push(box(well))
    if (y === 6) cuts.push([atriumVoid], [lowerVoid], [artVoid], ...lucua1100Floor2Cuts.map((ring) => [ring]))
    if (y === 12) cuts.push([aobaVoid])
    if (y === 39 || y === 45 || y === 51) cuts.push([HANKYU_ATRIUM_VOID])
    if (y === 0)
      cuts.push(
        ...lakes.map((a) => [a.points]),
        trafficSpace,
        [landscape.find((a) => a.id === 'w1316347305')!.points],
        [linksVoid],
        [herbisRoad],
        ...escalator62GroundCut.map((ring) => [ring]),
        ...plazaTurns.map(({ opening }) => box(opening)),
      )
    if (y === 0 || y === 6) {
      const buildings = envelopes
        .filter(([base, h]) => base < y + 1.96 && h > y + 0.3)
        .map(([, , ring]) => [ring])
      cuts.push(union(buildings))
    }
    const floor: (Area | { ring: any; style: string })[] = areas.filter((a) => a.y === y)
    const streets = osm.filter((a: any) => a.y === y).map((a: any) => a.rings)
    // The old OSM centreline behind the CROST units is an offset trace
    // of the same arcade, not a second tunnel below the stair landing.
    const extra = y === -6 ? streets.flatMap((a: any) => pc.difference(a, box(crostOutline))) : streets
    if (y === 0 || y === -6) {
      const paving =
        y === 0 ? [...floor.map(box), ...extra] : floor.filter((a) => a.style === 'subway').map(box)
      for (const poly of union(paving)) {
        for (const ring of poly.slice(1)) {
          const area =
            Math.abs(
              ring.slice(1).reduce((sum: number, [x, z]: [number, number], i: number) => sum + x * ring[i][1] - z * ring[i][0], 0),
            ) / 2
          if (area < 0.8) floor.push({ ring, style: y === 0 ? 'sidewalk' : 'subway' })
        }
      }
    }
    if (y === 0) {
      // Keep the two short flights inside the 1F footprint for navigation.
      // Render their treads instead of covering them with the flat hall.
      const profile = pc.union(box(lostFlight))
      covered.push(profile)
      surfaces.push(strip(profile[0], y, lostFlight.style))
      const crossings = pc.intersection(roads, walks)
      covered.push(crossings)
      for (const poly of pc.difference(crossings, ...cuts)) surfaces.push(strip(poly, 0, 'cross'))
    }
    if (y === 0) floor.push(...parks.map((a) => ({ ring: a.points, style: 'park' })))
    for (const style of new Set(floor.map((a) => a.style))) {
      const polys = union(floor.filter((a) => a.style === style).map(box))
      if (y === -6 && style === 'subway') ceiling.push(...pc.difference(polys, ...covered))
      const rest = pc.difference(polys, ...covered, ...cuts)
      covered.push(polys)
      for (const poly of rest) surfaces.push(strip(poly, y, style))
    }
    if (y === -6) ceiling.push(...pc.difference(extra, ...covered))
    for (const poly of pc.difference(extra, ...covered, ...cuts)) {
      surfaces.push(strip(poly, y, y === 6 ? 'footbridge' : y === 0 ? 'sidewalk' : 'subway'))
    }
  }
  io.writeGeneratedJson('generated/floors.json', surfaces)

  const stairWells = ramps
    .filter((r) => r.from.y >= -6 && r.from.y < 0)
    .map((r) => opening(r, -0.74, r.length + 0.35, r.w + 0.24))
  const cellar = [landscape.find((a) => a.id === 'w501012850')!.points]
  io.writeGeneratedJson(
    'generated/soffits.json',
    pc.difference(
      union([...ceiling, [plazaCover]]),
      [diamorCircle(crownRadius)],
      ...diamorGalleryWells.map((w) => [w]),
      ...stairWells,
      cellar,
      [linksVoid],
    ),
  )

  const apertures = union([
    box(lostFlight),
    cellar,
    [linksVoid],
    ...escalator62GroundCut.map((ring) => [ring]),
    ...plazaTurns.map(({ opening }) => box(opening)),
    ...plazaTurns.map(({ lower }) => opening(lower, -0.04, lower.length, lower.w + 0.03)),
    ...crostWells.map(box),
    ...ramps
      .filter((r) => r.from.y < 0 && r.to.y >= 0)
      .map((r) =>
        opening(
          r,
          -0.05,
          r.to.y === 0 ? r.length + 0.05 : Math.min(r.length + 0.05, ((0.2 - r.from.y) / (r.to.y - r.from.y)) * r.length + 4.1),
          r.w + 0.03,
        ),
      ),
  ])
  const ground = pc.difference(
    [
      [
        [-1500, -1500],
        [1500, -1500],
        [1500, 1500],
        [-1500, 1500],
      ],
    ],
    apertures,
  )
  const clipped: Record<number, any> = {}
  for (const [i, outline] of city.roads.entries()) {
    if (!pc.intersection([outline], apertures).length) continue
    clipped[i] = pc.difference([outline], apertures)
  }
  io.writeGeneratedJson('generated/subgrade.json', { ground, clipped })

  const pavingAt = floorLookup(surfaces, levels)
  const surfaceAt = (x: number, y: number, z: number) => pavingAt(levels.indexOf(y), x, z)
  const edges = exposedEdges(surfaces, ramps, surfaceAt)
  const landings = landingEdges(ramps, surfaceAt)
  const galleryRims = exposedEdges(surfaces, ramps, surfaceAt, 'rims')
  const kerbs = exposedEdges(surfaces, ramps, surfaceAt, 'street')
  const borders = [...edges, ...galleryRims, ...kerbs, ...landings.top, ...platformEdges(platforms, ramps)].map(
    wallBounds,
  )

  await bakeDualNavMeshes({
    assetsDir: io.assetsDir,
    levels,
    areas,
    surfaces,
    obstacles,
    fixtures,
    borders,
    ramps,
    gates,
    lifts,
    envelopes,
    navZones: world.navZones,
    customerRooms: [tisRoom, islandBounds.north, deliBounds, entreeBounds, pharmacyBounds, paletteBounds,
      {...indexPres,y:0}, opaque, ...crostCustomerRooms, ...umestCustomerRooms],
    extraHoleClearance(y: number, pavement: any[], flights: typeof ramps) {
      if (y !== 0) return []
      const out: any[] = []
      for (const poly of pavement)
        for (const hole of poly.slice(1)) {
          const north = clearance(hole).filter(([edge]: any) =>
            edge.every(
              ([x, z]: [number, number]) =>
                z < -320 &&
                z > -512 &&
                x < -41 &&
                x > -250 &&
                !flights.some((r) => r.from.y === 0 && onRamp(r, x, z, 0.68)),
            ),
          )
          out.push(...north)
        }
      return out
    },
  })
}

async function buildOsakaOfflineScene({ scene, sight, road, section, readAssetJson, mockLocalCity }: OfflineSceneContext) {
  const data: UrbanData = readAssetJson('street.json')
  const { preparePosters } = await import('./signage/posters.ts')
  preparePosters()
  const { district } = await import('./district.ts')
  const { station } = await import('./station/station.ts')
  const { landmarks } = await import('./districts/umekita/landmarks.ts')
  const { streets } = await import('./city/street.ts')
  const { parkland } = await import('./districts/umekita/parkland.ts')
  const { residences } = await import('./city/residences.ts')
  const { stationLifts } = await import('./lifts/jrLiftArt.ts')
  const lift = stationLifts(section('lift'))
  if (sight) {
    const { ground } = await import('./station/environment.ts')
    ground(section('floor slabs'), new MeshStandardMaterial())
  }
  const stationView = station(section('station'))
  const districtView = district(section('district'))
  const landmarksView = landmarks(section('landmarks'))
  const towers = sight
    ? await mockLocalCity(async () => {
        const { skyline } = await import('./city/city.ts')
        const city = await skyline(section('city'), road, new AbortController().signal)
        for (const p of [world.start, ...world.places, ...world.ramps.flatMap((r) => [r.from, r.to])]) city(p)
        return city
      })
    : residences(scene)
  const street = await streets(section('streets'), data, road)
  const park = await parkland(section('park'), data)
  return (p: Pos) => {
    stationView(0, p)
    lift(0, p)
    districtView(0, p)
    landmarksView(0, p)
    park(0, p)
    towers(p)
    if (sight) street(0, p)
  }
}

export const stationTools: StationToolsAdapter = {
  id: 'osaka',
  assetsDir: 'public/stations/osaka',
  world,
  surveySpots,
  turnTarget: { placeId: 'bridgeGate', expectedLevel: '3F' },
  lightBake: {
    key: indoorKey,
    fillDirection,
    tier: ({ x, y, z }) => Math.abs(x) <= 120 && z >= -128 && z <= 96 && y >= 0 && y <= 18
      ? 2 : Math.abs(x) <= 225 && Math.abs(z) <= 175 ? 1 : 0,
    zone: p => resolveLightingZone(p, false),
    moving: o => /^(train|consist|car|door)-|\bcabin\b/i.test(o.name),
  },
  bake: bakeOsaka,
  buildOfflineScene: buildOsakaOfflineScene,
}
