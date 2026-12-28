import { glow, label, steel } from '../../../core/art.ts'
import { glaze, print, type Shop } from '../districts/interiors/interiorArt.ts'

const ink=0x27262b, paper=0xfff8eb, silver=0xb7c0bf
export const exchange = print(311,167,(c,w,h)=>{
  c.fillStyle='#ffdb1e'
  c.fillRect(0,0,w,h)
  label(c,'MONEY',w/2,40,62,'#171717',920,'center',w-22)
  label(c,'EXCHANGE',w/2,97,51,'#171717',920,'center',w-14)
  label(c,'外貨両替　外币兑换',w/2,144,22,'#25221c',730,'center')
})

export function exchangeKiosk(f:Shop) {
  f.block(0,0.451,0,0.816,0.861,0.789,paper,steel)
  f.block(0,1.36,-0.038,0.825,1.027,0.738,ink,glaze)
  f.block(0,1.953,-0.048,0.838,0.533,0.774,ink)
  f.stamp(exchange,0,1.958,0.348,0.807,0.475)
  const display = f.screen(256,152,5,(c,frame)=>{
    c.fillStyle='#e4edeb'
    c.fillRect(0,0,256,152)
    c.fillStyle='#ffd31d'
    c.fillRect(0,0,256,41)
    label(c,'SMART EXCHANGE',128,21,26,'#232624',850,'center',231)
    label(c,['MONEY EXCHANGE','外貨両替','外币兑换'][frame%3],128,83,29,'#232624',710,'center',231)
    label(c,'JPY',128,126,18,'#516b6c',690,'center')
  })
  f.wall(0,1.377,0.337,0.612,0.361,0,display)
  for(const x of [-0.179,0.179]) {
    f.block(x,1.028,0.371,0.29,0.097,0.061,silver,steel)
    f.block(x,1.028,0.405,0.248,0.053,0.012,ink)
    f.block(x,1.08,0.397,0.192,0.014,0.013,0xb2ff9e,glow)
  }
  f.block(0,0.554,0.403,0.477,0.124,0.022,ink)
}
