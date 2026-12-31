import * as T from 'three'
import { Batch, canvas, contact, glass, glow, label, random, solid, steel, warm } from '../../../core/art.ts'
import { lightFlares, type Flare } from './jrOptics.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { channelLetters } from './fasciaLetters.ts'
import { hourglassPosts } from './tokiPlazaLayout.ts'
import { signMaterial } from '../signage/index.ts'

const pi = Math.PI
const bronze = 0x664335,
  pearl = 0xe8e7e0
const porcelain = new T.MeshStandardMaterial({ roughness: 0.62, emissive: 0x463627, emissiveIntensity: 0.15 })

// The south entrance was refitted in 2026. A single instanced LED sleeve per
// post carries all the points; the fall lengths approximate the four cycles.
function hourglasses(b: Batch) {
  const leds = new T.ShaderMaterial({
    name: 'Hourglass LEDs',
    userData: { reactive: 0.85 },
    uniforms: { seconds: { value: 0 } },
    vertexShader: `
      varying vec2 panel;
      varying float interval;
      varying float rim;
      void main() {
        panel = uv;
        vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        float x = instanceMatrix[3].x;
        interval = x < -9. ? 3600. : x < 0. ? 900. : x < 9. ? 300. : 60.;
        rim = 1. - clamp(dot(normalMatrix * normal, normalize(-p.xyz)), 0., 1.);
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec2 panel;
      varying float interval;
      varying float rim;
      uniform float seconds;
      float hash(vec2 p) {
        vec3 h = fract(p.xyx * vec3(.1031, .1030, .0973));
        h += dot(h, h.yzx + 33.33);
        return fract((h.x + h.y) * h.z);
      }
      void main() {
        vec2 grid = panel * vec2(88., 144.);
        vec2 cell = floor(grid);
        float seed = hash(cell);
        float t = mod(seconds, 3600.);
        float age = fract(t / interval);
        float y = (cell.y + .5) / 144.;
        float level = y < .5 ? age : 1. - age;
        float light = smoothstep(.86 - level * .48, .97 - level * .48, abs(y * 2. - 1.));
        float stream = fract(y + t * .32 + hash(vec2(cell.x, 1.)));
        float sparkle = pow(max(0., sin(seed * 86. + t * 4.)), 7.);
        float sand = smoothstep(.928, 1., stream) * (.46 + sparkle);
        float edge = length(fract(grid) - .5);
        float dotMask = 1. - smoothstep(.18, .31, edge);
        float grain = mix(dotMask, .19, smoothstep(.24, .95, length(fwidth(grid))));
        float power = (.025 + 1.24 * light + sand + .08 * sparkle) * (.45 + seed);
        vec3 tint = mix(vec3(.68, .78, 1.), vec3(1., .51, .76), .5 + .5 * sin(t * .043 + y));
        vec3 metal = vec3(.12, .086, .073) + pow(rim, 3.) * vec3(.23, .21, .27);
        vec3 field = metal + tint * power * (.28 + grain * 4.25);
        gl_FragColor = vec4(field, 1.);
        #include <colorspace_fragment>
      }`,
  })
  const profile = Array.from(
    { length: 17 },
    (_, i) => new T.Vector2(0.425 + 0.132 * ((i - 8) / 8) ** 2, 5.45 * (i / 16 - 0.5)),
  )
  const sleeve = new T.LatheGeometry(profile, 36)
  const cap = new T.CylinderGeometry(0.558, 0.643, 1, 36)
  const rim = new T.CylinderGeometry(1, 1, 1, 36)
  const plinth = new T.LatheGeometry([
    [0.64, 0], [0.668, 0.026], [0.668, 0.145], [0.632, 0.183], [0.58, 0.183],
  ].map(([x, y]) => new T.Vector2(x, y)), 48)
  const bezel = new T.LatheGeometry([
    [0.55, -0.064], [0.603, -0.045], [0.603, -0.024], [0.566, -0.018],
    [0.566, 0.018], [0.595, 0.024], [0.595, 0.04], [0.541, 0.055],
  ].map(([x, y]) => new T.Vector2(x, y)), 48)
  const flares: Flare[] = []
  const center = 21.54
  for (const { x, z } of hourglassPosts) {
    contact(b, x, 18, z, 4.12, 3.15)
    b.block(x, 18, z, 1, 1, 1, 0xa9a5a2, jrPbr().flamedGranite, 0, 0, 0, plinth)
    b.block(x, 18.194, z, 0.655, 0.039, 0.655, 0xc5cac9, steel, 0, 0, 0, rim)
    b.block(x, 18.51, z, 1, 0.62, 1, bronze, steel, 0, 0, 0, cap)
    b.block(x, center, z, 1, 1, 1, 0xffffff, leds, 0, 0, 0, sleeve)
    b.block(x, 24.84, z, 1, 1.16, 1, bronze, steel, 0, pi, 0, cap)
    for (let i = 0; i <= 4; i++) {
      const { x: r, y: dy } = profile[4 * i]
      if (i === 0 || i === 4) {
        const h = center + dy
        b.block(x, h, z, 1, 1, 1, 0xb4b8b8, steel, 0, i ? pi : 0, 0, bezel)
        b.block(x, h, z, 0.572, 0.024, 0.572, 0xffdfb8, glow, 0, 0, 0, rim)
      } else {
        b.block(x, center + dy, z, r + 0.021, 0.042, r + 0.021, bronze, steel, 0, 0, 0, rim)
      }
      if (i === 4) {
        // The deck already catches the lower LEDs. Keep the flare at the crown, above head height.
        flares.push([x, center + dy - 0.24, z, 2.66, 1.82, 0xf3d4ff])
        continue
      }
      const to = profile[4 * i + 4]
      for (let j = 0; j < 8; j++) {
        const u = Math.sin((j * pi) / 4),
          v = Math.cos((j * pi) / 4)
        b.pipe(
          x + u * r,
          center + dy,
          z + v * r,
          x + u * to.x,
          center + to.y,
          z + v * to.x,
          0.027,
          bronze,
          steel,
          true,
        )
      }
    }
  }
  lightFlares(b.parent, 'Hourglass flares', flares, 115)
  return (seconds: number) => {
    leds.uniforms.seconds.value = seconds
  }
}

