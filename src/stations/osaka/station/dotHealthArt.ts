import * as T from 'three'
import { glow, label, steel } from '../../../core/art.ts'
import type { Pos } from '../../../core/world.ts'
import { Shop, glaze } from '../districts/interiors/interiorArt.ts'
import { signMaterial } from '../signage/index.ts'
import {
  dotHealthEntry, dotHealthPods, dotHealthSeats, healthRoom, scanRooms, type HealthPod,
} from './dotHealthLayout.ts'
import { automaticDoor } from './publicDoor.ts'

const white = 0xf5f8f9, blue = 0x063cb7, silver = 0x95a2ae, graphite = 0x273541
const pi = Math.PI
const frosted = new T.MeshStandardMaterial({
  color: 0x9faebb, transparent: true, opacity: 0.56, roughness: 0.67, depthWrite: false,
})

function wordmark() {
  return signMaterial('dothealth-wordmark', 2.5, 0.92, (c,w,h) => {
    c.strokeStyle = c.fillStyle = '#0855a6'
    c.lineWidth = h*0.036
    c.beginPath()
    c.roundRect(w*0.035,h*0.075,w*0.93,h*0.85,0.172*h)
    c.stroke()
    for (const t of [0,1]) {
      const x = w*(t ? 0.844 : 0.156), y = h*(t ? 0.075 : 0.925)
      c.clearRect(x-0.104*h,y-h*0.07,h*0.208,h*0.14)
      c.beginPath()
      c.arc(x,y,h*0.048,0,Math.PI*2)
      c.fill()
    }
    label(c,'DotHealth',w/2,h*0.5,h*0.516,'#064b99',700,'center',w*0.798)
  }, { transparent:true, pxPerMeter:250, role:'dothealth-logo', texts:['DotHealth'] })
}

function display(parent: T.Group) {
  const { x0, x1 } = healthRoom.display
  const width = 3.56, height = 2.02
  const panel = new T.PlaneGeometry(width,height)
  const images = [0,1].map((n) => {
    const ink = n ? '#1451ad' : '#ffffff', fill = n ? '#e7f3fd' : '#029ecd'
    const m = signMaterial('dothealth-film-'+n,width,height,(c,w,h) => {
      c.fillStyle = fill
      c.fillRect(0,0,w,h)
      label(c,'DotHealth',w*0.07,h*0.208,h*0.076,ink,650,'left')
      const lines = n ? ['DotHealth OSAKA', 'カラダ測定ポッド'] : ['駅ナカで', 'カラダ測定']
      lines.forEach((s,i) => label(c,s,w*0.07,h*(0.44+i*0.18),h*(n?0.091:0.133),ink,720,'left',w*0.465))
      c.strokeStyle = ink
      c.lineWidth = h*0.012
      c.beginPath()
      c.roundRect(w*0.64,h*0.18,w*0.226,h*0.636,h*0.064)
      c.stroke()
      if (n) {
        c.beginPath()
        c.roundRect(w*0.667,h*0.331,w*0.122,h*0.472,h*0.02)
        c.stroke()
        c.fillStyle = ink
        c.fillRect(w*0.8,h*0.464,w*0.027,h*0.101)
      } else {
        c.fillStyle = ink
        c.fillRect(w*0.672,h*0.32,w*0.163,h*0.196)
        for (const s of [-1,1]) {
          const x = w*(0.753+s*0.066)
          c.beginPath()
          c.arc(x,h*0.655,h*0.045,0,2*pi)
          c.fill()
          c.beginPath()
          c.moveTo(x,h*0.804)
          c.lineTo(x+s*h*0.067,h*0.9)
          c.stroke()
        }
      }
    }, { role:'dothealth-display', texts:['DotHealth','カラダ測定'], pxPerMeter:170 })
    const face = new T.Mesh(panel,m)
    face.rotation.y = pi
    face.position.set((x0+x1)/2 - 0.83,1.365,-42.996)
    parent.add(face)
    return face
  })
  return (time: number) => {
    images[0].visible = Math.floor(time/6)%2 === 0
    images[1].visible = !images[0].visible
  }
}

