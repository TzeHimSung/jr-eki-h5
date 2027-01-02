struct Surface { base:vec4f, emit:vec4f, options:vec4f, uvx:vec4f, uvy:vec4f, extra:vec4f }
struct Light { pos:vec4f, rgb:vec4f }
struct Camera {
 vp:mat4x4f, eye:vec4f, fog:vec4f, sky:vec4f, ground:vec4f,
 lights:array<Light,8>, right:vec4f, up:vec4f
}
@group(0) @binding(0) var<uniform> camera:Camera;
@group(0) @binding(1) var<storage,read> models:array<mat4x4f>;
@group(0) @binding(2) var<storage,read> ids:array<u32>;
@group(0) @binding(3) var<storage,read> materials:array<Surface>;
@group(0) @binding(15) var<storage,read> poses:array<mat4x4f>;
@group(1) @binding(0) var albedo:texture_2d<f32>;
@group(1) @binding(1) var normals:texture_2d<f32>;
@group(1) @binding(2) var arms:texture_2d<f32>;
@group(1) @binding(3) var tiles:sampler;
@group(1) @binding(4) var spill:texture_2d<f32>;
struct Paving { transform:vec3f, originX:f32, strip:vec4f }
@group(1) @binding(5) var<uniform> paving:Paving;
@group(0) @binding(14) var environment:texture_2d<f32>;
struct Vary {
 @builtin(position) projected:vec4f, @location(0) world:vec3f, @location(1) normal:vec3f,
 @location(2) base:vec4f, @location(3) @interpolate(flat) emit:vec4f, @location(4) uv:vec2f,
 @location(5) @interpolate(flat) options:vec4f, @location(6) @interpolate(flat) opacity:vec2f,
 @location(7) @interpolate(flat) outfit:vec2f, @location(8) weave:vec2f
}
fn safeNorm(v:vec3f)->vec3f{return v*inverseSqrt(max(dot(v,v),1e-20));}
@vertex fn vs(@location(0) p:vec3f,@location(1) n:vec3f,@location(2) c:vec3f,@location(3) coord:vec2f,@location(4) skin:vec4f,@location(5) span:u32,@builtin(instance_index) i:u32)->Vary {
 let k=ids[i];var model=models[k];let s=materials[k];
 if(s.extra.x < -1.){
   let slot=u32(model[0].w);
   model[0].w=0.;
   model=poses[slot]*model;
 }
 var point=vec4f(p,1.);var normalIn=n;
 if(s.extra.x>=0.){
   let base=u32(s.extra.x);
   if(span!=0u){
     let first=span&0xffffffu;
     let weights=poses[base-1u];
     for(var j=first;j<first+(span>>24u);j++){
       let d=poses[j/4u][j%4u];
       let channel=u32(d.w);
       point+=vec4f(d.xyz*weights[channel/4u][channel%4u],0.);
     }
   }
   let pose=poses[base+u32(skin.x)]*skin.z+poses[base+u32(skin.y)]*skin.w;
   point=pose*point;
   normalIn=(pose*vec4f(n,0.)).xyz;
 }
 var world=model*point;
 if(s.options.z==2.){world=vec4f(point.xyz+camera.eye.xyz,1.);}
 let a=model[0].xyz;let b=model[1].xyz;let d=model[2].xyz;
 let dims=max(vec3f(dot(a,a),dot(b,b),dot(d,d)),vec3f(1e-16));
 if(s.options.z==4.){
  let halfSize=p.xy*sqrt(dims.xy);
  world=vec4f(model[3].xyz+camera.right.xyz*halfSize.x+camera.up.xyz*halfSize.y,1.);
 }
 let normal=safeNorm(mat3x3f(cross(b,d),cross(d,a),cross(a,b))*normalIn);
 var uv=coord;
 if(s.uvy.w>0.){let span=sqrt(dims);uv*=vec2f(select(span.x,span.z,abs(n.x)>.7),select(span.y,span.z,abs(n.y)>.7))/s.uvy.w;}
 if(s.uvy.w<0.){
  let axis=abs(normal);
  uv=select(select(world.xy,world.zy,axis.x>.7),world.xz,axis.y>.7)/(-s.uvy.w);
 }
 let tc=vec3f(uv,1.);
 let col=s.base.rgb*select(vec3f(1.),c,s.options.y>0.);
 var panel=vec2f(c.r,max(s.extra.w,f32(u32(s.options.w)>>8u)));
 var detail=vec2f(p.x+.5*p.z,p.y);
 // Facades use the original metre coordinate and flat address. Flares use
 // the unit quad in the fixture's own plane, independent of the view.
 if(s.options.z==3.){panel=c.yz;detail=vec2f(c.x,world.y);}
 if(s.options.z==4.){detail=p.xy*2.;}
 return Vary(camera.vp*world,world.xyz,normal,vec4f(col,s.base.w),s.emit,vec2f(dot(s.uvx.xyz,tc),dot(s.uvy.xyz,tc)),vec4f(s.options.x,s.uvx.w,s.options.zw),s.extra.yz,
   panel,detail);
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
 return textureSampleLevel(environment,bilinear,uv,level).rgb*camera.sky.w;
}
fn skyHash(p:vec2f)->f32 {
 return fract(sin(dot(p,vec2f(41.8,93.1)))*1937.32);
}
fn skyNoise(p:vec2f)->f32 {
 let i=floor(p);
 let f=smoothstep(vec2f(0.),vec2f(1.),fract(p));
 return mix(mix(skyHash(i),skyHash(i+vec2f(1.,0.)),f.x),mix(skyHash(i+vec2f(0.,1.)),skyHash(i+1.),f.x),f.y);
}
fn nightSky(dir:vec3f)->vec3f {
 let h=saturate(dir.y);
 let horizon=mix(vec3f(.048,.052,.10),vec3f(.011,.025,.065),smoothstep(-.01,.20,h));
 let base=mix(horizon,vec3f(.0016,.004,.014),sqrt(h));
 let uv=dir.xz/(h+.125)*vec2f(.75,2.9);
 let cloud=skyNoise(uv*2.)*.52+skyNoise(uv*5.)*.25+skyNoise(uv*12.)*.13+skyNoise(uv*24.)*.06;
 return base+vec3f(.034,.026,.026)*smoothstep(.37,.78,cloud)*pow(1.-h,1.6);
}
// Match the city survey's per-face style and procedural window occupancy.
fn facadeHash(p:vec2f)->f32 {
 var v=fract(p.xyx*vec3f(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
fn stripLine(d:f32,radius:f32,aa:f32)->f32 {
 return 1.-smoothstep(radius-aa,radius+aa,abs(d));
}
fn shopWindow(p:vec2f,slope:vec2f,reflected:vec3f,seed:f32)->vec3f {
 let uv=p/vec2f(3.84,4.1);
 let unit=facadeHash(vec2f(floor(floor(uv.x)/2.),seed*100.));
 let f=fract(uv);let edge=min(f,1.-f);
 let back=f+slope*.42;
 let lamp=mix(vec3f(1.,.57,.292),vec3f(.83,.92,1.),smoothstep(.47,.82,unit));
 let opened=step(.24,unit);
 let inside=step(0.,min(back.x,1.-back.x))*step(.12,back.y)*step(back.y,.91);
 let rack=vec2f(uv.x,f.y)+slope*.156;
 let cell=vec2f(rack.x*(7.+floor(unit*9.)),rack.y*(3.+floor(unit*2.)));
 let book=facadeHash(floor(cell));
 let shelf=step(.067,rack.y)*step(rack.y,.741)*step(.4,unit);
 let divider=step(.05,fract(cell.x))*step(.085,fract(cell.y));
 let item=divider*step(fract(cell.y),.57+.38*book)*step(.18,book);
 var stock=mix(vec3f(.13,.17,.164),vec3f(.53,.183,.081),book);
 stock=mix(stock,vec3f(.78,.633,.43),step(.77,book));
 let cornice=stripLine(f.y-.851,.009,.0025);
 let upright=step(.031,edge.x)*step(.007,abs(f.x-.5));
 let glass=upright*step(.062,f.y)*step(f.y,.832);
 let wall=lamp*mix(.07,.19,unit)*(.28+.72*f.y);
 let uprights=step(.019,fract(rack.x*2.));
 let edgeLight=stripLine(fract(cell.y)-.968,.018,.009)*uprights;
 var display=lamp*(.046+inside*.089+step(.72,back.y)*.077);
 display*=mix(1.,.39,step(1.,back.y));
 display=mix(display,vec3f(.026)+.46*stock*lamp*item+lamp*.38*edgeLight,shelf);
 display*=.3+.7*uprights;
 display+=lamp*.88*stripLine(back.y-.781,.018,.008)*step(.22,fract(back.x*3.));
 let shade=vec3f(.055,.052,.046)*(.45+.16*unit+.19*cos(f.y*358.));
 var color=mix(wall,reflected+mix(shade,display,opened),glass);
 color+=vec3f(.064,.059,.055)*stripLine(edge.x-.015,.009,.002)+lamp*cornice*opened*1.43;
 let doorHandle=stripLine(abs(f.x-.5)-.032,.004,.002)*stripLine(f.y-.311,.092,.006);
 color+=vec3f(.244,.198,.136)*doorHandle*step(.81,unit);
 return color*(1.-.5*stripLine(f.y-.692,.009,.002))*(.46+.54*smoothstep(.0,.33,f.y));
}
fn nightFacade(v:Vary,footprint:vec2f,du:vec2f,dv:vec2f)->vec3f {
 let kind=i32(v.outfit.y+.5);let seed=v.outfit.x;
 let y=v.world.y;let column=v.weave.x;
 let l=length(v.world-camera.eye.xyz);
 let view=(v.world-camera.eye.xyz)/max(l,.001);
 let normalDir=safeNorm(v.normal);
 let facing=abs(dot(view,normalDir));
 let slope=vec2f(dot(view.xz,vec2f(normalDir.z,-normalDir.x)),view.y)/max(.38,facing);
 let hotel=kind==3 || kind==9 || (kind==4 && y>83.) || (kind==6 && y>49.) || (kind==5 && y>124.);
 let bronze=kind==4 || kind==9 || (kind==6 && y<49.);
 let glass=kind==1 || kind==8 || kind==5 || kind==7;
 let street=kind==0;
 var pitch=select(vec2f(1.59,3.73),vec2f(1.72,4.36),glass);
 if(hotel){pitch=vec2f(1.86,3.81);}
 if(street){pitch=vec2f(1.37+1.09*fract(seed*13.),3.26+.69*fract(seed*9.));}
 if(kind==6){pitch=select(vec2f(1.59,4.37),vec2f(1.88,3.57),hotel);}
 if(kind==7){pitch=vec2f(1.86,4.17);}
 let grid=vec2f(column,y-4.1)/pitch;
 let f=fract(grid);let cell=floor(grid);let edge=min(f,1.-f);
 let aa=clamp(footprint*.54/pitch,vec2f(.003),vec2f(.093));
 let row=facadeHash(vec2f(cell.y,seed*181.));
 let run=select(select(4.,9.,glass),2.,hotel);
 let office=facadeHash(vec2f(floor(cell.x/run),cell.y)+seed*185.);
 let pane=facadeHash(cell+seed*381.);
 let lit=select(step(.42,office*.64+row*.32+pane*.04),step(.54,office),hotel);
 let tungsten=select(.13+.4*row+.18*office+.23*seed,.96,hotel);
 let light=mix(vec3f(.82,.936,1.),vec3f(1.,.524,.216),smoothstep(.29,.94,tungsten));
 let shine=pow(1.-min(1.,facing),2.);
 var reflected=mix(vec3f(.011,.022,.037),vec3f(.045,.073,.094),shine);
 reflected+=vec3f(.009,.011,.013)*sin(y*.16+column*.066+seed*98.);
 reflected*=.67+.24*pane+.18*step(.72,fract((column+2.31*y)/15.));
 var reveal=vec2f(.024,.094);
 if(street){reveal=vec2f(.041+.141*fract(seed*4.),.085+.159*fract(seed*7.));}
 else if(kind==2){reveal=vec2f(.038,.197);}
 else if(bronze){reveal=vec2f(.104,.086);}
 else if(hotel){reveal=vec2f(.066,.102);}
 if(kind==7){reveal=vec2f(.024,.062);}
 let opening=smoothstep(reveal-aa,reveal+aa,edge);
 let room=vec2f(grid.x,f.y)+slope*.16;
 let blinds=step(.71+.27*office-.44*pane,f.y);
 let slats=.59+.23*cos(f.y*164.)*(1.-smoothstep(.005,.021,aa.y));
 let drape=step(.64+.3*pane,fract(grid.x*.5))*(.6+.15*cos(46.*grid.x));
 let furniture=step(room.y,.29+.14*facadeHash(vec2f(floor(room.x*3.),cell.y)));
 let soffit=stripLine(room.y-.826,.02,aa.y)*step(.12,fract(room.x*.48));
 var brightness=(.114+office*.19)*(.53+.72*f.y);
 brightness*=1.-furniture*.74;
 brightness+=soffit*.89;
 brightness*=1.-select(blinds*slats,drape,hotel);
 let windows=light*lit*brightness;
 var frame=mix(vec3f(.044,.047,.051),vec3f(.175,.148,.118),fract(4.*seed));
 if(glass){frame=vec3f(.021,.032,.041);}
 if(bronze){frame=vec3f(.181,.139,.103);}
 if(kind==2 || kind==9){frame=vec3f(.171,.161,.141);}
 if(kind==6 && bronze){frame=vec3f(.222,.176,.111);}
 frame*=.69+.24*step(.5,f.x)+.24*step(.5,f.y);
 var color=mix(frame,reflected+windows,opening.x*opening.y);
 let fin=stripLine(edge.x,.025,aa.x);
 let slab=stripLine(edge.y-.06,.012,aa.y);
 if(glass){color+=vec3f(.061,.074,.08)*slab;}
 if(bronze){color+=vec3f(.096,.067,.038)*fin;}
 if(kind==2 || kind==1){color*=1.-.38*stripLine(edge.y,.019,aa.y);}
 if(kind==8){color+=vec3f(.039,.05,.051)*fin;}
 if(y<4.1){color=shopWindow(vec2f(column,y),slope,reflected,seed);}
 if((i32(v.options.w)&1)!=0){
  let captured=textureSampleGrad(albedo,tiles,v.uv,du,dv).rgb;
  let gray=dot(captured,vec3f(.21,.72,.07));
  let plate=mix(vec3f(gray),captured,.52)*vec3f(.231,.203,.197);
  if(abs(normalDir.y)>=.65){color=plate*.61;}
  else if(street){color=plate*.92+color*.29;}
  else if(kind==7){
    let shaft=smoothstep(32.,46.,y)*(1.-smoothstep(135.,143.,y));
    color=plate*.97+(reflected+windows*.58)*opening.x*opening.y*shaft;
  }else{color=color*.91+plate*.216;}
 }
 return mix(color,vec3f(.022,.031,.054),1.-exp(-l*l*.0000028));
}
@fragment fn fs(v:Vary,@builtin(front_facing) front:bool)->@location(0) vec4f {
 let p=v.world;let V=safeNorm(camera.eye.xyz-p);
 let face=select(-1.,1.,front);
 var N=safeNorm(v.normal)*face;
 let dx=dpdx(p);let dy=dpdy(p);let du=dpdx(v.uv);let dv=dpdy(v.uv);
 let fresnelRough=max(abs(dpdx(N)),abs(dpdy(N)));
 let nonPerturbed=N;
 let footprint=fwidth(v.weave);
 let span=max(fwidth(p.xz),vec2f(.0001));
 if(v.options.z==2.){return vec4f(nightSky(-V),1.);}
 if(v.options.z==3.){return vec4f(nightFacade(v,footprint,du,dv),1.);}
 if(v.options.z==4.){
  let r2=min(dot(v.weave,v.weave),1.);
  let falloff=(1.-r2)*(1.-r2)/(1.+8.*r2);
  return vec4f(v.base.rgb,.32*falloff);
 }
 let code=i32(v.options.w);
 var color=v.base.rgb;var rough=v.base.a;var metal=v.emit.a;var ao=1.;
 var alpha=v.opacity.x;
 if((code&1)!=0){
  let texel=textureSampleGrad(albedo,tiles,v.uv,du,dv);
  color*=texel.rgb;
  alpha*=texel.a;
 }
 if(alpha<v.opacity.y || alpha<=0.){discard;}
 if((code&32)!=0 && alpha<fract(52.982*fract(dot(v.projected.xy,vec2f(.06711056,.00583715))))){discard;}
 if((code&28)!=0){
  let arm=textureSampleGrad(arms,tiles,v.uv,du,dv).rgb;
  if((code&4)!=0){rough*=arm.g;}
  if((code&8)!=0){metal*=arm.b;}
  if((code&16)!=0){ao=mix(1.,arm.r,.75);}
 }
 if((code&128)!=0){
  let tilesAt=p.xz/vec2f(.9,.6);
  let width=span/vec2f(.9,.6);
  let edge=abs(fract(tilesAt+.5)-.5);
  let mortar=(1.-smoothstep(vec2f(0.),.006+width,edge))*(.006/(.006+width));
  let seam=max(mortar.x,mortar.y);
  let trim=smoothstep(5.45-.5*span.x,5.45+.5*span.x,abs(fract(p.x/11.4+.5)-.5)*11.4);
  let spillUV=(p.xz*paving.transform.z+paving.transform.xy)/vec2f(textureDimensions(spill));
  color*=textureSampleLevel(spill,bilinear,spillUV,0.).rgb*1.52*(1.-.31*seam-.24*trim);
  let strip=paving.strip;let local=p.xz-vec2f(paving.originX,strip.x);
  if(abs(local.x)<strip.y && p.z>strip.z && p.z<strip.w){
   let grid=local/vec2f(6.,5.4);
   let line=abs(fract(grid+.5)-.5);
   let extent=span/vec2f(6.,5.4);
   let cut=(1.-smoothstep(vec2f(.006),.017+extent,line))*(.023/(.023+extent));
   let rim=(1.-smoothstep(vec2f(.001),.003+extent,abs(line-.027)))*(.004/(.004+extent));
   let band=max(max(cut.x,cut.y),max(rim.x,rim.y)*.74);
   color*=mix(vec3f(.109,.174,.267),vec3f(.93,.91,.85),band);
  }
  rough=mix(clamp(rough,.14,.96),.94,saturate(1.15*max(seam,trim)));
 }
 var emission=v.emit.rgb;
 if(v.outfit.y>0.){
  let fabric=i32(v.outfit.y)-1;
  let panel=i32(v.outfit.x);
  emission=vec3f(0.);
  if(panel==1){
   let lum=dot(color,vec3f(.28,.58,.14));
   let dyed=v.emit.rgb*(.19+min(1.15,sqrt(lum)*1.87));
   if(fabric!=5){color=mix(dyed,color,.13+.87*smoothstep(.18,.54,lum));}
   if(fabric==1){
    let grid=abs(fract(v.weave*1.32)-.5);
    let mask=(1.-smoothstep(vec2f(.025),.05+footprint,grid))*(1.-smoothstep(vec2f(.03),vec2f(.18),footprint));
    let check=mask.x+mask.y;
    color=color*(1.-.19*check)+vec3f(.026,.021,.015)*check;
   }else if(fabric==2){
    let band=abs(fract(v.weave.y*1.59)-.5);
    let seam=(1.-smoothstep(.01,.14+footprint.y,band))*(1.-smoothstep(.04,.23,footprint.y));
    color*=(1.-.36*seam)*(1.-.32*smoothstep(12.58,12.64,v.weave.y));
   }else if(fabric==3){
    let stripe=abs(fract(v.weave.x*3.2)-.5);
    color+=.028*(1.-smoothstep(.025,.09+footprint.x,stripe))*(1.-smoothstep(.02,.09,footprint.x));
   }else if(fabric==4){
    let twill=abs(fract(v.weave.x*2.5)-.5)+v.weave.y*3.;
    color*=1.+.105*sin(twill*6.283185)*(1.-smoothstep(.025,.09,max(footprint.x,footprint.y)));
   }
   rough=select(select(.91,.71,fabric==3),.50,fabric==2);
  }else if(panel==2){
   if(fabric==1){color*=vec3f(.43,.40,.42);}
   if(fabric==2){color*=vec3f(1.13,.87,.68);}
   if(fabric==3){color*=vec3f(.55,.68,.87);}
   rough=.87;
  }else if(panel==3){
   let hair=array<vec3f,6>(vec3f(.31,.26,.24),vec3f(.14,.12,.12),vec3f(.19,.16,.16),vec3f(.46,.28,.20),vec3f(.45,.44,.43),vec3f(1.));
   color*=hair[clamp(fabric,0,5)];
  }else if(panel==4){
   if(fabric==2 || fabric==3){color=color*vec3f(1.6,1.1,.87)+vec3f(.023,.009,.004);}
   rough=.42;
  }
 }
 if((code&2)!=0){
  let nm=textureSampleGrad(normals,tiles,v.uv,du,dv).rgb*2.-1.;
  let r=cross(dy,N);let u=cross(N,dx);
  let t=r*du.x+u*dv.x;let b=r*du.y+u*dv.y;
  let scale= -face*inverseSqrt(max(max(dot(t,t),dot(b,b)),1e-20));
  N=safeNorm((t*nm.x+b*nm.y)*(v.options.y*scale)+N*nm.z);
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
  result=emission+(gi+env*fr*(1.-.48*rough))*ao;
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
 return vec4f(mix(camera.fog.rgb,result,exp(-fog*fog)),select(1.,alpha,(code&64)!=0));
}
