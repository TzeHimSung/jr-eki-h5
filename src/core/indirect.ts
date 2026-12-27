import * as T from 'three'

// Estimate the first diffuse bounce from nearby visible surfaces in linear
// HDR. Ambient occlusion remains independent. No second geometry pass.
export function indirectLight(camera: T.PerspectiveCamera, hdr: T.WebGLRenderTarget, stabilize = false) {
  let target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  let history = stabilize ? target.clone() : null
  const stats = { reused: 0, resets: 0 }
  const previousVP = new T.Matrix4()
  const previousEye = new T.Vector3()
  const previousRotation = new T.Quaternion()
  let valid = false, layer = -1, revision = -1, level: number | null = null
  const material = new T.ShaderMaterial({
    defines: stabilize ? { LIGHT_HISTORY: 1 } : {},
    toneMapped: false,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      source: { value: hdr.texture },
      oldLight: { value: history?.texture },
      reuse: { value: false },
      fromView: { value: new T.Matrix4() },
      depths: { value: hdr.depthTexture },
      inverseLens: { value: camera.projectionMatrixInverse },
    },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `
      varying vec2 v;
      uniform mat4 inverseLens;
      uniform sampler2D source,depths;
      #ifdef LIGHT_HISTORY
        uniform sampler2D oldLight;
        uniform mat4 fromView;
        uniform bool reuse;
        vec3 stabilizeBounce(vec3 p, vec3 current, vec2 pixel){
          if(!reuse) return current;
          // Perspective clip.w is linear eye depth, also stored in alpha.
          vec4 clip=fromView*vec4(p,1.);
          if(clip.w<=0. || clip.w>40.) return current;
          vec2 prev=.5+.5*clip.xy/clip.w;
          vec2 coord=(prev/pixel-.5)*.5/vec2(textureSize(oldLight,0));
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
      vec3 positionAt(vec2 uv) {
        float z=textureLod(depths,uv,0.).r;
        #ifndef USE_REVERSED_DEPTH_BUFFER
          z=z*2.-1.;
        #endif
        vec4 p=inverseLens*vec4(uv*2.-1.,z,1.);
        return p.xyz/max(.0001,p.w);
      }
      vec3 slope(vec2 uv,vec3 p,vec2 stepUV) {
        vec3 a=positionAt(uv+stepUV)-p, b=p-positionAt(uv-stepUV);
        return abs(a.z)<abs(b.z)?a:b;
      }
      void main(){
        vec2 pixel=1./vec2(textureSize(depths,0));
        vec2 uv=(floor(v/pixel)+.5)*pixel;
        vec3 p=positionAt(uv);
        gl_FragColor=vec4(0.,0.,0.,-p.z);
        if(-p.z>40.) return;
        vec3 n=cross(slope(uv,p,vec2(pixel.x,0.)),slope(uv,p,vec2(0.,pixel.y)));
        n*=inversesqrt(max(dot(n,n),1.e-16));
        vec2 radius=min(vec2(.18),.85/(-p.z*vec2(inverseLens[0][0],inverseLens[1][1])));
        float phase=6.283185*fract(dot(floor(gl_FragCoord.xy),vec2(.7548777,.5698403)));
        vec2 dir=vec2(cos(phase),sin(phase));
        vec3 incoming=vec3(0.);
        for(int i=0;i<10;i++){
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          float r=(float(i)+.7)*.1;
          vec2 q=uv+dir*radius*r*r;
          if(any(lessThan(q,pixel)) || any(greaterThan(q,1.-pixel))) continue;
          vec3 d=positionAt(q)-p;
          float d2=dot(d,d);
          float facing=dot(n,d)-.015;
          // A zero weight needs neither the midpoint depth nor the HDR colour.
          if(facing<=0. || d2>=4.) continue;
          float weight=facing*inversesqrt(d2+.002);
          weight*=1.-smoothstep(.18,4.,d2);
          // Reject a bright donor hidden by a nearer object halfway along the ray.
          float midZ=2.*p.z*(p.z+d.z)/(2.*p.z+d.z);
          weight*=1.-smoothstep(.09,.36,positionAt(mix(uv,q,.5)).z-midZ);
          incoming+=min(textureLod(source,q,0.).rgb,vec3(3.))*weight;
        }
        vec3 bounce=incoming*(.065*(1.-smoothstep(24.,40.,-p.z)));
        #ifdef LIGHT_HISTORY
          bounce=stabilizeBounce(p,bounce,pixel);
        #endif
        gl_FragColor.rgb=bounce;
      }`,
  })
  return {
    get target() { return target },
    stats,
    material,
    reset() { valid = false },
    prepare(floor: number | null, nextRevision: number) {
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
    },
    dispose() {
      material.dispose()
      target.dispose()
      history?.dispose()
    },
  }
}

// Filter in the low-resolution grid, comparing every neighbour against the
// full-resolution receiver depth so color cannot bleed across silhouettes.
export const gatherBounce = `
  uniform sampler2D bounce;
  uniform mat4 inverseLens;
  uniform bool useBounce;
  vec3 indirect(vec2 uv,float z){
    float depth=1./max(.0001,inverseLens[2][3]*clipDepth(z)+inverseLens[3][3]);
    if(depth>40.) return vec3(0.);
    vec2 texel=1./vec2(textureSize(bounce,0));
    vec2 center=uv/texel;
    vec3 sum=vec3(0.);
    float total=.001;
    for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
      vec2 at=floor(center)+vec2(float(x),float(y))+.5;
      vec4 light=textureLod(bounce,at*texel,0.);
      vec2 delta=at-center;
      float w=exp2(-dot(delta,delta)*.86-abs(light.a-depth)/(.025+.012*depth));
      sum+=light.rgb*w;
      total+=w;
    }
    return sum/max(.8,total);
  }`
