import * as T from 'three'
import { interleavedNoise, viewSpace, type HalfPrepass } from './halfPrepass.ts'

const estimate = `
  varying vec2 v;
  uniform highp sampler2D depthNormal;
  ${viewSpace}
  ${interleavedNoise}
  // Cosine of the highest horizon on one side of a view-aligned slice.
  float horizon(vec3 p,vec3 eye,vec2 stepUV,float tangent,float jitter,vec2 size){
    float h=tangent;
    for(int i=0;i<3;i++){
      float r=(float(i)+jitter)/3.;
      vec2 uv=(floor((v+stepUV*r*r)*size)+.5)/size;
      if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.)))) break;
      float z=textureLod(depthNormal,uv,0.).r;
      if(z==0. || abs(z+p.z)>.65) continue;
      vec3 d=viewPosition(uv,z)-p;
      float d2=dot(d,d);
      if(d2<1.e-7) continue;
      // Bias by roughly one half-float depth ULP on distant flat surfaces.
      float cosine=(dot(eye,d)-.002-.0006*z)*inversesqrt(d2);
      h=max(h,mix(cosine,tangent,smoothstep(.06,.64,d2)));
    }
    return h;
  }
  float gtao(vec3 p,vec3 n){
    float noise=interleavedNoise();
    float angle=noise*1.57079633;
    vec2 dir=vec2(cos(angle),sin(angle));
    vec3 eye=normalize(-p);
    vec2 size=vec2(textureSize(depthNormal,0));
    vec2 radius=.32/(-p.z*projParams.xy);
    float visibility=0.;
    for(int i=0;i<2;i++){
      vec3 axis=normalize(vec3(dir,0.)-eye*dot(dir,eye.xy));
      vec2 normal=normalize(vec2(dot(n,axis),max(.0001,dot(n,eye))));
      float jitter=.55+.45*fract(noise*5.17+float(i)*.5);
      vec2 h=vec2(horizon(p,eye, dir*radius,-normal.x,jitter,size),
                  horizon(p,eye,-dir*radius, normal.x,jitter,size));
      // Integrate the projected cosine-weighted visible arc between horizons.
      h=clamp(h,-1.,1.);
      vec2 arc=acos(h)-h*sqrt(max(vec2(0.),1.-h*h));
      visibility+=.5*dot(normal,vec2(arc.x-arc.y,2.-dot(h,h)));
      dir=vec2(-dir.y,dir.x);
    }
    return clamp(.5*visibility,0.,1.);
  }
  #ifdef WITH_BOUNCE
    uniform sampler2D source;
    #ifdef LIGHT_HISTORY
      uniform sampler2D oldLight;
      uniform mat4 fromView;
      uniform bool reuse;
      vec3 stabilizeBounce(vec3 p,vec3 current){
        if(!reuse) return current;
        vec4 clip=fromView*vec4(p,1.);
        if(clip.w<=0. || clip.w>40.) return current;
        vec2 coord=.5+.5*clip.xy/clip.w;
        if(any(lessThanEqual(coord,vec2(0.))) || any(greaterThanEqual(coord,vec2(1.)))) return current;
        vec4 old=textureLod(oldLight,coord,0.);
        float gap=abs(old.a-clip.w)/(.02+.006*clip.w);
        float motion=length((coord-v)*vec2(textureSize(oldLight,0)));
        vec3 limit=.015+.35*current;
        vec3 delta=old.rgb-current;
        float change=max(abs(delta.r),max(abs(delta.g),abs(delta.b)));
        float w=.72*(1.-smoothstep(.5,1.5,gap))*(1.-smoothstep(.04,.16,change));
        return current+w*(1.-smoothstep(24.,72.,motion))*clamp(delta,-limit,limit);
      }
    #endif
    vec3 incomingLight(vec3 p,vec3 n){
      if(-p.z>=40.) return vec3(0.);
      vec2 pixel=1./vec2(textureSize(depthNormal,0));
      vec2 radius=min(vec2(.18),.85/(-p.z*projParams.xy));
      float phase=6.283185*fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.5698403)));
      vec2 dir=vec2(cos(phase),sin(phase));
      vec3 incoming=vec3(0.);
      for(int i=0;i<10;i++){
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        float r=(float(i)+.7)*.1;
        vec2 q=v+dir*radius*r*r;
        if(any(lessThan(q,pixel)) || any(greaterThan(q,1.-pixel))) continue;
        float z=textureLod(depthNormal,q,0.).r;
        if(z==0.) continue;
        vec3 d=viewPosition(q,z)-p;
        float d2=dot(d,d);
        float facing=dot(n,d)-.015;
        if(facing<=0. || d2>=4.) continue;
        float weight=facing*inversesqrt(d2+.002)*(1.-smoothstep(.18,4.,d2));
        // Reject bright donors hidden by an occluder halfway along the ray.
        float mid=textureLod(depthNormal,mix(v,q,.5),0.).r;
        if(mid>0.) weight*=1.-smoothstep(.09,.36,2.*p.z*z/(p.z-z)-mid);
        incoming+=min(textureLod(source,q,0.).rgb,vec3(3.))*weight;
      }
      vec3 bounce=incoming*(.065*(1.-smoothstep(24.,40.,-p.z)));
      #ifdef LIGHT_HISTORY
        bounce=stabilizeBounce(p,bounce);
      #endif
      return bounce;
    }
  #endif
  void main(){
    vec4 surface=texelFetch(depthNormal,ivec2(gl_FragCoord.xy),0);
    if(surface.r==0.){
      #ifdef WITH_BOUNCE
        gl_FragColor=vec4(0.,0.,0.,1.);
      #else
        gl_FragColor=vec4(1.);
      #endif
      return;
    }
    vec3 p=viewPosition(v,surface.r);
    float ao=gtao(p,surface.gba);
    #ifdef WITH_BOUNCE
      gl_FragColor=vec4(incomingLight(p,surface.gba),ao);
    #else
      gl_FragColor=vec4(ao);
    #endif
  }`

