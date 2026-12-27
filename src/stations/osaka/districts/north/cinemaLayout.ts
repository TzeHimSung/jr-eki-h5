import { footprint, localPoint, type Spawn } from '../../../../core/world.ts'
import { floorplan } from '../../../../kit/floorplan.ts'
import { atriumBank } from '../../lifts/atriumLiftLayout.ts'
import type { Stand } from '../interiors/interiorLayout.ts'

export const cinemaPlan = floorplan()
export const cinemaSite = { x: 3.4, z: -86.4, yaw: Math.PI }
export const cinemaStaff: (Spawn & { role: 'food' | 'retail' })[] = []
const a = cinemaPlan.at(cinemaSite),
  side = Math.PI / 2

// The origin is the middle of the public doorway. Looking in, the 11F
// facility guide puts tickets, food and merchandise on the left in that order.
// The station cuts its own escalator opening through this single carpet.
a.floor(45, -17, -29.4, 17, 0, 'cinema')
function stand(x: number, z: number, w: number, d: number, yaw = 0): Stand {
  a.block(45, x, z, w, d, yaw)
  return { x, z, w, d, yaw }
}
function drum(x: number, z: number, diameter: number): Stand {
  cinemaPlan.fixtures.push(
    footprint(
      45,
      Array.from({ length: 16 }, (_, i) => {
        const angle = (i * Math.PI) / 8
        return a.point(x + (diameter / 2) * Math.cos(angle), z + (diameter / 2) * Math.sin(angle))
      }),
    ),
  )
  return { x, z, w: diameter, d: diameter, yaw: 0 }
}

export const facades = [-1, 1].map((s) => stand(s * 10.8, -0.2, 12.4, 0.4))
export const walls = [
  stand(-16.9, -14.8, 28.8, 0.2, side),
  stand(16.9, -14.8, 28.8, 0.2, -side),
  stand(0, -29.3, 34, 0.2),
]
// The east-facing North Central bank is distinct from the south wall shuttle.
// Its north end opens onto the red carpet; the other end is a service wall.
// Fit the two counters and their queues on the public side of that same core.
const shaftX = cinemaSite.x - atriumBank.x,
  shaftZ = cinemaSite.z - atriumBank.z,
  back = shaftX + atriumBank.depth / 2,
  face = shaftX - atriumBank.depth / 2,
  eastWall = walls[0].x + walls[0].d / 2
export const atriumHall = {
  x: (eastWall + face) / 2,
  z: shaftZ,
  w: face - eastWall,
  d: atriumBank.width,
  yaw: 0,
}
a.block(45, shaftX, shaftZ, atriumBank.depth, atriumBank.width, 0, 4.8)
const counterDepth = 3.8
export const tickets = stand(back + counterDepth / 2, -8.2, 9, counterDepth, side)
export const snacks = stand(back + counterDepth / 2, -17.32, 9.2, counterDepth, side)
const hallNorth = shaftZ + atriumHall.d / 2,
  hallSouth = shaftZ - atriumHall.d / 2,
  ticketEnd = tickets.z + tickets.w / 2,
  snackEnd = snacks.z - snacks.w / 2
export const serviceWalls = [
  stand(shaftX, (ticketEnd + hallNorth) / 2, atriumBank.depth, ticketEnd - hallNorth),
  stand((back + eastWall) / 2, (hallSouth + snackEnd) / 2, back - eastWall, hallSouth - snackEnd),
]
export const columns = [drum(-5.68, -2.68, 1.84), drum(-4.75, -13.4, 1.28), drum(10.75, -12.08, 1.28)]
export const goods = stand(-11.05, -27.4, 11.5, 3.6)
export const queues = [-2.55, -3.85, -5.15].map((x) => stand(x, -8.5, 3.9, 0.34, side))
export const ordering = stand(-3.75, -17.4, 3.54, 0.84, side)
export const collection = stand(16.22, -4.7, 6.4, 1.16, -side)
export const drinkBar = stand(15.96, -19.69, 7.7, 1.68, -side)
export const shelves = [
  stand(-14.44, -23.41, 3.27, 0.84),
  stand(-8.91, -23.41, 3.27, 0.84),
  stand(10.47, -6.19, 3.98, 0.92, -side),
]
export const seats = [
  drum(10.75, -10.78, 1.25),
  drum(9.45, -12.08, 1.25),
  drum(10.75, -13.38, 1.25),
  drum(12.05, -12.08, 1.25),
  drum(9.8, -18.63, 1.53),
  drum(11.41, -18.63, 1.53),
]
export const admission = stand(0.5, -27.4, 11.6, 3.6)
export const lifts = stand(11.55, -28.58, 10.5, 1.24)

function behind(f: Stand, u: number, role: 'food' | 'retail') {
  const [x, z] = a.point(...localPoint(f.x, f.z, f.yaw, u, 0.38))
  cinemaStaff.push({ x, z, y: 45, yaw: cinemaSite.yaw + f.yaw, role })
}
behind(tickets, 2.55, 'retail')
for (const u of [-3.89, 0.08, 3.89]) behind(snacks, u, 'food')
behind(goods, -1.38, 'retail')
behind(admission, 0, 'retail')

a.lane(45, -1.46, -1.42, -1.46, -23.79, 4)
a.lane(45, 6.84, -22.62, 6.84, -3.56, 3)
a.lane(45, -3.9, -2.99, 14.55, -2.99, 3)
a.pin(
  45,
  -3.12,
  -12.48,
  'cinema',
  'mall',
  '大阪站城电影院',
  'Osaka Station City Cinema',
  '大阪ステーションシティシネマ',
  '北门大厦11楼。大厅左侧依次是售票处、餐饮柜台和周边商店。检票口后方通往12个影厅。',
  'North Gate Building, 11F. Tickets, concessions and the shop line the left side of the lobby. The 12 screens are beyond ticket control.',
)
