import { orientedRect, type Pos } from '../../../core/world.ts'
import type { floorplan } from '../../../kit/floorplan.ts'

export type Machine = Pos & {
  yaw: number
  id: string
  style: 'locker' | 'cash' | 'pikuraku' | 'spacer' | 'stamp' | 'atm'
  w: number
  d: number
  h: number
  label: string
  color?: number
  brand?: string
}

type Plan = ReturnType<typeof floorplan>
export type RoomName = [zh: string, en: string, jp: string]
type Face = Pos & { id:string; yaw:number }
export const atmProviders = {
  smbc: ['三井住友银行', 'SMBC', '三井住友銀行', 0x007961],
  mizuho: ['瑞穗银行', 'Mizuho', 'みずほ銀行', 0x152d80],
  resona: ['理索纳银行', 'Resona', 'りそな銀行', 0x00865c],
  mufg: ['三菱日联银行', 'MUFG', '三菱UFJ銀行', 0xb92426],
  seven: ['Seven 银行', 'Seven Bank', 'セブン銀行', 0xa6202b],
  aeon: ['永旺银行', 'AEON Bank', 'イオン銀行', 0xb82c88],
  rokin: ['近畿劳动金库', 'Kinki Rokin', '近畿ろうきん', 0x204688],
} as const

// All kiosks face local +Z. A position against a case back or inside
// the neighbouring booth must not count as a successful visit.
export function equipment(plan: Plan) {
  const devices: Machine[] = []
  function place(m: Machine, name: RoomName, info: [string, string], aliases: string[], distance = 1.12,
    arrivalDepth = distance * 1.25) {
    const g = plan.at(m)
    devices.push(m)
    g.block(m.y,0,0,m.w,m.d,0,m.h)
    const v = m.d/2 + distance
    const [x,z] = g.point(0,v)
    g.pin(m.y,0,v,m.id,'rail',...name,...info,{ aliases, arrival: [
      orientedRect(m.y,x,z,Math.max(0.76,m.w-0.046),arrivalDepth,m.yaw),
    ] })
    return m
  }
  function atm(site: Face, provider: keyof typeof atmProviders, location: RoomName, no?: number, distance?: number) {
    const [zh, en, jp, color] = atmProviders[provider]
    const suffix = no ? ' '+no : ''
    const label = en+' ATM'+suffix
    return place({ ...site,style:'atm',w:0.941,d:0.739,h:2.165,label,color,brand:jp },[
      location[0]+' · '+zh+' ATM'+suffix, location[1]+' · '+label, location[2]+' '+jp+' ATM'+suffix,
    ],[location[0]+'的'+zh+'自动柜员机。',label+' at '+location[1]+'.'],
    ['ATM',en,jp,'自动取款机','現金自動預払機'],distance)
  }
  function locker(site: Face, code: string, w: number, location: RoomName, style: 'locker'|'cash'|'pikuraku'|'spacer' = 'locker',
    distance?: number, arrivalDepth?: number) {
    const label = style === 'pikuraku' ? 'pikuraku' : style === 'spacer' ? 'SPACER' : code
    const vending = style === 'cash'
    const brand = style === 'pikuraku' || style === 'spacer' ? label+' ' : ''
    const suffix = code ? ' '+code : ''
    return place({ ...site,style,w,d:0.66,h:2.026,label },[
      location[0]+' · '+brand+(vending?'现金寄存柜':'寄存柜')+suffix,
      location[1]+' · '+brand+(vending?'Coin-only Lockers':'Lockers')+suffix,
      location[2]+' '+brand+(vending?'現金専用ロッカー':'コインロッカー')+suffix,
    ],[location[0]+'的'+brand+(vending?'现金寄存柜。':'行李寄存柜。'),brand+'luggage lockers at '+location[1]+'.'],
    ['储物柜','行李寄存','荷物','Coin lockers',...(brand ? ['智能柜','コインのいらないコインロッカー'] : [])],distance,arrivalDepth)
  }
  function stamp(site: Face, location: RoomName) {
    return place({ ...site,style:'stamp',w:0.61,d:0.625,h:1.675,label:'大阪駅' },[
      location[0]+' · 大阪站纪念印章台', location[1]+' · Osaka Station Stamp', '大阪駅 駅スタンプ（'+location[2]+'）',
    ],[location[0]+'柱边，蓝色台面的木质纪念章台。','The wooden stamp desk with a blue top by '+location[1]+'.'],
    ['集章','駅スタンプ','station stamp'])
  }
  return { devices, atm, locker, stamp }
}
