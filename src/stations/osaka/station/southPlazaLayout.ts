import { contains, onRamp, orientedRect, rampY, type Place, type Pos, type Ramp } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { centralSouthDoorOpening as exit } from './centralSouthDoorLayout.ts'
import { eastLiftLobby, escalator62, escalator62Spec } from './midoSouthDetailsLayout.ts'

export const southPlaza = floorplan()
const g = southPlaza.at()
const approaches = new Map<Ramp, Place[]>()

function register(r: Ramp) {
  let pins = approaches.get(r)
  if (!pins) approaches.set(r, pins = [])
  pins.push(southPlaza.pins.at(-1)!)
}

// Both short banks climb towards the station. They are side by side, not
// connected flights: on 1F the traveller has to step out onto the plaza.
export const plaza61 = g.stairs(0, -1.08, 120.04, -1.08, 108.54, 1.58, 'pair')
export const plaza73 = g.stairs(-6, -9.66, 128.48, -9.66, 116.28, 1.49, 'pair')

// At the recessed exit the two stairs run across, not along, the
// concourse. Each has a public throat between the basement shop windows.
function innerStair(number: 70 | 71, foot: number, head: number, z: number, w: number) {
  const r = g.stairs(-6, foot, z, head, z, w)
  const west = r.dx < 0
  const side = west ? '西' : '东'
  const id = 'southPlazaStair' + number
  const where = west ? '酒店入口' : '水之时钟东面'
  const whereEn = west ? 'hotel entrance' : 'east side of the Water Clock'
  for (const top of [false, true]) {
    const p = top ? r.to : r.from
    const x = p.x + (top ? 1.18 : -1.17) * r.dx
    const floor = top ? '1F' : 'B1'
    g.pin(p.y, x, z, id + (top ? '' : 'B1'), 'rail',
      '中央南口' + side + '楼梯 · ' + floor, 'Central South ' + (west ? 'West' : 'East') + ' Steps · ' + floor,
      '中央南口 ' + (west ? '西' : '東') + '階段 ' + floor,
      '中央地下通道与' + where + '之间的楼梯，不必进入百货商场。',
      'Public stairs from the B1 central passage to the ' + whereEn + '. No need to enter the store.',
      {arrival: [orientedRect(p.y,x,z,1.45,1.61,0)]})
    register(r)
  }
  return { r, x0: Math.min(foot, head), x1: Math.max(foot, head), z0: z - w - 0.14, z1: z + w + 0.14 }
}
export const steps70 = innerStair(70, -9.58, -20.51, 102.625, 0.95)
export const steps71 = innerStair(71, 7.45, 21.43, 98.68, 0.985)
export const innerStairs = [steps70, steps71]

// The two outer staircases turn away from the moving belts. Their
// intermediate landings are paving, not additional map floors.
function turnStair(number: 72 | 74, x: number, z: number, foot: number, end: number) {
  const west = number === 72
  const side = west ? -1 : 1
  const y = -2
  const w = 1.14
  const landing = { x0: x - w, x1: x + w, z0: z - w, z1: z + w, y }
  const lower = g.stairs(-6, x, foot, x, landing.z1, w, false, y + 6)
  const upper = g.stairs(y, x + side * w, z, end, z, w, false, -y)
  g.floor(y, landing.x0, landing.z0, landing.x1, landing.z1, 'subway')

  // Let daylight reach the last two metres of the lower run. The upper
  // run is already cut by the ordinary ramp opening in the street slab.
  const opening = { ...landing, y: 0, z1: landing.z1 + 2.1 }
  const id = 'southPlazaStair' + number
  const orient = west ? '西' : '东'
  const dir = west ? 'West' : 'East'
  const jp = west ? '西' : '東'
  const route = west ? '南电梯' : '二层直通扶梯'
  const near = west ? 'the south lift' : 'the direct escalator to 2F'
  for (const up of [false, true]) {
    const point = up ? upper.to : lower.from
    const sx = point.x + (up ? side : 0)
    const sz = point.z + (up ? 0 : 1.16)
    const level = up ? '1F' : 'B1'
    g.pin(point.y, sx, sz, id + (up ? '' : 'B1'), 'rail',
      '南门广场' + orient + '折角楼梯 · ' + level, 'South Plaza ' + dir + ' Stairs · ' + level,
      '南ゲート広場 ' + jp + '階段 ' + level,
      '靠近' + route + '的公共楼梯。在平台转弯，往返南门广场与地下通道。',
      'Public stair by ' + near + '. Turn at the landing between the plaza and the B1 passage.',
      { arrival: [orientedRect(point.y, sx, sz, up ? 1.38 : 1.92, up ? 1.96 : 1.56, 0)] })
    register(lower)
    register(upper)
  }
  return { lower, upper, landing, opening, side }
}
export const steps72 = turnStair(72, -13.13, 120.56, 128.48, -21.06)
export const steps74 = turnStair(74, 22.75, 118.4, 129.18, 27.34)
export const plazaTurns = [steps72, steps74]