function frontage(b: Shop) {
  const { x0, x1, z0, wall, display } = healthRoom
  const door = dotHealthEntry
  const top = 2.565
  const logo = wordmark()
  for (const { x0:a, x1:c } of [healthRoom, display]) {
    const cx = (a+c)/2
    b.block(cx,3.286,-42.77,c-a-0.032,1.439,0.356,white)
    b.soft(cx,3.275,-42.964,2.584,0.954,0.04,0xd8efff,glow)
    b.wall(cx,3.275,-42.992,2.5,0.92,pi,logo)
  }
  b.block((display.x0+display.x1)/2,top/2,-42.758,display.x1-display.x0-0.024,top,0.341,blue,glaze)
  // A flush service door and latch, not a second opening behind the LCD.
  b.block(20.91,1.075,-42.935,1.13,2.15,0.02,0x00306b)
  b.block(20.91,1.076,-42.949,1.103,2.116,0.013,blue,glaze)
  b.block(20.459,1.03,-42.961,0.028,0.156,0.031,silver,steel)
  const screen = (display.x0+display.x1)/2 - 0.83
  b.block(screen,1.365,-42.957,3.616,2.086,0.061,0x183971)
  for (const s of [-1,1]) {
    const span = (x1-x0-door.width)/2-wall
    const x = door.x + s*(door.width+span)/2
    b.block(x,top/2,(z0 + door.z + 0.14)/2,span,top,door.z+0.14-z0,blue,glaze)
    b.wall(x,1.369,z0-0.009,1.66,1.575,pi,
      signMaterial('dothealth-bay-'+s,1.66,1.575,(c,w,h) => {
        c.strokeStyle = '#f7fbff'
        c.lineWidth = 2
        if (s > 0) {
          const pts = [[0.04,0.302],[0.375,0.302],[0.375,0.078],[0.981,0.078],[0.981,0.369],
            [0.743,0.369],[0.743,0.486],[0.925,0.486],[0.925,0.932],[0.258,0.932],[0.258,0.632],[0.04,0.632]]
          c.beginPath()
          for (const [u,v] of pts) c.lineTo(w*u,h*v)
          c.closePath()
          c.stroke()
          label(c,'DotHealth OSAKA',w*0.672,h*0.216,h*0.054,'#ffffff',700,'center',w*0.53)
          label(c,'カラダ測定ポッド',w*0.387,h*0.443,h*0.064,'#ffffff',650,'center',w*0.61)
          for (let i=0; i<5; ++i) c.fillRect(w*0.327,h*(0.663+i*0.04),w*(0.48-i%3*0.06),2)
        } else {
          for (const [i,title] of ['カラダ測定サービス','受付　Reception'].entries()) {
            const v = h*(0.382+i*0.24)
            c.strokeRect(w*0.099,v-h*0.046,w*0.076,h*0.103)
            label(c,title,w*0.234,v,h*0.063,'#f8faff',650,'left',w*0.73)
            c.fillRect(w*0.088,v+h*0.108,w*0.79,2)
          }
        }
      },{ transparent:true, role:'dothealth-front', texts:['DotHealth OSAKA','カラダ測定ポッド'] }))
  }
}

