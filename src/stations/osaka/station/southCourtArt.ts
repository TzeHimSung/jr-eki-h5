import * as T from 'three'
import { Batch, canvas, glow, label, steel } from '../../../core/art.ts'
import { jrPbr } from './jrPbrPalette.ts'
import { archPlasterMat } from './plenumKit.ts'
import { ARCH_GLASS_COLOR, archGlass } from './portalKit.ts'
import type { Pos, Rect } from '../../../core/world.ts'
import { Shop, downlight, glaze, plaque, print, terminal, wood } from '../districts/interiors/interiorArt.ts'
import { umedaHangingSign } from '../signage/index.ts'
import {
  courtFront, courtHeight, courtLip as q, courtRise as rise, courtSteps, fashionHeight as ceiling,
  foxy, indexPres, opaque, outfits, salonBase, type BoutiqueFixture,
} from './southCourtLayout.ts'
import { clothingFurniture } from './clothingFurniture.ts'

const pi=Math.PI, east=pi/2
const nickel=0xb3b3b4,stone=0xdacfc2,silver=0x716b65,charcoal=0x272527,bronze=0x96603d
const woodWhite=0xf3e9d8,warm=0xffedbf

function paving(b:Shop) {
  const positions:number[]=[],uv:number[]=[],indices:number[]=[]
  function plate(left:number,right:number,z0:number,z1:number) {
    const breaks=(a:number,d:number,middle:number[])=>[a,...middle.filter(s=>s>a && s<d),d]
    function finish(x:number,z:number) {
      const y=courtHeight(x,z)
      positions.push(x,y+0.019,z)
      uv.push(x/2.7,z/2.7)
    }
    const xs=breaks(left,right,[q.tie0,q.tie1]),zs=breaks(z0,z1,[q.crest,q.flat])
    for(let j=1;j<zs.length;++j) for(let i=1;i<xs.length;++i) {
      const x=xs[i-1],X=xs[i],z=zs[j-1],Z=zs[j]
      if(x<q.tie0 && z>=q.flat) continue
      // The two diagonal seams are where the grade meets the level
      // threshold: a planar triangle on each side of the crease.
      const n=positions.length/3
      finish(x,z)
      finish(x,Z)
      finish(X,Z)
      finish(X,z)
      indices.push(n,n+1,n+3,n+1,n+2,n+3)
    }
  }
  plate(q.taper,q.west-0.001,q.leftWall+0.01,q.end)
  plate(q.west,q.westSide-0.006,q.westToe+q.run,q.end)
  plate(q.westSide,q.eastSide-0.002,q.back+0.002,q.end)
  plate(q.eastSide,q.apron-0.001,q.eastToe+q.run,q.end)
  plate(q.apron,q.taxiToe-q.run,courtFront,q.end)
  const map=canvas(512,512,c=>{
    c.fillStyle='#b4aea3'
    c.fillRect(0,0,512,512)
    for(let i=0;i<4;i++) for(let j=0;j<4;j++) {
      c.fillStyle=(i+j)%3 ? '#e0ddd6' : '#e4e1da'
      c.fillRect(i*128+1,j*128+1,127,127)
    }
    c.fillStyle='#49474c'
    c.fillRect(102,102,52,52)
  })
  map.wrapS=map.wrapT=T.RepeatWrapping
  const base = jrPbr().honedMarble
  const tiles=new T.MeshStandardMaterial({
    map,
    normalMap:base.normalMap,
    roughnessMap:base.roughnessMap,
    aoMap:base.aoMap,
    metalnessMap:base.metalnessMap,
    roughness:0.36,
    metalness:0.05,
    side:T.FrontSide,
  })
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  mesh.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  b.block(0,0,0,1,1,1,0xffffff,tiles,0,0,0,mesh)
}

