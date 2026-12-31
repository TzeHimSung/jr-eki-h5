import * as T from 'three'

export const interleavedNoise = `
  float interleavedNoise(){
    return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
  }`

// Include the off-axis terms: FSR jitters the projection before each scene draw.
export const viewSpace = `
  uniform vec4 projParams;
  vec3 viewPosition(vec2 uv, float z){
    return vec3((uv*2.-1.+projParams.zw)*projParams.xy,-1.)*z;
  }`

export function halfPrepass(camera: T.PerspectiveCamera, hdr: T.WebGLRenderTarget) {
  const options = {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  } as const
  const geometry = new T.WebGLRenderTarget(1, 1, options)
  const shaded = new T.WebGLRenderTarget(1, 1, { ...options, count: 2 })
  const halfColor = shaded.textures[1]
  halfColor.minFilter = halfColor.magFilter = T.LinearFilter
  const projParams = new T.Vector4()
  const stride = new T.Vector2()
  const uniforms = {
    projParams: { value: projParams },
    stride: { value: stride },
    inverseLens: { value: camera.projectionMatrixInverse },
    depthMap: { value: hdr.depthTexture },
    source: { value: hdr.texture },
  }
  function makeMaterial(color: boolean) {
    return new T.ShaderMaterial({
      defines: color ? { HALF_COLOR: 1 } : {},
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms,
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
        uniform vec2 stride;
        uniform highp sampler2D depthMap;
        uniform mat4 inverseLens;
        #ifdef HALF_COLOR
          uniform sampler2D source;
          layout(location=1) out vec4 color;
        #endif
        ${viewSpace}
        float depthAt(ivec2 p){
          float z=texelFetch(depthMap,p,0).r;
          #ifdef USE_REVERSED_DEPTH_BUFFER
            if(z<=1.e-6) return 0.;
          #else
            if(z>=1.-1.e-6) return 0.;
            z=z*2.-1.;
          #endif
          return 1./(inverseLens[2][3]*z+inverseLens[3][3]);
        }
        // Never differentiate across the sky or off the edge of the viewport.
        vec3 slope(ivec2 p,ivec2 axis,ivec2 size,vec2 uv,vec3 center){
          float a=any(lessThan(p-axis,ivec2(0)))?0.:depthAt(p-axis);
          float b=any(greaterThanEqual(p+axis,size))?0.:depthAt(p+axis);
          vec2 stepUV=vec2(axis)/vec2(size);
          if(a>0. && (b==0. || abs(a+center.z)<abs(b+center.z)))
            return center-viewPosition(uv-stepUV,a);
          return viewPosition(uv+stepUV,b>0.?b:-center.z)-center;
        }
        void main(){
          ivec2 size=textureSize(depthMap,0);
          // At 2:1 or 4:1 the sample lies exactly on a texel boundary.
          // Use pixel coordinates so interpolation cannot tip it either way.
          ivec2 p=min(ivec2(gl_FragCoord.xy*stride),size-1);
          float z=depthAt(p);
          gl_FragColor=vec4(0.);
          #ifdef HALF_COLOR
            color=vec4(0.);
          #endif
          if(z==0.) return;
          vec2 uv=(vec2(p)+.5)/vec2(size);
          vec3 center=viewPosition(uv,z);
          vec3 dx=slope(p,ivec2(1,0),size,uv,center);
          vec3 dy=slope(p,ivec2(0,1),size,uv,center);
          gl_FragColor=vec4(z,normalize(cross(dx,dy)));
          #ifdef HALF_COLOR
            // Keep the negative paving mask paired with the same depth sample.
            color=texelFetch(source,p,0);
          #endif
        }`,
    })
  }
  const depthOnly = makeMaterial(false)
  const withColor = makeMaterial(true)
  let target = geometry
  return {
    projParams,
    halfColor,
    materials: [depthOnly, withColor],
    get target() { return target },
    get depthNormal() { return target.texture },
    prepare(fast: boolean, color: boolean) {
      const m = camera.projectionMatrix.elements
      projParams.set(1 / m[0], 1 / m[5], m[8], m[9])
      const next = color ? shaded : geometry
      if (next !== target) target.setSize(1, 1)
      target = next
      const shift = fast ? 2 : 1
      target.setSize(Math.max(1, hdr.width >> shift), Math.max(1, hdr.height >> shift))
      stride.set(hdr.width / target.width, hdr.height / target.height)
      return color ? withColor : depthOnly
    },
    dispose() {
      depthOnly.dispose()
      withColor.dispose()
      geometry.dispose()
      shaded.dispose()
    },
  }
}

export type HalfPrepass = ReturnType<typeof halfPrepass>
