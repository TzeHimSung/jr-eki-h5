import * as T from 'three'

// Trace only the horizontal, polished receivers tagged by the paving shader.
// The HDR target is already resolved by the time we sample it. No second view,
// normal buffer, or material prepass is needed.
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
      uniform sampler2D source,depthMap;
      uniform mat4 lens,inverseLens;
      uniform vec3 floorNormal;
      float clipDepth(float z){
        #ifdef USE_REVERSED_DEPTH_BUFFER
          return z;
        #else
          return z*2.-1.;
        #endif
      }
      // Reciprocal view distance, like UV, is linear along the projected ray.
      float surface(vec2 uv){
        float z=clipDepth(textureLod(depthMap,uv,0.).r);
        return inverseLens[2][3]*z+inverseLens[3][3];
      }
      void main(){
        gl_FragColor=vec4(0.);
        ivec2 size=textureSize(depthMap,0);
        ivec2 cell=ivec2(v*vec2(size));
        if(texelFetch(source,cell,0).a>=0.) return;
        vec2 uv=(vec2(cell)+.5)/vec2(size);
        vec4 p=inverseLens*vec4(uv*2.-1.,clipDepth(texelFetch(depthMap,cell,0).r),1.);
        if(p.w<.02 || dot(p.xyz,floorNormal)>=0.) return;
        vec3 origin=p.xyz/p.w;
        vec3 ray=reflect(normalize(origin),floorNormal);
        float reach=32.;
        if(ray.z>0.) reach=min(reach,(-.1-origin.z)/ray.z);
        if(reach<=.05) return;
        vec4 endClip=lens*vec4(origin+reach*ray,1.);
        vec3 start=vec3(uv,p.w);
        vec3 delta=vec3(.5+.5*endClip.xy/endClip.w,1./endClip.w)-start;
        vec2 edge=mix(uv,1.-uv,step(vec2(0.),delta.xy));
        vec2 span=edge/max(abs(delta.xy),vec2(.000001));
        delta*=min(1.,min(span.x,span.y));
        // Spend more samples near contact. Stop at the first crossing, then
        // reject large depth discontinuities instead of reflecting occluders.
        float lo=0.;
        for(int i=1;i<=20;i++){
          float s=float(i)/20.;
          float hi=s*(.35+.65*s);
          vec3 q=start+hi*delta;
          float sceneZ=surface(q.xy);
          if(sceneZ<=q.z){lo=hi;continue;}
          for(int j=0;j<4;j++){
            float mid=.5*(hi+lo);
            vec3 point=start+mid*delta;
            float z=surface(point.xy);
            if(z>point.z){hi=mid;q=point;sceneZ=z;}
            else lo=mid;
          }
          float gap=1./q.z-1./sceneZ;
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
    prepare() {
      target.setSize(Math.max(1, hdr.width >> 1), Math.max(1, hdr.height >> 1))
      up.setFromMatrixColumn(camera.matrixWorldInverse, 1).normalize()
    },
    dispose() {
      material.dispose()
      target.dispose()
    },
  }
}
