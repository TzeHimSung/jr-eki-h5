import * as T from 'three'
import { Batch, canvas, contact, glow, label, random, steel, steelGray, warm } from '../../../../core/art.ts'
import { localPoint, type Point, type Pos } from '../../../../core/world.ts'
import { artPillars, artVoid, portrait, timeSigns, windBeds } from './inogateLayout.ts'
import { wallRuns } from '../../../../kit/floorplan.ts'
import { currentPrint, stationPosters } from '../../signage/jrMedia.ts'
import { clockText } from '../../rail/rail.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { ARCH_GLASS_COLOR, archGlass } from '../../station/portalKit.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const pi = Math.PI,
  black = 0x262525,
  chalk = 0xd9d6cc
const pale = new T.MeshStandardMaterial({ roughness: 0.44, metalness: 0.19, emissive: 0x252724 })

// Original graphics for the seven WARP sites, not scans of the works.
// The panels use the station clock and the local avatar's position only.
function screens(reactive = false) {
  return new T.ShaderMaterial({
    uniforms: { moment: { value: 0 }, proximity: { value: 0 }, offset: { value: new T.Vector2() } },
    defines: reactive ? { PORTRAIT: 1 } : {},
    vertexShader: `
      varying vec2 screen;
      flat varying float index;
      void main(){
        screen=uv;
        index=instanceColor.r;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 screen;
      flat varying float index;
      uniform float moment,proximity;
      uniform vec2 offset;
      #ifndef PORTRAIT
        uniform sampler2D travel;
        uniform float program;
      #endif
      float grain(vec2 p){
        vec3 v=fract(vec3(p.xyx)*vec3(.1099,.1134,.1869));
        v+=dot(v,v.yzx+19.31);
        return fract((v.x+v.y)*v.z);
      }
      void main(){
        vec2 p=(screen-.5)*vec2(1.,1.71);
        float t=moment*.41+index*84.;
        float g=grain(floor(screen*vec2(610.,949.)));
        #ifdef PORTRAIT
          vec3 pigment=.335+.292*cos(vec3(.0,1.9,3.8)+index*13.+moment*.047);
          p.x-=.158*offset.x+.094*offset.y;
          p*=1.29-.46*proximity;
          p+=.018*vec2(sin(p.y*65.+t),cos(p.x*91.-t))+.032*(g-.5);
          float head=length((p-vec2(.013,.158))*vec2(1.,.824));
          float sleeve=length((p+vec2(.0,.235))*vec2(1.,.833));
          float silhouette=1.-smoothstep(.195,.242,min(head*1.53,sleeve*.69));
          vec3 wash=mix(vec3(.046,.042,.168),vec3(.89,.631,.42),1.-smoothstep(.067,.177,head));
          vec3 c=mix(pigment,wash,silhouette*(.21+.72*proximity));
          c+=.049*g;
        #else
          vec3 bg=mix(vec3(.822,.807,.67),vec3(.017,.067,.137),step(.33,fract(index*7.)));
          vec3 c=bg;
          for(int j=0;j<3;j++){
            float k=float(j);
            vec2 q=p-vec2(.216*sin(2.21*k+index*37.),.396*(k-1.)+.062*sin(t*.37+k));
            float phase=t*.19+4.3*k;
            float petals=floor(4.+7.*fract(index*71.+k*.41));
            float a=atan(q.y,q.x)+phase;
            float radius=.19+.087*sin(.73*t+.57*k)+.104*cos(a*petals);
            float d=length(q);
            float mask=1.-smoothstep(radius-.04,radius+.035,d);
            vec3 petal=.39+.326*cos(phase+index*8.+vec3(.04,2.8,4.7));
            petal*=.70+.27*sin(17.*d-a*petals)+.32*g;
            c=mix(c,petal,mask);
            c+=vec3(.86,.52,.17)*(1.-smoothstep(.013,.046,d));
          }
        #endif
        gl_FragColor=vec4(c*1.54,1.);
        #ifndef PORTRAIT
          if(program> -0.5) {
            vec2 cell=vec2(mod(program,2.),1.-floor(program*.5));
            gl_FragColor=texture2D(travel,cell*.5+vec2(.0015,.001)+screen*vec2(.497,.498));
          }
          if(program< -1.5)gl_FragColor=vec4(0.,0.,0.,1.);
        #endif
        #include <colorspace_fragment>
      }`,
  })
}

