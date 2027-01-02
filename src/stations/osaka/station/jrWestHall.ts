import * as T from 'three'
import { applyInstancedWorldUv, Batch, canvas, contact, glow, label, random, steel, warm } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { rampPoint, runAtRise, type Area, type Pos } from '../../../core/world.ts'
import { seesWestHall } from './westTransferLayout.ts'
import { westPiers, westPosts } from '../layout.ts'
import { westBanks } from './platformAccess.ts'
import { washPier } from './jrOptics.ts'
import { stationSign, tracks } from '../rail/rail.ts'
import { JR, JR_LINES, drawArrow, drawLineBadge, signMaterial } from '../signage/index.ts'

// The four ironwork families in the West Gate waiting area are inspired
// by the bridges at Yodoyabashi, Tenjinbashi, Suishobashi and Ebisubashi.
function lattice(bridge: string, index: number) {
  const map = canvas(320, 1536, (c) => {
    const back = c.createLinearGradient(0, 0, 320, 0)
    back.addColorStop(0, '#9d9387')
    back.addColorStop(0.11, '#fff5db')
    back.addColorStop(0.52, '#fffcf0')
    back.addColorStop(0.89, '#fcf6e9')
    back.addColorStop(1, '#b5a996')
    c.fillStyle = back
    c.fillRect(0, 0, 320, 1536)
    c.strokeStyle = '#39373a'
    c.fillStyle = '#353236'
    c.lineWidth = 9
    const line = (x: number, y: number, X: number, Y: number) => {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
    }
    const oval = (x: number, y: number, w: number, h: number) => {
      c.beginPath()
      c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
      c.stroke()
    }
    if (index === 0) {
      for (let i = 0; i <= 4; i++) line(80 * i, 0, 80 * i, 1536)
      for (let j = 0; j <= 12; j++) {
        line(0, 128 * j, 320, 128 * j)
        for (let i = 0; i < 4; i++) {
          oval(40 + 80 * i, 128 * j + 64, 22, 39)
          c.fillRect(76 + 80 * i, 128 * j + 55, 9, 18)
        }
      }
    } else if (index === 1) {
      for (let y = -80; y < 1760; y += 216) {
        line(0, y, 320, y + 178)
        line(320, y, 0, y + 178)
        for (let i = 0; i < 2; i++) {
          line(i * 160, y, 160 * i + 160, y + 216)
          line(i * 160 + 160, y, 160 * i, y + 216)
        }
      }
    } else if (index === 2) {
      for (let i = 0; i <= 16; i++) line(0, 96 * i, 320, 96 * i)
      c.lineWidth = 13
      oval(160, 768, 125, 516)
      for (const side of [-1, 1]) {
        line(153 + side * 16, 0, 153 + side * 16, 250)
        line(153 + side * 16, 1284, 153 + side * 16, 1536)
      }
    } else {
      c.lineWidth = 7
      for (let x = 0; x <= 320; x += 80) line(x, 0, x, 1536)
      for (let y = 0; y <= 1536; y += 128) {
        line(0, y, 320, y)
        for (let i = 0; i <= 4; i++) {
          c.beginPath()
          c.arc(i * 80, y, 12, 0, Math.PI * 2)
          c.fill()
          line(i * 80, y + 11, i * 80 + 20, y)
          line(i * 80, y - 11, i * 80 - 20, y)
        }
      }
    }
  })
  const m = new T.MeshBasicMaterial({ map, color: new T.Color(1.38, 1.32, 1.2), toneMapped: false })
  m.name = 'Bridge lattice ' + bridge
  return m
}