function valanceLetters(b: Batch) {
  const tilt = 0.31, y = 25.61, z = 36.012
  const cos = Math.cos(tilt), sin = Math.sin(tilt)
  for (const [x, w] of [[-9, 5.22], [9, 5.9]]) {
    b.block(x, y + 0.07 * sin, z + 0.07 * cos, w, 1.79, 0.14, 0x333436, steel, pi, tilt)
    for (const s of [-1, 1]) {
      b.block(x + s * w * 0.39, y + 0.5 * sin, z + 0.5 * cos, 0.097, 1.32, 0.87, 0x515154, steel, pi, tilt)
      b.block(x, y + s * 0.89 * cos, z - s * 0.89 * sin, w + 0.02, 0.042, 0.087, 0x8e9295, steel, pi, tilt)
    }
  }
  channelLetters(b, 'LUCUA', -9, y + 0.32 * cos, z - 0.32 * sin, 3.53, 0.66, pi, 0xff9250, tilt)
  channelLetters(b, 'SOUTH', -9, y - 0.42 * cos, z + 0.42 * sin, 2.72, 0.44, pi, 0xf88944, tilt)
  channelLetters(b, 'DAIMARU', 8.57, y, z, 4.13, 0.623, pi, 0x48cfd8, tilt)
  const badge = new T.CylinderGeometry(0.373, 0.373, 0.11, 40)
  b.block(11.18, y - 0.053 * sin, z - 0.053 * cos, 1, 1, 1, 0x169eb3, glow, pi, tilt + pi / 2, 0, badge)
  for (const v of [-0.11, 0, 0.11])
    b.block(11.18, y + v * cos - 0.115 * sin, z - v * sin - 0.115 * cos,
      0.58, 0.026, 0.018, 0xa6e8ec, steel, pi, tilt, 0.44)
}

