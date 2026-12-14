import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import * as world from './world.ts'
import { placeText } from './places.ts'
import { station } from './station.ts'
import { district } from './district.ts'
import { light, ground } from './environment.ts'
import { skyline } from './city.ts'
import { surfaces } from './materials.ts'
import { clockText } from './rail.ts'
import { streets } from './street.ts'
import { loadTogether } from '../../core/lifecycle.ts'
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
    clockText,
    async build(scene, textures) {
      visit.signal.addEventListener(
        'abort',
        () => {
          posters.length = 0
        },
        { once: true },
      )
      preparePosters()
      const illuminate = light(scene)
      const { stone, road } = await surfaces(textures, visit.signal)
      const reflect = ground(scene, stone)
      const landmarks = station(scene)
      const animate = district(scene)
      const [city, traffic] = await loadTogether([skyline(scene, road), streets(scene)])
      return (time, position) => {
        city(position)
        traffic(time, position)
        illuminate(time, position)
        reflect(position)
        landmarks(time, position)
        animate(time, position)
      }
    },
  })
}
