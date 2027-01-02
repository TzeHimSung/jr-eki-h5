import * as T from 'three'
import { canvas, contact, glow, label, steel } from '../../../core/art.ts'
import type { Point, Pos } from '../../../core/world.ts'
import {
  Shop, downlight, glaze, pi, plaque, print, side, terminal, wood,
} from '../districts/interiors/interiorArt.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import {
  pharmacyBounds, pharmacyChamfer, pharmacyCounter, pharmacyEntrance, pharmacyIsland,
  pharmacyOutline, pharmacyRacks, pharmacyReturns, pharmacySeats, pharmacyShell, pharmacyStaff,
  pharmacyWalls, pharmacyWindow, prescriptionDoor, type PharmacyFixture,
} from './courtPharmacyLayout.ts'
import { automaticDoor } from './publicDoor.ts'

const { x0,x1,z0,z1 } = pharmacyBounds
const { h,floor,wall } = pharmacyShell
const silver = 0xb7bec1, ink = 0x292b32, cream = 0xfff9ec, oak = 0xe0bd95
const bronze = 0xb19b78, white = 0xfffdf7, light = 0xfffce9
const blue = '#183ca5', red = '#db1733', paper = '#fffef7'

function slab(ring:Point[]) {
  const profile=new T.Shape(ring.map(([x,z])=>new T.Vector2(
    T.MathUtils.clamp(x,x0+0.004,x1-0.004),T.MathUtils.clamp(z,z0+0.004,z1-0.004))))
  return new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false}).rotateX(side)
}

// Only the passage side has three projecting stone courses. Recess the
// backing on all four edges, clear of the north door's two light boxes.
function cladding(f:Shop,span:number) {
  const granite=jrPbr().flamedGranite
  f.block(0,0.518,0.073,span-0.029,1.012,0.019,0x585c66,granite)
  for(let i=0;i<3;i++) f.block(0,0.272+0.285*i,0.084,span-0.017,0.277,0.009,0x8c8c90,granite)
  f.block(0,1.014,0.083,span-0.012,0.042,0.018,ink,steel)
  f.block(0,3.127,0.084,span-0.012,0.034,0.018,silver,steel)
}