function bodyTerminal(b: Shop, back: number, u: number) {
  b.block(0,0.464,back-0.163,1.416,0.855,0.324,0xd8dee2)
  b.soft(0,0.924,back-0.133,1.409,0.091,0.325,white,glaze)
  b.block(u,0.977,back-0.148,0.177,0.017,0.114,graphite,glaze)
  for (const d of [-1,1]) {
    for (let k=0; k<3; k++)
      b.block(u+d*0.24,0.979,back-0.101-k*0.045,0.109,0.018,0.026,silver,steel)
    b.block(u+d*0.44,1.467,back-0.218,0.13,0.974,0.111,0xe1e8eb)
    b.soft(u+d*0.44,1.471,back-0.155,0.089,0.862,0.026,0xdff1ff,glow)
  }
  b.soft(u,1.49,back-0.251,0.566,0.987,0.118,white,glaze)
  b.wall(u,1.49,back-0.181,0.452,0.698,0,
    signMaterial('dothealth-terminal',0.452,0.698,(c,w,h) => {
      c.fillStyle = '#f3f7fc'
      c.fillRect(0,0,w,h)
      label(c,'カラダ測定ポッド',w/2,h*0.12,w*0.084,'#153457',800,'center',w*0.93)
      label(c,'DotHealth OSAKA',w/2,h*0.217,w*0.056,'#2659a1',710,'center')
      c.fillStyle = '#3b7eca'
      c.lineWidth = w*0.012
      c.strokeStyle = '#3b7eca'
      for (const d of [-1,1]) {
        const x = w*(0.5+d*0.182)
        c.strokeRect(x-w*0.16,h*0.366,w*0.32,h*0.321)
        c.beginPath()
        c.arc(x,h*0.524,w*0.105,0,2*pi)
        c.stroke()
        label(c,d < 0 ? '1' : '2',x,h*0.524,w*0.121,'#375e91',700,'center')
      }
      label(c,'足元のマーク',w/2,h*0.804,w*0.075,'#284364',660,'center')
    },{ name:'Pod terminal', theme:'jrWhite', role:'dothealth-terminal', texts:['カラダ測定ポッド'] }))
  for (const v of [1.079,1.916]) b.pipe(u,v,back-0.196,u,v,back-0.172,0.023,graphite)
  for (const [i,z] of [0.408,-0.106].entries()) {
    const plate = signMaterial('dothealth-floor-'+i,0.4,0.4,(c,w,h) => {
      c.fillStyle = '#ebedef'
      c.fillRect(0,0,w,h)
      c.strokeStyle = '#878f97'
      c.lineWidth = w*0.025
      c.beginPath()
      c.arc(w/2,h/2,w*0.295,0,2*pi)
      c.stroke()
      label(c,String(i+1),w/2,h/2,w*0.34,'#707e89',630,'center')
    }, { lit:false, role:'dothealth-position', texts:[String(i+1)] })
    b.block(u,0.053,z,0.415,0.01,0.415,silver,steel)
    b.block(u,0.062,z,0.4,0.4,1,0xffffff,plate,0,-pi/2,0,tile)
  }
}

