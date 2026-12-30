import { onRamp, orientedRect, rampPoint, rampY, type Pos, type Ramp } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import type { SurveySpot } from '../surveySpots.ts'
import { umekitaFrame } from './jrGateLayout.ts'

export const umekitaExitPlan = floorplan()
const world = umekitaExitPlan.at()
const hall = umekitaExitPlan.at(umekitaFrame)

// Exit 1 already follows OSM w1155831602. Keep both belt directions
// and the central flight. Exit 2 branches left BEFORE Grand Green's
// separate escalator. Leave the w1313936500 to w1314528008 surface
// walk north of the well and the u=13.06 tactile strip east of the foot.
const one = world.stairs(-6, -173, -159, -158.2, -169.2, 2.82, true)
const branch = -17.76
const two = hall.stairs(-6, 12.05, branch, 2.25, branch, 1.54)
two.landings = { count: 1, length: 0.96 }

function exit(r: Ramp, no: 1 | 2, code: string) {
  const yaw = Math.atan2(r.dx, r.dz)
  const first = no === 1
  const name = '梅北地下口 ' + no + ' 号出口'
  const jp = 'うめきた地下口 出口' + no
  const en = 'Umekita Exit ' + no
  const id = 'umekitaExit' + no
  const lower = rampPoint(r, first ? -0.799 : -0.535),
    upper = rampPoint(r, r.length + 1.23)
  const width = 2 * r.w - 0.51
  const aliases = [code, 'うめきた地下出口 ' + no, '梅北 ' + no + ' 号口']
  world.pin(
    -6,
    lower.x,
    lower.z,
    id,
    'rail',
    name + ' · B1',
    en + ' · B1',
    jp + ' B1',
    first
      ? '出闸后右前方，步梯和扶梯通往梅北 Green Place 地面。'
      : '出闸左转，在地下连廊左侧上楼。前往 Grand Green 大阪南馆可继续走地下通道。',
    first
      ? 'Ahead to the right outside the gates. The stairs and escalators lead up to Umekita Green Place.'
      : 'Turn left outside the gates. The stairs are on the left; continue on B1 for Grand Green Osaka South.',
    { aliases, arrival: [orientedRect(-6, lower.x, lower.z, width, 0.678, yaw)] },
  )
  const basement = umekitaExitPlan.pins.at(-1)!
  world.pin(
    0,
    upper.x,
    upper.z,
    id + 'Street',
    'rail',
    name + ' · 地面',
    en + ' · Street',
    jp + ' 地上',
    first
      ? '梅北 Green Place 中庭下方，扶梯和步梯连接地下检票厅。'
      : '梅北 Green Place 北侧廊下的步梯，通往地下检票厅与南馆连廊。',
    first
      ? 'Stairs and escalators beneath Umekita Green Place link the plaza to the public ticket hall.'
      : 'The north-side stairs at Umekita Green Place descend to the public ticket hall and underground link.',
    { aliases: [...aliases, 'Green Place ' + no], arrival: [orientedRect(0, upper.x, upper.z, width, 1.536, yaw)] },
  )
  const street = umekitaExitPlan.pins.at(-1)!
  return { r, no, code, yaw, basement, street }
}

export const umekitaExits = [exit(one, 1, '12-4'), exit(two, 2, '12-1')]

// Between floors the nearest address can be a bus stand or a park. Use
// the actual flight and elevation instead; never capture a walk below it.
export function streetExitOnFlight(p: Pos) {
  if (p.y <= -6 || p.y >= 0) return
  for (const a of umekitaExits) {
    if (!onRamp(a.r, p.x, p.z) || Math.abs(rampY(a.r, p.x, p.z) - p.y) > 0.145) continue
    return p.y < -3 ? a.basement : a.street
  }
}

function view(
  id: string,
  u: number,
  y: number,
  v: number,
  U: number,
  V: number,
  pitch: number,
  distance: number,
): SurveySpot {
  const [x, z] = hall.point(u, v)
  return ['umekita-exit-' + id, x, y, z, ...hall.point(U, V), pitch, distance]
}
export const umekitaExitViews: readonly SurveySpot[] = [
  view('b1-gates-unpaid', 3, -6, 1, 11, 6, -0.18, 2.2),
  view('b1-one-approach', 3.42, -6, 8.5, 6, 14.1, -0.09, 1.66),
  view('b1-one-steps', 3.49, -6, 14.12, 10, 14.2, -0.25, 1.93),
  view('1f-one-lip', 25.83, 0, 14.94, 19.2, 13.3, 0.271, 2.47),
  view('b1-two-turn', 12.97, -6, -10.05, 13.73, -17.95, -0.083, 2.19),
  view('b1-two-approach', 16.9, -6, branch, 10.55, branch, -0.11, 1.54),
  view('b1-two-branch', 16.15, -6, -15.72, 14.91, -23.77, -0.04, 2.19),
  view('b1-ggo-return', 13.67, -6, -27.12, 15.22, -18.55, -0.039, 1.9),
  view('1f-two-upper', 0.71, 0, branch, 5.32, branch, 0.294, 2.12),
  view('1f-two-corner', 3.57, 0, -13.07, 5.59, branch, -0.016, 2.71),
]