function roomShell(b:Shop) {
  const map=canvas(256,256,c=>{
    c.fillStyle='#cfc8bb'
    c.fillRect(0,0,256,256)
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) {
      c.fillStyle=i===j?'#fff8e9':'#f9f5ec'
      c.fillRect(i*128+1,j*128+1,127,127)
    }
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.repeat.set(0.92,0.92)
  const stoneBase=jrPbr().honedMarble
  const tile=new T.MeshStandardMaterial({
    map,
    normalMap:stoneBase.normalMap,
    roughnessMap:stoneBase.roughnessMap,
    aoMap:stoneBase.aoMap,
    metalnessMap:stoneBase.metalnessMap,
    roughness:0.32,
    metalness:0.04,
    side:T.FrontSide,
  })
  const porcelain=archPlasterMat()
  const painted=jrPbr().paintedSteel
  const deck=slab(pharmacyOutline)
  b.block(0,floor,0,1,0.02,1,white,tile,0,0,0,deck)
  b.block(0,h,0,1,0.16,1,cream,porcelain,0,0,0,deck)
  const bevel=slab(pharmacyChamfer)
  b.block(0,h-0.002,0,1,h-0.008,1,0xece5d7,porcelain,0,0,0,bevel)
  const [[x,z],[X,Z]]=pharmacyChamfer
  const corner=b.at({x:(x+X)/2,z:(z+Z)/2,yaw:Math.atan2(z-Z,X-x)+pi})
  cladding(corner.at({x:0,z:-0.078,yaw:0}),Math.hypot(X-x,Z-z)-0.086)
  for(const r of pharmacyWalls) {
    // Inset only the outside finish. Shortening both ends of a wall
    // would leave vertical slits beside the window frames and splay.
    const left=Math.max(x0+0.026,r.x-r.w/2), right=Math.min(x1-0.026,r.x+r.w/2)
    const top=Math.max(z0+0.026,r.z-r.d/2), bottom=Math.min(z1-0.026,r.z+r.d/2)
    b.block((left+right)/2,h/2,(top+bottom)/2,right-left,h-0.009,bottom-top,0xece5d7,porcelain)
    const lateral=r.d>r.w
    const yaw=lateral?(r.x<(x0+x1)/2?-side:side):(r.z<(z0+z1)/2?pi:0)
    cladding(b.at({...r,yaw}),lateral?r.d:r.w)
  }
  for(const x of [42.814,44.34,45.862]) {
    for(const z of [42.202,45.113,48.024,49.825]) downlight(b,x,3.993,z,0.195)
    for(const z of [43.604,46.586]) {
      b.block(x,3.976,z,0.273,0.071,2.143,silver,steel)
      b.block(x,3.937,z,0.217,0.014,2.089,light,glow)
    }
  }
  for(const z of [42.223,49.27]) {
    b.block(45.124,3.992,z,0.513,0.052,0.496,0x847f78,painted)
    for(let i=-3;i<=3;i++) b.block(45.124,3.96,z+i*0.065,0.487,0.018,0.037,cream,painted)
  }
}

const brand=print(774,90,(c,w,h)=>{
  c.fillStyle='#fff0cd'
  c.fillRect(0,0,w,h)
  c.fillStyle=red
  c.fillRect(143,17,47,48)
  c.fillStyle=paper
  c.fillRect(150,35,33,12)
  c.fillRect(160,25,12,32)
  label(c,'ココカラファイン薬局',419,46,49,blue,900,'center',427)
})
const vertical=(text:string,bg:string,fg:string)=>print(100,565,(c,w,h)=>{
  c.fillStyle=bg
  c.fillRect(0,0,w,h)
  const pitch=Math.min(77,(h-46)/text.length)
  for(const [i,s] of [...text].entries())
    label(c,s,w/2,h/2+(i-(text.length-1)/2)*pitch,pitch*0.955,fg,870,'center',w-9)
})
const prescription=vertical('処方せん',red,paper)
const insurance=print(115,560,(c,w,h)=>{
  c.fillStyle=paper
  c.fillRect(0,0,w,h)
  c.fillStyle='#fbb8c8'
  c.fillRect(8,24,w-16,102)
  for(const [i,s] of ['保険','薬局'].entries()) label(c,s,w/2,52+i*46,42,'#122248',830,'center')
  for(const [i,line] of ['全国どこの医療機関の','処方せんも受け付けます'].entries())
    for(const [j,s] of [...line].entries()) label(c,s,80-i*46,165+j*36,34,'#192749',740,'center')
})

// At the north portal the fixed pane sits inboard of the moving leaf.
// Neither the chair backs nor the safety stripe occupy the slider track.
function windowPanel(f:Shop,w:number,height:number,fixed:boolean) {
  const z=fixed?-0.067:0
  const painted=jrPbr().paintedSteel
  f.block(0,height/2,z,w-0.048,height-0.047,0.019,ARCH_GLASS_COLOR,archGlass())
  for(const s of [-1,1]) f.block(s*(w/2-0.024),height/2,z,0.048,height,0.053,silver,steel)
  for(const y of [0.072,height-0.035]) f.block(0,y,z,w,0.076,0.058,silver,steel)
  if(fixed) {
    f.block(0,1.035,z,w-0.089,0.047,0.024,0xe42447,painted)
    f.block(0,1.076,z,w-0.089,0.01,0.026,white,painted)
  }
}

function entrances(b:Shop) {
  const door=prescriptionDoor, pane=pharmacyWindow, east=pharmacyEntrance
  const w=door.width+pane.w, u=-pane.w/2
  const n=b.at(door)
  const glass=n.at({x:door.x-pane.x,z:0,yaw:0})
  windowPanel(glass,pane.w,door.height,true)
  glass.block(-0.03,door.height+0.07,-0.009,pane.w-0.06,0.14,0.153,silver,steel)
  const header=door.height+0.141
  n.block(u,(h+header)/2,0,w,h-header,0.162,0xe8dfce,glaze)
  n.block(u,2.847,0.012,w,0.534,0.148,0xd7ba84,steel)
  n.block(u,2.614,0.064,w-0.036,0.031,0.049,light,glow)
  for(const [x,mark] of [[door.width/2+0.237,prescription],[-door.width/2-pane.w-0.241,insurance]] as const) {
    n.block(x,1.355,0.072,0.468,2.651,0.046,silver,steel)
    n.stamp(mark,x,1.358,0.101,0.421,2.556)
  }

  const p=b.at(east)
  const span=east.width+pharmacyReturns[0].d*2
  p.block(0,(h+east.height)/2,0,span,h-east.height,0.164,0xe8dfce,glaze)
  p.block(0,east.height+0.069,0,span,0.14,0.183,silver,steel)
  p.block(0,2.887,0,span,0.499,0.179,bronze,steel)
  p.stamp(brand,0,2.887,0.097,span-0.074,0.443)
  const mat=jrPbr().matteRubber
  p.block(0,0.031,0,east.width,0.009,wall-0.018,ink,mat)
  for(let i=-7;i<=7;i++) p.block(i*0.154,0.036,0,0.146,0.004,wall-0.03,0x454557,mat)
  const name=vertical('ココカラファイン',paper,blue)
  for(const r of pharmacyReturns) {
    const f=b.at({...r,yaw:east.yaw}), s=Math.sign(east.z-r.z)
    const x=s*(r.d/2-0.247)
    windowPanel(f,r.d,east.height,false)
    f.block(x,1.277,0.003,0.385,2.389,0.147,white,glow)
    f.stamp(s>0?name:prescription,x,1.351,0.084,0.378,s>0?2.076:1.021)
    f.stamp(plaque('日用品','Daily essentials',paper,blue,124,88),x,1.518,-0.076,0.366,0.252,pi)
  }
}

function waitingRoom(b:Shop) {
  for(const s of pharmacySeats) {
    const f=b.at(s)
    for(const d of [-1,1]) {
      for(const z of [-0.222,0.227]) contact(f,d*0.231,floor-0.018,z,0.164,0.152)
      f.pipe(d*0.234,floor,0.227,d*0.207,0.416,0.178,0.024,silver,steel)
      f.pipe(d*0.232,floor,-0.222,d*0.208,0.681,-0.204,0.026,silver,steel)
      f.pipe(d*0.208,0.414,-0.208,d*0.208,0.414,0.184,0.026,silver,steel)
    }
    f.soft(0,s.height-0.028,0.009,0.489,0.056,0.444,0x69717a,glaze)
    f.soft(0,0.692,-0.214,0.482,0.348,0.041,0x979d9c,glaze,0,-0.145)
  }
  const r=pharmacyCounter, f=b.at({...r,yaw:pi})
  const front=r.d/2, back=-front
  f.block(0,0.498,front-0.287,r.w-0.043,0.93,0.533,oak,wood)
  f.block(0,0.985,front-0.283,r.w,0.062,0.563,white,glaze)
  f.block(0,0.081,front-0.293,r.w-0.046,0.102,0.532,bronze,steel)
  f.block(0,0.929,front-0.024,r.w-0.063,0.022,0.021,light,glow)
  for(const s of [-1,1]) {
    f.block(s*(r.w/2-0.053),0.495,-0.1,0.094,0.932,1.389,oak,wood)
    f.block(s*(r.w/2-0.053),0.986,-0.164,0.105,0.064,0.853,cream,glaze)
  }
  // Medicine drawers face staff. The plain timber return toward the
  // sales floor closes the back of both workstations.
  const plaster=archPlasterMat()
  const painted=jrPbr().paintedSteel
  f.block(0,1.092,back+0.124,r.w-0.006,2.126,0.24,oak,wood)
  f.block(0,1.02,back+0.259,r.w-0.04,1.971,0.044,0xd5cdc1,plaster)
  for(let i=0;i<7;i++) for(let j=0;j<7;j++) {
    const x=(i-3)*0.278,y=0.185+j*0.273
    f.block(x,y,back+0.302,0.271,0.262,0.069,cream,painted)
    f.block(x,y+0.055,back+0.346,0.103,0.016,0.026,silver,steel)
    f.block(x,y-0.031,back+0.339,0.128,0.047,0.006,[0x94bbd0,0xe3a6b1,0xdac079][j%3],painted)
  }
  f.block(0,2.112,0,r.w,0.09,r.d-0.017,0xbc8455,wood)
  for(let i=0;i<4;i++) f.block(0,2.203+i*0.11,0.196,r.w,0.048,0.073,oak,wood)
  for(const s of [-1,1]) f.block(s*(r.w/2-0.038),2.354,0.196,0.051,0.402,0.081,bronze,steel)
  for(const [i,worker] of pharmacyStaff.entries()) {
    const x=r.x-worker.x
    const jp=i?'お会計':'処方せん受付', en=i?'Cashier':'Prescriptions', zh=i?'收银':'处方受理'
    const mark=plaque(jp,en+'   '+zh,paper,'#533524',237,79)
    f.block(x,2.329,front-0.054,0.948,0.316,0.089,white,glow)
    f.stamp(mark,x,2.329,front-0.004,0.941,0.301)
    for(const u of [-0.302,0.302]) f.block(x+u,3.228,front-0.054,0.013,1.566,0.013,silver,steel)
    downlight(f,x,2.066,0.229,0.152)
    f.block(x,0.518,front-0.014,0.854,0.621,0.021,cream,glaze)
    f.stamp(mark,x,0.52,front+0.002,0.793,0.273)
    if(i) {
      terminal(f,x-0.114,1.016,0.524,plaque('お会計','Cashier','#143992',paper,136,76))
    } else {
      f.soft(x-0.034,1.035,0.672,0.303,0.033,0.205,0x5ea6d7,glaze)
      f.block(x-0.034,1.054,0.673,0.27,0.012,0.177,0x3676b2,painted)
      f.block(x+0.272,1.134,0.403,0.213,0.228,0.093,white,glaze)
      f.stamp(plaque('お薬手帳','Medication record',paper,blue,132,113),x+0.272,1.139,0.455,0.205,0.178)
    }
  }
  f.block(0,1.358,0.548,0.026,0.686,0.532,ARCH_GLASS_COLOR,archGlass())
  f.block(0,1.358,0.811,0.026,0.697,0.021,silver,steel)
  f.stamp(plaque('処方せん受付 →','Prescriptions',paper,red,253,78),0,1.49,back-0.004,1.056,0.319,pi)
}

// A small collection of original carton and bottle prints. Reuse each
// print across the wall cases, the curved shelves and the wire bins.
function pack(jp:string,en:string,color:string,bottle=false) {
  const face=print(89,114,(c,w,h)=>{
    c.fillStyle=color
    c.fillRect(0,0,w,h)
    c.fillStyle=paper
    if(bottle) {
      c.fillRect(3,19,w-6,66)
      c.fillRect(14,8,w-28,4)
    } else if(jp.length===3) {
      c.beginPath()
      c.arc(w/2,h*0.46,39,0,2*pi)
      c.fill()
    } else {
      c.fillRect(4,6,w-8,81)
      c.fillStyle=color
      c.fillRect(10,11,w-20,9)
    }
    label(c,jp,w/2,42,24,'#1f334d',880,'center',w-12)
    label(c,en,w/2,67,14,'#526673',720,'center',w-14)
    c.fillStyle=paper
    c.fillRect(7,96,w-14,3)
    c.fillRect(17,104,w-34,2)
  })
  return {color,bottle,face,sale:plaque(jp,'SALE','#ffdc47','#be1a23',136,57)}
}
type Item = ReturnType<typeof pack>
const hygiene=[pack('マスク','MASK','#388bb4'),pack('脱脂綿','COTTON','#e196b1'),pack('絆創膏','CARE','#266495')]
const everyday=[pack('石けん','SOAP','#66a99e'),pack('歯みがき','DENTAL','#3192a7'),pack('洗口液','RINSE','#5d6ba5',true)]
const health=[pack('のど飴','HONEY','#e6a327'),pack('ゼリー','JELLY','#64a16f'),pack('ビタミン','VITAMIN','#db6736')]
const skin=[pack('化粧水','LOTION','#6796be',true),pack('乳液','MILK','#bd8faa',true),pack('クリーム','CREAM','#af9872')]
const medicines=[pack('目薬','EYE DROPS','#22839b'),pack('胃腸薬','STOMACH','#83a44f'),pack('かぜ薬','COLD','#eaa239')]
const rail=print(303,29,(c,w,h)=>{
  c.fillStyle=paper
  c.fillRect(0,0,w,h)
  for(let i=0;i<4;i++) {
    const x=i*76
    c.fillStyle=i%2?'#f4cd48':red
    c.fillRect(x,2,14,h-4)
    label(c,'税込',x+16,h/2,13,'#262835',680)
    c.fillStyle='#272728'
    for(let j=0;j<10;j++) c.fillRect(x+46+j*2.5,6,j%3?1:2,15)
  }
})
function carton(f:Shop,x:number,y:number,z:number,w:number,h:number,item:Item) {
  const width=item.bottle?w*0.838:w
  f.block(x,y+h/2,z-0.061,width,h,0.12,item.color,glaze)
  if(item.bottle) {
    f.block(x,y+h+0.006,z-0.061,width*0.74,0.012,0.099,item.color,glaze)
    f.block(x,y+h+0.021,z-0.061,width*0.51,0.018,0.073,white,glaze)
  }
  f.stamp(item.face,x,y+h*0.505,z,width*0.937,h*0.896)
}

function shelving(b:Shop,r:PharmacyFixture,yaw:number,sections:[string,string,Item[]][],twoSided=false) {
  const f=b.at({...r,yaw})
  const across=Math.abs(yaw)===side
  const w=across?r.d:r.w, d=across?r.w:r.d
  const span=(w-0.024)/sections.length
  const rows=twoSided?4:6, pitch=(r.h-0.389)/rows
  f.block(0,0.118,0,w-0.035,0.178,d-0.031,bronze,steel)
  f.block(0,r.h/2,twoSided?0:-d/2+0.029,w-0.02,r.h-0.067,0.044,cream,archPlasterMat())
  f.block(0,r.h-0.096,0,w-0.013,0.177,d-0.023,oak,wood)
  for(let i=0;i<=sections.length;i++) {
    const x=(i-sections.length/2)*span
    f.block(x,r.h/2,0,0.023,r.h-0.058,d-0.034,white,glaze)
  }
  for(const [i,[jp,en,items]] of sections.entries()) {
    const x=(i-(sections.length-1)/2)*span
    const title=plaque(jp,en,paper,blue,288,63)
    for(const turn of twoSided?[0,pi]:[0]) {
      const face=f.at({x,z:0,yaw:turn})
      face.stamp(title,0,r.h-0.093,d/2-0.007,Math.min(0.914,span-0.083),0.153)
      face.block(0,r.h-0.192,d/2-0.072,span-0.086,0.016,0.065,light,glow)
      const depth=twoSided?d/2-0.037:d-0.051
      for(let j=0;j<rows;j++) {
        const y=0.213+j*pitch
        face.block(0,y-0.025,(d-depth)/2-0.018,span-0.03,0.047,depth,white,glaze)
        face.stamp(rail,0,y-0.024,d/2-0.013,span-0.041,0.044)
        const count=Math.floor(span/0.149), gap=(span-0.043)/count
        for(let k=0;k<count;k++) {
          const kind=(j+Math.floor(k/3))%items.length
          carton(face,(k-(count-1)/2)*gap,y,d/2-0.04-(k%5===0?0.048:0),
            gap-0.012,pitch*(0.546+kind*0.057),items[kind])
        }
      }
    }
  }
}

function entranceStock(b:Shop) {
  const {baskets,sale}=pharmacyRacks
  const t=b.at({...baskets,yaw:-side})
  for(const s of [-1,1]) {
    t.block(s*0.259,0.079,0,0.042,0.092,0.33,ink,steel)
    t.block(s*0.291,0.516,-0.161,0.022,0.891,0.022,silver,steel)
  }
  const painted=jrPbr().paintedSteel
  t.block(0,0.14,0,0.591,0.041,0.369,silver,steel)
  for(let i=0;i<13;i++) {
    t.block(0,0.184+i*0.052,0,0.528,0.051,0.338,0x3c424d,painted)
    t.block(0,0.204+i*0.052,0,0.547,0.012,0.356,0x636979,painted)
  }
  for(const s of [-1,1]) {
    t.block(s*0.266,0.911,0,0.022,0.151,0.347,0x464c55,painted)
    t.block(0,0.911,s*0.16,0.521,0.151,0.024,0x464c55,painted)
  }
  // Two narrow wire bins on wheels, just inside the red light box.
  const pair=b.at({...sale,yaw:-side})
  for(const s of [-1,1]) {
    const u=pair.at({x:s*sale.d/4,z:0,yaw:0})
    const rear=u.at({x:0,z:0,yaw:pi})
    for(const d of [-1,1]) {
      u.block(d*0.238,0.085,0,0.049,0.112,0.262,ink,steel)
      u.block(d*0.251,0.87,-0.167,0.016,1.531,0.016,white,glaze)
      u.block(d*0.251,0.828,0.142,0.014,1.434,0.014,white,glaze)
    }
    for(let j=0;j<4;j++) {
      const y=0.196+j*0.365, item=s<0?hygiene[0]:health[(j+2)%health.length]
      u.block(0,y-0.009,0,0.512,0.021,0.342,cream,painted)
      for(const k of [-1,0,1]) {
        carton(u,k*0.156,y,0.137,0.145,0.264-0.018*Math.abs(k),item)
        carton(rear,k*0.156,y,0.139,0.146,0.286,item)
      }
      for(let k=-4;k<=4;k++) u.block(k*0.061,y+0.054,0.161,0.009,0.116,0.009,white,glaze)
      u.block(0,y+0.109,0.161,0.519,0.015,0.014,white,glaze)
      u.stamp(item.sale,0,y-0.012,0.179,0.419,0.144)
      rear.stamp(item.sale,0,y+0.043,0.176,0.391,0.138)
    }
  }
}

function ovalDisplay(b:Shop) {
  const r=pharmacyIsland
  const f=b.at({...r,yaw:0})
  const rim=new T.CylinderGeometry(0.5,0.5,1,r.sides)
  contact(f,0,floor-0.018,0,r.w+0.54,r.d+0.48)
  f.block(0,0.082,0,r.w-0.066,0.111,r.d-0.063,bronze,steel,0,0,0,rim)
  f.block(0,0.36,0,r.w-0.018,0.457,r.d-0.021,oak,wood,0,0,0,rim)
  f.block(0,1.14,0,r.w-0.654,1.112,r.d-0.642,cream,glaze,0,0,0,rim)
  // Follow the tangent at each section of the ellipse, not a circular
  // approximation: the broad face of every box looks into the aisle.
  for(let j=0;j<4;j++) {
    const y=0.626+j*0.278
    const items=[health,hygiene,everyday,skin][j]
    const w=r.w-j*0.095,d=r.d-j*0.095
    f.block(0,y-0.022,0,w,0.041,d,white,glaze,0,0,0,rim)
    for(let i=0;i<r.sides;i++) {
      const a=i*2*pi/r.sides, s=Math.sin(a), c=Math.cos(a)
      const panel=f.at({x:w*s/2,z:d*c/2,yaw:Math.atan2(d*s,w*c)})
      const span=Math.hypot(d*s,w*c)*Math.sin(pi/r.sides)
      const item=items[Math.floor(i/4)%items.length]
      carton(panel,0,y,-0.026,span*0.668,0.169+(i%3)*0.015,item)
      panel.stamp(rail,0,y-0.023,0.003,span*0.911,0.033)
      if(!j && i%2===0) panel.stamp(item.sale,0,y-0.114,0.003,span*0.964,0.127)
    }
  }
  f.block(0,1.714,0,0.896,0.076,1.482,cream,glaze,0,0,0,rim)
  const screen=f.at({x:0,z:0,yaw:side})
  screen.block(0,1.947,0,0.726,0.404,0.096,ink,glaze)
  const display=screen.screen(300,160,6,(c,frame)=>{
    const items=[hygiene,everyday,skin][frame%3]
    c.fillStyle=items[0].color
    c.fillRect(0,0,300,160)
    c.fillStyle=paper
    c.fillRect(0,0,300,34)
    label(c,'ココカラファイン薬局',150,17,21,blue,850,'center')
    label(c,['衛生用品','日用品','スキンケア'][frame%3],85,92,31,paper,800,'center',142)
    for(const k of [0,1]) {
      c.save()
      c.translate(163+k*62,49+k*14)
      c.scale(0.736,0.736)
      items[k].face.draw(c,89,114)
      c.restore()
    }
  })
  screen.wall(0,1.947,0.052,0.689,0.368,0,display)
  screen.stamp(plaque('日用品','Daily essentials',paper,blue,198,104),0,1.947,-0.052,0.682,0.364,pi)
}

export function courtPharmacyArt(scene:T.Scene) {
  const room = new T.Group()
  room.name = 'JR Central Court / Cocokara Fine Pharmacy'
  scene.add(room)
  const b = new Shop(room)
  roomShell(b)
  entrances(b)
  waitingRoom(b)
  const {west,south,waiting,beauty}=pharmacyRacks
  shelving(b,west,side,[['一般用医薬品','OTC medicines',medicines],['衛生用品','Hygiene',hygiene],['日用品','Daily essentials',everyday]])
  shelving(b,south,pi,[['スキンケア','Skin care',skin],['日用品','Daily essentials',everyday],['健康食品','Health foods',health]])
  shelving(b,beauty,-side,[['化粧品','Cosmetics',skin]])
  shelving(b,waiting,pi,[['衛生用品','Hygiene',hygiene]],true)
  entranceStock(b)
  ovalDisplay(b)
  const detail = b.compile()
  const door = automaticDoor(room, { ...prescriptionDoor, inset: true })
  return (p:Pos,time:number) => {
    const range = Math.hypot(p.x-(x0+x1)/2,p.z-(z0+z1)/2)
    room.visible = Math.abs(p.y)<12 && range<130
    if(!room.visible) return
    door(p)
    detail.visible = range<48
    if(detail.visible) for(const tick of b.ticks) tick(time)
  }
}