function shortFlights(b:Shop) {
  paving(b)
  const tread=q.run/q.treads
  const stoneMat = jrPbr().honedMarble
  const rubberMat = jrPbr().matteRubber
  const graniteMat = jrPbr().flamedGranite
  for(const a of courtSteps){
    const p=b.at(a)
    for(let j=0;j<q.treads;j++){
      const high=rise*(j+1)/q.treads+0.019
      p.block(0,high*0.5,j*tread+tread*0.5,a.w-0.012,high,tread,0xf4ece0,stoneMat)
      p.block(0,high+0.005,j*tread+0.038,a.w-0.011,0.013,0.068,charcoal,rubberMat)
      p.block(0,high+0.009,j*tread+0.108,a.w-0.009,0.01,0.036,nickel,steel)
    }
    for(const h of [0,rise]) {
      const z=h===0 ? -0.427:q.run+0.434
      p.block(0,h+0.031,z,a.w-0.371,0.016,0.316,0xffffff,jrPbr().tactilePbr)
      const count=Math.floor((a.w-0.411)/0.09)
      for(let i=0;i<count;i++) for(const v of [-0.087,0,0.087])
        p.round((i-(count-1)/2)*0.09,h+0.042,z+v,0.04,0.012,0xffffff,jrPbr().tactilePbr)
    }
    for(const s of [a.outer,...(a.w>6?[0]:[])]) {
      const x=s*(a.w/2-0.104)
      for (const y of [0.676,0.911]) {
        p.pipe(x,y,0,x,y+rise,q.run,0.051,nickel,steel)
        p.pipe(x,y,0,x,y,-0.322,0.051,nickel,steel)
        p.pipe(x,y+rise,q.run,x,y+rise,q.run+0.338,0.051,nickel,steel)
      }
      for(const d of [0,1]) {
        const y=d*rise,z=d*(q.run+0.66)-0.322
        p.round(x,y+0.468,z,0.057,0.916,nickel,steel)
        p.round(x,y+0.067,z,0.139,0.073,silver,steel)
      }
    }
  }
  // The side of the well is below the raised floor, not a gap into B1.
  for(const [x,z] of [[q.westSide,q.westToe],[q.eastSide,q.eastToe]]) {
    const d=q.back-z-q.run
    b.block(x,rise/2,(q.back+z+q.run)/2,0.078,rise+0.03,d,0xa8a096,graniteMat)
    b.block(x,1.336,(q.back+z+q.run)/2,0.073,0.048,d,nickel,steel)
    for(const v of [z+q.run+0.143,q.back-0.164])
      b.block(x,1.205,v,0.036,0.253,0.045,nickel,steel)
  }
  const span=q.eastSide-q.westSide
  b.block((q.eastSide+q.westSide)/2,rise/2,q.back,span,rise+0.03,0.081,0xa8a096,graniteMat)
  b.block((q.eastSide+q.westSide)/2,1.336,q.back,span,0.047,0.074,nickel,steel)
  for(let j=1;j<6;j++)b.round(q.westSide+span*j/6,1.201,q.back,0.043,0.255,nickel,steel)

  const signs = new Batch(b.parent)
  for(const [x,w] of [[-12.173,4.916],[6.397,4.547]]) umedaHangingSign(signs,{
    x,y:3.094,z:x<0?43.132:45.514,w,h:0.594,rot:0,theme:'jrDark',ceilingY:4.184,
    front:{jp:'中央コンコース・中央北口',en:'Central Concourse / North',arrow:'up'},
    back:{jp:'中央南口・大丸梅田店',en:'Central South / Daimaru',arrow:'up'},
    name:'1F Central South short steps '+x,
  })
  signs.finish()
  // A continuous light backing above the two angled returns and the
  // stair mouth. It meets the holes left by the straight hall panels.
  b.block(39.327,4.289,46.911,8.316,0.062,12.588,0xe6ded0,archPlasterMat())
  for (const v of [41.038,44.041,46.912,49.752,52.331])downlight(b,39.86,4.202,v)
  b.stamp(plaque('タクシーのりば  →','Taxi','#222228','#ffffff',446,152),34.472,1.934,courtFront+0.026,2.257,0.846)
}


const porcelain=0xf9f8ec,pink=0xdcb5b8,ink=0x201f20

