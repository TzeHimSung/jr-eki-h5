import { gpuCarBatches } from './rail/railMotion.ts'
import type { BoardRequest } from '../../core/runtime/boardQueue.ts'
import type { OsakaBoardFace } from './workers/boards.worker.ts'
import { linksDistrict } from './districts/east/links.ts'
import { linksMidArt } from './districts/east/linksMidArt.ts'
import { linksUpperArt } from './districts/east/linksUpperArt.ts'
import { linksRespireArt } from './districts/east/linksRespireArt.ts'
import { westDistrict } from './districts/west/west.ts'
import { kitteB1Art } from './districts/west/kitteB1Art.ts'
import { kitteUpperArt } from './districts/west/kitteUpperArt.ts'
import { inogate6fArt } from './districts/west/inogate6fArt.ts'
import { publicInteriors } from './districts/interiors/interiors.ts'
import { arcades } from './districts/underground/underground.ts'
import { whityDepthArt } from './districts/underground/whityDepthArt.ts'
import { diamorDepthArt } from './districts/underground/diamorDepthArt.ts'
import { greenPlaceArt } from './districts/umekita/greenPlace.ts'
import { umekitaPlaza } from './districts/umekita/umekitaPlaza.ts'
import { grandGreenArt } from './districts/umekita/grandGreen.ts'
import { ggoSouthUpperArt } from './districts/umekita/ggoSouthUpperArt.ts'
import { ggoNorthUpperArt } from './districts/umekita/ggoNorthUpperArt.ts'
import { gfoSouthB1Art } from './districts/umekita/gfoSouthB1Art.ts'
import { gfoSouthMidArt } from './districts/umekita/gfoSouthMidArt.ts'
import { gfoSouthTopArt } from './districts/umekita/gfoSouthTopArt.ts'
import { gfoNorthB1Art } from './districts/umekita/gfoNorthB1Art.ts'
import { gfoNorthMidArt } from './districts/umekita/gfoNorthMidArt.ts'
import { gfoNorthTopArt } from './districts/umekita/gfoNorthTopArt.ts'
import { gfoInterContinentalArt } from './districts/umekita/gfoInterContinentalArt.ts'
import { grandFront } from './districts/umekita/grandFront.ts'
import { southGate } from './station/southGate.ts'
import { daimaruBasementArt } from './districts/south/daimaruBasementArt.ts'
import { daimaruLowArt } from './districts/south/daimaruLowArt.ts'
import { daimaruMidArt } from './districts/south/daimaruMidArt.ts'
import { lucuaSouth1011Art } from './districts/south/lucuaSouth1011Art.ts'
import { lucuaSouth1213Art } from './districts/south/lucuaSouth1213Art.ts'
import { granviaArt } from './districts/south/granviaArt.ts'
import { southTerraces } from './districts/south/sun.ts'
import { hanshinDistrict } from './districts/south/hanshin.ts'
import { hanshinB2Art } from './districts/south/hanshinB2Art.ts'
import { hanshinMidArt } from './districts/south/hanshinMidArt.ts'
import { hanshinUpperArt } from './districts/south/hanshinUpperArt.ts'
import { flagshipDistrict } from './districts/south/flagship.ts'
import { addHankyuUpperLinks } from './districts/south/hankyuUpperLinksArt.ts'
import { hankyuMidLowArt } from './districts/south/hankyuMidLowArt.ts'
import { hankyuMidHighArt } from './districts/south/hankyuMidHighArt.ts'
import { addHankyu9fPlaza } from './districts/south/hankyu9fPlazaArt.ts'
import { addHankyu10fSouq } from './districts/south/hankyu10fSouqArt.ts'
import { hankyuTopArt } from './districts/south/hankyuTopArt.ts'
import { depachika } from './districts/east/depachika.ts'
import { hankyuMarket } from './districts/east/hankyuMarket.ts'
import { upperDistrict } from './districts/north/northRoof.ts'
import { eastDistrict } from './districts/east/east.ts'
import { hepFiveArt } from './districts/east/hepFiveArt.ts'
import { hepNavioArt } from './districts/east/hepNavioArt.ts'
import { nuChayamachiArt } from './districts/east/nuChayamachiArt.ts'
import { estFoodhallArt } from './districts/east/estFoodhallArt.ts'
import { northReturn } from './station/midoNorth.ts'
import { midoStreetArt } from './station/midoStreet.ts'
import { halls } from './station/halls.ts'
import { buildScreens, sceneScreens } from './station/serviceScreens.ts'
import { concourseDoors } from './station/publicDoor.ts'
import type { ExhibitCue } from '../../core/exhibit.ts'
import { wayfinding } from './signage/wayfinding.ts'
import { parkBenches } from './districts/north/northFixtures.ts'
import { northDistrict } from './districts/north/northDistrict.ts'
import { perimeter1fArt } from './station/perimeter1fArt.ts'
import { posters } from './signage/posters.ts'
import * as T from 'three'
import { islands, viaductPiers, type Pos } from './world.ts'
import { bridgePiers, movingWalk } from './districts/east/eastLayout.ts'
import {
  Batch,
  contact,
  dark,
  glass,
  glow,
  random,
  steel,
  steelGray,
  warm,
} from '../../core/art.ts'
import { greeneryKit } from './districts/umekita/parkFlora.ts'
import { transport } from './rail/transport.ts'
import { carillonArt } from './districts/north/carillon.ts'
import { skyCorridorArt } from './station/skyCorridorArt.ts'
import { lucuaArt } from './districts/north/lucua.ts'
import { addLucuaUndergroundLinks } from './districts/north/lucuaUndergroundLinksArt.ts'
import { addLucuaB1 } from './districts/north/lucuaB1Art.ts'
import { addLucuaFoodHall } from './districts/north/lucuaFoodHallArt.ts'
import { addLucuaBarchica } from './districts/north/lucuaBarchicaArt.ts'
import { lucua1100MidArt } from './districts/north/lucua1100MidArt.ts'
import { lucuaEastMidArt } from './districts/north/lucuaEastMidArt.ts'
import { lucua1100UpperArt } from './districts/north/lucua1100UpperArt.ts'
import { lucuaEastUpperArt } from './districts/north/lucuaEastUpperArt.ts'
import { jrTicketing } from './station/jrTicketing.ts'
import { ekiMarcheArt } from './districts/station/ekiMarcheArt.ts'
import { crostArt } from './districts/underground/crostArt.ts'
import { borders, storefronts } from './districts/interiors/shops.ts'

