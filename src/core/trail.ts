import * as T from 'three'
import type { Pos } from './world.ts'

// Guide marks are rendered at the height of each individual tread or landing.
export function trail(scene: T.Scene) {
  const outline = new T.Shape()
  outline.moveTo(-0.36, -0.16)
  outline.lineTo(0, 0.14)
  outline.lineTo(0.36, -0.16)
  outline.lineTo(0.36, 0.02)
  outline.lineTo(0, 0.34)
  outline.lineTo(-0.36, 0.02)
  const geo = new T.ShapeGeometry(outline).rotateX(-Math.PI / 2)
  const m = new T.MeshBasicMaterial({
    color: 0xffc13c,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const arrows = new T.InstancedMesh(geo, m, 18)
  arrows.frustumCulled = false
  arrows.count = 0
  const temp = new T.Object3D()
  scene.add(arrows)
  return (route: Pos[], visible: boolean) => {
    arrows.count = 0
    if (!visible) return
    for (let i = 2; i < route.length - 1 && arrows.count < 18; i += 2) {
      const a = route[i],
        b = route[i + 1]
      if (Math.abs(a.y - route[i - 1].y) > 0.45 || Math.abs(b.y - a.y) > 0.45) break
      const dy = b.y - a.y,
        dx = b.x - a.x,
        dz = b.z - a.z
      temp.position.set(a.x, a.y + (dy ? 0.185 : 0.054), a.z)
      temp.rotation.set(Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(-dx, -dz), 0, 'YXZ')
      temp.updateMatrix()
      arrows.setMatrixAt(arrows.count++, temp.matrix)
    }
    arrows.instanceMatrix.needsUpdate = true
  }
}
