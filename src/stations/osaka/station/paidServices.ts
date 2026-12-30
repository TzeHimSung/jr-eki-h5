import { orientedRect } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { equipment, type RoomName } from './publicEquipmentLayout.ts'
import { fixtureFrame, midoMachineOffsets, midoPaidFacilities, southGatePublicFacilities } from './midoSouthDetailsLayout.ts'
import { paidHallAeds, paidHallBrochureRack, paidHallVending } from './centralServiceLayout.ts'
import { farePositions, platformFareBanks } from './concourseFacilityLayout.ts'
import { westPaidAedSpec, westPaidFareAdjSpec, westPaidStaffOfficeSpec, westPaidVendingBanks } from './westGateLayout.ts'

export const paidServices = floorplan()
const g = paidServices.at()
const { locker, devices } = equipment(paidServices)
export const centralRLockers = devices
const central: RoomName = ['中央口闸内','Central Gate Inside','中央改札内']
const westHall: RoomName = ['西口闸内','West Gate Inside','西口改札内']
const sakura: RoomName = ['樱桥口闸内','Sakurabashi Inside','桜橋口改札内']

for (const [i,x] of [-20.14,-25.893].entries()) {
  locker({ id:'lockerR'+(i+1),x,y:0,z:-59.42,yaw:0 },'R-'+(i+1),5.57,central)
}
function station(id: string, name: RoomName, x: number, z: number, w: number, d: number, group:RoomName, aliases?:string[]) {
  g.pin(0,x,z,id,'rail',group[0]+' · '+name[0],group[1]+' · '+name[1],group[2]+' '+name[2],
    group[0]+'的'+name[0]+'。',name[1]+' in the paid concourse at '+group[1].replace(' Inside','')+'.',
    {arrival:[orientedRect(0,x,z,w,d,0)],aliases})
}

const aed = (id:string,x:number,z:number,name:RoomName) =>
  station(id,['AED 急救柜','AED','AED'],x,z,1.53,1.38,name,['除颤器','自動体外式除細動器','defibrillator'])
for (const a of paidHallAeds) aed(a.id, a.x+1.52,a.z,central)
const b = paidHallBrochureRack
station(b.id,['旅行手册架','Travel Leaflets','パンフレット'],b.x+1.53,b.z,1.49,b.d,central)
const w = westPaidAedSpec, office = westPaidStaffOfficeSpec
aed(w.id,w.x1+1.16,(w.z0+w.z1)/2,westHall)
station(office.id,['站务窗口','Station Office Window','係員窓口'],office.x1+1.21,(office.z0+office.z1)/2,1.55,5.05,westHall)

function fare(id:string,name:RoomName,x:number,z:number,i:number,side:RoomName,rotated=false) {
  const n = ' '+(i+1)
  station(id+(i+1),[side[0]+'精算机'+n, side[1]+'Fare Adjustment'+n,side[2]+'のりこし精算機'+n],x,z,
    rotated?1.076:1.59,rotated?1.59:1.076,name,['补票','精算所','ICOCAチャージ','fare adjustment'])
}

export const westFareZ = Array.from({length:4},(_,i)=>westPaidFareAdjSpec.z0+0.68+i*1.28)
westFareZ.forEach((z,i)=>fare('westPaidFare',westHall,westPaidFareAdjSpec.x1+1.16,z,i,['','','']))
for(const a of platformFareBanks) {
  const north = a.id==='centralNorth'
  const row:RoomName = north ? ['北侧','North ','北 '] : ['南侧','South ','南 ']
  for(const [i,t] of farePositions(a).entries()) {
    if(a.face==='north') fare(a.id+'Fare',sakura,a.x-t,a.z-1.69,i,['','',''],true)
    else fare(a.id+'Fare',central,a.x-1.69,a.z+t,i,row)
  }
}

