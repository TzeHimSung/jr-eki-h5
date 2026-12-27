import { Group } from 'three'
import { glass, glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { Shop, wood, print } from '../districts/interiors/interiorArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { bankShell, eastAtmDoor as a, eastAtms, centralDevices } from './centralEastLayout.ts'
import { automaticDoor } from './publicDoor.ts'
import { equipmentArt } from './publicEquipmentArt.ts'

const white = 0xf2f0e5, light = 0xfffbe4, dark = 0x242729, chrome = 0xb3b7b8
const west = -Math.PI/2

function bankingRoom(b: Shop) {
  const floor = print(576,1600,(c,w,h) => {
    c.fillStyle='#4d3a29'
    c.fillRect(0,0,w,h)
    for(let y=0;y<=h;y+=128) for(let x=0;x<=w;x+=128) {
      c.fillStyle=(x+y)%256===0?'#866142':'#765739'
      c.fillRect(x+1,y+1,126,126)
      c.fillStyle='#f2ebd2'
      c.fillRect(x-13,y-13,26,26)
    }
  })
  b.stamp(floor,51.454,0.042,-36,2.62,8.21,0,-Math.PI/2)
  b.block(51.454,2.761,-36,2.62,0.157,8.21,white)
  for (const p of bankShell) {
    b.block(p.x,1.326,p.z,p.w,2.652,p.d,p.glass?0xc6dddb:0xa67b57,p.glass?glass:wood)
    b.block(p.x,0.07,p.z,p.w+0.022,0.14,p.d+0.022,chrome,steel)
    if (!p.glass) {
      b.block(p.x,3.396,p.z,p.w,1.47,p.d,0xf1eadf)
      continue
    }
    for (const s of [-1,1]) b.block(p.x,1.314,p.z+s*(p.d/2-0.029),0.164,2.618,0.06,chrome,steel)
    const k = p.z<a.z ? 0 : 2
    for (const [j,m] of eastAtms.slice(k,k+2).entries()) {
      b.stamp(print(327,104,(c,w,h)=>{
        c.fillStyle = ['#00866a','#19438c','#197e59','#b12422'][j+k]
        c.fillRect(0,0,w,h)
        label(c,m.brand!,w/2,h*0.31,h*0.357,'#ffffff',750,'center',w*0.961)
        label(c,m.label,w/2,h*0.722,h*0.224,'#ffffff',690,'center',w*0.92)
      }),50.098,1.794-j*0.513,p.z,1.32,0.411,west)
    }
  }
  b.block(a.x+0.077,2.576,a.z,0.229,0.148,a.width,chrome,steel)
  b.block(50.197,3.378,-36,0.343,1.486,8.076,0xc2b9ab)
  b.block(50.063,3.114,-36,0.171,0.804,6.113,chrome,steel)
  b.stamp(print(1064,132,(c,w,h)=>{
    c.fillStyle='#fffef2'
    c.fillRect(0,0,w,h)
    label(c,'銀行',w*0.232,h*0.49,h*0.391,'#282931',640,'center')
    label(c,'A   T   M',w*0.594,h*0.54,h*0.757,'#282931',540,'center')
  }),49.967,3.114,-36,5.981,0.743,west)
  for (let j=0; j<4; ++j) {
    const z = eastAtms[j].z
    b.block(51.38,2.658,z,1.29,0.037,0.25,light,glow)
    b.block(52.695,1.313,z,0.16,2.613,1.856,0xae8657,wood)
    b.block(52.418,2.085,z,0.318,0.581,1.818,eastAtms[j].color!)
    for(const s of [-1,1])
      b.block(52.438,0.932,z+s*0.692,0.638,1.82,0.419,0x936332,wood)
  }
  for (let i=0; i<=4; ++i) {
    const z = eastAtms[0].z-0.93+i*1.86
    b.block(52.206,1.303,z,1.143,2.606,0.086,0xa88864,wood)
    b.block(51.619,1.368,z,0.042,2.453,0.089,chrome,steel)
  }
}

function lockerRoom(b: Shop) {
  b.block(51.412,2.699,-24.727,2.737,0.095,13.77,0xebe8df)
  for (let z=-30.4;z< -18.1;z+=2.24) b.block(51.468,2.629,z,0.258,0.036,1.192,light,glow)
  b.block(50.17,3.4,-24.67,0.317,1.443,13.82,0xc5b8a4)
  b.block(50.157,2.431,-22.043,0.243,0.492,8.68,0xa7a19b,steel)
  b.wall(50.021,2.43,-22.12,4.492,0.44,west,
    umedaFaceMaterial({jp:'コインロッカー  L',en:'Coin lockers',icons:['locker'],align:'center'},
      4.492,0.44,'jrWhite','L lockers at Central Passage'))
  b.block(50.172,2.433,-29,0.224,0.457,3.744,dark,steel)
  b.wall(50.047,2.438,-29,3.686,0.409,west,umedaFaceMaterial(
    {jp:'現金専用ロッカー',en:'Coin only',arrow:'up',icons:['locker'],align:'center'},
    3.686,0.409,'jrDark','Inner coin lockers'))
}

export function centralEastArt(parent: Group) {
  const b = new Shop(parent)
  bankingRoom(b)
  lockerRoom(b)
  const door = automaticDoor(parent,a)
  const detail = b.compile()
  const units = equipmentArt(parent,centralDevices)
  return (p: Pos) => {
    detail.visible = Math.abs(p.y) < 7 && Math.hypot(p.x-51,p.z+31) < 49
    units(p)
    door(p)
  }
}
