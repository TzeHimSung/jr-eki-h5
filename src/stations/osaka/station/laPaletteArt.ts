import * as T from 'three'
import { canvas, contact, glow, label, random, steel } from '../../../core/art.ts'
import type { Point, Pos } from '../../../core/world.ts'
import {
  Shop, downlight, glaze, pi, plaque, print, side, terminal, wood,
} from '../districts/interiors/interiorArt.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import {
  paletteBays, paletteBounds, paletteCases, paletteEntry, paletteIsland, paletteOutline,
  palettePiers, paletteRental, paletteShell, paletteShelves, paletteSplay, paletteStaff,
  paletteTill, paletteWalls, paletteWindows, type PaletteFixture,
} from './laPaletteLayout.ts'

const { x0,x1,z0,z1 }=paletteBounds
const { h,floor }=paletteShell
const ink=0x292632, tin=0xbebaba, brass=0xb6996c, maple=0xe1ba90
const paper=0xfffcf4, light=0xfff0ce, cocoa=0x604838, white='#fffdf5', text='#432f2d'

function slab(ring:Point[]) {
  const shape=new T.Shape(ring.map(([x,z])=>new T.Vector2(
    T.MathUtils.clamp(x,x0+0.004,x1-0.004),T.MathUtils.clamp(z,z0+0.004,z1-0.004))))
  return new T.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).rotateX(side)
}

