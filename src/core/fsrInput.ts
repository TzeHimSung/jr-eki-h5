import * as T from 'three'
import { signSheet } from './printedTexture.ts'
import { fsrMipBias } from './renderPlan.ts'

// Whole signs have their own mip chains. An atlas may include unrelated
// artwork, and lowering its LOD can change every panel on the sheet.
export function prepareFsrSigns(scene: T.Scene) {
  const bias = { value: 0 }
  const stock = T.ShaderChunk.map_fragment
  const sampled = stock.replace('texture2D( map, vMapUv )', 'texture2D( map, vMapUv, fsrMipBias )')
  const patched: T.Material[] = []
  const key = () => 'fsr-sign-mip'
  const compile: T.Material['onBeforeCompile'] = (shader) => {
    if (!shader.fragmentShader.includes('#include <map_fragment>')) return
    shader.uniforms.fsrMipBias = bias
    shader.fragmentShader =
      'uniform float fsrMipBias;\n' + shader.fragmentShader.replace('#include <map_fragment>', sampled)
  }
  function prepare(m: T.Material) {
    // Leave specialized programs (including moving instances) alone. This
    // also skips shared materials already seen during an earlier batch.
    if (
      !(m instanceof T.MeshBasicMaterial) ||
      !(m.map instanceof T.CanvasTexture) ||
      m.onBeforeCompile !== T.Material.prototype.onBeforeCompile ||
      m.customProgramCacheKey !== T.Material.prototype.customProgramCacheKey ||
      !signSheet(m.map)
    )
      return
    m.onBeforeCompile = compile
    m.customProgramCacheKey = key
    m.needsUpdate = true
    patched.push(m)
  }
  return {
    get stats() {
      return { signs: patched.length, mipBias: bias.value }
    },
    collect() {
      if (sampled === stock) return
      scene.traverse((object) => {
        if (!(object instanceof T.Mesh)) return
        if (Array.isArray(object.material)) object.material.forEach(prepare)
        else prepare(object.material)
      })
    },
    configure(inputWidth: number, outputWidth: number) {
      bias.value = fsrMipBias(inputWidth, outputWidth)
    },
    dispose() {
      bias.value = 0
      for (const m of patched) {
        if (m.onBeforeCompile === compile) m.onBeforeCompile = T.Material.prototype.onBeforeCompile
        if (m.customProgramCacheKey === key) m.customProgramCacheKey = T.Material.prototype.customProgramCacheKey
        m.needsUpdate = true
      }
      patched.length = 0
    },
  }
}
