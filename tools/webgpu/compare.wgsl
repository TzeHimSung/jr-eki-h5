@group(0) @binding(0) var refDepth:texture_depth_2d;
@group(0) @binding(1) var altDepth:texture_depth_2d;
@group(0) @binding(2) var refHDR:texture_2d<f32>;
@group(0) @binding(3) var altHDR:texture_2d<f32>;
@group(0) @binding(4) var refColor:texture_2d<f32>;
@group(0) @binding(5) var altColor:texture_2d<f32>;
@group(0) @binding(6) var<storage,read_write> result:array<atomic<u32>>;
@compute @workgroup_size(16,16)
fn main(@builtin(global_invocation_id) u:vec3u){
 let p=vec2i(u.xy);let a=textureLoad(refDepth,p,0);let b=textureLoad(altDepth,p,0);
 if(a>0.){atomicAdd(&result[0],1u);}
 if(a!=b){atomicAdd(&result[1],1u);}
 if(a>0.&&b==0.){atomicAdd(&result[2],1u);}
 if(a==0.&&b>0.){atomicAdd(&result[3],1u);}
 let dr=textureLoad(refHDR,p,0).rgb;let da=textureLoad(altHDR,p,0).rgb;
 if(any(dr!=da)){atomicAdd(&result[4],1u);}
 if(!all(abs(dr)<=vec3f(65504.))||!all(abs(da)<=vec3f(65504.))){atomicAdd(&result[5],1u);}
 let d=vec3u(abs(textureLoad(refColor,p,0).rgb-textureLoad(altColor,p,0).rgb)*255.+.5);
 let peak=max(d.x,max(d.y,d.z));
 if(peak==0u){return;}
 atomicAdd(&result[6],1u);
 atomicAdd(&result[7],d.x+d.y+d.z);
 atomicMax(&result[8],peak);
 if(peak>2u){atomicAdd(&result[9],1u);}
}
