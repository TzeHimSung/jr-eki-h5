// Same exposure and ACES color transform as station film. Output attachment encodes sRGB.
@group(0) @binding(0) var hdr:texture_2d<f32>;
@vertex fn vs(@builtin(vertex_index) k:u32)->@builtin(position) vec4f {
 return vec4f(f32(k&1u)*4.-1.,f32(k>>1u)*4.-1.,0.,1.);
}
@fragment fn fs(@builtin(position) p:vec4f)->@location(0) vec4f {
 let rgb=textureLoad(hdr,vec2i(p.xy),0).rgb;
 let acesIn=mat3x3f(vec3f(.59719,.076,.0284),vec3f(.35458,.90834,.13383),vec3f(.04823,.01566,.83777));
 let acesOut=mat3x3f(vec3f(1.60475,-.10208,-.00327),vec3f(-.53108,1.10813,-.07276),vec3f(-.07367,-.00605,1.07602));
 let x=acesIn*(rgb*(1.03/.6));
 let y=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
 return vec4f(saturate(acesOut*y),1.);
}
