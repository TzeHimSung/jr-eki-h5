import { MeshStandardMaterial } from 'three'
import type { BakeIO, OfflineSceneContext, StationToolsAdapter } from '../../core/station.ts'
import { wallBounds, type Area, type Pos, type Surface } from '../../core/world.ts'
import { exposedEdges, floorLookup } from '../../kit/edges.ts'
import { TOKIA_SUNKEN_WELL } from './districts/marunouchi/tokiaLayout.ts'
import { deepPlatformEdges } from './districts/underground/deepLinesLayout.ts'
import { areas, fixtures, gates, levels, lifts, obstacles, ramps } from './layout.ts'
import { platforms } from './rail/railProfiles.ts'
import { installTokyoRailHooks } from './rail/rail.ts'
import { landingEdges, platformEdges } from './station/flightEdges.ts'
import { surveySpots } from './surveySpots.ts'
import { tokyoWorld } from './world.ts'

async function bakeTokyo(io: BakeIO) {
  const { pc, box, opening, union, strip, bakeDualNavMeshes } = io.navBake

  const surfaces: Surface[] = []
  const b1Ceiling: any[] = []

  for (const y of levels) {
    const covered: any[] = []
    const cuts: any[] = ramps.filter((r) => r.to.y === y).map((r) => opening(r))
    const floor: Area[] = areas.filter((a) => a.y === y)

    for (const style of new Set(floor.map((a) => a.style))) {
      const polys = union(floor.filter((a) => a.style === style).map(box))
      if (y === -6) b1Ceiling.push(...pc.difference(polys, ...covered))
      const rest = pc.difference(polys, ...covered, ...cuts)
      covered.push(polys)
      for (const poly of rest) surfaces.push(strip(poly, y, style))
    }
  }

  io.writeGeneratedJson('generated/floors.json', surfaces)

  const b1StairWells = ramps
    .filter((r) => r.from.y === -6)
    .map((r) => opening(r, -0.74, r.length + 0.35, r.w + 0.24))
  // Punch open-air TOKIA B1 Sunken Plaza courtyard cleanly out of the B1 soffit slab & camera ceiling!
  const b1OpenCourtyards = [box(TOKIA_SUNKEN_WELL)]
  io.writeGeneratedJson('generated/soffits.json', pc.difference(union(b1Ceiling), ...b1StairWells, ...b1OpenCourtyards))

  const pavingAt = floorLookup(surfaces, levels)
  const surfaceAt = (x: number, y: number, z: number) => pavingAt(levels.indexOf(y), x, z)
  const edges = exposedEdges(surfaces, ramps, surfaceAt, 'panels', [-24, -18, -12, -6])
  const galleryRims = exposedEdges(surfaces, ramps, surfaceAt, 'rims', [-24, -18, -12, -6])
  const kerbs = exposedEdges(surfaces, ramps, surfaceAt, 'street', [-24, -18, -12, -6])
  const landings = landingEdges(ramps, surfaceAt)
  const borders = [
    ...edges,
    ...galleryRims,
    ...kerbs,
    ...landings.top,
    ...platformEdges(platforms, ramps),
    ...deepPlatformEdges(),
  ].map(wallBounds)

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
    envelopes: [],
  })
}

