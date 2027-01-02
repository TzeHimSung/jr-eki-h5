import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { Batch, canvas, glow, label, onResetArt, random, solid, steel } from '../../../../core/art.ts'
import { localPoint, type Point } from '../../../../core/world.ts'
import { ARCH_GLASS_COLOR } from '../../station/portalKit.ts'
import { oscRetailPbr } from '../oscSharedArt.ts'
import { hotelHeight, newFront, roofLine, southOutline } from './linksLayout.ts'
import { RESPIRE_8F_9F_RAMPS } from './linksUpperCore.ts'
import { glazedStrip, roof, wallRuns } from '../interiors/office.ts'

const silver = 0xe1e0d9,
  shadow = 0x5b6064,
  anthracite = 0x21282e
const porcelain = new T.MeshStandardMaterial({ emissive: 0x494949, roughness: 0.48, metalness: 0.21 })
const sheeting = new T.MeshStandardMaterial({ emissive: 0x272c36, roughness: 0.43, metalness: 0.39 })
const white = 0xfff8e9

// The grey ribs are dressed stone. Each bay has a real opening onto the
// restaurant level; the lighter drum over the old store is nearly flush.
function cladding(crown: boolean) {
  const height = crown ? 640 : 1280
  const rng = random(912)
  const map = canvas(128, height, (c) => {
    const g = c.createLinearGradient(0, 0, 128, 0)
    g.addColorStop(0, crown ? '#d3d3d3' : '#777983')
    g.addColorStop(0.09, '#d8d9d7')
    g.addColorStop(0.89, '#ccccc9')
    g.addColorStop(1, crown ? '#cececa' : '#969893')
    c.fillStyle = g
    c.fillRect(0, 0, 128, height)
    c.fillStyle = '#43414370'
    c.fillRect(57, 0, 14, crown ? height : 160)
    if (!crown) c.fillRect(40, 160, 48, height - 160)
    for (let y = 0; y < height; y += 40) {
      const joints = !crown && y >= 160 ? [0, 40, 88, 128] : [0, 57, 71, 128]
      for (let i = 0; i < joints.length - 1; i++) {
        const x = joints[i]
        c.fillStyle = rng() < 0.5 ? '#35312e0b' : '#fff8e815'
        c.fillRect(x, y, joints[i + 1] - x, 40)
        c.fillStyle = '#35363c66'
        c.fillRect(x, y, 0.85, 40)
      }
      c.fillStyle = y % 200 ? '#272c333b' : '#2326319e'
      c.fillRect(0, y, 128, y % 200 ? 0.83 : 1.65)
    }
    for (let n = 0; n < 4200; n++) {
      c.fillStyle = n % 2 ? '#f8f3db32' : '#272c361f'
      c.fillRect(rng() * 128, rng() * height, 0.5 + rng() * 3, 1.3)
    }
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: crown ? 0x68696a : 0x504d4b,
    roughness: 0.61,
    metalness: 0.08,
  })
}

const toe = 12.22,
  shoulder = 39.62,
  newFrontTop = 32.92,
  sill = 33.08,
  head = 35.33,
  sill8 = 30.05,
  head8 = 32.15
function piercedBay() {
  const h = shoulder - toe
  const stone = new T.Shape()
  stone.moveTo(0, 0).lineTo(1, 0).lineTo(1, h).lineTo(0, h).closePath()
  const hole = new T.Path()
  hole
    .moveTo(0.315, sill - toe)
    .lineTo(0.315, head - toe)
    .lineTo(0.685, head - toe)
    .lineTo(0.685, sill - toe)
    .closePath()
  stone.holes.push(hole)
  const geometry = new T.ExtrudeGeometry(stone, { depth: 0.2, bevelEnabled: false })
  const uv = geometry.attributes.uv,
    pos = geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i) / h)
  return geometry.translate(-0.5, 0, 0)
}

function annexBay() {
  const h = newFrontTop - toe
  const stone = new T.Shape()
  stone.moveTo(0, 0).lineTo(1, 0).lineTo(1, h).lineTo(0, h).closePath()
  const hole = new T.Path()
  hole
    .moveTo(0.22, sill8 - toe)
    .lineTo(0.22, head8 - toe)
    .lineTo(0.78, head8 - toe)
    .lineTo(0.78, sill8 - toe)
    .closePath()
  stone.holes.push(hole)
  const geometry = new T.ExtrudeGeometry(stone, { depth: 0.2, bevelEnabled: false })
  const uv = geometry.attributes.uv,
    pos = geometry.attributes.position
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i) / (shoulder - toe))
  return geometry.translate(-0.5, 0, 0)
}

