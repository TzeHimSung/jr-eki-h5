import { Group, type Scene } from 'three'
import { glow, label, steel, type Color } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { downlight, glaze, plaque, print, Shop, terminal, windowGlass, wood } from '../districts/interiors/interiorArt.ts'
import { cup, espresso } from '../districts/interiors/interiorDining.ts'
import { midoNorthRecess } from './jrGateLayout.ts'
import { northCoffee, northHeart, lottery } from './jrNorthShops.ts'
import { automaticDoor } from './publicDoor.ts'
import { cooler, snacks, sevenStripe, heartMark } from './jrKonbini.ts'
import { equipmentArt } from './publicEquipmentArt.ts'
import { exchangeKiosk } from './currencyExchange.ts'
import { diningFurniture } from './diningFurniture.ts'

const pine=0x26483d, steelGrey=0xa6a6a0, black=0x292621, ivory=0xf7efda, oak=0xbc8a51, honey=0xffe0a3
const side=Math.PI/2
const {x0,z0,z1}=midoNorthRecess

function glazing(b:Shop,x0:number,x1:number,height:number,frame:Color,base:number) {
  const width=x1-x0
  const n=Math.ceil(width/1.732)
  b.block((x0+x1)/2,base/2,-0.147,width,base,0.208,frame)
  b.block((x0+x1)/2,height-0.062,-0.128,width,0.102,0.223,frame,steel)
  for(let i=0;i<n;i++) {
    const x=x0+width*(i+0.5)/n
    b.block(x,(base+height)/2,-0.111,width/n-0.029,height-base,0.043,0xc9ddd8,windowGlass)
  }
  for(let i=0;i<=n;i++) b.block(x0+width*i/n,height/2,-0.119,0.054,height,0.134,frame,steel)
}

function market(b:Shop) {
  const {site,entry,till,dry,shelves,exchange,copy}=northHeart
  const m=b.at(site), w=site.width, d=site.depth
  m.block(0,0.014,-d/2,w-0.162,0.011,d-0.066,0xe6e3d8)
  m.block(0,2.893,-d/2,w,0.129,d,0xf6f5ec)
  m.block(0,3.284,-0.123,w-0.01,1.513,0.233,ivory)
  m.block(0,2.824,-0.084,w-0.01,0.682,0.182,0xfefeff)
  m.stamp(sevenStripe,0,2.823,0.015,w-0.072,0.581)
  m.stamp(heartMark,entry.x,2.822,0.025,0.768,0.743)
  glazing(m,-w/2+0.099,entry.left-0.035,2.534,steelGrey,0.181)
  glazing(m,entry.right+0.035,w/2-0.161,2.534,steelGrey,0.181)
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*1.506
    m.block(x,2.789,-d/2,0.198,0.082,d-0.16,steelGrey,steel)
    for(let j=0;j<4;j++) m.block(x,2.731,-0.94-1.793*j,0.148,0.047,1.545,0xf7fafb,glow)
  }
  m.block(0,1.434,-d+0.093,w-0.063,2.852,0.184,0xeee5d3)
  for (const s of shelves) {
    const p=m.at(s), n=Math.ceil(s.w/2.185)
    for(let i=0;i<n;i++) cooler(p,((i+0.5)/n-0.5)*s.w,0.284,s.w/n-0.019,i)
  }
  for (const [i,f] of dry.entries()) {
    const rack=m.at(f)
    for(const yaw of [0,Math.PI]) snacks(rack.at({x:0,z:0,yaw}),0,0.491,f.w-0.04,5,2+i*3)
    rack.block(0,1.452,0,f.w,0.043,f.d,ivory)
  }
  const cashier=m.at(till)
  cashier.block(0,0.472,0.477,till.w,0.894,0.693,ivory)
  cashier.block(0,0.934,0.473,till.w,0.056,0.732,0x6e7877,steel)
  for(const x of [-0.864,0.935]) {
    const mark=plaque('レジ','CHECKOUT','#176651')
    terminal(cashier,x,0.964,0.649,mark)
    cashier.stamp(mark,x,0.591,0.835,1.199,0.269)
  }
  exchangeKiosk(m.at(exchange))
  const c=m.at(copy)
  c.block(0,0.499,0,1.316,0.949,0.807,0xebeced)
  c.block(-0.127,1.082,-0.049,0.883,0.241,0.621,0xdedede,steel)
  c.block(0.364,1.038,0.142,0.403,0.076,0.291,black,glaze,0,0.21)
  c.block(-0.124,0.854,0.383,0.799,0.153,0.067,black)
  for(const y of [0.2,0.376,0.552,0.728]){
    c.block(-0.137,y,0.414,0.88,0.014,0.012,0x857c6e)
    c.block(-0.137,y-0.021,0.424,0.174,0.021,0.021,black)
  }
  c.stamp(plaque('マルチコピー機','COPY / PRINT','#16466f'),0,0.642,0.423,0.882,0.183)
  c.block(0.074,1.513,-0.328,1.053,0.469,0.051,steelGrey)
  c.stamp(plaque('証明写真  ・  プリント','PHOTO / PRINT','#fdfaed','#2f5274'),0.074,1.512,-0.292,1.031,0.443)
}

