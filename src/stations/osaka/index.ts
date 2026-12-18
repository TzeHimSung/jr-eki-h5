import type { Visit } from '../registry.ts'
import { startGame } from '../../core/game.ts'
import * as world from './world.ts'
import { placeText } from './places.ts'
import { station } from './station.ts'
import { landmarks } from './landmarks.ts'
import { district } from './district.ts'
import { light, ground } from './environment.ts'
import { skyline } from './city.ts'
import { surfaces } from './materials.ts'
import { clockText } from './rail.ts'
import { streets } from './street.ts'
import { urbanData } from './urbanData.ts'
import { parkland } from './parkland.ts'
import { loadTogether } from '../../core/lifecycle.ts'
import { posters, preparePosters } from './posters.ts'
import { stationLifts } from './jrLiftArt.ts'
import { cabinLayer } from '../../core/lift.ts'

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
    async build(scene, textures, display) {
      visit.signal.addEventListener(
        'abort',
        () => {
          posters.length = 0
        },
        { once: true },
      )
      preparePosters()
      const illuminate = light(scene, display)
      const lift = stationLifts(scene)
      scene.traverse((o) => {
        if (o.type === 'HemisphereLight' || o.type === 'DirectionalLight') o.layers.enable(cabinLayer)
      })
      const { stone, road } = await surfaces(textures, visit.signal)
      const reflect = ground(scene, stone, display)
      const stationClock = station(scene)
      const skylineLife = landmarks(scene)
      const animate = district(scene)
      const data = await urbanData()
      world.streetMap.roads = data.street
      world.streetMap.parks = data.landscape.filter((a) =>
        ['water', 'park', 'grass', 'wood'].includes(a.type),
      )
      visit.signal.addEventListener(
        'abort',
        () => {
          world.streetMap.roads = []
          world.streetMap.parks = []
          world.streetMap.vehicle = undefined
        },
        { once: true },
      )
      const [city, traffic, park] = await loadTogether([
        skyline(scene, road, visit.signal),
        streets(scene, data, road),
        parkland(scene, data),
      ])
      return (time, position, ride) => {
        lift(time, position, ride)
        city(position)
        traffic(time, position)
        park(time, position)
        illuminate(time, position, ride?.moving)
        reflect(position)
        stationClock(time, position)
        skylineLife(time, position)
        animate(time, position)
      }
    },
  })
}
