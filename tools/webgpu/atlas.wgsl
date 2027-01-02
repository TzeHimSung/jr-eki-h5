// JRGL1 sampling. Baked bands are [first,top,columns,scale] per atlas tier.
struct Atlas { origin:vec4f, slope:vec4f, bands:array<vec4f,3> }
@group(0) @binding(4) var<uniform> atlas:Atlas;
@group(0) @binding(5) var pages:texture_3d<f32>;
@group(0) @binding(6) var depths:texture_2d<f32>;
@group(0) @binding(7) var bounce:texture_2d<f32>;
@group(0) @binding(8) var bilinear:sampler;
struct Baked { indirect:vec3f, sunlight:f32, ambient:f32 }
const unbaked=Baked(vec3f(0.),1.,1.);
fn readStationLight(p:vec3f,n:vec3f)->Baked {
 let cell=vec3i(floor(vec3f(p.x/16.,(p.y+.018)*2.,p.z/16.)-atlas.origin.xyz));
 if(any(cell<vec3i(0))||any(cell>=vec3i(textureDimensions(pages)))){return unbaked;}
 let page=vec4u(textureLoad(pages,cell,0)*255.+.5);
 if(page.a==0u){return unbaked;}
 let h=p.y-(f32(page.b)+atlas.origin.y)*.5-f32(page.a>>2u)*.05;
 if(h < -.02||h>=4.){return unbaked;}
 let weight=1.-smoothstep(3.5,4.,h);
 let id=f32(page.r+page.g*256u);
 let band=atlas.bands[(page.a&3u)-1u];
 let local=p.xz-floor(p.xz/16.)*16.;
 let span=20.*band.w;
 let row=floor((id-band.x)/band.z);
 let base=vec2f(id-band.x-row*band.z,row)*span+vec2f(0.,band.y);
 let grid=clamp((local+atlas.slope.xy*h+2.)*band.w+n.xz*.65-.5,vec2f(0.),vec2f(span-1.001));
 let xy=vec2i(base+floor(grid));let f=fract(grid);
 let d=vec4f(textureLoad(depths,xy,0).r,textureLoad(depths,xy+vec2i(1,0),0).r,textureLoad(depths,xy+vec2i(0,1),0).r,textureLoad(depths,xy+vec2i(1),0).r);
 let blocked=step(vec4f((h+.032+.08/band.w)/4.),d);
 let shadow=mix(mix(blocked.x,blocked.y,f.x),mix(blocked.z,blocked.w,f.x),f.y);
 let dims=vec2f(textureDimensions(bounce));let cols=dims.x/18.;
 let uv=vec2f(id-floor(id/cols)*cols,2.*floor(id/cols))*18.+local+1.+n.xz*.4;
 let low=textureSampleLevel(bounce,bilinear,uv/dims,0.);
 let high=textureSampleLevel(bounce,bilinear,(uv+vec2f(0.,18.))/dims,0.);
 let light=mix(low,high,max(smoothstep(.32,1.65,h),.55*(1.-max(n.y,0.))));
 return Baked(light.rgb*2.*weight,1.-.84*shadow*weight,1.-.45*light.a*weight);
}
