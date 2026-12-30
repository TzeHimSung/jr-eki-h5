import { floorplan } from '../../../kit/floorplan.ts'
import { orientedRect, type Seat } from '../../../core/world.ts'
import { chair } from '../../../kit/seating.ts'

// Pure-Node layout & collision specification for the 2026 Nomura renovation of
// 5F Toki-no-Hiroba (y = 18), its 15 m Bar del Sole south terrace extension,
// north oval LUCUA / LUCUA 1100 entries, and the walkable south promenade
// extending cleanly to z = 62 (Daimaru Umeda 6F / LUCUA SOUTH boundary).
// ZERO Three.js / core/art.ts imports so tools/bake.mjs loads this directly.

export const TOKI_Y = 18
export const TURF_TOP_Y = 18.028

export type TurfZone = {
  readonly id: string
  readonly x0: number
  readonly x1: number
  readonly z0: number
  readonly z1: number
  readonly kind: 'lounge' | 'cafe'
}

export const turfZones: readonly TurfZone[] = [
  // West artificial turf lounges (east of x = -10.4 lamp row; >= 4.4 m central & cross aisles)
  { id: 'westNorth', x0: -9.8, x1: -2.0, z0: -18.6, z1: -2.2, kind: 'lounge' },
  { id: 'westSouth', x0: -9.8, x1: -2.0, z0: 2.2, z1: 18.6, kind: 'lounge' },
  { id: 'southWest', x0: -9.8, x1: -3.2, z0: 22.4, z1: 32.0, kind: 'lounge' },
  // East-center & south-east artificial turf lounges flanking the central stone spine
  { id: 'midEast', x0: 2.4, x1: 9.8, z0: 2.2, z1: 18.6, kind: 'lounge' },
  { id: 'southEast', x0: 2.4, x1: 9.8, z0: 22.4, z1: 32.0, kind: 'lounge' },
  // The winter terrace extends to the west counter, not just the table tops.
  { id: 'cafeTerrace', x0: 2.65, x1: 15.1, z0: -18.6, z1: -3.8, kind: 'cafe' },
] as const

export type SculptSeat = {
  readonly kind: 'redDome' | 'yellowArch' | 'blueWave'
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly matR: number
  readonly w: number
  readonly d: number
  readonly h: number
}

// 2026 Nomura sculptural glossy seats on the west-north turf lawn
// (all kept >= 0.85 m east of the x = -9.0 crowd lane).
export const sculptSeats: readonly SculptSeat[] = [
  { kind: 'redDome', x: -4.4, z: -13.8, yaw: 0.42, matR: 1.24, w: 1.94, d: 1.94, h: 0.72 },
  { kind: 'yellowArch', x: -7.1, z: -9.4, yaw: -0.24, matR: 1.22, w: 1.94, d: 1.34, h: 1.1 },
  { kind: 'blueWave', x: -6.7, z: -15.4, yaw: 0.3, matR: 1.14, w: 1.88, d: 1.12, h: 0.68 },
] as const

export type NomuraBench = {
  readonly x: number
  readonly z: number
  readonly yaw: number
  readonly w: number
  readonly d: number
  readonly onTurf: boolean
}