const tile = new T.PlaneGeometry(1,1)
function drawPod(b: Shop, pod: HealthPod) {
  const { w,d,h,wall,front,back,hinge,edge,leaf,no } = pod
  const u = (hinge+edge)/2
  b.block(0,h-0.049,0,w,0.098,d,white)
  b.block(0,h-0.114,0,w-0.342,0.026,0.318,0xe7f5ff,glow)
  b.block(0,0.032,0,w,0.038,d,0xf1f3f7)
  b.block(0,h/2,-d/2+wall/2,w-2*wall,h-0.108,wall,white)
  for (const s of [-1,1]) {
    b.block(s*(w-wall)/2,h/2,0,wall,h,d,0xeff1f3,glaze)
    b.block(s*(w-wall)/2,h-0.021,0,wall+0.006,0.036,d+0.008,silver,steel)
    b.block(s*(w-wall)/2,0.064,0,wall+0.009,0.092,d+0.012,silver,steel)
    const x = s < 0 ? (-w/2+edge)/2 : (hinge+w/2)/2
    const width = s < 0 ? w/2+edge : w/2-hinge
    b.soft(x,1.078,front,width,2.083,wall,0xe4e9ee,glaze)
    b.block(s < 0 ? edge : hinge,1.055,front,0.044,2.006,wall+0.007,silver,steel)
  }
  b.block(0,2.269,front,w-2*wall,0.39,wall,white,glaze)
  b.block(u,2.062,front,hinge-edge,0.047,wall+0.007,silver,steel)
  b.block(u,0.052,front,hinge-edge,0.044,wall+0.006,0xe5f0ff,glow)
  b.block(hinge+0.202,1.37,front+0.082,0.164,0.437,0.036,graphite,glaze)
  b.block(hinge+0.206,1.226,front+0.105,0.065,0.009,0.011,0x3ad9d9,glow)
  b.block(hinge+0.202,1.053,front+0.079,0.184,0.148,0.018,0x208ab5)
  b.soft(0.33,2.296,front+0.036,0.973,0.256,0.126,0x0751a7,glaze)
  b.wall(0.33,2.296,front+0.109,0.913,0.207,0,signMaterial('dothealth-pod-'+no,0.913,0.207,(c,w,h) => {
    c.fillStyle = '#0b4eaa'
    c.fillRect(0,0,w,h)
    label(c,'カラダ測定ポッド',w*0.406,h/2,h*0.358,'#fff',770,'center',w*0.736)
    label(c,no,w*0.892,h/2,h*0.56,'#fff',710,'center',w*0.144)
  },{ role:'dothealth-pod', texts:['カラダ測定ポッド',no] }))
  bodyTerminal(b,back,u)

  // The smoked leaf is hinged on the right. Its open pose and jamb
  // coordinates are shared with the baked collision mesh.
  const slab = b.at({x:leaf.u,z:leaf.v,yaw:leaf.yaw})
  const cy = leaf.h/2 + 0.051
  slab.block(0,cy,0,leaf.w-0.061,leaf.h-0.09,0.027,0xc2ccd6,frosted)
  for (const s of [-1,1]) {
    slab.block(s*(leaf.w/2-0.019),cy,0,0.038,leaf.h-0.058,0.064,silver,steel)
    slab.block(0,cy+s*(leaf.h/2-0.031),0,leaf.w-0.038,0.062,0.064,silver,steel)
    slab.block(-leaf.w/2+0.081,1.013,s*0.092,0.027,0.405,0.031,silver,steel)
    for (const dy of [-0.176,0.176])
      slab.block(-leaf.w/2+0.081,1.013+dy,s*0.062,0.029,0.024,0.064,silver,steel)
    slab.block(leaf.w/2,cy+s*0.671,0,0.036,0.129,0.087,graphite,steel)
  }
}

export function healthPodArt(parent: T.Group, pod: HealthPod) {
  const g = new T.Group()
  g.name = pod.id
  g.position.set(pod.x,pod.y,pod.z)
  g.rotation.y = pod.yaw
  parent.add(g)
  const b = new Shop(g)
  drawPod(b,pod)
  const detail = b.compile()
  return (p: Pos) => {
    detail.visible = Math.abs(p.y-pod.y) < 8 && Math.hypot(p.x-pod.x,p.z-pod.z) < 45
  }
}

