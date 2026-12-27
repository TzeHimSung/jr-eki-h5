import * as T from 'three'
import { contact, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { Shop, print, glaze, wood } from '../districts/interiors/interiorArt.ts'
import { signMaterial } from '../signage/index.ts'
import type { Machine } from './publicEquipmentLayout.ts'

const white = 0xf2f1e8, silver = 0xb2b7b7, ink = 0x202327

function atm(b: Shop, m: Machine) {
  const color = m.color!
  const y = m.y
  b.block(0,y+0.924,-0.076,0.901,1.845,0.574,0xd1d0c7,steel)
  b.block(0,y+0.455,0.152,0.851,0.909,0.382,0xa8aaa5,steel)
  b.block(0,y+0.197,0.342,0.694,0.229,0.033,ink)
  b.block(0,y+1.312,0.22,0.832,0.876,0.109,color,steel)
  b.block(0,y+1.321,0.28,0.595,0.482,0.033,0x191f24)
  b.stamp(print(220,156,(c,w,h)=>{
    c.fillStyle='#eaf4ff'
    c.fillRect(0,0,w,h)
    c.fillStyle='#'+new T.Color(color).getHexString()
    c.fillRect(0,0,w,38)
    label(c,'ATM',w/2,19,27,'#ffffff',720,'center')
    for (let j=0; j<3; j++) for (let i=0; i<2; i++) {
      c.fillStyle=j===1?'#c5dca3':'#86b2cc'
      c.fillRect(9+i*106,45+j*32,96,26)
      c.fillStyle='#27607b'
      c.fillRect(28+i*106,57+j*32,56,3)
    }
  }),0,y+1.321,0.304,0.556,0.419)
  for(const s of [-1,1]) {
    b.soft(0.437*s,y+1.302,0.157,0.065,0.938,0.39,white,steel)
    b.block(s*0.206,y+0.832,0.351,0.259,0.042,0.021,ink)
  }
  b.block(0,y+0.942,0.291,0.813,0.071,0.173,white,steel)
  b.block(0.025,y+0.951,0.349,0.408,0.094,0.059,ink,steel,-0.018,-0.41)
  b.block(0.289,y+1.027,0.305,0.122,0.024,0.021,0x71f395,glow)
  b.block(-0.334,y+1.186,0.28,0.084,0.412,0.065,ink)
  b.block(0,y+1.969,0.062,m.w,0.371,0.557,color)
  b.stamp(print(336,121,(c,w,h)=>{
    c.fillStyle='#'+new T.Color(color).getHexString()
    c.fillRect(0,0,w,h)
    label(c,m.brand!,w/2,40,54,'#ffffff',760,'center',w*0.94)
    label(c,m.label,w/2,92,29,'#ffffff',660,'center',w*0.9)
  }),0,y+1.969,0.349,m.w-0.026,0.34)
}

function stamp(b: Shop, m: Machine) {
  const y = m.y
  b.block(0,y+0.411,0,0.54,0.822,0.506,0xb37446,wood)
  b.block(0,y+0.038,0,0.568,0.066,0.559,ink,steel)
  b.soft(0,y+0.842,0,0.611,0.079,0.61,0x1f4385,glaze)
  b.block(0,y+1.24,-0.253,0.565,0.818,0.046,0x9c653e,wood)
  b.soft(-0.068,y+1.049,0.052,0.347,0.273,0.351,white,glaze)
  b.block(-0.068,y+0.94,0.188,0.291,0.086,0.175,ink)
  b.block(-0.068,y+0.992,0.241,0.284,0.043,0.039,0xc1302b)
  b.round(-0.068,y+1.204,0.012,0.085,0.062,0x8c1519,glaze)
  b.round(-0.068,y+1.239,0.012,0.153,0.039,0xe33c2c,glaze)
  b.block(0.197,y+0.891,0.062,0.144,0.025,0.204,white)
  b.wall(0,y+1.456,-0.214,0.551,0.326,0,signMaterial('osaka-travel-stamp',0.551,0.326,(c,w,h)=>{
    c.fillStyle='#9c5a31'
    c.fillRect(0,0,w,h)
    label(c,'駅スタンプ',w/2,0.165*h,h*0.204,'#fffbe4',760,'center')
    c.fillStyle='#fff7ef'
    c.fillRect(w*0.031,h*0.32,w*0.44,h*0.595)
    c.strokeStyle='#b12824'
    c.lineWidth=3
    c.beginPath()
    c.arc(w*0.248,h*0.61,h*0.25,0,Math.PI*2)
    c.stroke()
    label(c,'大阪',w*0.25,0.6*h,h*0.161,'#b3262b',720,'center')
    label(c,'大阪駅',w*0.726,h*0.529,h*0.218,'#fff',770,'center')
    label(c,'OSAKA',w*0.726,h*0.778,h*0.126,'#fff',660,'center')
  },{role:'station-stamp',name:'Osaka station stamp',texts:['駅スタンプ','大阪駅'],pxPerMeter:460}))
}

function lockers(b: Shop, m: Machine) {
  const { w, y, style, h } = m
  const kiosk = style !== 'cash'
  const express = style === 'pikuraku' || style === 'spacer'
  const color = style === 'pikuraku' ? 0xce3527 : style === 'spacer' ? 0xed6b2b : silver
  const n = Math.max(3, Math.round(w/0.435)), pitch = (w-0.07)/n
  b.block(0,y+h/2,-0.037,w,h,0.567,0x4a5155,steel)
  b.block(0,y+0.075,0.25,w,0.126,0.096,ink,steel)
  for (let i=0; i<n; ++i) {
    const x = pitch * (i-(n-1)/2)
    if (kiosk && i === Math.floor(n*0.62)) {
      b.block(x,y+1.051,0.277,pitch-0.005,1.88,0.089,0x191e23)
      b.block(x,y+1.52,0.319,pitch-0.055,0.245,0.018,0x74bdda,glow)
      b.stamp(print(176,88,(c,w,h)=>{
        c.fillStyle='#171e23'
        c.fillRect(0,0,w,h)
        label(c,m.label,w/2,h*0.52,59,'#fff',720,'center',w*0.91)
      }),x,y+1.842,0.331,pitch-0.031,0.186)
      for (const r of [0.854,1.178]) {
        b.block(x,y+r,0.331,pitch*0.69,0.179,0.03,silver,steel)
        b.block(x,y+r,0.349,pitch*0.454,0.021,0.01,ink)
      }
      continue
    }
    const count = express ? 3 : i%4===3 ? 4 : i%4===0 ? 2 : 3
    const unit = 1.873/count
    for(let r=0; r<count; ++r) {
      const top = y+1.998-r*unit
      b.block(x,top-unit/2,0.273,pitch-0.014,unit-0.015,0.064,
        express ? r===0 ? color : white : r===0?0xd9dbd7:0xd2d2cc,steel)
      b.block(x+pitch*0.36,top-0.16,0.32,0.037,0.159,0.027,ink,steel)
      b.block(x+pitch*0.36,top-0.136,0.336,0.021,0.045,0.008,(i+r)%3?0x95c66d:0xe67342,glow)
      if (!express) {
        b.block(x-pitch*0.244,top-0.067,0.313,0.14,0.052,0.009,white)
        if (r===0) b.block(x,top-0.236,0.313,0.26,0.073,0.009,i%3?0xdcaf2f:0xc24d64)
      }
    }
  }
  if (express) b.stamp(print(596,117,(c,w,h)=>{
    c.fillStyle='#fff9ec'
    c.fillRect(0,0,w,h)
    label(c,style==='spacer' ? 'SPACER' : 'pikuraku  受取りラクラク',w/2,h/2,h*0.536,'#cb4721',770,'center',w*0.95)
  }),0,y+1.111,0.347,w*0.843,0.34)
}

export function equipmentArt(parent: T.Object3D, devices: readonly Machine[]) {
  const b = new Shop(parent)
  for (const m of devices) {
    const brush = b.at(m)
    if (m.style === 'stamp') stamp(brush, m)
    else if (m.style === 'atm') atm(brush, m)
    else lockers(brush, m)
    contact(brush,0,m.y,0,m.w+0.19,m.d+0.15)
  }
  const detail = b.compile()
  return (p: Pos) => {
    detail.visible = devices.some((m) => Math.abs(p.y - m.y) < 8 && (p.x-m.x)**2+(p.z-m.z)**2 < 43**2)
  }
}
