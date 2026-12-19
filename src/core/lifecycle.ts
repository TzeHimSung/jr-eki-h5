import * as T from 'three'
import { releaseDrawingSurface } from './canvas.ts'
import { Reflector } from 'three/addons/objects/Reflector.js'

// Wait for the other loaders to finish before cleaning up a failed visit.
// A late GLB or city response must never add objects to an already disposed scene.
export async function loadTogether<T extends readonly unknown[]>(
  tasks: readonly [...T],
): Promise<{ [K in keyof T]: Awaited<T[K]> }> {
  try {
    return await Promise.all(tasks)
  } catch (error) {
    await Promise.allSettled(tasks)
    throw error
  }
}

// Temporary variants can be detached from their meshes on the last frame.
// Own them with the scene so that shared textures are still disposed once.
const detached = new WeakMap<T.Scene, Set<T.Material>>()
export function retainMaterial(scene: T.Scene, material: T.Material) {
  let set = detached.get(scene)
  if (!set) detached.set(scene, (set = new Set()))
  set.add(material)
}
export function disposeScene(scene: T.Scene, renderer: T.WebGLRenderer) {
  const geometries = new Set<T.BufferGeometry>()
  const materials = detached.get(scene) ?? new Set<T.Material>()
  detached.delete(scene)
  const textures = new Set<T.Texture>()
  const skeletons = new Set<T.Skeleton>()
  if (scene.environment) textures.add(scene.environment)
  if (scene.background instanceof T.Texture) textures.add(scene.background)
  scene.traverse((object) => {
    if (object instanceof T.DirectionalLight || object instanceof T.SpotLight) object.shadow.dispose()
    if (object instanceof T.SkinnedMesh) skeletons.add(object.skeleton)
    if (object instanceof T.InstancedMesh) object.dispose()
    if (object instanceof T.Mesh && object.customDepthMaterial) materials.add(object.customDepthMaterial)
    if (object instanceof T.Mesh || object instanceof T.Sprite) {
      geometries.add(object.geometry)
      if (object instanceof Reflector) {
        // The reflector owns its color attachment. Its baked texture belongs to the level.
        const bake = object.userData.bake
        if (bake) textures.add(bake)
        materials.add(object.material as T.Material)
        object.dispose()
      } else {
        for (const m of Array.isArray(object.material) ? object.material : [object.material]) materials.add(m)
      }
    }
  })
  for (const m of materials) {
    for (const prop of Object.values(m)) if (prop instanceof T.Texture) textures.add(prop)
    if (m instanceof T.ShaderMaterial)
      for (const { value } of Object.values(m.uniforms)) if (value instanceof T.Texture) textures.add(value)
    m.dispose()
  }
  for (const s of skeletons) s.dispose()
  for (const t of textures) {
    t.dispose()
    if (t instanceof T.CanvasTexture) releaseDrawingSurface(t.image)
  }
  for (const g of geometries) g.dispose()
  scene.environment = null
  scene.clear()
  renderer.dispose()
  renderer.forceContextLoss()
}
