import { rampPoint, type Point, type Ramp, type WalkMap } from '../../../core/world.ts'
import soffits from '../generated/soffits.json' with { type: 'json' }
import { CONCOURSE_ZONES, MARUNOUCHI_BUILDING, concourseRamps } from './concourseLayout.ts'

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

// 1F Paid Concourse ceiling under elevated 2F/3F rail viaducts (cut around all 1F -> 2F/3F ramps).
const paid1f = CONCOURSE_ZONES.paid1f
const paid1fRamps = concourseRamps.filter((r) => r.from.y === 0 && r.from.x >= paid1f.x0 && r.from.x <= paid1f.x1)
room(rectOutline(paid1f.x0, paid1f.z0, paid1f.x1, paid1f.z1), 0, 4.5, 6.0, paid1fRamps)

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

// 1F Yaesu GrandRoof white membrane sail canopy.
const gr = CONCOURSE_ZONES.yaesuGrandRoof
room(rectOutline(gr.x0, gr.z0, gr.x1, gr.z1), 0, 11.5, 12.5)