function panel(b:Shop,r:BoutiqueFixture) {
  const p=b.at(r)
  const {w,d,h,y}=r
  const salon=r.x>=foxy.x0&&r.x<=foxy.x1
  const pale=r.x<foxy.x0
  const trim=salon?ink:pale?0x222326:0x5a5553
  if(r.kind==='window') {
    p.block(0,y+1.413,0,w-0.052,2.737,0.044,ARCH_GLASS_COLOR,archGlass())
    p.block(0,y+2.781+(h-2.781)/2,0,w-0.007,h-2.79,d-0.013,woodWhite,archPlasterMat())
    const count=Math.max(1,Math.ceil(w/1.673))
    for(let j=0;j<=count;++j)
      p.block((w-0.042)*(j/count-0.5),y+1.401,0,0.038,2.717,0.071,trim,steel)
    for(const h of [0.072,2.766])p.block(0,y+h,0,w-0.025,0.056,0.084,trim,steel)
  } else {
    const tone=r.kind==='column' ? salon?pink:pale?stone:bronze : salon?porcelain:
      !pale&&r.z>57?0xede3d0:w>d?0xe6dfd0:woodWhite
    p.block(0,y+h/2,0,w-0.004,h-0.027,d-0.004,tone, r.kind==='column'?wood:glaze)
    p.block(0,y+0.088,0,w+0.008,0.114,d+0.008,salon?0xada89d:trim,steel)
  }
}

function lid(b:Shop, r:Rect, base:number, plaster:number) {
  const {x0,x1,z0,z1,y}=r
  const w=x1-x0,d=z1-z0,x=(x0+x1)/2,z=(z0+z1)/2
  b.block(x,y+0.01,z,w-0.002,0.029,d-0.007,base,wood)
  b.block(x,ceiling+0.036,z,w-0.007,0.073,d-0.008,plaster,archPlasterMat())
  const count=Math.ceil(w/2.425)
  for(let i=0;i<count;i++){
    const u=x0+w*(i+0.5)/count
    for(let j=0;j<Math.ceil(d/2.514);j++)
      downlight(b,u,ceiling-0.05,z0+d*(j+0.5)/Math.ceil(d/2.514),0.164)
  }
}

function lightTrack(b:Shop,x:number,z:number,w:number,rot=0){
  const p=b.at({x,z,yaw:rot})
  p.block(0,ceiling-0.143,0,w,0.043,0.071,nickel,steel)
  for(const side of [-1,1])p.block(side*(w/2-0.148),ceiling-0.073,0,0.047,0.174,0.05,silver,steel)
  const count=Math.ceil(w/1.386)
  for(let i=0;i<count;++i){
    const u=w*((i+0.5)/count-0.5)
    p.block(u,ceiling-0.199,0,0.031,0.121,0.057,ink,steel)
    p.soft(u,ceiling-0.328,0,0.133,0.218,0.14,porcelain,glaze,0,0.399)
    p.block(u,ceiling-0.431,-0.043,0.107,0.016,0.112,warm,glow,0,0.399)
  }
}

function till(b:Shop,r:BoutiqueFixture) {
  const {w,d,y}=r
  const p=b.at(r)
  const salon=r.x>foxy.x0 && r.x<foxy.x1
  const hue=salon?porcelain:r.x<foxy.x0?0xb4a088:0x8f633e
  p.block(0,y+0.492,d/2-0.366,w-0.02,0.947,0.675,hue,wood)
  p.block(0,y+0.987,d/2-0.356,w-0.017,0.079,0.68,woodWhite,glaze)
  for(const s of [-1,1]) p.block((w/2-0.048)*s,y+0.472,-0.331,0.084,0.88,d-0.726,hue,wood)
  terminal(p,-0.224,y+1.028,d/2-0.272,plaque(salon?'FOXY LASH':'レジ','CASHIER','#1c2026','#ffffff',154,81))
  if(salon) {
    for(let i=0;i<5;++i)p.round(0.41+i*0.089,y+1.121,d/2-0.258,0.075,0.19,[pink,porcelain][i%2],glaze)
  } else {
    p.stamp(plaque('お会計','CASHIER','#fcf9f0','#393635',183,82),0,y+0.691,d/2+0.001,0.573,0.257)
    p.stamp(plaque(r.x<foxy.x0?'index prés':'OPAQUE.CLIP','','','#46322b'),0,y+2.682,-d/2+0.047,w-0.83,0.514)
  }
}