const annexGlazing = new T.MeshStandardMaterial({
  userData: { glazing: true },
  transparent: true,
  opacity: 0.2,
  depthWrite: false,
  metalness: 0.34,
  roughness: 0.1,
  side: T.FrontSide,
})

const ownedTowerGeos: T.BufferGeometry[] = []
onResetArt(() => {
  for (const geo of ownedTowerGeos) geo.dispose()
  ownedTowerGeos.length = 0
})

function artwork(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
  return new T.MeshBasicMaterial({
    map: canvas(w, h, paint),
    alphaTest: 0.25,
    color: new T.Color(1.53, 1.49, 1.43),
  })
}

function crownName(stacked: boolean) {
  const mark = artwork(1408, stacked ? 436 : 240, (c) => {
    c.font = '900 188px "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.lineJoin = 'round'
    function row(s: string, x: number, y: number, w: number) {
      c.shadowColor = '#e8f5ff'
      c.shadowBlur = 27
      c.lineWidth = 16
      c.strokeStyle = '#d6eaffcc'
      c.strokeText(s, x, y, w)
      c.shadowBlur = 0
      c.strokeStyle = '#343440'
      c.lineWidth = 14
      c.strokeText(s, x, y + 9, w)
      c.lineWidth = 9
      c.strokeStyle = '#101422'
      c.strokeText(s, x, y, w)
      c.fillStyle = '#101422'
      c.fillText(s, x, y, w)
    }
    if (stacked) {
      row('Yodobashi', 562, 132, 1020)
      row('Umeda', 978, 306, 702)
    } else row('Yodobashi-Umeda', 704, 120, 1306)
  })
  mark.transparent = true
  mark.depthWrite = false
  mark.alphaTest = 0.01
  return mark
}

// Separate manufacturer lightboxes on open frames. The two camera racks
// match the different bay counts visible from Grand Front and Hankyu.
const westRack = [
  ['SIGMA', 'Nikon', 'audio-technica', 'CASIO'],
  ['SHARP', 'HITACHI', 'UNIQLO', 'FUJIFILM'],
  ['INADA', 'TCL', 'Lenovo', 'Panasonic'],
  ['UQ', 'msi', 'TOSHIBA', 'SONY'],
]
const eastRack = [
  ['SHARP', 'Microsoft', 'JBL', 'Y!mobile'],
  ['TOSHIBA', 'エコリカ', 'Panasonic', 'HITACHI'],
  ['MITSUBISHI', 'UNIQLO', 'DNP', 'SoftBank'],
  ['BOSE', 'XEBIO', 'SUUNTO', 'docomo'],
  ['PHILIPS', 'BUFFALO', 'HOLLYLAND', 'au'],
  ['Nikon', 'SONY', 'brother', 'UQ'],
]
const flanks = [
  ['LINKS DINING', 'SWEETS', 'FASHION', 'ART SPORTS', 'ほけんの窓口', 'Eat & Walk'],
  ['DINING', 'BunBun', 'XEBIO', 'ABC-MART', 'SAKURA BUS', 'オイシイもの横丁'],
]
const colors: Partial<Record<string, string>> = {
  SIGMA: '#24232a',
  CASIO: '#1658bd',
  UNIQLO: '#e30e22',
  FUJIFILM: '#1668ba',
  Lenovo: '#242124',
  Panasonic: '#133887',
  UQ: '#1473a3',
  TOSHIBA: '#ce1820',
  SONY: '#191924',
  Microsoft: '#22222a',
  JBL: '#fd4b18',
  'Y!mobile': '#e41929',
  エコリカ: '#00846c',
  SoftBank: '#16151c',
  BOSE: '#17234d',
  docomo: '#e41228',
  BUFFALO: '#dc1425',
  HOLLYLAND: '#281d36',
  au: '#f25213',
  brother: '#1f3890',
  ほけんの窓口: '#c91a28',
  ニトリ: '#008f80',
  BunBun: '#ffdf19',
}

