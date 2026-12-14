import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import * as world from './world.ts'
import { placeText } from './places.ts'
import { station } from './station.ts'
import { district } from './district.ts'
import { light, skyline, ground, prepareFacades, clearFacades } from './environment.ts'
import { posters, preparePosters } from './posters.ts'

export function enter(visit: Visit) {
  return startGame(visit, {
    world,
    japanese: '大阪駅',
    mapTitle: { 'zh-CN': '梅田地图', en: 'Umeda Map' },
    area: { 'zh-CN': '大阪 · 梅田', en: 'Osaka · Umeda' },
    home: { 'zh-CN': '北广场', en: 'North Plaza' },
    shortcut: { name: placeText.tokiPlaza.name, position: world.tokiPlaza },
    announcement: '大阪駅へようこそ。お足もとにご注意ください。',
    async build(scene) {
      visit.signal.addEventListener(
        'abort',
        () => {
          posters.length = 0
          clearFacades()
        },
        { once: true },
      )
      preparePosters()
      prepareFacades()
      light(scene)
      const reflect = ground(scene)
      station(scene)
      const animate = district(scene)
      await skyline(scene)
      return (time, position, quality) => {
        reflect(quality, position.y)
        animate(time, position, quality)
      }
    },
  })
}
