import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import * as world from './world.ts'
import { placeText } from './places.ts'
import { clockText } from './rail.ts'
import { openGraphics } from './runtime.ts'

export function enter(visit: Visit) {
  return startGame(visit, {
    world,
    japanese: '大阪駅',
    mapTitle: { 'zh-CN': '梅田地图', en: 'Umeda Map' },
    area: { 'zh-CN': '大阪 · 梅田', en: 'Osaka · Umeda' },
    home: { 'zh-CN': '北广场', en: 'North Plaza' },
    shortcut: { name: placeText.tokiPlaza.name, position: world.tokiPlaza },
    announcement: '大阪駅へようこそ。お足もとにご注意ください。',
    clockText,
    openGraphics,
  })
}
