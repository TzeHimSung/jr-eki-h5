import { floorplan } from '../../../kit/floorplan.ts'
import { equipment, type RoomName } from './publicEquipmentLayout.ts'

export const eastServicePlan = floorplan()
const { atm, locker, stamp, devices } = equipment(eastServicePlan)
export const centralDevices = devices
const pi = Math.PI
const east = pi / 2, west = -east
const site = (id:string, x:number, z:number, yaw:number) => ({id, x, y:0, z, yaw})

stamp(site('centralStationStamp', -16.09, -0.318, east),
  ['中央北检票口外', 'Outside Central North Gate', '中央北改札外'])
stamp(site('southStationStamp', 69.52, 44.836, pi),
  ['南口检票内', 'Inside South Gate', '南口改札内'])
locker(site('centralPikuraku', -16.296, 1.584, east),'',2.318,
  ['中央北检票口外', 'Outside Central North Gate', '中央北改札外'],'pikuraku')

atm(site('centralAtmCommon',4.98,14.048,0),'seven',
  ['中央通道南段', 'Central Concourse South', '中央改札共用部'])
atm(site('centralAtmTickets',16.387,-13.573,0),'seven',
  ['中央售票厅南侧', 'Central Ticket Hall South', '中央改札券売機付近'])

const room: RoomName = ['中央东通道银行厅','Central East Banking Room','中央きっぷうりば裏 銀行コーナー']
export const eastAtmDoor = {
  ...site('centralAtm',50.038,-36,west), width:2.08, height:2.362, stripe:0xf0f0ec, trim:0xbec4c3, inner:1.68,
}
export const eastAtms = ([
  ['centralAtmSmbc','smbc'],['centralAtmMizuho','mizuho'],['centralAtmResona','resona'],['centralAtmMufg','mufg'],
] as const).map(([id,bank],i)=>atm(site(id,52.286,-38.791+i*1.86,west),bank,room,undefined,0.886))

const hall: RoomName = ['中央东通道','Central East Passage','中央きっぷうりば裏']
export const eastLockers = [
  locker(site('centralLockerL1',50.364,-22.034,west),'L-1',8.41,hall,'locker',0.898),
  locker(site('centralLockerL2',52.397,-25.016,west),'L-2',8.116,hall,'locker',0.717),
  locker(site('centralLockerLCash',52.397,-19.481,west),'L',2.691,hall,'cash',0.717),
]
const a = eastAtmDoor
const mm = a.z-a.width/2, mp = a.z+a.width/2
export const bankShell = [
  { x:50.176,z:(mm-40.1)/2,w:0.138,d:mm+40.1,glass:true },
  { x:50.176,z:(mp-31.9)/2,w:0.138,d:-31.9-mp,glass:true },
  { x:51.361,z:-40.2,w:2.69,d:0.21,glass:false },
  { x:51.361,z:-31.8,w:2.69,d:0.21,glass:false },
  { x:51.361,z:-17.673,w:2.69,d:0.24,glass:false },
]
const g = eastServicePlan.at()
for (const a of bankShell) g.block(0,a.x,a.z,a.w,a.d,0,3.675)
for (let i=0; i<=4; ++i) g.block(0,52.206,-39.721+i*1.86,1.143,0.086,0,2.526)
const offices = new Set(eastAtms.map((a)=>a.id))
const lobby = {y:0,x0:50.282,x1:52.698,z0:-40.1,z1:-31.9}
g.pin(0,50.994,-36,'centralAtmLobby','rail','中央东通道 · 银行 ATM 厅','Central East · ATM Lobby',
  '中央きっぷうりば裏 銀行 ATM','中央售票厅背后的四行自助银行厅，入口与洗手间相对。',
  'Four banks behind sliding glass doors opposite the restrooms by the central ticket office.',
  { arrival: [{ ...lobby, exclude:[...eastServicePlan.fixtures, ...eastServicePlan.pins.filter(p=>offices.has(p.id)).flatMap(p=>p.arrival??[])] }] })
g.pin(0,50.982,-30.23,'centralLockerRoom','rail','中央东通道 · L 寄存柜室','Central East · Locker Room L',
  '中央きっぷうりば裏 コインロッカー L 室','外排柜北侧的入口通往内排寄存柜与现金柜。',
  'The entry at the north end of the outer bank leads to the rear and coin-only lockers.',
  {arrival:[{y:0,x0:50.34,x1:52.58,z0:-31.38,z1:-17.92,exclude:[
    ...eastServicePlan.fixtures,
    ...eastServicePlan.pins.filter(p=>eastLockers.some(m=>p.id===m.id)).flatMap(p=>p.arrival??[]),
  ]}]})
