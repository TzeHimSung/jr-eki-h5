import { ShaderChunk } from 'three'

// WebGL2 PCF already bilinearly filters four depth comparisons per fetch.
// Pair the inner and outer texels on each axis to evaluate a separable
// [k, 1, k] kernel in four fetches. Offsets are locked to the light grid:
// rotating the camera never rotates a screen-space noise pattern over it.
const filter = `if ( frustumTest ) {
  if (shadowRadius < 1.0) {
    shadow = texture(shadowMap, shadowCoord.xyz);
  } else {
    float k = min(shadowRadius / 2.7, 1.0);
    vec2 grid = shadowCoord.xy * shadowMapSize - 0.5;
    vec2 f = fract(grid);
    vec2 center = floor(grid) + 0.5;
    vec2 lo = 1.0 + k - f, hi = k + f;
    vec2 a = (center - k * (1.0 - f) / lo) / shadowMapSize;
    vec2 b = (center + 1.0 + k * f / hi) / shadowMapSize;
    vec2 weight = hi / (1.0 + 2.0 * k);
    float z = shadowCoord.z;
    shadow = mix(
      mix(texture(shadowMap, vec3(a, z)), texture(shadowMap, vec3(b.x, a.y, z)), weight.x),
      mix(texture(shadowMap, vec3(a.x, b.y, z)), texture(shadowMap, vec3(b, z)), weight.x),
      weight.y
    );
  }
}
`

// Preserve Three's frustum tests, reverse-Z bias, strength and other light
// types. Fall back to stock PCF if a future version changes the chunk.
const stock = ShaderChunk.shadowmap_pars_fragment
const fn = stock.indexOf('float getShadow( sampler2DShadow')
const start = stock.indexOf('if ( frustumTest )', fn)
const end = stock.indexOf('return mix( 1.0, shadow, shadowIntensity );', start)
const stable =
  fn >= 0 && start > fn && end > start && end < stock.indexOf('#elif', start)
    ? stock.slice(0, start) + filter + stock.slice(end)
    : stock

// Shader chunks are shared by all renderers in a JS realm. Scope the
// replacement to synchronous program creation, including nested mirrors.
export function withStationPCF<R>(draw: () => R): R {
  if (ShaderChunk.shadowmap_pars_fragment !== stock) return draw()
  ShaderChunk.shadowmap_pars_fragment = stable
  try {
    return draw()
  } finally {
    ShaderChunk.shadowmap_pars_fragment = stock
  }
}
