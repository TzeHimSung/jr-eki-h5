@group(0) @binding(0) var src:texture_depth_2d;
@group(0) @binding(1) var dst:texture_storage_2d<r32float,write>;
@compute @workgroup_size(8,8)
fn main(@builtin(global_invocation_id) u:vec3u){
 if(any(u.xy>=textureDimensions(dst))){return;}
 let p=vec2i(u.xy)*4;
 let limit=vec2i(textureDimensions(src))-1;
 var v=1.;
 for(var j=0;j<4;j++){
   for(var i=0;i<4;i++){
    let z=textureLoad(src,min(limit,p+vec2i(i,j)),0);
    v=min(v,z);
   }
 }
 textureStore(dst,vec2i(u.xy),vec4f(v));
}