function apparelFronts(b:Shop){
  const indexLogo=print(566,126,(c,w,h)=>{
    c.fillStyle='#332f2f'
    c.fillRect(0,0,w,h)
    c.fillStyle='#f1fbff'
    c.fillRect(33,32,87,61)
    c.beginPath()
    c.arc(76.5,32,28,pi,2*pi)
    c.fill()
    c.fillStyle='#1c324a'
    c.fillRect(27,33,99,34)
    label(c,'INDEX',75,51,25,'#eeffff',710,'center')
    label(c,'index pres',338,62,77,'#d8f0fc',480,'center',395)
  })
  const opLogo=plaque('OPAQUE.CLIP','','#dabc8d','#fdfbf5',608,107)
  function fascia(x:number,z:number,w:number,y:number,rot:number,isIndex:boolean) {
    const p=b.at({x,z,yaw:rot})
    const h=ceiling-y-2.71
    p.block(0,ceiling-h/2,0,w,h,0.221,isIndex?0xe2d8bb:0xdccab7,archPlasterMat())
    p.block(0,y+2.71,0,w,0.103,0.143,nickel,steel)
    p.block(0,y+2.642,0,w-0.12,0.019,0.109,warm,glow)
    const span=Math.min(w+0.13,3.391)
    p.block(0,y+3.134,0.214,span,0.624,0.169,isIndex?ink:bronze,wood)
    for(const side of [-1,1])p.block(side*0.296*span,y+3.492,0.212,0.028,0.331,0.041,nickel,steel)
    p.stamp(isIndex?indexLogo:opLogo,0,y+3.126,0.311,span-0.046,0.603)
  }
  fascia(10.113,54.933,2.804,rise,-east,true)
  fascia(14.14,57.153,3.228,rise,0,true)
  fascia(40.678,57.137,2.749,0,0,false)
  fascia(47.029,54.336,2.936,0,east,false)
  b.stamp(indexLogo,9.971,2.142,53.297,0.432,0.495,-east)
  b.block(10.011,3.447,51.154,0.163,0.582,2.324,ink,jrPbr().paintedSteel)
  b.stamp(indexLogo,9.917,3.452,51.158,2.288,0.552,-east)
  for(const [x,z,w] of [[16.043,50.67,10.24],[15.928,54.736,9.306],[33.593,51.851,7.612],[43.694,54.733,5.543]])
    lightTrack(b,x,z,w)
  lightTrack(b,20.394,54.322,4.443,east)
  for(const [x,z] of [[11.8,56.86],[19.277,56.88],[38.505,56.782],[44.288,56.855]]) {
    const y=x<22 ? rise:0
    b.round(x,y+0.681,z,0.034,1.28,ink,steel)
    b.block(x,y+0.056,z,0.361,0.056,0.211,ink,steel)
    b.block(x,y+1.47,z,0.449,0.528,0.062,ink,steel)
    b.stamp(plaque('WINTER','COLLECTION','#3f586a','#f2eadd',147,147),x,y+1.474,z+0.044,0.414,0.482)
  }
}