function granite() {
  const rng = random(1488)
  const map = canvas(512, 1024, (c) => {
    c.fillStyle = '#555454'
    c.fillRect(0, 0, 512, 1024)
    for (let i = 0; i < 18064; i++) {
      const size = rng() * 7 + 0.39
      c.fillStyle = ['#16161d42', '#302c293e', '#b1a89b59', '#14161759', '#fffcd830'][i % 5]
      c.fillRect(rng() * 512, rng() * 1024, size, size * (0.52 + rng() * 0.9))
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const { normalMap, roughnessMap, aoMap, metalnessMap } = jrPbr().flamedGranite
  const mat = new T.MeshStandardMaterial({
    name: 'West Gate granite pier',
    map,
    normalMap,
    roughnessMap,
    aoMap,
    metalnessMap,
    roughness: 0.28,
    metalness: 0.17,
  })
  return applyInstancedWorldUv(mat, 1.8)
}

function westBackingMaterial() {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#b6bbb9'
    c.fillRect(0, 0, 512, 512)
    for (let p = 0; p < 512; p += 128) {
      c.fillStyle = '#6c7274'
      c.fillRect(p, 0, 2, 512)
      c.fillRect(0, p, 512, 2)
      c.fillStyle = '#d3d7d5'
      c.fillRect(p + 2, 0, 2, 512)
      c.fillRect(0, p + 2, 512, 2)
    }
  })
  const normalMap = canvas(512, 512, (c) => {
    c.fillStyle = '#8080ff'
    c.fillRect(0, 0, 512, 512)
    for (let p = 0; p < 512; p += 128) {
      c.fillStyle = '#5c80f6'
      c.fillRect(p, 0, 2, 512)
      c.fillStyle = '#a480f6'
      c.fillRect(p + 2, 0, 2, 512)
      c.fillStyle = '#805cf6'
      c.fillRect(0, p, 512, 2)
      c.fillStyle = '#80a4f6'
      c.fillRect(0, p + 2, 512, 2)
    }
  })
  const arm = canvas(512, 512, (c) => {
    c.fillStyle = '#f298ff'
    c.fillRect(0, 0, 512, 512)
    for (let p = 0; p < 512; p += 128) {
      c.fillStyle = '#b8e0ff'
      c.fillRect(p, 0, 3, 512)
      c.fillRect(0, p, 512, 3)
    }
  })
  normalMap.colorSpace = T.NoColorSpace
  arm.colorSpace = T.NoColorSpace
  for (const t of [map, normalMap, arm]) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(1 / 2.4, 1 / 2.4)
  }
  return new T.MeshStandardMaterial({
    name: 'West Hall upper lining',
    map,
    normalMap,
    roughnessMap: arm,
    aoMap: arm,
    metalnessMap: arm,
    roughness: 0.56,
    metalness: 0.22,
    side: T.FrontSide,
  })
}