function southEntrance(b: Batch) {
  // Rounded valance continuing into a low soffit. Separate side decks leave
  // a full-width slot over the west flight up from the bridge ticket line.
  const end = new T.Shape()
  end.moveTo(36.16, 26.8)
  end.lineTo(36.16, 26.42)
  end.quadraticCurveTo(36.24, 24.17, 39.42, 24.17)
  end.lineTo(60, 24.17)
  end.lineTo(60, 26.8)
  end.closePath()
  const canopy = new T.ExtrudeGeometry(end, { depth: 36.8, bevelEnabled: false, curveSegments: 16 })
  b.block(18.4, 0, 0, 1, 1, 1, 0xe5e3de, porcelain, -pi / 2, 0, 0, canopy)
  valanceLetters(b)
  for (let i = -8; i <= 8; i++) {
    const x = i * 2.25
    b.block(x, 24.158, 49.71, 0.029, 0.032, 20.58, 0x938981)
    for (let j = 0; j < 9; j++) {
      const a = (j * pi) / 18,
        A = ((j + 1) * pi) / 18
      b.pipe(
        x,
        26.43 - 2.272 * Math.sin(a),
        39.42 - 3.27 * Math.cos(a),
        x,
        26.43 - 2.272 * Math.sin(A),
        39.42 - 3.27 * Math.cos(A),
        0.029,
        0x918e8b,
        steel,
        true,
      )
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 5.25
    b.block(x, 24.122, 49.56, 0.267, 0.082, 20.86, 0x494547, steel)
    for (let j = 0; j < 7; j++) b.block(x, 24.077, 40.26 + 3 * j, 0.198, 0.026, 1.237, 0xffefcf, glow)
  }
  for (const [x0, x1, z0] of [
    [-18.45, -9.53, 41.5],
    [-2.46, 18.45, 41.5],
    [-9.53, -2.46, 54.25],
  ])
    // Keep top at y = 17.97 (0.033 m below ground mesh at 18.003) so the extended walkable 5F south deck never z-fights.
    b.block((x0 + x1) / 2, 17.59, (z0 + 64) / 2, x1 - x0, 0.76, 64 - z0, 0xa4a398, solid)
  for (const s of [-1, 1]) {
    for (const x of [2, 14]) {
      b.block(x * s, 21.07, 46.42, 0.72, 6.18, 0.732, pearl, porcelain)
      for (const y of [18.173, 20.24, 22.31]) b.block(x * s, y, 46.42, 0.731, 0.042, 0.744, 0x908679, steel)
    }
    b.block(18.23 * s, 21.08, 51.95, 0.19, 6.16, 20.9, 0xb0c6ca, glass)
    for (let z = 41.6; z <= 62.4; z += 1.9) b.block(18.23 * s, 21.08, z, 0.23, 6.16, 0.115, pearl, steel)
  }
  // 2026 South Gate 6F backdrop: alternating dark-charcoal & glowing purple /
  // magenta / blue frosted square lightbox matrix (nomura_2026_02..05).
  const lightboxGlow = new T.MeshBasicMaterial({
    name: 'South 5F lightbox matrix',
    color: new T.Color(1.42, 1.42, 1.46),
    toneMapped: false,
  })
  const lightboxUpper = new T.MeshBasicMaterial({
    name: 'South 5F lightbox upper',
    color: new T.Color(0.86, 0.84, 0.94),
    toneMapped: false,
  })
  const heroPalette = [0xa876ff, 0xe46cc8, 0x769eff, 0xecdcff, 0xc77df4, 0x8a82ff, 0xd88ce8]
  const upperPalette = [0x4c4476, 0x3b4874, 0x624472, 0x454f7a, 0x564878]
  const rng = random(480)
  // Split lightbox backdrop around the central 5F Toki-no-Hiroba -> Daimaru 6F portal
  // (x ∈ [-4.45, +4.45] starts at y=21.85 for a full 3.85 m clear opening while keeping
  // the 7F/8F lightbox wall, wallDaimaru & entry6fSign 100% intact).
  b.block(-11.225, 24.93, 63.17, 13.55, 9.29, 0.39, 0x242632, porcelain)
  b.block(11.225, 24.93, 63.17, 13.55, 9.29, 0.39, 0x242632, porcelain)
  b.block(0, 25.7125, 63.17, 8.9, 7.725, 0.39, 0x242632, porcelain)
  for (let u = -20; u < 20; u++) {
    const x = (u + 0.5) * 0.9
    for (let j = 2; j < 11; j++) {
      if (Math.abs(x) < 4.5 && j < 4) continue
      const lit = (u + j) % 2 !== 0
      const heroBand = j >= 2 && j <= 5
      if (lit) {
        // Horizontal color wave across the matrix: cool blue-violet east, magenta-violet center, purple-blue west
        const waveIdx = Math.abs(Math.floor(u * 0.35 + j * 1.7 + rng() * 2.4))
        const color = heroBand
          ? heroPalette[waveIdx % heroPalette.length]
          : upperPalette[Math.floor(rng() * upperPalette.length)]
        b.block(x, 18.553 + 1.08 * j, 62.74, 0.82, 1.0, 0.18, color, heroBand ? lightboxGlow : lightboxUpper)
      } else {
        b.block(x, 18.553 + 1.08 * j, 62.58, 0.84, 1.02, 0.24, 0x232631, steel)
      }
    }
  }
  // Glowing cyan-teal DAIMARU emblem + wordmark mounted across the checkered lightbox wall
  // directly above the central Daimaru 6F portal (nomura_2026_01/03/06).
  const wallDaimaru = signMaterial(
    'toki-south-wall-daimaru-2026',
    5.4,
    1.04,
    (c, w, h) => {
      c.clearRect(0, 0, w, h)
      c.fillStyle = 'rgba(22, 24, 34, 0.72)'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = '#6fe6ee'
      c.lineWidth = Math.max(4, h * 0.03)
      c.strokeRect(4, 4, w - 8, h - 8)
      const r = h * 0.34
      const cx = w * 0.14
      const cy = h * 0.5
      c.beginPath()
      c.arc(cx, cy, r, 0, pi * 2)
      c.fillStyle = '#3ad6df'
      c.fill()
      c.lineWidth = Math.max(3, h * 0.025)
      c.strokeStyle = '#c8ffff'
      c.stroke()
      label(c, 'D', cx, cy + h * 0.02, h * 0.44, '#142934', 800, 'center')
    },
    { pxPerMeter: 180, lit: true, name: 'South wall DAIMARU 6F emblem', theme: 'daimaru', texts: ['DAIMARU'], role: 'fascia' },
  )
  b.block(0, 23.02, 62.36, 5.52, 1.12, 0.12, 0x242834, steel)
  b.wall(0, 23.02, 62.29, 5.4, 1.04, pi, wallDaimaru)
  channelLetters(b, 'DAIMARU', -0.486, 23.02, 62.29, 3.86, 0.533, pi, 0x52dae5)
  // Central 6F entrance canopy header fascia
  const entry6fSign = signMaterial(
    'toki-south-entry-6f-daimaru',
    6.4,
    0.44,
    (c, w, h) => {
      c.fillStyle = '#242225'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#6ce2ea'
      c.fillRect(0, 0, w, Math.max(3, h * 0.08))
      label(c, '大丸梅田店 6F 連絡口  ·  DAIMARU 6F / LUCUA SOUTH', w * 0.5, h * 0.56, h * 0.46, '#f6f4ee', 700, 'center', w * 0.94)
    },
    {
      pxPerMeter: 220,
      lit: true,
      name: 'South 5F Daimaru 6F portal fascia',
      theme: 'daimaru',
      texts: ['大丸梅田店 6F 連絡口', 'DAIMARU 6F / LUCUA SOUTH'],
      role: 'fascia',
    },
  )
  b.block(0, 22.14, 61.07, 6.52, 0.5, 0.09, 0x272529, steel)
  b.wall(0, 22.14, 61.015, 6.4, 0.44, pi, entry6fSign)
  for (const s of [-1, 1]) {
    b.block(s * 11.25, 19.066, 62.734, 13.5, 2.133, 0.578, 0xc1b9ab, porcelain)
    b.block(s * 11.25, 20.162, 62.569, 13.5, 0.064, 0.454, 0x898888, steel)
    for (let j = 0; j < 6; j++) b.block(s * (5.625 + 2.25 * j), 19.066, 62.435, 0.031, 2.133, 0.049, 0x766d65)
    b.block(s * 4.52, 20.16, 62.78, 0.19, 4.32, 0.48, pearl, steel)
    // The sliding leaves in stationEntrances retract behind these fixed sidelights.
    b.block(s * 3.7025, 19.925, 62.94, 1.445, 3.85, 0.063, 0xa2c2c7, glass)
    b.block(s * 3.7025, 19.162, 62.732, 1.41, 0.084, 0.062, 0xcbbfa8, steel)
    b.block(s * 2.98, 19.925, 62.77, 0.058, 3.85, 0.11, 0x514d42, steel)
    for (let j = 0; j < 3; j++) {
      const x = s * (0.751 + j * 1.49)
      b.block(x, 21.58, 63.972, 0.201, 0.075, 3.72, 0xffefcf, glow)
    }
  }
  // Glazed transom & crossbar spanning above the open 5.90 m doorway (y ∈ [20.90, 21.85])
  b.block(0, 20.89, 62.77, 5.902, 0.09, 0.11, 0x514d42, steel)
  b.block(0, 21.3925, 62.94, 5.9, 0.915, 0.063, 0xa2c2c7, glass)
  b.block(0, 17.925, 65.06, 9.01, 0.151, 3.92, 0xb4afa6)
  b.block(0, 22.053, 62.183, 10.428, 0.24, 2.096, pearl, porcelain)
  b.block(0, 21.925, 61.179, 10.317, 0.04, 0.071, warm, glow)
}

// Recessed amber shop windows beneath the much quieter cladding seen from
// the tracks. Bake the fittings, reflection and falloff into one reusable bay.
export function shopWindows() {
  const rng = random(2847)
  const map = canvas(1536, 384, (c) => {
    for (let j = 0; j < 8; j++) {
      const x = j * 192
      const g = c.createLinearGradient(x, 0, x + 66, 384)
      for (const [i, tone] of ['#392723', '#ba8550', '#825139', '#47332e', '#19252f'].entries())
        g.addColorStop(i / 4, tone)
      c.fillStyle = g
      c.fillRect(x, 0, 193, 384)
      c.fillStyle = '#ffe3a4'
      c.fillRect(x + 9, 62, 175, 5)
      c.fillRect(x + 32, 28, 126, 3)
      c.fillStyle = '#30241a'
      c.fillRect(x + 21, 81, 2, 209)
      c.fillRect(x + 164, 81, 3, 209)
      for (let k = 0; k < 4; k++) {
        const y = 114 + k * 44
        c.fillStyle = '#503528'
        c.fillRect(x + 24, y, 140, 8)
        c.fillStyle = '#f5ae66'
        c.fillRect(x + 26, y + 8, 136, 2)
        for (let l = 0; l < 9; l++) {
          c.fillStyle = ['#402918', '#8d4834', '#715831', '#d6a076', '#46372e'][Math.floor(rng() * 5)]
          const h = 7 + rng() * 19
          c.fillRect(x + 27 + l * 15, y - h, 10 + rng() * 4, h)
        }
      }
      c.fillStyle = '#2e2b26'
      c.fillRect(x, 273, 192, 62)
      c.fillStyle = '#b9916f'
      c.fillRect(x, 272, 192, 4)
      c.fillStyle = '#273038'
      c.fillRect(x, 0, 5, 384)
      if (rng() < 0.39) {
        c.fillStyle = '#253c4ec7'
        c.fillRect(x, 0, 192, 384)
      }
    }
    c.fillStyle = '#c0e7ff18'
    for (let i = 0; i < 7; i++) {
      const x = 235 * i
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 54, 0)
      c.lineTo(x + 246, 384)
      c.lineTo(x + 192, 384)
      c.fill()
    }
  })
  return new T.MeshBasicMaterial({ name: 'North Gate retail', map })
}