// Filter both signals with the same depth/normal weights. Store receiver
// depth beside filtered RGB for history rejection and four-fetch upsampling.
const bilateral = `
  uniform highp sampler2D depthNormal;
  uniform sampler2D raw;
  #ifdef WITH_BOUNCE
    layout(location=1) out vec4 filteredAO;
  #endif
  void main(){
    ivec2 p=ivec2(gl_FragCoord.xy);
    vec4 center=texelFetch(depthNormal,p,0);
    if(center.r==0.){
      #ifdef WITH_BOUNCE
        gl_FragColor=vec4(0.);
        filteredAO=vec4(1.);
      #else
        gl_FragColor=vec4(1.);
      #endif
      return;
    }
    ivec2 last=textureSize(depthNormal,0)-1;
    vec4 sum=texelFetch(raw,p,0);
    float total=1.;
    float scale=1./(.018+.009*center.r);
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
      if(x==0 && y==0) continue;
      ivec2 q=clamp(p+ivec2(x,y),ivec2(0),last);
      vec4 s=texelFetch(depthNormal,q,0);
      float cosine=clamp(dot(s.gba,center.gba),0.,1.);
      float w=(x==0 || y==0)?.65:.42;
      w*=exp2(-abs(s.r-center.r)*scale)*pow(cosine,8.);
      sum+=texelFetch(raw,q,0)*w;
      total+=w;
    }
    sum/=total;
    #ifdef WITH_BOUNCE
      gl_FragColor=vec4(sum.rgb,center.r);
      filteredAO=vec4(sum.a);
    #else
      gl_FragColor=sum;
    #endif
  }`

