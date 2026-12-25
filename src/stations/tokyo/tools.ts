import type { BakeIO, OfflineSceneContext, StationToolsAdapter } from '../../core/station.ts'
import { wallBounds, type Area, type Pos, type Surface } from '../../core/world.ts'
import { exposedEdges, floorLookup } from '../../kit/edges.ts'
import { areas, fixtures, gates, levels, lifts, obstacles, ramps } from './layout.ts'
import { platforms } from './rail/railProfiles.ts'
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
  io.writeGeneratedJson('generated/soffits.json', pc.difference(union(b1Ceiling), ...b1StairWells))

  const pavingAt = floorLookup(surfaces, levels)
  const surfaceAt = (x: number, y: number, z: number) => pavingAt(levels.indexOf(y), x, z)
  const edges = exposedEdges(surfaces, ramps, surfaceAt, 'panels', [-6])
  const galleryRims = exposedEdges(surfaces, ramps, surfaceAt, 'rims', [-6])
  const kerbs = exposedEdges(surfaces, ramps, surfaceAt, 'street', [-6])
  const landings = landingEdges(ramps, surfaceAt)
  const borders = [
    ...edges,
    ...galleryRims,
    ...kerbs,
    ...landings.top,
    ...platformEdges(platforms, ramps),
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

// Offline geometry audit scene; 3D brick/concourse/rail/lift builders plug directly into this hook.
async function buildTokyoOfflineScene(_ctx: OfflineSceneContext): Promise<(p: Pos) => void> {
  return () => {}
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
