import * as T from 'three'
import { canvas, glow, label, steel } from '../../../core/art.ts'
import type { Pos, Rect } from '../../../core/world.ts'
import {
  Shop, downlight, glaze, pi, plaque, print, side, terminal, windowGlass, wood, type Print,
} from '../districts/interiors/interiorArt.ts'
import { diningFurniture } from './diningFurniture.ts'
import {
  curryKitchen, curryLeft, curryRight, curryWindow, delicius, eastDiningBack, eastDiningBounds,
  eastDiningDoors, goemon, middlePartition, northPartition, pastaDisplay, pastaLeft, pastaRight,
  pastaTill, piccolo, southPartition,
} from './eastDiningLayout.ts'
import { automaticDoor } from './publicDoor.ts'

const { x0,x1,z0,z1 } = eastDiningBounds
const [pasta, curry] = eastDiningDoors
const white = 0xfffaf1, cream = 0xeee4ce, grey = 0xb8b6b3, ink = 0x272325, walnut = 0x563525
const saffron = 0xf7a835, orange = 0xe2782e, red = 0xb62124, blue = 0x24346b, warm = 0xffe7b7
const roof = 4.17, ceiling = 4.026
const mid = (r:Rect) => (r.z0+r.z1)/2
const width = (r:Rect) => r.z1-r.z0
const front = (b:Shop, r:Rect) => b.at({ x:r.x0, z:mid(r), yaw:-side })