function planks() {
  const map=canvas(512,512,c=>{
    const rng=random(2841)
    c.fillStyle='#b39776'
    c.fillRect(0,0,512,512)
    for (let x=0;x<512;x+=64) {
      for (let z=-rng()*256;z<512;z+=256) {
        c.fillStyle=['#e2c097','#f1daba','#e8caaa','#ebd5b6','#ecd2b5'][Math.floor(5*rng())]
        c.fillRect(x,z,63,255)
        for (let k=0;k<57;k++) {
          c.strokeStyle=k%3?'#975a2220':'#fff8d948'
          c.beginPath()
          for (let j=0;j<=32;j++) c.lineTo(x+3+k+Math.sin(j*0.28+k*0.11)+rng(),z+j*8)
          c.stroke()
        }
      }
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(0.64,0.384)
  const base=jrPbr().architecturalWood
  return new T.MeshStandardMaterial({
    map,
    normalMap:base.normalMap,
    roughnessMap:base.roughnessMap,
    aoMap:base.aoMap,
    metalnessMap:base.metalnessMap,
    roughness:0.44,
    metalness:0.02,
    side:T.FrontSide,
  })
}

function shell(b:Shop) {
  const deck=slab(paletteOutline)
  const plaster=archPlasterMat()
  const granite=jrPbr().flamedGranite
  const painted=jrPbr().paintedSteel
  b.block(0,floor,0,1,0.019,1,0xffffff,planks(),0,0,0,deck)
  b.block(0,h,0,1,0.16,1,paper,plaster,0,0,0,deck)
  const bevel=slab(paletteSplay)
  b.block(0,h-0.004,0,1,h-0.011,1,0xeae6dc,plaster,0,0,0,bevel)
  // Do not inset the joints at the splay or at the two rear corners.
  for (const r of [...paletteWalls,...palettePiers]) {
    const left=Math.max(x0+0.006,r.x0), right=Math.min(x1-0.006,r.x1)
    const top=Math.max(z0+0.024,r.z0), bottom=Math.min(z1-0.006,r.z1)
    const x=(left+right)/2, z=(top+bottom)/2, w=right-left,d=bottom-top
    b.block(x,h/2,z,w,h-0.012,d,0xeae6dc,plaster)
    if (r.z0!==z0) continue
    b.block(x,0.56,z0+0.02,w,1.084,0.021,0x585664,granite)
    for (let j=0;j<3;j++) b.block(x,0.265+j*0.316,z0+0.011,w-0.003,0.307,0.013,0x8c8a8e,granite)
    b.block(x,1.052,z0+0.016,w-0.002,0.041,0.027,ink,steel)
    for (const u of [-1,1])
      b.block(x+u*(w/2-0.021),2.036,z0+0.03,0.032,4.012,0.046,tin,steel)
  }
  for (const r of paletteWindows) {
    b.block(r.x,1.568,r.z,r.w-0.039,3.086,0.022,ARCH_GLASS_COLOR,archGlass())
    b.block(r.x,3.536,r.z,r.w,1.001,r.d-0.036,paper,plaster)
    for (let i=0;i<=4;i++) b.block(r.x+(i-2)*(r.w-0.049)/4,1.56,r.z,0.049,3.064,0.095,ink,steel)
    for (const y of [0.117,3.017]) b.block(r.x,y,r.z,r.w,0.183,0.117,ink,steel)
    b.block(r.x,3.158,r.z,r.w,0.044,0.198,brass,steel)
  }
  for (const z of [42.49,45.067,47.57]) {
    b.block(24.05,3.986,z,25.9,0.052,0.068,tin,steel)
    for (let i=0;i<15;i++) {
      const x=11.54+i*1.788
      b.pipe(x,3.979,z,x,3.77,z,0.023,tin,steel)
      downlight(b,x,3.758,z,0.157)
    }
  }
  for (const x of [14.32,21.67,29.12,35.54]) {
    b.block(x,3.992,43.83,0.94,0.048,0.833,0x9c968b,painted)
    b.block(x,3.96,43.83,0.663,0.047,0.589,paper,painted)
    for (let i=-4;i<=4;i++) b.block(x+0.097*i,3.921,43.83,0.061,0.035,0.77,paper,painted)
  }
}

const nameplate=print(646,179,(c,w,h)=>{
  const metal=c.createLinearGradient(0,0,w,30)
  for (const [i,col] of ['#94989d','#e2e1dc','#b6b7ba','#e7e6e4','#9ca1aa'].entries())
    metal.addColorStop(i/4,col)
  c.fillStyle=metal
  c.fillRect(0,0,w,h)
  c.textAlign='center'
  c.textBaseline='middle'
  c.font='bold 134px Georgia,serif'
  c.shadowColor='#74c7ff'
  c.shadowBlur=18
  c.strokeStyle='#f9fcff'
  c.lineWidth=9
  c.strokeText('La Palette',w/2,h*0.539,w-59)
  c.fillStyle='#191d2b'
  c.fillText('La Palette',w/2,h*0.52,w-59)
})
const exit=plaque('非常口','EXIT','#228e64',white,147,78)
function portals(b:Shop) {
  for (const bay of paletteBays) {
    const f=b.at(bay)
    f.block(0,3.641,-0.172,bay.w,0.774,0.327,paper,glaze)
    for (let i=-24;i<=24;i++) f.block(i*bay.w/50,3.641,0.009,0.032,0.718,0.052,0xf0e6d5,archPlasterMat())
    for (const y of [3.277,3.973]) f.block(0,y,0.038,bay.w,0.031,0.026,light,glow)
    f.block(0,0.029,0.332,bay.w,0.007,0.046,brass,steel)
    for (const s of [-1,1]) {
      f.block(s*0.817,3.581,0.197,0.014,0.874,0.014,tin,steel)
      downlight(f,s*1.832,3.975,0.147,0.164)
      f.block(s*(bay.w/2-0.004),1.63,-0.079,0.008,3.229,0.693,paper,glaze)
    }
    f.block(0,2.826,0.197,2.442,0.682,0.075,tin,steel)
    f.stamp(nameplate,0,2.826,0.237,2.431,0.671)
    f.block(0,3.149,-0.259,0.417,0.226,0.071,paper,glow)
    f.stamp(exit,0,3.149,-0.299,0.402,0.211,pi)
  }
}

// Each design goes into the room's shared print atlas once. The motifs
// and stitched toys are original, not character merchandise or pack art.
type Style = 'paper' | 'sweet' | 'bag' | 'beauty' | 'gift' | 'pouch'
function goods(kind:Style,jp:string,en:string,color:string,accent:string) {
  const face=print(98,128,(c,w,h)=>{
    c.fillStyle=color
    c.fillRect(0,0,w,h)
    c.fillStyle=accent
    if (kind==='sweet') {
      c.beginPath()
      c.arc(49,65,35,0,2*pi)
      c.fill()
      c.fillStyle='#925133'
      for (let i=0;i<11;i++) {
        c.beginPath()
        c.arc(49+25*Math.cos(i*2*pi/11),65+25*Math.sin(i*2*pi/11),2.8,0,2*pi)
        c.fill()
      }
      label(c,jp,49,66,19,text,740,'center',51)
      label(c,en,49,111,13,white,800,'center',89)
      for (let i=0;i<10;i++) c.fillRect(i*10,3,6,5)
    } else if (kind==='beauty') {
      c.fillRect(4,9,w-8,46)
      label(c,en,49,34,21,text,770,'center',76)
      label(c,jp,49,92,18,white,700,'center',85)
      c.fillStyle=white
      c.fillRect(19,109,60,3)
    } else if (kind==='pouch') {
      c.fillStyle=accent
      c.fillRect(2,9,w-4,4)
      c.fillRect(73,13,7,15)
      c.fillRect(0,h-17,w,17)
      c.textAlign='center'
      c.textBaseline='middle'
      c.font='bold 73px Georgia,serif'
      c.fillText(en,49,67)
    } else {
      for (let i=0;i<5;i++) for (let j=0;j<5;j++) {
        const x=i*26+(j%2)*13,y=j*28+6
        c.fillStyle=accent
        if (kind==='paper') {
          c.fillRect(x-7,y-4,13,7)
          c.fillRect(x+13,y+6,4,4)
          continue
        }
        for (let k=0;k<5;k++) {
          const a=2*pi*k/5
          c.beginPath()
          c.ellipse(x+5*Math.cos(a),y+5*Math.sin(a),4,2.4,a,0,2*pi)
          c.fill()
        }
        c.fillStyle='#f9ce63'
        c.beginPath()
        c.arc(x,y,2.8,0,2*pi)
        c.fill()
      }
      if (kind==='gift') {
        c.fillStyle=white
        c.fillRect(36,0,26,h)
        c.fillStyle='#c33f4d'
        c.fillRect(0,96,w,4)
        for (const [i,ch] of [...jp].entries()) label(c,ch,49,13+i*19,17,text,630,'center')
      } else {
        const v=kind==='bag'?86:29
        c.fillStyle=white
        c.fillRect(17,v,64,21)
        label(c,en,49,v+11,13,text,780,'center',58)
        if (kind==='paper') {
          c.fillStyle='#f8eacb'
          for (let j=0;j<9;j++) c.fillRect(1,7+j*14,8,5)
        }
      }
    }
  })
  return {kind,face,color}
}
type Item = ReturnType<typeof goods>
const snacks=[
  goods('sweet','抹茶','MATCHA','#88ad58','#ffe4a6'),goods('sweet','いちご','BERRY','#de5970','#ffc09a'),
  goods('sweet','はちみつ','HONEY','#df9135','#ffde92'),goods('sweet','ショコラ','COCOA','#784341','#fbb66f'),
]
const gifts=[
  goods('gift','さくら','#01','#96293e','#ffd8c8'),goods('gift','花だより','#02','#373459','#d8a0b7'),
  goods('gift','おくり物','#03','#c19b64','#fff4d9'),
]
const stationery=[
  goods('paper','文具','NOTE','#266978','#b8e3cf'),goods('paper','文具','MEMO','#be667f','#ffe0ba'),
  goods('paper','文具','LETTER','#d5ad70','#753858'),
]
const totes=[
  goods('bag','バッグ','TOTE','#e1c29f','#6b4136'),goods('bag','ポーチ','POUCH','#763e5a','#e6ab93'),
  goods('bag','バッグ','TOTE','#2b5060','#b5d8b6'),
]
const pouches=[
  goods('pouch','ポーチ','R','#e9d8bd','#57392c'),goods('pouch','ポーチ','S','#dcd6cf','#252938'),
  goods('pouch','ポーチ','Y','#c6d8cc','#253f43'),goods('pouch','ポーチ','A','#f6d6cc','#88443b'),
]
const makeup=[
  goods('beauty','化粧水','MIST','#219a9b','#d0f7eb'),goods('beauty','リップ','TINT','#ce5781','#ffe7dd'),
  goods('beauty','マスカラ','LASH','#7a3886','#f2cdea'),
]
const tag=print(82,35,(c,w,h)=>{
  c.fillStyle=white
  c.fillRect(0,0,w,h)
  label(c,'税込',17,18,13,text,680,'center')
  c.fillStyle=text
  for (let i=0;i<13;i++) c.fillRect(35+i*3,6,i%3?1:2,23)
})
const handle=new T.TorusGeometry(0.46,0.063,3,8,pi)
function item(f:Shop,x:number,y:number,z:number,w:number,h:number,p:Item) {
  const bag=p.kind==='bag', narrow=p.kind==='beauty'
  const height=h*(bag?0.758:narrow?0.846:p.kind==='pouch'?0.682:1), width=w*(narrow?0.69:1)
  f.block(x,y+height/2,z-0.061,width,height,0.122,p.color,glaze)
  f.stamp(p.face,x,y+height*0.5,z+0.001,width*0.969,height*0.984)
  if (bag) f.block(x,y+height,z-0.061,w*0.57,h*0.451,w*0.85,cocoa,wood,0,0,0,handle)
  if (narrow) f.block(x,y+height+h*0.074,z-0.061,width*0.67,h*0.148,0.086,brass,steel)
}
const stitch=new T.SphereGeometry(0.5,8,5)
function plush(f:Shop,x:number,y:number,z:number,color:number) {
  const toy=f.at({x,z:z-0.148,yaw:x>0?-0.15:0.15})
  const part=(x:number,v:number,z:number,w:number,h:number,d:number,c:number)=>
    toy.block(x,y+v,z,w,h,d,c,undefined,0,0,0,stitch)
  part(0,0.125,0,0.239,0.252,0.207,color)
  part(0,0.11,0.079,0.155,0.149,0.081,paper)
  for (const s of [-1,1]) {
    part(s*0.081,0.222,-0.008,0.067,0.077,0.049,color)
    part(s*0.065,0.039,0.061,0.066,0.068,0.097,paper)
    part(s*0.045,0.151,0.106,0.021,0.022,0.024,ink)
  }
  part(0,0.125,0.119,0.034,0.022,0.014,cocoa)
}

// Wall bays have light rails and drawers. Free-standing displays have a
// common centre spine and stock facing both aisles (including the windows).
function rack(b:Shop,r:PaletteFixture,yaw:number,sets:Item[][],double=false) {
  const f=b.at({...r,yaw})
  const w=Math.max(r.w,r.d), d=Math.min(r.w,r.d)
  const n=Math.max(1,Math.round(w/1.143)),span=(w-0.033)/n
  const rows=r.h>2?5:r.h>1.72?4:3
  const pitch=(r.h-0.45)/rows
  f.block(0,0.175,0,w-0.033,0.295,d-0.031,maple,wood)
  f.block(0,0.074,0,w-0.057,0.095,d-0.029,cocoa,wood)
  f.block(0,(r.h+0.28)/2,double?0:-d/2+0.022,w-0.043,r.h-0.32,0.033,paper,archPlasterMat())
  for (let i=0;i<=n;i++) f.block((i-n/2)*span,r.h/2+0.15,0,0.023,r.h-0.3,d-0.022,tin,steel)
  for (let j=0;j<=rows;j++) f.block(0,0.324+j*pitch,0,w-0.016,0.042,d-0.006,maple,wood)
  for (const turn of double?[0,pi]:[0]) {
    const g=f.at({x:0,z:0,yaw:turn}), z=d/2
    for (let j=1;j<=rows;j++) g.block(0,0.295+j*pitch,z-0.074,w-0.045,0.014,0.035,light,glow)
    for (let i=0;i<n;i++) {
      const x=(i-(n-1)/2)*span
      const stock=sets[i%sets.length]
      g.block(x,0.206,z-0.014,span-0.022,0.179,0.014,stock===snacks?0x993f36:0xc59560,wood)
      g.block(x,0.246,z-0.003,0.108,0.014,0.009,tin,steel)
      for (let j=0;j<rows;j++) {
        const y=0.345+j*pitch
        const toys=!double && j===rows-1 && i%3===0
        const row=stock===totes && j%2===1?pouches:stock
        const count=Math.floor((span-0.044)/(toys?0.266:stock===totes?0.222:0.172))
        const step=(span-0.051)/count
        for (let k=0;k<count;k++) {
          const u=x+(k-(count-1)/2)*step
          if (toys) plush(g,u,y,z,[0xc38d71,0xa19aad,0x94b8b1][(i+k)%3])
          else item(g,u,y,z-0.033-(k%3===1?0.051:0),step*0.927,pitch*(0.585+0.061*((k+i)%3)),
            row[(j+Math.floor(k/2)+i)%row.length])
          if (k%2===0) g.stamp(tag,u,y-0.021,z-0.001,0.088,0.037)
        }
      }
    }
  }
}

function shelves(b:Shop) {
  const cases=paletteCases
  rack(b,cases.west,side,[stationery,totes,snacks])
  rack(b,cases.east,-side,[makeup,stationery,totes])
  rack(b,cases.left,pi,[snacks,gifts,stationery])
  rack(b,cases.right,pi,[makeup,stationery,totes,gifts,snacks])
  rack(b,cases.windows[0],0,[totes,stationery],true)
  rack(b,cases.windows[1],0,[makeup,gifts],true)
  const sets=[stationery,totes,gifts,stationery,snacks,makeup,totes,makeup]
  for (const [i,r] of paletteShelves.entries()) {
    contact(b,r.x,floor-0.018,r.z,r.w+0.46,r.d+0.46)
    rack(b,r,r.w>r.d?pi:side,[sets[i],sets[(i+1)%sets.length]],true)
  }
  const names=['文具','バッグ','ギフト','ポーチ','アクセサリー','コスメ']
  for (const [i,jp] of names.entries()) {
    const x=12.36+i*4.574
    if (x>paletteTill.x0 && x<paletteTill.x1) continue
    b.stamp(plaque(jp,'',white,text,190,64),x,2.693,cases.right.z1-0.004,1.012,0.341,pi)
  }
}

function roundDisplay(b:Shop) {
  const r=paletteIsland, f=b.at({...r,yaw:0})
  const circle=new T.CylinderGeometry(0.5,0.5,1,r.sides)
  const diameter=r.radius*2
  contact(f,0,floor-0.018,0,diameter+0.63,diameter+0.63)
  f.block(0,0.079,0,diameter-0.071,0.106,diameter-0.071,cocoa,wood,0,0,0,circle)
  f.block(0,0.26,0,diameter-0.018,0.263,diameter-0.018,maple,wood,0,0,0,circle)
  f.round(0,1.158,0,0.912,1.602,paper,archPlasterMat())
  f.round(0,r.h-0.119,0,1.369,0.238,cocoa,wood)
  for (const y of [1.945,r.h-0.018]) f.round(0,y,0,1.382,0.024,brass,steel)
  const petals=print(121,82,(c,w,h)=>{
    c.strokeStyle='#f0d6b5'
    c.lineWidth=3
    for (let k=0;k<6;k++) {
      const a=k*pi/3
      c.beginPath()
      c.ellipse(w/2+18*Math.cos(a),h/2+18*Math.sin(a),15,7,a,0,2*pi)
      c.stroke()
    }
  })
  for (let i=0;i<8;i++) {
    const a=(i+0.5)*pi/4
    const u=f.at({x:0,z:0,yaw:a})
    u.block(0,1.142,0.666,0.022,1.596,0.026,cocoa,steel)
    u.block(0,1.923,0.562,0.026,0.028,0.223,cocoa,steel)
    u.stamp(petals,0,2.05,0.691,0.227,0.151)
  }
  for (let j=0;j<4;j++) {
    const y=0.432+j*0.376, w=diameter-j*0.061
    f.block(0,y-0.026,0,w,0.052,w,maple,wood,0,0,0,circle)
    const items=[snacks,gifts,snacks,gifts][j]
    const n=j===3?24:28
    for (let i=0;i<n;i++) {
      const a=i*2*pi/n, u=f.at({x:0,z:0,yaw:a})
      const front=w/2-0.029
      item(u,0,y,front,2*(front-0.131)*Math.sin(pi/n),0.221+(i%3)*0.022,items[Math.floor(i/2)%items.length])
      u.stamp(tag,0,y-0.027,w/2+0.002,0.084,0.035)
    }
  }
}

const stripe=print(185,219,(c,w,h)=>{
  c.fillStyle=white
  c.fillRect(0,0,w,h)
  c.fillStyle='#f4d332'
  for (let x=0;x<w;x+=34) c.fillRect(x,0,17,h)
  c.fillStyle=white
  c.beginPath()
  c.arc(w/2,h/2,52,0,2*pi)
  c.fill()
  c.strokeStyle=text
  c.lineWidth=3
  c.stroke()
  label(c,'La',w/2,93,23,text,720,'center')
  label(c,'Palette',w/2,118,23,text,720,'center',88)
})
function sideDisplays(b:Shop) {
  const {basket,market,bags,beauty}=paletteEntry
  for (const r of [market,beauty,paletteRental.cosmetics]) {
    const yellow=r===market, purple=r===paletteRental.cosmetics
    const f=b.at({...r,yaw:purple?0:pi})
    const color=yellow?0xffd935:purple?0xb135ac:0xf4acbd
    const w=r.w-0.021,z=r.d/2-0.012
    f.block(0,0.398,0,w,0.744,2*z,paper,glaze)
    f.block(0,0.053,0,w+0.012,0.054,2*z+0.011,color,glaze)
    f.block(0,(0.77+r.h)/2,-z+0.024,w-0.006,r.h-0.77,0.048,paper,archPlasterMat())
    if (yellow) {
      f.stamp(stripe,0,0.391,z+0.002,w-0.007,0.718)
      f.stamp(stripe,w/2+0.002,0.391,0,0.622,0.718,side)
    } else f.stamp(plaque('COSME','',purple?'#a62891':'#ec8ea7',white,167,53),0,0.394,z+0.002,w,0.167)
    const card=yellow?plaque('マルシェ','La Palette','#ffde28',text,204,74):
      plaque('コスメ','Cosmetics',purple?'#12888c':'#fadeda',purple?white:text,204,74)
    f.stamp(card,0,r.h-0.118,-z+0.051,w,0.209)
    const stock=yellow?snacks:makeup
    for (let j=0;j<3;j++) {
      const y=0.814+j*0.305
      f.block(0,y-0.022,0.024,w-0.012,0.044,2*z-0.048,color,glaze)
      for (let k=-1;k<=1;k++) {
        const p=stock[(j+k+1)%stock.length]
        item(f,k*w*0.301,y,z-0.032,w*0.278,0.21,p)
        if (!purple) item(f,k*w*0.301,y,z-0.237,w*0.278,0.243,p)
      }
      f.stamp(tag,0,y-0.023,z+0.001,0.097,0.041)
    }
    if (!purple) {
      f.stamp(card,0,r.h-0.118,-z-0.003,w,0.209,pi)
      f.stamp(stock[1].face,0,1.15,-z-0.003,w-0.094,0.569,pi)
    }
  }
  for (const r of [basket,bags]) {
    const f=b.at({...r,yaw:pi})
    const w=r.w-0.026,d=r.d-0.038,levels=r===basket?3:4
    for (const s of [-1,1]) for (const v of [-1,1])
      f.block(s*w/2,r.h/2+0.014,v*d/2,0.015,r.h-0.028,0.015,ink,steel)
    for (let j=0;j<levels;j++) {
      const y=0.136+j*0.357
      f.block(0,y-0.015,0,w,0.03,d,ink,steel)
      for (const s of [-1,1]) {
        f.block(0,y+0.117,s*d/2,w,0.011,0.012,ink,steel)
        f.block(s*w/2,y+0.117,0,0.012,0.011,d,ink,steel)
        for (let k=-4;k<=4;k++) f.block(s*w/2,y+0.057,k*d/10,0.006,0.118,0.007,ink,steel)
        for (const face of [0,pi])
          item(f.at({x:0,z:0,yaw:face}),s*w/4,y,d/2-0.011,w*0.474,0.232,totes[(j+(s<0?1:0))%3])
      }
      for (let k=-4;k<=4;k++) f.block(k*w/10,y+0.057,d/2,0.006,0.118,0.007,ink,steel)
    }
  }
}

function cashier(b:Shop) {
  const r=paletteTill,f=b.at({...r,yaw:pi}), z=r.d/2
  f.block(0,0.488,z-0.298,r.w-0.024,0.921,0.568,maple,wood)
  f.block(0,0.965,z-0.302,r.w,0.067,0.604,paper,glaze)
  f.block(0,0.092,z-0.289,r.w-0.046,0.107,0.568,brass,steel)
  for (const s of [-1,1]) {
    f.block(s*(r.w/2-0.074),0.51,-0.298,0.142,0.962,r.d-0.604,maple,wood)
    f.block(s*0.469,3.264,0.538,0.015,1.512,0.015,tin,steel)
  }
  const sign=plaque('レジ','Cashier',white,text,294,103)
  f.block(0,2.334,0.538,1.219,0.434,0.066,brass,steel)
  f.stamp(sign,0,2.334,0.576,1.18,0.406)
  f.stamp(sign,0,0.574,z-0.012,0.896,0.314)
  f.stamp(nameplate,0,1.986,-z+0.006,1.552,0.431)
  for (const s of paletteStaff) {
    terminal(f,r.x-s.x-0.273,1,0.507,plaque('お会計','La Palette','#523043',white,157,82))
    f.soft(0.403,1.018,0.522,0.295,0.04,0.197,0x597676,glaze)
  }
  for (let i=0;i<5;i++) {
    const x=(i-2)*0.144-1.121
    item(f,x,1,0.637,0.127,0.184,gifts[i%3])
  }
}

const wifiPanel=print(141,240,(c,w,h)=>{
  c.fillStyle='#302e2b'
  c.fillRect(0,0,w,h)
  label(c,'WiFiBOX',w/2,28,24,white,780,'center')
  c.strokeStyle=white
  c.lineWidth=8
  for (let i=0;i<4;i++) {
    c.beginPath()
    c.arc(w/2,105,5+i*15,pi*1.26,pi*1.74)
    c.stroke()
  }
  c.fillStyle=white
  c.fillRect(9,119,w-18,29)
  label(c,'Rental',w/2,133,20,text,700,'center')
  label(c,'無制限',w/2,178,26,white,750,'center')
  label(c,'Wi-Fi',w/2,212,31,white,780,'center')
})
const batteryPanel=print(151,288,(c,w,h)=>{
  c.fillStyle='#14a9c5'
  c.fillRect(0,0,w,h)
  c.fillStyle=white
  c.beginPath()
  c.arc(w/2,44,29,0,2*pi)
  c.fill()
  c.fillStyle='#14a9c5'
  c.beginPath()
  for (const [x,y] of [[71,22],[89,22],[80,38],[96,38],[68,69],[74,48],[61,48]]) c.lineTo(x,y)
  c.fill()
  label(c,'ChargeSPOT',w/2,91,19,white,770,'center',134)
  for (const [i,line] of ['スマホ充電','レンタル'].entries())
    for (const [j,ch] of [...line].entries())
      label(c,ch,95-i*39,131+j*30,27,!i && j>=3?'#ffe331':white,850,'center')
})
function rentals(b:Shop) {
  const {wifi,charge}=paletteRental
  const router=b.at({...wifi,yaw:0}), battery=b.at({...charge,yaw:0})
  const painted=jrPbr().paintedSteel
  router.block(0,0.472,0,0.468,0.839,0.421,0x322e2c,steel)
  router.stamp(wifiPanel,0,0.477,0.213,0.461,0.819)
  for (const s of [-1,1]) router.block(s*0.193,0.053,0,0.054,0.054,0.329,ink,painted)
  router.block(0,0.901,0,0.503,0.029,0.456,ink,steel)
  router.soft(0,1.17,0,0.372,0.51,0.369,0x121216,glaze)
  for (let i=0;i<5;i++) for (const s of [-1,1]) {
    const y=0.978+i*0.083
    router.block(s*0.082,y,0.187,0.136,0.05,0.012,0x06050b,painted)
    router.block(s*0.082,y+0.014,0.196,0.112,0.007,0.009,tin,steel)
  }
  router.stamp(plaque('WiFiBOX','','#151419',white,144,36),0,1.369,0.187,0.277,0.063)
  router.block(0,1.566,-0.104,0.423,0.297,0.044,ink,glaze,0,-0.212)
  const display=router.screen(182,108,6,(c,frame)=>{
    c.fillStyle='#102236'
    c.fillRect(0,0,182,108)
    label(c,'WiFiBOX',91,24,26,white,820,'center')
    for (const [i,s] of ['受取','返却'].entries()) {
      c.fillStyle=frame%2===i?'#1c95cc':'#255386'
      c.fillRect(6+i*88,48,81,53)
      label(c,s,46+i*88,74,22,white,700,'center')
    }
  })
  router.block(0,1.572,-0.08,0.391,0.239,1,0xffffff,display,0,-0.212,0,new T.PlaneGeometry())

  battery.block(0,0.566,0,0.48,0.832,0.447,0x15b4c9,glaze)
  battery.block(0,0.088,0,0.485,0.124,0.452,0xffe037,painted)
  battery.stamp(batteryPanel,0,0.563,0.225,0.476,0.829)
  battery.block(0,0.992,0,0.486,0.027,0.452,paper,glaze)
  battery.block(0,1.117,0,0.381,0.229,0.278,paper,glaze)
  battery.stamp(plaque('充電レンタル','ChargeSPOT','#156ea9',white,171,74),0,1.114,0.141,0.337,0.154)
  for (let i=-2;i<=2;i++) {
    battery.block(i*0.064,1.259,0.014,0.049,0.074,0.128,paper,glaze)
    battery.block(i*0.064,1.288,0.078,0.036,0.008,0.009,0x13b6c9,painted)
  }
  battery.block(0,1.408,-0.133,0.387,0.43,0.032,paper,painted)
  battery.stamp(plaque('スマホ充電','レンタル','#ffe442','#174070',155,126),0,1.46,-0.113,0.374,0.299)
}

export function laPaletteArt(scene:T.Scene) {
  const room=new T.Group()
  room.name='Central Court / La Palette'
  scene.add(room)
  const b=new Shop(room)
  shell(b)
  portals(b)
  shelves(b)
  sideDisplays(b)
  roundDisplay(b)
  cashier(b)
  rentals(b)
  const detail=b.compile()
  return (p:Pos,time:number)=>{
    const range=Math.hypot(p.x-(x0+x1)/2,p.z-(z0+z1)/2)
    room.visible=Math.abs(p.y)<12 && range<138
    if (!room.visible) return
    detail.visible=range<54
    if (detail.visible) for (const tick of b.ticks) tick(time)
  }
}