function westPassage(g: T.Group) {
  const b = new Batch(g)
  const display = screens()
  for (const [i, [x, z]] of artPillars.entries()) {
    b.block(x, 1.982, z, 1.868, 3.98, 1.86, chalk, pale)
    b.block(x, 0.087, z, 1.894, 0.178, 1.915, black, steel)
    b.block(x, 3.78, z, 2.061, 0.211, 2.11, steelGray, steel)
    b.block(x, 3.633, z, 1.937, 0.042, 1.987, warm, glow)
    for (const side of [-1, 1]) {
      for (const u of [-0.71, -0.27, 0.27, 0.71]) {
        b.block(x + side * 0.937, 1.879, z + u, 0.018, 3.388, 0.054, 0x749794, steel)
        for (const h of [1.39, 2.49]) b.block(x + side * 0.94, h, z + u, 0.022, 0.079, 0.052, 0x366e7c, steel)
      }
      b.block(x, 1.881, z + side * 0.931, 1.58, 3.547, 0.04, black, steel)
      b.wall(
        x,
        1.936,
        z + side * 0.957,
        0.8094,
        1.439,
        side > 0 ? 0 : pi,
        display,
        (24 + (i * 2 + (side > 0 ? 1 : 0)) * 19) * 0x010101,
      )
      for (const h of [1.341, 2.503]) b.block(x + side * 0.936, h, z, 0.012, 0.027, 1.86, 0xbcbdba, steel)
    }
    contact(b, x, 0.012, z, 5.3, 5.3)
  }
  for (const x of [-217.2, -212.8]) {
    b.block(x, 3.673, 1, 0.52, 0.176, 94, 0xacafad, steel)
    b.block(x, 3.557, 1, 0.31, 0.074, 93.94, 0xfffbec, glow)
    for (let i = 0; i < 145; i++) b.block(x, 3.58, -45.4 + i * 0.644, 0.436, 0.135, 0.039, 0xc7c4b9, steel)
  }
  const granite = jrPbr().flamedGranite
  for (let j = -16; j <= 16; j++) {
    for (const d of [-1, 1]) {
      b.block(-215 + d * (j % 2 ? 1.68 : 2.76), 0.013, j * 2.7, 0.261, 0.013, 0.85, 0xa8a6a2, granite)
    }
  }
  b.finish(105)
  return display
}

function ribbons(height: number) {
  const texture = canvas(768, height, (c) => {
    const rng = random(418 + height)
    const inks = [
      '#eb426d',
      '#f8dba5',
      '#e0383a',
      '#fac84a',
      '#3657c1',
      '#122f36',
      '#1d907d',
      '#e9c1d4',
      '#f65c7c',
    ]
    c.fillStyle = height > 900 ? '#e6af7a' : '#272c69'
    c.fillRect(0, 0, 768, height)
    for (let i = 0; i < 49; i++) {
      c.save()
      c.translate(height > 900 ? rng() * 610 : 336, height > 900 ? rng() * height : 408)
      c.rotate(rng() * 6.28)
      c.fillStyle = inks[i % inks.length]
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(rng() * 178, -174, 27, 236, 472, 32)
      c.lineTo(494, 68)
      c.bezierCurveTo(6, 218, 54, -80, 0, 92)
      c.fill()
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map: texture, color: new T.Color(1.13, 1, 0.94) })
}

function atrium(g: T.Group) {
  const b = new Batch(g)
  const [x, z] = artVoid[1]
  // Keep 1F Exit A Shuttle EV doorway (y in [0, 3.08]) & upper glass transom (y <= 4.74) unobstructed.
  b.block(x + 0.027, 7.523, z + 2.043, 0.142, 5.526, 4.04, chalk, pale)
  b.wall(x - 0.061, 7.48, z + 2.065, 2.055, 4.96, -pi / 2, ribbons(2048))
  wallRuns(artVoid, (x, z, a, w, i) => {
    if (i === 1) return
    b.block(x, 6.57, z, w, 1.127, 0.048, ARCH_GLASS_COLOR, archGlass(), a)
    b.block(x, 6.096, z, w, 0.218, 0.127, black, steel, a)
    b.block(x, 7.165, z, w, 0.081, 0.119, steelGray, steel, a)
    for (let j = 0; j < w; j += 1.42) {
      const [a1, c] = localPoint(x, z, a, j - w / 2, 0)
      b.block(a1, 6.579, c, 0.053, 1.122, 0.063, silver, steel, a)
    }
  })
  b.block(-196.47, 2.48, -72.289, 5.83, 4.87, 0.066, black, steel)
  b.wall(-196.47, 2.52, -72.335, 5.58, 4.54, pi, ribbons(796))
  b.finish(129)
}
const silver = 0xb5bbbc
function digital(g: T.Group) {
  const b = new Batch(g)
  const face = screens(true)
  const { x, z } = portrait
  b.block(x, 7.387, z, 1.254, 2.774, 1.254, black, steel)
  for (let j = 0; j < 4; j++) {
    const a = (j * pi) / 2
    b.wall(
      x + 0.632 * Math.sin(a),
      7.411,
      z + 0.632 * Math.cos(a),
      1.238,
      2.14,
      a,
      face,
      (38 + j * 64) * 0x010101,
    )
  }
  const mid = timeSigns
  // One square and one portrait display share a small aluminium truss.
  for (const d of [-1, 1]) {
    for (const dir of [-1, 1]) {
      const px = mid.x + d * 1.16
      const pz = mid.z + dir * 0.471
      b.pipe(px, 6, pz, px, 8.923, pz, 0.068, silver, steel)
      for (let k = 0; k < 6; k++) {
        const a = k % 2 ? 0.471 : -0.471
        b.pipe(px, 6.12 + 0.46 * k, mid.z + a, px, 6.58 + 0.46 * k, mid.z - a, 0.037, silver, steel)
      }
    }
    b.block(mid.x, 6.11, mid.z + d * 0.48, 2.4, 0.104, 0.087, silver, steel)
    b.block(mid.x, 8.899, mid.z + d * 0.48, 2.4, 0.098, 0.088, silver, steel)
  }
  const time = canvas(768, 1440, () => {})
  const material = new T.MeshBasicMaterial({ map: time })
  const frameMat = oscRetailPbr().darkCharcoalFrame
  b.block(mid.x - 0.4, 7.432, mid.z, 1.344, 2.59, 0.18, 0xffffff, frameMat)
  b.wall(mid.x - 0.4, 7.432, mid.z - 0.094, 1.276, 2.492, pi, material)
  b.block(mid.x + 0.731, 7.439, mid.z, 0.792, 0.792, 0.18, 0xffffff, frameMat)
  b.wall(mid.x + 0.731, 7.439, mid.z - 0.094, 0.741, 0.741, pi, ribbons(768))
  contact(b, x, 6, z, 3.3, 3.3)
  b.finish(121)
  let second = -1
  return (t: number, p: Pos) => {
    const effect = face.uniforms
    effect.moment.value = t
    const distance = Math.hypot(p.x - x, p.z - z, 2 * (p.y - 6))
    effect.proximity.value = 1 - T.MathUtils.smoothstep(distance, 2.25, 6.39)
    effect.offset.value.set(p.x - x, p.z - z).normalize()
    if (Math.floor(t) === second || Math.hypot(p.x - mid.x, p.z - mid.z) > 61) return
    second = Math.floor(t)
    const ctx = time.image.getContext('2d')!
    const [hh, mm] = clockText(t).split(':')
    ctx.fillStyle = '#f9f5e3'
    ctx.fillRect(0, 0, 768, 1440)
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = i % 2 ? '#202222' : '#65a39d'
      ctx.fillRect(14 + i * 62, 1427, 42, -40 - 242 * Math.abs(Math.sin(t * 0.103 + 0.81 * i)))
    }
    for (const [i, s] of [hh, mm].entries())
      label(ctx, s, 384, 352 + i * 514, 591, i ? '#264847' : '#222323', 800, 'center', 731)
    time.needsUpdate = true
  }
}