function flooring(planks:boolean) {
  const map = canvas(512,512,c => {
    c.fillStyle = planks ? '#332922' : '#b4ab99'
    c.fillRect(0,0,512,512)
    const d = planks ? 32 : 64, w = planks ? 256 : 64
    for (let j=0;j<512/d;j++) for (let i=-1;i<512/w;i++) {
      const x = i*w + (planks ? (j%4)*64 : 0)
      c.fillStyle = planks ? ['#544233','#584737','#5e4c3e'][Math.abs(i+j)%3] : (i+j)%2 ? '#f3efe3' : '#ede7dd'
      c.fillRect(x+1,j*d+1,w-1,d-1)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2,planks ? 4 : 2.75)
  return new T.MeshStandardMaterial({map,roughness:planks ? 0.34 : 0.46})
}

function shells(b:Shop) {
  const centre = (x0+x1)/2, span = x1-x0-0.012
  b.block(centre,0.016,mid(delicius),span,0.02,width(delicius)-0.012,cream,glaze)
  for (const [a,d,planks] of [[delicius.z1,middlePartition.z0,true],[middlePartition.z0,z1-0.006,false]] as const)
    b.block(centre,0.016,(a+d)/2,span,0.02,d-a,white,flooring(planks))
  b.block(centre,(roof+ceiling)/2,mid(eastDiningBounds),span,roof-ceiling,z1-z0-0.012,white)
  for (const r of [eastDiningBack,northPartition,middlePartition,southPartition]) {
    const left = r.x0+0.004, right = Math.min(r.x1+0.008,x1-0.004)
    const a = Math.max(r.z0-0.004,z0+0.004), d = Math.min(r.z1+0.004,z1-0.004)
    b.block((left+right)/2,2.024,(a+d)/2,right-left,4.014,d-a,cream)
  }
  for (let x=54.811; x<61.48; x+=1.528) {
    for (const z of [22.07,24.88,27.862,33.624,35.02,38.389,40.875]) downlight(b,x,3.993,z,0.171)
  }
  for (const r of [pastaLeft,pastaRight,curryLeft,curryRight]) {
    const f = front(b,r), w = width(r)
    // The leaf pockets are behind the limestone skin and dark dado.
    f.block(0,2.014,-0.247,w,4.009,0.25,0xe3daca)
    f.block(0,0.513,-0.089,w,0.976,0.08,ink)
    for (let i=0;i<3;i++) f.block(0,0.27+i*0.285,-0.044,w-0.011,0.274,0.032,0x5e5b58)
    f.block(0,0.998,-0.062,w,0.045,0.089,ink,steel)
    const n = Math.ceil(w/1.537)
    for (let i=0;i<=n;i++) f.block((w-0.04)*(i/n-0.5),2.508,-0.115,0.036,2.999,0.049,grey,steel)
  }
  const f = front(b,pastaLeft)
  f.block(0,2.014,-0.803,width(pastaLeft),4.012,0.579,blue)
  for (const d of eastDiningDoors) {
    const p = b.at(d)
    p.block(0,3.298,0.171,d.width,1.456,0.397,cream)
    p.block(0,2.624,0.234,d.width,0.108,0.377,d===pasta ? red : walnut,wood)
    for (const k of [-1,1]) {
      p.block(k*(d.width/2+0.037),1.31,0.236,0.073,2.596,0.331,d.trim,steel)
      downlight(p,k*0.535,2.549,0.239,0.113)
    }
  }
}

const patisserie = print(522,126,(c,w,h) => {
  c.fillStyle = '#fffcf6'
  c.fillRect(0,0,w,h)
  c.fillStyle = '#271a17'
  c.font = 'italic bold 88px Georgia, serif'
  c.textAlign = 'center'
  c.fillText('Delicius',w/2,81,w-24)
  label(c,'pasticceria',w/2,104,23,'#41302c',560,'center')
})
const branches = print(512,272,(c,w,h) => {
  c.fillStyle = '#fbe9d4'
  c.fillRect(0,0,w,h)
  c.strokeStyle = c.fillStyle = '#b3896b'
  for (const [i,[a,d]] of [[-133,104],[2,28],[138,37],[21,221],[307,128],
    [102,500],[512,206],[441,550],[534,471],[600,-187]].entries()) {
    c.beginPath()
    c.moveTo(a,0)
    c.lineTo(d,h)
    c.lineWidth = 8 + i%4*3
    c.stroke()
    c.beginPath()
    c.ellipse((a+d)/2+16,h/2+23,5,10,0.72,0,2*pi)
    c.fill()
  }
})

function cakeCase(p:Shop, boxed:boolean) {
  const w = 1.472
  p.block(0,0.93,-0.853,w,0.821,0.054,grey,steel)
  p.block(0,1.316,-0.603,w,0.028,0.51,white,glaze)
  for (let i=0;i<3;i++) {
    const y = 0.584+i*0.231
    p.block(0,y,-0.488,w-0.036,0.024,0.646,grey,steel)
    p.block(0,y+0.203,-0.253,w-0.04,0.015,0.035,white,glow)
    for (let j=0;j<5;j++) {
      const x = (j-2)*0.276, v = j%2 ? -0.406 : -0.477
      const flavour = [0xcb8643,0x633426,0xf7dda5,0xf9f2e6,0x773b2b][(i+j)%5]
      if (boxed) {
        p.block(x,y+0.067,v,0.234,0.103,0.312,j%2 ? white : flavour)
        p.block(x-0.042,y+0.122,v,0.047,0.009,0.314,j%2 ? 0xa27456 : white)
      } else {
        p.round(x,y+0.023,v,0.246,0.021,white,glaze)
        p.round(x,y+0.071,v,0.19,0.093,flavour,glaze)
        p.round(x,y+0.121,v,0.18,0.016,(i+j)%3 ? white : 0xf5b94c,glaze)
        for (let k=-1;k<=1;k++) p.oval(x+k*0.047,y+0.145,v,0.038,0.052,0.043,k ? 0xc42b24 : white)
      }
      p.block(x,y+0.044,-0.18,0.132,0.059,0.01,white)
      p.block(x,y+0.046,-0.172,0.083,0.009,0.006,walnut)
    }
  }
  // Faceted curved glass and the two slim steel end rails share a profile.
  const edge = (a:number) => ({ y:0.556+0.749*Math.sin(a), z:-0.062-0.292*(1-Math.cos(a)) })
  for (let i=0;i<8;i++) {
    const a = edge(i*pi/16), d = edge((i+1)*pi/16)
    p.block(0,(a.y+d.y)/2,(a.z+d.z)/2,w,Math.hypot(d.y-a.y,d.z-a.z),0.01,
      0xc2dae7,windowGlass,0,Math.atan2(d.z-a.z,d.y-a.y))
    for (const x of [-w/2,w/2]) p.pipe(x,a.y,a.z,x,d.y,d.z,0.024,grey,steel)
  }
}

function pastryCounter(b:Shop) {
  const p = front(b,delicius), w = width(delicius)-0.016
  p.block(0,2.023,-5.545,w,4.018,6.143,cream)
  p.stamp(branches,0,1.709,-2.467,w-0.18,2.331)
  p.stamp(patisserie,0,1.831,-2.459,1.203,0.294)
  for (const s of [-1,1]) {
    p.block(s*(w/2-0.061),2.012,-1.254,0.122,4.014,2.463,white,glaze)
    p.block(s*1.855,1.161,-1.761,0.038,2.289,1.125,0xb39981,wood)
    p.block(s*1.826,1.164,-1.759,0.022,2.235,1.082,cream)
    for (let i=0;i<12;i++) p.block(s*1.832,2.469,-1.242-i*0.091,0.038,0.278,0.027,0xd2b99a,wood)
    p.block(s*1.673,3.107,-0.047,0.027,0.629,0.045,grey,steel)
  }
  p.block(0,3.391,-1.286,w,1.246,2.386,white,glaze)
  p.block(0,3.08,-0.052,w-0.093,0.686,0.049,grey,steel)
  p.block(0,3.088,-0.029,w-0.139,0.599,0.021,white,glow)
  p.stamp(patisserie,0,3.088,-0.014,2.194,0.566)
  const ribbon = print(618,72,(c,w,h) => {
    for (let i=0;i<62;i++) {
      c.strokeStyle = ['#bf5330','#e59e2c','#42569e','#b57443'][i%4]
      c.lineWidth = 1.3
      c.beginPath()
      c.ellipse(w*i/61,h*(0.5+0.237*Math.sin(i*0.61)),7,12,i*0.82,0,2*pi)
      c.stroke()
    }
  })
  p.stamp(ribbon,0,2.541,-0.132,w-0.32,0.385)
  for (const x of [-1.48,-0.508,0.492,1.528]) {
    downlight(p,x,2.746,-0.599,0.127)
    p.block(x,2.732,-2.217,0.954,0.061,0.293,warm,glow)
  }
  p.block(0,0.303,-0.482,w-0.238,0.548,0.888,white,glaze)
  p.stamp(branches,0,0.304,-0.029,w-0.285,0.47)
  p.block(-1.551,0.938,-0.476,0.634,0.779,0.821,white,glaze)
  p.block(-1.553,0.944,-0.056,0.563,0.665,0.028,walnut,wood)
  terminal(p,-1.662,1.33,-0.446,plaque('Delicius','','#303544','#fff8ef',145,74))
  cakeCase(p.at({x:-0.48,z:0,yaw:0}),false)
  cakeCase(p.at({x:1.024,z:0,yaw:0}),true)
}

function dish(f:Shop, x:number, y:number, z:number, i:number, rice:boolean) {
  f.round(x,y+0.013,z,0.31,0.024,white,glaze)
  f.round(x,y+0.028,z,0.265,0.015,rice ? 0x833616 : 0xe9b247,glaze)
  f.oval(x-0.044,y+0.051,z,0.159,0.074,0.184,rice ? white : 0xffd279)
  for (let k=0;k<6;k++) {
    const a = k*2.4+i
    f.oval(x+0.04+Math.cos(a)*0.066,y+0.07,z+Math.sin(a)*0.074,
      0.051,0.044,0.033,[0x8e481f,0xf4e5c5,0x628325,0xc63421][(k+i)%4],glaze,a)
  }
}

const pastaSign = print(628,157,(c,w,h) => {
  c.fillStyle = '#1c317e'
  c.fillRect(0,0,w,h)
  c.fillStyle = '#fffaf1'
  c.fillRect(16,19,119,119)
  label(c,'五',76,78,106,'#1c317e',900,'center')
  for (const [text,x,y,size] of [['洋麺屋',354,36,43],['五右衛門',354,105,82]] as const) {
    label(c,text,x,y,size,'#fff7ec',900,'center')
    c.strokeStyle = '#fff7ec'
    c.lineWidth = 7
    c.strokeText(text,x,y)
    c.fillStyle = '#d33127'
    c.fillText(text,x,y)
  }
  for (let i=0;i<23;i++) {
    c.fillStyle = ['#9e2334','#c34831','#ee9043'][i%3]
    c.beginPath()
    c.ellipse(571+42*Math.cos(i*2.23),71+56*Math.sin(i*3.82),4,9,i,0,2*pi)
    c.fill()
  }
})

function pastaCase(b:Shop) {
  const p = front(b,pastaDisplay), w = width(pastaDisplay)
  p.block(0,2.012,-1.009,w,4.012,0.167,blue)
  p.block(0,1.571,-0.897,w-0.708,2.286,0.033,0xf5a052)
  p.block(0,3.298,-0.486,w,1.448,0.932,red,glaze)
  p.block(0,0.249,-0.476,w,0.462,0.915,ink)
  p.block(0,1.498,-0.074,w-0.617,2.138,0.028,0xd2e6ef,windowGlass)
  for (const s of [-1,1]) {
    p.block(s*(w/2-0.185),1.349,-0.516,0.369,2.691,0.986,red,glaze)
    p.block(s*(w/2-0.404),1.482,-0.091,0.09,2.241,0.146,ink,steel)
    p.block(s*(w/2-0.464),1.492,-0.066,0.02,2.165,0.088,grey,steel)
  }
  for (let j=0;j<4;j++) {
    const y = 0.493+j*0.516
    p.block(0,y,-0.482,w-0.872,0.043,0.711,0x78332b,wood)
    p.block(0,y+0.475,-0.268,w-0.962,0.022,0.058,warm,glow)
    for (let i=0;i<7;i++) {
      const x = (i-3)*0.457
      dish(p,x,y+0.022,-0.39,i+j,false)
      p.block(x,y+0.048,-0.152,0.186,0.074,0.015,white)
      p.block(x,y+0.053,-0.143,0.123,0.013,0.006,red)
    }
  }
  p.stamp(pastaSign,0,3.08,-0.012,w-0.109,0.883)
}

function menu(rice:boolean) {
  return print(214,326,(c,w,h) => {
    c.fillStyle = '#fffbec'
    c.fillRect(0,0,w,h)
    c.fillStyle = rice ? '#623f31' : '#a1261b'
    c.fillRect(0,0,w,51)
    label(c,rice ? 'カレー' : 'スパゲッティ',w/2,25,28,'#fff6e2',800,'center')
    for (let i=0;i<6;i++) {
      const x = 57+(i%2)*101, y = 93+Math.floor(i/2)*86
      for (const [r,ink] of [[38,'#e8dbc6'],[35,'#ffffff'],[29,rice ? '#8d441b' : '#e9b34d']] as const) {
        c.fillStyle = ink
        c.beginPath()
        c.arc(x,y,r,0,2*pi)
        c.fill()
      }
      for (let j=0;j<15;j++) {
        c.fillStyle = ['#8c4322','#b22a12','#628232','#ffc850'][(i+j)%4]
        c.beginPath()
        c.arc(x+(6+j)*Math.cos(j+i),y+(5+j)*Math.sin(j+i),3+j%4,0,2*pi)
        c.fill()
      }
      if (rice) {
        c.fillStyle = '#fffbee'
        c.beginPath()
        c.ellipse(x-10,y,14,24,0,0,2*pi)
        c.fill()
      }
      c.fillStyle = '#614736'
      c.fillRect(x-26,y+39,52,2)
    }
  })
}
const pastaMenu = menu(false), curryMenu = menu(true)
function lightBox(p:Shop, face:Print, w:number) {
  p.block(0,1.766,-0.077,w+0.08,1.532*w+0.08,0.085,grey,steel)
  p.stamp(face,0,1.766,-0.029,w,1.532*w)
}

function pastaRoom(b:Shop) {
  const p = b.at(pasta)
  p.block(0,3.08,0.386,2.182,0.755,0.069,ink,steel)
  p.stamp(pastaSign,0,3.08,0.427,2.117,0.699)
  const banner = print(170,491,(c,w,h) => {
    c.fillStyle = '#ed981a'
    c.fillRect(0,0,w,h)
    for (const [i,line] of ['ゆであげのスパゲッティ','洋麺屋 五右衛門'].entries()) {
      const pitch = (h-53)/line.length
      for (const [j,s] of [...line].entries())
        label(c,s,i ? 55 : 125,27+(j+0.5)*pitch,pitch*0.96,'#342220',850,'center')
    }
  })
  p.block(-1.276,1.302,0.394,0.536,1.681,0.071,saffron,wood)
  p.stamp(banner,-1.276,1.302,0.435,0.534,1.657)
  for (let i=0;i<5;i++)
    p.block((i-2)*0.368,2.396,0.154,0.354,0.301+i%2*0.033,0.018,i%2 ? saffron : orange)
  lightBox(front(b,pastaRight),pastaMenu,0.841)
  for (const [z,s] of [[northPartition.z1,1],[middlePartition.z0,-1]]) {
    b.block(57.842,1.114,z-0.009*s,7.553,2.181,0.036,blue)
    b.block(57.842,3.072,z-0.009*s,7.553,1.746,0.036,0xc38748,wood)
    b.block(57.842,2.208,z+0.01*s,7.553,0.019,0.012,warm,glow)
    b.block(57.875,3.747,z+0.694*s,7.414,0.534,1.378,saffron,wood)
    b.block(57.875,3.464,z+0.151*s,7.412,0.034,0.112,warm,glow)
    for (let i=0;i<6;i++) downlight(b,54.758+i*1.222,3.455,z+0.967*s,0.142)
  }
  const right = b.at({ x:eastDiningBack.x0, z:25.069, yaw:-side })
  right.block(0,2.019,-0.053,9.895,3.996,0.111,0x762421,wood)
  right.block(0,0.484,-0.047,9.895,0.922,0.114,walnut,wood)
  for (const u of [-3.2,0,3.2]) {
    right.block(u,2.219,0.007,1.312,1.28,0.008,ink,wood)
    right.stamp(plaque('五','','#f4e6ce','#261c19',216,216),u,2.219,0.016,1.186,1.171)
  }

  const desk = b.at({ x:(pastaTill.x0+pastaTill.x1)/2, z:pastaTill.z0, yaw:pi })
  const w = pastaTill.x1-pastaTill.x0
  desk.block(0,0.513,-0.325,w,0.964,0.627,saffron,wood)
  desk.block(0,0.811,-0.321,w,0.376,0.637,grey,steel)
  desk.block(0,1.021,-0.331,w,0.054,0.648,0xe4b673,glaze)
  desk.block(0,0.095,-0.33,w-0.018,0.136,0.64,ink)
  for (const s of [-1,1]) desk.block(s*(w/2-0.045),0.532,-1.01,0.09,1.014,0.741,saffron,wood)
  const checkout = plaque('お会計','CHECKOUT','#80291c','#fff4cd',186,84)
  desk.stamp(checkout,-0.496,0.811,0.002,0.631,0.257)
  terminal(desk,0.361,1.048,-0.288,checkout)
  for (let i=0;i<4;i++) {
    const u = -0.843+i*0.171
    desk.round(u,1.147,-0.337,0.123,0.188,0x703221,glaze)
    desk.round(u,1.247,-0.337,0.129,0.03,red)
  }
  // The shared bar apron runs 1 mm below its datum. Set it on the slab
  // without moving the gameplay pose or changing any navigation geometry.
  diningFurniture(b,{...goemon,y:0.0011},{wood:0x473026,fabric:0x342426,top:orange})
  for (const t of goemon.tables) {
    if (t.kind!=='counter') continue
    const f = b.at(t)
    f.block(0,0.86,-0.476,t.w-0.034,0.156,0.15,orange,wood)
    for (const [i,s] of t.seats.entries()) {
      const q = b.at(s)
      q.round(0,0.799,0.465,0.35,0.021,ink,glaze)
      q.block(0,0.812,0.471,0.173,0.005,0.167,white)
      for (const d of [-1,1]) q.block(0,0.821,0.408+0.009*d,0.212,0.009,0.008,0xd2a268,wood)
      q.round(0.177,1.012,0.755,0.097,0.152,ink,glaze)
      if (i%2) {
        q.block(0,1.074,0.794,0.184,0.269,0.021,white)
        q.stamp(pastaMenu,0,1.074,0.777,0.178,0.264,pi)
      }
    }
  }
}

// A hand-drawn rosette lattice echoes the illuminated end wall, the
// embossed hood over the kitchen pass and the pale entrance light box.
function lattice(back:string, line:string, sign=false) {
  return print(682,sign ? 148 : 362,(c,w,h) => {
    c.fillStyle = back
    c.fillRect(0,0,w,h)
    c.strokeStyle = line
    c.lineWidth = 3.2
    for (let i=0;i<=8;i++) for (let j=0;j<=4;j++) {
      const x = 86*i, y = 86*j
      c.beginPath()
      c.arc(x,y,12,0,2*pi)
      c.stroke()
      for (let k=0;k<8;k++) {
        const a = k*pi/4
        c.beginPath()
        c.ellipse(x+28*Math.cos(a),y+28*Math.sin(a),20,9,a,0,2*pi)
        c.stroke()
      }
    }
    if (sign) {
      label(c,'piccolo',w/2,56,98,'#402b25',900,'center',412)
      label(c,'グルメカリー   ピッコロ',w/2,121,25,'#402b25',750,'center')
    }
  })
}

function takeout(b:Shop) {
  const p = front(b,curryWindow), w = width(curryWindow)
  p.block(0,2.012,-2.263,w,4.009,0.173,walnut,wood)
  p.block(0,3.291,-1.147,w,1.447,2.129,walnut,wood)
  for (const d of [-1,1]) {
    p.block(d*(w/2-0.053),1.31,-1.177,0.105,2.596,2.292,walnut,wood)
    p.stamp(curryMenu,d*(w/2-0.114),1.659,-1.239,0.711,1.098,-d*side)
  }
  p.block(0,0.498,-0.683,w-0.186,0.964,0.398,walnut,wood)
  p.block(0,1.043,-0.682,w-0.175,0.129,0.47,0xc79a5e,wood)
  p.block(0,0.223,-0.272,w-0.166,0.379,0.401,walnut)
  p.block(0,0.78,-0.059,w-0.211,0.761,0.016,0xf5ecda,windowGlass)
  for (let i=0;i<2;i++) {
    const y = 0.439+i*0.352
    p.block(0,y,-0.28,w-0.179,0.054,0.473,0xbd7a39,wood)
    p.block(0,y+0.301,-0.117,w-0.229,0.024,0.041,warm,glow)
    for (let j=0;j<3;j++) dish(p,(j-1)*0.398,y+0.028,-0.286,j+i,true)
  }
  p.block(0,2.291,-0.369,w-0.189,0.472,0.079,ink,steel)
  p.stamp(plaque('TAKE OUT','お持ち帰りできます','#ffefce','#692916',333,110),0,2.291,-0.323,w-0.212,0.448)
  downlight(p,0,2.538,-0.206,0.151)
  const a = curryLeft.z1-0.096, d = curryWindow.z1+0.079
  const f = b.at({ x:x0, z:(a+d)/2, yaw:-side })
  f.block(0,3.08,-0.062,d-a,0.842,0.081,grey,steel)
  f.stamp(lattice('#fffdf3','#e1ded2',true),0,3.08,-0.016,d-a-0.071,0.763)
  lightBox(front(b,curryLeft),curryMenu,0.986)
}

function curryRoom(b:Shop) {
  const k = curryKitchen, w = k.x1-k.x0
  const f = b.at({ x:(k.x0+k.x1)/2, z:k.z1, yaw:0 })
  f.block(0,0.478,-1.239,w-0.084,0.891,0.513,grey,steel)
  f.block(0,0.964,-1.218,w-0.059,0.081,0.526,cream,glaze)
  f.block(0,1.551,-1.46,w-0.042,1.091,0.08,white,glaze)
  for (let j=0;j<6;j++) {
    const x = (j-2.5)*1.257
    f.block(x,1.816,-1.272,1.216,0.047,0.344,grey,steel)
    for (let i=0;i<4;i++) f.round(x+i*0.195-0.295,1.922,-1.277,0.166,0.153,white,glaze)
    if (j%2===0) {
      f.round(x,1.156,-1.223,0.378,0.301,grey,steel)
      f.round(x,1.321,-1.223,0.417,0.033,ink,steel)
      f.round(x,1.721,-1.223,0.193,0.677,grey,steel)
    }
  }
  f.block(0,0.637,-0.086,w-0.02,1.222,0.154,0x8c6951,wood)
  f.block(0,1.042,-0.069,w-0.02,0.468,0.127,0xefe3cd,glaze)
  f.block(0,3.132,-0.621,w,1.783,1.554,cream)
  const frieze = lattice('#e9ddc1','#cbb791')
  for (const u of [-w/4,w/4]) f.stamp(frieze,u,3.145,0.161,w/2,1.73)
  f.block(0,2.222,-0.037,w-0.053,0.047,0.369,grey,steel)
  f.block(0,2.185,0.067,w-0.065,0.029,0.114,warm,glow)
  const back = b.at({ x:eastDiningBack.x0, z:(middlePartition.z1+southPartition.z0)/2, yaw:-side })
  back.block(0,2.004,-0.048,11.841,3.966,0.101,walnut,wood)
  back.block(-1.75,2.011,0.007,4.916,2.889,0.008,ink,wood)
  back.stamp(lattice('#fff2c1','#3b322a'),-1.75,2.01,0.016,4.768,2.718)
  const wall = b.at({ x:(k.x0+k.x1)/2, z:southPartition.z0, yaw:pi })
  wall.block(0,2.011,-0.044,w,3.992,0.095,walnut,wood)
  wall.block(0,2.046,0.005,w-0.831,1.594,0.004,cream)
  wall.block(0,2.819,0.073,w-0.867,0.037,0.099,white,glow)
  for (let j=0;j<5;j++) {
    const x = (j-2)*1.376
    wall.block(x,2.038,0.009,0.728,1.093,0.006,ink,wood)
    wall.stamp(curryMenu,x,2.038,0.016,0.667,1.026)
  }
  for (const x of [55.56,58.827]) {
    b.block(x,3.998,36.593,0.962,0.054,0.883,grey)
    for (let j=-4;j<=4;j++) b.block(x,3.961,36.593+j*0.093,0.843,0.025,0.063,white)
  }
  diningFurniture(b,{...piccolo,y:0.0011},{wood:walnut,fabric:0xb39477,top:0xdbbc92,legs:ink,stools:true})
  for (const t of piccolo.tables) {
    const q = b.at(t)
    if (t.kind==='counter') {
      q.block(0,1.021,-0.474,t.w-0.006,0.457,0.168,cream,glaze)
      for (let i=0;i<6;i++) {
        const x = (i-2.5)*t.w/6
        q.block(x,1.031,-0.201,0.015,0.491,0.427,0xe0e7e9,windowGlass)
        q.round(x+0.168,0.892,-0.289,0.084,0.216,white,glaze)
        q.round(x+0.168,1.014,-0.289,0.076,0.037,red)
      }
    } else {
      q.block(0,0.49,-0.933,t.w-0.036,0.887,0.046,walnut,wood)
      q.round(-0.223,0.824,-0.145,0.083,0.174,white,glaze)
      q.round(-0.223,0.92,-0.145,0.076,0.024,red)
    }
  }
}

export function eastDiningArt(scene:T.Scene) {
  const root = new T.Group()
  root.name = 'Central Court · Delicius / Goemon / Piccolo'
  scene.add(root)
  const b = new Shop(root)
  shells(b)
  pastryCounter(b)
  pastaCase(b)
  pastaRoom(b)
  takeout(b)
  curryRoom(b)
  const detail = b.compile()
  const doors = eastDiningDoors.map(d => automaticDoor(root, { ...d, inset: true }))
  return (p:Pos,time:number) => {
    const distance = Math.hypot(p.x-(x0+x1)/2,p.z-mid(eastDiningBounds))
    root.visible = Math.abs(p.y)<11 && distance<136
    if (!root.visible) return
    detail.visible = distance<56
    for (const door of doors) door(p)
    if (detail.visible) for (const tick of b.ticks) tick(time)
  }
}