function platformSigns(n: number) {
  const t = tracks.find((t) => t.number === n)!
  const lineCode = stationSign(t).line
  const paired = n !== 11
  const band = JR_LINES[lineCode].bg
  const pair = paired ? n + 1 + ' / ' + n : '11'
  const sideW = 1.888
  const frontW = 0.77
  const signH = 3.768
  const side = signMaterial(
    `west-post-side-${n}`,
    sideW,
    signH,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      // Bold overlapping white platform numerals + crisp line color band matching 2025 West Gate photos
      if (paired) {
        label(c, String(n + 1), w * 0.27, h * 0.335, w * 0.72, '#f4f4f2', 620, 'center', w * 0.44)
        label(c, String(n), w * 0.71, h * 0.54, w * 0.72, '#f4f4f2', 620, 'center', w * 0.44)
      } else {
        label(c, '11', w * 0.5, h * 0.445, w * 0.68, '#f4f4f2', 620, 'center')
      }
      c.fillStyle = band
      c.fillRect(0, h * 0.456, w, Math.max(8, h * 0.015))
      if (n === 5) {
        // 5/6 carries Kobe (blue) + Takarazuka (yellow) dual band accent per 2025 photo
        c.fillStyle = JR_LINES.G.bg
        c.fillRect(0, h * 0.471, w, Math.max(6, h * 0.01))
      }
      c.fillStyle = JR.darkBg
      c.fillRect(w * 0.085, h * 0.436, w * 0.48, h * 0.056)
      drawLineBadge(c, w * 0.14, h * 0.464, w * 0.075, lineCode)
      label(c, t.line, w * 0.195, h * 0.464, w * 0.052, '#ffffff', 720, 'left', w * 0.36)
    },
    {
      pxPerMeter: 260,
      maxW: 512,
      maxH: 1024,
      lit: true,
      name: `West platform post side ${pair}`,
      theme: 'jrDark',
      texts: [pair, t.line],
      role: 'jr-platform-post',
    },
  )
  const front = signMaterial(
    `west-post-front-${n}`,
    frontW,
    signH,
    (c, w, h) => {
      c.fillStyle = JR.darkBg
      c.fillRect(0, 0, w, h)
      drawLineBadge(c, w * 0.5, h * 0.074, w * 0.21, lineCode)
      if (n === 3) drawLineBadge(c, w * 0.76, h * 0.074, w * 0.18, 'A')
      label(c, paired ? n + '・' + (n + 1) : '11', w * 0.5, h * 0.16, w * 0.36, '#ffffff', 680, 'center', w * 0.84)
      label(c, 'のりば', w * 0.5, h * 0.236, w * 0.15, '#ffffff', 620, 'center')
      label(c, t.line, w * 0.5, h * 0.308, w * 0.115, '#faf8ec', 700, 'center', w * 0.88)
      label(c, t.destination + '方面', w * 0.5, h * 0.36, w * 0.108, '#ffffff', 620, 'center', w * 0.86)
      label(c, t.english, w * 0.5, h * 0.398, w * 0.076, JR.darkMuted, 540, 'center', w * 0.88)
      c.fillStyle = band
      c.fillRect(0, h * 0.456, w, Math.max(8, h * 0.015))
      drawArrow(c, w * 0.5, h * 0.56, w * 0.35, 'up', '#ffffff')
    },
    {
      pxPerMeter: 260,
      maxW: 256,
      maxH: 1024,
      lit: true,
      name: `West platform post front ${pair}`,
      theme: 'jrDark',
      arrows: ['up'],
      texts: [paired ? n + '・' + (n + 1) : '11', 'のりば', t.line, t.english],
      role: 'jr-platform-post',
    },
  )
  return { pair, front, side }
}

// A continuous backing above the panel grid hides the plenum between
// the stair openings, including the view up from the B2 landing.
export function westHallBacking(g: T.Group, a: Area, height: number) {
  const corners = [[a.x0, a.z0], [a.x1 + 0.2, a.z0], [a.x1 + 0.2, a.z1], [a.x0, a.z1]]
  const shape = new T.Shape(corners.map(([x, z]) => new T.Vector2(x, z)))
  for (const group of westBanks.values()) for (const r of group) {
    const points = [[1.28, -1], [1.28, 1], [4.72, 1], [4.72, -1]].map(([rise, side]) => {
      const p = rampPoint(r, runAtRise(r, rise), side * (r.w + 0.06))
      return new T.Vector2(p.x, p.z)
    })
    shape.holes.push(new T.Path(points))
  }
  const lid = new T.Mesh(new T.ShapeGeometry(shape), westBackingMaterial())
  lid.name = 'West Hall upper lining'
  lid.rotation.x = Math.PI / 2
  lid.position.y = height + 0.11
  g.add(lid)
}

