import * as T from 'three'
import { canvas, glow, label, steel } from '../../../core/art.ts'
import type { Pos, Rect } from '../../../core/world.ts'
import { Shop, downlight, glaze, plaque, print, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { espresso, pastries, cup } from '../districts/interiors/interiorDining.ts'
import { diningFurniture } from './diningFurniture.ts'
import { automaticDoor } from './publicDoor.ts'
import {
  deli, parfait, deliBounds, parfaitBounds, deliWindows, deliWalls, smokingVent, smokingWalls,
  parfaitWalls, parfaitWindows, bento, bakery, parfaitCase, northParfaitCase, deliSample, drinkBar, parfaitTill, parfaitFeature, cafeDoors,
} from './courtDiningLayout.ts'

const pi = Math.PI, east = pi/2
const ivory = 0xf5ecdd, bronze = 0x926344, walnut = 0x582c24, steelGrey = 0xaaaba4, dark = 0x2b2524
const warm = 0xffebba
const ceiling = 4.15

function surfaces(b: Shop, r: Rect, floor: number, plaster: number) {
  const w = r.x1-r.x0, d = r.z1-r.z0
  const x=(r.x0+r.x1)/2, z=(r.z0+r.z1)/2
  b.block(x,0.016,z,w-0.034,0.019,d-0.024,floor)
  b.block(x,ceiling+0.04,z,w-0.014,0.08,d-0.029,plaster)
  for (let u=r.x0+1.34;u<r.x1-0.83;u+=2.416) {
    for (let v=r.z0+1.32;v<r.z1-0.7;v+=2.683)
      downlight(b,u,ceiling-0.06,v,0.172)
    b.block(u,ceiling-0.009,z,0.009,0.016,d-0.18,0xb9b6b3)
  }
}

function wall(b: Shop, r: Rect, tint: number, glass=false, top=ceiling) {
  const p=b.at({x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2,yaw:r.x1-r.x0<r.z1-r.z0 ? east : 0})
  const w=Math.max(r.x1-r.x0,r.z1-r.z0)
  const d=Math.min(r.x1-r.x0,r.z1-r.z0)
  if(!glass) {
    p.block(0,top/2,0,w,top-0.067,d,tint,wood)
    p.block(0,0.136,0,w-0.019,0.198,d+0.018,dark,steel)
    return
  }
  const h=Math.min(top,2.786)
  p.block(0,h/2,0,w,h-0.029,0.034,0xd4e5e8,windowGlass)
  for(const y of [0.122,h-0.102]) p.block(0,y,0,w,0.151,0.107,tint,steel)
  const n=Math.ceil(w/2.348)
  for(let j=0; j<=n; j++)
    p.block((w-0.045)*(j/n-0.5),h/2,0,0.043,h-0.2,0.098,tint,steel)
  if(top>h) p.block(0,(h+top)/2,0,w,top-h,d,tint,wood)
}

function boxedLunch(b: Shop, x:number, y:number, z:number, i:number) {
  b.block(x,y,z,0.26,0.076,0.198,0x362729)
  b.block(x,y+0.044,z,0.248,0.021,0.189,[0xb63929,0xeca349,0x883d37,0x557562][i%4])
  b.block(x+0.026,y+0.057,z,0.092,0.008,0.19,0xefe4ca)
  b.block(x,y,z+0.108,0.119,0.046,0.012,ivory)
}

function travelBento(b: Shop) {
  const w=bento.x1-bento.x0
  const p=b.at({ x:(bento.x0+bento.x1)/2,z:bento.z0,yaw:pi })
  p.block(0,3.473,-1.68,w-0.006,1.332,3.33,0x232227)
  p.block(0,2.764,-1.664,w-0.06,0.148,3.288,0x75523b,wood)
  for(const s of [-1,1]) p.block(s*(w/2-0.096),1.373,-1.66,0.181,2.67,3.312,0x282326)
  p.block(0,1.386,-3.208,w-0.39,2.676,0.19,0x553728,wood)
  p.block(0,0.382,-0.483,w-0.392,0.72,0.89,bronze,wood)
  for(let i=0; i<32;i++) p.block((i-15.5)*0.122,0.37,-0.041,0.092,0.653,0.037,0xb8854e,wood)
  for(let j=0; j<3;j++) {
    p.block(-0.412,0.754+j*0.186,-0.195-j*0.282,2.859,0.089,0.306,0xc09766,wood)
    p.block(-0.412,0.807+j*0.186,-0.058-j*0.282,2.817,0.021,0.021,warm,glow)
    for(let i=0; i<9;++i) boxedLunch(p,-1.63+i*0.304,0.847+j*0.186,-0.187-j*0.282,i+j)
  }
  for(let j=0;j<8;j++) p.block((j-3.5)*0.437,1.391,-3.041,0.381,1.691,0.123,j%3?0x875c36:0x9f3c2e,wood)
  p.block(1.508,0.881,-0.322,0.629,0.05,0.544,0xc1a282,wood)
  p.block(1.508,1.091,-0.353,0.453,0.286,0.137,dark,steel)
  const name=plaque('駅弁   旅弁当','TABIBENTO    OSAKA','#211f22','#fefbf5',678,176)
  p.stamp(name,0,3.33,-0.004,3.086,0.818)
  p.stamp(plaque('旅弁当','EKIBEN','#faf9ee','#1c191a'),1.791,1.872,0.003,0.766,1.007)
  const lantern=plaque('駅弁','','#fff0d5','#351f17',134,73)
  for(let j=0;j<6;j++) {
    const u= -1.496+j*0.521
    p.round(u,2.542,-0.483,0.021,0.354,dark)
    p.oval(u,2.258,-0.483,0.435,0.446,0.439,j===0||j===5 ? 0xe86155 : 0xffedc9,glow)
    for(const y of [2.046,2.47])p.round(u,y,-0.483,0.176,0.045,dark)
    if(j && j<5)p.stamp(lantern,u,2.26,-0.257,0.223,0.113)
  }
}

function deliRoom(b: Shop) {
  surfaces(b,deliBounds,0xc59d78,ivory)
  for(const r of deliWalls)wall(b,r,walnut)
  for(const r of deliWindows)wall(b,r,walnut,true)
  const [south] = cafeDoors
  // Facing seats by the slatted sign, then the recessed bakery door,
  // glass bread display and the two posters towards Karafuneya.
  const north=35.743
  b.block(north,3.47,9.135,1.925,1.36,0.195,walnut,wood)
  for(let j=0;j<14;j++)
    b.block(32.214,2.847+j*0.081,8.994,3.593,0.054,0.11,0xc4a376,wood)
  const logo=print(577,148,(c,w,h)=>{
    c.fillStyle='#1b191b'
    c.fillRect(0,0,w,h)
    label(c,'KITCHEN',w/2,29,32,'#ffe9d4',650,'center',w*0.92)
    label(c,'DELI CAFE',w/2,94,86,'#ffffff',800,'center',w*0.94)
  })
  for (const x of [32.214,36.208]) {
    b.block(x,3.322,8.932,2.633,0.794,0.129,dark)
    b.stamp(logo,x,3.336,8.853,2.538,0.698,pi)
  }
  b.block(36.297,2.793,8.868,3.585,0.108,0.482,dark)
  const wSample=deliSample.x1-deliSample.x0, xSample=(deliSample.x1+deliSample.x0)/2
  b.block(xSample,0.364,9.502,wSample,0.695,0.501,dark)
  b.block(xSample,0.716,9.499,wSample,0.073,0.516,ivory)
  for(const z of [9.39,9.61])for(let j=0;j<4;j++)
    b.oval(xSample+0.256*(j-1.5),0.813,z,0.218,0.112,0.166,[0xc37627,0xb67d37,0xebaf45,0xb76127][j])
  b.stamp(plaque('THE BAKERY','FRESH BREAD','','#fffef6',256,105),xSample,1.686,9.086,1.06,0.482,pi)
  for(const side of [-1,1]) b.block(xSample+side*0.55,1.398,9.017,0.048,2.721,0.077,dark,steel)
  const posters=['PASTA','CAFE'].map((s,i)=>print(192,384,(c,w,h)=>{
    c.fillStyle=i?'#ebf0e5':'#e8b791'
    c.fillRect(0,0,w,h)
    c.fillStyle=i?'#8f4935':'#72231d'
    c.fillRect(0,0,w,h*0.309)
    label(c,s,w/2,h*0.142,43,'#fff5cb',800,'center',w*0.9)
    label(c,i?'COFFEE  &  MILK':'KITCHEN DELI',w/2,h*0.237,17,'#fffefa',650,'center',w*0.9)
    for(const [r,ink] of [[85,'#eae4d5'],[77,'#f9f9ec'],[60,i?'#643122':'#e9b44e']] as const){
      c.fillStyle=ink
      c.beginPath()
      c.arc(96,224,r,0,2*pi)
      c.fill()
    }
    for(let n=0;n<19;n++){
      const a=n*2.35
      c.fillStyle=i ? '#e2b281' : n%2?'#639245':'#bb4634'
      c.beginPath()
      c.arc(96+Math.cos(a)*(12+2*n),224+Math.sin(a)*(10+n*2),6+n%3,0,2*pi)
      c.fill()
    }
    label(c,'DELI CAFE',w/2,h-35,24,'#632a26',740,'center')
  }))
  for (const [i,poster] of posters.entries()) {
    b.stamp(poster,38.233-0.293*i,1.756,9.022,0.276,1.26,pi)
    b.stamp(poster,26.054,1.986,24.331+i*2.311,1.17,1.672,east)
    b.stamp(poster,38.247,2.022,14.021+i*4.22,1.204,1.78,-east)
  }
  for (const z of [22.592,25.717,28.84,31.962]) {
    b.block(26.062,1.683,z,0.061,3.259,0.086,0xb28655,wood)
    b.block(26.106,2.209,z,0.045,0.824,0.092,0xffedca,glow)
  }
  for(const u of [26.264,38.071]) {
    b.block(u,3.814,22.386,0.378,0.212,20.991,0x9b7444,wood)
    b.block(u,3.694,22.386,0.168,0.026,20.912,warm,glow)
  }
  b.block(32.42,3.432,33.837,south.width,1.354,0.224,walnut,wood)
  b.stamp(plaque('DELI CAFE','KITCHEN   /   OSAKA','#f2dcaa','#402921',604,122),32.41,3.346,34,4.031,0.707)
  for (const [u,v,w] of [[north,9.04,1.947],[32.42,33.819,2.413]]) {
    b.block(u,2.759,v,w,0.102,0.221,steelGrey,steel)
    b.block(u,2.681,v,w-0.168,0.018,0.194,warm,glow)
  }
  for (let j=0;j<10;j++)
    b.block(32.416,ceiling-0.057,10.167+j*2.492,1.537,0.086,0.131,0xffefce,glow)
  b.block(32.204,0.026,22.144,1.737,0.007,23.08,0xe6dbbf)
  b.block(35.333,0.026,10.294,4.516,0.007,2.053,0xe6dbbf)
  b.block(35.751,0.032,9.627,1.828,0.011,1.043,0x413331)
  b.block(32.42,0.029,33.09,2.048,0.009,0.98,0x423735)
  const p=b.at({x:bakery.x1,z:(bakery.z1+bakery.z0)/2,yaw:east})
  const w=bakery.z1-bakery.z0
  p.block(0,0.488,-0.475,w,0.931,0.886,0x805638,wood)
  p.block(0,0.978,-0.447,w+0.013,0.056,0.867,0xd0ad74,wood)
  p.block(0,0.159,-0.046,w,0.279,0.071,0x32211c)
  p.block(0,1.186,-2.234,w-0.036,2.312,0.347,0x755338,wood)
  for(let i=0;i<3;++i) {
    const u=-2.52+i*2.517
    if(i!==1) pastries(p,u,1.009,-0.424,2.328)
    p.block(u,2.404,-2.046,2.23,0.686,0.127,0x272220)
    const board = print(515,156,(c,W,H)=>{
      c.fillStyle='#252220'
      c.fillRect(0,0,W,H)
      label(c,['BAKERY','CAFE','PASTA'][i],W/2,25,31,'#fff0c6',740,'center')
      for(let j=0;j<3;j++) {
        c.fillStyle='#d3c8b5'
        c.fillRect(58,58+j*36,306-j*56,4)
        c.fillRect(397,58+j*36,49,4)
      }
    })
    p.stamp(board,u,2.404,-1.968,2.185,0.644)
  }
  espresso(p,0.468,1.003,-0.433)
  p.block(-0.626,1.182,-0.428,0.474,0.344,0.27,0x201f24)
  p.block(-0.626,1.195,-0.281,0.398,0.235,0.045,0x7ea5bb,glow)
  for(const r of smokingWalls)wall(b,r,steelGrey,true,2.646)
  wall(b,smokingVent,steelGrey,false,2.646)
  b.block(37.119,2.646,31.69,2.346,0.069,4.072,0xc4c1b8)
  b.stamp(plaque('喫煙ブース','SMOKING ROOM','#5a6e6c'),35.928,2.467,31.263,1.7,0.333,-east)
  for (const v of [30.841,32.357]) {
    b.round(37.718,0.48,v,0.27,0.947,dark,steel)
    b.round(37.718,0.956,v,0.283,0.036,steelGrey,steel)
    for(let i=0;i<6;i++) b.block(37.651,1.246+i*0.058,v,0.077,0.026,0.733,dark,steel)
  }
  diningFurniture(b,deli,{wood:0x815635,fabric:0x78493b,top:0xe7cc94,alternate:0xb1915a,stools:true})
  travelBento(b)
}


const scoops = [0xf0b982,0xd4897a,0x93b372,0xffedcf,0xa56763,0xf3ce56]
function sundae(b:Shop, u:number,y:number,v:number,i:number) {
  const fruit = scoops[i%scoops.length], flavour=scoops[(i+2)%scoops.length]
  const h=0.113+(i%3)*0.026
  b.round(u,y+0.016,v,0.117,0.019,0xbbcbcc,glaze)
  b.round(u,y+0.083,v,0.038,0.146,0xbad4d3,glaze)
  b.round(u,y+0.137+h/2,v,0.118,h,flavour,glaze)
  b.round(u,y+0.139+h/2,v,0.133,h+0.031,0xedfaff,windowGlass)
  const t=y+0.135+h
  b.oval(u,t,v,0.149,0.093,0.144,ivory)
  b.oval(u+0.027,t+0.038,v-0.014,0.114,0.093,0.109,fruit,glaze)
  b.oval(u-0.038,t+0.037,v+0.026,0.087,0.079,0.088,flavour,glaze)
  b.oval(u-0.018,t+0.078,v+0.045,0.042,0.045,0.04,0xb61b30,glaze)
  b.pipe(u-0.028,t,v-0.042,u-0.086,t+0.161,v-0.062,0.017,0xdb9b56)
}

function displayCase(b:Shop, r:Rect, north=false) {
  const {x0,x1,z0,z1}=r
  const p = b.at(north ? {x:(x0+x1)/2,z:z0,yaw:pi} : {x:x1,z:(z0+z1)/2,yaw:east})
  const w=north ? x1-x0 : z1-z0
  p.block(0,1.398,-0.716,w,2.742,0.104,ivory)
  p.block(0,1.48,-0.649,w-0.121,2.203,0.017,0xfffff4,glow)
  for(const side of [-1,1])p.block(side*(w/2-0.053),1.411,-0.326,0.105,2.746,0.664,ivory)
  p.block(0,0.219,-0.322,w,0.408,0.637,0xcfc6b7)
  p.block(0,2.675,-0.339,w,0.275,0.671,0xbfb8aa)
  for(let j=0;j<4;j++){
    const y=0.424+j*0.525
    p.block(0,y,-0.346,w-0.208,0.034,0.608,0xeaefef,glaze)
    p.block(0,y+0.486,-0.136,w-0.248,0.025,0.051,0xfbfff6,glow)
    for(let i=0;i<10;i++) {
      const u=(i-4.5)*0.324
      sundae(p,u,y+0.008,-0.24-(i%2)*0.13,i+j*2)
      p.block(u,y+0.059,-0.111,0.135,0.066,0.019,ivory)
      p.block(u,y+0.061,-0.098,0.067,0.009,0.011,0x634339)
    }
  }
  const name=plaque('からふね屋 CAFE','KARAFUNEYA','#ece7d9','#543d37',530,144)
  p.stamp(name,0,2.674,0.056,1.987,0.253)
}

// Horizontal agate-like bands run through the back of the shop, also used
// for the pendant shades. The curved pattern is drawn once for both walls.
function bands(){
  const w=768, h=406
  return canvas(w,h,c=>{
    c.fillStyle = '#ebd8c2'
    c.fillRect(0,0,w,h)
    const colors=['#d8cbbc','#ecc3bf','#ffe5ce','#efe0c3','#f2e8d5','#d1cac1','#dfcfb8','#f5f0e7']
    for(let i=0;i<130;i++) {
      const dy=i*4-50
      c.strokeStyle=colors[Math.floor(i/5)%colors.length]
      c.lineWidth=i%5===0?2:5
      c.beginPath()
      for(let x=0;x<=w;x+=5){
        const y=dy+18*Math.cos(x*0.015+i*0.025)+6*Math.cos(x*0.053+i*0.011)+dy*0.036*Math.cos(x*0.023-i*0.063)
        c.lineTo(x,y)
      }
      c.stroke()
    }
  })
}

function dessertMenu(p:Shop) {
  return p.screen(224,334,9,(c,n)=>{
    const tones=['#ebd5de','#d8e7eb','#f9e8c6']
    c.fillStyle=tones[n%3]
    c.fillRect(0,0,224,334)
    label(c,'PARFAIT',112,34,37,'#523125',700,'center',196)
    for (const x of [45,112,179]) {
      const i=n+x
      c.fillStyle='#f6f8fb'
      c.fillRect(x-3,210,6,40)
      c.fillRect(x-18,246,36,6)
      c.fillStyle=tones[(n+1)%3]
      c.fillRect(x-21,148,42,73)
      for(let j=0;j<6;j++){
        c.fillStyle=['#cf7863','#f8eddd','#c6ae78','#ab6e43','#e8c0bb'][(i+j)%5]
        c.beginPath()
        c.arc(x+Math.sin(j)*10,159-j*11,16,0,2*pi)
        c.fill()
      }
    }
    label(c,'からふね屋 CAFE',112,296,22,'#614238',690,'center',209)
  })
}

function parfaitEntry(b: Shop, sign:T.Material) {
  const [,door] = cafeDoors
  const p=b.at(door)
  p.block(0,3.42,0.156,door.width+0.028,1.387,0.216,0xdbccb9)
  p.block(0,2.679,0.167,door.width,0.196,0.207,steelGrey,steel)
  p.block(0,3.27,0.301,3.632,0.864,0.146,0xcec7b8)
  p.stamp(plaque('からふね屋 CAFE','','','#fffaf0',632,118),0,3.256,0.403,3.466,0.62)
  p.block(-1.582,1.285,0.347,0.717,2.507,0.186,0xefeadf)
  p.block(-1.628,1.892,0.484,0.5,0.921,0.098,dark,steel)
  p.wall(-1.628,1.892,0.547,0.473,0.861,0,sign)
  for (let j=0;j<2;j++) {
    const y=0.338+j*0.61
    p.soft(-1.57,y,0.636,0.477,0.592,0.382,0xf2f0e8)
    p.block(-1.57,y+0.109,0.81,0.411,0.279,0.032,0x737e81,glaze)
    p.oval(-1.57,y-0.12,0.827,0.145,0.127,0.083,0xd0cbc2,glaze)
    for(let i=0;i<5;i++)
      p.oval(-1.723+i*0.073,y+0.05+0.065*(i%2),0.833,0.07,0.065,0.041,scoops[(i+j+1)%6])
  }
  const f=parfaitFeature
  const stand=b.at({x:(f.x1+f.x0)/2,z:(f.z1+f.z0)/2,yaw:east})
  stand.round(0,0.051,0,0.468,0.064,dark,steel)
  stand.round(0,0.56,0,0.061,1.03,dark,steel)
  stand.block(0,1.068,0,0.628,0.054,0.474,0xb89769,wood,0,0.36)
  stand.stamp(plaque('MENU','PARFAIT     /     COFFEE','#eee1ce','#644839',326,154),0,1.104,0.016,0.581,0.399,0,-pi/2+0.36)
  displayCase(b,parfaitCase)
  displayCase(b,northParfaitCase,true)
  const x=(northParfaitCase.x0+northParfaitCase.x1)/2
  b.block(x,2.961,8.982,3.744,0.63,0.174,0xdbd3c2)
  b.stamp(plaque('からふね屋 CAFE','','#d3c9b6','#ffffff',616,96),x,2.968,8.879,3.659,0.541,pi)
  b.block(45.34,2.114,8.981,1.189,4.052,0.196,walnut,wood)
  b.block(45.347,1.261,8.878,0.944,2.442,0.057,0x38242a)
  b.block(45.355,1.245,8.839,0.901,2.37,0.035,walnut,wood)
}

function counterService(b: Shop, menu:T.Material) {
  const r=parfaitTill, w=r.x1-r.x0
  const p=b.at({x:(r.x0+r.x1)/2,z:r.z0,yaw:pi})
  p.block(0,0.527,-0.377,w-0.018,0.981,0.701,0xb4793a,wood)
  p.block(0,1.04,-0.39,w,0.058,0.754,0xe1b879,wood)
  for(const sign of [-1,1]) p.block((w/2-0.11)*sign,0.517,-1.431,0.206,0.977,1.417,0xb9864c,wood)
  p.block(0,0.98,-2.005,w-0.036,1.908,0.323,0xa87547,wood)
  p.block(0,2.02,-2.036,w-0.035,0.134,0.426,0xe1bf8a,wood)
  for(let i=0;i<2;i++) {
    const u=-2.174+i*0.638
    p.block(u,0.601,0.027,0.561,0.604,0.086,dark,steel)
    p.wall(u,0.602,0.074,0.523,0.568,0,menu)
  }
  p.block(-1.272,1.281,-0.281,0.092,0.423,0.072,dark,steel)
  p.block(-1.272,1.487,-0.288,0.536,0.312,0.092,dark,steel)
  p.block(-1.272,1.488,-0.238,0.472,0.255,0.022,0xa3c5cb,glow)
  for(const s of [-1,1])p.block(1.16+1.383*s,1.64,-0.431,0.075,1.162,0.496,0xc69763,wood)
  for(let j=0;j<3;j++){
    const y=1.126+j*0.473
    p.block(1.16,y,-0.443,2.786,0.056,0.471,0xb68052,wood)
    for(let i=0;i<9;++i) {
      const x=0.04+i*0.27
      if(j<2)cup(p,x,y+0.029,-0.366,i%2?ivory:0x7d5432)
      else {
        p.block(x,y+0.19,-0.326,0.246,0.321,0.243,ivory)
        p.round(x,y+0.36,-0.326,0.192,0.025,bronze)
      }
    }
  }

  const q=b.at({x:drinkBar.x1,z:(drinkBar.z1+drinkBar.z0)/2,yaw:east})
  const l=drinkBar.z1-drinkBar.z0
  q.block(0,0.506,-0.338,l-0.008,0.941,0.663,0x918e8a)
  q.block(0,1.015,-0.331,l-0.027,0.069,0.651,0xd6cdc0,glaze)
  q.block(0,1.687,-0.613,l-0.044,1.301,0.137,0x898079,steel)
  q.stamp(plaque('DRINK BAR','','','#fcf5eb'),0,0.593,0.019,2.008,0.467)
  for(const u of [-2.964,2.963]) {
    q.block(u,1.626,-0.328,1.109,1.181,0.582,dark,steel)
    q.block(u,1.915,-0.033,1.066,0.514,0.03,0x323940,steel)
    q.wall(u,1.913,-0.014,0.494,0.41,0,menu)
    for(const s of [-1,1]) q.round(u+s*0.14,1.396,-0.02,0.065,0.146,steelGrey,steel)
  }
  for(let i=0;i<3;i++) {
    const u= -1.02+i*1.04
    q.round(u,1.283,-0.35,0.084,0.461,steelGrey,steel)
    q.soft(u,1.576,-0.311,0.416,0.175,0.233,dark,glaze)
    for (const s of [-1,1]) q.round(u+0.096*s,1.497,-0.149,0.064,0.09,dark)
    q.block(u,1.052,-0.204,0.716,0.031,0.307,0x7e8280,steel)
    for (let j=0;j<6;j++)q.block(u-0.283+j*0.114,1.07,-0.204,0.025,0.006,0.236,dark)
  }
  for(let j=0;j<2;j++){
    const y=1.831+j*0.285
    q.block(0,y,-0.404,4.473,0.046,0.32,steelGrey,steel)
    for (let i=0;i<17;i++)cup(q,-2.031+i*0.254,y+0.025,-0.423,ivory)
  }
}

function parfaitRoom(b:Shop) {
  const oak=0xce9853, warmWhite=0xfaf6ea
  surfaces(b,parfaitBounds,0xa6a19b,warmWhite)
  for (const r of parfaitWalls) wall(b,r,0xdbd1c1)
  for (const r of parfaitWindows) wall(b,r,0xddcdba,true)
  const marble = new T.MeshStandardMaterial({map:bands(),roughness:0.59})
  b.wall(38.68,2.516,14.056,9.615,2.832,east,marble)
  b.wall(38.68,2.744,27.514,12.158,2.302,east,marble)
  b.wall(42.223,2.496,33.729,7.099,2.842,pi,marble)
  for(const z of [14.231,27.581]) {
    b.block(38.728,3.996,z,0.182,0.113,9.368,warmWhite)
    b.block(38.759,3.933,z,0.078,0.016,9.301,0xfff3de,glow)
  }
  b.block(42.28,0.579,33.704,7.06,1.092,0.125,oak,wood)
  for(const z of [12.14,14.402,23.922,26.108,28.322]) {
    b.block(38.711,0.593,z,0.1,1.128,2.128,oak,wood)
  }
  const menu=dessertMenu(b)
  parfaitEntry(b,menu)
  counterService(b,menu)
  diningFurniture(b,parfait,{wood:0xb48258,fabric:0xf4efe2,top:0xf2ead6,alternate:0xb64235,legs:0x494648})
  for(const [i,t] of parfait.tables.entries()) {
    if(t.kind==='counter')continue
    const y=2.594+0.18*(i%3)
    b.round(t.x,(ceiling+y)/2,t.z,0.021,ceiling-y,0x403a39)
    b.round(t.x,4.108,t.z,0.152,0.072,0x332c29)
    b.oval(t.x,y,t.z,0.314,0.345,0.311,0xffeace,glow)
  }
  b.oval(42.179,4.086,17.394,5.378,0.265,2.749,0xfce9d5,glow)
  for(let i=0;i<6;++i) {
    const x=40.31+0.746*i,z=17.239+(i%2)*0.311,y=2.768+(i%3)*0.147
    b.round(x,(y+4.14)/2,z,0.033,4.142-y,0x3b3037)
    b.oval(x,y,z,0.373,0.385,0.382,0xfffef9,i===5?marble:glow)
  }
}

export function courtDiningArt(scene:T.Scene) {
  const root = new T.Group()
  root.name = 'Central Court · North restaurants'
  scene.add(root)
  const b=new Shop(root)
  deliRoom(b)
  parfaitRoom(b)
  const detail=b.compile()
  const doors=cafeDoors.map(a=>automaticDoor(root,a))
  return (p:Pos,time:number) => {
    const d=Math.hypot(p.x-35.91,p.z-21.43)
    root.visible=Math.abs(p.y)<11 && d<144
    if(!root.visible)return
    detail.visible=d<64
    for (const door of doors) door(p)
    if (detail.visible) for(const tick of b.ticks) tick(time)
  }
}
