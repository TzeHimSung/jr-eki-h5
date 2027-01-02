import { Group, type Scene } from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import { rampPoint, type Pos, type Ramp } from '../../../core/world.ts'
import { Shop, downlight, plaque, print, terminal } from '../districts/interiors/interiorArt.ts'
import { umedaFaceMaterial } from '../signage/index.ts'
import { counterBack, southMetro, southReturn, southWindows } from './southPassageLayout.ts'

const brass = 0xc49b5d, ink = 0x232123, light = 0xffe4aa
const walnut = 0x7a4438, tiles = 0xf4efe7
const half = Math.PI/2

function bakery(b: Shop, width: number) {
  const paper = 0xfff3d9
  for (let i=0; i<22; i++) b.block((i-10.5)*width/22,0.447,-0.046,0.061,0.828,0.091,0xe2c29a,jrPbr().architecturalWood)
  for (const [i,word] of ['に志かわ','食','パ','ン'].entries()) {
    const x = (i-1.5)*width/4
    b.block(x,2.134,-0.141,width/4-0.014,0.827,0.02,paper,archPlasterMat())
    b.stamp(print(222,294,(c,w,h)=>{
      if (i) label(c,word,w/2,h/2,h*0.655,'#292220',750,'center',w*0.82)
      else for (const [j,k] of [...word].entries()) label(c,k,w/2,51+j*62,55,'#291f1b',650,'center')
    }),x,2.134,-0.126,width/4-0.026,0.81)
  }
  b.block(width*0.24,1.314,-0.311,width*0.52,0.026,0.5,0xf0dab8,jrPbr().architecturalWood)
  const name = plaque('銀座に志かわ','','','#3e332b',196,55)
  for (let i=0; i<3; i++) for (const y of [1.112,1.492]) {
    const x=width*(0.074+i*0.167)
    b.block(x,y,-0.309,0.364,0.286,0.245,paper,archPlasterMat())
    b.stamp(name,x,y,-0.179,0.29,0.081)
    for (const t of [-1,1]) b.pipe(x+t*0.08,y+0.146,-0.28,x,y+0.202,-0.28,0.011,ink,jrPbr().paintedSteel)
  }
  terminal(b, -0.648, 0.949, -0.304, plaque('お会計','','#302d29'))
}

function waffle(b: Shop, w: number, d: number) {
  const flavors = ['プレーン','メープル','チョコレート','宇治抹茶','いちご']
  const colors = ['#dc962e','#bd6529','#58251c','#85923d','#dd8081']
  const menu = print(864,336,(c,W,H)=>{
    c.fillStyle='#351e1a'
    c.fillRect(0,0,W,H)
    label(c,'焼きたてベルギーワッフル',W/2,53,42,'#fcd783',720,'center')
    for (const [i,word] of flavors.entries()) {
      const x = W*(i+0.5)/5
      c.fillStyle = colors[i]
      c.beginPath()
      c.arc(x,170,63,0,Math.PI*2)
      c.fill()
      c.fillStyle='#421b136d'
      for (let q=-2;q<=2;q++) for (let r=-2;r<=2;r++) {
        if (q*q+r*r>6) continue
        c.fillRect(x+q*21-8,162+r*21,16,16)
      }
      label(c,word,x,281,27,'#fff3e2',710,'center',153)
    }
  })
  b.stamp(menu,0,1.898,-d+0.121,2.81,1.092)
  b.stamp(menu,-w/2-0.023,1.809,-1.293,2.219,0.863,-half)
  b.stamp(plaque('Manneken','','#431d17','#ffdd5a',512,112),-w/2-0.022,2.854,-1.29,2.476,0.539,-half)
  for(const s of [-1,1]) {
    const x=s*(w/2-0.384)
    for (const [i,col] of [ink,0xffd639,0xbf3525].entries())
      b.block(x+0.098*(i-1),2.854,0.024,0.098,0.207,0.026,col,jrPbr().paintedSteel)
  }
  const display = b.at({x:-0.694,z:-0.057,yaw:0})
  display.block(0,1.286,0,1.958,0.664,0.024,ARCH_GLASS_COLOR,archGlass())
  display.block(0,1.619,-0.27,1.968,0.027,0.592,ARCH_GLASS_COLOR,archGlass())
  for (const x of [-0.984,0,0.984]) display.block(x,1.288,0,0.025,0.687,0.033,brass,steel)
  for (let t=0;t<2;t++) {
    const y=0.976+t*0.241, z=-0.151-t*0.249
    display.block(0,y,z,1.905,0.035,0.244,brass,steel)
    for (let i=-3;i<4;i++) {
      const x=i*0.265
      display.round(x,y+0.049,z,0.208,0.077,parseInt(colors[(i+3+t)%5].slice(1),16),archPlasterMat())
      for (let j=-1;j<=1;j++) {
        display.block(x+j*0.046,y+0.092,z,0.012,0.012,0.158,0xf7b44e,archPlasterMat())
        display.block(x,y+0.092,z+j*0.046,0.158,0.012,0.012,0xf7b44e,archPlasterMat())
      }
    }
  }
  display.block(0,1.628,0,2.017,0.047,0.061,brass,steel)
  display.block(0,1.598,-0.081,1.913,0.025,0.033,light,glow)
  terminal(b, 1.054, 0.949, -0.378, plaque('お会計','','#502e1a'))
  for (let i=0;i<4;i++) {
    const x=0.592*(i-1.5)
    b.block(x,1.046,-d+0.416,0.469,0.115,0.421,ink,steel)
    b.pipe(x,1.058,-d+0.528,x,1.04,-d+0.742,0.047,brass,steel)
  }
}

