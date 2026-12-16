import * as T from 'three'
import type { Pos } from '../../core/world.ts'
import { sky } from './landmarkLayout.ts'
import { hep } from './hep.ts'
import { skyBuilding } from './skyBuilding.ts'

export function landmarks(scene: T.Scene) {
  const sections: { group: T.Group; site: typeof sky; range: number }[] = []
  // Local-frame batches cannot use the renderer's world-space instance culler.
  function section(site: typeof sky, range: number, world = false) {
    const group = new T.Group()
    if (!world) {
      group.position.set(site.x, 0, site.z)
      group.rotation.y = site.yaw
    }
    sections.push({ group, site, range })
    scene.add(group)
    return group
  }
  const wheel = hep(section)
  const water = skyBuilding(section(sky, 1080), section(sky, 435), section(sky, 185))
  return (time: number, p: Pos) => {
    for (const {
      group,
      range,
      site: { x, z },
    } of sections) {
      group.visible = p.y >= -1 && Math.hypot(x - p.x, z - p.z) < range
    }
    if (p.y < -1) return
    wheel(time)
    water(time)
  }
}