// The west glass is a return with a signed, closed leaf. It must not
// turn into a second entrance when somebody walks up the passage.
function westReturn(root:Shop) {
  const s=northHeart.site
  const b=root.at({x:x0,z:z0+s.depth/2,yaw:-side})
  const span=s.depth
  b.block(0,3.224,-0.106,span-0.03,1.579,0.205,0xe0dacf)
  b.block(0,2.808,-0.029,span-0.162,0.732,0.091,0x575657,steel)
  b.stamp(sevenStripe,0,2.813,0.025,span-0.226,0.632)
  b.stamp(heartMark,-2.023,2.816,0.036,0.657,0.658)
  glazing(b,-span/2+0.333,-0.722,2.476,steelGrey,0.113)
  glazing(b,0.028,span/2-0.205,2.476,steelGrey,0.112)
  b.block(-0.364,1.669,-0.13,0.731,3.315,0.272,0xe3ddd0)
  b.block(-0.366,0.244,-0.127,0.756,0.464,0.292,black)
  b.block(1.766,1.217,-0.187,3.512,2.446,0.026,0xececec)
  b.stamp(plaque('正面入口へ ←','MAIN ENTRANCE','#ffda38','#542817',320,192),-2.143,1.392,0.006,1.334,0.751)
  b.stamp(plaque('外貨両替機','MONEY EXCHANGE','#fffdfa','#212124',320,148),-2.143,0.699,0.006,1.331,0.607)
  b.stamp(plaque('セブンカフェ','COFFEE & SMOOTHIES','#794638'),1.748,1.612,0.016,2.92,0.707)
}

function windowCounter(root:Shop) {
  const b=root.at(lottery), w=lottery.width
  b.block(0,1.952,-lottery.depth/2-0.344,w-0.016,3.912,lottery.depth-0.713,ivory)
  for(const s of [-1,1]) b.block(s*(w/2-0.103),1.957,-0.42,0.202,3.914,0.84,0xddd7ca)
  b.block(0,3.419,-0.378,w-0.117,1.18,0.741,ivory)
  b.block(0,2.539,-0.351,w-0.147,0.604,0.715,0x9c202e)
  b.stamp(plaque('宝くじ','LOTTERY','#ab2436'),0,2.533,0.019,w-0.209,0.526)
  b.block(0,0.483,-0.279,w-0.23,0.967,0.527,0x982129)
  b.block(0,0.985,-0.356,w-0.163,0.051,0.72,0x3a3430,steel)
  b.block(0,1.703,-0.298,w-0.278,1.036,0.029,0xdfecf4,windowGlass)
  for(const u of [-0.524,0.524]) {
    b.stamp(plaque('窓口','COUNTER','#fff1d7','#89202a',162,91),u,2.061,-0.263,0.464,0.247)
    b.block(u,1.023,-0.157,0.444,0.016,0.225,0x777772,steel)
    b.round(u,1.576,-0.259,0.113,0.067,0xbbaca0,steel)
  }
}

