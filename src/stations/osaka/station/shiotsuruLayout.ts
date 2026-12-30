import { orientedRect, type Seat } from '../../../core/world.ts'
import type { floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'
import { encloseSeats } from './diningLayout.ts'
import { shiotsuruStep as step } from './jrMezzanine.ts'
import type { ShopSite } from './concourseShop.ts'

export function shiotsuruLayout(plan: ReturnType<typeof floorplan>, site: ShopSite) {
  const local = plan.at(site),
    y = 3 + step.height,
    half = site.width / 2
  // Collision belongs to the M2 slab. Feet, stand points, staff and
  // arrivals use the raised finished floor beyond both short flights.
  const solid = (x: number, z: number, w: number, d: number, h: number) => {
    local.block(3, x, z, w, d, 0, h + step.height)
    return { x, z, w, d, h }
  }
  const seats: Seat[] = []
  const doors = [-1, 1].map((s) => ({ x: s * 1.974, w: 1.674 }))
  const kitchen = solid(0, -5.384, 2.244, 3.368, 2.211)
  const samples = solid(0, -0.569, 2.273, 1.138, 1.1)
  const outer = solid(0, -site.depth + 0.093, site.width, 0.186, 2.211)
  const bars = [],
    booths = []
  for (const sign of [-1, 1]) {
    const edge = doors[1].x + doors[1].w / 2
    solid((sign * (half + edge)) / 2, -0.298, half - edge, 0.596, 2.211)
    solid(sign * (half - 0.099), -site.depth / 2, 0.198, site.depth, 2.211)
    for (const wall of [true, false]) {
      const x = sign * (wall ? 3.304 : 0.563),
        z = wall ? -2.648 : -2.419
      const count = wall ? 6 : sign < 0 ? 4 : 3,
        length = wall ? 3.908 : 2.542
      const back = sign * (wall ? -1 : 1)
      bars.push({ ...solid(x, z, 1.119, length, 0.871), yaw: (back * Math.PI) / 2, count })
      for (let i = 0; i < count; i++) {
        const v = z + length * ((i + 0.5) / count - 0.5)
        const seat = chair(
          site,
          'shiotsuru:bar:' + bars.length + ':' + i,
          y,
          x + back * 0.277,
          v,
          (-back * Math.PI) / 2,
          0.512,
          x + back * 1.096,
          v,
        )
        seat.sidestep = 0.311
        seats.push(seat)
      }
    }
    const x = sign * 3.072,
      z = -5.747
    const booth = solid(x, z, 1.489, 1.933, 1.076)
    booths.push(booth)
    for (const row of [-1, 1])
      for (const outer of [false, true]) {
        const v = z + row * 0.64
        // The end of the narrow aisle projects onto one navmesh line.
        // Stagger the two approaches along it as well as across it.
        const seat = chair(
          site,
          'shiotsuru:booth:' + sign + ':' + row + ':' + Number(outer),
          y,
          x + sign * (outer ? 0.061 : -0.49),
          v,
          row > 0 ? Math.PI : 0,
          0.47,
          sign * (outer ? 1.827 : 1.632),
          z + row * (outer ? 0.654 : 0.243),
        )
        seat.sidestep = 0.14
        seats.push(seat)
      }
  }
  const zone = (x: number, z: number, w: number, d: number) => orientedRect(y, site.x + x, site.z + z, w, d, 0)
  encloseSeats(seats, zone(0, -site.depth / 2, site.width - 0.386, site.depth - 0.275))
  const seatStop = (
    id: string,
    index: number,
    z: number,
    d: number,
    title: [string, string, string],
    info: [string, string],
  ) => {
    const stand = seats[index].stand
    plan.at().pin(y, stand.x, stand.z, id, 'mall', ...title, ...info, {
      arrival: [-1, 1].map((s) => zone(s * 1.929, z, 1.57, d)),
    })
  }
  seatStop(
    'shiotsuruStools',
    3,
    -2.917,
    3.296,
    ['しおつる · 吧台圆凳', 'Shiotsuru · Bar Stools', 'しおつる カウンター席'],
    ['酒场中间的白色圆凳，沿木吧台排列。', 'White stools line the wooden counters.'],
  )
  seatStop(
    'shiotsuruBooth',
    12,
    -5.789,
    1.937,
    ['しおつる · 里侧卡座', 'Shiotsuru · Rear Booths', 'しおつる ボックス席'],
    ['后侧的两张长桌，各有两排软座。', 'The two tables at the back have facing benches.'],
  )
  local.pin(
    y,
    -1.972,
    -0.921,
    'shiotsuru',
    'mall',
    '麺亭しおつる · 晚间酒场',
    'Shiotsuru · Evening Izakaya',
    '麺亭しおつる JR大阪駅 酒場',
    '夹层横廊的面馆，傍晚改作居酒屋。餐样柜两侧各有短阶入口。',
    'This noodle shop doubles as an izakaya in the evening. Short steps flank the food sample display.',
    {
      arrival: doors.map((a) => zone(a.x, -0.921, a.w - 0.013, 0.677)),
      aliases: ['酒场', '居酒屋', 'しおつる酒場', '麺亭 しおつる', 'Soba', 'Shiotsuru'],
    },
  )
  return {
    site,
    doors,
    seats,
    kitchen,
    samples,
    outer,
    bars,
    booths,
    staff: { x: site.x, y, z: site.z - 4.81, yaw: 0, role: 'food' as const },
  }
}