function lightboxes(b: Batch) {
  const names = [...new Set([...westRack, ...eastRack, ...flanks].flat().concat('ニトリ', ''))]
  const rows = Math.ceil(names.length / 8)
  const face = artwork(1024, rows * 128, (c) => {
    names.forEach((s, i) => {
      const x = (i % 8) * 128,
        y = Math.floor(i / 8) * 128
      const bg = colors[s]
      c.fillStyle = bg ?? '#f4f3ef'
      c.fillRect(x, y, 128, 128)
      c.strokeStyle = '#201d2944'
      c.lineWidth = 4
      c.strokeRect(x + 2, y + 2, 124, 124)
      const ink = bg && s !== 'BunBun' ? '#fff9f1' : s === 'SHARP' || s === 'TCL' ? '#be0f21' : '#1b2133'
      if (s === 'UNIQLO') {
        label(c, 'UNI', x + 64, y + 41, 47, ink, 850, 'center')
        label(c, 'QLO', x + 64, y + 87, 47, ink, 850, 'center')
      } else label(c, s, x + 64, y + 65, s.length <= 3 ? 51 : 29, ink, 800, 'center', 112)
    })
  })
  const plates: T.BufferGeometry[] = []
  function plate(x: number, y: number, z: number, a: number, w: number, h: number, s: string) {
    b.block(x, y, z, w + 0.094, h + 0.094, 0.19, anthracite, steel, a)
    const [X, Z] = localPoint(x, z, a, 0, 0.108)
    const geo = new T.PlaneGeometry(w, h).rotateY(a).translate(X, y, Z)
    const uv = geo.attributes.uv,
      cell = names.indexOf(s)
    for (let i = 0; i < 4; i++)
      uv.setXY(i, ((cell % 8) + uv.getX(i)) / 8, 1 - (Math.floor(cell / 8) + 1 - uv.getY(i)) / rows)
    plates.push(geo)
  }
  return { plate, finish: () => b.parent.add(new T.Mesh(mergeGeometries(plates), face)) }
}