function coffeeRoom(b:Shop) {
  const {site,door,dining,post,service}=northCoffee
  const c=b.at(site), w=site.width, d=site.depth
  c.block(0,0.011,-d/2,w-0.031,0.019,d-0.039,0xd3c8b6)
  c.block(0,midoNorthRecess.height,-d/2,w-0.022,0.137,d-0.026,0x33392e)
  c.block(0,3.303,-0.248,w-0.019,1.482,0.487,0xa9b5a4)
  c.block(0,2.68,-0.148,w-0.025,0.531,0.311,pine)
  c.block(0,2.963,-0.161,w-0.071,0.057,0.311,0x536853,steel)
  c.block(0,1.269,-d+0.094,w,2.523,0.185,0xceba99,wood)
  for (const s of [-1,1]) c.block(s*(w/2-0.088),1.292,-d/2,0.176,2.561,d,0x8e744f,wood)
  for(const [a,end] of [[-w/2+0.265,door.left-0.097],[door.right+0.088,w/2-0.214]])
    glazing(c,a,end,2.51,pine,0.726)
  c.stamp(plaque('STARBUCKS','','#244437','#fff',704,104),door.x,2.679,0.024,3.051,0.436)
  c.stamp(plaque('COFFEE','STARBUCKS','#166749','#fffef0',225,204),w/2-0.967,1.91,-0.074,0.76,0.693)
  const cx=(post.x0+post.x1)/2, cz=(post.z0+post.z1)/2
  b.block(cx,2.007,cz,post.x1-post.x0,4.011,post.z1-post.z0,0xe9e0ce)
  b.block(cx,0.236,cz,post.x1-post.x0+0.018,0.435,post.z1-post.z0+0.025,0x312d29)
  b.block(cx,1.997,z0+0.027,post.x1-post.x0,3.995,0.199,0xe8e0d1)
  b.block(cx,0.241,z0-0.065,post.x1-post.x0+0.022,0.444,0.053,0x312d29)
  for(let i=0;i<13;i++) {
    const x=(i-6)*1.168
    c.block(x,2.524,-d/2,0.077,0.142,d-0.31,0x454630)
    if(i%2===0) for(let j=0;j<4;j++) downlight(c,x,2.458,-1.022-j*2.29,0.106)
  }
  for(let j=0;j<8;j++) c.block(0,2.512,-0.853-j*1.196,w-0.419,0.102,0.062,0x434331)
  diningFurniture(b,dining,{wood:oak,top:0xd6ad6a,legs:0x49392e,fabric:0x654333,alternate:0x444434,stools:true})
  const bar=b.at({x:(service.x0+service.x1)/2, z:(service.z0+service.z1)/2,yaw:Math.PI})
  const span=service.x1-service.x0
  bar.block(0,0.477,0.671,span,0.91,0.643,oak,wood)
  bar.block(0,0.966,0.673,span,0.068,0.666,0xd7d1be,glaze)
  bar.block(0,0.902,0.994,span-0.022,0.019,0.03,honey,glow)
  bar.block(0,0.459,-0.732,span,0.866,0.525,oak)
  for(const x of [-1.946,-0.582,0.628,2.103]){
    espresso(bar,x,0.897,-0.794)
    cup(bar,x,1.003,0.72,ivory)
  }
  const order=plaque('ご注文','ORDER','#235040')
  terminal(bar,1.449,1,0.757,order)
  bar.stamp(order,1.861,0.713,1.004,1.284,0.288)
  bar.stamp(plaque('お渡し口','PICK UP','#285441'),-1.661,0.72,1.004,1.311,0.301)
  for (const [i,title] of ['TEA','ESPRESSO','COFFEE','BAKERY'].entries()) {
    const x=(i-1.5)*1.348
    bar.block(x,1.994,-0.959,1.283,0.82,0.074,black,wood)
    bar.stamp(plaque(title,'STARBUCKS','#262922','#fbecce',361,231),x,1.989,-0.909,1.22,0.774)
  }
  const printWall=print(774,246,(ctx,w,h)=>{
    ctx.fillStyle='#233f35'
    ctx.fillRect(0,0,w,h)
    for (let i=0;i<37;++i) {
      ctx.strokeStyle=i%2?'#c0b189':'#6a8a68'
      ctx.lineWidth=2
      ctx.beginPath()
      for (let j=0;j<=w;j+=8) ctx.lineTo(j,107+4*i+46*Math.sin(j*0.018+i*0.041))
      ctx.stroke()
    }
    label(ctx,'OSAKA',173,54,48,'#fff4d8',710,'center')
  })
  c.stamp(printWall,3.189,1.767,-d+0.202,4.277,1.358)
}

export function jrNorthShopsArt(scene:Scene) {
  const group = new Group()
  group.name = 'JR North Passage | coffee and convenience'
  scene.add(group)
  const b=new Shop(group)
  market(b)
  westReturn(b)
  windowCounter(b)
  coffeeRoom(b)
  const detail=b.compile()
  const doors=[
    automaticDoor(group,{...northHeart.entry.leaf,stripe:0x318459,height:2.351}),
    automaticDoor(group,{...northCoffee.door.leaf,trim:pine,stripe:0x748e73,height:2.261}),
  ]
  const devices=equipmentArt(group,[northHeart.atm])
  return (p:Pos,time:number)=>{
    const dist=Math.hypot(p.x-northHeart.site.x,p.z-z1)
    group.visible=p.y>=-2 && p.y<7 && dist<128
    if (!group.visible) return
    detail.visible=dist<47
    devices(p)
    for(const slide of doors) slide(p)
    if(detail.visible) for(const tick of b.ticks) tick(time)
  }
}