function beans(b: Shop, width: number) {
  const brick = print(720,256,(c,w,h)=>{
    c.fillStyle='#f2ceab'
    c.fillRect(0,0,w,h)
    for(let i=0;i<8;i++) for(let j=-1;j<10;j++){
      c.fillStyle=['#a95641','#9f4738','#ac5140'][(i+j+1)%3]
      c.fillRect(76*(j+i%2/2),32*i,73,29)
    }
  })
  b.stamp(brick,0,0.503,-0.013,width,0.714)
  b.block(0,0.104,-0.042,width,0.048,0.048,light,glow)
  b.block(0,2.376,-0.599,width-0.083,0.342,0.897,0xaaa39d,steel)
  for (let i=-2;i<=2;i++) b.block(i*0.372,2.189,-0.413,0.18,0.03,0.084,light,glow)
  b.block(0.341,0.967,-0.39,1.345,0.047,0.626,0x2d2720,steel)
  for (let i=0;i<7;i++) for (let j=0;j<3;j++) {
    const x=i*0.177-0.193, z=-0.57+j*0.193
    b.round(x,0.996,z,0.159,0.013,0xad703f,steel)
    if (i%3!==j) b.round(x,1.021,z,0.143,0.056,i%2 ? 0xf6de95 : 0xca7c37,archPlasterMat())
  }
  b.block(0.368,1.44,-0.091,1.393,1.007,0.018,ARCH_GLASS_COLOR,archGlass())
  for (const s of [-1,1]) {
    const x=-0.75+s*0.193
    b.stamp(plaque(s<0?'赤あん':'白あん','',s<0?'#95302a':'#fff3d9',s<0?'#fff':'#432418'),x,1.097,-0.023,0.34,0.17)
    for (let j=0;j<4;j++) b.block(x,0.999+j*0.068,-0.333,0.327,0.059,0.273,0xc6a781,archPlasterMat())
  }
}