export function westWaiting(scene: T.Scene) {
  const g = new T.Group(),
    b = new Batch(g)
  g.name = 'West Gate waiting hall'
  scene.add(g)
  const grills = ['淀屋橋', '天神橋', '水晶橋', '戎橋'].map(lattice)
  const stone = granite()
  const { paintedSteel } = jrPbr()
  const face = 0.886, center = 2.019, height = 3.618
  for (const { x, z, pattern } of westPiers) {
    const pier = new T.Group(),
      p = new Batch(pier)
    g.add(pier)
    pier.name = 'West pier ' + x + ' ' + z
    pier.position.set(x, 0, z)
    p.block(0, 1.986, 0, 1.677, 3.938, 1.677, 0xe8e8ea, stone)
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2
      const sin = Math.sin(angle),
        cos = Math.cos(angle)
      p.block(0.84 * sin, center, 0.84 * cos, 0.727, 3.689, 0.048, 0x201f21, steel, angle)
      p.wall(
        face * sin,
        center,
        face * cos,
        0.619,
        height,
        angle,
        grills[i % 2 ? pattern : (pattern + 1) % 4],
      )
      // Share one batch across the hall; keep each wash just in front of its grille.
      washPier(b, x + (face + 0.008) * sin, center + height / 2, z + (face + 0.008) * cos, angle, 1.46)
      for (const d of [-0.338, 0.338]) {
        const a = 0.865 * sin + d * cos,
          c = 0.865 * cos - d * sin
        p.block(a, 2.021, c, 0.019, 3.68, 0.042, 0xbab19f, steel, angle)
      }
    }
    for (let h = 0.945; h < 3.84; h += 0.88) p.block(0, h, 0, 1.69, 0.013, 1.69, 0x22252a, steel)
    p.block(0, 0.084, 0, 1.774, 0.164, 1.774, 0x141516, steel)
    p.block(0, 3.89, 0, 1.772, 0.131, 1.772, 0x25272a, steel)
    p.finish()
    contact(b, x, 0, z, 3.39, 3.39)
  }
  // Frame of reflected light over the stone field.
  for (const side of [-1, 1]) {
    b.block(-179.42, 3.774, -5.48 + side * 7.038, 13.282, 0.196, 0.42, 0xd7d6d1, steel)
    b.block(-179.42, 3.667, -5.48 + side * 7.038, 13.279, 0.023, 0.254, 0xfff7ec, glow)
    b.block(-179.42 + side * 6.427, 3.774, -5.48, 0.428, 0.196, 13.659, 0xd7d6d1, steel)
    b.block(-179.42 + side * 6.427, 3.667, -5.48, 0.251, 0.023, 13.653, 0xfff6e4, glow)
  }
  for (const { x, z, yaw, platform } of westPosts) {
    const { pair, front, side } = platformSigns(platform)
    const post = new T.Group(),
      p = new Batch(post)
    post.name = 'West platform ' + pair
    post.position.set(x, 0, z)
    post.rotation.y = yaw
    g.add(post)
    p.block(0, 1.95, 0, 1.932, 3.86, 0.784, 0x24272a, paintedSteel)
    p.wall(-0.988, 1.982, 0, 0.77, 3.768, -Math.PI / 2, front)
    for (const d of [-1, 1]) {
      p.wall(0, 1.982, 0.414 * d, 1.888, 3.768, d > 0 ? 0 : Math.PI, side)
      p.block(d * 0.93, 1.932, 0, 0.016, 3.824, 0.811, 0x484c50, steel)
    }
    p.block(0, 0.082, 0, 1.95, 0.157, 0.819, 0x424549, steel)
    p.block(0, 3.895, 0, 1.95, 0.07, 0.819, 0x2b2e33, steel)
    p.finish()
  }
  for (const x of [-196.44, -187.542]) {
    const holes: [number, number][] = []
    for (const flights of westBanks.values()) {
      for (const r of flights) {
        if (x < r.from.x - 0.24 || x > r.to.x + 0.24) continue
        const z = r.from.z + (x - r.from.x) * r.dz / r.dx
        holes.push([z - r.w - 0.26, z + r.w + 0.26])
      }
    }
    let start = -50.6
    for (const [lo, hi] of [...holes.sort((a,b) => a[0]-b[0]), [38.52, 38.52]]) {
      if (lo > start + 0.1) {
        const mid = (start + lo) * 0.5
        b.block(x, 3.877, mid, 0.163, 0.087, lo - start, 0xd3d2ce, paintedSteel)
        b.block(x, 3.826, mid, 0.102, 0.022, lo - start, warm, glow)
      }
      start = Math.max(start, hi)
    }
  }
  b.finish()
  return (p: Pos) => {
    g.visible = (p.y >= -5.9 || seesWestHall(p)) && p.y < 5.98 && Math.abs(p.x + 187) < 69 && Math.abs(p.z + 7) < 116
  }
}
