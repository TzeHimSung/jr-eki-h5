import { orientedRect, type Point, type Rect, type Seat } from '../../../core/world.ts'
import { type Site, type floorplan } from '../../../kit/floorplan.ts'
import { chair } from '../../../kit/seating.ts'

// A table footprint includes the chairs. A guest joins that group from
// an adjacent clear aisle, never from under a table or across a backrest.
type Plan = ReturnType<typeof floorplan>
export type DiningArea = ReturnType<typeof diningArea>
type Table = Site & {
  kind:'round' | 'table' | 'counter' | 'booth' | 'terrace'
  w:number
  d:number
  seats: Seat[]
}
export const cushion = 0.49

export function diningArea(plan:Plan,id:string,y:number,base:Site = {x:0,z:0,yaw:0}) {
  const at = plan.at(base)
  const seats: Seat[] = []
  const fixtures: Rect[] = []
  const tables: Table[] = []
  function table(x:number,z:number,kind:Table['kind'],count=2,yaw=0,access:1|-1=1,pitch=count===4 && kind!=='counter' ? 0.652 : 0.674) {
    const bar = kind==='counter'
    const w = bar ? count*pitch : kind==='terrace' ? pitch : count===4 ? 2*pitch : 0.741
    const d = bar ? 1.132 : 1.921
    const [X,Z] = at.point(x,z)
    const rec:Table = { x:X, z:Z, yaw:base.yaw+yaw, kind, w, d, seats:[] }
    fixtures.push(orientedRect(y,X,Z,w,d,rec.yaw))
    fixtures.at(-1)!.height = bar ? 0.966 : 0.942
    const seat = (u:number,v:number,angle:number,aisle:number,depth:number) => {
      const s = chair(rec, id+':'+tables.length+':'+rec.seats.length,y,u,v,angle,cushion,aisle,depth)
      if(bar || kind==='terrace') s.sidestep = Math.min(0.38,pitch/2)
      rec.seats.push(s)
      seats.push(s)
    }
    if (bar) {
      for (let i=0; i<count; i++) {
        const u = (i-(count-1)/2)*pitch
        seat(u,0.284,Math.PI,u,1.126)
      }
    } else if (kind==='terrace') {
      for(const d of [-1,1]) seat(0,d*0.646,d===1 ? Math.PI:0,0,1.515*d)
    } else {
      for (const d of [-1,1]) {
        for (const side of count === 4 ? [-1,1] : [access])
          seat(count === 4 ? side*pitch*0.5 : 0,d*0.653,d===1?Math.PI:0,side*(w/2+0.514),d*0.653)
      }
    }
    tables.push(rec)
    plan.fixtures.push(fixtures.at(-1)!)
    return rec
  }
  return { id, y, base, table, seats, fixtures, tables }
}

// Transparent leaves are not camera colliders. Stop the seated orbit
// at the real glass line, not the outside of the building.
export function encloseSeats(seats:readonly Seat[],{x0,x1,z0,z1}:Rect) {
  const ring:Point[]=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
  for (const s of seats) s.enclosure=ring
}

// The arrival region is the whole customer room except physical fixtures
// and more specific named stops belonging to it.
export function customerArea(plan:Plan, room:Rect, other:readonly Rect[] = []) {
  const overlaps = (a:Rect) => a.y===room.y && a.x1>room.x0 && a.z1>room.z0 && a.x0<room.x1 && a.z0<room.z1
  return {...room,exclude:[
    ...plan.fixtures.filter(overlaps),
    ...plan.pins.flatMap(p=>p.arrival??[]).filter(overlaps),
    ...other,
  ]}
}
