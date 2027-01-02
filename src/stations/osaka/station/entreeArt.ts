import * as T from 'three'
import { canvas, contact, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { Shop, downlight, glaze, plaque, print, terminal, wood } from '../districts/interiors/interiorArt.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { signMaterial } from '../signage/index.ts'
import { equipmentArt } from './publicEquipmentArt.ts'
import { exchange, exchangeKiosk } from './currencyExchange.ts'
import {
  entreeAtms, entreeBackstock, entreeBounds, entreeChillers, entreeDoors, entreeGifts,
  entreeService, entreeShelves, entreeStaff, entreeWalls, type Fixture,
} from './entreeLayout.ts'

const pi = Math.PI, side = pi/2
const ink = 0x27262b, oak = 0xba9061, paper = 0xfff8eb, walnut = 0x49322b
const gold = 0xb4935f, silver = 0xb7c0bf, warm = 0xfff4db
const { x0, x1, z0, z1 } = entreeBounds
const { west, north, convenience } = entreeDoors

function warmGlossTileMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#ece4d6'
    c.fillRect(0, 0, 512, 512)
    // Subtle warm marble veining & crisp tile grid (1f_entree_marche_souvenir_islands_2026.webp)
    c.fillStyle = '#e5dccb'
    c.fillRect(0, 0, 256, 256)
    c.fillRect(256, 256, 256, 256)
    c.strokeStyle = '#c8bfb0'
    c.lineWidth = 3
    for (let k = 0; k <= 512; k += 128) {
      c.beginPath()
      c.moveTo(k, 0)
      c.lineTo(k, 512)
      c.moveTo(0, k)
      c.lineTo(512, k)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  const base = jrPbr().honedMarble
  return new T.MeshStandardMaterial({
    map,
    normalMap: base.normalMap,
    roughnessMap: base.roughnessMap,
    aoMap: base.aoMap,
    metalnessMap: base.metalnessMap,
    roughness: 0.24,
    metalness: 0.08,
    side: T.FrontSide,
  })
}

function cofferedCeilingMaterial(repeatX: number, repeatZ: number) {
  const map = canvas(512, 512, (c) => {
    c.fillStyle = '#f4f0e8'
    c.fillRect(0, 0, 512, 512)
    // Gold-trimmed architectural ceiling coffers (1f_entree_marche_souvenir_islands_2026.webp)
    c.strokeStyle = '#c4a66a'
    c.lineWidth = 8
    c.strokeRect(24, 24, 464, 464)
    c.strokeStyle = '#dcd4c4'
    c.lineWidth = 4
    c.strokeRect(48, 48, 416, 416)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(repeatX, repeatZ)
  const base = archPlasterMat()
  return new T.MeshStandardMaterial({
    map,
    normalMap: base.normalMap,
    roughnessMap: base.roughnessMap,
    aoMap: base.aoMap,
    metalnessMap: base.metalnessMap,
    roughness: 0.56,
    metalness: 0.06,
    side: T.FrontSide,
  })
}

function drawFloorPlane(
  group: T.Object3D,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  mat: T.Material,
  name: string,
) {
  const mesh = new T.Mesh(new T.PlaneGeometry(x1 - x0, z1 - z0), mat)
  mesh.name = name
  mesh.rotation.x = -pi / 2
  mesh.position.set((x0 + x1) / 2, 0.016, (z0 + z1) / 2)
  mesh.receiveShadow = true
  group.add(mesh)
}

function entreeWavyFascia(key: string, worldW: number, worldH: number, title = 'Entrée Marché') {
  return signMaterial(
    `entree-wavy-${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      // Sculptural horizontal silver-grey wavy metallic relief backdrop (1f_entree_marche_osaka_facade_2026.webp)
      const bg = c.createLinearGradient(0, 0, 0, h)
      bg.addColorStop(0, '#cfd2d6')
      bg.addColorStop(0.5, '#e5e7ea')
      bg.addColorStop(1, '#bcc0c5')
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      for (let row = 0; row < 12; row++) {
        const y0 = (row / 12) * h
        c.strokeStyle = row % 2 === 0 ? 'rgba(255,255,255,0.62)' : 'rgba(110,115,122,0.34)'
        c.lineWidth = Math.max(2, h * 0.025)
        c.beginPath()
        for (let x = 0; x <= w; x += 18) {
          const wy = y0 + Math.sin(x * 0.035 + row * 0.9) * (h * 0.022)
          if (x === 0) c.moveTo(x, wy)
          else c.lineTo(x, wy)
        }
        c.stroke()
      }
      // Black OSAKA emblem square + brushed dark serif "Entrée Marché / アントレ マルシェ"
      const box = h * 0.52
      const bx = w * 0.14
      const by = (h - box) * 0.44
      c.fillStyle = '#181a1e'
      c.fillRect(bx, by, box, box)
      label(c, 'OSAKA', bx + box / 2, by + box * 0.52, box * 0.25, '#f2f3f5', 700, 'center', box * 0.88)
      c.font = `600 ${Math.round(h * 0.44)}px Georgia, serif`
      c.fillStyle = '#1a1c20'
      c.textAlign = 'left'
      c.textBaseline = 'middle'
      c.fillText(title, bx + box + w * 0.025, h * 0.44, w * 0.646)
      label(c, 'アントレ マルシェ 大阪店', w * 0.54, h * 0.81, h * 0.18, '#26292e', 700, 'center', w * 0.6)
    },
    {
      pxPerMeter: 220,
      maxW: 1536,
      maxH: 384,
      lit: true,
      name: `Entree Marche wavy fascia ${key}`,
      theme: 'jrWhite',
      texts: ['OSAKA', title, 'アントレ マルシェ 大阪店'],
      role: 'fascia',
    },
  )
}

function omiyageSevenHeader(key: string, worldW: number, worldH: number) {
  return signMaterial(
    `omiyage-711-${key}`,
    worldW,
    worldH,
    (c, w, h) => {
      c.fillStyle = '#ffffff'
      c.fillRect(0, 0, w, h)
      // Classic 7-ELEVEN Heart-in orange / green / red accent stripe at bottom
      const barH = Math.max(5, h * 0.1)
      c.fillStyle = '#f2781e'
      c.fillRect(0, h - barH, w * 0.34, barH)
      c.fillStyle = '#0c8248'
      c.fillRect(w * 0.34, h - barH, w * 0.33, barH)
      c.fillStyle = '#d9222a'
      c.fillRect(w * 0.67, h - barH, w * 0.33, barH)
      label(c, 'おみやげ', w * 0.24, h * 0.46, h * 0.54, '#cc2c42', 820, 'center', w * 0.36)
      label(c, '7-ELEVEN', w * 0.6, h * 0.46, h * 0.54, '#0c8248', 880, 'center', w * 0.38)
      label(c, 'Heart-in', w * 0.88, h * 0.48, h * 0.3, '#e8681c', 760, 'center', w * 0.2)
    },
    {
      pxPerMeter: 260,
      maxW: 1280,
      maxH: 256,
      lit: true,
      name: `Omiyage 7-Eleven portal ${key}`,
      theme: 'jrWhite',
      texts: ['おみやげ', '7-ELEVEN', 'Heart-in'],
      role: 'fascia',
    },
  )
}

const poster = (title: string, en: string, bg: string, fruit: string) => print(210,332,(c,w,h)=>{
  c.fillStyle=bg
  c.fillRect(0,0,w,h)
  c.fillStyle='#fff2d8'
  c.beginPath()
  c.arc(w*0.5,h*0.472,87,0,2*pi)
  c.fill()
  for (const [i,j] of [[0,0],[-1,1],[1,1],[-1,-1],[1,-1]]) {
    const x=105+i*40,y=h*0.46+j*43
    for (const [dy,rad,color] of [[5,26,'#b98a55'],[0,26,fruit],[-4,15,'#ffffffad']] as const) {
      c.beginPath()
      c.fillStyle=color
      c.arc(x,y+dy,rad,0,2*pi)
      c.fill()
    }
  }
  label(c,'大阪みやげ',w/2,35,26,'#fff0d5',800,'center')
  label(c,title,w/2,h*0.82,35,'#ffffff',740,'center',191)
  label(c,en,w/2,h*0.926,18,'#f0ece0',580,'center',193)
})
const catalog = [
  poster('いちご大福','Strawberry mochi','#ae3254','#d5645c'),
  poster('焼き菓子','Baked sweets','#826033','#cd8846'),
  poster('抹茶の里','Green tea','#3f6543','#83a356'),
  poster('塩キャラメル','Salted caramel','#233849','#d89e62'),
]
const seven = print(212,840,(c,w,h)=>{
  c.fillStyle='#fffaf1'
  c.fillRect(0,0,w,h)
  c.save()
  c.translate(w/2,h/2)
  c.rotate(pi/2)
  label(c,'7',-326,0,204,'#cd3922',900,'center',142)
  label(c,'-ELEVEN',72,0,162,'#007456',900,'center',636)
  c.restore()
})
function hall(b: Shop) {
  const middle = (x0+x1)/2
  const across = x1-x0
  drawFloorPlane(b.parent,x0+0.024,x1-0.024,z0+0.022,z1-0.022,
    warmGlossTileMaterial(across/2.86,(z1-z0)/2.86),'Entree Marche warm stone')
  b.block(middle,4.104,(z0+z1)/2,across-0.104,0.168,z1-z0-0.104,0xfff9ee,
    cofferedCeilingMaterial(6,8))
  const painted = jrPbr().paintedSteel
  const plaster = archPlasterMat()
  for(let j=0;j<8;++j) for(let i=0;i<6;++i) {
    const x=x0+(i+0.5)*across/6,z=z0+(j+0.5)*(z1-z0)/8
    downlight(b,x,4.027,z,0.228)
    if((i+j)%3===1) {
      b.block(x+0.568,4.006,z,0.529,0.034,0.519,0xaaa498,painted)
      for(let a=0; a<8; a++) b.block(x+0.568,3.985,z+(a-3.5)*0.059,0.489,0.012,0.025,0xf8f5ee,painted)
    }
  }
  for(const r of entreeWalls) {
    b.block(r.x,r.h/2,r.z,r.w-0.022,r.h-0.006,r.d-0.022,0xefe9de,plaster)
    b.block(r.x,0.142,r.z,r.w-0.005,0.267,r.d-0.005,ink,steel)
  }
  for(const p of [west,north,convenience]) {
    const f=b.at(p)
    f.block(0,3.358,0,p.w+0.036,1.645,0.247,walnut,wood)
    f.block(0,2.542,0,p.w+0.198,0.09,0.269,silver,steel)
    f.block(0,0.028,0,p.w+0.032,0.019,0.249,silver,steel)
    for(const d of [-1,1]) {
      f.block(d*(p.w/2+0.397),1.543,-0.153,0.735,1.584,0.026,walnut,wood)
      f.stamp(catalog[d+1],d*(p.w/2+0.397),1.543,-0.174,0.664,1.066,pi)
    }
    f.block(0,3.103,-0.113,p.w-0.042,0.039,0.064,gold,steel)
    f.block(0,2.704,-0.106,p.w-0.042,0.014,0.064,warm,glow)
    for(const d of [-1,1]) f.block(d*(p.w/2+0.048),1.264,0,0.093,2.514,0.279,silver,steel)
    for(let j=-1;j<=1;j++) downlight(f,j*p.w*0.384,2.487,0,0.151)
  }
  const w=b.at(west)
  for(const z of [-5.024,4.379]) {
    w.block(z,1.956,0.129,0.034,2.118,0.048,gold,steel)
    w.oval(z,2.172,0.141,0.316,0.467,0.024,warm,glow)
  }
  w.block(0,3.527,0.076,7.553,0.991,0.127,0xcbcac4,steel)
  w.wall(0,3.533,0.153,7.47,0.947,0,entreeWavyFascia('west',7.47,0.947))
  w.block(0,2.801,0.027,4.15,0.56,0.228,walnut,wood)
  w.wall(0,2.803,0.151,3.925,0.481,0,omiyageSevenHeader('west',3.925,0.481))
  for (const d of [-1,1]) {
    w.block(d*2.806,1.52,0.073,1.41,2.995,0.144,walnut,wood)
    for (let i=0;i<2;++i)
      w.stamp(catalog[(d+1)+i],d*2.807,0.803+i*1.455,0.153,1.081,1.364)
  }
  // North: dark timber lintel and projecting black lettering, not another
  // seven-colour panel. Both western fronts are visible from Central Gate.
  const name = plaque('Entrée Marché','アントレ マルシェ','#171a21','#fffef8',399,82)
  const t=b.at(north)
  t.block(0,3.321,0.103,7.01,1.56,0.089,walnut,wood)
  t.stamp(name,0,2.956,0.153,2.385,0.516)
  for (const s of [-1,1]) {
    t.block(s*2.713,1.32,0.102,1.592,2.462,0.092,walnut,wood)
    t.stamp(catalog[2+s],s*2.755,1.435,0.154,1.016,1.634)
  }

  const n=b.at(convenience)
  n.block(0,3.325,0.114,11.188,1.514,0.065,0xe8dfcc,steel)
  n.stamp(name,0,2.772,0.154,1.927,0.357)
  for (const d of [-1,1]) {
    n.block(d*2.795,3.542,0.135,5.597,0.995,0.029,walnut,wood)
    n.stamp(skyline(d===1),d*2.795,3.542,0.154,5.377,0.804)
  }
  n.block(-2.482,1.493,0.088,1.599,2.91,0.121,walnut,wood)
  n.stamp(catalog[1],-2.473,1.765,0.154,1.038,1.479)
  n.stamp(exchange,-2.473,0.573,0.153,1.272,0.682)
  n.block(-3.774,1.548,0.131,0.859,2.513,0.033,silver,steel)
  n.stamp(seven,-3.774,1.575,0.151,0.707,2.389)
  n.stamp(plaque('おみやげ','','#f7f1db','#b54131',162,90),-4.901,1.958,0.152,1.286,0.722)
  n.stamp(plaque('ATM','7 BANK','#b23635','#fff8ec',160,90),-4.901,1.136,0.151,1.286,0.724)
  // Illuminated merchandise returns; neither is a door.
  const seal = plaque('大阪','OSAKA','','#dfcfb2',148,96)
  for(const [x,z,yaw,length] of [
    [10.155,31.24,-side,5.297],[middle,33.845,0,14.731],[22.383,9.155,pi,5.864],
  ]) {
    const p = b.at({x,z,yaw})
    const count=Math.ceil(length/3.08)
    const pitch=length/count
    p.block(0,1.492,0.128,length,2.397,0.033,walnut,wood)
    p.block(0,2.719,0.12,length,0.032,0.047,warm,glow)
    for(let j=0;j<count;j++) {
      const u=pitch*(j-(count-1)/2)
      p.stamp(catalog[(j+1)%catalog.length],u-0.483,1.56,0.15,1.079,1.627)
      p.stamp(seal,u+0.659,1.41,0.149,0.84,0.531)
    }
  }
}

function skyline(day: boolean) {
  return print(840,134,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,day?'#6697bd':'#1b213e')
    sky.addColorStop(1,day?'#fff8dc':'#945857')
    c.fillStyle=sky
    c.fillRect(0,0,w,h)
    for (let i=0;i<45;++i) {
      const x=i*19, y=95-(i*73+17)%59
      c.fillStyle=day?(i%2?'#819198':'#c9cbc8'):(i%3?'#2d2f42':'#142235')
      c.fillRect(x,y,17,111-y)
      c.fillStyle=day?'#43647b':'#ffdca8'
      for(let j=y+5;j<103;j+=6) c.fillRect(x+2,j,13,2)
    }
    c.fillStyle=day?'#4b7292':'#232637'
    c.fillRect(0,110,w,24)
    c.strokeStyle=day?'#b94439':'#f5c777'
    c.lineWidth=5
    c.beginPath()
    c.moveTo(0,105)
    c.lineTo(w,105)
    for(let i=0;i<=840;i+=210) {
      c.moveTo(i,105)
      c.quadraticCurveTo(i+105,8,i+210,105)
    }
    c.stroke()
  })
}

// The confectionery displays use a timber plinth, a stepped tray and
// edge-lit stacks. The little wrappers share a single print atlas.
const boxColors = [0xd8463e, 0xe8b848, 0xf4ece0, 0x2c7852, 0xd47c8c, 0x8a5838]
const varieties = [
  ['塩キャラメル','Salted caramel'],['焼き菓子','Butter biscuits'],['ミルク','Milk sweets'],
  ['抹茶','Green tea'],['いちご','Strawberry'],['ショコラ','Chocolate'],
]
const tags = varieties.map(([jp,en],i)=>print(166,80,(c,w,h)=>{
  c.fillStyle='#fff4dc'
  c.fillRect(0,0,w,h)
  c.fillStyle='#'+boxColors[i].toString(16)
  c.fillRect(0,0,w,10)
  label(c,jp,w/2,h*0.47,31,'#322422',800,'center',w-12)
  label(c,en,w/2,h*0.829,16,'#6d4b3f',570,'center',w-15)
}))
const akafuku = print(160,122,(c,w,h)=>{
  c.fillStyle='#fff7e6'
  c.fillRect(0,0,w,h)
  label(c,'伊勢名物',w*0.5,22,18,'#282422',700,'center')
  label(c,'赤福',w*0.5,76,69,'#ac2a23',920,'center')
})

function giftEnds(b: Shop, r: Fixture) {
  const f=b.at({x:r.x-r.w/2+0.328,z:r.z,yaw:-side})
  for(const [x,skin] of [[-0.37,walnut],[0.37,oak]]) {
    f.block(x,0.405,0,0.716,0.78,0.597,skin,wood)
    f.block(x,0.815,0,0.728,0.045,0.631,oak,wood)
    f.block(x,1.253,-0.22,0.69,0.891,0.115,skin,wood)
    f.block(x,1.419,-0.156,0.651,0.497,0.009,paper,glow)
  }
  f.stamp(akafuku,0.37,1.417,-0.147,0.634,0.469)
  f.stamp(akafuku,0.37,0.467,0.303,0.633,0.522)
  f.stamp(plaque('えびすフィナンシェ','関西限定','#f9efdb','#5c4024',284,63),-0.37,1.377,0.295,0.682,0.156)
  f.stamp(plaque('HENRI CHARPENTIER','','#9e241c','#fff5c9',316,40),-0.37,0.811,0.319,0.716,0.086)
  f.stamp(print(264,205,(c,w,h)=>{
    c.fillStyle='#9a2015'
    c.fillRect(0,0,w,h)
    c.fillStyle='#432a22'
    c.beginPath()
    c.arc(w/2,44,164,0,2*pi)
    c.fill()
    c.translate(w/2,h/2)
    c.rotate(-0.45)
    for (const x of [-41,41]) {
      c.fillStyle='#bc692a'
      c.fillRect(x-37,-65,74,139)
      c.fillStyle='#e9b867'
      c.fillRect(x-32,-58,64,126)
      for(let i=0;i<4;i++) {
        c.fillStyle=i%2?'#805537':'#a48142'
        c.beginPath()
        c.arc(x-8+i%2*14,-35+i*28,10-i,0,2*pi)
        c.fill()
      }
    }
  }),-0.37,0.404,0.302,0.679,0.539)
  for(const y of [1.153,1.44]) {
    f.block(-0.37,y,0.049,0.685,0.021,0.464,silver,steel)
    f.block(-0.37,y-0.013,0.191,0.656,0.012,0.034,warm,glow)
    for(let j=-1;j<=1;j++) {
      const x=-0.37+j*0.217
      f.block(x,y+0.082,0.013,0.18,0.055,0.271,0xdeaf5b,steel,0,0.52)
      f.block(x,y+0.105,0.031,0.131,0.015,0.122,paper,glaze,0,0.52)
    }
  }
  const plaster = archPlasterMat()
  for(let i=0;i<3;i++) {
    const x=0.137+i*0.228
    for(let j=0;j<4;++j) {
      const y=0.867+j*0.068
      f.block(x,y,0.055,0.218,0.065,0.395,0xf4bcba,plaster)
      f.stamp(akafuku,x,y,0.257,0.082,0.063)
    }
    for(let j=0;j<3+i%2;++j)
      f.block(x-0.74,0.867+j*0.071,0.056,0.217,0.066,0.396,j%2?0xebc68f:0xb78349,plaster)
  }
}

function gifts(b: Shop, r: Fixture, i: number) {
  const trim=i===0?0.664:0
  const length=r.w-trim
  const f=b.at({x:r.x+trim/2,z:r.z,yaw:0})
  const stoneMat = jrPbr().honedMarble
  const plaster = archPlasterMat()
  contact(f,0,0,0,length+0.237,r.d+0.223)
  f.block(0,0.439,0,length-0.087,0.843,r.d-0.081,oak,wood)
  f.block(0,0.089,0,length-0.042,0.143,r.d-0.047,walnut,steel)
  f.block(0,0.874,0,length,0.051,r.d,0xfffdf6,stoneMat)
  f.block(0,1.052,0,length-0.281,0.323,r.d-0.712,paper,plaster)
  f.block(0,1.226,0,length-0.235,0.026,r.d-0.678,warm,glow)
  const cols = Math.floor((length-0.142)/0.304)
  const pitch=(length-0.168)/cols
  for(let j=0;j<cols;++j) {
    const x=pitch*(j-(cols-1)/2)
    const k=(i+Math.floor(j/2))%tags.length
    f.block(x,1.327,0,pitch-0.014,0.172,r.d-0.881,boxColors[(k+2)%tags.length],plaster)
    for(const s of [-1,1]) {
      const z=s*(r.d/2-0.181)
      for(let l=0;l<2+((i+j)%3);l++) f.block(x,0.939+l*0.077,z,pitch-0.014,0.072,0.334,boxColors[k],plaster)
      f.stamp(tags[k],x,1.019,z+s*0.173,pitch*0.673,0.136,s===1?0:pi)
      f.stamp(tags[(k+2)%tags.length],x,1.324,s*(r.d/2-0.435),pitch*0.63,0.124,s===1?0:pi)
    }
  }
  for (const yaw of [0,pi]) {
    const t=f.at({x:0,z:0,yaw})
    t.block(0,0.552,r.d/2-0.032,length-0.23,0.433,0.034,walnut,wood)
    t.stamp(tags[i],0,0.551,r.d/2-0.012,Math.min(0.885,length-0.29),0.362)
  }
  if(i===0) giftEnds(b,r)
  else f.stamp(catalog[i%catalog.length],-length/2+0.039,0.499,0,0.426,0.593,-side)
}

function packages(titles: [string,string,number][]) {
  return titles.map(([jp,en,color],i)=>({
    color,
    face: print(93,116,(c,w,h)=>{
      const ink='#'+color.toString(16)
      c.fillStyle=ink
      c.fillRect(0,0,w,h)
      c.fillStyle='#fff7e7'
      if(i%3===0) {
        c.beginPath()
        c.arc(w/2,53,41,0,2*pi)
        c.fill()
      } else if(i%3===1) {
        c.fillRect(0,23,w,59)
        c.fillRect(0,8,w,4)
        c.fillRect(0,93,w,4)
      } else {
        c.fillRect(7,8,w-14,h-17)
        c.fillStyle=ink
        for(let j=0;j<8;j++) c.fillRect(9+9*j,86,5,7)
      }
      label(c,jp,w/2,44,22,'#43281c',830,'center',w-16)
      label(c,en,w/2,66,15,'#604539',640,'center',w-20)
      c.fillStyle='#fffcf0'
      c.fillRect(4,107,w-8,4)
    }),
  }))
}
const goods = {
  snacks: packages([
    ['ポテト','Chips',0xf4d455],['クラッカー','Crackers',0xe3b073],['あめ','Candy',0xde837a],
    ['ショコラ','Cocoa',0x885345],['海苔','Nori',0x427570],['おかき','Crackers',0xed8339],
  ]),
  drinks: packages([
    ['レモン','Lemon',0xf8cd45],['炭酸','Soda',0x7ac6ce],['お茶','Tea',0x82974b],
    ['コーヒー','Coffee',0x564437],['ミルク','Milk',0xece6df],['オレンジ','Orange',0xe59b37],
  ]),
  deli: packages([
    ['お弁当','Bento',0x7e3645],['おにぎり','Rice ball',0x335a48],['たまご','Egg',0xedac62],
    ['おにぎり','Rice ball',0x20312c],['サンド','Sandwich',0xefb979],['お弁当','Bento',0x623d37],
  ]),
  souvenirs: packages([
    ['豚まん','Pork buns',0xdb4638],['大福','Mochi',0x9c5f7b],['抹茶','Green tea',0x85916b],
    ['たこ焼き','Takoyaki',0x284366],['ケーキ','Cake',0xfdca82],['チョコ','Chocolate',0x8b5e47],
  ]),
}
type Department = keyof typeof goods

const bottle = new T.CylinderGeometry(0.5,0.5,1,8)
const priceRail=print(281,23,(c,w,h)=>{
  c.fillStyle='#f9f4e6'
  c.fillRect(0,0,w,h)
  for(let i=0;i<4;i++) {
    c.fillStyle=i%2?'#af4235':'#cfa93f'
    c.fillRect(i*70,2,12,h-4)
    label(c,'税込',i*70+16,h/2,13,'#5e483b',700)
    for(let j=0;j<7;j++) c.fillRect(i*70+47+j*2,6,0.7+j%2*0.62,11)
  }
})

function shelfRow(b: Shop, span: number, z: number, y: number, rowH: number, index: number, department: Department) {
  b.block(0,y-0.029,z-0.179,span,0.054,0.356,paper,steel)
  const labels=Math.ceil(span/1.07)
  for(let i=0;i<labels;i++) b.stamp(priceRail,span*((i+0.5)/labels-0.5),y-0.029,z+0.002,span/labels-0.027,0.045)
  const drinks=department==='drinks', deli=department==='deli'
  const packs = goods[department]
  const count=Math.floor(span/(drinks?0.136:deli?0.212:0.174)), pitch=span/count
  for(let j=0;j<count;++j) {
    const x=(j-(count-1)/2)*pitch
    const kind=(index+Math.floor(j/3))%packs.length
    const {color,face}=packs[kind]
    const h=rowH*(deli && kind%5===0 ? 0.336 : 0.584+0.067*(kind%3))
    const front=z-0.026-(j%4===0?0.044:0)
    if(drinks) {
      const r=pitch*0.432
      b.block(x,y+h/2,front-r,r*2,h,r*2,color,glaze,0,0,0,bottle)
      b.block(x,y+h+0.011,front-r,0.054,0.025,0.054,paper,glaze,0,0,0,bottle)
    } else {
      b.block(x,y+h/2,front-0.136,pitch-0.012,h,0.272,color,archPlasterMat())
      if(deli) b.block(x,y+h,front-0.136,pitch-0.007,0.018,0.279,paper,glaze)
    }
    b.stamp(face,x,y+h*0.508,front+0.002,pitch*(drinks?0.721:0.894),h*0.884)
  }
}

function grocery(b: Shop,r: Fixture,index: number) {
  const turn=r.d>r.w
  const width=turn?r.d:r.w, depth=turn?r.w:r.d
  const f=b.at({...r,yaw:turn?-side:0})
  contact(f,0,0,0,width+0.234,depth+0.218)
  f.block(0,0.093,0,width-0.055,0.143,depth-0.044,ink,jrPbr().paintedSteel)
  f.block(0,r.h/2,0,width-0.043,r.h-0.048,depth-0.689,0xece7d9,archPlasterMat())
  for(const s of [-1,1]) {
    const front=f.at({x:0,z:0,yaw:s===1?0:pi})
    for(let j=0;j<4;++j) {
      const step=(r.h-0.196)/4
      shelfRow(front,width-0.114,depth/2-0.014,0.205+j*step,step,index+j+(s+1),'snacks')
    }
    const edge=f.at({x:0,z:0,yaw:s*side})
    edge.block(0,r.h/2,width/2-0.029,depth-0.064,r.h-0.023,0.034,paper,steel)
    edge.stamp(catalog[(index+s+1)%catalog.length],0,r.h/2,width/2-0.009,0.663,1.051)
  }
}

function wallCase(b: Shop,r: Fixture,yaw: number,index: number,department: Department,cold=false) {
  const turn=Math.abs(yaw)===side
  const w=turn?r.d:r.w, d=turn?r.w:r.d
  const f=b.at({...r,yaw})
  contact(f,0,0,0,w+0.073,d+0.138)
  f.block(0,r.h/2,-0.18,w-0.009,r.h-0.02,d-0.37,cold?silver:oak,cold?steel:wood)
  f.block(0,0.141,0,w-0.007,0.244,d-0.015,ink,steel)
  f.block(0,r.h-0.116,0,w-0.007,0.219,d-0.015,cold?paper:walnut,cold?glaze:wood)
  f.block(0,r.h-0.23,0.073,w-0.084,0.018,d-0.171,warm,glow)
  const n=Math.ceil(w/1.457), step=(r.h-0.489)/5
  const face=d/2-0.055
  for(let j=0;j<5;++j) shelfRow(f,w-0.082,face,0.276+step*j,step,index+j,department)
  for(let j=0;j<=n;j++) {
    const x=(w-0.046)*(j/n-0.5)
    f.block(x,r.h/2,0,0.042,r.h-0.03,d-0.01,cold?silver:walnut,cold?steel:wood)
    if(j===n) break
    if(cold) {
      f.block(x+(w-0.046)/n/2,r.h/2,face+0.023,w/n-0.054,r.h-0.501,0.015,ARCH_GLASS_COLOR,archGlass())
      f.block(x+0.077,1.218,face+0.046,0.031,0.39,0.016,ink,steel)
    }
  }
  // The drinks area wraps around the corner. Match its stripe and the
  // suspended light boxes visible from the northern ticket-hall entrance.
  const convenience=department==='snacks'||department==='drinks'
  f.block(0,3.328,-0.035,w-0.042,1.431,d-0.136,0xefe4d2,wood)
  f.block(0,2.627,-0.007,w-0.029,0.053,d-0.063,gold,steel)
  f.block(0,2.582,0.073,w-0.061,0.034,d-0.228,warm,glow)
  if(convenience) {
    const painted = jrPbr().paintedSteel
    for(const [k,color] of [0x0a7950,0xc9362a,0xf88c28].entries())
      f.block(0,2.84+k*0.097,face-0.04,w-0.064,0.073,0.031,color,painted)
  }
  if(cold) {
    const [jp,en]=[['冷凍おみやげ','Frozen souvenirs'],['お弁当・おにぎり','Bento & rice balls'],['冷たいお飲み物','Chilled drinks']][index]
    f.stamp(plaque(jp,en,'','#1c5947',373,66),0,r.h-0.115,d/2-0.004,1.256,0.188)
    const theme=convenience?'#ffffff':'#46362b'
    f.block(0,3.157,face-0.013,3.259,0.816,0.112,walnut,wood)
    f.stamp(plaque(jp,en,theme,convenience?'#0c754c':'#fff4d8',493,118),0,3.157,face+0.046,3.158,0.735)
    for(const s of [-1,1]) {
      const x=s*w*0.355
      f.stamp(catalog[(index+s+1)%4],x,3.177,face-0.012,0.565,0.949)
    }
  } else if(convenience) {
    f.block(0,3.087,face-0.012,3.748,0.738,0.108,0xf5eee1,archPlasterMat())
    f.stamp(plaque('7-ELEVEN','Heart-in','#fffef8','#007655',450,86),0,3.087,face+0.046,3.72,0.71)
  } else {
    f.stamp(tags[index],0,3.187,face-0.043,Math.min(w-0.3,1.848),0.812)
  }
}

function kitchen(b: Shop) {
  const r=entreeService.kitchen
  const f=b.at({...r,yaw:side})
  const plaster = archPlasterMat()
  const painted = jrPbr().paintedSteel
  f.block(-0.69,0.021,0.873,3.954,0.006,0.952,0x3d3a39,jrPbr().matteRubber)
  f.block(0,0.483,0,r.d-0.041,0.922,0.698,oak,wood)
  f.block(0,0.078,0,r.d,0.12,0.724,ink,steel)
  f.block(0,0.961,0,r.d,0.061,0.776,paper,glaze)
  f.block(0,1.453,-0.357,r.d,0.943,0.049,0xece8dd,plaster)
  for(let i=0;i<9;i++) {
    const x=(i-4)*0.601
    f.block(x,0.519,0.357,0.59,0.753,0.022,0xe1b886,wood)
    f.block(x,0.856,0.375,0.127,0.02,0.026,silver,steel)
  }
  const panel=print(122,154,(c,w,h)=>{
    c.fillStyle='#202425'
    c.fillRect(0,0,w,h)
    label(c,'0:00',w/2,22,32,'#bbef8a',640,'center')
    for(let j=0;j<4;j++) for(let k=0;k<3;k++) {
      c.fillStyle=j===3?'#ef785f':'#f8f2dd'
      c.fillRect(10+k*36,50+j*25,29,18)
    }
  })
  for(const x of [-2.293,-1.574]) for(const y of [1.195,1.614]) {
    f.soft(x,y,0,0.69,0.414,0.601,silver,steel)
    f.block(x-0.083,y,0.308,0.471,0.289,0.027,ink,glaze)
    f.block(x+0.116,y,0.347,0.03,0.256,0.047,paper,steel)
    f.stamp(panel,x+0.239,y,0.306,0.141,0.248)
    for(let j=0;j<4;j++) f.block(x-0.109,y-0.048+j*0.029,0.324,0.334,0.007,0.002,0x41484b,painted)
  }
  const coffee = plaque('COFFEE','SEVEN CAFE','#242527','#fff2df',177,86)
  for(let i=0;i<4;i++) {
    const x=-0.781+i*0.682
    f.soft(x,1.41,-0.033,0.634,0.833,0.527,0x191c1e,glaze)
    f.block(x,1.558,0.273,0.576,0.437,0.106,ink,steel)
    f.stamp(coffee,x,1.643,0.332,0.447,0.203)
    f.block(x,1.041,0.263,0.557,0.076,0.198,ink,steel)
    for(const s of [-1,1]) {
      f.soft(x+s*0.101,1.435,0.331,0.156,0.087,0.034,s===1?0x92c7d8:0xdda867,glaze)
      f.round(x+s*0.101,1.31,0.289,0.041,0.074,silver,steel)
      f.round(x+s*0.101,1.083,0.287,0.127,0.012,silver,steel)
    }
    f.block(x,1.19,0.239,0.454,0.018,0.013,warm,glow)
  }
  f.block(2.139,1.125,0.013,0.94,0.283,0.543,ink,steel)
  for(const x of [1.783,1.96,2.137,2.314,2.491]) {
    f.round(x,1.401,0.121,0.123,0.27,paper,plaster)
    for(let j=0;j<6;j++) f.round(x,1.36+j*0.035,0.121,0.136,0.014,0xe2d7bb,plaster)
  }
  f.stamp(plaque('電子レンジ','MICROWAVE','#fffcf1','#212326',232,70),-1.938,0.675,0.374,1.019,0.288)
  f.stamp(exchange,-1.981,2.162,-0.371,1.021,0.495)
  f.stamp(print(80,80,(c)=>{
    c.strokeStyle='#b22a24'
    c.lineWidth=10
    c.beginPath()
    c.moveTo(14,73)
    c.lineTo(14,31)
    c.arc(36,31,22,pi,2*pi)
    c.lineTo(58,56)
    c.moveTo(42,41)
    c.lineTo(58,57)
    c.lineTo(74,41)
    c.stroke()
  }),-2.599,2.331,-0.371,0.176,0.176)
  f.block(0,2.593,-0.026,r.d,0.079,0.673,walnut,wood)
  f.block(0,2.542,0.124,r.d-0.141,0.029,0.077,warm,glow)
  for(let i=0;i<3;i++) {
    const x=i*0.884-0.783
    f.block(x,2.171,-0.295,0.794,0.683,0.101,walnut,wood)
    f.stamp(i===1?coffee:catalog[i],x,2.171,-0.233,0.719,0.603)
  }
}

function banking(b: Shop) {
  exchangeKiosk(b.at({...entreeService.exchange,yaw:side}))
  const mark=plaque('7','BANK','#bf2531','#fef8e9',129,142)
  const painted = jrPbr().paintedSteel
  for(const m of entreeAtms) {
    const panel=b.at(m)
    panel.block(0,0.41,0.358,0.694,0.712,0.014,0xbe2730,painted)
    panel.stamp(mark,0,0.41,0.368,0.646,0.682)
  }
  const t=b.at({...entreeService.baskets,yaw:side})
  t.block(0,0.113,0,0.452,0.061,0.641,silver,steel)
  for(const s of [-1,1]) {
    t.block(s*0.201,0.073,0,0.042,0.094,0.566,ink,steel)
    t.block(s*0.222,0.279,-0.309,0.024,0.351,0.021,silver,steel)
  }
  for(let j=0;j<15;++j) {
    const y=0.171+j*0.06
    t.block(0,y,0,0.417,0.06,0.573,0x184c39,painted)
    t.block(0,y+0.021,0,0.438,0.017,0.589,0x237559,painted)
  }
  for(const s of [-1,1]) {
    t.block(s*0.202,1.087,0,0.026,0.146,0.578,0x225640,painted)
    t.block(0,1.087,s*0.278,0.396,0.146,0.022,0x225640,painted)
  }
}

function register(b: Shop) {
  const r=entreeService.checkout
  const f=b.at({...r,yaw:pi})
  contact(f,0,0,0,r.w+0.276,r.d+0.221)
  for(const [z,d] of [[0.645,0.702],[-0.843,0.329]]) {
    f.block(0,0.498,z,r.w-0.054,0.949,d-0.023,oak,wood)
    f.block(0,0.992,z,r.w,0.063,d,paper,glaze)
  }
  for(const s of [-1,1]) {
    f.block(s*(r.w/2-0.091),0.493,-0.171,0.161,0.949,1.066,oak,wood)
    f.block(s*(r.w/2-0.091),0.986,-0.171,0.175,0.062,1.066,paper,glaze)
  }
  const display=plaque('レジ','CASHIER','#20312d','#fffbf1',154,92)
  for(const worker of entreeStaff) {
    const x=r.x-worker.x
    terminal(f,x,1.024,0.577,display)
    f.block(x-0.521,1.105,0.813,0.169,0.168,0.232,ink,steel)
    f.block(x-0.521,1.161,0.933,0.14,0.041,0.016,0x82dcdb,glow)
    f.block(x,0.636,0.992,1.189,0.415,0.024,walnut,wood)
    f.stamp(display,x,0.641,1.009,0.734,0.381)
    for(const s of [-1,1]) {
      f.block(x+s*0.66,0.519,0.996,0.031,0.804,0.024,gold,steel)
      f.block(x+s*0.61,3.596,0.644,0.015,0.938,0.015,ink,steel)
    }
    f.block(x,2.918,0.644,1.483,0.505,0.068,ink,jrPbr().paintedSteel)
    const yen=plaque('¥   CASHIER','レジ','#293431','#fffdf5',326,107)
    for(const s of [-1,1]) f.stamp(yen,x,2.918,0.644+s*0.039,1.449,0.462,s===1?0:pi)
    for(let i=0;i<7;i++)
      f.block(x-0.253+i*0.085,1.171,-0.822,0.069,0.293,0.171,i%2?0xe7dac5:paper,archPlasterMat())
  }
  const guide=f.at({x:r.w/2-0.138,z:0,yaw:side})
  guide.block(0,3.554,0,0.032,1.002,0.032,silver,steel)
  guide.block(0,2.66,0,0.717,0.907,0.133,ink,steel)
  const sign=plaque('¥','CASHIER','#1d2e29','#ffffff',196,241)
  for(const s of [-1,1]) guide.stamp(sign,0,2.66,s*0.074,0.701,0.862,s===1?0:pi)
}

export function entreeArt(scene: T.Scene) {
  const room = new T.Group()
  room.name = 'JR Central Court / Entree Marche Osaka 1F'
  scene.add(room)
  const b = new Shop(room)
  hall(b)
  entreeGifts.forEach((r,i)=>gifts(b,r,i))
  entreeShelves.forEach((r,i)=>grocery(b,r,i))
  entreeBackstock.forEach((r,i)=>wallCase(b,r,[0,0,side,pi,pi][i],i,i<3?'souvenirs':'snacks'))
  entreeChillers.forEach((r,i)=>wallCase(b,r,-side,i,(['souvenirs','deli','drinks'] as const)[i],true))
  banking(b)
  kitchen(b)
  register(b)
  const detail = b.compile()
  const atms = equipmentArt(room,entreeAtms)
  return (p: Pos, time: number) => {
    const d=Math.hypot(p.x-(x0+x1)/2,p.z-(z0+z1)/2)
    room.visible=Math.abs(p.y)<12 && d<144
    if(!room.visible) return
    detail.visible=d<54
    atms(p)
    if(detail.visible) for(const tick of b.ticks) tick(time)
  }
}
