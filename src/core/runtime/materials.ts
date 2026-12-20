import * as T from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { solid, steel } from '../art.ts'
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
    m.normalScale.setScalar(name === 'road' ? 0.64 : name === 'steel' ? 0.11 : 0.24)
    m.roughnessMap = m.metalnessMap = m.aoMap = arm
    m.aoMapIntensity = 0.75
    // The same unit cube represents both a mullion and a concrete wall.
    // Project its UVs using the dimensions of the individual instance.
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `
        #include <uv_vertex>
        #ifdef USE_INSTANCING
          vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          vec2 scaled=uv*max(vec2(.1),vec2(abs(normal.x)>.7?s.z:s.x,abs(normal.y)>.7?s.z:s.y)/3.);
          vMapUv=scaled;vAoMapUv=scaled;vMetalnessMapUv=scaled;vNormalMapUv=scaled;vRoughnessMapUv=scaled;
        #endif`,
      )
    }
    m.needsUpdate = true
    return m
  }
  const [stone, road] = await loadTogether([
    prepare('stone', new T.MeshStandardMaterial({ roughness: 0.46, metalness: 0.08 })),
    prepare('road', new T.MeshStandardMaterial({ roughness: 0.98 })),
    prepare('concrete', solid),
    prepare('steel', steel),
  ])
  return { stone, road }
}
