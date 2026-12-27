import { orientedRect } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { gates, midosujiLine, type TicketLine } from './jrGateLayout.ts'

export const gateServices = floorplan()
export const midoTicketEnds = [-47.8,34.88]
export const gateTicketPitch = 1.237
export const gateMachineSlots = [-2,-1,0,1,2].map((i)=>i*gateTicketPitch)
export const pickupSlots = [-2.578,-1.334]
export const infoOffset = 1.272
type Location = [zh:string, en:string, jp:string]
type End = { id:string; name:Location }
type EndPair = [north: End, south: End]
const ends: Record<string,EndPair> = {
  central: [
    {id:'centralNorth',name:['中央北检票口','Central North Gate','中央北改札']},
    {id:'centralSouth',name:['中央南检票口','Central South Gate','中央南改札']},
  ],
  midosuji: [
    {id:'midoNorth',name:['御堂筋北口','Midosuji North','御堂筋北口']},
    {id:'midoSouth',name:['御堂筋南口','Midosuji South','御堂筋南口']},
  ],
  bridge: [
    {id:'bridge',name:['连络桥口北侧','Bridge Gate North','連絡橋口 北側']},
    {id:'bridge',name:['连络桥口南侧','Bridge Gate South','連絡橋口 南側']},
  ],
  west: [
    {id:'west',name:['西口北侧','West Gate North','西口 北側']},
    {id:'west',name:['西口南侧','West Gate South','西口 南側']},
  ],
  sakurabashi: [
    {id:'sakura',name:['樱桥口东侧','Sakurabashi East','桜橋口 東側']},
    {id:'sakura',name:['樱桥口西侧','Sakurabashi West','桜橋口 西側']},
  ],
  south: [
    {id:'south',name:['南口东侧','South Gate East','南口 東側']},
    {id:'south',name:['南口西侧','South Gate West','南口 西側']},
  ],
}

export function equipmentAtGate(g: TicketLine, end: number) {
  if (g.id === 'ekiMarche' || g.id === 'umekita') return 'other'
  if (g.id === 'south') return end === 1 ? 'lockers' : 'maps'
  if ((g.id === 'bridge' && end < 0) || (end > 0 && ['sakurabashi','west'].includes(g.id))) return 'tickets'
  return 'office'
}

function stop(g: TicketLine, v: number, t: number, location: End, id: string, name: Location, aliases: string[], width = 1.119) {
  const at = gateServices.at(g)
  const u = g.sign * 1.785
  const [x,z] = at.point(u,v - g.sign*t)
  const [zh,en,jp] = location.name
  at.pin(g.y,u,v - g.sign*t,location.id+id,'rail',
    zh+' · '+name[0],en+' · '+name[1],jp+' '+name[2],
    zh+'检票外的'+name[0]+'。',name[1]+' on the public side of '+en+'.',
    { arrival: [orientedRect(g.y,x,z,1.59,width,g.yaw)], aliases })
}
function row(g: TicketLine, v: number, at: End, pass: boolean, collect: boolean) {
  for(const [i, t] of gateMachineSlots.entries()) {
    const k=' '+(i+1)
    const title = collect && i===0 ? ['绿色取票机','Ticket Pick-up','みどりの受取機'] :
      pass && i===gateMachineSlots.length-1 ? ['定期券售票机','Commuter Pass Machine','定期券券売機'] :
        ['绿色售票机','Reserved Seat Ticket Machine','みどりの券売機']
    stop(g,v,t,at,'Ticket'+(i+1),[title[0]+k,title[1]+k,title[2]+k],['售票机','Ticket machine','きっぷうりば','e5489','EX'])
  }
}

for (const g of gates) {
  const pair = ends[g.id]
  if (!pair) continue
  for (const [i, at] of pair.entries()) {
    const d = i===0 ? -1 : 1, side = d*g.sign
    const v = d * g.counterV
    const use = equipmentAtGate(g,d)
    if (use === 'tickets') row(g,v,at,true,false)
    if (use === 'lockers') stop(g,v,0,at,'CashLockers',['寄存柜','Coin Lockers','コインロッカー'],['储物柜','locker'],5.81)
    if (use !== 'office') continue
    const key = g.id === 'central' || g.id === 'bridge' ? 'Info' : g.id === 'midosuji' ? 'Desk' : 'Office'
    stop(g,v,infoOffset*side,at,key,['检票口问讯台','Gate Information','ご案内窓口'],['有人改札','站务室','案内','information desk'],3.42)
    if(g.id === 'central') {
      for (const [j,t] of pickupSlots.entries()) {
        stop(g,v,t*side,at,'Pickup'+(j+1), j === 0 ?
          ['绿色取票机','Ticket Pick-up','みどりの受取機'] :
          ['信用卡专用售票机','Card-only Ticket Machine','みどりの券売機 クレジットカード専用'],
          ['5489','EX','取票机','指定席','JR-WEST Online Train Reservation'])
      }
    }
  }
}
for (const [i,z] of midoTicketEnds.entries()) {
  row(midosujiLine,z - midosujiLine.z,ends.midosuji[i],false,i === 1)
}
