import { type Color, contact, steel } from '../../../core/art.ts'
import { glaze, Shop, wood } from '../districts/interiors/interiorArt.ts'
import { cup } from '../districts/interiors/interiorDining.ts'
import { cushion, type DiningArea } from './diningLayout.ts'

const iron = 0x3b3732, brass = 0xb69a6e

type Finish = {
  wood: Color
  fabric: Color
  top: Color
  alternate?: Color
  legs?: Color
  stools?: boolean
}

// Contrasting piping and the recessed apron sit inside the collision
// envelope. Seat orientation is shared with the player's seated pose.
export function diningFurniture(b: Shop, room: DiningArea, palette: Finish) {
  const y = room.y
  const leg = palette.legs ?? iron
  for (const [i,t] of room.tables.entries()) {
    const p = b.at(t)
    const bar = t.kind==='counter'
    const d = bar ? 0.54 : 0.691, w = t.w - 0.054
    const height = bar ? 0.784 : 0.736, z = bar ? -0.283 : 0
    const top = y + height
    if (t.kind==='round') {
      p.round(0,top-0.026,z,0.653,0.05,palette.top,glaze)
      p.round(0,top-0.057,z,0.636,0.027,brass,steel)
    } else {
      p.block(0,top-0.028,z,w,0.054,d,palette.top,wood)
      p.block(0,top-0.072,z,w-0.064,0.038,d-0.082,palette.wood,wood)
    }
    if (bar) {
      p.block(0,y+0.354,-0.495,t.w-0.081,0.71,0.11,palette.wood,wood)
      for (const u of [w/2-0.04,-w/2+0.04])
        p.block(u,y+0.357,z,0.039,0.714,0.418,leg,steel)
    } else {
      p.block(0,y+0.349,z,0.066,0.661,0.066,leg,steel)
      p.round(0,y+0.046,z,0.36,0.032,leg,steel)
      if (i%3===0) {
        p.block(w*0.293,top+0.092,0,0.124,0.18,0.067,0xded8c7)
        p.block(w*0.293,top+0.061,0,0.145,0.12,0.097,palette.wood,wood)
      }
    }
    if (i%4===1) cup(p,0,top,z,0xfbf9e9)
    if (i%5===2) {
      p.round(-0.116,top+0.012,z,0.24,0.026,0xfff5e6,glaze)
      p.oval(-0.123,top+0.076,z,0.174,0.105,0.124,0xc58243)
    }
    contact(p,0,y+0.022,0,t.w+0.19,t.d)
    const tone = i%3===0 && palette.alternate ? palette.alternate : palette.fabric
    for (const s of t.seats) {
      const q = b.at(s)
      if (bar && palette.stools) {
        q.round(0,y+0.242,0,0.073,0.401,leg,steel)
        q.round(0,y+0.052,0,0.293,0.037,leg,steel)
        q.round(0,y+cushion-0.044,0,0.449,0.088,tone)
        q.block(0,y+0.564,-0.204,0.032,0.264,0.028,leg,steel)
        q.soft(0,y+0.696,-0.219,0.395,0.148,0.075,tone)
      } else if (t.kind==='booth') {
        q.block(0,y+0.222,0,0.625,0.387,0.396,palette.wood,wood)
        q.soft(0,y+cushion-0.053,0,0.64,0.106,0.521,tone)
        q.soft(0,y+0.771,-0.249,0.643,0.568,0.088,tone)
        q.block(0,y+1.069,-0.248,0.642,0.036,0.103,palette.wood,wood)
      } else {
        for (const x of [-0.186,0.186]) {
          q.block(x,y+0.222,0.18,0.043,0.395,0.044,palette.wood,wood)
          q.block(x,y+0.452,-0.182,0.043,0.85,0.044,palette.wood,wood)
        }
        q.block(0,y+0.406,0,0.463,0.066,0.452,palette.wood,wood)
        q.soft(0,y+cushion-0.028,0,0.459,0.056,0.44,tone)
        q.soft(0,y+0.813,-0.214,0.467,0.168,0.068,tone)
        q.block(0,y+0.902,-0.216,0.486,0.031,0.054,palette.wood,wood)
      }
    }
  }
}