function retailBays(east: boolean) {
  const rng = random(east ? 142 : 371)
  const map = canvas(1200, 1200, (c) => {
    for (let row = 0; row < 5; row++) {
      c.save()
      c.translate(0, row * 240)
      const wash = c.createLinearGradient(0, 0, 0, 240)
      const pale = east !== (row % 2 === 0)
      wash.addColorStop(0, '#4b463e')
      wash.addColorStop(0.22, pale ? '#c7b799' : '#bc883c')
      wash.addColorStop(0.63, pale ? '#9f8f79' : '#844925')
      wash.addColorStop(1, '#312e31')
      c.fillStyle = wash
      c.fillRect(0, 0, 1200, 240)
      c.fillStyle = '#efcfa0'
      c.fillRect(0, 33, 1200, 5)
      for (let j = 0; j < 16; j++) {
        const x = j * 75
        for (const y of [17, 53]) {
          c.fillStyle = '#ffffe7'
          c.fillRect(x + rng() * 19, y, 19 + rng() * 34, 4)
        }
        if (row === 0 || rng() < 0.35) {
          c.fillStyle = '#513b2a'
          c.fillRect(x + 1, 87, 73, 125)
          for (let k = 0; k < 5; k++) {
            for (let l = 0; l < 8; l++) {
              const h = 6 + 12 * rng()
              c.fillStyle = ['#cca873', '#914936', '#94825c', '#edd4a2', '#b0825b'][Math.floor(rng() * 5)]
              c.fillRect(x + 3 + l * 8.8, 107 + k * 24 - h, 6, h)
            }
            c.fillStyle = '#f4b665'
            c.fillRect(x + 1, 110 + k * 24, 73, 2)
          }
        } else {
          c.fillStyle = '#433627'
          c.fillRect(x + 36, 125, 4, 87)
          c.fillRect(x, 123, 75, 7)
          for (let k = 0; k < 4; k++) {
            c.fillStyle = ['#473633', '#e1cdad', '#bc7757', '#475262'][Math.floor(rng() * 4)]
            c.fillRect(x + k * 18, 134 + rng() * 11, 17, 43 + rng() * 26)
          }
        }
        c.fillStyle = '#b9e5de'
        c.fillRect(x, 207, 75, 31)
      }
      for (let i = 0; i < 7; i++) {
        c.fillStyle = rng() < 0.5 ? '#28405b76' : '#a5cde342'
        c.fillRect(rng() * 1200, 0, 41 + rng() * 72, 238)
      }
      c.fillStyle = '#6e737288'
      c.fillRect(0, 175, 1200, 64)
      c.fillStyle = '#e2dcc6'
      c.fillRect(0, 175, 1200, 4)
      c.restore()
    }
  })
  return new T.MeshBasicMaterial({ map, name: east ? 'LUCUA bays' : 'LUCUA 1100 bays' })
}