function drinks(id:string, prefix:RoomName, name:RoomName, x:number, z:number, i:number|null, width=i===null ? 0.74 : 0.95) {
  const n = ' '+((i??0)+1)
  station(id, i!==null ? [prefix[0]+'饮料机'+n,prefix[1]+' Drinks Machine'+n,prefix[2]+' 飲料自動販売機'+n] :
    [prefix[0]+'回收箱',prefix[1]+' Recycling',prefix[2]+' 回収ボックス'],x,z,1.514,width,name,
    i===null ? ['垃圾箱','ごみ箱'] : ['CURICO','自贩机','ベンダー','Vending machine'])
}
export function centralVendorZ(b:typeof paidHallVending[number],i:number) {
  return b.z-b.d/2+0.56+i*1.04
}
export function westVendorZ(b:typeof westPaidVendingBanks[number],i:number) {
  return b.z0+0.1+(i+0.5)*(b.z1-b.z0-0.9)/b.count
}
const labels:RoomName[]=[['北侧','North','北側'],['南侧','South','南側']]
for (const [k,a] of paidHallVending.entries()) {
  const x = a.x+(a.face==='west'?-1:1)*1.614
  for(let i=0;i<a.count;++i)drinks(a.id+'_'+(i+1),labels[k],central,x,centralVendorZ(a,i),i)
  drinks(a.id+'_bin',labels[k],central,x,a.z+a.d/2-0.34,null)
}
for (const [k,a] of westPaidVendingBanks.entries()) {
  const x = a.face==='E'?a.x1+1.13:a.x0-1.13
  for(let i=0;i<a.count;++i)drinks(a.id+'_'+(i+1),labels[k],westHall,x,westVendorZ(a,i),i)
  drinks(a.id+'_bin',labels[k],westHall,x,a.z1-0.38,null)
}

const mido:RoomName=['御堂筋闸内','Midosuji Gate Inside','御堂筋口改札内']
const south:RoomName=['南口闸内','South Gate Inside','南口改札内']
const southOutside:RoomName=['南口闸外','Outside South Gate','南口改札外']
for (const f of midoPaidFacilities) {
  const a=fixtureFrame(f)
  const frame=paidServices.at(a)
  const at=(u:number)=>frame.point(u,a.d/2+1.139)
  if (f.kind==='fareBooth') {
    const atSouth=f.face==='north'
    for(const [i,u] of midoMachineOffsets(f).entries()){
      const [x,z]=at(u)
      fare(f.id,atSouth?south:mido,x,z,i,['','',''],atSouth)
    }
  } else if(f.kind==='curico') {
    const label:RoomName=f.id==='midoPaidCuricoNorth'?labels[0]:['中段','Middle','中央']
    for(const [i,u] of midoMachineOffsets(f).entries()) {
      const [x,z]=at(u)
      drinks(f.id+'_'+(i+1),label,mido,x,z,i,0.846)
    }
    const [x,z]=at(a.w/2-0.22)
    drinks(f.id+'_bin',label,mido,x,z,null,0.518)
  } else if (f.kind==='aed'){
    const [x,z]=at(0)
    aed(f.id,x,z,mido)
  } else if (f.kind==='railwayPolice') {
    const [x,z]=at(-0.64)
    g.pin(0,x,z,f.id,'rail','御堂筋闸内 · 铁路警察队窗口','Midosuji · Railway Police Window',
      '御堂筋改札内 鉄道警察隊',
      '11 番站台电梯旁，朝向闸内通道。玻璃隔断后为办公区。',
      'By the lift to track 11. The office behind the glass is staff-only.',
      {arrival:[orientedRect(0,x,z,3.75,1.65,a.yaw)],aliases:['警察','铁路公安','Railway police']})
  }
}
for(const f of southGatePublicFacilities) {
  if(f.kind==='aed')aed(f.id,f.x,f.z+1.17,southOutside)
  if(f.kind==='granviaLockers'){
    const z=f.z+f.d/2+1.065
    g.pin(0,f.x,z,f.id,'rail','格兰比亚酒店南门 · 寄存柜','Granvia South · Lockers',
      'グランヴィア南玄関 コインロッカー','酒店南侧外墙的寄存柜。','Along the south wall of the hotel.',
      {arrival:[orientedRect(0,f.x,z,f.w,1.3,0)],aliases:['储物柜','Coin lockers']})
  }
}
