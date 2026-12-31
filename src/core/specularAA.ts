import { ShaderChunk } from 'three'

// Geometric & normal-map specular anti-aliasing for MeshStandardMaterial / MeshPhysicalMaterial.
// Three's built-in geometryRoughness uses nonPerturbedNormal, which is constant across flat BoxGeometry
// faces (mullions, roof trusses, rails) and ignores high-frequency normal maps. Adding Tokuyoshi &
// Kaplanyan (2019) screen-space normal-variance filtering plus a gentle distant world-footprint
// roughness floor suppresses sub-pixel metallic specular shimmer across WebGL2, WebGPU Native and FSR 3.1
// with zero extra draw calls or shader variants, while leaving close-up surfaces untouched.
const anchor = 'material.roughness = min( material.roughness, 1.0 );'
const aaSnippet = `material.roughness = min( material.roughness, 1.0 );
vec3 aaDnX = dFdx( normal );
vec3 aaDnY = dFdy( normal );
float aaNormVar = 0.25 * ( dot( aaDnX, aaDnX ) + dot( aaDnY, aaDnY ) );
float aaWorldStep = max( length( dFdx( vViewPosition ) ), length( dFdy( vViewPosition ) ) );
float aaDistVar = smoothstep( 0.04, 0.28, aaWorldStep ) * 0.09 * ( 1.0 - smoothstep( 0.55, 0.85, material.roughness ) );
material.roughness = sqrt( min( material.roughness * material.roughness + min( 2.0 * aaNormVar, 0.22 ) + aaDistVar, 1.0 ) );`

const stock = ShaderChunk.lights_physical_fragment
const idx = stock.indexOf(anchor)
const stable = idx >= 0 ? stock.slice(0, idx) + aaSnippet + stock.slice(idx + anchor.length) : stock

export function withStationSpecularAA<R>(draw: () => R): R {
  if (ShaderChunk.lights_physical_fragment !== stock) return draw()
  ShaderChunk.lights_physical_fragment = stable
  try {
    return draw()
  } finally {
    ShaderChunk.lights_physical_fragment = stock
  }
}
