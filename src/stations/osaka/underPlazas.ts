import * as T from 'three'
import { Batch, board, canvas, contact, glow, hanging, random, solid, steel, warm } from '../../core/art.ts'
import { diamorColumns, izumiColumns } from './undergroundLayout.ts'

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
  for (const [x, z] of izumiColumns) {
    b.block(x, 2.15, z, 0.87, 4.32, 0.87, 0xe3ded3, solid, 0, 0, 0, cylinder)
    b.block(x, 0.18, z, 0.9, 0.36, 0.9, 0x69777d, steel, 0, 0, 0, cylinder)
    b.block(x, 4.06, z, 1.05, 0.38, 1.05, 0xf6f2ea, solid, 0, 0, 0, cylinder)
    contact(b, x, 0, z, 1.91, 1.91)
  }
  b.block(0, 4.19, 0, 7.59, 7.59, 1, 0x112737, steel, -0.02, Math.PI / 2, 0, plate)
  for (const r of [7.64, 7.93, 10.07, 10.28]) {
    b.block(0, 4.112, 0, r, r, r, 0xf5efdc, glow, 0, Math.PI / 2, 0, ring)
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16
    b.pipe(
      7.65 * Math.sin(a),
      4.153,
      7.65 * Math.cos(a),
      13.6 * Math.sin(a),
      4.153,
      13.6 * Math.cos(a),
      0.037,
      0x514239,
      steel,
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
  for (const yaw of [Math.PI / 2, -Math.PI / 2]) {
    const s = Math.sin(yaw)
    b.wall(s * 13.88, 2.54, 0, 7.33, 1.49, -yaw, board('泉の広場', 'IZUMI NO HIROBA', '#e8e1d7', '#343332'))
  }
  b.finish()
  return (t: number) => {
    material.uniforms.time.value = t
  }
}

function mosaic() {
  const map = canvas(1536, 1536, (c) => {
    const rng = random(925)
    c.translate(768, 768)
    const rows = 78
    const tones = ['#f1dfbf', '#e9ceaa', '#bc6948', '#673627', '#303c36', '#e9dfcd', '#e9ddd2', '#c79973']
    for (let j = 1; j <= rows; j++) {
      const r = (j * 768) / rows
      const n = Math.max(8, Math.floor(r * 0.57))
      for (let k = 0; k < n; k++) {
        const t = (k * 2 * Math.PI) / n
        let v = 0
        if ([6, 13, 35, 63, 71, 77].includes(j)) v = 4
        else if ([10, 16, 18, 31, 46, 52, 59, 66, 69].includes(j)) v = 2
        else if (j > 52 && j < 59) v = Math.floor((k * 32) / n) % 2 ? 2 : 5
        else if (j > 35 && j < 46) v = Math.sin(t * 14 + (j - 35) * 0.5) > 0.13 ? 7 : 4
        else if (j > 18 && j < 31) v = (Math.floor((k * 16) / n) + j) % 2 ? 1 : 6
        else if (j > 63) v = j % 2 ? 1 : 5
        c.beginPath()
        c.arc(0, 0, r, t, t + (2 * Math.PI) / n)
        c.arc(0, 0, ((j - 1) * 768) / rows, t + (2 * Math.PI) / n, t, true)
        c.closePath()
        c.fillStyle = tones[v]
        c.fill()
        c.fillStyle = 'rgba(81,49,20,' + rng() * 0.153 + ')'
        c.fill()
        c.strokeStyle = '#694b3555'
        c.lineWidth = 0.9
        c.stroke()
      }
    }
    for (let k = 0; k < 12; k++) {
      c.rotate(Math.PI / 6)
      c.beginPath()
      c.moveTo(-8, -542)
      c.lineTo(0, -576)
      c.lineTo(8, -542)
      c.lineTo(0, -503)
      c.closePath()
      c.fillStyle = '#462d1c'
      c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.39, metalness: 0.135 })
}

export function rotunda(g: T.Group) {
  const b = new Batch(g)
  const tile = mosaic()
  b.block(-4, 0.016, 250, 8.94, 8.94, 1, 0xffffff, tile, 0, -Math.PI / 2, 0, plate)
  b.block(-4, 5.18, 250, 20.9, 20.9, 1, 0xebe0c8, solid, 0, Math.PI / 2, 0, plate)
  for (const [x, z] of diamorColumns) {
    for (const [h, w, H, c] of [
      [2.5, 1.194, 5.1, 0xebd8bc],
      [0.15, 1.23, 0.31, 0x916e51],
      [4.49, 1.43, 0.36, 0xb99965],
      [4.85, 1.66, 0.39, 0xffefdb],
    ]) {
      b.block(x, h, z, w, H, w, c, solid, 0, 0, 0, cylinder)
    }
    for (const v of [0.393, 3.97, 4.21])
      b.block(x, v, z, 1.23, 0.07, 1.23, 0xaf805a, steel, 0, 0, 0, cylinder)
  }
  for (const r of [6.9, 8.16, 9.58, 10.5, 11.6]) {
    b.block(
      -4,
      4.87,
      250,
      r,
      r,
      r,
      r === 8.16 || r === 10.5 ? warm : 0xc8a47a,
      r === 8.16 || r === 10.5 ? glow : solid,
      0,
      Math.PI / 2,
      0,
      ring,
    )
  }
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36
    b.pipe(
      -4 + 8.23 * Math.sin(a),
      4.89,
      250 + 8.23 * Math.cos(a),
      -4 + 9.49 * Math.sin(a),
      4.89,
      250 + 9.49 * Math.cos(a),
      0.127,
      0xeee6dc,
      glow,
      true,
    )
  }
  const bronze = 0x624633
  const profile = new T.LatheGeometry(
    [
      [0, 0],
      [0.49, 0.02],
      [0.49, 0.16],
      [0.36, 0.27],
      [0.31, 0.46],
      [0.25, 1.32],
      [0.38, 1.53],
      [0.37, 1.59],
      [0.16, 1.67],
      [0, 1.67],
    ].map(([x, y]) => new T.Vector2(x, y)),
    24,
  )
  b.block(-4, 0, 250, 1, 1, 1, bronze, steel, 0, 0, 0, profile)
  // Bronze standing figure and floral finial on the rotunda's central lamp.
  b.pipe(-4, 1.6, 250, -3.91, 2.42, 250.05, 0.28, bronze, steel)
  b.dot(-3.97, 2.68, 250, 0.344, 0.72, 0.25, bronze, steel)
  b.dot(-4, 3.114, 250, 0.223, 0.267, 0.235, bronze, steel)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    b.pipe(
      -4 + 0.17 * Math.sin(a),
      1.66,
      250 + 0.17 * Math.cos(a),
      -3.97 + 0.114 * Math.sin(a + 0.29),
      2.74,
      250 + 0.11 * Math.cos(a + 0.29),
      0.061,
      0x73513b,
      steel,
    )
    b.block(
      -4 + 0.216 * Math.cos(a),
      3.97,
      250 + 0.216 * Math.sin(a),
      0.413,
      0.84,
      0.21,
      0x276356,
      steel,
      -a,
      0.39,
      1,
      leaf,
    )
  }
  for (const s of [-1, 1]) {
    b.pipe(-4 + s * 0.16, 2.84, 250, -4 + s * 0.31, 3.15, 250, 0.096, bronze, steel)
    b.pipe(-4 + s * 0.31, 3.15, 250, -4 + s * 0.09, 3.49, 250, 0.086, bronze, steel)
  }
  b.pipe(-4, 3.44, 250, -4, 4.188, 250, 0.091, 0x71542a, steel)
  b.dot(-4, 4.36, 250, 0.48, 0.47, 0.48, warm, glow)
  b.finish()
}
export function galleria(g: T.Group) {
  const b = new Batch(g),
    spring = 3.018
  for (const x of [-13.1, 5.1])
    for (let j = 0; j < 5; j++) {
      const z = 195 + 9.6 * j
      b.block(x, 2.19, z, 1.29, 4.36, 1.29, 0xe7d6b6)
      for (const h of [0.21, 1.2, 3.3, 3.72]) b.block(x, h, z, 1.39, 0.174, 1.4, 0x9f7556)
      for (const d of [-1, 1]) b.block(x + d * 0.69, 2.32, z, 0.127, 1.19, 0.27, warm, glow)
    }
  for (let j = 0; j < 14; j++) {
    const z = 189.5 + 3.64 * j
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 16,
        A = ((i + 1) * Math.PI) / 16
      const x = -4 + Math.cos(a) * 8.4,
        X = -4 + Math.cos(A) * 8.4
      const y = spring + 2.63 * Math.sin(a),
        Y = spring + 2.63 * Math.sin(A)
      b.pipe(x, y, z, X, Y, z, 0.13, 0x3c695a, steel, true)
      b.pipe(x, y, z, x, y, z + 3.64, 0.074, 0x558673, steel, true)
      b.block(
        (x + X) / 2,
        (y + Y) / 2 + 0.086,
        z + 1.82,
        Math.hypot(X - x, Y - y) + 0.02,
        0.059,
        3.63,
        i % 3 ? 0x627c90 : 0x6e8b9f,
        glow,
        0,
        0,
        Math.atan2(Y - y, X - x),
      )
    }
  }
  for (const x of [-14.18, 6.18]) b.block(x, 4.43, 214, 4.1, 0.26, 52, 0xe9d8bb)
  b.block(-14.69, 2.5, 218, 0.57, 5.02, 42, 0xc6886a)
  for (let j = 0; j < 16; j++) {
    const z = 198.8 + j * 2.51
    b.block(-14.32, 2.42, z, 0.184, 4.6, 2.44, 0xe5c8a9)
    b.block(-14.18, 1.8, z, 0.13, 1.32, 1.64, 0x41352f)
    b.block(-14.1, 2.38, z, 0.08, 0.12, 1.87, warm, glow)
  }
  hanging(b, -3.9, 3.61, 236, 'ディアモール大阪', 'DIAMOR  OSAKA', '↑', Math.PI, 6.25, '#d4a869')
  b.finish()
}
