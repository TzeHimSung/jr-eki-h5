struct Surface { base:vec4f, emit:vec4f, options:vec4f, uvx:vec4f, uvy:vec4f }
struct Light { pos:vec4f, rgb:vec4f }
struct Camera {
 vp:mat4x4f, eye:vec4f, fog:vec4f, sky:vec4f, ground:vec4f,
 lights:array<Light,8>
}
@group(0) @binding(0) var<uniform> camera:Camera;
@group(0) @binding(1) var<storage,read> models:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> ids:array<u32>;
@group(0) @binding(3) var<storage,read> materials:array<Surface>;
@group(0) @binding(9) var albedo:texture_2d_array<f32>;
@group(0) @binding(10) var arms:texture_2d_array<f32>;
@group(0) @binding(11) var normals:texture_2d_array<f32>;
@group(0) @binding(12) var tiles:sampler;
@group(0) @binding(13) var boards:texture_2d_array<f32>;
@group(0) @binding(14) var environment:texture_2d<f32>;
struct Vary {
 @builtin(position) projected:vec4f, @location(0) world:vec3f, @location(1) normal:vec3f,
 @location(2) base:vec4f, @location(3) @interpolate(flat) emit:vec4f, @location(4) uv:vec2f,
 @location(5) @interpolate(flat) options:vec4f
}
fn safeNorm(v:vec3f)->vec3f{return v*inverseSqrt(max(dot(v,v),1e-20));}
@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,@location(3) coord:vec2f,@builtin(instance_index) i:u32)->Vary {
 let k=ids[i];let model=models[k];let world=model*vec4f(p,1.);let s=materials[k];
 let a=model[0].xyz;let b=model[1].xyz;let d=model[2].xyz;
 let dims=max(vec3f(dot(a,a),dot(b,b),dot(d,d)),vec3f(1e-16));
 let normal=safeNorm(mat3x3f(cross(b,d),cross(d,a),cross(a,b))*n);
 var uv=coord;
 if(s.uvy.w>0.){let span=sqrt(dims);uv*=vec2f(select(span.x,span.z,abs(n.x)>.7),select(span.y,span.z,abs(n.y)>.7))/3.;}
 let tc=vec3f(uv,1.);
 let col=s.base.rgb*select(vec3f(1.),c,s.options.y>0.);
 return Vary(camera.vp*world,world.xyz,normal,vec4f(col,s.base.w),s.emit,vec2f(dot(s.uvx.xyz,tc),dot(s.uvy.xyz,tc)),vec4f(s.options.x,s.uvx.w,s.options.zw));
}
const invPi=.31830988618;
fn brdf(N:vec3f,V:vec3f,L:vec3f,f0:vec3f,kd:vec3f,a2:f32)->vec3f {
 let H=safeNorm(V+L);
 let nl=saturate(dot(N,L));let nv=saturate(dot(N,V));let nh=saturate(dot(N,H));let vh=saturate(dot(V,H));
 let F=f0+(1.-f0)*pow(1.-vh,5.);
 let den=(a2-1.)*nh*nh+1.;
 let D=invPi*a2/max(den*den,1e-10);
 let G=.5/max(nl*sqrt(a2+(1.-a2)*nv*nv)+nv*sqrt(a2+(1.-a2)*nl*nl),1e-6);
 return (kd*invPi+D*G*F)*nl;
}
fn envmap(v:vec3f,level:f32)->vec3f {
 let uv=vec2f(atan2(v.z,v.x)*.5*invPi+.5,asin(clamp(v.y,-1.,1.))*invPi+.5);
 return textureSampleLevel(environment,tiles,uv,level).rgb*camera.sky.w;
}
@fragment fn fs(v:Vary,@builtin(front_facing) front:bool)->@location(0) vec4f {
 let p=v.world;let V=safeNorm(camera.eye.xyz-p);
 let face=select(-1.,1.,front);
 var N=safeNorm(v.normal)*face;
 let dx=dpdx(p);let dy=dpdy(p);let du=dpdx(v.uv);let dv=dpdy(v.uv);
 let fresnelRough=max(abs(dpdx(N)),abs(dpdy(N)));
 let nonPerturbed=N;
 let code=i32(v.options.w);
 var color=v.base.rgb;var rough=v.base.a;var metal=v.emit.a;var ao=1.;
 if(code>0){
  color*=textureSampleGrad(albedo,tiles,v.uv,code-1,du,dv).rgb;
  let arm=textureSampleGrad(arms,tiles,v.uv,code-1,du,dv).rgb;
  rough*=arm.g;metal*=arm.b;ao=mix(1.,arm.r,.75);
  let nm=textureSampleGrad(normals,tiles,v.uv,code-1,du,dv).rgb*2.-1.;
  let r=cross(dy,N);let u=cross(N,dx);
  let t=r*du.x+u*dv.x;let b=r*du.y+u*dv.y;
  let scale= -face*inverseSqrt(max(max(dot(t,t),dot(b,b)),1e-20));
  N=safeNorm((t*nm.x+b*nm.y)*(v.options.y*scale)+N*nm.z);
 }
 if(code<0){
  let id=u32(-1-code);
  let st=vec2f(v.uv.x,1.-v.uv.y);
  let uv=clamp(st,vec2f(.5/256.,.5/128.),vec2f(1.-.5/256.,1.-.5/128.));
  color*=textureSampleLevel(boards,bilinear,(vec2f(f32(id%8u),f32((id/8u)%8u))+uv)/8.,i32(id/64u),0.).rgb;
 }
 var result=color;
 if(v.options.z<.5){
  var station=unbaked;
  if(v.options.x>.5 && camera.eye.w>.5){station=readStationLight(p,nonPerturbed);}
  rough=min(1.,max(.0525,rough)+max(fresnelRough.x,max(fresnelRough.y,fresnelRough.z)));
  let a2=rough*rough*rough*rough;
  let kd=color*(1.-metal);let f0=mix(vec3f(.04),color,metal);
  let hemi=mix(camera.ground.rgb,camera.sky.rgb,.5+.5*N.y);
  let gi=kd*((hemi*station.ambient+station.indirect)*invPi+envmap(N,6.));
  let R=safeNorm(mix(reflect(-V,N),N,rough*rough));
  let env=envmap(R,6.*rough);
  let nv=saturate(dot(N,V));let fr=f0+(max(vec3f(1.-rough),f0)-f0)*pow(1.-nv,5.);
  result=v.emit.rgb+(gi+env*fr*(1.-.48*rough))*ao;
  for(var j=0;j<8;j++){
   let light=camera.lights[j];var l=light.pos.xyz;
   var power=select(1.,station.sunlight,j==0);
   if(j>=2){
    l-=p;let d2=dot(l,l);let a=d2/(light.pos.w*light.pos.w);
    let fall=saturate(1.-a*a);power=fall*fall/max(d2,.01);
   }
   if(power>0.){result+=light.rgb.rgb*power*brdf(N,V,safeNorm(l),f0,kd,a2);}
  }
 }
 let fog=camera.fog.a/max(v.projected.w,1e-8);
 return vec4f(mix(camera.fog.rgb,result,exp(-fog*fog)),1.);
}
