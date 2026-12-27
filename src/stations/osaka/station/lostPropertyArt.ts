import { Group, type Scene } from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { Shop, print, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { automaticDoor } from './publicDoor.ts'
import { lostDoor, lostFlight as a, lostWalls } from './lostPropertyLayout.ts'

const cream = 0xece7d9, black = 0x2c2d32, silver = 0xb1b5b8
const half = Math.PI/2
const centre = (a.z0+a.z1)/2
const depth = a.z1-a.z0

function shortSteps(b: Shop) {
  const run = a.length / a.steps, rise = a.rise / a.steps
  const centreX = (a.x0+a.x1)/2
  const flat = a.x1-a.x0-2*a.length
  const railZ = a.z1-0.142
  const y = -a.rise
  b.block(centreX,y-0.088,centre,flat+0.015,0.184,depth+0.04,0xb9b8b0)
  for (let i = 0; i < 6; i++)
    b.block(centreX+(i-2.5)*1.38,y+0.008,centre,0.287,0.007,0.287,0x3b3b3a)
  for (const s of [-1,1]) {
    const start = s < 0 ? a.x0 : a.x1, end = start-s*a.length
    for (let i=0; i<a.steps; i++) {
      const h = -(i+0.5)*rise+0.012
      const x = start-s*run*(i+0.5)
      b.block(x,h-0.178,centre,run+0.006,0.356,depth+0.012,0xbebbb2)
      for (let j=0; j<2; j++) {
        b.block(x-s*(run*0.5-0.031-j*0.031),h+0.006,centre,0.021,0.009,depth-0.018,black)
      }
      for (const sign of [-1,1]) b.block(x-s*0.13,h+0.012,centre+sign*(depth/2-0.16),0.073,0.01,0.15,0xe8ad24)
      if (i>0 && i<a.steps-1) continue
      for (const dz of [-1,1]) {
        const key = i===0 ? start+s*0.43 : end-s*0.44
        b.block(key,(i===0?0:y)+0.007,centre+dz*0.656,0.29,0.008,1.26,0xa8a599)
      }
    }
    for (const h of [0.686,0.88]) {
      b.pipe(start+s*0.39,h,railZ,start,h,railZ,0.046,0xa86a32,wood)
      b.pipe(start,h,railZ,end,y+h,railZ,0.046,0xa86a32,wood)
      b.pipe(end,y+h,railZ,end-s*0.37,y+h,railZ,0.046,0xa86a32,wood)
      for (let j=0; j<=3; ++j) {
        const k=j/3
        b.pipe(start-s*a.length*k,h+y*k,railZ,start-s*a.length*k,h+y*k-0.069,a.z1,0.029,silver,steel)
      }
    }
  }
  // Northern glazing looks toward the separate LUCUA passage.
  const w = lostWalls[0]
  const n = 9, pitch = (w.x1-w.x0)/n
  const cz = (w.z0+w.z1)/2
  for(let j=0;j<n;j++) {
    const x=w.x0+(j+0.5)*pitch
    b.block(x,1.132,cz,pitch-0.028,2.986,0.052,0xa8c1c8,windowGlass)
    b.block(x,y+0.126,cz,pitch,0.662,0.13,black,steel)
    b.block(x,1.401,cz,pitch-0.013,0.048,0.061,cream)
  }
  for(let i=0;i<=n;i++)
    b.block(w.x0+i*pitch,1.132,cz,0.052,3.012,0.134,silver,steel)
  for(const h of [-0.341,2.603])
    b.block((w.x0+w.x1)/2,h,cz,pitch*n,0.083,0.141,silver,steel)
  b.block((w.x0+w.x1)/2,3.308,cz,pitch*n,1.32,0.194,cream)

  b.block(centreX,2.969,centre,a.x1-a.x0,0.384,depth,0xdfded8)
  for(let j=-3; j<=3; j++) {
    b.block(centreX+j*1.934,2.76,centre,0.045,0.037,depth-0.094,0x9c9d9e)
    b.block(centreX+j*1.934,2.732,centre,0.207,0.063,1.141,0x464642,steel)
    b.block(centreX+j*1.934,2.693,centre,0.165,0.017,1.09,0xfff9e8,glow)
  }
}

function reception(b: Shop) {
  const d = lostDoor
  for (const w of lostWalls) {
    if (w.glass) continue
    const x=(w.x0+w.x1)/2, z=(w.z0+w.z1)/2
    const h = w.z0===a.z1 ? 4.989 : 3.956
    b.block(x,3.971-h/2,z,w.x1-w.x0,h,w.z1-w.z0,cream)
    b.block(x,0.704-(h-3.23)/2,w.z0-0.012,w.x1-w.x0,h-3.23,0.023,0x5b5a58,steel)
  }
  for (const side of [-1,1]) {
    b.block(d.x+side*1.026,1.36,-66.223,0.064,2.72,0.117,silver,steel)
    b.round(-46.361+side*0.853,0.046,-66.899,0.343,0.072,black,steel)
    b.round(-46.361+side*0.853,0.559,-66.899,0.058,1.055,black,steel)
  }
  b.block(-46.361,1.003,-66.899,1.707,0.059,0.015,0x232532)
  b.block(d.x,3.18,-66.206,d.width,1.577,0.21,cream)
  b.block(d.x,2.739,-66.338,2.095,0.556,0.127,black,steel)
  b.wall(d.x,2.74,-66.416,2.04,0.504,Math.PI,umedaFaceMaterial({
    jp:'忘れ物センター',en:'Lost & Found',icons:['info'],align:'center',
  },2.04,0.504,'jrDark','Lost property reception'))
  b.block(-44.594,3.112,-63.64,6.382,0.284,5.153,0xd6d7cd)
  for(const x of [-46.71,-44.52,-42.46]) {
    b.block(x,2.944,-64.05,0.258,0.031,2.765,0xfffae3,glow)
    b.block(x,1.271,-61.168,1.827,2.419,0.146,0x828889,steel)
    for(let i=0;i<5;i++) {
      const y=0.274+0.433*i
      b.block(x,y,-61.251,1.798,0.415,0.054,0xc9ccc6,steel)
      b.block(x,y+0.076,-61.309,0.263,0.032,0.066,black)
    }
  }
  b.block(-44.56,0.43,-62.233,6.394,0.86,0.71,0x938170,wood)
  b.block(-44.56,0.889,-62.247,6.451,0.061,0.756,0xc9d5d1)
  b.block(-44.56,0.18,-62.594,6.38,0.219,0.038,black,steel)
  for(const x of [-45.78,-42.85]) {
    b.block(x,1.116,-62.135,0.646,0.379,0.073,0x22272f)
    b.block(x+0.693,0.941,-62.257,0.554,0.036,0.365,0xf3f6f5)
    for (const z of [-62.31,-62.27,-62.23])
      b.block(x+0.693,0.963,z,0.446,0.005,0.013,0x7b8483)
  }
  b.block(-44.46,1.349,-62.301,0.039,0.854,0.653,0xe3efea,windowGlass)
  b.block(-47.39,0.582,-64.239,0.766,1.11,3.259,0xd5d0c4,steel)
  for(let j=0;j<5;j++) {
    const z = -65.468+j*0.625
    b.block(-46.993,0.686,z,0.062,0.784,0.551,0xf1f1e6)
    b.block(-46.961,0.95,z,0.044,0.087,0.191,0x4c5157)
  }
  b.stamp(print(384,407,(c,w,h)=>{
    c.fillStyle='#f8faf6'
    c.fillRect(0,0,w,h)
    c.fillStyle='#288454'
    c.fillRect(0,0,w,67)
    label(c,'お忘れ物のお引き取り',w/2,35,34,'#ffffff',700,'center',w*0.89)
    for (let i=0; i<3; i++) {
      const v=91+i*94
      c.fillStyle='#146c8e'
      c.fillRect(21,v,55,54)
      label(c,String(i+1),48,v+27,38,'#ffffff',770,'center')
      for (let r=0;r<3;r++) {
        c.fillStyle=r?'#828384':'#49494f'
        c.fillRect(103,v+6+r*20,r===2?159:240,5)
      }
    }
  }),-47.539,1.875,-64.61,1.073,1.051,half)

  b.block(-23.618,2.795,-63.2,0.137,0.68,5.84,black)
  b.wall(-23.53,2.795,-63.2,5.71,0.611,half,
    umedaFaceMaterial({jp:'忘れ物センター・エキマルシェ大阪',en:'Lost & Found / EKI MARCHE',arrow:'right',align:'center'},
      5.71,0.611,'jrDark','Lost property entrance turn'))
  b.wall(-50.27,2.61,a.z1-0.041,3.491,0.464,Math.PI,
    umedaFaceMaterial({jp:'駅事務室',en:'Station Office',align:'center'},3.491,0.464,'jrDark','JR Station Office'))
  for(const u of [-49.8,-50.9])
    b.block(u,1.151,a.z1-0.05,1.086,2.302,0.093,0x615e5f)
}

export function lostProperty(scene: Scene) {
  const root = new Group()
  root.name = 'JR Lost Property west passage'
  scene.add(root)
  const b = new Shop(root)
  shortSteps(b)
  reception(b)
  const detail = b.compile()
  const door = automaticDoor(root,lostDoor)
  return (p: Pos) => {
    const d = Math.hypot(p.x-lostDoor.x,p.z-lostDoor.z)
    root.visible = p.y > -7 && p.y < 9 && d < 120
    detail.visible = d < 54
    if (root.visible) door(p)
  }
}
