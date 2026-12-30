import { Group, type Object3D } from 'three'
import { glow, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { plaque, side, Shop, terminal, windowGlass } from '../districts/interiors/interiorArt.ts'
import { bridgeBankDevices, innerHeart, outerHeart } from './bridgeRetailLayout.ts'
import { exchangeKiosk } from './currencyExchange.ts'
import { cooler, sevenStripe, snacks } from './jrKonbini.ts'
import { automaticDoor } from './publicDoor.ts'
import { equipmentArt } from './publicEquipmentArt.ts'
import { bridgePublic, type Stand } from './jrStandsLayout.ts'

const nickel = 0xb4b6b1,
  bone = 0xf2f0e8
const tillSign = plaque('お会計', 'CHECKOUT', '#168058', '#fffffa', 262, 108)

function glazed(b: Shop, lo: number, hi: number) {
  const w = hi - lo,
    u = (lo + hi) / 2
  b.block(u, 1.164, -0.079, w, 2.284, 0.028, 0xc6e4eb, windowGlass)
  for (const y of [0.064, 2.274]) b.block(u, y, -0.084, w, 0.074, 0.126, nickel, steel)
  b.stamp(sevenStripe, u, 0.993, -0.046, w - 0.018, 0.094)
  for (const x of [lo + 0.024, hi - 0.024]) b.block(x, 1.172, -0.081, 0.046, 2.253, 0.106, nickel, steel)
}

export function bridgeConvenience(b: Shop, site: Stand) {
  const { doors, shelf, till, cold, dry, exchange } = site === bridgePublic ? outerHeart : innerHeart
  const inner = site.width / 2 - 0.236
  if (site === bridgePublic) {
    const [left, right] = doors
    glazed(b, -inner, left.left)
    glazed(b, left.right, -0.185)
    glazed(b, 0.185, right.left)
    glazed(b, right.right, inner)
    b.block(0, 1.159, -0.109, 0.361, 2.295, 0.204, bone)
    b.block(0, 0.117, -0.106, 0.378, 0.189, 0.211, nickel, steel)
  } else if (exchange) {
    snacks(b, -3.92, -0.123, 1.063, 5, 54)
    exchangeKiosk(b.at(exchange))
  }
  const n = 2
  for (let j = 0; j < n; j++) {
    const x = cold.x + ((j - 0.5) * cold.w) / n
    cooler(b, x, cold.z + 0.273, cold.w / n - 0.012, site.id + j)
  }
  snacks(b.at({ ...dry, yaw: side }), 0, 0.31, dry.d, 7, 5)
  const central = b.at(shelf)
  snacks(central, 0, 0.426, shelf.w, 5, 11)
  snacks(central.at({ x: 0, z: 0, yaw: Math.PI }), 0, 0.425, shelf.w, 4, 24)
  const checkout = b.at(till)
  checkout.block(0, 0.475, 0, till.w, 0.927, 0.602, 0xac8d65)
  checkout.block(0, 0.09, 0, till.w, 0.114, 0.625, 0x4a423b)
  checkout.block(0, 0.933, 0, till.w, 0.051, till.d, 0xf3f2ed)
  terminal(checkout, -0.32, 0.968, 0.04, tillSign)
  checkout.block(0.561, 0.985, 0.148, 0.357, 0.043, 0.22, nickel, steel)
  checkout.stamp(tillSign, 0, 2.028, 0.044, 0.815, 0.294)
  for (const x of [-0.33, 0.33]) checkout.block(x, 2.26, 0.036, 0.016, 0.192, 0.017, nickel, steel)
  for (let j = -2; j <= 2; j++) {
    b.block(j * 1.731, 2.313, -1.959, 0.076, 0.023, 2.512, 0xfff6e7, glow)
  }
}

export function bridgeStoreEquipment(parent: Object3D) {
  const bank = new Group()
  bank.name = 'Bridge convenience store terminals'
  parent.add(bank)
  const show = equipmentArt(bank, bridgeBankDevices)
  const doors = outerHeart.doors.map((d) => automaticDoor(bank, { ...d.leaf, height: 2.166, stripe: 0x277e58 }))
  return (p: Pos) => {
    bank.visible = p.y >= 4.5 && p.y <= 21 && Math.abs(p.x - 14) < 144 && Math.abs(p.z + 4) < 147
    if (!bank.visible) return
    show(p)
    for (const move of doors) move(p)
  }
}