// Low natural cedar/oak plank benches on chunky timber legs.
// West benches stay >= 1.0 m east of x = -9.0; east benches sit at x = 6.0
// (2.0 m clear of both x = 4.0 and x = 8.0 crowd lanes).
export const nomuraBenches: readonly NomuraBench[] = [
  // West-north lawn south seating cluster
  { x: -7.0, z: -4.6, yaw: 0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.1, z: -4.8, yaw: -0.06, w: 1.88, d: 0.54, onTurf: true },
  { x: -5.5, z: -6.4, yaw: 0, w: 1.14, d: 0.54, onTurf: true },
  // West-south lawn seating pairs
  { x: -7.0, z: 5.2, yaw: 0.05, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.0, z: 5.7, yaw: -0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -6.9, z: 10.4, yaw: -0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.1, z: 10.9, yaw: 0.06, w: 1.16, d: 0.54, onTurf: true },
  { x: -7.0, z: 15.4, yaw: 0.05, w: 1.88, d: 0.54, onTurf: true },
  { x: -4.0, z: 15.0, yaw: -0.05, w: 1.88, d: 0.54, onTurf: true },
  // South-west lawn (flanking Silver Clock on west)
  { x: -7.0, z: 25.4, yaw: 0.04, w: 1.88, d: 0.54, onTurf: true },
  { x: -6.5, z: 29.4, yaw: -0.05, w: 1.88, d: 0.54, onTurf: true },
  // Mid-east lawn (strictly centered at x = 6.0 between x = 4 & x = 8 lanes)
  { x: 6.0, z: 5.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  { x: 6.0, z: 10.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  { x: 6.0, z: 15.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  // South-east lawn (flanking Silver Clock on east, x = 6.0 clear of lanes)
  { x: 6.0, z: 25.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
  { x: 6.0, z: 29.6, yaw: Math.PI / 2, w: 1.88, d: 0.54, onTurf: true },
] as const

export type LampPlanter = {
  readonly x: number
  readonly z: number
  readonly r: number
}

// Vertical cedar-slat cylindrical shrub planters wrapping lamp posts along turf edges.
export const lampPlanters: readonly LampPlanter[] = [
  // West lamp row (x = -10.4; east edge -9.92 clears x = -9.0 crowd lane by 0.92 m)
  ...[-15, -9, -3, 3, 9, 15, 21, 27].map((z) => ({ x: -10.4, z, r: 0.48 })),
  // East lamp row south of Bar del Sole terrace (x = +10.4)
  ...[3, 9, 15, 21, 27].map((z) => ({ x: 10.4, z, r: 0.48 })),
] as const

export type UsageABoard = {
  readonly x: number
  readonly z: number
  readonly yaw: number
}

// Black-framed green "広場のご利用について" A-boards at turf edges.
export const usageABoards: readonly UsageABoard[] = [
  { x: -2.55, z: -18.0, yaw: 0.36 },
  { x: -2.55, z: 2.8, yaw: 0.24 },
  { x: 2.95, z: 23.0, yaw: -0.34 },
] as const

export type CafeTable = {
  readonly x: number
  readonly z: number
  readonly winterDraped: boolean
}

// The OSC plan shows square tables and a counter along the west rail.
// The December piano takes the south-east bay. Maintain a cross-aisle
// between the warm skirted tables and the uncovered ones.
export const cafeTables: readonly CafeTable[] = [-17.324,-15.112,-12.9,-9.43,-7.19,-4.95].flatMap((z,i)=>
  [6.157,9.535,12.614].slice(0,i===5?2:3).map(x=>({x,z,winterDraped:i<3})))
export const terraceRail = [
  {x:3.282,z:-16.475,count:4},
  {x:3.282,z:-11.633,count:3},
  {x:3.282,z:-6.846,count:5},
]
export const grandPiano = { x:13.63, z:-5.127, yaw:-Math.PI/2, width:1.6, depth:2.092 }
export const pianoBench = { x:12.174, z:grandPiano.z, yaw:Math.PI/2, width:0.868, d:0.514 }
export const kiosk = { x:14.726, z:-24, w:3.882, d:9.796, h:5.08 }
export const delSoleClerk = { x:kiosk.x-0.19, y:TOKI_Y, z:kiosk.z-0.71, yaw:-Math.PI/2, role:'food' as const }

export type OlivePlanter = {
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
  readonly winterTree?: boolean
}

export const cafeOlivePlanters: readonly OlivePlanter[] = [
  { x: 2.85, z:-18.345, w:0.503, d:0.512 },
  { x: 2.85, z:-13.877, w:0.528, d:0.522 },
  { x: 2.85, z:-9.764, w:0.509, d:0.522 },
  { x: 2.85, z:-4.257, w:0.572, d:0.572 },
  { x:14.974,z:-18.264, w:0.54,d:0.54 },
  { x:14.932,z:-12.278, w:0.43,d:0.54 },
  { x:16.549,z:-5.54,w:0.52,d:0.54 },
  { x:11.684,z:-18.714,w:0.611,d:0.621,winterTree:true },
] as const

export type BarrierSegment = {
  readonly x: number
  readonly z: number
  readonly w: number
  readonly d: number
}

// Two entrances to the south, and an opening on the track side.
export const cafeBarriers: readonly BarrierSegment[] = [
  {x:2.666,z:-11.2,w:0.115,d:14.61},
  {x:3.205,z:-3.84,w:1.052,d:0.14},
  {x:7.593,z:-3.84,w:3.73,d:0.14},
  {x:13.69,z:-3.84,w:2.75,d:0.14},
  {x:15.06,z:-15.42,w:0.14,d:6.19},
  {x:15.06,z:-4.9,w:0.14,d:1.987},
] as const

export type WestPosterBox = {
  readonly z: number
  readonly titleJp: string
  readonly titleEn: string
  readonly sub: string
  readonly palette: readonly [string, string, string]
}

// Illuminated poster lightboxes inside the west perimeter railing (nomura_2026_05),
// placed cleanly between existing planter-benches (z = 7 & z = 30).
export const westPosterBoxes: readonly WestPosterBox[] = [
  {
    z: 13.5,
    titleJp: 'トワイライトファンタジー',
    titleEn: 'TWILIGHT FANTASY 2026',
    sub: '11.11 – 12.25  ·  17:00 – 23:00',
    palette: ['#1d1836', '#4a2456', '#ffd984'],
  },
  {
    z: 17.8,
    titleJp: '時空の広場 リニューアル',
    titleEn: 'TOKI-NO-HIROBA PLAZA',
    sub: 'OSAKA STATION CITY  5F',
    palette: ['#183829', '#2b5e38', '#f0e2a8'],
  },
  {
    z: 22.1,
    titleJp: 'ルクア サウス 2026',
    titleEn: 'LUCUA SOUTH  ·  DAIMARU',
    sub: 'SOUTH GATE BUILDING  6F – 16F',
    palette: ['#2c1c28', '#8a3522', '#ffbe70'],
  },
  {
    z: 35.4,
    titleJp: '大阪ステーションシティ',
    titleEn: 'WINTER ILLUMINATION',
    sub: 'NORTH GATE  ·  SOUTH GATE',
    palette: ['#1b233d', '#3a346e', '#d6b8ff'],
  },
] as const

// North Toki-no-Hiroba portal arch posts (cleanly clear of x = +-4.06 navy 5F escalator badges)
export const northPortalPosts: readonly [number, number][] = [
  [-5.05, -41.2],
  [5.05, -41.2],
] as const

// Structural columns under the 5F south canopy (matching stationFronts.ts x = +-2, +-14, z = 46.42)
export const southCanopyColumns: readonly [number, number][] = [
  [-14, 46.42],
  [-2, 46.42],
  [2, 46.42],
  [14, 46.42],
] as const

// South Daimaru 6F entrance floor directory totem (right of central 6F portal, nomura_2026_03)
export const southDirectoryStand = { x: 5.4, z: 59.8, w: 0.78, d: 0.42, h: 1.92 } as const

// 5F North Oval Apron illuminated glass shopfront entries for LUCUA 1100 5F (west) & LUCUA 5F (east)
export const northShopfrontEntries = {
  west: { x: -25.88, z: -59.0, w: 8.0, h: 3.85, brand: 'LUCUA 1100', floor: '5F' },
  east: { x: 18.88, z: -58.5, w: 8.0, h: 3.85, brand: 'LUCUA', floor: '5F' },
} as const

// Exact 5.0 m walk-through doorway Z intervals inside the 8.0 m 5F north shopfront frames
export const northShopfrontOpenings = {
  west: { x: -25.88, z0: -61.5, z1: -56.5 },
  east: { x: 18.88, z0: -61.0, z1: -56.0 },
} as const

// 3F->5F south-west escalator well cutout on 5F south promenade (matches stationFronts.ts slab)
export const southEscalatorWell = { x0: -9.53, x1: -2.46, z0: 42.0, z1: 54.25 } as const

export const tokiPlazaPlan = floorplan()
const g = tokiPlazaPlan.at()

// Geometry is not an identifier: lanterns are the same width as the
// piano bench, and table footprints match the hourglass post bases.
export const tokiPlanterBenches=[-16.4,16.4].flatMap(x=>[-34,-8,7,30].map(z=>({x,z})))
export const hourglassPosts=[-13.5,-4.5,4.5,13.5].map(x=>({x,z:37.5}))
const lampRow=Array.from({length:12},(_,i)=>i*6-33)
export const plazaLamps=[
  ...lampRow.map(z=>({x:-10.4,z})),
  ...lampRow.filter(z=>z===-33||z>=-3).map(z=>({x:10.4,z})),
  {x:15.105,z:-15}, {x:16.42,z:-10.611},
]
for(const p of tokiPlanterBenches)g.block(18,p.x,p.z,2,4,0,0.87)
for(const p of hourglassPosts)g.block(18,p.x,p.z,1.35,1.35,0,5.26)
for(const p of plazaLamps)g.block(18,p.x,p.z,0.52,0.52,0,3.21)

// 1. Walkable 5F south promenade extending cleanly to z = 62 (Daimaru 6F / South Gate boundary),
//    leaving the exact cutout for the west 3F->5F escalator well (x in [-9.53, -2.46], z in [42, 54.25]).
g.floor(TOKI_Y, -18.15, 41.5, southEscalatorWell.x0, 62.0, 'plaza')
g.floor(TOKI_Y, southEscalatorWell.x1, 41.5, 18.15, 62.0, 'plaza')
g.floor(TOKI_Y, southEscalatorWell.x0, southEscalatorWell.z1, southEscalatorWell.x1, 62.0, 'plaza')

// South promenade crowd lanes strolling through the 4 LED hourglass columns toward Daimaru 6F
g.lane(TOKI_Y, 4.0, 36.0, 4.0, 58.2, 6)
g.lane(TOKI_Y, -13.5, 42.5, -13.5, 58.0, 3)
g.lane(TOKI_Y, -12.0, 58.2, 10.0, 58.2, 4)

// 2. Concentric collision box for the upgraded 2026 tiered cedar octagonal Silver Clock pedestal
g.block(TOKI_Y, 0, 24, 3.96, 3.96, 0, 1.8)

// 3. Sculptural Nomura seating collision blocks
for (const s of sculptSeats) {
  g.block(TOKI_Y, s.x, s.z, s.w, s.d, s.yaw, s.h)
}

// 4. Low cedar/oak plank benches
for (const b of nomuraBenches) {
  g.block(TOKI_Y, b.x, b.z, b.w, b.d, b.yaw, 0.46)
}

// 5. Vertical cedar-slat cylindrical lamp planters
for (const p of lampPlanters) {
  g.block(TOKI_Y, p.x, p.z, p.r * 2 + 0.08, p.r * 2 + 0.08, 0, 1.15)
}

// 6. Green "広場のご利用について" A-boards
for (const a of usageABoards) {
  g.block(TOKI_Y, a.x, a.z, 0.68, 0.56, a.yaw, 1.2)
}

// The kiosk is staff-only; the counter is approached from the open west face.
export const tokiSeats:Seat[]=[]
const pi=Math.PI
function destination(x:number,z:number,id:string,zh:string,en:string,jp:string,cnInfo:string,enInfo:string,
  aliases:string[]=[],w=0.56,d=0.56){
  g.pin(TOKI_Y,x,z,id,'view',zh,en,jp,cnInfo,enInfo,
    {arrival:[orientedRect(TOKI_Y,x,z,w,d,0)],aliases})
}
destination(0,-20.873,'tokiGold','时空广场 · 金钟','Toki Plaza · Golden Clock','時空の広場 金の時計',
  '时空广场北端的金色车站钟，西侧通往北楼。','The golden meeting clock at the north end of the plaza.',
  ['金钟','Gold Clock'],2.37,1.83)
destination(0,20.828,'tokiSilver','时空广场 · 银钟','Toki Plaza · Silver Clock','時空の広場 銀の時計',
  '南端银钟的木质基座旁，前方是南门大厦。','Cedar pedestal at the south meeting clock, towards South Gate.',
  ['银钟'],2.37,1.528)
for(const [i,b] of nomuraBenches.entries()) {
  const count=b.w>1.5?3:2
  for(let j=0;j<count;j++){
    const u=(j-(count-1)/2)*(b.w-0.05)/count
    const s=chair(b,'toki:cedar:'+i+':'+j,TOKI_Y,u,0,0,0.452,u,0.865)
    tokiSeats.push(s)
    if(i===4&&j===1)destination(s.stand.x,s.stand.z,'tokiLawn','时空广场 · 草坪木凳',
      'Toki Plaza · Lawn Bench','時空の広場 芝生ベンチ','银钟北侧的木质长椅。','Timber lawn bench north of the Silver Clock.',
      ['长椅','Bench','休憩'])
  }
}
for(const s of sculptSeats) {
  const red=s.kind==='redDome',arch=s.kind==='yellowArch'
  // The arch is a low tunnel; the usable perch is on its outside shoulder.
  const v=red?0.109:arch?0.373:0.093
  const u=arch?0:0.07
  const seat=chair(s,'toki:'+s.kind,TOKI_Y,u,v,0,red?0.454:arch?1.115:0.572,u,s.d/2+0.485)
  tokiSeats.push(seat)
  if(red) destination(seat.stand.x,seat.stand.z,'tokiSculpt','时空广场 · 彩色座椅','Toki Plaza · Sculptural Seats',
    '時空の広場 カラーベンチ','北侧草坪上的红、黄、蓝三件座椅。','Red, yellow and blue seating on the north lawn.')
}
for(const {x,z} of tokiPlanterBenches){
  const box={x,z,yaw:x>0?-pi/2:pi/2}
  for(let i=0;i<6;i++){
    const u=(i-2.5)*0.637
    tokiSeats.push(chair(box,'toki:planter:'+x+':'+z+':'+i,TOKI_Y,u,0.69,0,0.493,u,1.532))
  }
}
g.block(TOKI_Y,kiosk.x,kiosk.z,kiosk.w,kiosk.d,0,kiosk.h)
const cafeAliases=['Bar del Sole','Caffè Del Sole','デルソーレ','意大利咖啡']
destination(11.691,-24.118,'delSole','Bar del Sole · 点餐窗','Bar del Sole · Order Window','バール・デルソーレ 注文口',
  '金钟东侧的意式咖啡亭。沿西侧点餐，座位在南面的露台上。','Italian coffee kiosk east of the Golden Clock. The terrace is to the south.',
  cafeAliases,1.681,2.462)
destination(11.691,-21.714,'delSolePickup','Bar del Sole · 取餐窗','Bar del Sole · Pickup','バール・デルソーレ 受取口',
  '玻璃点心柜旁的取餐台。','Pickup counter by the pastry case.',[],1.561,1.464)

function tablePin(s:Seat,winter:boolean){
  destination(s.stand.x,s.stand.z,winter?'delSoleWinter':'delSoleSquare',
    'Bar del Sole · '+(winter?'冬季暖桌':'露台方桌'),
    'Bar del Sole · '+(winter?'Winter Kotatsu':'Terrace Table'),
    'バール・デルソーレ '+(winter?'こたつ席':'テラス席'),
    winter?'冬季桌席在咖啡亭南面。':'普通方桌靠近街头钢琴。',
    winter?'Draped winter tables just south of the cafe.':'Square bistro tables by the festival piano.',
    winter?['暖桌','被炉','こたつ']:['露台','テラス'])
}
for(const [i,t] of cafeTables.entries()){
  const table={...t,yaw:0}
  g.block(TOKI_Y,t.x,t.z,1.351,1.945,0,1.113)
  for (const row of [-1,1])for(const end of [-1,1]){
    const seat=chair(table,'delSole:'+i+':'+row+':'+end,TOKI_Y,end*0.337,row*0.682,row>0?pi:0,
      t.winterDraped?0.514:0.526,end*1.218,row*0.682)
    tokiSeats.push(seat)
    if ((i===7||i===12)&&row===1&&end===-1)tablePin(seat,t.winterDraped)
  }
}
for (const [i,t] of terraceRail.entries()) {
  const counter={...t,yaw:-pi/2}
  g.block(TOKI_Y,t.x,t.z,1.135,t.count*.781,0,1.054)
  for(let j=0;j<t.count;j++){
    const u=(j-(t.count-1)/2)*.781
    const seat=chair(counter,'delSole:counter:'+i+':'+j,TOKI_Y,u,-0.268,0,0.756,u,-1.151)
    tokiSeats.push(seat)
    if(i===0&&j===2)destination(seat.stand.x,seat.stand.z,'delSoleRail','Bar del Sole · 西侧吧台',
      'Bar del Sole · West Counter','バール・デルソーレ カウンター席','沿西侧围栏的单人高脚椅。','High stools overlooking the plaza.')
  }
}
g.block(TOKI_Y,grandPiano.x,grandPiano.z,grandPiano.width,grandPiano.depth,grandPiano.yaw,1.124)
g.block(TOKI_Y,pianoBench.x,pianoBench.z,pianoBench.width,pianoBench.d,pianoBench.yaw,0.49)
const pianoSeat=chair(pianoBench,'toki:piano',TOKI_Y,0,0,0,0.486,0,-0.836)
tokiSeats.push(pianoSeat)
destination(pianoSeat.stand.x,pianoSeat.stand.z,'tokiPiano','时空广场 · 街头钢琴','Toki Plaza · Street Piano',
  '時空の広場 ストリートピアノ','大阪街头钢琴节期间，三角钢琴设在 Bar del Sole 露台东南角。',
  'A festival grand at the south-east corner of the cafe terrace.',['大阪ストリートピアノフェスティバル','钢琴','Grand piano'])
for (const p of cafeOlivePlanters) {
  g.block(TOKI_Y, p.x, p.z, p.w + 0.06, p.d + 0.06, 0, 2.35)
}
for (const rail of cafeBarriers) {
  g.block(TOKI_Y, rail.x, rail.z, rail.w, rail.d, 0, 0.92)
}
// Café entrance menu A-stand beside south entry opening (seated on stone apron clear of tables & barrier)
g.block(TOKI_Y, 12.42, -3.42, 0.54, 0.44, -0.18, 1.16)

// 8. West railing illuminated poster boxes (flush inside x = -18.45 glass rail)
for (const box of westPosterBoxes) {
  g.block(TOKI_Y, -18.04, box.z, 0.34, 2.86, 0, 2.3)
}

// 9. North Toki-no-Hiroba portal arch posts
for (const [x, z] of northPortalPosts) {
  g.block(TOKI_Y, x, z, 0.34, 0.34, 0, 3.6)
}

// 10. South canopy structural columns & Daimaru 6F floor directory stand
for (const [x, z] of southCanopyColumns) {
  g.block(TOKI_Y, x, z, 0.78, 0.78, 0, 6.2)
}
g.block(TOKI_Y, southDirectoryStand.x, southDirectoryStand.z, southDirectoryStand.w, southDirectoryStand.d, 0, southDirectoryStand.h)

// 11. North oval apron LUCUA 1100 5F & LUCUA 5F portal flank pilasters
//     (leaving 5.0 m central walk-through openings at z∈[-61.5,-56.5] west & z∈[-61.0,-56.0] east).
for (const [x, z0, z1, h] of [
  [-25.84, -63.0, northShopfrontOpenings.west.z0, northShopfrontEntries.west.h],
  [-25.84, northShopfrontOpenings.west.z1, -55.0, northShopfrontEntries.west.h],
  [18.84, -62.5, northShopfrontOpenings.east.z0, northShopfrontEntries.east.h],
  [18.84, northShopfrontOpenings.east.z1, -54.5, northShopfrontEntries.east.h],
]) {
  g.block(TOKI_Y, x, (z0 + z1) / 2, 0.34, z1 - z0, 0, h)
}
