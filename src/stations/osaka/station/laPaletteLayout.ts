import { footprint, type Point, type Rect, type Spawn } from '../../../core/world.ts'
import { floorplan } from '../../../kit/floorplan.ts'
import { customerArea } from './diningLayout.ts'

export const paletteBounds: Rect = { y:0, x0:10, x1:38.496, z0:40.66, z1:48.986 }
export const palettePlan = floorplan()
const g = palettePlan.at()
const { x0,x1,z0,z1,y } = paletteBounds
export const paletteShell = { h:4.17, floor:0.026, wall:0.224 }
const { h,wall } = paletteShell
const west=x0+wall, east=x1-wall, south=z1-wall, north=z0+wall
const bendX=35.6, bendZ=42.1, postBack=41.55

// Central Court 28. The 2014 structural drawing and JR cross-aisle map
// agree on the piers and splay, not the names of the present tenants.
export const paletteOutline: Point[] = [[x0,z0],[bendX,z0],[x1,bendZ],[x1,z1],[x0,z1]]
export const paletteSplay: Point[] = [[bendX,z0],[x1,bendZ],[east,bendZ],[bendX,north]]
palettePlan.fixtures.push({...footprint(y,paletteSplay),height:h})

function fixture(x0:number,x1:number,z0:number,z1:number,height=h) {
  palettePlan.fixtures.push({x0,x1,z0,z1,y,height})
  return {x0,x1,z0,z1,x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,h:height}
}
export type PaletteFixture = ReturnType<typeof fixture>
export const paletteWalls = [
  fixture(x0,west,postBack,z1), fixture(west,east,south,z1), fixture(east,x1,bendZ,z1),
]
export const palettePiers = [
  fixture(x0,10.98,z0,postBack), fixture(16.15,17.13,z0,postBack),
  fixture(22.41,23.43,z0,postBack), fixture(28.38,29.96,z0,postBack), fixture(34.58,bendX,z0,postBack),
]
const [a,b,c,d,e] = palettePiers
export const paletteWindows = [fixture(a.x1,b.x0,z0,north),fixture(d.x1,e.x0,z0,north)]
// Only the two photographed open bays face the tactile strip. The
// lateral display cases and the entire south party wall stay closed.
export const paletteBays = [[b.x1,c.x0],[c.x1,d.x0]].map(([left,right])=>({
  x:(left+right)/2, w:right-left, z:z0+0.36, yaw:Math.PI,
}))
export const paletteEntry = {
  basket:fixture(b.x1,17.68,40.86,41.65,1.16),
  market:fixture(21.8,c.x0,40.86,41.65,2.08),
  bags:fixture(c.x1,23.99,40.86,41.8,1.55),
  beauty:fixture(27.84,d.x0,40.86,41.8,1.95),
}
export const paletteIsland = { x:paletteBays[0].x, z:42.84, radius:0.91, sides:32, h:2.171 }
const island=paletteIsland
const rim = Array.from({length:island.sides},(_,i):Point=>{
  const a=2*Math.PI*i/island.sides
  return [island.x+island.radius*Math.sin(a),island.z+island.radius*Math.cos(a)]
})
palettePlan.fixtures.push({...footprint(y,rim),height:island.h})

// The operator's photograph shows cosmetics, WiFiBOX, then ChargeSPOT
// when looking out toward the passage. The exact pier and shelf runs
// are approximated; neither machine is accessible through the glass.
export const paletteRental = {
  cosmetics:fixture(d.x0,28.94,postBack,42.05,1.91),
  wifi:fixture(28.94,29.5,postBack,42.05,1.73),
  charge:fixture(29.5,30.06,postBack,42.05,1.63),
}
export const paletteTill = fixture(14.47,17.91,47.11,south,1.504)
export const paletteStaff: (Spawn & {role:'retail'})[] = [{
  x:paletteTill.x, z:paletteTill.z+0.186, y, yaw:Math.PI, role:'retail',
}]
export const paletteCases = {
  windows:paletteWindows.map(r=>fixture(r.x0,r.x1,north,postBack,1.873)),
  west:fixture(west,10.76,postBack,48.23,2.354),
  east:fixture(37.74,east,bendZ,48.23,2.354),
  left:fixture(west,paletteTill.x0,48.23,south,2.354),
  right:fixture(paletteTill.x1,east,48.23,south,2.354),
}
export const paletteShelves = [
  fixture(12.3,13.39,43.02,45.5,1.441), fixture(14.95,16.04,43.02,45.5,1.602),
  fixture(19.44,22.17,45.36,46.6,1.386),
  fixture(23.73,24.85,43.32,46.6,1.56), fixture(26.38,27.48,43.47,46.6,1.49),
  fixture(29.02,31.4,45.35,46.6,1.362),
  fixture(32.94,33.98,43.52,46.66,1.641), fixture(35.55,36.21,43.52,46.66,1.535),
]