function foxyRoom(b:Shop) {
  const {x0,x1}=foxy, mid=(x0+x1)/2
  const edge=salonBase.z+salonBase.d/2
  const y=rise
  const word=plaque('FOXY LASH','- the beauty -','','#fffbfb',396,105)
  const plasterMat = archPlasterMat()
  const painted = jrPbr().paintedSteel
  b.block(mid,3.457,57.135,2.34,1.292,0.199,porcelain,plasterMat)
  b.block(mid,3.62,57.243,x1-x0,0.564,0.213,0xfdfaf1,plasterMat)
  b.block(mid,3.332,57.268,x1-x0-0.148,0.031,0.17,0xffecd6,glow)
  b.block(23.315,1.906,57.108,1.805,2.911,0.083,0x29262a,glaze)
  b.stamp(word,23.315,2.27,57.203,1.579,0.472)
  b.stamp(word,27.698,2.27,57.271,1.963,0.546)
  b.stamp(plaque('FOXY LASH','- the beauty -','','#252020'),23.641,2.287,edge+0.027,1.752,0.468)
  for(const [x,z] of [[23.77,55.263],[23.372,55.113],[23.079,55.266],[23.678,54.876]]) {
    const drop=0.851+(x%1)*0.638
    b.round(x,ceiling-drop/2,z,0.017,drop,bronze,steel)
    b.round(x,ceiling-drop,z,0.082,0.17,0xb78b44,steel)
    b.oval(x,ceiling-drop-0.168,z,0.221,0.22,0.222,0xfff3db,glow)
  }
  for(let i=0;i<23;i++){
    b.round(26.282+i*0.106,y+1.702,54.722,0.101,3.336,i%2?0xd69dad:0xe8c1c6,plasterMat)
  }
  for (const a of outfits.filter(r=>r.kind==='products')) {
    const p=b.at(a)
    p.block(0,y+1.138,-a.d/2+0.053,a.w-0.025,2.236,0.088,porcelain,plasterMat)
    for(let i=0;i<5;i++){
      const h=y+0.256+i*0.449
      p.block(0,h,0,a.w,0.077,a.d,porcelain,glaze)
      p.block(0,h+0.058,-0.041,a.w-0.08,0.019,0.138,0xfffbe2,glow)
      for (let j=0;j<9;j++) {
        const u=(j-4)*0.166
        if((j+i)%2) {
          p.round(u,h+0.188,0.046,0.081,0.227,0xeabfc4,glaze)
          p.round(u,h+0.318,0.046,0.062,0.049,0xab8d5e,steel)
        } else {
          p.block(u,h+0.179,0.024,0.132,0.266,0.123,0x40383e,glaze)
          p.block(u,h+0.203,0.092,0.079,0.062,0.014,pink,plasterMat)
        }
      }
    }
  }
  for(const a of outfits.filter(r=>r.kind==='table')){
    const p=b.at(a)
    for(const s of [-1,1])for(const t of [-1,1]) {
      p.pipe(s*0.225,y+0.037,t*0.153,s*0.051,y+0.562,t*0.067,0.037,porcelain,painted)
      p.pipe(s*0.051,y+0.562,t*0.067,s*0.17,y+0.969,t*0.182,0.035,porcelain,painted)
    }
    p.round(0,y+0.983,0,0.612,0.041,porcelain,glaze)
    p.block(0,y+1.043,0,0.341,0.075,0.291,0xf6e6df,plasterMat)
    p.stamp(plaque('FOXY LASH','MENU','#eed6da','#5a4541',152,102),0,y+1.088,0,0.327,0.268,0,-east)
  }
}

export function southCourtArt(scene:T.Scene) {
  const root=new T.Group()
  root.name='Central Court · South passage and fashion stores'
  scene.add(root)
  const b=new Shop(root)
  shortFlights(b)
  lid(b,indexPres,0xce9b66,0xe6e0d8)
  lid(b,foxy,0xddcec3,0xf7f2ee)
  lid(b,{...opaque,x1:38.502},0xcead7a,woodWhite)
  lid(b,{...opaque,x0:38.502,x1:41.267,z0:53.126},0xcead7a,woodWhite)
  lid(b,{...opaque,x0:41.267,z0:50.914},0xcead7a,woodWhite)
  for (const [i,r] of outfits.entries()) {
    switch(r.kind) {
      case 'window': case 'wall': case 'column':case 'reserve': panel(b,r);break
      case 'rail':case 'bags':case 'fold':case 'forms': clothingFurniture(b,r,r.x<foxy.x0,i);break
      case 'staff': till(b,r);break
    }
  }
  apparelFronts(b)
  foxyRoom(b)
  const detail=b.compile()
  return(p:Pos)=>{
    const dist=Math.hypot(p.x-21,p.z-50.2)
    root.visible=p.y>=-8 && p.y<11.701 && dist<159
    detail.visible=dist<81
  }
}
