import { type Ramp, localPoint, orientedRect, type Rect } from '../../../core/world.ts'
import { careSuite } from './centralCareLayout.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { platformAt, platforms } from '../rail/rail.ts'

export const midoWells = floorplan()
const g = midoWells.at()
export type EscalatorBank = Site & {
  id: number
  platform: 3 | 5 | 7 | 9
  ramps: Ramp[]
  halfWidth: number
  length: number
  triple: boolean
}

export const escalatorBanks: EscalatorBank[] = []
for (const no of [9, 7, 5, 3] as const) {
  const island = platforms.find((a) => a.number === no)!
  for (const triple of [true, false]) {
    // The upper plates face the eastern doors of cars 10 and 11 on
    // a twelve-car rapid. The ground entrances sit one flight to the east.
    const x = triple ? 76 : 96,
      X = x - 12
    // The outer wall of 39 runs just north of the Midosuji cross-aisle.
    const bias = no === 7 && !triple ? -0.124 : 0
    const z = platformAt(island, x).z + bias,
      Z = platformAt(island, X).z + bias
    const yaw = Math.atan2(X - x, Z - z),
      length = Math.hypot(X - x, Z - z)
    const halfWidth = triple ? 2.294 : 1.302
    const bank: EscalatorBank = {
      x,
      z,
      yaw,
      length,
      halfWidth,
      triple,
      id: 36 + (9 - no) + (triple ? 0 : 1),
      platform: no,
      ramps: [],
    }
    escalatorBanks.push(bank)
    const site = midoWells.at(bank)
    function run(offset: number, half: number, single = false) {
      site.stairs(0, offset, 0, offset, length, half, single ? true : 'pair')
      const flight = midoWells.ramps.at(-1)!
      flight.platform = no
      // The extra western belt is an evening operating assumption;
      // the near-gate 9/10 bank has two signed descending lanes.
      if (single) flight.direction = -1
      bank.ramps.push(flight)
    }
    if (triple) {
      run(0.795, 1.448)
      run(-1.511, 0.732, true)
    } else if (bank.id === 37) {
      run(-0.642, 0.61, true)
      run(0.642, 0.61, true)
    } else run(0, 1.243)
    // Full-height tiled cheeks and a closed room under the high end
    // of the incline. Keep the public path to the side, never through it.
    for (const d of [-1, 1]) {
      const u = d * (halfWidth + 0.039)
      site.block(0, u, length * 0.5, 0.107, length + 0.087, 0, 5.88)
      site.block(6, u, length * 0.5, 0.107, length + 0.067, 0, 2.421)
    }
    site.block(6, 0, -0.054, halfWidth * 2 + 0.171, 0.149, 0, 2.422)
    site.block(0, 0, 9.235, halfWidth * 2 + 0.042, 5.669, 0, 2.673)
  }
}
export const escalatorOf = new Map(escalatorBanks.flatMap((b) => b.ramps.map((r) => [r, b] as const)))

// The two numbered gaps between banks contain separate vanity halls and
// accessible rooms. Return screens shield the basins from the concourse.
export const amenities = [-25.944, -6.918].map((z, i) => {
  const women = i === 0
  const a = {
    x: 74.217,
    z,
    yaw: Math.PI * 0.5,
    women,
    width: women ? 10.907 : 10.233,
    depth: 10.372,
    opening: women ? 1.197 : -1.117,
    lobby: 2.946,
    span: 2.263,
  }
  const f = midoWells.at(a)
  const id = women ? 'midoWomen' : 'midoMen'
  const side = women ? 1 : -1
  const face = a.width/2
  const split = 0.806
  const outer = face-0.172
  const h=4.018, depth=4.95
  const centre = -side*(face+split)/2
  const [cx,cz]=f.point(centre,0)
  const care = careSuite(midoWells,{
    x:cx,z:cz,y:0,yaw:a.yaw,id,mirror:!women,width:face-split,depth,h,
    finish:'checker',changing:'infant',
    label:women ? ['御堂筋闸内北侧','Inside Midosuji North','御堂筋口改札内 北側'] :
      ['御堂筋闸内南侧','Inside Midosuji South','御堂筋口改札内 南側'],
  })
  const solids:Rect[]=[]
  function panel(u0:number,u1:number,v0:number,v1:number,height=h) {
    const w=u1-u0,d=v1-v0,u=side*(u1+u0)/2,v=(v0+v1)/2
    solids.push(f.block(0,u,v,w,d,0,height))
    return {u,v,w,d,height}
  }
  const entry=side*a.opening
  const left=entry-a.span/2, right=entry+a.span/2
  const walls=[
    panel(-split,left,-depth,0),
    panel(right,outer,-0.23,0),
    panel(outer,face,-a.depth,0),
    panel(-face,-split,-a.depth,-depth),
    panel(-split,left,-a.depth,-depth),
  ]
  const screen=panel(left,right+0.156,-a.lobby-0.26,-a.lobby)
  const cubicles=panel(left,outer,-a.depth,-a.depth+1.81)
  const vanity=panel(outer-0.619,outer,cubicles.v+cubicles.d/2,-4.663,1.08)
  const sideUnit=panel(left,left+0.59,-7.906,-5.06,1.2)
  const pinU=side*(outer+left)/2
  f.pin(0,pinU,-5.65,id+'Restroom','rail',
    '御堂筋闸内 · '+(women?'女洗手间':'男洗手间'),
    'Midosuji Gate Inside · '+(women?"Women's":"Men's")+' Restroom',
    '御堂筋口改札内 '+(women?'女子トイレ':'男子トイレ'),
    (women?'9、10 番与 7、8 番':'7、8 番与 5、6 番')+'扶梯之间，绕过入口挡墙到洗手台。无障碍洗手间另设移门。',
    'The washbasins are behind the privacy screen between the escalators to '+
      (women?'tracks 9/10 and 7/8.':'tracks 7/8 and 5/6.')+' The accessible room has a separate entrance.',
    {arrival:[{...orientedRect(0,...f.point(pinU,-5.9),outer-left,4.93,a.yaw),exclude:solids}],
      aliases:['洗手间','卫生间','トイレ','Toilet','WC']})
  const [x1, z1] = localPoint(a.x, z, a.yaw, a.opening, 0.975)
  g.lane(0, x1, z1, 79.811, z1, 2)
  return {...a,care,walls,screen,cubicles,vanity,sideUnit,h,side}
})

g.pin(
  0,
  79.71,
  -11.775,
  'midoPlatforms',
  'rail',
  '御堂筋口·站台换乘厅',
  'Midosuji Transfer Hall',
  '御堂筋口 改札内 3–10番のりば',
  '御堂筋口内两排扶梯之间的通道。东侧两条、西侧三条扶梯通往各座 3 至 10 番站台。9、10 番靠近闸机的两条只下行，请走西排上楼。前往 1、2 或 11 番时要经过夹层。',
  'Between the two rows of escalators inside Midosuji Gate. Each island for tracks 3–10 has two belts on the east and three on the west. For 9 and 10, board on the west. Use the mezzanines for 1, 2 and 11.',
)
export const transferHall = midoWells.pins.at(-1)!