function reception(b: Shop) {
  const { desk, x0, x1, z0, wall, curtains } = healthRoom
  const cx = (x0+x1)/2, floorZ = (z0+curtains)/2
  const depth = curtains-z0, width = x1-x0-2*wall
  b.block(cx,0.018,floorZ,width,0.018,depth,0xe9eef2,glaze)
  for (let x = x0+wall; x < x1-wall; x+=0.83)
    b.block(x,0.029,floorZ,0.007,0.003,depth,0xb9c2cb)
  for (let z = z0+0.15; z < curtains; z+=0.83)
    b.block(cx,0.029,z,width,0.003,0.007,0xb9c2cb)
  b.block(cx,3.954,floorZ,width,0.116,depth,0xf0f3f6)
  for (const x of [24.15,26.5,28.67]) {
    b.block(x,3.884,floorZ,0.081,0.024,depth-0.08,0x9aa4b5,steel)
    b.block(x,3.868,floorZ,0.043,0.015,depth-0.26,0xe2f2ff,glow)
    for (let z = -41.73; z < curtains; z+=1.86) {
      b.round(x+0.317,3.88,z,0.12,0.029,silver,steel)
      b.round(x+0.317,3.862,z,0.081,0.012,0xe6f8ff,glow)
    }
  }
  for (const s of [-1,1]) {
    const x = cx+s*(width+wall)/2
    b.block(x,2.008,floorZ,wall,4.016,depth,white)
    b.block(x-s*wall/2,0.085,floorZ,0.04,0.11,depth-0.014,silver,steel)
  }
  const span = desk.x1 - desk.x0
  const back = desk.z1-0.11
  const centre = (desk.x0+desk.x1)/2
  b.block(centre,1.295,back,span,2.556,0.194,white)
  b.block(centre,2.929,back,span,0.728,0.192,white)
  for (let i=0;i<3;++i) {
    const x = desk.x0+(i+0.5)*span/3
    b.block(x,1.24,back-0.121,span/3-0.034,2.27,0.04,blue,glaze)
    b.block(x,2.46,back-0.094,span/3,0.075,0.11,silver,steel)
  }
  b.block(centre,2.665,back-0.774,span,0.172,1.72,white)
  b.block(centre,2.57,back-1.427,span-0.1,0.032,0.076,0xf2f7ff,glow)
  b.block(desk.x0+0.059,1.239,(desk.z0+desk.z1)/2,0.123,2.42,desk.z1-desk.z0-0.42,blue,glaze)
  b.soft(centre,0.556,desk.z0+0.332,span-0.068,0.995,0.63,white,glaze)
  b.block(centre,0.065,desk.z0+0.329,span-0.268,0.071,0.528,0xe7f6ff,glow)
  b.soft(centre,1.063,desk.z0+0.33,span-0.024,0.057,0.682,white)
  b.wall(centre,0.646,desk.z0-0.017,1.197,0.441,pi,wordmark())
  b.block(centre+0.45,1.116,desk.z0+0.363,0.365,0.048,0.198,silver,steel)
  b.block(centre+0.45,1.254,desk.z0+0.34,0.347,0.235,0.046,graphite,steel,0,-0.204)
  b.block(centre+0.45,1.258,desk.z0+0.364,0.314,0.196,0.012,0x2369ad,glaze,0,-0.204)
  b.block(centre-0.74,1.114,desk.z0+0.257,0.28,0.042,0.185,0xd1e6f6)
  b.block(centre-0.745,1.139,desk.z0+0.257,0.23,0.011,0.143,0x145aaf)
  b.block(23.765,1.735,-37.3,1.17,3.42,0.258,blue)
  b.wall(23.765,1.628,-37.442,0.813,0.55,pi,
    signMaterial('dothealth-wayfinding',0.813,0.55,(c,w,h) => {
      c.fillStyle='#ffffff'
      c.fillRect(w*0.197,h*0.27,w*0.68,h*0.025)
      c.lineWidth=h*0.026
      c.strokeStyle='#ffffff'
      c.beginPath()
      c.moveTo(w*0.293,h*0.112)
      c.lineTo(w*0.184,h*0.282)
      c.lineTo(w*0.293,h*0.452)
      c.stroke()
      label(c,'カラダ測定ポッド',w/2,h*0.67,w*0.092,'#fff',680,'center',w*0.928)
      label(c,'DotHealth',w/2,h*0.87,w*0.077,'#fff',610,'center')
    },{ role:'dothealth-turn', texts:['カラダ測定ポッド'], transparent:true }))
  for (const s of dotHealthSeats) {
    b.round(s.x,0.074,s.z,0.438,0.087,graphite)
    b.round(s.x,0.251,s.z,0.533,0.332,0xbac4ca)
    b.round(s.x,0.399,s.z,0.54,0.015,0xb1b9c3)
    b.round(s.x,0.439,s.z,0.529,0.062,0xd3d9dc)
  }
  const [first, second] = dotHealthPods
  const widthPod = first.d
  for (const [start,end] of [[desk.z1,first.z-first.w/2],[first.z+first.w/2,second.z-second.w/2]]) {
    b.block(first.x,1.28,(start+end)/2,widthPod-0.009,2.47,end-start-0.007,blue,glaze)
  }
  b.block(first.x,2.691,(desk.z1+second.z+second.w/2)/2,widthPod+0.115,0.312,
    second.z+second.w/2-desk.z1,white)
  b.block(first.x-widthPod/2,2.526,(desk.z1+second.z+second.w/2)/2,0.074,0.016,
    second.z+second.w/2-desk.z1-0.09,0xf6f8ff,glow)
}

