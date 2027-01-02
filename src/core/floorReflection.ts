import * as T from 'three'
import { interleavedNoise, type HalfPrepass } from './halfPrepass.ts'

// Extremal world Y of all four corner rays, including roll, asymmetric
// projections and subpixel jitter. The tagged paving is top-facing only.
function floorVisible(camera: T.PerspectiveCamera, floorY: number) {
  const world = camera.matrixWorld.elements, lens = camera.projectionMatrix.elements
  const x = world[1] / lens[0], y = world[5] / lens[5]
  const center = x * lens[8] + y * lens[9] - world[9]
  const span = Math.abs(x) + Math.abs(y)
  const low = center - span, high = center + span
  const height = world[13] - floorY
  // Allow for the paving's small height offset and grazing edge pixels.
  return height >= -0.02 &&
    height + low * (low < 0 ? camera.far : camera.near) <= 0.02 &&
    height + high * (high > 0 ? camera.far : camera.near) >= -0.02
}

// Trace only the horizontal, polished receivers tagged by the paving shader.
export function floorReflection(camera: T.PerspectiveCamera, hdr: T.WebGLRenderTarget) {
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const up = new T.Vector3()
  const material = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    uniforms: {
      source: { value: hdr.texture },
      depthMap: { value: hdr.depthTexture },
      lens: { value: camera.projectionMatrix },
      inverseLens: { value: camera.projectionMatrixInverse },
      floorNormal: { value: up },
    },
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      varying vec2 v;
      uniform highp sampler2D source,depthMap;
      uniform mat4 lens,inverseLens;
      uniform vec3 floorNormal;
      ${interleavedNoise}
      void main(){
        gl_FragColor=vec4(0.);
        ivec2 cell=ivec2(gl_FragCoord.xy);
        float depth=texelFetch(depthMap,cell,0).r;
        if(depth==0. || depth>=50. || texelFetch(source,cell,0).a>=0.) return;
        vec2 slope=(v*2.-1.)*vec2(inverseLens[0][0],inverseLens[1][1])+inverseLens[3].xy;
        vec3 origin=vec3(slope,-1.)*depth;
        if(dot(origin,floorNormal)>=0.) return;
        vec3 ray=reflect(normalize(origin),floorNormal);
        float reach=32.;
        if(ray.z>0.) reach=min(reach,(-.1-origin.z)/ray.z);
        if(reach<=.05) return;
        vec4 endClip=lens*vec4(origin+reach*ray,1.);
        // Interpolate reciprocal ray depth, compare by multiplication against
        // the cached positive scene depth (zero is sky, never a crossing).
        vec3 start=vec3(v,1./depth);
        vec3 delta=vec3(.5+.5*endClip.xy/endClip.w,1./endClip.w)-start;
        vec2 edge=mix(v,1.-v,step(vec2(0.),delta.xy));
        vec2 span=edge/max(abs(delta.xy),vec2(.000001));
        delta*=min(1.,min(span.x,span.y));
        // Spend more samples near contact. Stop at the first crossing, then
        // reject large depth discontinuities instead of reflecting occluders.
        // Do not mistake the receiver's own half-resolution cell for a hit.
        vec2 extent=abs(delta.xy)*vec2(textureSize(depthMap,0));
        float lo=.5/max(.0001,max(extent.x,extent.y));
        if(lo>=1.) return;
        float jitter=interleavedNoise()*.95;
        for(int i=1;i<=18;i++){
          float s=(float(i)-jitter)/(18.-jitter);
          float hi=s*(.30+.70*s);
          if(hi<=lo) continue;
          vec3 q=start+hi*delta;
          float sceneZ=textureLod(depthMap,q.xy,0.).r;
          if(sceneZ==0. || sceneZ*q.z>=1.){lo=hi;continue;}
          for(int j=0;j<3;j++){
            float mid=.5*(hi+lo);
            vec3 point=start+mid*delta;
            float z=textureLod(depthMap,point.xy,0.).r;
            if(z>0. && z*point.z<1.){hi=mid;q=point;sceneZ=z;}
            else lo=mid;
          }
          float gap=1./q.z-sceneZ;
          float thickness=.12+.022/q.z;
          vec2 border=min(q.xy,1.-q.xy);
          float confidence=(1.-smoothstep(.25*thickness,thickness,gap))
            *smoothstep(.002,.065,min(border.x,border.y))
            *(1.-smoothstep(30.,50.,-origin.z));
          // Premultiply confidence before the roughness filter. Missing rays
          // then fade into the existing environment lighting without dark rims.
          gl_FragColor=vec4(textureLod(source,q.xy,0.).rgb,1.)*confidence;
          return;
        }
      }`,
  })
  return {
    target,
    material,
    prepare(floorY?: number | null) {
      if (floorY === null || (floorY !== undefined && !floorVisible(camera, floorY))) {
        target.setSize(1, 1)
        return false
      }
      target.setSize(Math.max(1, hdr.width >> 1), Math.max(1, hdr.height >> 1))
      up.setFromMatrixColumn(camera.matrixWorldInverse, 1).normalize()
      return true
    },
    bind(renderer: T.WebGLRenderer, half: HalfPrepass) {
      material.uniforms.source.value = half.halfColor
      material.uniforms.depthMap.value = half.depthNormal
      if (renderer.properties.has(target)) {
        renderer.setRenderTarget(target)
        return
      }
      // r187 generates a full chain on allocation. Defer that first generation
      // until the draw ends, after limiting this texture to the sampled LODs.
      target.texture.generateMipmaps = false
      try {
        renderer.setRenderTarget(target)
      } finally {
        target.texture.generateMipmaps = true
      }
      const gl = renderer.getContext() as WebGL2RenderingContext
      const { __webglTexture } = renderer.properties.get(target.texture) as { __webglTexture: WebGLTexture }
      const max = Math.min(3, Math.floor(Math.log2(Math.max(target.width, target.height))))
      renderer.state.bindTexture(gl.TEXTURE_2D, __webglTexture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, max)
      renderer.state.unbindTexture()
    },
    dispose() {
      material.dispose()
      target.dispose()
    },
  }
}