function chilled(b: Shop, width:number, cheesecake:boolean) {
  const tone=cheesecake ? 0x882431 : 0xdd563a
  const cx = cheesecake ? -0.317 : 0.197
  const span=width-0.721
  b.block(cx,1.27,-0.061,span,0.63,0.031,ARCH_GLASS_COLOR,archGlass())
  b.block(cx,1.593,-0.31,span,0.038,0.567,ARCH_GLASS_COLOR,archGlass())
  for(const end of [-1,1]) b.block(cx+end*span/2,1.278,-0.055,0.044,0.626,0.044,ink,steel)
  for(const y of [1.002,1.284,1.605]) {
    b.block(cx,y,-0.344,span,0.03,0.591,0xd9cec2,steel)
    b.block(cx,y-0.014,-0.056,span,0.017,0.021,light,glow)
    if (y>1.5) continue
    for(let i=-2;i<=2;i++) {
      const u=cx+i*0.309
      if (cheesecake) {
        b.round(u,y+0.057,-0.28,0.272,0.072,0xc78834,archPlasterMat())
        b.round(u,y+0.108,-0.28,0.264,0.037,0xffe99d,archPlasterMat())
      } else {
        b.oval(u,y+0.075,-0.273,0.211,0.129,0.199,0xb36b2d,archPlasterMat())
        b.oval(u,y+0.101,-0.276,0.196,0.06,0.205,0xffefc7,archPlasterMat())
        b.oval(u,y+0.14,-0.28,0.208,0.113,0.19,i<0?0x713720:0xe39c4c,archPlasterMat())
      }
      b.block(u,y+0.055,-0.086,0.183,0.083,0.039,0xfdf9ef,archPlasterMat())
    }
  }
  if (cheesecake) {
    const flag=print(416,302,(c,w,h)=>{
      c.fillStyle='#922135'
      c.fillRect(0,0,w,h)
      c.fillStyle='#ffefe2'
      c.fillRect(135,0,23,h)
      c.fillRect(0,139,w,23)
    })
    b.stamp(flag,-0.186,1.737,-2.481,1.99,1.441)
    b.block(0.836,1.683,-0.124,0.591,1.67,0.153,tone,jrPbr().paintedSteel)
    b.stamp(plaque('神戸','DENMARK CHEESE CAKE','#902935','#fff3e8',192,238),0.838,1.991,-0.039,0.537,0.691)
    b.stamp(plaque('KANNONYA','デンマークチーズケーキ','#fcf4eb','#a41f31'),cx,0.506,-0.011,span-0.08,0.492)
  } else {
    b.stamp(plaque('シュークリーム','CREAM PUFFS','#fbf2df','#a43619'),cx,0.51,-0.01,span,0.554)
    b.block(-0.919,1.583,-0.136,0.507,1.72,0.152,0xffc834,jrPbr().paintedSteel)
    const p = plaque('焼きたて','CREAM PUFFS','#8c4323','#fff6d5',244,136)
    for(let i=0;i<3;i++) b.stamp(p,-0.918,1.192+i*0.39,-0.046,0.454,0.263)
    for (let i=-1;i<=1;i++) {
      b.block(i*0.59,1.599,-2.293,0.553,1.157,0.314,0xa2a19a,steel)
      for (let j=0;j<5;j++) b.block(i*0.59,1.27+j*0.167,-2.125,0.433,0.112,0.027,0x312b21,jrPbr().paintedSteel)
    }
  }
}

function windows(root: Shop) {
  const back = counterBack
  root.block((back.x0+back.x1)/2,2.041,(back.z0+back.z1)/2,back.x1-back.x0,4.08,back.z1-back.z0,tiles,jrPbr().honedMarble)
  root.block(back.x0-0.011,0.149,(back.z0+back.z1)/2,0.03,0.29,back.z1-back.z0,ink,jrPbr().paintedSteel)
  const signs = [
    ['銀座に志かわ','#222322','#fffef9'], ['Manneken','#481f18','#ffda51'],
    ['御 座 候','#66212f','#fffbf3'], ['観音屋','#851f2e','#fff4df'],
    ['ビアードパパの作りたて工房','#ffdf26','#104ca3'],
  ]
  for (const [index,s] of southWindows.entries()) {
    const [name,bg,fg] = signs[index]
    const {w,d,h} = s, b = root.at({...s,z:s.z+d/2})
    const span=w-0.32, frame = s.num===16 ? walnut : 0xccc5ba
    const frameMat = s.num===16 ? jrPbr().architecturalWood : archPlasterMat()
    b.block(0,h/2,-d+0.052,w-0.048,h,0.104,s.num===16?walnut:0xe8ded1,frameMat)
    for(const end of [-1,1]) b.block(end*(w/2-0.081),h/2,-d/2,0.158,h,d,frame,frameMat)
    b.block(0,3.604,-d/2,w-0.012,0.962,d-0.028,0xe2dbce,archPlasterMat())
    b.block(0,h-0.328,-d/2,w-0.021,0.674,d-0.027,frame,frameMat)
    b.block(0,2.876,-0.073,w-0.05,0.604,0.153,ink,steel)
    b.stamp(plaque(name, s.num===16?'BELGIAN WAFFLE':'',bg,fg,806,176),0,2.878,0.017,w-0.081,0.557)
    b.block(0,2.54,-0.132,span,0.036,0.086,light,glow)
    b.block(0,0.437,-0.368,span,0.876,0.68,s.num===16?walnut:0xf2e0c4,jrPbr().architecturalWood)
    b.block(0,0.908,-0.366,span+0.034,0.081,0.716,s.num===17?0x823629:0xfcf5e8,s.num===17?jrPbr().paintedSteel:jrPbr().honedMarble)
    b.block(0,0.44,-d+0.436,span,0.89,0.658,0xb8b4ab,steel)
    b.block(0,0.921,-d+0.44,span,0.061,0.693,0xfbf4eb,jrPbr().honedMarble)
    for(const end of [-1,1]) downlight(b,end*span*0.311,2.568,-0.813,0.182)
    if (s.num===15) bakery(b,span)
    else if(s.num===16) waffle(b,w,d)
    else if(s.num===17) beans(b,span)
    else chilled(b,span,s.num===18)
  }
}

