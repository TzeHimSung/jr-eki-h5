import * as T from 'three'
import { Batch, canvas, glow, label, rod16, steel } from '../../../core/art.ts'
import { clockText } from '../rail/rail.ts'
import { signMaterial } from '../signage/index.ts'
import { waterFrame, waterOn } from './southGateLayout.ts'
import { jrPbr } from './jrPbrPalette.ts'

export { waterFrame }
const jetCount = 268
const curtainWidth = 5.07
const curtainZ = -0.14

// Dark statuary-bronze commemorative plaque mounted on the left granite pier
// flanking the Water Clock (matches 1f_southgate_waterclock_osc_01.jpg).
function waterClockPlaqueMaterial() {
  return signMaterial(
    'water-clock-commemorative-plaque-v2',
    0.72,
    0.52,
    (c, w, h) => {
      const grad = c.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, '#5c4534')
      grad.addColorStop(0.5, '#453326')
      grad.addColorStop(1, '#34251b')
      c.fillStyle = grad
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#e8c88c'
      c.lineWidth = Math.max(5, w * 0.014)
      c.strokeRect(14, 14, w - 28, h - 28)
      // Engraved warm-gold water-droplet crest at top center
      c.fillStyle = '#f5dc9e'
      c.beginPath()
      c.moveTo(w * 0.5, h * 0.13)
      c.bezierCurveTo(w * 0.555, h * 0.23, w * 0.555, h * 0.31, w * 0.5, h * 0.31)
      c.bezierCurveTo(w * 0.445, h * 0.31, w * 0.445, h * 0.23, w * 0.5, h * 0.13)
      c.fill()
      label(c, '水の時計', w * 0.5, h * 0.46, h * 0.17, '#fff6e0', 780, 'center', w * 0.8)
      label(c, 'WATER CLOCK', w * 0.5, h * 0.61, h * 0.08, '#f5dea9', 680, 'center', w * 0.8)
      c.fillStyle = '#caa76c'
      c.fillRect(w * 0.2, h * 0.69, w * 0.6, 2)
      label(c, '2011年5月4日 竣工', w * 0.5, h * 0.78, h * 0.072, '#ffefd0', 620, 'center', w * 0.8)
      label(c, 'OSAKA STATION CITY', w * 0.5, h * 0.88, h * 0.066, '#ecd199', 700, 'center', w * 0.8)
    },
    {
      pxPerMeter: 512,
      maxW: 512,
      maxH: 384,
      lit: true,
      name: 'Water Clock commemorative plaque',
      theme: 'osc',
      texts: ['水の時計', 'WATER CLOCK', 'OSAKA STATION CITY'],
      role: 'landmark-plaque',
    },
  )
}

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
        float n=${jetCount}.;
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
  const { flamedGranite } = jrPbr()
  b.block(0, 1.955, -0.401, width, 3.89, 0.19, 0x13171a, steel)
  b.block(0, 0.119, 0.016, width, 0.238, 1.096, 0x807f82, flamedGranite)
  for (const sign of [-1, 1]) {
    b.block(sign * 3.202, 2, 0.013, 0.096, 3.773, 1.094, 0x2f3435, steel)
    b.block(sign * 2.818, 1.998, 0.195, 0.921, 3.366, 0.051, gray, steel, -sign * 0.821)
    b.block(sign * 3.188, 2, 0.568, 0.108, 3.765, 0.086, 0x858b8e, flamedGranite)
    b.block(sign * 3.128, 2.028, 0.576, 0.024, 3.613, 0.048, 0xb2bdc1, steel)
    b.block(sign * 2.531, 2, -0.133, 0.045, 2.668, 0.034, 0x848b8d, steel)
  }
  b.block(0, height - 0.052, 0.018, width, 0.104, 1.126, 0x263037, steel)
  b.block(0, 3.581, 0.192, 6.319, 0.947, 0.067, 0x535e61, steel, 0, 0.813)
  b.block(0, 0.517, 0.186, 6.328, 0.878, 0.066, 0x475258, steel, 0, -0.84)
  for (const h of [0.227, 3.838])
    b.block(0, h, 0.563, 6.224, 0.032, 0.058, 0xbcc2c3, steel)

  // The glassy black slot runs between the two granite lips, directly
  // under the jet plane. The light strip is on the wet side of the rim.
  b.block(0, 0.834, curtainZ, 5.135, 0.054, 0.241, 0x121a21, steel)
  b.block(0, 0.844, -0.246, 5.16, 0.108, 0.093, 0x636871, flamedGranite)
  b.block(0, 0.839, -0.003, 5.172, 0.134, 0.144, 0x727882, flamedGranite)
  b.block(0, 0.903, 0.063, 5.153, 0.023, 0.022, 0xadb7bb, steel, 0, Math.PI / 4)
  // A continuous stainless manifold, with one ferrule per shader column.
  b.block(0, 3.283, -0.096, 5.172, 0.106, 0.238, 0xbac2c4, steel)
  b.block(0, 3.252, -0.035, 5.146, 0.081, 0.096, 0x313a41, steel)
  b.pipe(-2.565, 3.236, 0.019, 2.565, 3.236, 0.019, 0.036, 0xd3dbdd, steel, false, true)
  for (let i = 0; i < jetCount; i++) {
    const u = ((i + 0.5) / jetCount - 0.5) * curtainWidth
    b.block(u, 3.226, curtainZ, 0.015, 0.028, 0.015, 0xc4cdd2, steel, 0, 0, 0, rod16)
    b.block(u, 3.212, curtainZ, 0.009, 0.005, 0.009, 0x182227, steel, 0, 0, 0, rod16)
  }
  for (let j = -22; j <= 22; j++)
    b.block(j * 0.1091, 3.21, -0.042, 0.084, 0.022, 0.084, 0x949fa4, steel, 0, 0, 0, rod16)
  b.finish()
  // Mount the left granite flanking pier and dark statuary-bronze commemorative plaque
  // in a sibling group so `South Gate water clock` keeps its exact 6.5 x 3.9 m envelope.
  const plaqueGroup = new T.Group()
  plaqueGroup.name = 'South Gate water clock plaque'
  plaqueGroup.position.set(x, 0, z)
  scene.add(plaqueGroup)
  const pb = new Batch(plaqueGroup)
  pb.block(-4.22, 1.98, -0.465, 1.46, 3.96, 0.08, 0x736d66)
  pb.block(-4.22, 1.54, -0.402, 0.78, 0.58, 0.044, 0x3b2c22, steel)
  // Slim bronze museum picture-light bar above the commemorative plaque
  pb.block(-4.22, 1.92, -0.355, 0.64, 0.042, 0.12, 0x4b3b2f, steel)
  pb.block(-4.22, 1.894, -0.34, 0.56, 0.016, 0.045, 0xffe8b8, glow)
  for (const sx of [-0.34, 0.34]) {
    for (const sy of [-0.24, 0.24]) {
      pb.block(-4.22 + sx, 1.54 + sy, -0.376, 0.024, 0.024, 0.018, 0xe2c184, steel)
    }
  }
  pb.wall(-4.22, 1.54, -0.372, 0.72, 0.52, 0, waterClockPlaqueMaterial())
  pb.finish()
  const rail = new T.Group()
  g.add(rail)
  const lights = new Batch(rail)
  for (let j = -22; j <= 22; j++)
    lights.block(j * 0.1091, 3.2, -0.042, 0.057, 0.012, 0.057, 0xd9f4ff, glow, 0, 0, 0, rod16)
  for (let j = -8; j <= 8; j++) lights.block(j * 0.28, 0.899, -0.079, 0.19, 0.016, 0.022, 0x8aafb6, glow)
  lights.finish()
  const { map, draw } = glyphs()
  const m = new T.Mesh(new T.PlaneGeometry(curtainWidth, 2.358), curtain(map))
  m.name = 'Water curtain'
  m.position.set(0, 2.037, curtainZ)
  m.userData.reactive = 0.85
  m.userData.transparency = 0.7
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
