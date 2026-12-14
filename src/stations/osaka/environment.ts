import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { areas, obstacles, levels } from './world.ts'
import { canvas, random, Batch, glow } from '../../core/art.ts'

const tiled = {
  uniforms: {
    bake: { value: null },
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: new T.Matrix4() },
    mirror: { value: 0 },
  },
  vertexShader: `
    attribute vec3 stone;
    varying vec3 tileColor;
    uniform mat4 textureMatrix;
    varying vec4 reflection;
    varying vec3 p;
    void main(){
      tileColor=stone;
      p=(modelMatrix*vec4(position,1.)).xyz;
      reflection=textureMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
  fragmentShader: `
    varying vec4 reflection;
    varying vec3 p;
    uniform float mirror;
    uniform sampler2D bake;
    varying vec3 tileColor;
    uniform sampler2D tDiffuse;
    float rand(vec2 c){
      vec3 s=fract(c.xyx*vec3(.1031,.11369,.13787));
      s+=dot(s,s.yzx+19.19);
      return fract((s.x+s.y)*s.z);
    }
    void main(){
      vec2 pos=p.xz;
      vec2 st=pos/vec2(.95,.63);
      vec2 dif=abs(fract(st+.5)-.5);
      vec2 dx=max(fwidth(st),vec2(.001));
      vec2 g=smoothstep(vec2(0.),dx+.007,dif);
      float grout=1.-min(g.x,g.y);
      float edge=1.-smoothstep(0.,.03,min(dif.x,dif.y));
      float tile=rand(floor(st));
      float grain=rand(floor(pos*215.));
      float mottling=rand(floor(pos*23.));
      vec3 c=tileColor*(.81+.28*tile+.14*(grain-.5)+.07*mottling);
      float d=distance(cameraPosition,p);
      float strip=abs(mod(pos.x+5.7,11.4)-5.7);
      if(strip>5.23||abs(mod(pos.y,12.6)-6.3)<.12)c*=.56;
      vec2 lamps=mod(pos+vec2(0.,3.),vec2(12.,8.))-vec2(6.,4.);
      c+=vec3(.12,.081,.041)*exp(-dot(lamps,lamps)*.105);
      c*=1.-grout*.49*clamp(1.-d/42.,0.,1.);
      c+=.014*edge;
      vec3 lightmap=texture2D(bake,(pos+vec2(192.,232.))/384.).rgb;
      bool grass=p.y<.1&&p.y>-.1&&pos.x< -56.&&pos.y< -54.;
      if(grass){
        float path=min(abs(pos.x+95.),min(abs(pos.y+95.),abs(pos.y+99.-sin(pos.x*.089)*13.)));
        c=mix(c,vec3(.042,.126,.064)*(.72+.25*grain+.35*mottling),smoothstep(2.5,2.62,path));
      }
      c*=lightmap*lightmap*1.57;
      if(mirror>.01&&!grass){
        vec2 r=reflection.xy/reflection.w;
        float s=.002+.00035*min(16.,d);
        r+=vec2(grain-.5,tile-.5)*s;
        vec3 rgb=texture2D(tDiffuse,r).rgb*2.;
        rgb+=texture2D(tDiffuse,r+vec2(0.,s*2.)).rgb;
        rgb+=texture2D(tDiffuse,r-vec2(0.,s*2.)).rgb;
        rgb+=texture2D(tDiffuse,r+vec2(s,0.)).rgb;
        rgb+=texture2D(tDiffuse,r-vec2(s,0.)).rgb;
        c=mix(c,rgb/6.,mirror*(.25+.29*pow(1.-abs(normalize(cameraPosition-p).y),4.)));
      }
      gl_FragColor=vec4(mix(c,vec3(.18,.25,.42),smoothstep(70.,340.,d)),1.);
      #include <colorspace_fragment>
    }`,
}
// Bake shop spill, soft contact occlusion and pools of light once in local floor space.
function bakeFloor(y: number) {
  const t = canvas(1536, 1536, (c) => {
    c.fillStyle = y === 18 ? '#9dacc0' : y === 6 ? '#a6acbd' : '#aba3a5'
    c.fillRect(0, 0, 1536, 1536)
    c.scale(4, 4)
    c.translate(192, 232)
    for (const a of obstacles.filter((a) => a.y === y)) {
      const w = a.x1 - a.x0,
        d = a.z1 - a.z0
      c.fillStyle = '#393844'
      for (const [color, blur] of [
        ['#ffaa52', 35],
        ['#f8c68f', 15],
        ['#121226', 6],
      ] as const) {
        c.shadowColor = color
        c.shadowBlur = blur
        c.fillRect(a.x0, a.z0, w, d)
      }
    }
    c.shadowBlur = 0
    function wash(x: number, z: number, size: number, col: string) {
      const g = c.createRadialGradient(x, z, 0, x, z, size)
      g.addColorStop(0, col)
      g.addColorStop(1, '#1c244000')
      c.fillStyle = g
      c.fillRect(x - size, z - size, 2 * size, 2 * size)
    }
    if (y === 18) {
      for (let z = -32; z < 35; z += 8) {
        wash(-9, z, 6, '#ffcd7ece')
        wash(9, z, 6, '#ffcd7ece')
      }
      for (const [x, z] of [
        [5, 3],
        [-5, -22],
      ]) {
        wash(x, z, 10, '#ffe0abdd')
        wash(x, z, 2.6, '#201727ec')
      }
      for (let i = 0; i < 11; i++) {
        c.fillStyle = '#040f342e'
        c.beginPath()
        c.moveTo(-12, -38 + i * 7)
        c.lineTo(12, -32 + i * 7)
        c.lineTo(12, -30 + i * 7)
        c.lineTo(-12, -36 + i * 7)
        c.fill()
      }
    }
  })
  t.colorSpace = T.NoColorSpace
  t.flipY = false
  return t
}
export function ground(scene: T.Scene) {
  const slab = new Batch(scene)
  const mirrors = levels.map((y) => {
    const pos: number[] = [],
      rgb: number[] = [],
      ix: number[] = []
    for (const { x0, x1, z0, z1, style } of areas.filter((a) => a.y === y)) {
      const col = new T.Color(
        (
          {
            park: 0x999391,
            underground: 0xac9f90,
            deck: 0x858c97,
            mall: 0xac9e8d,
            cross: 0x495463,
            hall: 0x898c91,
            plaza: 0x686f80,
          } as Record<string, number>
        )[style] || 0x848690,
      )
      const i = pos.length / 3
      pos.push(x0, -z1, 0, x1, -z1, 0, x1, -z0, 0, x0, -z0, 0)
      ix.push(i, i + 1, i + 2, i, i + 2, i + 3)
      for (let j = 0; j < 4; j++) rgb.push(col.r, col.g, col.b)
      slab.block((x1 + x0) / 2, y - 0.23, (z1 + z0) / 2, x1 - x0, 0.46, z1 - z0, 0x545f70)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('stone', new T.Float32BufferAttribute(rgb, 3))
    geo.setIndex(ix)
    const mirror = new Reflector(geo, {
      shader: tiled,
      textureWidth: 640,
      textureHeight: 320,
      multisample: 0,
      clipBias: 0.001,
    })
    mirror.rotation.x = -Math.PI / 2
    mirror.position.y = y + 0.003
    const uniforms = (mirror.material as T.ShaderMaterial).uniforms
    uniforms.bake.value = bakeFloor(y)
    scene.add(mirror)
    return { mirror, render: mirror.onBeforeRender, uniforms, y }
  })
  slab.finish()
  const noop = () => {}
  let frame = 0,
    lastFloor = -1,
    lastQuality = 0
  return (q: number, height: number) => {
    frame++
    for (const { mirror, render, uniforms, y } of mirrors) {
      const enabled = q > 0 && Math.abs(height - y) < 2.7
      // Reuse the world-space projection for one frame on the integrated-GPU preset.
      const refresh = q === 2 || frame % 2 === 0 || lastFloor !== y || q !== lastQuality
      mirror.onBeforeRender = enabled && refresh ? render : noop
      if (enabled) {
        lastFloor = y
        lastQuality = q
      }
      uniforms.mirror.value = enabled ? (q === 2 ? 1 : 0.79) : 0
      if (enabled) mirror.getRenderTarget().setSize(q === 2 ? 1024 : 576, q === 2 ? 512 : 288)
    }
  }
}
export function light(scene: T.Scene) {
  scene.fog = new T.FogExp2(0x657999, 0.0041)
  const hemi = new T.HemisphereLight(0xbacfef, 0xd4ad9f, 1.45)
  const sun = new T.DirectionalLight(0xffce99, 1.48)
  sun.position.set(-86, 60, -43)
  const fill = new T.DirectionalLight(0x9bbdff, 0.87)
  fill.position.set(34, 68, 57)
  scene.add(hemi, sun, fill)
  const sky = new T.Mesh(
    new T.SphereGeometry(1000, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;void main(){
    dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 dir;
    float hash(vec2 p){return fract(sin(dot(p,vec2(41.8,93.1)))*1937.32);}
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 v=normalize(dir);
      float h=max(0.,v.y);
      vec3 col=mix(vec3(.95,.59,.45),vec3(.25,.48,.83),smoothstep(-.04,.22,h));
      col=mix(col,vec3(.042,.12,.32),sqrt(h));
      vec2 uv=v.xz/(h+.12)*vec2(1.,3.4);
      float cloud=noise(uv*2.)*.52+noise(uv*5.)*.25+noise(uv*12.)*.13+noise(uv*24.)*.06;
      col+=vec3(.16,.1,.08)*smoothstep(.44,.75,cloud);
      gl_FragColor=vec4(col,1.);
    }`,
    }),
  )
  sky.renderOrder = -20
  sky.frustumCulled = false
  scene.add(sky)
  const env = canvas(512, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256)
    ;['#3866b1', '#badcff', '#ebcba6', '#505079', '#271f21'].forEach((s, i) => g.addColorStop(i / 4, s))
    c.fillStyle = g
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 13; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#333947'
      c.fillRect(i * 41, 53, 18, 100)
    }
  })
  env.mapping = T.EquirectangularReflectionMapping
  scene.environment = env
  scene.environmentIntensity = 0.31
}
function windows(seed: number) {
  const rng = random(seed)
  const tex = canvas(512, 1024, (c) => {
    c.fillStyle = '#364766'
    c.fillRect(0, 0, 512, 1024)
    for (let j = 0; j < 32; j++) {
      const light = rng()
      for (let i = 0; i < 16; i++) {
        const off = rng() > 0.21 + light * 0.6
        c.fillStyle = off
          ? ['#263553', '#344562', '#344f70'][i % 3]
          : ['#fff0cb', '#ffd79d', '#d7ebff', '#94bdd9'][Math.floor(rng() * 4)]
        c.fillRect(i * 32 + 2, j * 32 + 3, 29, 23)
        c.fillStyle = 'rgba(26,36,60,' + rng() * 0.65 + ')'
        c.fillRect(i * 32 + 2, j * 32 + 7, 29, 19)
        c.fillStyle = '#1d273c'
        c.fillRect(i * 32, j * 32 + 24, 32, 2)
        if (rng() > 0.53) c.fillRect(i * 32 + 13, j * 32 + 16, 6, 10)
      }
    }
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return new T.MeshBasicMaterial({ map: tex })
}
const facades: T.MeshBasicMaterial[] = []
export function prepareFacades() {
  facades.push(windows(74), windows(43), windows(647))
}
export function clearFacades() {
  facades.length = 0
}
export function tower(b: Batch, x: number, y: number, z: number, w: number, h: number, d: number, idx = 0) {
  b.block(x, y + h / 2, z, w, h, d, 0x3f5065)
  const nx = Math.max(1, Math.round(w / 40)),
    nz = Math.max(1, Math.round(d / 40)),
    ny = Math.max(1, Math.round(h / 80))
  for (const sign of [-1, 1])
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++)
        b.wall(
          x + w * ((i + 0.5) / nx - 0.5),
          y + (h * (j + 0.5)) / ny,
          z + sign * (d / 2 + 0.04),
          w / nx,
          h / ny,
          sign < 0 ? Math.PI : 0,
          facades[idx],
        )
      for (let i = 0; i < nz; i++)
        b.wall(
          x + sign * (w / 2 + 0.04),
          y + (h * (j + 0.5)) / ny,
          z + d * ((i + 0.5) / nz - 0.5),
          d / nz,
          h / ny,
          (sign * Math.PI) / 2,
          facades[idx],
        )
    }
  b.block(x, y + h, z, w + 0.3, 0.32, d + 0.3, 0xc2c9d4)
  b.block(x, y + h + 1, z, w * 0.6, 2, d * 0.7, 0x384658)
  b.dot(x + w * 0.26, y + h + 2.3, z, 0.5, 0.6, 0.5, 0xff472b, glow)
}
export async function skyline(scene: T.Scene) {
  const res = await fetch('./osaka.json')
  if (!res.ok) throw new Error('City data: ' + res.status)
  const data: [number, [number, number][]][] = await res.json()
  const pos: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  // Rotate PLATEAU footprints to the station axis. Keep the playable foreground clear.
  for (const [height, points] of data) {
    const p = points.map(([x, z]) => [(0.853 * x - 0.523 * z) * 0.47, (0.523 * x + 0.853 * z) * 0.47])
    const x = p[0][0],
      z = p[0][1]
    const d = Math.hypot(x, z)
    const h = height * 0.56
    if (d > 545 || h < d * 0.054 || p.some(([x, z]) => x > -182 && x < 189 && z > -246 && z < 166)) continue
    for (let i = 0; i < p.length; i++) {
      const [x0, z0] = p[i],
        [x1, z1] = p[(i + 1) % p.length],
        w = Math.hypot(x0 - x1, z0 - z1),
        j = pos.length / 3
      if (w < 0.08) continue
      pos.push(x0, -1, z0, x1, -1, z1, x1, h, z1, x0, h, z0)
      uv.push(0, 0, w / 29, 0, w / 29, h / 85, 0, h / 85)
      indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  const mat = facades[1].clone()
  mat.side = T.DoubleSide
  scene.add(new T.Mesh(geo, mat))
}
