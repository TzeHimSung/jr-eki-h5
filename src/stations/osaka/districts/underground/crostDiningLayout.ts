import { type Rect, type Spawn } from '../../../../core/world.ts'
import type { floorplan } from '../../../../kit/floorplan.ts'
import { customerArea, diningArea, encloseSeats } from '../../station/diningLayout.ts'
import type { Bounds2D, CrostTenantSpec } from './crostLayout.ts'

type Plan = ReturnType<typeof floorplan>
const side = Math.PI / 2
const arr = (y: number, b: Bounds2D): Rect => ({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y })

export function crostDining(plan: Plan, shops: readonly CrostTenantSpec[], y: number, wing: Bounds2D) {
  const g = plan.at()
  const staff: (Spawn & { role: 'food' })[] = []
  const employee = (x: number, z: number, yaw = 0) => staff.push({ x, y, z, yaw, role: 'food' })
  function solid(x0: number, x1: number, z0: number, z1: number, h = 3.51) {
    g.block(y, (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0, h)
    return { x0, x1, z0, z1, y }
  }
  const plates: Rect[] = []
  const floors: Rect[] = []
  function floor(b: Bounds2D) {
    g.floor(y, b.x0, b.z0 - 0.023, b.x1, b.z1 + 0.027, 'subway')
    floors.push(arr(y, b))
  }
  // West of stair 68 the two Japanese restaurants face the main arcade.
  // The bar seats back onto their service kitchens. All four-tops can be
  // reached independently from a clear aisle on each side.
  function diner(n: 13 | 14, entry: number, span: number, back: number) {
    const a = shops.find((s) => s.num === n)!
    const { x0, x1, z0, z1, id } = a
    floor(a)
    const x = (x0 + x1) / 2
    const walls = [
      solid(x0, x0 + 0.203, z0, z1),
      solid(x1 - 0.203, x1, z0, z1),
      solid(x0 + 0.203, x1 - 0.203, z0, z0 + 0.213),
    ]
    const kitchen = solid(x0 + 0.204, x1 - 0.204, z0 + 0.214, back, 1.128)
    const left = solid(x0, entry - span / 2, z1 - 0.358, z1)
    const right = solid(entry + span / 2, x1, z1 - 0.358, z1)
    const floorArea = arr(y, { x0: x0 + 0.201, x1: x1 - 0.201, z0: back, z1: z1 - 0.258 })
    plates.push(floorArea)
    const dining = diningArea(plan, id, y)
    const bar = dining.table(x, back + 0.572, 'counter', n === 13 ? 9 : 12, 0, 1, n === 13 ? 0.683 : 0.641)
    for (const u of [-2.919, 0, 2.919]) {
      const count = n === 13 ? (u === 0 ? 3 : 4) : u > 0 ? 3 : 2
      for (let j = 0; j < count; j++)
        dining.table(x + u, back + 3.562 + j * 2.098, j % 2 === 0 ? 'booth' : 'table', 4)
    }
    encloseSeats(dining.seats, floorArea)
    employee(x + 1.48, back - 0.894)
    employee(x - 1.48, back - 0.894)
    return { a, dining, bar, entry, span, walls, kitchen, left, right, floorArea }
  }
  const ramen = diner(14, -95.063, 2.27, 40.248)
  const grill = diner(13, -81, 2.71, 39.744)
  const cart = solid(-91.6, -89.384, 50.498, 51.241, 1.924)
  const host = solid(-85.57, -83.04, 50.837, 51.24, 1.1)
  function seatStop(
    id: string,
    p: Pick<Spawn, 'x' | 'z'>,
    zh: string,
    en: string,
    jp: string,
    desc: string,
    eng: string,
  ) {
    g.pin(y, p.x, p.z, id, 'mall', zh, en, jp, desc, eng, {
      arrival: [
        customerArea(plan, {
          y,
          x0: p.x - 0.399,
          x1: p.x + 0.399,
          z0: p.z - 0.403,
          z1: p.z + 0.403,
        }),
      ],
    })
  }
  seatStop(
    ramen.a.id + 'Bar',
    ramen.bar.seats[5].stand,
    'あらうま堂 · 拉面吧台',
    'Arauma-do · Ramen Bar',
    'あらうま堂 カウンター席',
    '越过店口的木格窗和桌席，在厨房前的长凳区入座。',
    'The counter stools face the kitchen beyond the lattice windows.',
  )
  seatStop(
    grill.a.id + 'Bar',
    grill.bar.seats[4].stand,
    '五郎っぺ食堂 · 吧台',
    'Goroppe · Counter Seats',
    '五郎っぺ食堂 カウンター席',
    '彩色吊灯下的单人席与铁板餐桌分开。',
    'Single seats below the pendant lights, distinct from the griddle tables.',
  )
  g.pin(
    y,
    ramen.entry,
    49.82,
    ramen.a.id,
    'mall',
    'あらうま堂拉面 · CROST',
    'Arauma-do Ramen · CROST',
    ramen.a.jp + ' 大阪駅桜橋口店',
    '从样品餐车左边走进拉面店，沿桌席通向长吧台。',
    'Enter to the left of the wheeled food display. A long ramen bar lies beyond the tables.',
    {
      arrival: [customerArea(plan, ramen.floorArea)],
      aliases: ['あらうま堂', 'ARAUMA-DO', 'あらうま堂 桜橋口', '拉面', '拉麵'],
    },
  )
  g.pin(
    y,
    grill.entry,
    49.62,
    grill.a.id,
    'mall',
    '五郎っぺ食堂 · CROST 铁板烧',
    'Goroppe Shokudo · CROST',
    grill.a.jp + ' クロスト大阪',
    '樱桥与中央之间的铁板烧店，两侧桌上嵌有铁板，里面靠厨房设有吧台。',
    'Griddle tables flank the entrance to this okonomiyaki restaurant. The kitchen looks onto a counter bar.',
    {
      arrival: [customerArea(plan, grill.floorArea)],
      aliases: ['五郎っぺ食堂', '五郎っぺ', '五郎食堂', '大阪烧', 'Goroppe', 'Okonomiyaki'],
    },
  )

  // The long part of 15 sits north of the stairs, not in the stair well.
  // Its entrance is perpendicular to 13/14 and faces the west landing.
  const a = shops.find((s) => s.num === 15)!
  const { x0, x1, z0, z1, id } = a
  floor(a)
  floor(wing)
  const entry = 46.12,
    span = 2.292
  const walls = [
    solid(x0, x0 + 0.206, z0, z1),
    solid(x0 + 0.206, wing.x1, z0, z0 + 0.204),
    solid(wing.x1 - 0.202, wing.x1, z0, wing.z1),
    solid(wing.x0, wing.x1 - 0.202, wing.z1 - 0.206, wing.z1),
    solid(x0 + 0.206, x1, z1 - 0.206, z1),
  ]
  const left = solid(x1 - 0.269, x1, entry + span / 2, z1)
  const right = solid(x1 - 0.269, x1, wing.z1, entry - span / 2)
  const entrance = {
    id,
    x: x1 - 0.203,
    y,
    z: entry,
    yaw: side,
    width: span,
    height: 2.382,
    stripe: 0x98463b,
    trim: 0x413938,
  }
  const kitchen = solid(x0 + 0.206, -116.531, z0 + 0.205, 40.294, 1.173)
  const kiosk = solid(-116.59, -114.668, 47.394, 48.24, 2.195)
  employee(-117.384, 36.754, side)
  employee(-117.384, 39.102, side)
  const dining = diningArea(plan, id, y)
  const lobby = arr(y, { x0: x0 + 0.205, x1: x1 - 0.269, z0: wing.z1 - 0.207, z1: z1 - 0.204 })
  const hall = arr(y, { x0: x0 + 0.205, x1: wing.x1 - 0.204, z0: z0 + 0.205, z1: wing.z1 - 0.205 })
  const front = dining.table(x0 + 0.812, 45.566, 'counter', 4, side, 1, 0.669)
  encloseSeats(front.seats, lobby)
  seatStop(
    id + 'Counter',
    front.seats[2].stand,
    '麦当劳 · CROST 门厅吧台',
    'McDonald’s · CROST Front Counter Seats',
    'マクドナルド 大阪駅桜橋口店 カウンター席',
    '自助点餐屏旁的四张座椅。',
    'Four counter seats by the order kiosks.',
  )
  for (let i = 0; i < 7; i++) {
    const x = -114.201 + i * 2.522
    for (const [j, z] of [32.539, 34.629, 38.128, 40.194, 42.261].entries()) {
      const table = dining.table(x, z, j === 0 || j === 4 || i % 3 === 0 ? 'booth' : 'table', 4)
      encloseSeats(table.seats, hall)
    }
  }
  plates.push(lobby, hall)
  g.pin(
    y,
    -115.563,
    46.271,
    id + 'Order',
    'mall',
    '麦当劳 · CROST 自助点餐',
    'McDonald’s · CROST Order Kiosks',
    'マクドナルド 大阪駅桜橋口店 セルフオーダー',
    '从樱桥楼梯对面的门进入，左侧有两台点餐屏。',
    'Two order screens on the left just inside the door opposite the Sakurabashi stairs.',
    {
      arrival: [customerArea(plan, { ...lobby, x0: -116.7, x1: -114.65, z0: 45.836, z1: 47.379 })],
      aliases: ['McDonald’s kiosk', '自助点餐机'],
    },
  )
  g.pin(
    y,
    -115.798,
    38.129,
    id + 'Pickup',
    'mall',
    '麦当劳 · CROST 取餐台',
    'McDonald’s · CROST Pickup',
    'マクドナルド 大阪駅桜橋口店 お受け取り',
    '由门内右转，沿墙边走到取餐台。',
    'Turn right after entering. The pickup counter faces the inner dining area.',
    {
      arrival: [customerArea(plan, { ...hall, x0: kitchen.x1, x1: -114.919, z0: 37.462, z1: 38.833 })],
      aliases: ['麦当劳取餐', 'McDonald’s collection'],
    },
  )
  g.pin(
    y,
    -115.607,
    44.794,
    id,
    'mall',
    '麦当劳 · JR 大阪站樱桥口店',
    'McDonald’s · Sakurabashi Gate',
    'マクドナルド 大阪駅桜橋口店',
    '地下楼梯对面的玻璃门。右转通过点餐区，内侧是沿北墙展开的长餐厅。',
    'Glass entrance opposite the staircase. A right turn past the counter leads into the long dining room north of the stairs.',
    {
      arrival: [customerArea(plan, lobby), customerArea(plan, hall)],
      aliases: ['麦当劳', 'マクドナルド', "McDonald's", 'McDonalds', 'CROST McDonalds'],
    },
  )
  const burger = { a, wing, dining, left, right, walls, kitchen, kiosk, entrance, lobby, hall }
  return {
    ramen,
    grill,
    cart,
    host,
    burger,
    staff,
    floors,
    plates,
    seats: [...ramen.dining.seats, ...grill.dining.seats, ...burger.dining.seats],
  }
}