// A wrap is offset along the mitres, so the edges of the signs never cut
// across the shorter surveyed chords. UVs follow distance, not chord count.
function wrap(edge: Point[], bottom: number, height: number, offset = 0.84) {
  const xy: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  const runs = edge.slice(1).map(([x, z], i) => {
    const dx = x - edge[i][0],
      dz = z - edge[i][1]
    return { w: Math.hypot(dx, dz), yaw: Math.atan2(-dz, dx) }
  })
  const total = runs.reduce((v, r) => v + r.w, 0)
  let s = 0
  for (const [i, [x, z]] of edge.entries()) {
    const a = runs[i - 1]?.yaw ?? runs[0].yaw,
      b = runs[i]?.yaw ?? a
    const d = offset / (1 + Math.cos(a - b))
    const X = x + d * (Math.sin(a) + Math.sin(b)),
      Z = z + d * (Math.cos(a) + Math.cos(b))
    xy.push(X, bottom, Z, X, bottom + height, Z)
    uv.push(s / total, 0, s / total, 1)
    const k = 2 * i
    if (i) idx.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
    s += runs[i]?.w ?? 0
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xy, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  return geo
}

function directory(tower: boolean) {
  return artwork(576, 1040, (c) => {
    c.scale(576 / 672, 1040 / 1216)
    c.shadowColor = '#0b0d17'
    c.shadowBlur = 12
    c.shadowOffsetY = 6
    if (tower) label(c, 'wework', 157, 119, 70, '#fff', 900, 'center')
    else {
      c.fillStyle = '#009c83'
      c.fillRect(23, 54, 268, 117)
      label(c, 'ニトリ', 157, 99, 66, '#fff', 900, 'center')
      label(c, 'NITORI', 157, 151, 27, '#fff', 800, 'center')
    }
    label(c, 'Hotel Hankyu', 478, 89, 37, '#ffeec6', 600, 'center')
    label(c, 'RESPIRE', 486, 133, 58, '#fff', 800, 'center')
    c.fillStyle = '#2471c0'
    c.beginPath()
    c.arc(230, 316, 57, 0, Math.PI * 2)
    c.fill()
    c.beginPath()
    c.moveTo(177, 329)
    c.lineTo(216, 276)
    c.lineTo(232, 301)
    c.lineTo(248, 282)
    c.lineTo(281, 329)
    c.fillStyle = '#fff'
    c.fill()
    label(c, '石井スポーツ', 412, 297, 41, '#fff', 700, 'center')
    label(c, 'ISHII SPORTS', 412, 338, 31, '#fff', 600, 'center')
    c.fillStyle = '#121e51'
    c.fillRect(94, 450, 137, 124)
    label(c, 'GU', 163, 517, 76, '#ffe829', 900, 'center')
    label(c, 'ART', 436, 487, 56, '#fff', 900)
    label(c, 'SPORTS', 436, 540, 55, '#fff', 900, 'left', 222)
    c.fillStyle = '#d7331a'
    c.beginPath()
    c.moveTo(323, 556)
    c.lineTo(373, 456)
    c.lineTo(424, 556)
    c.fill()
    for (const i of [0, 1]) {
      c.fillStyle = '#e40f1c'
      c.fillRect(30 + i * 145, 639, 128, 130)
      label(c, i ? 'UNI' : 'ユニ', 94 + i * 145, 682, 49, '#fff', 800, 'center')
      label(c, i ? 'QLO' : 'クロ', 94 + i * 145, 731, 49, '#fff', 800, 'center')
    }
    c.font = 'bold 78px Georgia, serif'
    c.fillStyle = '#fff'
    c.fillText('Harves', 491, 710, 273)
    label(c, 'ヨドバシカメラ', 302, 872, 41, '#ed1d2f', 900, 'center')
    label(c, 'LINKS', 336, 956, 157, '#fffbf2', 900, 'center', 622)
    label(c, 'U M E D A', 336, 1040, 37, '#fff', 600, 'center')
    c.fillStyle = '#f6f3f7'
    c.fillRect(171, 1099, 158, 102)
    c.fillRect(346, 1099, 158, 102)
    label(c, 'B1F', 250, 1150, 56, '#231c30', 800, 'center')
    label(c, 'Harves', 425, 1150, 34, '#293323', 800, 'center')
  })
}

function cameraTitle(east: boolean) {
  return artwork(960, 240, (c) => {
    c.shadowColor = '#070710'
    c.shadowBlur = 10
    c.shadowOffsetY = 5
    function red(s: string, x: number, y: number, size: number) {
      label(c, s, x, y, size, '#ed1420', 900, 'center')
      c.save()
      c.shadowBlur = c.shadowOffsetY = 0
      c.strokeStyle = '#ffdfd7'
      c.lineWidth = 8
      c.strokeText(s, x, y)
      c.fillText(s, x, y)
      c.restore()
    }
    red('ヨドバシカメラ', east ? 364 : 480, 72, east ? 95 : 104)
    if (east) {
      label(c, 'マルチメディア', 600, 168, 61, '#fff', 900, 'center')
      red('梅田', 897, 168, 55)
    } else label(c, 'Yodobashi-Umeda', 480, 172, 97, '#fff', 900, 'center', 925)
  })
}

function signs(b: Batch, original: Point[][], annex: Point[][]) {
  const boxes = lightboxes(b)
  const flags = ['ヨドバシカメラマルチメディア梅田', 'あさ9時30分からよる10時まで営業'].map((s, k) =>
    artwork(128, 1344, (c) => {
      c.fillStyle = '#131621'
      c.fillRect(0, 0, 128, 1344)
      // Keep the two-digit times upright on the vertical blade.
      s.match(/\d+|./gu)?.forEach((ch, j) => {
        const red = k ? /\d/.test(ch) : j < 7 || j >= 14
        label(c, ch, 64, 59 + j * (k ? 80 : 64), 61, red ? '#ff4338' : '#fff', 900, 'center')
      })
      if (k === 0) {
        label(c, 'TAX', 64, 1140, 51, '#ff4338', 900, 'center')
        label(c, 'FREE', 64, 1201, 46, '#ff4338', 900, 'center')
      }
    }),
  )
  function rack(edge: Point[], kind: 'west' | 'east' | 'links' | 'tower' | 'return') {
    const isMall = kind === 'links' || kind === 'tower'
    for (const [i, [X, Z]] of edge.slice(1).entries()) {
      const [x, z] = edge[i],
        d = Math.hypot(X - x, Z - z),
        a = Math.atan2(z - Z, X - x)
      const at = (u: number, v: number) => localPoint(x, z, a, u + d / 2, v)
      const side = i === 0 ? 0 : i === edge.length - 2 ? 1 : -1
      const [u, v] = at(0, 0.635)
      if (side >= 0 && isMall) {
        flanks[side].forEach((s, j) => {
          const name = kind === 'tower' && s === 'SWEETS' ? 'ニトリ' : s
          boxes.plate(u, 29.4 - 2.6 * j, v, a, d * 0.81, 1.52, name)
        })
        continue
      }
      for (const rail of [-0.32, 0, 0.32]) {
        const [r, t] = at(rail * d, 0.38)
        b.block(r, 22.79, t, rail ? 0.125 : 0.073, 18.93, 0.328, anthracite, steel, a)
      }
      const [r, t] = at(0, 0.46)
      for (let j = 0; j <= 8; j++)
        b.block(r, 13.41 + 2.34 * j, t, d * 0.682, 0.114, 0.137, shadow, steel, a)
      if (isMall) continue
      if (kind === 'return') {
        // The three columns facing the hotel entry have white, unlettered inserts.
        for (let j = 0; j < 4; j++) boxes.plate(u, 30.8 - 3.16 * j, v, a, d * 0.7, 1.95, '')
      } else if (side >= 0) {
        b.block(u, 22.79, v, d * 0.653, 18.93, 0.172, shadow, steel, a)
        const [q, f] = at(0, 0.74)
        b.wall(q, 22.79, f, d * 0.61, 18.39, a, flags[side])
      } else {
        const names = (kind === 'west' ? westRack : eastRack)[i - 1]
        names.forEach((s, j) => boxes.plate(u, 30.8 - 3.16 * j - 0.53 * (i % 2), v, a, d * 0.69, 1.97, s))
      }
    }
    return edge.slice(1, -1)
  }
  function mount(map: T.Material, ...faces: T.BufferGeometry[]) {
    const mesh = new T.Mesh(faces.length === 1 ? faces[0] : mergeGeometries(faces), map)
    if (map.transparent) mesh.renderOrder = 1
    b.parent.add(mesh)
  }
  function crown(edge: Point[], stacked: boolean) {
    const bottom = stacked ? 40.95 : 42.02
    for (const [i, [X, Z]] of edge.slice(1).entries()) {
      const [x, z] = edge[i],
        a = Math.atan2(z - Z, X - x)
      const start = i === 0 ? 1.16 : 0,
        end = i === edge.length - 2 ? 1.16 : 0
      const [u, v] = localPoint((x + X) / 2, (z + Z) / 2, a, (start - end) / 2, 0.314)
      const h = stacked && i >= edge.length / 2 ? 42.45 : 44.6
      b.block(u, h, v, Math.hypot(x - X, z - Z) - start - end, 0.063, 0.401, silver, steel, a)
    }
    return wrap(edge, bottom, stacked ? 5.31 : 5.16, 0.55)
  }
  // Each list starts at a survey vertex. Include a final endpoint after
  // the two blades and the four (west) or six (east) electronics columns.
  const south = original[8]
  const west = original
    .slice(1)
    .flat()
    .slice(0, westRack.length + 3)
  const east = original
    .slice(9)
    .flat()
    .slice(0, eastRack.length + 3)
  const back = original.slice(18, 25).flat()
  mount(crownName(false), crown([south[12], south[23]], false), crown(east, false))
  mount(crownName(true), crown(west, true), crown(back, true))
  mount(cameraTitle(false), wrap(rack(west, 'west'), 13.56, 3.14))
  mount(cameraTitle(true), wrap(rack(east, 'east'), 13.56, 3.14))
  rack(back.slice(2, 6), 'return')
  mount(directory(false), wrap(rack(south.slice(26, 33), 'links'), 13.22, 19.06))
  mount(
    directory(true),
    wrap(rack(annex.slice(3, 8).flat().slice(0, 7), 'tower'), 13.22, 19.06),
    wrap(rack(annex.slice(10, 15).flat().slice(0, 7), 'tower'), 13.22, 19.06),
  )
  const northSignEdge: Point[] = [annex[9][15], annex[9][19]]
  {
    const [[sx, sz], [ex, ez]] = northSignEdge
    const sa = Math.atan2(sz - ez, ex - sx)
    const sl = Math.hypot(ex - sx, ez - sz)
    const [mx, mz] = localPoint((sx + ex) / 2, (sz + ez) / 2, sa, 0, 0.52)
    b.block(mx, 33.12, mz, sl + 0.16, 0.12, 0.64, anthracite, steel, sa)
    for (const u of [-sl * 0.42, 0, sl * 0.42]) {
      const [px, pz] = localPoint((sx + ex) / 2, (sz + ez) / 2, sa, u, 0.72)
      b.block(px, 34.42, pz, 0.08, 2.52, 0.08, anthracite, steel, sa)
    }
  }
  mount(
    artwork(624, 218, (c) => {
      label(c, 'LINKS', 312, 88, 169, '#fff', 900, 'center')
      label(c, 'U M E D A', 312, 185, 40, '#fff', 700, 'center')
    }),
    wrap(northSignEdge, 33.15, 2.55),
  )
  boxes.finish()
}

// The existing store uses cool white light. Only the new tower, with its
// warmer hotel entrances, gets the amber wash (Tomoru Design, 2019).
export function shoppingPodium(scene: T.Group) {
  const b = new Batch(scene)
  const face = cladding(false),
    cap = cladding(true),
    bay = piercedBay(),
    annexBayGeo = annexBay()
  const pane = artwork(96, 192, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 192)
    for (const [t, ink] of ['#332f32', '#faefdc', '#a7a3a1', '#606871', '#303339'].entries())
      g.addColorStop(t / 4, ink)
    c.fillStyle = g
    c.fillRect(0, 0, 96, 192)
    c.fillStyle = '#eff3ff'
    c.fillRect(8, 32, 80, 8)
    c.fillStyle = '#191d23'
    c.fillRect(0, 138, 96, 5)
    c.fillRect(61, 0, 5, 192)
    c.fillRect(6, 144, 41, 33)
  })
  const pool = canvas(160, 512, (c) => {
    c.scale(1, 6.4)
    const g = c.createRadialGradient(80, 80, 0, 80, 80, 80)
    g.addColorStop(0, '#ffffffff')
    g.addColorStop(0.22, '#fffffdb5')
    g.addColorStop(0.51, '#fffafa38')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 160, 80)
  })
  const wash = new T.MeshBasicMaterial({
    map: pool,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const rng = random(17279)
  const slabs = [0xf5f4f2, 0xffffff, 0xf4f6fd, 0xf9f7fb]
  const glass = [0x36475c, 0x436572, 0x223346, 0xd0cec1, 0xf6b572, 0xc38f69, 0xf9cd8a]
  const topEdge = (contour: Point[], height: number, annex: boolean) => {
    const points: Point[][] = []
    wallRuns(contour, (x, z, a, w, i) => {
      points[i] = []
      // Open the shared 3F–8F interior connector seam between southOutline and newFront.
      if (annex && i >= 18 && i <= 21) return
      const seam = !annex && i >= 27 && i <= 30
      const at = (u: number, v: number) => localPoint(x, z, a, u, v)
      function place(
        u: number,
        h: number,
        v: number,
        W: number,
        H: number,
        D: number,
        ink: number,
        m: T.Material,
      ) {
        const [X, Z] = at(u, v)
        b.block(X, h, Z, W, H, D, ink, m, a)
      }
      const tint = annex ? 0xffc384 : 0xe2edff
      if (seam) {
        // On the 4 southOutline seam edges, enclose only the upper parking wall above 9F (32.92..53.01).
        place(0, (height + newFrontTop) / 2, -0.286, w + 0.134, height - newFrontTop, 0.51, shadow, sheeting)
        place(0, newFrontTop + 0.14, 0.08, w + 0.14, 0.28, 0.36, anthracite, steel)
        place(0, height - 0.38, 0.066, w + 0.094, 0.69, 0.241, anthracite, steel)
        place(0, height - 0.188, 0.315, w + 0.156, 0.376, 0.407, silver, porcelain)
        place(0, height - 0.142, 0.527, w + 0.18, 0.211, 0.044, tint, glow)
        place(0, shoulder, 0.145, w + 0.147, 0.163, 0.691, silver, porcelain)
        place(0, shoulder + 0.089, 0.357, w + 0.14, 0.054, 0.1, tint, glow)
      } else {
        if (annex) {
          // Split annex backing wall around 8F window band [sill8, head8] so 8F glazing looks out to Umeda.
          place(0, (sill8 + 11.7) / 2, -0.286, w + 0.134, sill8 - 11.7, 0.51, shadow, sheeting)
          place(0, (height + head8) / 2, -0.286, w + 0.134, height - head8, 0.51, shadow, sheeting)
        } else {
          place(0, (height + 11.7) / 2, -0.286, w + 0.134, height - 11.7, 0.51, shadow, sheeting)
        }
        place(0, 11.839, 0.085, w + 0.22, 0.568, 0.413, anthracite, steel)
        place(0, 11.512, 0.29, w + 0.086, 0.084, 0.12, white, glow)
        place(0, 12.19, 0.178, w + 0.134, 0.273, 0.598, silver, porcelain)
        place(0, height - 0.38, 0.066, w + 0.094, 0.69, 0.241, anthracite, steel)
        place(0, height - 0.188, 0.315, w + 0.156, 0.376, 0.407, silver, porcelain)
        place(0, height - 0.142, 0.527, w + 0.18, 0.211, 0.044, tint, glow)
        if (!annex) {
          place(0, shoulder, 0.145, w + 0.147, 0.163, 0.691, silver, porcelain)
          place(0, shoulder + 0.089, 0.357, w + 0.14, 0.054, 0.1, tint, glow)
        }
      }
      const count = Math.max(1, Math.round(w / 2.68)),
        d = w / count
      const bayTop = annex ? newFrontTop : shoulder
      for (let j = 0; j < count; j++) {
        const left = (j - count / 2) * d,
          u = left + d / 2
        const [X, Z] = at(u, 0)
        points[i].push(at(left, 0))
        const shade = slabs[Math.floor(rng() * slabs.length)]
        if (seam) {
          const hLow = shoulder - newFrontTop - 0.15
          place(u, newFrontTop + 0.05 + hLow / 2, -0.014, d, hLow, 0.263, shade, cap)
          place(left, (newFrontTop + shoulder - 0.04) / 2, 0.25, 0.128, shoulder - newFrontTop - 0.04, 0.444, silver, porcelain)
          const h = height - shoulder - 0.58
          place(u, shoulder + h / 2, -0.014, d, h, 0.263, shade, cap)
          place(left, height - 2.04, 0.153, 0.108, 3.97, 0.363, silver, steel)
          const [cx, cz] = at(u, 0.221)
          b.wall(cx, shoulder + 3.7, cz, d * 1.4, 7.2, a, wash, 0xaec6dd)
          continue
        }
        b.block(X, toe, Z, d, 1, 1, shade, face, a, 0, 0, annex ? annexBayGeo : bay)
        place(left, (toe + bayTop) / 2, 0.25, 0.128, bayTop - toe, 0.444, silver, porcelain)
        const color = glass[Math.floor(rng() * glass.length)]
        if (annex) {
          const [wx, wz] = at(u, 0.08)
          b.wall(wx, (sill8 + head8) / 2, wz, d * 0.56, head8 - sill8, a, annexGlazing, ARCH_GLASS_COLOR)
        } else {
          const [wx, wz] = at(u, 0.017)
          b.wall(wx, (sill + head) / 2, wz, d * 0.383, head - sill + 0.051, a, pane, color)
          const h = height - shoulder - 0.58
          place(u, shoulder + h / 2, -0.014, d, h, 0.263, shade, cap)
          place(left, height - 2.04, 0.153, 0.108, 3.97, 0.363, silver, steel)
          if (i === 8 && Math.abs(u) < 20)
            place(u, 42.53, 0.141, d * 0.119, 1.425, 0.062, anthracite, steel)
          const [cx, cz] = at(u, 0.221)
          b.wall(cx, shoulder + 3.7, cz, d * 1.4, 7.2, a, wash, 0xaec6dd)
        }
        if (j % 3 === 1 || (count === 1 && i % 3 === 1)) {
          for (const side of [-1, 1]) {
            const q = left + side * 0.59
            const [x1, z1] = at(q, 0.264)
            b.wall(x1, 16.94, z1, 0.99, 9.07, a, wash, tint)
            place(q, 12.38, 0.406, 0.381, 0.209, 0.355, shadow, steel)
            place(q, 12.49, 0.511, 0.283, 0.056, 0.179, tint, glow)
          }
        }
      }
    })
    if (annex) {
      // Cut the 8F <-> 9F RESPIRE dedicated escalator opening out of the 32.92 m podium roof deck.
      const deckShape = new T.Shape(contour.map(([x, z]) => new T.Vector2(x, -z)))
      for (const r of RESPIRE_8F_9F_RAMPS) {
        const dx = r.x1 - r.x0,
          dz = r.z1 - r.z0,
          len = Math.hypot(dx, dz)
        const ux = dx / len,
          uz = dz / len,
          nx = -uz,
          nz = ux
        const hw = r.w + 0.3,
          pad = 0.55
        const ax = r.x0 - ux * pad,
          az = r.z0 - uz * pad
        const bx = r.x1 + ux * pad,
          bz = r.z1 + uz * pad
        const cut: Point[] = [
          [ax - nx * hw, az - nz * hw],
          [ax + nx * hw, az + nz * hw],
          [bx + nx * hw, bz + nz * hw],
          [bx - nx * hw, bz - nz * hw],
        ]
        deckShape.holes.push(new T.Path([...cut].reverse().map(([x, z]) => new T.Vector2(x, -z))))
      }
      const deckGeo = new T.ShapeGeometry(deckShape)
      ownedTowerGeos.push(deckGeo)
      b.block(0, height, 0, 1, 1, 1, 0x696b6e, sheeting, 0, -Math.PI / 2, 0, deckGeo)
    } else {
      roof(b, contour, height, 0x696b6e)
    }
    return points
  }
  signs(b, topEdge(southOutline, 53.01, false), topEdge(newFront, newFrontTop, true))
  b.finish()
}

// 9F lobby and roof garden below a 24-level guest-room stack (12–35F).
// 3.6 m per guest floor, eaves 140.77 m and highest plant 149.34 m.
export function hotel(g: T.Group) {
  const b = new Batch(g),
    rng = random(9064)
  const pbr = oscRetailPbr()
  const eaves = 140.77,
    rooms = 24,
    first = eaves - rooms * 3.6
  // Seal the cantilevered 10F–35F tower soffit overhang at y = 38.80 above the 9F sky garden (FrontSide facing down)
  const towerSoffitShape = new T.Shape(roofLine.map(([x, z]) => new T.Vector2(x, z)))
  const towerSoffitGeo = new T.ShapeGeometry(towerSoffitShape)
  ownedTowerGeos.push(towerSoffitGeo)
  b.block(0, 38.8, 0, 1, 1, 1, 0xffffff, pbr.darkCharcoalFrame, 0, Math.PI / 2, 0, towerSoffitGeo)
  const panes = glazedStrip(4652, 0x161c20, true, rooms, 19)
  panes.color.multiplyScalar(0.46)
  panes.side = T.FrontSide
  const lounge = glazedStrip(176, 0x324653, false, 3, 23)
  lounge.side = T.FrontSide
  wallRuns(roofLine, (x, z, yaw, w) => {
    const trim = (
      u: number,
      h: number,
      v: number,
      W: number,
      H: number,
      D: number,
      ink: number,
      m: T.Material = solid,
    ) => {
      const [a, c] = localPoint(x, z, yaw, u, v)
      b.block(a, h, c, W, H, D, ink, m, yaw)
    }
    b.wall(x, (first + 38.8) * 0.5, z, w + 0.08, first - 38.8, yaw, lounge)
    trim(0, first - 0.215, 0, w + 0.09, 0.574, 0.471, silver, porcelain)
    const bays = Math.max(1, Math.round(w / 3.63))
    const sections = Math.ceil(w / 33)
    for (let j = 0; j < sections; j++) {
      const [a, c] = localPoint(x, z, yaw, ((j + 0.5) / sections - 0.5) * w, 0)
      b.wall(a, (eaves + first) / 2, c, w / sections + 0.042, eaves - first, yaw, panes)
    }
    for (let j = 0; j <= bays; j++) {
      const u = w * (j / bays - 0.5)
      trim(u, (first + 38.8) / 2, 0.14, 0.186, first - 38.8, 0.492, metal, steel)
      trim(
        u,
        (eaves + first) / 2,
        0.119,
        j % 6 === 0 ? 0.783 : 0.579,
        eaves - first,
        0.693,
        silver,
        porcelain,
      )
      trim(u - 0.241, (eaves + first) / 2, 0.4, 0.043, eaves - first, 0.254, 0x798083, steel)
    }
    for (let i = 0; i <= rooms; i++)
      trim(0, first + i * 3.6, 0.08, w + 0.113, 0.439, 0.286, 0x9da6a9, sheeting)
    trim(0, eaves, 0.11, w + 0.36, 0.91, 0.621, silver, porcelain)
    trim(0, eaves + 0.374, 0.451, w + 0.24, 0.196, 0.12, 0xfff2da, glow)
  })
  roof(b, roofLine, eaves + 0.13, 0x53575b)
  b.block(0, 144.82, -1.1, 53.7, 2 * (hotelHeight - 144.82), 10.6, 0x6d7278, sheeting)
  for (let j = -4; j <= 4; j++) {
    b.block(j * 5.89, 144.7, 4.21, 5.51, 7.471, 0.086, 0xffffff, pbr.darkCharcoalFrame)
    for (let k = -8; k <= 8; k++)
      b.block(j * 5.89, 144.7 + k * 0.419, 4.285, 5.48, 0.122, 0.087, silver, steel)
  }
  for (let j = 0; j < 18; j++) {
    const x = -37 + 74 * rng()
    b.block(x, 141.75, 7.9, 2.836, 1.513, 2.83, 0x7c8185, steel)
    b.pipe(x, 142.491, 7.9, x, 142.643, 7.9, 2.14, 0x383b40)
  }
  b.finish()
}
const metal = 0xb7bdba
