// Preserve order within each original draw, including co-planar surfaces.
struct Tile { start:u32, count:u32, batch:u32, first:u32 }
struct Draw { indices:u32, count:u32, start:u32, base:i32, first:u32 }
@group(0) @binding(0) var<storage,read> tiles:array<Tile>;
@group(0) @binding(1) var<storage,read> flags:array<vec4u>;
@group(0) @binding(2) var<storage,read_write> args:array<Draw>;
@group(0) @binding(3) var<storage,read_write> visible:array<u32>;
fn pop(x:vec4u)->u32 {let y=countOneBits(x);return y.x+y.y+y.z+y.w;}
var<workgroup> prefix:atomic<u32>;
@compute @workgroup_size(128)
fn main(@builtin(workgroup_id) g:vec3u,@builtin(local_invocation_index) k:u32){
 let t=tiles[g.x];var before=0u;
 for(var i=t.first+k;i<g.x;i+=128u){before+=pop(flags[i]);}
 if(before!=0u){atomicAdd(&prefix,before);}
 workgroupBarrier();
 let prev=atomicLoad(&prefix);let f=flags[g.x];
 if(k==0u && (g.x+1u==arrayLength(&tiles)||tiles[g.x+1u].batch!=t.batch)){
   args[t.batch].count=prev+pop(f);
 }
 let off=k>>5u;let bit=1u<<(k&31u);
 if((f[off]&bit)==0u){return;}
 var local=countOneBits(f[off]&(bit-1u));
 for(var j=0u;j<off;j++){local+=countOneBits(f[j]);}
 visible[tiles[t.first].start+prev+local]=t.start+k;
}