async function buildTokyoOfflineScene({ sight, section }: OfflineSceneContext): Promise<(p: Pos) => void> {
  installTokyoRailHooks()
  const [
    { ground },
    { marunouchiBrick },
    { concourseArt },
    { granstaArt },
    { gatesArt },
    { yaesuDeckArt },
    { daimaruArt },
    { granTokyoSouthArt },
    { firstAvenueYaechikaArt },
    { marunouchiArt },
    { kitteArt },
    { maruShinMaruArt },
    { nakadoriOazoForumArt },
    { tokiaArt },
    { stationHeritageArt },
    { marunouchiSpineArt },
    { imperialWestArt },
    { yaesuEastArt },
    { torchNihombashiArt },
    { tokiwabashiTerraceArt },
    { metroInterchangeArt },
    { deepLinesArt },
    { tokyoLiftArt },
    { railNetwork },
    { undergroundRailNetwork },
    { platformRoofs },
    { platformAmenitiesArt },
    { tokyoSignage },
    { skylineLite },
    { tokyoTrafficArt },
  ] = await Promise.all([
    import('./station/environment.ts'),
    import('./station/marunouchiBrick.ts'),
    import('./station/concourseArt.ts'),
    import('./station/granstaArt.ts'),
    import('./station/gatesArt.ts'),
    import('./districts/yaesu/yaesuDeckArt.ts'),
    import('./districts/yaesu/daimaruArt.ts'),
    import('./districts/yaesu/granTokyoSouthArt.ts'),
    import('./districts/underground/firstAvenueYaechikaArt.ts'),
    import('./districts/marunouchi/marunouchiArt.ts'),
    import('./districts/marunouchi/kitteArt.ts'),
    import('./districts/marunouchi/maruShinMaruArt.ts'),
    import('./districts/marunouchi/nakadoriOazoForumArt.ts'),
    import('./districts/marunouchi/tokiaArt.ts'),
    import('./districts/marunouchi/stationHeritageArt.ts'),
    import('./districts/marunouchi/marunouchiSpineArt.ts'),
    import('./districts/marunouchi/imperialWestArt.ts'),
    import('./districts/yaesu/yaesuEastArt.ts'),
    import('./districts/north/torchNihombashiArt.ts'),
    import('./districts/north/tokiwabashiTerraceArt.ts'),
    import('./districts/underground/metroInterchangeArt.ts'),
    import('./districts/underground/deepLinesArt.ts'),
    import('./lifts/liftArt.ts'),
    import('./rail/trains.ts'),
    import('./rail/undergroundRail.ts'),
    import('./rail/platformRoof.ts'),
    import('./station/platformAmenitiesArt.ts'),
    import('./signage/index.ts'),
    import('./city/skylineLite.ts'),
    import('./city/tokyoTraffic.ts'),
  ])

  if (sight) {
    ground(section('floor slabs'), new MeshStandardMaterial())
  }
  const updateBrick = marunouchiBrick(section('marunouchi brick'))
  const updateConcourse = concourseArt(section('concourse'))
  const updateGransta = granstaArt(section('gransta'))
  const updateGates = gatesArt(section('gates'))
  const updateYaesuDeck = yaesuDeckArt(section('yaesu deck'))
  const updateDaimaru = daimaruArt(section('daimaru tokyo'))
  const updateGranTokyoSouth = granTokyoSouthArt(section('grantokyo south'))
  const updateFirstAve = firstAvenueYaechikaArt(section('first ave & yaechika'))
  const updateMarunouchi = marunouchiArt(section('marunouchi & metro'))
  const updateKitte = kitteArt(section('kitte marunouchi'))
  const updateMaruShinMaru = maruShinMaruArt(section('maru & shin-maru bldgs'))
  const updateNakadoriOazoForum = nakadoriOazoForumArt(section('nakadori, oazo & intl forum'))
  const updateTokia = tokiaArt(section('tokyo bldg tokia'))
  const updateHeritage = stationHeritageArt(section('marunouchi heritage interiors'))
  const updateMarunouchiSpine = marunouchiSpineArt(section('marunouchi 2f spine & 0km milestones'))
  const updateImperialWest = imperialWestArt(section('imperial palace wadakura & terrace'))
  const updateYaesuEast = yaesuEastArt(section('yaesu east redevelopment'))
  const updateTorchNorth = torchNihombashiArt(section('nihombashi & tokyo torch'))
  const updateTokiwabashi = tokiwabashiTerraceArt(section('tokiwabashi tower terrace'))
  const updateMetroInterchange = metroInterchangeArt(section('metro 6-station interchange'))
  const updateDeepLines = deepLinesArt(section('deep underground lines'))
  const updateLifts = tokyoLiftArt(section('lifts'))
  platformRoofs(section('platform roofs'))
  const updatePlatformAmenities = platformAmenitiesArt(section('platform amenities & street furniture'))
  const updateRail = railNetwork(section('rail'), false)
  const updateUndergroundRail = undergroundRailNetwork(section('underground rail'))
  const updateSignage = tokyoSignage(section('signage'))
  const updateSkyline = skylineLite(section('skyline'))
  const updateTraffic = tokyoTrafficArt(section('tokyo traffic'))

  return (p: Pos) => {
    updateBrick(0, p)
    updateConcourse(0, p)
    updateGransta(0, p)
    updateGates(0, p)
    updateYaesuDeck(p)
    updateDaimaru(p)
    updateGranTokyoSouth(p)
    updateFirstAve(p)
    updateMarunouchi(p)
    updateKitte(p)
    updateMaruShinMaru(p)
    updateNakadoriOazoForum(p)
    updateTokia(p)
    updateHeritage(p)
    updateMarunouchiSpine(p)
    updateImperialWest(p)
    updateYaesuEast(p)
    updateTorchNorth(p)
    updateTokiwabashi(p)
    updateMetroInterchange(p)
    updateDeepLines(0, p)
    updateLifts(0, p)
    updatePlatformAmenities(p)
    updateRail(0, p)
    updateUndergroundRail(0, p)
    updateSignage(0, p)
    updateSkyline(p)
    updateTraffic(0, p)
  }
}

export const stationTools: StationToolsAdapter = {
  id: 'tokyo',
  assetsDir: 'public/stations/tokyo',
  world: tokyoWorld,
  surveySpots,
  turnTarget: { placeId: 'marunouchiCentralGate', expectedLevel: '1F' },
  bake: bakeTokyo,
  buildOfflineScene: buildTokyoOfflineScene,
}