function warning(b: Shop, r: Ramp, top: boolean) {
  const { x,z } = rampPoint(r,top?r.length+0.493:-0.493)
  const tile = b.at({ x, z, yaw: Math.atan2(r.dx,r.dz) })
  const y = (top ? r.to.y : r.from.y) + 0.028
  tile.block(0,y,0,r.w*2-0.246,0.023,0.367,0xffffff,jrPbr().tactilePbr)
  for (const v of [-0.104,0,0.104]) for(let u=-r.w+0.203;u<r.w-0.153;u+=0.114)
    tile.round(u,y+0.016,v,0.043,0.012,0xffffff,jrPbr().tactilePbr)
}

function returns(b: Shop) {
  const { upper, lower, landing:a } = southReturn
  const x = (a.x0+a.x1)/2, z = (a.z0+a.z1)/2
  b.block(x,a.y-0.106,z,a.x1-a.x0,0.212,a.z1-a.z0,0x8a8581,archPlasterMat())
  b.block(x,-2.327,a.z0-0.059,a.x1-a.x0+0.211,4.361,0.129,tiles,jrPbr().honedMarble)
  b.block(x,-1.279,z,a.x1-a.x0,0.095,a.z1-a.z0+0.074,0xede8dd,archPlasterMat())
  b.block(x,-0.684,a.z1-0.046,a.x1-a.x0,1.338,0.106,tiles,jrPbr().honedMarble)
  b.block(lower.from.x,-1.336,(a.z1+lower.from.z)/2,lower.w*2+0.081,0.161,lower.length,0xeee8df,archPlasterMat())
  b.block(lower.from.x,-2.309,lower.from.z-0.028,lower.w*2+0.09,2.068,0.138,0xf6f1e8,jrPbr().honedMarble)
  b.block(a.x0-0.062,(a.y-1.28)/2,z,0.123,-1.28-a.y,a.z1-a.z0,tiles,jrPbr().honedMarble)
  b.block(a.x1+0.066,(a.y-1.28)/2,z,0.135,-1.28-a.y,a.z1-a.z0,tiles,jrPbr().honedMarble)
  for (const side of [-1,1]) {
    b.block(lower.to.x+side*(lower.w+0.057),-3.668,(a.z1+lower.from.z)/2,0.106,4.783,lower.length+0.01,tiles,jrPbr().honedMarble)
    b.block(upper.to.x+side*(upper.w+0.052),-1.434,(a.z1+upper.to.z)/2,0.094,2.87,upper.length+0.038,tiles,jrPbr().honedMarble)
    b.block(upper.to.x+side*(upper.w+0.053),-3.695,(a.z1+lower.from.z)/2,0.095,1.672,lower.length,tiles,jrPbr().honedMarble)
    b.pipe(upper.to.x+side*(upper.w-0.025),a.y+0.766,a.z1,upper.to.x+side*(upper.w-0.025),
      0.766,upper.to.z,0.048,brass,steel)
    for(const dy of [0.715,0.974]) b.pipe(x+side*2.553,a.y+dy,a.z0+0.103,x+side*2.553,a.y+dy,a.z1,0.055,brass,steel)
    downlight(b,x+side*1.305,-1.329,z,0.175)
  }
  for(const dy of [0.715,0.974]) b.pipe(x-2.553,a.y+dy,a.z0+0.103,x+2.553,a.y+dy,a.z0+0.103,0.055,brass,steel)
  b.block(upper.to.x,1.614,upper.from.z-0.033,upper.w*2+0.123,3.263,0.096,tiles,jrPbr().honedMarble)
  b.block(upper.to.x,2.855,(a.z1+upper.to.z)/2,2.525,0.162,upper.length,0xece7df,archPlasterMat())
  b.block(upper.to.x,3.475,(a.z1+upper.to.z)/2,2.762,1.131,upper.length-0.028,tiles,jrPbr().honedMarble)
  for (const v of [0.8,3.6,6.4,8.6]) downlight(b,upper.to.x,2.771,a.z1+v,0.184)
  for (const [y,xx,zz,title,sub] of [
    [2.644,upper.to.x,upper.to.z,'クロスト 地下街','B1  CROST Osaka'],
    [a.y+1.873,lower.to.x,a.z0+0.034,'JR 大阪駅  南口  →','JR South Gate   1F'],
    [a.y+1.873,upper.to.x,a.z0+0.034,'←  クロスト','CROST Osaka   B1'],
  ] as const) {
    b.block(xx,y,zz,2.05,0.497,0.067,ink,steel)
    b.stamp(plaque(title,sub,'#28282a','#fff5e8',582,128),xx,y,zz+0.045,1.991,0.441)
  }
  warning(b,upper,true)
  warning(b,lower,false)
}