function monument(g: T.Group) {
  const [x, z] = windBeds[2]
  const b = new Batch(g)
  // An original folded two-colour wordmark on the outdoor planting strip.
  g.position.set(x, 6.637, z)
  g.rotation.y = pi / 2
  const stroke = (ink: number, depth: number, ...path: Point[]) => {
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [X, Y] = path[i]
      b.pipe(x, y, depth, X, Y, depth, 0.178, ink, pale, true)
      b.dot(x, y, depth, 0.23, 0.23, 0.23, ink, pale)
    }
  }
  const green = 0x008965
  stroke(green, 0, [-2.24, 1.53], [-0.16, 1.53])
  stroke(green, 0, [-1.16, 2.25], [-1.21, 1.41], [-1.49, 0.76], [-2.13, 0.068])
  stroke(green, 0.04, [-1.18, 1.38], [-0.77, 0.621], [-0.14, 0.071])
  stroke(chalk, 0, [0.12, 0.06], [0.12, 2.1], [0.732, 2.1], [0.47, 1.482], [0.69, 0.867], [0.18, 0.802])
  stroke(green, 0, [2.217, 2.19], [1.014, 2.19], [0.96, 0.97], [0.641, 0.1])
  stroke(chalk, 0.04, [1.023, 1.57], [2.096, 1.57], [1.63, 0.614], [1.005, 0.047])
  stroke(chalk, 0.161, [1.193, 1.438], [1.651, 0.625], [2.271, 0.064])
  for (const u of [-2.09, -0.15, 0.13, 1.09, 2.12]) b.block(u, -0.034, 0, 0.276, 0.161, 1.22, 0x6d8c75, steel)
  b.finish(117)
}
export function westArt(scene: T.Scene) {
  const group = (name: string) => {
    const g = new T.Group()
    g.name = name
    scene.add(g)
    return g
  }
  const arcade = group('West Gate displays'),
    well = group('West Gate atrium')
  const gallery = group('Colour Walk display'),
    garden = group('Garden lettering')
  const panel = westPassage(arcade),
    update = digital(gallery)
  panel.uniforms.program = { value: -1 }
  panel.uniforms.travel = { value: stationPosters(scene).map }
  monument(garden)
  atrium(well)
  return (time: number, p: Pos) => {
    const above = p.y >= -1
    arcade.visible = above && p.y < 8 && Math.hypot(p.x + 215, p.z) < 175
    well.visible = above && Math.hypot(p.x + 230, p.z + 68) < 174
    gallery.visible = above && p.y < 13.6 && Math.hypot(p.x + 206, p.z + 72) < 123
    garden.visible = above && Math.hypot(p.x + 132, p.z + 79) < 147
    if (arcade.visible) {
      panel.uniforms.moment.value = time
      panel.uniforms.program.value = currentPrint(time, 'west')
    }
    if (gallery.visible) update(time, p)
  }
}