function northGate(b: Batch, windows: T.Material) {
  const rng = random(4638)
  // Below the long restaurant ribbon the two five-storey glazed corners
  // turn into the court. The cladding farther out is mostly opaque.
  for (const s of [-1, 1]) {
    const inner = s < 0 ? -26.52 : 19.46
    const center = inner + s * 9.6
    const wallEnd = s < 0 ? -120 : 122
    const edge = inner + s * 19.2,
      w = Math.abs(wallEnd - edge),
      x = (edge + wallEnd) / 2
    const bays = retailBays(s > 0)
    // Open a clean 5F glazed window band (x∈[20.26, 44.6], y∈[18.7, 21.5]) on East so
    // Afternoon Tea LOVE&TABLE overlooks JR Osaka Station's Great Roof trusses & Toki-no-Hiroba.
    if (s > 0) {
      b.wall(center, (21.6 + 36.2) / 2, -51.37, 19.2, 36.2 - 21.6, 0, bays)
      b.wall(center, (17.78 + 18.7) / 2, -51.37, 19.2, 18.7 - 17.78, 0, bays)
      b.wall((19.46 + 20.26) / 2, (18.7 + 21.6) / 2, -51.37, 20.26 - 19.46, 21.6 - 18.7, 0, bays)
      b.block((20.26 + 44.6) / 2, (18.7 + 21.5) / 2, -51.37, 44.6 - 20.26, 21.5 - 18.7, 0.04, 0x9ec0cc, glass)
    } else {
      b.wall(center, 26.99, -51.37, 19.2, 18.42, 0, bays)
    }
    // Split the atrium-facing return wall around the 5F Toki-no-Hiroba walk-through
    // portals (West LUCUA 1100 z∈[-61.5,-56.5]; East LUCUA z∈[-61.0,-56.0],
    // y∈[17.78, 21.60]) while keeping 6F–9F (y∈[21.60, 36.20]) 100% untouched.
    const retX = inner - s * 0.394
    const retYaw = (-s * pi) / 2
    const [cutZ0, cutZ1] = s < 0 ? [-61.5, -56.5] : [-61.0, -56.0]
    const cutTopY = 21.6
    // Upper 6F–9F return (y ∈ [21.60, 36.20], z ∈ [-65.37, -51.31])
    b.wall(retX, (cutTopY + 36.2) / 2, -58.34, 14.06, 36.2 - cutTopY, retYaw, bays)
    // Lower 5F return flanks north & south of the open walk-through portal
    // (East starts at -64.2 so it never slices across the 5F Atrium North East portal z∈[-68.0,-64.2]).
    for (const [z0, z1] of [
      [s > 0 ? -64.2 : -65.37, cutZ0],
      [cutZ1, -51.31],
    ]) {
      b.wall(retX, (17.78 + cutTopY) / 2, (z0 + z1) / 2, z1 - z0, cutTopY - 17.78, retYaw, bays)
    }
    b.block(inner - s * 0.255, 26.99, -51.24, 0.6, 18.42, 0.432, 0xb2a993, steel)
    for (let i = 0; i <= 12; i++) {
      b.block(center - 9.6 + 1.6 * i, 26.99, -51.261, 0.063, 18.42, 0.189, 0xa9a79e, steel)
      if (i < 9) {
        const mz = -51.66 - 1.6 * i
        if ((mz > cutZ0 - 0.1 && mz < cutZ1 + 0.1) || (s > 0 && mz < -64.2)) {
          b.block(inner - s * 0.463, (cutTopY + 36.2) / 2, mz, 0.123, 36.2 - cutTopY, 0.062, 0xa9a79e, steel)
        } else {
          b.block(inner - s * 0.463, 26.99, mz, 0.123, 18.42, 0.062, 0xa9a79e, steel)
        }
      }
    }
    if (s > 0) {
      b.block((44.6 + wallEnd) / 2, 26.99, -51.48, wallEnd - 44.6, 18.42, 0.29, 0xb5ad9d, porcelain)
      b.block((edge + 44.6) / 2, (17.78 + 18.7) / 2, -51.48, 44.6 - edge, 18.7 - 17.78, 0.29, 0xb5ad9d, porcelain)
      b.block((edge + 44.6) / 2, (21.5 + 36.2) / 2, -51.48, 44.6 - edge, 36.2 - 21.5, 0.29, 0xb5ad9d, porcelain)
    } else {
      b.block(x, 26.99, -51.48, w, 18.42, 0.29, 0xb5ad9d, porcelain)
    }
    for (let j = 0; j < 5; j++) {
      const y = 17.78 + j * 3.684
      const band = j === 2 ? 0.636 : 0.248
      b.block(center, y, -51.159, 19.2, band, 0.57, 0xd4cabb, porcelain)
      b.block(inner - 0.339 * s, y, -58.34, 0.574, band, 14.06, 0xd4cabb, porcelain)
      b.block(x, y, -51.19, w, 0.345, 0.626, 0xb0a998, porcelain)
      if (j === 3 && s < 0) continue
      const wx = s > 0 && j === 0 ? (44.6 + wallEnd) / 2 : x
      const ww = s > 0 && j === 0 ? wallEnd - 44.6 : w
      b.block(wx, y + 1.71, -51.304, ww, j ? 1.194 : 2.97, 0.094, 0x45515a, steel)
      if (!j || j === 2) {
        const n = Math.ceil(ww / 16)
        for (let i = 0; i < n; i++) {
          if (j && rng() < 0.58) continue
          b.wall(
            wx + ((i - (n - 1) / 2) * ww) / n,
            y + 1.71,
            -51.233,
            ww / n,
            j ? 1.16 : 2.93,
            0,
            windows,
            rng() > 0.5 ? 0xe7d3c2 : 0x8098a1,
          )
        }
      }
    }
    for (let X = edge + s * 0.26; Math.abs(X) < Math.abs(wallEnd); X += s * 3.22)
      b.block(X, 26.99, -51.029, 0.263, 18.42, 0.446, 0x998e7a, steel)
  }
  // Lightboxes sit in front of the mullions and only face the tracks.
  for (const [x, y, w, h, title, sub, bg, ink] of [
    [-37.7, 34.43, 6.96, 2.09, '蔦 屋 書 店', 'TSUTAYA BOOKS', '#211e20', '#fff6df'],
    [-30.65, 30.68, 4.94, 2.08, 'UR', 'URBAN RESEARCH', '#30333a', '#fff8e9'],
    [28.1, 34.36, 3.37, 2.66, 'loft', '', '#efbf19', '#272124'],
    [24.28, 26.88, 7.78, 1.19, 'WIRED CAFE', '', '#343131', '#dad26c'],
  ] as const) {
    const width = Math.round(w * 94),
      height = Math.round(h * 94)
    const map = canvas(width, height, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, width, height)
      label(c, title, width / 2, height * (sub ? 0.35 : 0.5), height * 0.69, ink, 700, 'center', width * 0.91)
      if (sub) label(c, sub, width / 2, height * 0.82, height * 0.19, ink, 600, 'center')
    })
    b.block(x, y, -51.08, w, h, 0.21, 0x48413a, steel)
    b.wall(x, y, -50.96, w, h, 0, new T.MeshBasicMaterial({ map }))
  }
  // Blue-grey louvers, a single glazed ribbon and the roof ventilation slots.
  b.block(1, 48.928, -51.49, 241.96, 25.69, 0.368, 0xbbb0a0, porcelain)
  for (let x = -119; x <= 120; x += 3.1) b.block(x, 48.928, -51.296, 0.025, 25.69, 0.029, 0x81776c)
  for (let y = 36.113; y < 61.71; y += 2.34) b.block(1, y, -51.29, 242, 0.027, 0.03, 0x81776c)
  b.block(1, 41.2, -51.257, 242, 4.178, 0.186, 0x47515c, steel)
  for (let j = 0; j < 18; j++) b.block(1, 39.25 + j * 0.23, -51.127, 242, 0.084, 0.171, 0x737d87, steel)
  for (const y of [36.156, 43.353, 47.666]) b.block(1, y, -51.074, 242, 0.298, 0.654, pearl, porcelain)
  for (let i = -7; i < 7; i++) {
    const x = (i + 0.5) * 17
    b.wall(x, 45.54, -51.21, 17, 4.052, 0, windows, i % 5 === 0 ? 0xb6adb2 : 0xfff1d3)
    for (let j = -4; j < 4; j++) {
      const X = x + 2.125 * j
      b.block(X, 45.54, -51.103, 0.069, 4.08, 0.175, 0xaaa096, steel)
      if (rng() < 0.33) b.block(X + 1.062, 45.54, -51.112, 2.04, 3.997, 0.052, 0x62717b, steel)
    }
    b.block(x, 45.54, -51.027, 17, 4.043, 0.036, 0xc2d2d1, glass)
  }
  for (let x = -103; x < 115; x += 25) {
    b.block(x, 54.337, -51.209, 12.387, 2.118, 0.22, 0x39383a, steel)
    for (let i = -4; i <= 4; i++)
      b.block(x, 54.337 + i * 0.205, -51.083, 12.36, 0.087, 0.166, 0x646165, steel)
    for (const u of [-4, -2, 0, 2, 4]) b.block(x + u, 54.337, -51.022, 0.073, 2.103, 0.096, 0x4b4542, steel)
  }
}

export function stationFronts(scene: T.Scene, windows: T.Material) {
  const b = new Batch(scene)
  const update = hourglasses(b)
  southEntrance(b)
  b.finish(115)
  northGate(b, windows)
  b.finish(192)
  return update
}
