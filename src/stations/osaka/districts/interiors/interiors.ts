import * as T from 'three'
import type { Pos } from '../../../../core/world.ts'
import { apple, muji, tea, books, corner, snack } from './interiorLayout.ts'
import { Shop, shell } from './interiorArt.ts'
import { appleStore } from './interiorApple.ts'
import { mujiStore } from './interiorMuji.ts'
import { bookshop } from './interiorBooks.ts'
import { teaStore } from './interiorTea.ts'
import { pizzeria } from './interiorCorner.ts'
import { snackHall } from './interiorSnack.ts'

export function publicInteriors(scene: T.Scene) {
  const rooms = [
    [apple, 0xe9d1a5, 0x312d29, 0x292829, 4.68, appleStore],
    [muji, 0xddd9cc, 0xd7d5d0, 0x48433a, 3.56, mujiStore],
    [tea, 0xd8d8c3, 0xe3e3dc, 0x565149, 3.05, teaStore],
    [books, 0xe2d6bd, 0xdacebb, 0x8a7966, 2.94, bookshop],
    [corner, 0xaf8f74, 0x252426, 0x343031, 3.25, pizzeria],
    [snack, 0xe4d4b7, 0x433933, 0x4d4644, 2.95, snackHall],
  ] as const
  const groups = rooms.map(([room, wall, ceiling, frame, lintel, furnish]) => {
    const { site, y, w, d } = room
    const group = new T.Group()
    group.name = room.id
    group.rotation.y = site.yaw
    group.position.set(site.x, y, site.z)
    scene.add(group)
    const b = new Shop(group)
    shell(b, room, wall, ceiling, frame, lintel)
    furnish(b)
    const detail = b.compile()
    const x = site.x - (Math.sin(site.yaw) * d) / 2,
      z = site.z - (Math.cos(site.yaw) * d) / 2
    return { group, detail, x, y, z, radius: Math.hypot(w, d) / 2, ticks: b.ticks }
  })
  return (time: number, p: Pos) => {
    for (const { group, detail, x, y, z, radius, ticks } of groups) {
      const distance = Math.hypot(p.x - x, p.z - z) - radius
      group.visible = Math.abs(p.y - y) < 4.4 && distance < 59
      detail.visible = group.visible && distance < 31
      if (detail.visible) for (const tick of ticks) tick(time)
    }
  }
}