export function district(scene: T.Scene, boards?: BoardRequest<OsakaBoardFace>) {
  const screens = sceneScreens(scene)
  screens.boards = boards
  const rail = transport(scene, boards, gpuCarBatches())
  const ticketing = jrTicketing()
  const hall = buildScreens(screens, () => halls(scene, ticketing))
  const ekiMarche = ekiMarcheArt(scene)
  const eastExit = midoStreetArt(scene, boards)
  const northPassage = northReturn(scene)
  const signs = wayfinding(scene)
  const lucua = lucuaArt(scene)
  const lucuaLinks = addLucuaUndergroundLinks(scene)
  const lucuaB1 = addLucuaB1(scene)
  const lucuaFoodHall = addLucuaFoodHall(scene)
  const lucuaBarchica = addLucuaBarchica(scene)
  const lucua1100Mid = lucua1100MidArt(scene)
  const lucuaEastMid = lucuaEastMidArt(scene)
  const lucua1100Upper = lucua1100UpperArt(scene)
  const lucuaEastUpper = lucuaEastUpperArt(scene)
  const carillon = carillonArt(scene)
  const skyDeck = skyCorridorArt(scene)
  const north = northDistrict(scene)
  const perimeter = perimeter1fArt(scene)
  const plaza = umekitaPlaza(scene)
  const terraces = greenPlaceArt(scene)
  const cityPark = grandGreenArt(scene)
  const ggoSouthUpper = ggoSouthUpperArt(scene)
  const ggoNorthUpper = ggoNorthUpperArt(scene)
  const grand = grandFront(scene)
  const gfoSouthB1 = gfoSouthB1Art(scene)
  const gfoSouthMid = gfoSouthMidArt(scene)
  const gfoSouthTop = gfoSouthTopArt(scene)
  const gfoNorthB1 = gfoNorthB1Art(scene)
  const gfoNorthMid = gfoNorthMidArt(scene)
  const gfoNorthTop = gfoNorthTopArt(scene)
  const gfoInterContinental = gfoInterContinentalArt(scene)
  const yodobashi = buildScreens(screens, () => linksDistrict(scene))
  const linksMid = linksMidArt(scene)
  const linksUpper = linksUpperArt(scene)
  const linksRespire = linksRespireArt(scene)
  const east = buildScreens(screens, () => eastDistrict(scene))
  const hepFive = hepFiveArt(scene)
  const hepNavio = hepNavioArt(scene)
  const nuChayamachi = nuChayamachiArt(scene)
  const estFoodhall = estFoodhallArt(scene)
  const flagship = flagshipDistrict(scene)
  const hankyuLinks = addHankyuUpperLinks(scene)
  const hankyuMidLow = hankyuMidLowArt(scene)
  const hankyuMidHigh = hankyuMidHighArt(scene)
  const hankyu9f = addHankyu9fPlaza(scene)
  const hankyu10f = addHankyu10fSouq(scene)
  const hankyuTop = hankyuTopArt(scene)
  const foodHall = depachika(scene)
  const market = hankyuMarket(scene)
  const roofs = upperDistrict(scene)
  const west = westDistrict(scene)
  const kitteB1 = kitteB1Art(scene)
  const kitteUpper = kitteUpperArt(scene)
  const inogate6f = inogate6fArt(scene)
  const hanshin = hanshinDistrict(scene)
  const hanshinB2 = hanshinB2Art(scene)
  const hanshinMid = hanshinMidArt(scene)
  const hanshinUpper = hanshinUpperArt(scene)
  const south = southGate(scene)
  const daimaruBasement = daimaruBasementArt(scene)
  const daimaruLow = daimaruLowArt(scene)
  const daimaruMid = daimaruMidArt(scene)
  const lucuaSouth1011 = lucuaSouth1011Art(scene)
  const lucuaSouth1213 = lucuaSouth1213Art(scene)
  const granvia = granviaArt(scene)
  const sun = southTerraces(scene)
  const rooms = publicInteriors(scene)
  const basement = arcades(scene)
  const whityDepth = whityDepthArt(scene)
  const diamorDepth = diamorDepthArt(scene)
  const crost = crostArt(scene)
  const b = new Batch(scene)
  borders(scene)
  const retailFloors = storefronts(scene)
  for (const [x, z] of bridgePiers) {
    b.pipe(x, -0.31, z, x, 5.88, z, 1.13, 0xa7a6a2)
    b.block(x, 5.6, z, 3.7, 0.47, 3.75, 0x777d7b)
  }
  // The curved rail slab is supplied by the track mesh. Piers clear the
  // eastern shopping arcade and the lanes under the West Gate.
  for (const [x, north, south] of viaductPiers) {
    for (const z of [north, south]) {
      b.block(x, 1.95, z, 1.16, 4.18, 1.52, 0x908e88)
      b.block(x, 3.82, z, 1.69, 0.58, 3.02, 0xa7a49e)
      b.block(x, 0.31, z, 1.44, 0.62, 1.76, 0x595c5e)
      for (const sign of [-1, 1]) b.block(x + sign * 0.6, 1.22, z, 0.055, 0.19, 1.48, 0xd9bd67)
    }
  }
  const walkway = new T.Group(),
    frame = new Batch(walkway)
  scene.add(walkway)
  walkway.position.set(movingWalk.x, 0, movingWalk.z)
  walkway.rotation.y = movingWalk.yaw
  const belts = [-1, 1].map((s) => {
    const line = new T.Group(),
      strips = new Batch(line)
    walkway.add(line)
    frame.block(s * 0.89, 0.034, 0, 1.65, 0.047, 44, 0x4e5356, steel)
    for (let j = -8; j <= 8; j++)
      frame.block(s * 0.89 + j * 0.089, 0.063, 0, 0.018, 0.009, 44, 0x9aabad, steel)
    for (let j = -44; j < 44; j++) strips.block(s * 0.89, 0.069, j * 0.495, 1.58, 0.009, 0.019, 0x1c2224)
    for (const d of [-1, 1]) frame.block(s * 0.89, 0.067, d * 22, 1.66, 0.024, 0.21, 0xeab93f)
    strips.finish()
    return { line, s }
  })
  for (const x of [-1.78, 0, 1.78]) {
    frame.block(x, 0.55, 0, 0.078, 1, 44, 0x9fc1ce, glass)
    frame.block(x, 0.132, 0, 0.151, 0.255, 44, steelGray, steel)
    frame.block(x, 0.97, 0, 0.082, 0.043, 44, warm, glow)
    frame.pipe(x, 1.063, -22, x, 1.063, 22, 0.112, 0x2d3236)
    for (let i = -22; i <= 22; i += 2) frame.block(x, 0.53, i, 0.099, 1.01, 0.064, steelGray, steel)
  }
  frame.finish()
  const {
    mat: winterMat,
    trees: winterTrees,
    lights: winterLights,
    lightMat: winterLightMat,
    grass: winterGrass,
    shrubbery: winterShrub,
  } = greeneryKit(scene)
  const islandRng = random(4913)
  for (const [idx, { x, y, z }] of islands.entries()) {
    b.block(x, y + 0.32, z, 1.66, 0.64, 5.86, 0x725540)
    b.block(x, y + 0.66, z, 1.72, 0.11, 5.92, 0xc2bca7)
    b.block(x, y + 0.72, z, 1.55, 0.04, 5.77, 0x342c22)
    for (const [t, dz] of [-1.45, 1.45].entries()) {
      const s = 0.39 + islandRng() * 0.07
      const kind = (idx + t) % 2 === 0 ? 0 : 3
      const tx = x + (islandRng() - 0.5) * 0.18
      const treeYaw = islandRng() * 6.28
      b.block(
        tx,
        y + 0.73,
        z + dz,
        s * 0.62,
        s,
        s * 0.62,
        kind === 0 ? 0xddebc7 : 0xf7ebd2,
        winterMat,
        treeYaw,
        0,
        0,
        winterTrees[kind],
      )
      b.block(
        tx,
        y + 0.73,
        z + dz,
        s * 0.62,
        s,
        s * 0.62,
        0xffd482,
        winterLightMat,
        treeYaw,
        0,
        0,
        winterLights[kind],
      )
      for (const p of [-1, 1])
        b.pipe(x + p * 0.19, y + 0.68, z + dz, x, y + 0.73 + 1.45 * s, z + dz, 0.036, 0x795638)
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) b.block(x + s * (0.88 + j * 0.1), y + 0.45, z, 0.083, 0.09, 5.5, 0xaf774b)
      b.block(x + s * 1.18, y + 0.23, z, 0.5, 0.4, 5.06, 0x544c44)
      b.block(x + s * 1.43, y + 0.37, z, 0.038, 0.044, 5.1, warm, glow)
    }
    for (let i = 0; i < 16; i++) {
      const reed = i % 4 === 0
      const sc = 0.5 + islandRng() * 0.32
      b.block(
        x + (islandRng() - 0.5) * 0.96,
        y + 0.72,
        z + ((i + 0.5) / 16 - 0.5) * 5.2,
        sc,
        reed ? sc : sc * 0.76,
        sc,
        reed ? 0xcab677 : 0xa5bc7b,
        winterMat,
        islandRng() * 6.28,
        0,
        0,
        reed ? winterGrass : winterShrub,
      )
    }
    contact(b, x, y, z, 5.8, 9.2)
  }
  // Long brass ribs and framed poster bays along the Hankyu approach.
  for (let j = 0; j < 10; j++) {
    const z = -32 + j * 7
    for (const x of [279, 313]) {
      const d = x === 279 ? 1 : -1
      b.block(x, 1.93, z, 0.39, 3.86, 0.48, 0x9c7952, steel)
      b.block(x + d * 0.17, 1.91, z, 0.09, 3.18, 0.24, 0xffd89a, glow)
      b.pipe(x, 3.23, z, x + 3 * d, 3.77, z, 0.16, 0xcbab7e, steel)
      b.wall(x + d * 0.2, 1.93, z + 2.94, 2.3, 3.37, (d * Math.PI) / 2, posters[j % 5])
    }
    b.block(296, 3.81, z, 34, 0.22, 0.29, 0x9f7d57, steel)
    b.block(296, 3.68, z, 28, 0.038, 0.15, warm, glow)
  }
  b.finish()
  const doors = concourseDoors(scene)
  gardens(scene)
  return (time: number, p: Pos, exhibit?:ExhibitCue) => {
    screens.viewer = p
    doors(p)
    hall(time, p, exhibit)
    ekiMarche(p,time)
    eastExit(time, p)
    northPassage(p)
    signs(p)
    lucua(p)
    lucuaLinks(time, p)
    lucuaB1(p)
    lucuaFoodHall(p)
    lucuaBarchica(p)
    lucua1100Mid(p)
    lucuaEastMid(p)
    lucua1100Upper(p)
    lucuaEastUpper(p)
    carillon(p)
    skyDeck(p)
    north(p)
    perimeter(time, p)
    plaza(time, p)
    terraces(p)
    cityPark(time, p)
    ggoSouthUpper(p)
    ggoNorthUpper(p)
    grand(p, time)
    gfoSouthB1(p)
    gfoSouthMid(p)
    gfoSouthTop(p)
    gfoNorthB1(p)
    gfoNorthMid(p)
    gfoNorthTop(p)
    gfoInterContinental(p)
    yodobashi(time, p)
    linksMid(p)
    linksUpper(p)
    linksRespire(p)
    east(time, p)
    hepFive(p)
    hepNavio(p)
    nuChayamachi(p)
    estFoodhall(p)
    flagship(p)
    hankyuLinks(p)
    hankyuMidLow(p)
    hankyuMidHigh(p)
    hankyu9f(p)
    hankyu10f(p)
    hankyuTop(p)
    foodHall(p)
    market(p)
    roofs(time, p)
    west(time, p)
    kitteB1(p)
    kitteUpper(p)
    inogate6f(p)
    hanshin(p)
    hanshinB2(p)
    hanshinMid(p)
    hanshinUpper(p)
    south(p)
    daimaruBasement(p)
    daimaruLow(p)
    daimaruMid(p)
    lucuaSouth1011(p)
    lucuaSouth1213(p)
    granvia(p)
    sun(time, p)
    rooms(time, p)
    basement(time, p)
    whityDepth(p)
    diamorDepth(p)
    crost(p,time)
    retailFloors(p)
    walkway.visible = Math.abs(p.y) < 7 && Math.hypot(p.x - movingWalk.x, p.z - movingWalk.z) < 120
    for (const { line, s } of belts) line.position.z = ((time * 0.83) % 0.495) * s
    rail(time, p)
  }
}

function gardens(scene: T.Scene) {
  const b = new Batch(scene)
  for (const [x, z] of parkBenches) {
    for (let j = -3; j <= 3; j++) b.block(x, 0.48, z + j * 0.105, 3.89, 0.088, 0.093, 0xb27752)
    for (const d of [-1, 1]) b.block(x + d * 1.6, 0.24, z, 0.17, 0.45, 0.67, dark)
    contact(b, x, 0, z, 5, 1.9)
  }
  b.finish(98)
}
