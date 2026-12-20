import type { BoardRequest } from './boardQueue.ts'
import { station } from './station.ts'
import { landmarks } from './landmarks.ts'
import { district } from './district.ts'
import { light, ground } from './environment.ts'
import { skyline } from './city.ts'
import { surfaces } from './materials.ts'
import { streets } from './street.ts'
import type { UrbanData } from './urbanData.ts'
import type { CityAssets } from './city.ts'
import { parkland } from './parkland.ts'
import { loadTogether } from '../../core/lifecycle.ts'
import { posters, preparePosters } from './posters.ts'
import { stationLifts } from './jrLiftArt.ts'
import { cabinLayer } from '../../core/lift.ts'

import type { RenderSettings } from '../../core/resolution.ts'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import type { Scene } from 'three'
import type { Frame } from '../../core/frameData.ts'
import * as world from './world.ts'

export async function buildScene(
  scene: Scene,
  textures: KTX2Loader,
  display: RenderSettings,
  signal: AbortSignal,
  districtData: Promise<readonly [UrbanData, CityAssets]>,
  enqueueShaders: () => void,
  boards: BoardRequest,
) {
  signal.addEventListener(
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
  const { stone, road } = await surfaces(textures, signal)
  const reflect = ground(scene, stone, display)
  const stationClock = station(scene)
  // The lights, environment, and PBR maps are now final. Let the driver
  // compile the station while the CPU builds the district, then the city.
  enqueueShaders()
  const skylineLife = landmarks(scene)
  const animate = district(scene, boards)
  enqueueShaders()
  const [data, assets] = await districtData
  signal.throwIfAborted()
  const [city, traffic, park] = await loadTogether([
    skyline(scene, road, signal, assets),
    streets(scene, data, road),
    parkland(scene, data),
  ])
  return ({ time, p: position, ride, liftIndex, cars }: Frame) => {
    // Structured cloning does not preserve references to the local lift banks.
    if (ride) ride.lift = world.lifts[liftIndex]
    lift(time, position, ride)
    city(position)
    traffic(time, position, cars)
    park(time, position)
    illuminate(time, position, ride?.moving)
    stationClock(time, position)
    skylineLife(time, position)
    animate(time, position)
    return reflect(position)
  }
}
