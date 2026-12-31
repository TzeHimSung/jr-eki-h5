import type { Scene } from 'three'
import type { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import type { Frame } from '../../core/frameData.ts'
import { cabinLayer } from '../../core/lift.ts'
import type { RenderSettings } from '../../core/resolution.ts'
import type { BoardRequest } from '../../core/runtime/boardQueue.ts'
import type { DeviceHooks } from '../../core/runtime/device.ts'
import { surfaces } from '../../core/runtime/materials.ts'
import type { UrbanData } from '../../kit/city/types.ts'
import { skylineLite } from './city/skylineLite.ts'
import { tokyoTrafficArt } from './city/tokyoTraffic.ts'
import { imperialWestArt } from './districts/marunouchi/imperialWestArt.ts'
import { kitteArt } from './districts/marunouchi/kitteArt.ts'
import { maruShinMaruArt } from './districts/marunouchi/maruShinMaruArt.ts'
import { marunouchiArt } from './districts/marunouchi/marunouchiArt.ts'
import { nakadoriOazoForumArt } from './districts/marunouchi/nakadoriOazoForumArt.ts'
import { marunouchiSpineArt } from './districts/marunouchi/marunouchiSpineArt.ts'
import { stationHeritageArt } from './districts/marunouchi/stationHeritageArt.ts'
import { tokiaArt } from './districts/marunouchi/tokiaArt.ts'
import { tokiwabashiTerraceArt } from './districts/north/tokiwabashiTerraceArt.ts'
import { torchNihombashiArt } from './districts/north/torchNihombashiArt.ts'
import { deepLinesArt } from './districts/underground/deepLinesArt.ts'
import { firstAvenueYaechikaArt } from './districts/underground/firstAvenueYaechikaArt.ts'
import { metroInterchangeArt } from './districts/underground/metroInterchangeArt.ts'
import { daimaruArt } from './districts/yaesu/daimaruArt.ts'
import { granTokyoSouthArt } from './districts/yaesu/granTokyoSouthArt.ts'
import { yaesuDeckArt } from './districts/yaesu/yaesuDeckArt.ts'
import { yaesuEastArt } from './districts/yaesu/yaesuEastArt.ts'
import { tokyoLiftArt } from './lifts/liftArt.ts'
import { platformRoofs } from './rail/platformRoof.ts'
import { installTokyoRailHooks } from './rail/rail.ts'
import { railNetwork } from './rail/trains.ts'
import { undergroundRailNetwork } from './rail/undergroundRail.ts'
import { tokyoSignage, type TokyoBoardFace } from './signage/index.ts'
import { concourseArt } from './station/concourseArt.ts'
import { ground, light } from './station/environment.ts'
import { gatesArt } from './station/gatesArt.ts'
import { granstaArt } from './station/granstaArt.ts'
import { marunouchiBrick } from './station/marunouchiBrick.ts'
import { platformAmenitiesArt } from './station/platformAmenitiesArt.ts'
import { tokyoWorld } from './world.ts'

export async function buildScene(
  scene: Scene,
  textures: KTX2Loader,
  display: RenderSettings,
  signal: AbortSignal,
  districtData: Promise<readonly [UrbanData | undefined, { geometry: unknown; maps: Map<string, ImageBitmap> }]>,
  enqueueShaders: () => void,
  boards: BoardRequest<TokyoBoardFace>,
) {
  installTokyoRailHooks()

  const illuminate = light(scene, display)
  const updateLifts = tokyoLiftArt(scene)
  scene.traverse((o) => {
    if (o.type === 'HemisphereLight' || o.type === 'DirectionalLight') o.layers.enable(cabinLayer)
  })

  const { stone } = await surfaces(textures, signal)
  signal.throwIfAborted()

  const reflect = ground(scene, stone, display)
  const updateBrick = marunouchiBrick(scene)
  const updateConcourse = concourseArt(scene)
  const updateGransta = granstaArt(scene)
  const updateGates = gatesArt(scene)
  const updateYaesuDeck = yaesuDeckArt(scene)
  const updateDaimaru = daimaruArt(scene)
  const updateGranTokyoSouth = granTokyoSouthArt(scene)
  const updateFirstAve = firstAvenueYaechikaArt(scene)
  const updateMarunouchi = marunouchiArt(scene)
  const updateKitte = kitteArt(scene)
  const updateMaruShinMaru = maruShinMaruArt(scene)
  const updateNakadoriOazoForum = nakadoriOazoForumArt(scene)
  const updateTokia = tokiaArt(scene)
  const updateHeritage = stationHeritageArt(scene)
  const updateMarunouchiSpine = marunouchiSpineArt(scene)
  const updateImperialWest = imperialWestArt(scene)
  const updateYaesuEast = yaesuEastArt(scene)
  const updateTorchNorth = torchNihombashiArt(scene)
  const updateTokiwabashi = tokiwabashiTerraceArt(scene)
  const updateMetroInterchange = metroInterchangeArt(scene)
  const updateDeepLines = deepLinesArt(scene)
  enqueueShaders()

  platformRoofs(scene)
  const updatePlatformAmenities = platformAmenitiesArt(scene)
  const updateRail = railNetwork(scene, true)
  const updateUndergroundRail = undergroundRailNetwork(scene)
  const updateSignage = tokyoSignage(scene, boards)
  const updateSkyline = skylineLite(scene)
  const updateTraffic = tokyoTrafficArt(scene)
  enqueueShaders()

  await districtData
  signal.throwIfAborted()

  return ({ time, p: position, ride, liftIndex }: Frame) => {
    // Structured cloning across worker boundaries strips the local LiftBank reference.
    if (ride) ride.lift = tokyoWorld.lifts[liftIndex]
    updateLifts(time, position, ride)
    updateBrick(time, position)
    updateConcourse(time, position)
    updateGransta(time, position)
    updateGates(time, position)
    updateYaesuDeck(position)
    updateDaimaru(position)
    updateGranTokyoSouth(position)
    updateFirstAve(position)
    updateMarunouchi(position)
    updateKitte(position)
    updateMaruShinMaru(position)
    updateNakadoriOazoForum(position)
    updateTokia(position)
    updateHeritage(position)
    updateMarunouchiSpine(position)
    updateImperialWest(position)
    updateYaesuEast(position)
    updateTorchNorth(position)
    updateTokiwabashi(position)
    updateMetroInterchange(position)
    updateDeepLines(time, position)
    updatePlatformAmenities(position)
    updateRail(time, position)
    updateUndergroundRail(time, position)
    updateSignage(time, position)
    updateSkyline(position)
    updateTraffic(time, position)
    illuminate(time, position, ride?.moving)
    return reflect(position)
  }
}

export const tokyoDeviceHooks: DeviceHooks<unknown, UrbanData, TokyoBoardFace> = {
  buildScene: ({ scene, textures, display, signal, district, enqueueShaders, boards }) =>
    buildScene(scene, textures, display, signal, district, enqueueShaders, boards),
}
