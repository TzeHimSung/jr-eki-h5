import type { BoardRequest } from '../../core/runtime/boardQueue.ts'
import type { DeviceHooks } from '../../core/runtime/device.ts'
import { surfaces } from '../../core/runtime/materials.ts'
import { station } from './station/station.ts'
import { stationGlazing } from './station/glazing.ts'
import { landmarks } from './districts/umekita/landmarks.ts'
import { district } from './district.ts'
import { light, ground } from './station/environment.ts'
import { skyline } from './city/city.ts'
import { streets } from './city/street.ts'
import type { UrbanData } from '../../kit/city/types.ts'
import type { CityAssets } from './city/city.ts'
import type { BakedCity } from '../../kit/city/types.ts'
import type { OsakaBoardFace } from './workers/boards.worker.ts'
import { parkland } from './districts/umekita/parkland.ts'
import { loadTogether } from '../../core/lifecycle.ts'
import { posters, preparePosters } from './signage/posters.ts'
import { stationLifts } from './lifts/jrLiftArt.ts'
import { cabinLayer } from '../../core/lift.ts'
import { serviceScreens } from './station/serviceScreens.ts'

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
  districtData: Promise<readonly [UrbanData | undefined, CityAssets]>,
  enqueueShaders: () => void,
  boards: BoardRequest<OsakaBoardFace>,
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
  const preparePanes = stationGlazing(scene, signal)
  preparePanes()
  // The lights, environment, and PBR maps are now final. Let the driver
  // compile the station while the CPU builds the district, then the city.
  enqueueShaders()
  const skylineLife = landmarks(scene)
  const animate = district(scene, boards)
  const service = serviceScreens(scene, signal)
  preparePanes()
  enqueueShaders()
  const [data, assets] = await districtData
  signal.throwIfAborted()
  const [city, traffic, park] = await loadTogether([
    skyline(scene, road, signal, assets),
    streets(scene, data!, road),
    parkland(scene, data!),
  ])
  preparePanes()
  return ({ time, p: position, ride, liftIndex, cars, exhibit }: Frame) => {
    // Structured cloning does not preserve references to the local lift banks.
    if (ride) ride.lift = world.lifts[liftIndex]
    lift(time, position, ride)
    city(position)
    traffic(time, position, cars)
    park(time, position)
    illuminate(time, position, ride?.moving, exhibit)
    stationClock(time, position)
    skylineLife(time, position)
    animate(time, position, exhibit)
    service(time, position)
    return reflect(position)
  }
}

export const osakaDeviceHooks: DeviceHooks<BakedCity, UrbanData, OsakaBoardFace> = {
  buildScene: ({ scene, textures, display, signal, district: districtData, enqueueShaders, boards }) =>
    buildScene(scene, textures, display, signal, districtData, enqueueShaders, boards),
  inspectStation(scene, gl, { w, h }) {
    const herbis = scene.getObjectByName('HERBIS transfer cabin')?.visible
    let cabinColors = 0
    if (herbis) {
      const row = new Uint8Array(w * 4)
      gl.readPixels(0, Math.floor(h * 0.61), w, 1, gl.RGBA, gl.UNSIGNED_BYTE, row)
      cabinColors = new Set(new Uint32Array(row.buffer)).size
    }
    return {
      herbis,
      cabinColors,
      jr: scene.getObjectByName('JR platform cabin')?.visible,
      express: scene.getObjectByName('South express cabin')?.visible,
    }
  },
}