// These openings reach the edge of the tiled hall. Use the same strips
// for the visible soffit and the camera cap instead of cutting a touching hole.
const lobby = escalator62Spec.b1Lobby
export const directWell = {
  x0: escalator62.from.x - escalator62.w - 0.22,
  x1: escalator62.from.x + escalator62.w + 0.22,
  z0: lobby.z0, z1: escalator62.from.z + 0.35,
}
const edge = steps74.landing
const west = edge.x0 - 0.08, east = edge.x1 + 0.08
export const plazaCeiling = [
  eastLiftLobby,
  { ...lobby, x1: directWell.x0 },
  { ...lobby, x0: directWell.x1, x1: west },
  { ...lobby, x0: east },
  { ...lobby, x0: west, x1: east, z1: edge.z1 - 0.1 },
  { ...lobby, x0: directWell.x0, x1: directWell.x1, z0: directWell.z1 },
  { ...lobby, x0: west, x1: east, z0: directWell.z1 },
]

g.pin(0, exit.x, exit.z + 3.15, 'centralSouthExit1', 'rail',
  '中央南口 · 南门广场入口', 'South Central Gate · Plaza Entrance', '大阪駅 中央南口',
  '不需过闸。沿中央通道穿过敞开的玻璃门到南门广场，面向广场时水钟在左、南电梯在右。',
  'Public way out of the Central Concourse. Facing the plaza, the water clock is on the left and the south lift is on the right.',
  { arrival: [orientedRect(0, exit.x, exit.z + 1.66, 2 * exit.outerHinge, 5.2, 0)],
    aliases: ['中央南口', 'South Central Exit', 'Central South Exit', 'Central South Gate'] })
export const southExitPin = southPlaza.pins.at(-1)!
g.pin(0, -5.8, 110.15, 'southGatePlaza', 'view',
  '南门广场', 'South Gate Plaza', '南ゲート広場',
  '中央南口外的有顶广场。往西是酒店、祈祷室和南电梯，往东是水钟。',
  'The covered plaza outside the South Central Gate. The hotel, prayer room and south lift are west; the Water Clock is east.',
  { aliases: ['南ゲート', '南門廣場'] })

// These are waypoints on the apron, never on a moving belt or in the
// middle of the tall #62 enclosure where it passes through street level.
function apron(r: Ramp, upper: boolean, id: string, zh: string, en: string, jp: string, alias: string[]) {
  const p = upper ? r.to : r.from
  const z = p.z + (upper ? -1.9 : 1.9)
  const from = p.y < 0 ? 'B1' : p.y === 0 ? '1F' : '2F'
  const to = (upper ? r.from : r.to).y
  const level = to < 0 ? 'B1' : to === 0 ? '1F' : '2F'
  const direct = r === escalator62
  g.pin(p.y, p.x, z, id, 'rail', zh, en, jp,
    direct
      ? '从 ' + from + ' 直达 ' + level + '，途中不停靠一层。二层出梯左转往 KITTE 大阪。'
      : '南门广场 ' + from + ' 乘梯口，通往 ' + level + '。在一层换乘另一组扶梯，或走东侧直达扶梯。',
    direct
      ? 'Direct to ' + level + ' with no stop on 1F. At the top turn left towards KITTE Osaka.'
      : 'From ' + from + ' to ' + level + '. Change escalators on the plaza for the next floor, or use the direct pair farther east.',
    {arrival:[orientedRect(p.y,p.x,z,r.w * 2 + 0.32,2.36,0)],aliases:alias})
  register(r)
}
apron(plaza61,false,'southGateEsc61','南门广场 · 上二层扶梯','South Gate Plaza · Up to 2F',
  '南ゲート広場 2F行きエスカレーター',['南门上行扶梯','2F行き'])
apron(plaza61,true,'southGateEsc61Upper','南门连廊 · 下一层扶梯','South Concourse · Down to 1F',
  'サウスゲートビル 1F行きエスカレーター',['南门下行扶梯','1F行き'])
apron(plaza73,false,'southGateEsc73B1','南门 B1 · 上广场扶梯','South Gate B1 · Up to the Plaza',
  '地下中央通路 南ゲート広場行きエスカレーター',['南门地下扶梯','中央口方面'])
apron(plaza73,true,'southGateEsc73','南门广场 · 下 B1 扶梯','South Gate Plaza · Down to B1',
  '南ゲート広場 B1F行きエスカレーター',['南门 B1 扶梯','阪神方向'])
apron(escalator62,false,'southGateEsc62B1','南门直通扶梯 · B1 乘梯口','South Gate Direct Escalator · B1 Entrance',
  'サウスゲートビル B1F 2F直通のりば',['南门直达扶梯','2F直通エスカレーター','B1 to 2F'])
apron(escalator62,true,'southGateEsc62','南门 2F–B1 直通扶梯','South Gate 2F–B1 Direct Escalator',
  'サウスゲートビル 2F–B1F 直通エスカレーター',['B1直通エスカレーター','2F to B1'])

export function plazaOnFlight(p: Pos, floor: number, nearby: readonly Ramp[]) {
  for (const r of nearby) {
    const pins = approaches.get(r)
    if (pins && onRamp(r,p.x,p.z) && Math.abs(p.y-rampY(r,p.x,p.z)) < 0.02)
      return pins.find(a => a.y === floor)
  }
  for (const {landing,upper} of plazaTurns) {
    if (p.y === landing.y && contains(landing,p.x,p.z)) return approaches.get(upper)?.find(a => a.y === floor)
  }
}
