import * as T from 'three'
import { Batch, contact, glow, label, random, solid, steel } from '../../../../core/art.ts'
import { izumiColumns } from './undergroundLayout.ts'
import { signMaterial, umedaFaceMaterial } from '../../signage/index.ts'
import { archPlasterMat } from '../../station/plenumKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { jrPbr } from '../../station/jrPbrPalette.ts'

const ring = new T.TorusGeometry(1, 0.012, 6, 60)
const plate = new T.CircleGeometry(1, 80)
const cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 36)
const leaf = new T.OctahedronGeometry(0.5)
const lamp = new T.SphereGeometry(0.5, 12, 8)

// The post-2019 installation is dry: reflected light on metal leaves and
// the pavement takes the place of the old fountain.
export function waterTree(g: T.Group) {
  const b = new Batch(g),
    rng = random(2019)
  const plaster = archPlasterMat()
  const { brushedAluminum, darkCharcoalFrame } = oscRetailPbr()
  const { honedMarble } = jrPbr()
  for (const [x, z] of izumiColumns) {
    b.block(x, 2.15, z, 0.87, 4.32, 0.87, 0xffffff, honedMarble, 0, 0, 0, cylinder)
    b.block(x, 0.18, z, 0.9, 0.36, 0.9, 0x8d979c, steel, 0, 0, 0, cylinder)
    b.block(x, 4.06, z, 1.05, 0.38, 1.05, 0xf6f2ea, plaster, 0, 0, 0, cylinder)
    contact(b, x, 0, z, 1.91, 1.91)
  }
  b.block(0, 4.19, 0, 7.59, 7.59, 1, 0x112737, steel, -0.02, Math.PI / 2, 0, plate)
  // Recessed architectural ceiling light troughs & brushed aluminum wave-ribbed radial louvers (below 4.30 soffit)
  for (const r of [7.64, 7.93, 10.07, 10.28]) {
    const channelGeo = new T.TorusGeometry(r, 0.04, 6, 60)
    b.block(0, 4.155, 0, 1, 1, 1, 0xffffff, darkCharcoalFrame, 0, Math.PI / 2, 0, channelGeo)
    b.block(0, 4.118, 0, r, r, r, 0xefe7d4, glow, 0, Math.PI / 2, 0, ring)
  }
  for (const [ri, r] of [8.85, 11.2, 12.85].entries()) {
    const baffleGeo = new T.TorusGeometry(r, 0.055, 6, 64)
    b.block(0, 4.19 + (ri % 2) * 0.025, 0, 1, 1, 1, 0xffffff, brushedAluminum, 0, Math.PI / 2, 0, baffleGeo)
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    const wave = 0.022 * Math.sin(i * 0.8)
    b.pipe(
      7.65 * Math.sin(a),
      4.165 + wave,
      7.65 * Math.cos(a),
      13.6 * Math.sin(a),
      4.165 + wave,
      13.6 * Math.cos(a),
      0.068,
      0xffffff,
      brushedAluminum,
      true,
    )
  }
  const silver = new T.MeshStandardMaterial({ metalness: 0.91, roughness: 0.15, envMapIntensity: 2.45 })
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24
    const point = (t: number) => {
      const r = 0.521 - 0.082 * Math.sin(t * 1.09 * Math.PI) + Math.pow(t, 6.12) * (4.44 + rng() * 0.75)
      const theta = a + 0.38 * t
      return new T.Vector3(Math.cos(theta) * r, 4.138 * t, Math.sin(theta) * r)
    }
    let p = point(0)
    for (let j = 1; j <= 16; j++) {
      const q = point(j / 16)
      b.pipe(p.x, p.y, p.z, q.x, q.y, q.z, j < 10 ? 0.061 : 0.036, i % 3 ? 0xc5d2d9 : 0xf5faf4, silver)
      if (i % 4 === 0) b.pipe(p.x + 0.017, p.y, p.z, q.x + 0.017, q.y, q.z, 0.019, 0x61b4dd, glow)
      p = q
    }
  }
  for (let i = 0; i < 525; i++) {
    const a = rng() * Math.PI * 2,
      r = 1.3 + Math.sqrt(rng()) * 6.01
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      h = 3.32 + rng() * 0.79 - 0.32 * Math.cos(r)
    const hue = [0x23537a, 0x529fba, 0xacc5de, 0x80dde4, 0xd9ecff][i % 5]
    b.pipe(x, 4.17, z, x, h, z, 0.007, 0xb9d4df, silver)
    b.block(
      x,
      h,
      z,
      0.13 + rng() * 0.34,
      0.15 + rng() * 0.31,
      0.046,
      hue,
      i % 5 === 0 ? glow : silver,
      a + rng(),
      rng() * 1.38,
      0.32 + rng(),
      leaf,
    )
    if (i % 3 === 0) b.block(x, h - 0.13, z, 0.047, 0.06, 0.047, 0xcbfaff, glow, 0, 0, 0, lamp)
  }
  b.block(0, 0.058, 0, 1.112, 0.114, 1.112, 0x5b7987, steel, 0, 0, 0, cylinder)
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 uv0;
      void main(){uv0=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 uv0;uniform float time;
      void main(){
        float r=length(uv0),a=atan(uv0.y,uv0.x);
        float t=time*.56;
        float tile=abs(fract(16.*r)-.5);
        float ray=abs(fract(a*10.1859)-.5);
        float grout=smoothstep(.465,.49,max(tile,ray));
        float ripple=.45+.24*sin(42.*r+1.6*cos(5.*a+t)-3.*t)+.22*sin(29.*r+2.1*sin(8.*a-t)+t);
        vec3 tint=mix(vec3(.04,.29,.54),vec3(.39,.88,1.11),ripple);
        float band=pow(max(0.,cos(15.9*r-t)),12.);
        float alpha=(1.-smoothstep(.58,.995,r))*(.58+band*.19);
        gl_FragColor=vec4(tint*(1.-.52*grout)+vec3(.13,.32,.31)*band,alpha);
        #include <colorspace_fragment>
      }`,
  })
  const shimmer = new T.Mesh(plate, material)
  shimmer.name = 'Izumi light pool'
  shimmer.rotation.x = -Math.PI / 2
  shimmer.position.y = 0.021
  shimmer.scale.set(10.6, 10.6, 1)
  g.add(shimmer)
  for (const r of [3.4, 6.2, 8.31, 8.44, 9.66, 10.3]) {
    const geo = new T.TorusGeometry(r, 0.029, 5, 72)
    b.block(0, 0.026, 0, 1, 1, 1, 0x807968, steel, 0, Math.PI / 2, 0, geo)
  }
  const portalFace = umedaFaceMaterial(
    { jp: '泉の広場', en: 'IZUMI NO HIROBA', align: 'center' },
    7.33,
    1.49,
    'whity',
    'Izumi no Hiroba portal',
  )
  for (const yaw of [Math.PI / 2, -Math.PI / 2]) {
    const s = Math.sin(yaw)
    b.wall(s * 13.88, 2.54, 0, 7.33, 1.49, -yaw, portalFace)
  }
  // Whity Umeda Winter 2026 ("Sweets Wonderland", 2026-11-20 to 12-25) festive overhead
  // column garlands & pastel-gold holiday ceiling pendants around WATER TREE (all y >= 3.4 m).
  const wreathGeo = new T.TorusGeometry(0.51, 0.085, 8, 20)
  const wreathLight = new T.TorusGeometry(0.57, 0.024, 6, 20)
  const pastel = [0xffb7d5, 0x9be8d8, 0xffe49c, 0xd8b8ff]
  for (const [ci, [x, z]] of izumiColumns.entries()) {
    b.block(x, 3.66, z, 1, 1, 1, 0x1f543c, solid, 0, Math.PI / 2, 0, wreathGeo)
    b.block(x, 3.66, z, 1, 1, 1, 0xffe59e, glow, 0, Math.PI / 2, 0, wreathLight)
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + ci * 0.4
      b.dot(
        x + Math.cos(a) * 0.56,
        3.56,
        z + Math.sin(a) * 0.56,
        0.095,
        0.095,
        0.095,
        pastel[(ci + k) % pastel.length],
        k % 2 === 0 ? glow : steel,
      )
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 + Math.PI / 16
    const rx = Math.sin(a) * 9.15
    const rz = Math.cos(a) * 9.15
    const hy = 3.55 + (i % 2) * 0.18
    b.pipe(rx, hy + 0.08, rz, rx, 4.14, rz, 0.014, 0xd4b168, steel)
    b.block(rx, hy, rz, 0.16, 0.16, 0.16, pastel[i % pastel.length], glow, a, Math.PI / 4, 0, leaf)
  }
  const winterRibbon = signMaterial(
    'whity-winter-2026-izumi',
    5.4,
    0.42,
    (c, w, h) => {
      c.fillStyle = '#2d1c2e'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f2cc78'
      c.fillRect(0, 0, w, 4)
      c.fillRect(0, h - 4, w, 4)
      label(c, 'Whity Umeda Winter 2026   ·   SWEETS WONDERLAND   11.20–12.25', w * 0.5, h * 0.52, h * 0.44, '#fff4dc', 740, 'center', w * 0.94)
    },
    { pxPerMeter: 180, lit: true, name: 'Whity Izumi Winter 2026 ribbon', theme: 'whity', role: 'fascia' },
  )
  for (const yaw of [Math.PI / 2, -Math.PI / 2]) {
    const s = Math.sin(yaw)
    b.wall(s * 13.88, 3.52, 0, 5.4, 0.42, -yaw, winterRibbon)
  }
  b.finish()
  return (t: number) => {
    material.uniforms.time.value = t
  }
}
