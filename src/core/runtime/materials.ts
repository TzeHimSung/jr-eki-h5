import * as T from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { applyInstancedWorldUv, solid, steel } from '../art.ts'
import { sharedSurfacePath } from '../assets.ts'
import { loadTogether } from '../lifecycle.ts'

export async function surfaces(loader: KTX2Loader, signal: AbortSignal) {
  const used = new Set<T.Texture>()
  signal.addEventListener('abort', () => used.forEach((t) => t.dispose()), { once: true })
  async function prepare(name: string, m: T.MeshStandardMaterial) {
    const [map, normal, arm] = await loadTogether(
      (['diff', 'nor_gl', 'arm'] as const).map(async (layer) => {
        const tex = await loader.loadAsync(sharedSurfacePath(name, layer))
        used.add(tex)
        tex.wrapS = tex.wrapT = T.RepeatWrapping
        tex.anisotropy = 8
        tex.colorSpace = layer === 'diff' ? T.SRGBColorSpace : T.NoColorSpace
        return tex
      }),
    )
    m.map = map
    m.normalMap = normal
    m.normalScale.setScalar(name === 'road' ? 0.64 : 0.24)
    m.roughnessMap = m.metalnessMap = m.aoMap = arm
    m.aoMapIntensity = 0.75
    return applyInstancedWorldUv(m, 3.0)
  }
  const [stone, road] = await loadTogether([
    prepare('stone', new T.MeshStandardMaterial({ roughness: 0.46, metalness: 0.08 })),
    prepare('road', new T.MeshStandardMaterial({ roughness: 0.98 })),
    prepare('concrete', solid),
    prepare('steel', steel),
  ])
  return { stone, road }
}
