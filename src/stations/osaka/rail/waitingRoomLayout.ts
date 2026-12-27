import { orientedRect, type Point, type Seat } from '../../../core/world.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import { platforms } from './railProfiles.ts'

// JR's 2F plan puts the room against the north side of 11. The 2022 and
// 2024 views confirm the east slider; the older west frame stays closed.
const y = platforms.find((p) => p.number === 11)!.y
const x0 = -133, x1 = -117.15, z0 = -57.52, z1 = -53.84
const wall = 0.16, height = 3.52
const door = { x: -119.56, z: z1 - wall / 2, width: 1.42, height: 2.36 }
const racks = [
  { x: -118.05, z: -54.29, w: 0.76, d: 0.44, h: 0.85 },
  { x: -120.8, z: -54.36, w: 0.56, d: 0.49, h: 1.16 },
]
const recess = {
  x0: x1, x1: -113.66, z0, z1: -54.7, frame: 0.46,
  counter: -54.88, chargingX: -115.98, phoneX: -114.83,
}
export const waitingRoom11 = { id: 'waitingRoom11', x0, x1, z0, z1, y, wall, height, door, racks, recess }
export const waitingCeiling = {
  outline: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as Point[],
  y, clear: 3.28, top: y + height,
}

// Keep the existing island deck; these are its fittings, not another floor.
export const waitingPlan = floorplan()
const { block, pin } = waitingPlan.at()
const aisle = (z0 + z1) / 2
const west = door.x - door.width / 2, east = door.x + door.width / 2
block(y, (x0 + x1) / 2, z0 + wall / 2, x1 - x0, wall, 0, height)
for (const x of [x0 + wall / 2, x1 - wall / 2]) block(y, x, aisle, wall, z1 - z0, 0, height)
for (const [a, b] of [[x0 + wall, west], [east, x1 - wall]])
  block(y, (a + b) / 2, door.z, b - a, wall, 0, height)
for (const r of racks) block(y, r.x, r.z, r.w, r.d, 0, r.h)

// Approximate chair pitch. Each pair shares a pedestal and the pale table
// between the backs. Leave the two rack bays and the door approach empty.
export const waitingSeats: Seat[] = []
export const waitingPairs: (Site & { seats: Seat[] })[] = []
for (const side of [1, -1]) {
  const yaw = side === 1 ? 0 : Math.PI
  for (let i = 0; i < (side === 1 ? 8 : 7); i++) {
    const site = { x: x0 + 1.26 + 1.63 * i, z: aisle - 1.13 * side, yaw }
    const seats = [-0.43, 0.43].map((u, j) =>
      chair(site, `waitingRoom11:${side}:${i}:${j}`, y, u, 0, 0, 0.47, u, 0.88))
    for (const seat of seats) seat.enclosure = waitingCeiling.outline
    waitingPairs.push({ ...site, seats })
    waitingSeats.push(...seats)
    block(y, site.x, site.z, 1.52, 0.8, 0, 1.12)
  }
}
pin(y, door.x - 2.4, aisle, waitingRoom11.id, 'rail',
  '11 番站台候车室', 'Platform 11 Waiting Room', '11番のりば 待合室',
  '在 11 番站台神户方向一侧，从玻璃墙东端的滑门进入。室内两排座椅相对。',
  'On the Kobe side of Platform 11. The sliding door at the east end of the glass wall leads to two facing rows of seats.',
  {
    arrival: [{ y, x0: x0 + wall, x1: x1 - wall, z0: z0 + wall, z1: z1 - 0.37, exclude: [...waitingPlan.fixtures] }],
    aliases: ['候车室', '待合室', 'waiting room', '11番站台候车室'],
  })

const r = recess
block(y, (r.x0 + r.x1) / 2, (r.z0 + r.counter) / 2, r.x1 - r.x0, r.counter - r.z0, 0, height)
for (const x of [r.x0 + r.frame / 2, r.x1 - r.frame / 2])
  block(y, x, (r.counter + r.z1) / 2, r.frame, r.z1 - r.counter, 0, height)
const front = r.counter + 0.81
const access = (x: number) => [orientedRect(y, x, front, 1.04, 0.95, 0)]
pin(y, r.chargingX, front, 'charging11', 'rail',
  '11 番站台手机充电处', 'Platform 11 Phone Charging', '11番のりば 携帯電話充電器',
  '候车室东侧凹位，绿色公用电话左边的充电设备。',
  'The charging unit is to the left of the green payphone, just east of the waiting room.',
  { arrival: access(r.chargingX), aliases: ['充电', '充電', 'charging'] })
pin(y, r.phoneX, front, 'publicPhone11', 'rail',
  '11 番站台公用电话', 'Platform 11 Public Phone', '11番のりば 公衆電話',
  '候车室东侧凹位，充电设备右边的绿色公用电话。',
  'The green payphone is to the right of the charging unit, just east of the waiting room.',
  { arrival: access(r.phoneX), aliases: ['公话', '公衆電話', 'payphone'] })
