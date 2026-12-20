import * as T from 'three'
import { Batch, canvas, glow, steel } from '../../../core/art.ts'
import { clockText } from '../rail/rail.ts'
import { waterFrame, waterOn } from './southGateLayout.ts'

export { waterFrame }

function glyphs() {
  const digits = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgecd', 'abc', 'abcdefg', 'abcdfg']
  const lines = [
    [0, 0, 1, 0],
    [1, 0, 1, 1],
    [1, 1, 1, 2],
    [0, 2, 1, 2],
    [0, 1, 0, 2],
    [0, 0, 0, 1],
    [0, 1, 1, 1],
  ]
  const map = canvas(1536, 720, () => {})
  const c = map.image.getContext('2d')!
  return {
    map,
    draw(text: string) {
      c.clearRect(0, 0, 1536, 720)
      c.lineCap = 'round'
      c.lineWidth = 31
      c.strokeStyle = '#fff'
      const x = [148, 431, 768, 889, 1172]
      for (const [i, value] of text.split('').entries()) {
        if (value === ':') {
          c.fillStyle = '#fff'
          for (const y of [268, 451]) c.fillRect(747, y - 21, 42, 42)
          continue
        }
        for (const part of digits[Number(value)]) {
          const [a, b, u, v] = lines[part.charCodeAt(0) - 97]
          c.beginPath()
          c.moveTo(x[i] + a * 203, 127 + b * 233)
          c.lineTo(x[i] + u * 203, 127 + v * 233)
          c.stroke()
        }
      }
      map.needsUpdate = true
    },
  }
}

function curtain(mask: T.Texture) {
  return new T.ShaderMaterial({
    uniforms: { mask: { value: mask }, seconds: { value: 0 } },
    vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 v;
      uniform float seconds;
      uniform sampler2D mask;
      float hash(float k){return fract(sin(k*127.1)*4303.14);}
      float flake(vec2 p){
        float a=abs(mod(atan(p.y,p.x)+.523599,1.047198)-.523599);
        float r=length(p);
        vec2 q=r*vec2(cos(a),sin(a));
        float arm=max(q.y-.034,q.x-.93);
        float branch=max(abs(q.y-(q.x-.47)*.89)-.036,abs(q.x-.614)-.172);
        return (1.-smoothstep(-.002,.03,min(arm,branch)))*(1.-smoothstep(.92,1.,r));
      }
      void main(){
        float n=268.;
        float nozzle=floor(v.x*n);
        float seed=hash(nozzle);
        float u=(nozzle+.5)/n;
        float y=1.-v.y;
        // Gravity stretches the gaps between drops toward the bottom.
        float flight=sqrt(.016+2.*2.51*y/9.81)-.12649;
        float release=seconds-flight;
        float drift=.013*sin(release*9.43+nozzle*.37);
        float jet=1.-smoothstep(.224,.477,abs(fract(v.x*n+drift)-.5));
        float drop=fract(release*39.2+seed);
        float bead=smoothstep(.14,.43,drop)*(1.-smoothstep(.72,.97,drop));
        float t=mod(seconds+1.84,7.);
        float centre=1.4-.9*smoothstep(0.,.86,t)-.9*smoothstep(3.18,4.02,t);
        float yy=.5+v.y-centre;
        // Differentiate the continuous surface, before snapping to nozzles.
        float ink=textureGrad(mask,vec2(u,yy),dFdx(v),dFdy(v)).a*step(0.,yy)*step(yy,1.);
        float peak=fract(u*3.)-.5;
        vec2 motif=vec2(peak*2.3,(v.y-1.46+(t-4.02)*.669+.19*sin(floor(u*3.)*2.1))*3.);
        float winter=flake(motif)*step(4.,t);
        float flow=jet*(.26+1.06*bead)*(.68+.61*seed);
        flow=mix(flow,.535,smoothstep(.35,1.1,fwidth(v.x)*n));
        float ripples=step(.75,sin(24.*u+8.*release)+.26*cos(release*6.));
        float glint=flow*(.021+.087*ripples+1.34*ink+1.12*winter);
        float fog=.015+.036*exp(-8.*y)+.03*exp(-21.*v.y);
        vec3 shade=vec3(.64,.72,.77)*fog;
        shade+=vec3(.73,.87,1.)*glint;
        shade*=.88+.12*sin(v.y*193.);
        gl_FragColor=vec4(shade,1.);
        #include <colorspace_fragment>
      }`,
  })
}

// Picture-frame stainless recess on the southern exterior wall. The
// aperture is smaller than the published 6.5 x 3.9 m outer monument.
export function waterCurtain(scene: T.Scene) {
  const g = new T.Group()
  g.name = 'South Gate water clock'
  const { x, z, width, height } = waterFrame
  g.position.set(x, 0, z)
  scene.add(g)
  const b = new Batch(g)
  const gray = 0x5e6970
  b.block(0, 1.955, -0.401, width, 3.89, 0.19, 0x13171a, steel)
  b.block(0, 0.119, 0.016, width, 0.238, 1.096, 0x333437, steel)
  for (const sign of [-1, 1]) {
    b.block(sign * 3.202, 2, 0.013, 0.096, 3.773, 1.094, 0x2f3435, steel)
    b.block(sign * 2.818, 1.998, 0.195, 0.921, 3.366, 0.051, gray, steel, -sign * 0.821)
    b.block(sign * 3.188, 2, 0.568, 0.108, 3.765, 0.086, 0x495254, steel)
    b.block(sign * 2.531, 2, -0.133, 0.045, 2.668, 0.034, 0x848b8d, steel)
  }
  b.block(0, height - 0.052, 0.018, width, 0.104, 1.126, 0x263037, steel)
  b.block(0, 3.581, 0.192, 6.319, 0.947, 0.067, 0x535e61, steel, 0, 0.813)
  b.block(0, 0.517, 0.186, 6.328, 0.878, 0.066, 0x475258, steel, 0, -0.84)
  b.block(0, 0.838, -0.069, 5.15, 0.132, 0.28, 0x1f2526)
  b.block(0, 3.218, -0.087, 5.172, 0.092, 0.21, 0x282d2e)
  b.finish()
  const rail = new T.Group()
  g.add(rail)
  const lights = new Batch(rail)
  for (let j = -22; j <= 22; j++) lights.block(j * 0.1091, 3.146, -0.042, 0.057, 0.026, 0.059, 0xd9f4ff, glow)
  for (let j = -8; j <= 8; j++) lights.block(j * 0.28, 0.904, -0.097, 0.19, 0.016, 0.022, 0x8aafb6, glow)
  lights.finish()
  const { map, draw } = glyphs()
  const m = new T.Mesh(new T.PlaneGeometry(5.07, 2.358), curtain(map))
  m.name = 'Water curtain'
  m.position.set(0, 2.037, -0.14)
  g.add(m)
  return (time: number) => {
    m.visible = rail.visible = waterOn(time)
    m.material.uniforms.seconds.value = time
    const t = clockText(time)
    if (t === m.userData.clock) return
    m.userData.clock = t
    draw(t)
  }
}
