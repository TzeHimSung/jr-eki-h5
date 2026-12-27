import { orientedRect } from '../../../core/world.ts'
import { floorplan, type Site } from '../../../kit/floorplan.ts'
import { platformAeds, platformEmergencyUnits, platformVendingBanks } from './platformAmenitiesLayout.ts'

export const platformServices = floorplan()
type Spot = Site & { platform: number; y: number }

function stop(s: Spot, id: string, u: number, v: number, width: number, depth: number,
  title: [string, string, string], info: [string, string], aliases: string[]) {
  const g = platformServices.at(s)
  const [x, z] = g.point(u, v)
  const n = s.platform
  const pair = n === 11 ? '11' : n + '・' + (n + 1)
  const en = n === 11 ? 'Platform 11' : 'Platforms ' + n + ' & ' + (n+1)
  g.pin(s.y, u, v, id, 'rail', pair + ' 番' + title[0], en + ' · ' + title[1], pair + '番のりば ' + title[2],
    info[0], info[1], { aliases, arrival: [orientedRect(s.y, x, z, width, depth, s.yaw)] })
}

for (const a of platformAeds) {
  const [zh, en, jp] = {
    central: ['中央', 'Centre', '中央'], east: ['东侧', 'East', '東'], west: ['西侧', 'West', '西'],
  }[a.section]
  const west = a.mount === 'post-west', south = a.mount === 'fixture-south'
  stop(a, a.id, west ? -1.25 : 0, west ? 0 : south ? 1.28 : -1.28, south ? 0.55 : 1.18, 1.22,
    [zh + ' AED', en + ' AED', 'AED（' + jp + '）'],
    ['站台立柱旁的红白色自动体外除颤器。', 'Red and white defibrillator cabinet on the platform column.'],
    ['自动体外除颤器', '自動体外式除細動器', 'defibrillator'])
}

for (const a of platformVendingBanks) {
  for (const [i, device] of a.devices.entries()) {
    const num = a.index + '-' + (i + 1)
    const ice = device.kind === 'ice'
    const bin = device.kind === 'recycle'
    const title: [string, string, string] = bin
      ? ['分类回收箱 ' + a.index, 'Recycling ' + a.index, '分別回収ボックス ' + a.index]
      : ice ? ['冰淇淋自贩机', 'Ice Cream Machine', 'アイスクリーム自販機']
        : ['饮料自贩机 ' + num, 'Drinks Machine ' + num, '飲料自動販売機 ' + num]
    const location = '从站台西端起第 ' + a.index + ' 组'
    const en = 'Bank ' + a.index + ' from the west end'
    stop(a, device.id, device.u, 1.46, bin ? 0.66 : 0.838, 1.33, title, bin
      ? [location + '，自贩机旁的分类回收箱。', en + ', next to the vending machines.']
      : ice ? ['11 番站台木饰面凹位内，饮料机旁的粉色冰淇淋机。', 'The pink machine beside the drinks vendor in the wood-lined bay.']
        : [location + '的 curico 饮料机。', en + ' of the platform, at the curico machines.'],
      bin ? ['ごみ箱', '垃圾箱'] : ice ? ['冷饮', 'ice cream'] : ['CURICO', '自动贩卖机', '自販機', 'vending'])
  }
}

// The push button and call grille form a single fixed passenger unit.
// Its index is counted along the platform, not a number printed on site.
const consoles = platformEmergencyUnits.filter((a) => a.hasButton || a.hasIntercom)
for (const n of new Set(consoles.map((a) => a.platform))) {
  const line = consoles.filter((a) => a.platform === n).sort((a, b) => a.x - b.x)
  for (const [i, a] of line.entries()) {
    const column = a.host === 'fixture'
    const j = i + 1
    const u = column ? -0.14 : a.mountOffsetX - 1.08
    const v = column ? -1.21 : 0
    stop(a, a.id, a.stand?.[0] ?? u, a.stand?.[1] ?? v, column ? 0.52 : 1.0, 0.92,
      ['紧急按钮与通话器 ' + j, 'Emergency Unit ' + j, '非常ボタン・インターホン ' + j],
      ['从站台西端起第 ' + j + ' 处紧急设备。', 'Emergency button and intercom, position ' + j + ' from the west end.'],
      ['SOS', '紧急通话', '紧急停车', '非常停止ボタン', 'intercom'])
  }
}
