import { chair } from '../../../kit/seating.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { orientedRect, type Seat } from '../../../core/world.ts'
import { paidHallBenches } from './centralServiceLayout.ts'
import { westPaidBenches } from './westGateLayout.ts'
import { umekitaFrame } from './jrGateLayout.ts'
import { umekitaWestBench } from './concourseFacilityLayout.ts'
import { laboBenches, unpaidBenches } from './umekitaLaboLayout.ts'
import { workBooths } from './umekitaServiceLayout.ts'
import { fixtureFrame, midoPaidFacilities } from './midoSouthDetailsLayout.ts'

export const hallSeats: Seat[] = []
export const hallSeatPlan = floorplan()
const half = Math.PI / 2

function aisle(site: Site, id: string, y: number, sign: number, height: number,
  seatU: number, standU: number, v: number, count: number, pitch: number) {
  const seats: Seat[] = []
  for (let i = 0; i < count; ++i) {
    const pos = v + (i-(count-1)/2) * pitch
    seats.push(chair(site, id+':'+sign+':'+i, y, seatU, pos, sign * half, height, standU, pos))
  }
  hallSeats.push(...seats)
  return seats
}

function island(id: string, x: number, z: number, depth: number, west: boolean, index: number, single = false) {
  const site = { x, z, yaw: 0 }
  const rows = (single ? [-1] : [-1,1]).map((sign) => {
    const u = single ? -0.058 : sign * 0.361
    return aisle(site,id,0,sign,west ? 0.475 : 0.4775,u,single ? -1.14 : sign*1.476,0,6,depth * (west ? 0.153 : 0.162))
  })
  const s = rows[0][2].stand
  const n = ' ' + (index + 1)
  const place = west ? '西口' : '中央口'
  hallSeatPlan.at().pin(0,s.x,s.z,id,'rail',
    place+'闸内长椅'+n,(west ? 'West' : 'Central')+' Gate · Concourse Bench'+n,place+'改札内 ベンチ'+n,
    '检票内站厅的木质休息座椅。','Wooden bench inside the ticketed concourse.',
    {arrival:rows.map((r) => orientedRect(0,r[0].stand.x,z,1.128,depth,0)),aliases:['休息区','候车座椅','bench']})
}
paidHallBenches.forEach((b,i) => island(b.id,b.x,b.z,b.d,false,i,b.style==='wallWest'))
westPaidBenches.forEach((b,i) => island(b.id,(b.x0+b.x1)/2,(b.z0+b.z1)/2,b.z1-b.z0,true,i))

for(const [i,f] of midoPaidFacilities.filter(q=>q.kind==='bench').entries()) {
  const frame=fixtureFrame(f)
  // A player stopping just inside the arrival area should already have
  // the sitting action, including at the ends between adjacent places.
  const approach=1.126, pitch=0.601
  const row=Array.from({length:6},(_,j)=>{
    const u=(j-2.5)*pitch
    return chair(frame,f.id+':'+j,0,u,0.068,0,0.4775,u,approach)
  })
  hallSeats.push(...row)
  const a=row[2].stand
  const n=' '+(i+1)
  const [x,z]=hallSeatPlan.at(frame).point(0,approach)
  hallSeatPlan.at().pin(0,a.x,a.z,f.id,'rail',
    '御堂筋闸内长椅'+n,'Midosuji Gate · Concourse Bench'+n,'御堂筋口改札内 ベンチ'+n,
    '检票内靠墙的木质候车长椅。','Wooden bench along a wall in the paid Midosuji concourse.',
    {arrival:[orientedRect(0,x,z,pitch*row.length,0.668,frame.yaw)],aliases:['候车椅','休憩','bench']})
}

// Both LABO benches face the water wall. Approach them from the open
// aisle behind the backless seat rather than through the display apron.
for (const b of laboBenches) aisle(umekitaFrame,b.id,-6,-1,0.485,b.u,b.u+1.184,b.v,4,0.631)
for (const b of unpaidBenches) aisle(umekitaFrame,b.id,-6,-1,0.485,b.u-0.033,b.u-1.36,b.v,7,0.616)
const west = umekitaWestBench
aisle(umekitaFrame,west.id,-6,1,0.48,west.x+0.076,west.x+1.244,west.z,8,0.632)
for (const booth of workBooths) {
  const { seat, ceiling } = booth
  const s = chair(umekitaFrame,booth.id+':chair',-6,seat.u,seat.v,-half,0.525,seat.u,booth.v+0.34)
  s.enclosure = ceiling.outline
  hallSeats.push(s)
}