function scanbe(b: Shop) {
  const { scan, curtains, x0, x1, wall, z1 } = healthRoom
  const width = x1-x0-2*wall, cx = (x0+x1)/2
  const salmon = 0xeb8c87
  const show = signMaterial('dothealth-scanbe',2.43,0.633,(c,w,h) => {
    c.fillStyle='#fff7f2'
    c.fillRect(0,0,w,h)
    label(c,'SCANBE',w/2,h*0.35,h*0.439,'#d34746',830,'center')
    label(c,'2026.12.02   –   2027.02.28',w/2,h*0.782,h*0.203,'#813741',660,'center',w*0.923)
  }, { role:'dothealth-scanbe', texts:['SCANBE'] })
  b.block(cx,1.964,(curtains+z1)/2+0.187,width,3.918,z1-curtains-0.376,0xead4cc)
  b.block(cx,3.002,curtains+0.174,width,1.876,0.348,0xf8eee9)
  b.wall(cx,2.878,curtains-0.013,3.48,0.905,pi,show)
  for (const x of [x0+wall+0.167,cx,x1-wall-0.167]) {
    b.block(x,1.058,curtains+0.175,0.338,2.07,0.35,0xffeeeb)
    b.block(x,1.061,curtains-0.012,0.026,2.059,0.018,0xffdfc6,glow)
  }
  for (const [i,x] of scanRooms.entries()) {
    for (let k=0;k<24;++k) {
      const v = (k%2===0 ? 1 : -1)
      b.block(x+(k-11.5)*0.127,1.074,curtains+0.098,0.17,1.984,0.032,
        v>0 ? 0xde9797 : 0xf1b6af,undefined,v*0.67)
    }
    b.block(x,2.075,curtains+0.075,3.04,0.089,0.124,salmon)
    const n = String(i+1)
    b.wall(x,2.219,curtains-0.014,0.638,0.168,pi,
      signMaterial('scanbe-bay-'+n,0.638,0.168,(c,w,h) => {
        c.fillStyle='#ba5759'
        c.fillRect(0,0,w,h)
        label(c,'SCANBE   0'+n,w/2,h/2,h*0.479,'#ffefee',780,'center')
      },{ role:'scanbe-curtain', texts:['SCANBE',n] }))
  }
  const x = scan.x1 - 0.249, z = (scan.z0+scan.z1)/2
  b.block(scan.x0+0.085,1.501,z,0.164,2.998,scan.z1-scan.z0,0xf9dfda)
  b.wall(scan.x0+0.18,2.329,z,1.932,0.505,pi/2,show)
  b.soft(x,0.546,z,0.481,0.97,2.338,0xfff4ee)
  b.block(x,1.038,z,0.512,0.061,2.369,salmon)
  b.block(x,0.065,z,0.359,0.054,2.183,0xffdbb7,glow)
  for (const d of [-1,1]) {
    b.block(scan.x0+0.65,0.533,z+d*1.061,1.22,0.987,0.174,white)
    b.block(x,1.086,z+d*0.731,0.286,0.049,0.182,0xf7c4ad)
  }
  b.block(x,1.131,z,0.093,0.129,0.183,silver,steel)
  b.block(x,1.273,z,0.036,0.23,0.35,graphite,steel,0,0,0.183)
  b.block(x+0.02,1.274,z,0.022,0.193,0.31,0xeabdbc,glaze,0,0,0.183)
}

export function dotHealthArt(parent: T.Group) {
  const room = new T.Group()
  room.name = 'DotHealth OSAKA'
  parent.add(room)
  const b = new Shop(room)
  frontage(b)
  reception(b)
  for (const pod of dotHealthPods) drawPod(b.at(pod),pod)
  scanbe(b)
  const detail = b.compile()
  const entrance = automaticDoor(room,dotHealthEntry)
  const film = display(room)
  return (p: Pos, time = 0) => {
    detail.visible = Math.abs(p.y) < 8 && Math.hypot(p.x-dotHealthEntry.x,p.z-dotHealthEntry.z) < 49
    entrance(p)
    film(time)
  }
}