export function indirectLight(camera: T.PerspectiveCamera, hdr: T.WebGLRenderTarget, stabilize = false) {
  const nearest = { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter } as const
  const rawAO = new T.WebGLRenderTarget(1, 1, { ...nearest, format: T.RedFormat })
  const filteredAO = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, format: T.RedFormat })
  const rawLight = new T.WebGLRenderTarget(1, 1, { ...nearest, type: T.HalfFloatType })
  let target = new T.WebGLRenderTarget(1, 1, { ...nearest, type: T.HalfFloatType, count: 2 })
  const ao = target.textures[1]
  ao.format = T.RedFormat
  ao.type = T.UnsignedByteType
  ao.minFilter = ao.magFilter = T.LinearFilter
  let history = stabilize ? target.clone() : null
  const stats = { reused: 0, resets: 0 }
  const previousVP = new T.Matrix4()
  const previousEye = new T.Vector3()
  const previousRotation = new T.Quaternion()
  let valid = false, layer = -1, revision = -1, level: number | null = null
  const depthNormal = { value: null as T.Texture | null }
  const projParams = { value: new T.Vector4() }
  const common = {
    toneMapped: false,
    depthWrite: false,
    depthTest: false,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  }
  const material = new T.ShaderMaterial({
    ...common,
    defines: stabilize ? { WITH_BOUNCE: 1, LIGHT_HISTORY: 1 } : { WITH_BOUNCE: 1 },
    uniforms: {
      depthNormal, projParams,
      source: { value: null },
      oldLight: { value: history?.texture },
      reuse: { value: false },
      fromView: { value: new T.Matrix4() },
    },
    fragmentShader: estimate,
  })
  const aoOnly = new T.ShaderMaterial({
    ...common, uniforms: { depthNormal, projParams }, fragmentShader: estimate,
  })
  function filter(raw: T.WebGLRenderTarget, withBounce: boolean) {
    return new T.ShaderMaterial({
      ...common,
      defines: withBounce ? { WITH_BOUNCE: 1 } : {},
      uniforms: { depthNormal, raw: { value: raw.texture } },
      fragmentShader: bilateral,
    })
  }
  const lightPass = {
    raw: rawLight, material, filter: filter(rawLight, true),
    get target() { return target },
    get ao() { return target.textures[1] },
  }
  const aoPass = {
    raw: rawAO, material: aoOnly, filter: filter(rawAO, false),
    target: filteredAO, ao: filteredAO.texture,
  }

  function reset() {
    valid = false
    material.uniforms.oldLight.value = null
    material.uniforms.reuse.value = false
    target.setSize(1, 1)
    history?.setSize(1, 1)
    rawLight.setSize(1, 1)
  }
  function prepare(floor: number | null, nextRevision: number) {
    const w = Math.max(1, hdr.width >> 1), h = Math.max(1, hdr.height >> 1)
    if (history) {
      const reuse = valid && w === target.width && h === target.height && floor === level &&
        camera.layers.mask === layer && nextRevision === revision &&
        camera.position.distanceToSquared(previousEye) < 1 &&
        Math.abs(camera.quaternion.dot(previousRotation)) > 0.996
      if (reuse) stats.reused++
      else stats.resets++
      const next = history
      history = target
      target = next
      material.uniforms.oldLight.value = reuse ? history.texture : null
      material.uniforms.reuse.value = reuse
      material.uniforms.fromView.value.multiplyMatrices(previousVP, camera.matrixWorld)
      previousVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      previousEye.copy(camera.position)
      previousRotation.copy(camera.quaternion)
      layer = camera.layers.mask
      level = floor
      revision = nextRevision
      valid = true
    }
    target.setSize(w, h)
  }
  return {
    get target() { return target },
    stats,
    material,
    reset,
    prepare,
    materials: [material, aoOnly, lightPass.filter, aoPass.filter],
    frame(half: HalfPrepass, useBounce: boolean, floor: number | null, revision: number) {
      depthNormal.value = half.depthNormal
      projParams.value = half.projParams
      const { width, height } = half.target
      if (useBounce) {
        prepare(floor, revision)
        material.uniforms.source.value = half.halfColor
        rawLight.setSize(width, height)
        rawAO.setSize(1, 1)
        filteredAO.setSize(1, 1)
        return lightPass
      }
      reset()
      rawAO.setSize(width, height)
      filteredAO.setSize(width, height)
      return aoPass
    },
    dispose() {
      material.dispose()
      aoOnly.dispose()
      lightPass.filter.dispose()
      aoPass.filter.dispose()
      rawLight.dispose()
      rawAO.dispose()
      filteredAO.dispose()
      target.dispose()
      history?.dispose()
    },
  }
}

export const gatherBounce = `
  uniform sampler2D bounce;
  uniform mat4 inverseLens;
  uniform bool useBounce;
  vec3 indirect(vec2 uv,float z){
    float depth=1./max(.0001,inverseLens[2][3]*clipDepth(z)+inverseLens[3][3]);
    if(depth>=40.) return vec3(0.);
    ivec2 size=textureSize(bounce,0);
    vec2 center=uv*vec2(size)-.5;
    ivec2 first=ivec2(floor(center));
    vec2 f=fract(center);
    vec3 sum=vec3(0.);
    float total=0.;
    for(int y=0;y<2;y++) for(int x=0;x<2;x++){
      ivec2 p=clamp(first+ivec2(x,y),ivec2(0),size-1);
      vec4 light=texelFetch(bounce,p,0);
      vec2 w=mix(1.-f,f,vec2(x,y));
      float weight=w.x*w.y*exp2(-abs(light.a-depth)/(.025+.012*depth));
      sum+=light.rgb*weight;
      total+=weight;
    }
    return sum/max(.2,total);
  }`
