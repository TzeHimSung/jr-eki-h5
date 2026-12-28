import { orientedRect, type Rect, type Spawn } from '../../../core/world.ts'
import type { floorplan, Site } from '../../../kit/floorplan.ts'
import { customerArea } from './diningLayout.ts'

type Plan = ReturnType<typeof floorplan>
export type ShopSite = Site & { width:number; depth:number; height?:number }
type Names = [zh:string, en:string, jp:string]

// Site origin is the shopfront; -v is inside. A glazed return is a
// physical boundary even if the sales floor is visible from the side.
export function concourseShop(plan: Plan, site: ShopSite, id: string, name: Names, y=0) {
  const local = plan.at(site)
  const staff: (Spawn & {role:'food'|'retail'})[] = []
  function box(u:number, v:number, w:number, d:number): Rect {
    const [x,z]=local.point(u,v)
    return orientedRect(y,x,z,w,d,site.yaw)
  }
  function solid(x:number, z:number, w:number, d:number, h:number, yaw=0) {
    local.block(y,x,z,w,d,yaw,h)
    return {x,z,w,d,h,yaw}
  }
  function employee(u:number,v:number,yaw:number,role:'food'|'retail') {
    const [x,z]=local.point(u,v)
    staff.push({x,y,z,yaw:site.yaw+yaw,role})
  }
  function stop(key:string,u:number,v:number,w:number,d:number,labels:Names,zh:string,en:string,aliases:string[]=[]) {
    local.pin(y,u,v,id+key,'mall', name[0]+' · '+labels[0],name[1]+' · '+labels[1],name[2]+' '+labels[2],
      zh,en,{arrival:[customerArea(plan,box(u,v,w,d))],aliases})
  }
  const { width,depth,height=3.975 } = site
  const inside = box(0,-(depth+0.099)/2,width-0.401,depth-0.531)
  function entrances(centres:number[],span:number,sill:number, inset:number) {
    const end=width/2
    let edge=-end
    const doors = centres.map((u,i) => {
      const left=u-span/2, right=u+span/2
      solid((edge+left)/2,-sill/2,left-edge,sill,height)
      edge=right
      const [x,z]=local.point(u,-inset)
      return {x:u,z:-inset,w:span,left,right,leaf:{x,y,z,width:span,yaw:site.yaw,id:id+'-'+i}}
    })
    solid((end+edge)/2,-sill/2,end-edge,sill,height)
    solid(0,-depth+0.104,width,0.208,height)
    for(const sign of [-1,1]) solid(sign*(end-0.101),-depth/2,0.202,depth,height)
    return doors
  }
  function entrance(u:number, span:number, sill=0.28, inset=sill/2) {
    return entrances([u],span,sill,inset)[0]
  }
  // Register after the furnishing and named service areas, so arriving at
  // a till does not also select the entire sales floor.
  function register(u:number,v:number,zh:string,en:string,aliases:string[]) {
    local.pin(y,u,v,id,'mall',...name,zh,en,{arrival:[customerArea(plan,inside)],aliases})
  }
  return {site, id, local, staff, solid, employee, stop, inside, entrance, entrances, register}
}
