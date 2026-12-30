import { Group, type Object3D } from 'three'
import { Batch, glow, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { glaze, Shop, plaque } from '../districts/interiors/interiorArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { bridgeMachines, bridgeWashrooms, infoAed } from './bridgeServiceLayout.ts'
import { drawCareBasins } from './careFixtures.ts'
import { drawCareSuite } from './centralCareArt.ts'
import { drawWallFacility } from './midoSouthDetailsArt.ts'
import { equipmentArt } from './publicEquipmentArt.ts'

type Bank = (typeof bridgeWashrooms)[number]
const ivory = 0xf1ebe0,
  charcoal = 0x303539

function washroom(parent: Group, bank: Bank, room: Bank['rooms'][number]) {
  const side = new Group()
  parent.add(side)
  const { x, women, width, dir, entry, door, walls, cubicles, sinks } = room
  const { h, z0, z1 } = bank
  side.position.set(x, 12, z1)
  const b = new Batch(side)
  const accent = women ? 0xb23650 : 0x2e6a9f
  for (const wall of walls) {
    const { u, v, w, d, t } = wall
    b.block(u, t / 2, v, w - 0.008, t - 0.009, d - 0.007, t < h ? accent : ivory, glaze)
    b.block(u, 0.101, v, w, 0.192, d, 0x504e48, steel)
  }
  b.block(0, h - 0.162, (z0 - z1) / 2, width - 0.024, 0.27, z1 - z0 - 0.014, ivory)
  b.block(0, h - 0.392, -0.069, width, 0.742, 0.143, charcoal)
  b.block(0, h - 0.779, 0.014, width - 0.024, 0.024, 0.064, 0xfff0d4, glow)
  b.block(entry, 2.433, -0.062, door + 0.091, 0.132, 0.131, charcoal)
  const jp = women ? '女性トイレ' : '男性トイレ'
  b.wall(
    0,
    2.879,
    0.013,
    2.82,
    0.512,
    0,
    umedaFaceMaterial(
      { jp, en: women ? 'Women' : 'Men', icons: [women ? 'restroomF' : 'restroomM'], align: 'center' },
      2.82,
      0.512,
      'jrDark',
      'Bridge washroom ' + room.id,
    ),
  )
  const panelX = entry - dir * (door / 2 + 0.362)
  b.block(panelX, 1.283, 0.013, 0.564, 2.501, 0.039, accent)
  for (let i = 0; i < 9; i++) {
    const u = panelX - dir * (0.414 + 0.152 * i)
    if (Math.abs(u) < width / 2 - 0.073) b.block(u, 1.33, 0.039, 0.061, 2.415, 0.081, i % 2 ? 0x90684b : 0xc3956e)
  }
  for (const end of [-1, 1]) {
    b.block(entry + end * (door / 2 - 0.008), 1.216, -0.062, 0.049, 2.431, 0.186, 0x859093, steel)
    b.block((end * width) / 4, h - 0.317, -2.409, 0.074, 0.03, 1.273, 0xffecd0, glow)
  }
  b.block(0, 1.528, cubicles.v, cubicles.w - 0.015, 3.049, cubicles.d - 0.06, charcoal)
  const pitch = (cubicles.w - 0.666) / 4
  for (let i = 0; i < 4; i++) {
    const u = dir * 0.283 + (i - 1.5) * pitch,
      v = cubicles.v + 0.357
    b.block(u, 1.157, v, pitch - 0.021, 2.12, 0.046, 0xd0c4af)
    b.block(u + 0.344, 1.083, v + 0.034, 0.042, 0.178, 0.047, charcoal, steel)
    b.block(u + 0.322, 2.263, v + 0.035, 0.133, 0.055, 0.024, accent)
  }
  const van = new Group()
  van.position.set(sinks.u, 0, sinks.v)
  van.rotation.y = (dir * Math.PI) / 2
  side.add(van)
  const pb = new Batch(van)
  drawCareBasins(
    pb,
    [{ x0: -sinks.d / 2, x1: sinks.d / 2, z0: -sinks.w / 2, z1: sinks.w / 2, count: 3, dir: 1 }],
    glaze,
    2.985,
  )
  pb.finish()
  b.finish()
}

function bankArt(parent: Object3D, bank: Bank) {
  const group = new Group()
  group.name = bank.isPaid ? 'Bridge Gate washrooms' : 'Sky gallery washrooms'
  parent.add(group)
  const doors = bank.rooms.map((r) => {
    washroom(group, bank, r)
    return drawCareSuite(group, r.care)
  })
  return (p: Pos) => {
    group.visible = Math.abs(p.y - 12) < 13 && Math.hypot(p.x - (bank.x0 + bank.x1) / 2, p.z - bank.z1) < 153
    if (group.visible) for (const move of doors) move(p)
  }
}

export function bridgeServiceArt(parent: Object3D) {
  const group = new Group()
  group.name = 'Bridge information desk and service cabinets'
  parent.add(group)
  const terminals = equipmentArt(group, bridgeMachines)
  drawWallFacility(group, infoAed)
  const furniture = new Shop(group)
  const locker = bridgeMachines.find((m) => m.id === 'bridgeLockerW')!
  const b = furniture.at(locker)
  b.block(0, 14.118, 0, locker.w, 0.161, 0.66, charcoal, steel)
  b.stamp(plaque('コインロッカー  W', 'Coin Lockers', '#353a3b', '#fffbf2', 598, 82), 0, 14.117, 0.342, 2.427, 0.157)
  furniture.compile()
  const wash = bridgeWashrooms.map((k) => bankArt(parent, k))
  return (p: Pos) => {
    group.visible = Math.abs(p.y - 12) < 13 && Math.hypot(p.x, p.z) < 164
    if (group.visible) terminals(p)
    for (const show of wash) show(p)
  }
}