const { wifi,charge } = paletteRental
const machineFace=(r:PaletteFixture,left:number,right:number)=>[{y,x0:left,x1:right,z0:r.z1+0.28,z1:r.z1+1.66}]
g.pin(y,wifi.x-0.164,wifi.z1+0.98,'laPaletteWifiBox','rail',
  'La Palette · WiFiBOX 租还机','La Palette · WiFiBOX','WiFiBOX ラ・パレット 大阪店',
  '店内靠横廊的柱子背面，黑色移动路由器租还机，与蓝色充电宝柜并排。',
  'Black Wi-Fi router rental and return terminal behind the shopfront pier, beside the blue power bank station.',
  {arrival:machineFace(wifi,wifi.x0-0.565,wifi.x1-0.001),
    aliases:['WiFiBOX','レンタルWiFi','移动 Wi-Fi','随身WiFi','router rental','Wi-Fi rental']})
g.pin(y,charge.x+0.164,charge.z1+0.98,'laPaletteChargeSpot','rail',
  'La Palette · ChargeSPOT 共享充电宝','La Palette · ChargeSPOT','ChargeSPOT ラ・パレット 大阪店',
  '店内面朝横廊，WiFiBOX 右侧的蓝色充电宝租还柜。',
  'Blue power bank rental and return station to the right of WiFiBOX when facing the passage.',
  {arrival:machineFace(charge,charge.x0,charge.x1+0.565),
    aliases:['ChargeSPOT','チャージスポット','モバイルバッテリー','共享充电宝','充电宝租还','power bank rental']})
g.pin(y,paletteTill.x,paletteTill.z0-0.81,'laPaletteCashier','mall',
  'La Palette · 收银台','La Palette · Cashier','ラ・パレット 大阪店 レジ',
  '从圆形礼品架右侧往里走，收银台在靠后墙的一侧。',
  'Pass the round gift display on the right to reach the till along the back wall.',
  {arrival:[{y,x0:paletteTill.x0,x1:paletteTill.x1,z0:paletteTill.z0-1.38,z1:paletteTill.z0-0.28}],
    aliases:['La Palette checkout','ラ・パレット レジ','La Palette 收银台']})
const sales=footprint(y,[[west,north],[bendX,north],[east,bendZ],[east,south],[west,south]])
g.pin(y,island.x+1.7,island.z,'laPalette','mall',
  'La Palette 大阪店 · 生活杂货','La Palette Osaka · Lifestyle Goods','ラ・パレット 大阪店',
  '中央厅横廊南侧，CROST 梯口以西。沿圆形陈列架两侧可进入文具、布包和生活杂货区。',
  'On the south side of the Central Court passage, west of the CROST stairs. Both sides of the round display lead to stationery, bags and gifts.',
  {arrival:[customerArea(palettePlan,sales)],
    aliases:['La Palette','LaPalette','La Palette Osaka','ラ・パレット','ラパレット','生活杂货','生活雑貨','文具','stationery','Bags & Goods']})

export const paletteViews = [
  ['la-palette-front',19.51,0,37.28,19.77,42.84,-0.046,1.895],
  ['la-palette-piers',15.34,0,38.72,21.54,41.45,-0.056,1.72],
  ['la-palette-round',18.53,0,41.37,19.77,42.84,0.247,1.043],
  ['la-palette-counter',17.69,0,45.47,16.19,47.58,0.084,1.098],
  ['la-palette-racks',11.68,0,46.63,10.47,47.97,0.148,0.947],
  ['la-palette-rental',28.44,0,43.83,29.42,41.78,0.227,1.113],
  ['la-palette-east',32.12,0,43.94,35.98,43.08,0.068,1.345],
  ['la-palette-exit',25.68,0,43.31,25.74,39.6,-0.03,1.673],
] as const
