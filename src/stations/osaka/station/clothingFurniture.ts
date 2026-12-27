import { contact, steel } from '../../../core/art.ts'
import { coat, fabric } from '../districts/interiors/garments.ts'
import { Shop, glaze, plaque, type Print, wood } from '../districts/interiors/interiorArt.ts'
import type { BoutiqueFixture } from './southCourtLayout.ts'

const ivory=0xf5f2e9, iron=0x403c38, black=0x211f1e, brass=0xc5a474
const warm=[0xa8926f,0xe6dac8,0xe5b9ae,0x515862,0xe6edf4,0xb2302e,0x8398b6,0x453b37]
const cool=[0xe8eae4,0x504751,0xdb2144,0x858395,0xefece2,0x455688,0x343b3e,0xaba293]
const smallTag=plaque('index','M','#fffbef','#13232f',99,107)
const blackTag=plaque('OPAQUE.CLIP','M','#292928','#fff4e4',112,96)
const pi=Math.PI
const loop=(b:Shop,x:number,y:number,z:number,w:number)=>{
  for(const s of [-1,1]) b.pipe(x+s*w/2,y,z,x+s*w*.36,y+0.135,z,0.021,0x594538)
  b.pipe(x-w*.36,y+0.134,z,x+w*.36,y+0.134,z,0.025,0x594538)
}

function handbag(b:Shop,x:number,y:number,z:number,color:number){
  b.soft(x,y+0.139,z,0.389,0.279,0.155,color,glaze)
  b.block(x,y+0.271,z,0.378,0.022,0.119,0x372a24)
  b.soft(x,y+0.169,z+0.078,0.331,0.163,0.019,color,glaze)
  b.block(x,y+0.109,z+0.092,0.047,0.045,0.012,brass,steel)
  for(const s of [-1,1]) loop(b,x,y+0.238,z+s*0.054,0.191)
}

function displayForm(b:Shop,y:number,color:number,trim:number,i:number,tag:Print) {
  const skirt=i%2===0
  b.round(0,y+0.039,0,0.478,0.053,0x877f70,steel)
  for (const s of [-1,1]){
    const u=s*0.098
    b.pipe(u,y+0.102,s*-0.031,u*0.88,y+0.892,0,skirt?0.115:0.167,skirt?ivory:trim)
    b.soft(u,y+0.098,0.082-s*0.031,0.155,0.113,0.272,black)
    b.oval(s*0.272,y+0.778,0,0.083,0.154,0.103,ivory)
  }
  if(skirt) {
    b.soft(0,y+0.696,0,0.439,0.488,0.25,trim,fabric)
    for (let j=0;j<6;j++) b.block(-0.176+j*0.07,y+0.685,0.124,0.024,0.416,0.028,trim,fabric)
  }
  coat(b,tag,y+0.767,color,0.982,2.839,i%3)
  b.round(0,y+1.491,0,0.113,0.177,ivory,glaze)
  b.oval(0,y+1.668,0.009,0.2,0.288,0.235,ivory,glaze)
  if(i%3===1) {
    b.oval(0,y+1.455,0,0.384,0.157,0.341,trim,fabric)
    b.soft(0.109,y+1.196,0.146,0.128,0.506,0.056,trim,fabric)
  }
}

function hangingRail(p:Shop, w:number, y:number, inks:number[], tag:Print, index:number) {
  for(const k of [-1,1]){
    const u=k*(w/2-0.044)
    p.pipe(u,y+0.019,0,u,y+1.615,0,0.029,iron,steel,true)
    p.block(u,y+0.045,0,0.082,0.052,0.681,black,steel)
  }
  p.block(0,y+1.601,0,w-0.039,0.034,0.035,iron,steel)
  const n=Math.max(2,Math.floor(w/0.173))
  for(let j=0;j<n;++j){
    const a=p.at({x:(j-(n-1)/2)*(w-0.183)/n,z:0,yaw:(j<2?1:-1)*1.527})
    const style=(index+Math.floor(j/3))%3
    const scale=style===1?1.051:0.968
    const h=y+1.479
    a.pipe(0,h,0,0,h+0.118,0,0.017,brass,steel)
    for(const s of [-1,1])a.pipe(0,h+0.008,0,s*0.226,h-0.096,0,0.019,0xb57c44)
    coat(a,tag,h-0.706*scale,inks[(index*5+Math.floor(j*0.516))%8],scale,1.025,style)
  }
}

export function clothingFurniture(b:Shop, r:BoutiqueFixture, pale:boolean, index:number){
  const {y,w,d}=r, p=b.at(r)
  const base=pale?0xcda47b:0x997352
  const tones=pale?warm:cool
  const tag=pale?smallTag:blackTag
  const top=y+0.026
  contact(p,0,y+0.025,0,w+0.161,d+0.095)
  switch(r.kind){
    case 'rail':{
      hangingRail(p,w,top,tones,tag,index)
      if (r.h>2) {
        p.block(0,y+2.045,-0.06,w-0.023,0.049,d-0.152,base,wood)
        for(let i=0; i<Math.floor(w/0.617);i++)
          handbag(p,-w/2+0.342+0.59*i,y+2.068,-0.039,tones[(i+index)%8])
      }
      break
    }
    case 'forms':{
      const count=Math.max(1,Math.floor(w/0.828))
      p.block(0,y+0.079,0,w-0.024,0.109,d-0.022,ivory)
      for(let i=0;i<count;i++) {
        const u=(i-(count-1)/2)*w/count
        const a=p.at({x:u,z:(i%2)*0.027,yaw:(i-1)*0.174})
        displayForm(a,y+0.139,tones[(i+index)%8],tones[(i+index+4)%8],i+index,tag)
      }
      break
    }
    case 'bags':{
      for(const s of [-1,1])p.block((w/2-0.036)*s,top+1.127,0,0.061,2.217,d-0.042,base,wood)
      const count=Math.floor(w/0.54)
      for(let j=0;j<5;++j) {
        const h=top+j*0.516
        p.block(0,h+0.061,0,w-0.031,0.058,d-0.04,pale?ivory:base,wood)
        for(let i=0;i<count;i++) handbag(p,(i-(count-1)/2)*(w-0.118)/count,h+0.091,0.013,tones[(i+j+index)%8])
      }
      break
    }
    case 'fold':{
      for(const s of [-1,1]) for(const t of [-1,1])
        p.block(s*(w/2-0.15),top+0.347,t*(d/2-0.103),0.036,0.689,0.043,black,steel)
      p.block(0,top+0.703,0,w-0.018,0.047,d-0.046,base,wood)
      p.block(0,top+0.13,0,w-0.227,0.038,d-0.106,iron)
      const n=Math.floor(w/0.513)
      for(let i=0;i<n;i++){
        const u=(i-(n-1)/2)*w/n
        for(let j=0;j<4;j++)p.soft(u,top+0.771+j*0.081,0,0.414,0.079,0.574,tones[(i+index)%8],fabric,j*0.012)
        p.block(u,top+1.054,-0.153,0.185,0.025,0.143,tones[(i+index)%8],fabric)
        p.stamp(tag,u+0.066,top+1.056,0.218,0.103,0.074,0,-pi/2)
        handbag(p,u,top+0.149,0,tones[(i+index+2)%8])
      }
    }
  }
}