function metro(b: Shop) {
  const r=southMetro
  const rot=Math.atan2(r.dx,r.dz)
  const stair=b.at({...r.to,yaw:rot})
  const mid = -r.length/2
  for (const t of [-1,1]) {
    stair.block(t*(r.w+0.167),-0.995,mid,0.308,1.993,r.length+0.928,tiles,jrPbr().honedMarble)
    stair.block(t*(r.w+0.096),-1.735,mid,0.294,0.044,r.length+0.785,0xd0ccc4,archPlasterMat())
    stair.block(t*(r.w+0.085),-1.741,mid,0.257,0.056,r.length+0.747,0xfff3d3,glow)
    stair.block(t*(r.w-0.589),3.789,0.45,0.052,0.59,0.052,ink,steel)
  }
  stair.block(0,-0.946,-r.length-0.674,2*r.w+0.677,1.878,0.235,tiles,jrPbr().honedMarble)
  stair.block(0,-0.976,0.229,2*r.w+0.651,1.938,0.375,tiles,jrPbr().honedMarble)
  stair.block(0,3.108,0.46,r.w*2-0.024,0.849,0.167,ink,steel)
  stair.wall(0,3.108,0.557,r.w*2-0.122,0.787,0,umedaFaceMaterial({
    jp:'地下鉄御堂筋線 梅田駅・クロスト', en:'Subway Midosuji Line / CROST', badges:['M16'], icons:['stairs'], arrow:'up', floor:'B1',
  },r.w*2-0.122,0.787,'umedaTransit','South Gate to east subway passage'))
  stair.wall(0,3.108,0.361,r.w*2-0.122,0.787,Math.PI,umedaFaceMaterial({
    jp:'南口・御堂筋口', en:'South Gate / Midosuji Gate', badges:['JR'], arrow:'up', floor:'1F',
  },r.w*2-0.122,0.787,'jrExit','Westbound from Metro to South Gate'))
  warning(b,r,true)
  warning(b,r,false)
}

export function southPassageArt(scene: Scene) {
  const root = new Group()
  root.name = 'JR South Gate windows and CROST stairs'
  scene.add(root)
  const shop = new Shop(root)
  windows(shop)
  returns(shop)
  metro(shop)
  const detail = shop.compile()
  return (p:Pos) => {
    const distance = Math.hypot(p.x-83, p.z-49)
    root.visible = p.y >= -9 && p.y <= 8 && distance < 132
    detail.visible = distance < 69
  }
}
