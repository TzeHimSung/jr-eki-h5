import * as T from 'three'
import { Batch, canvas, glow, steel } from '../../../core/art.ts'
import type { Pos, Rect } from '../../../core/world.ts'
import { glaze, wood } from '../districts/interiors/interiorArt.ts'
import { drawPictogram, signMaterial, umedaFaceMaterial } from '../signage/index.ts'
import { automaticDoor } from './publicDoor.ts'
import { drawCareBasins, drawCareMirror, drawCareUrinals, rounded } from './careFixtures.ts'
import { careReturns, centralAccessible, centralWashrooms, type CareSuite } from './centralCareLayout.ts'

const white = 0xf8f8f3, black = 0x26272c, steelGrey = 0xbcc6c7
const quarter = Math.PI / 2
const tile = new T.MeshStandardMaterial({ roughness: 0.48, metalness: 0.04 })
const ring = new T.TorusGeometry(0.5, 0.092, 8, 32)
const bowl = new T.LatheGeometry([
  [0, -0.5], [0.218, -0.5], [0.282, -0.428], [0.45, 0.021], [0.50, 0.39],
  [0.482, 0.49], [0.414, 0.5], [0.387, 0.374], [0.251, -0.073], [0.128, -0.19], [0, -0.192],
].map(([x,y]) => new T.Vector2(x,y)), 28)
const disc = new T.CylinderGeometry(0.5,0.5,1,22)

function floorTiles(b: Batch, x: number, z: number, w: number, d: number, finish: CareSuite['site']['finish']) {
  const map = canvas(128,128,(c) => {
    c.fillStyle = finish === 'checker' ? '#96918a' : '#aeb0ab'
    c.fillRect(0,0,128,128)
    for (const u of [0,64]) for (const v of [0,64]) {
      c.fillStyle = finish === 'checker' ? (u===v ? '#393939' : '#e5e3da') :
        finish === 'light' ? '#dbddd6' : '#585b59'
      c.fillRect(u+0.75,v+0.75,62.5,62.5)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(w / 0.61,d / 0.61)
  map.anisotropy = 4
  const material = new T.MeshStandardMaterial({ map, roughness: 0.51 })
  const floor = new T.Mesh(new T.PlaneGeometry(w,d), material)
  floor.rotation.x = -quarter
  floor.position.set(x,0.018,z)
  floor.receiveShadow = true
  b.parent.add(floor)
}

function icon(type: 'restroomM'|'restroomF'|'wheelchair') {
  return signMaterial('ticket-hall-care-'+type,0.518,0.62,(c,w,h) => {
    c.fillStyle = type === 'restroomM' ? '#135788' : type === 'restroomF' ? '#a72447' : '#177460'
    c.fillRect(0,0,w,h)
    drawPictogram(c,w/2,h/2,w*0.91,type,'#ffffff')
  },{ lit:true,role:'jr-restroom-sign',name:'Washroom '+type })
}

function portal(b: Batch, suite: CareSuite) {
  const { centre, door: { width, height }, inner, side, site: { h } } = suite
  const cap = height+0.141
  // The central room is recessed behind the concourse pier. The fascia
  // needs to sit at the mouth of the recess, not behind the pier.
  const recess = suite === centralAccessible ? 1.049 : 0
  b.block(centre,(h+cap)/2,-0.07,width,h-cap,0.14,white)
  b.block(centre,cap-0.07,-0.055,width,0.143,0.118,steelGrey,steel)
  for (const end of [-1,1]) {
    b.block(centre+end*(width/2+0.021),height/2,-0.086,0.044,height,0.218,steelGrey,steel)
    const onReturn = end < 0 || recess > 0
    const yaw = onReturn ? -side*quarter : 0
    const x = onReturn ? side*(inner-0.021) : centre-side*(width/2+0.276)
    const z = onReturn ? end*0.543 : 0.023
    const key = (u: number, y: number, v: number, w: number, h: number, d: number, color: number, tilt = 0) => {
      const [px,pz] = onReturn ? [x-side*v,z+side*u] : [x+u,z+v]
      b.block(px,y,pz,w,h,d,color,v ? glaze : steel,yaw,0,tilt)
    }
    key(0,1.075,0,0.19,0.468,0.037,steelGrey)
    for (const i of [-1,1]) {
      key(0,1.075+i*0.097,0.025,0.159,0.14,0.021,i===1 ? 0x01754e : 0xcc7943)
      for (const arrow of [-1,1]) {
        const x = arrow*0.047
        key(x,1.075+i*0.097,0.039,0.012,0.056,0.01,white)
        for (const s of [-1,1])
          key(arrow*0.026,1.075+i*0.097+s*0.011,0.04,0.038,0.008,0.008,white,-s*arrow*i*0.56)
      }
    }
  }
  if (recess) {
    b.block(centre,2.761,recess/2,width,0.643,recess,white,tile)
    b.block(centre,2.432,0.586,width-0.204,0.022,0.053,0xe7f4fa,glow)
    // A small green identification plate on the north face of the pier.
    b.wall(0.246,1.728,0.674,0.518,0.62,quarter,icon('wheelchair'))
  } else b.wall(centre-side*(width/2+0.352),1.84,0.015,0.518,0.62,0,icon('wheelchair'))
  b.block(centre,2.68,recess+0.031,2.098,0.454,0.08,black)
  b.wall(centre,2.68,recess+0.074,2.044,0.411,0,
    umedaFaceMaterial({jp:'多機能トイレ',en:'Accessible Restroom',icons:['wheelchair'],align:'center'},
      2.044,0.411,'jrDark','Accessible restroom'))
}

// The folding rail stands upright on its hinge, across from the fixed
// L rail. Mirror the whole fixture assembly, not just the door sign.
function sanitaryFixtures(b: Batch, suite: CareSuite) {
  const { back, inner, side, bowl: pan, ostomy } = suite
  const x = pan.u
  b.block(x,0.35,back+0.216,0.438,0.301,0.382,white,glaze,0,0,0,rounded)
  b.block(x,0.295,back+0.486,0.463,0.309,0.604,white,glaze,0,0,0,bowl)
  b.block(x,0.451,back+0.486,0.391,0.51,0.263,white,glaze,0,quarter,0,ring)
  b.block(x,0.827,back+0.127,0.389,0.452,0.142,0xe7e9e1,glaze,0,0,0,rounded)
  const hinge = x-side*0.484
  b.block(hinge,0.704,back+0.057,0.185,0.348,0.071,steelGrey,steel)
  b.pipe(hinge-side*0.12,0.812,back+0.091,hinge+side*0.12,0.812,back+0.091,0.075,steelGrey,steel)
  for (const offset of [-0.047,0.047])
    b.pipe(hinge+offset,0.81,back+0.106,hinge+offset,1.504,back+0.106,0.036,steelGrey,steel)
  b.pipe(hinge-0.047,1.504,back+0.106,hinge+0.047,1.504,back+0.106,0.036,steelGrey,steel)
  b.block(hinge,0.207,back+0.201,0.212,0.339,0.211,steelGrey,steel,0,0,0,disc)
  b.block(hinge,0.382,back+0.201,0.216,0.025,0.215,black,glaze,0,0,0,disc)
  const rail = (inner-0.286)*side
  for (const v of [0.275,0.855])
    b.pipe(side*inner,0.703,back+v,rail,0.703,back+v,0.031,steelGrey,steel)
  b.pipe(rail,0.703,back+0.275,rail,0.703,back+0.873,0.036,steelGrey,steel)
  b.pipe(rail,0.703,back+0.873,rail,1.499,back+0.873,0.036,steelGrey,steel)
  b.pipe(rail,1.499,back+0.873,side*inner,1.499,back+0.873,0.036,steelGrey,steel)
  b.block(side*(inner-0.109),0.926,back+0.555,0.201,0.216,0.29,white,glaze,0,0,0,rounded)
  for(const v of [0.209,0.602]) {
    b.block(side*(inner-0.016),1.229,back+v,0.042,0.103,0.155,steelGrey,steel)
    b.block(side*(inner-0.047),1.229,back+v,0.021,0.057,0.076,0x218669,glaze)
  }

  const ox = ostomy.u
  b.block(ox,0.733,back+0.305,0.548,0.394,0.531,white,glaze,0,0,0,bowl)
  b.block(ox,0.913,back+0.099,0.55,0.408,0.095,white,glaze,0,0,0,rounded)
  b.block(ox,0.373,back+0.19,0.173,0.383,0.201,white,glaze,0,0,0,rounded)
  b.pipe(ox,1.102,back+0.134,ox,1.142,back+0.134,0.044,steelGrey,steel)
  b.pipe(ox,1.142,back+0.134,ox,1.142,back+0.313,0.034,steelGrey,steel)
  b.pipe(ox,1.142,back+0.313,ox,1.087,back+0.313,0.034,steelGrey,steel)
  drawCareMirror(b,ox,back+0.045,0,0.522)
  b.wall(ox,2.416,back+0.027,1.14,0.232,0,
    umedaFaceMaterial({jp:'オストメイト',en:'Ostomy Basin',align:'center'},1.14,0.232,'jrDark','Ostomy basin'))
  const u = side*(inner-0.244), vz = suite.wash.v
  drawCareMirror(b,side*(inner-0.045),vz,-side*quarter,0.594)
  b.block(u,0.695,vz,0.462,0.227,0.602,white,glaze,0,0,0,bowl)
  b.block(side*(inner-0.068),0.852,vz,0.103,0.18,0.59,white,glaze,0,0,0,rounded)
  b.pipe(side*(inner-0.093),0.891,vz,u,0.89,vz,0.043,steelGrey,steel)
  b.pipe(u,0.89,vz,u,0.84,vz,0.037,steelGrey,steel)
  b.pipe(u,0.64,vz,u,0.338,vz,0.053,steelGrey,steel)
  b.pipe(u,0.338,vz,side*inner,0.338,vz,0.053,steelGrey,steel)
}

function careBench(b: Batch, suite: CareSuite) {
  const { changing: {u,v,d,w}, side, inner, mat } = suite
  const baby = suite.site.changing === 'infant'
  const high = baby ? 0.893 : 0.725
  b.block(u,high/2,v,w*0.76,high-0.1,d-0.085,0x90877c,wood)
  b.block(u,high-0.092,v,w,0.08,d,steelGrey,steel)
  b.block(u,high,v,w,0.144,d,0xedeada,glaze,0,0,0,rounded)
  for (const end of [-1,1]) {
    b.block(u,high+0.068,v+end*(d/2-0.059),w,0.16,0.116,white,glaze,0,0,0,rounded)
    b.block(u,high+0.075,v+end*d*0.18,w-0.04,0.015,0.044,0x727a83)
    b.block(u,high+0.085,v+end*d*0.18,0.098,0.02,0.068,0x3e4651,steel)
  }
  b.block(-side*(inner-0.017),high+0.215,v,0.051,0.503,d,white,glaze)
  const label = baby ? 'おむつ交換台' : '大型多目的シート'
  b.wall(-side*(inner-0.016),1.646,v,1.24,0.281,side*quarter,umedaFaceMaterial(
    {jp:label,en:baby ? 'Baby Changing Table' : 'Adult Changing Bench',align:'center'},
    1.24,0.281,'jrDark','Changing table '+label))
  if (mat) {
    b.block(mat.u,0.449,mat.v,mat.w,0.786,mat.d,white,glaze,0,0,0,rounded)
    b.block(mat.u,0.58,mat.v-mat.d/2,0.252,0.051,0.056,black)
    b.wall(mat.u,1.17,-0.173,0.688,0.192,Math.PI,umedaFaceMaterial(
      {jp:'着替え台',en:'Dressing Platform',align:'center'},0.688,0.192,'jrDark','Dressing platform'))
  }
}

export function drawCareSuite(parent: T.Object3D, suite: CareSuite) {
  const { site: { x,y,z,yaw,width,depth,h,finish }, door, walls } = suite
  const root = new T.Group()
  root.name = door.id
  root.position.set(x,y,z)
  root.rotation.y = yaw
  parent.add(root)
  const b = new Batch(root)
  const lower = finish==='light' ? 0xeeeeea : black
  for (const { u,v,w,d } of walls) {
    b.block(u,h/2+0.006,v,w,h-0.012,d,0xf6f4ee,tile)
    const inset=Math.sign(u)*Math.max(0,Math.abs(u)+(w+0.008)/2-width/2)
    b.block(u-inset,0.608,v,w+0.008,1.218,d+0.008,lower,glaze)
    b.block(u,0.048,v,w+0.016,0.09,d+0.016,steelGrey,steel)
    b.block(u,1.225,v,w+0.013,0.023,d+0.013,steelGrey,steel)
  }
  floorTiles(b,0,-depth/2,width-0.025,depth-0.019,finish)
  b.block(0,0.024,-depth/2,0.234,0.01,0.234,steelGrey,steel)
  for (let i=-3;i<=3;i++) b.block(i*0.024,0.031,-depth/2,0.014,0.006,0.17,black)
  portal(b,suite)
  sanitaryFixtures(b,suite)
  careBench(b,suite)
  b.finish()
  return automaticDoor(parent,door)
}

function wallBox(b: Batch, rect: Rect, color: number) {
  const { x0,x1,z0,height = 4.1 } = rect
  // Keep the shell short of the existing service-hall pier faces. The
  // stone skirting covers the 15 mm clearance under the wall finish.
  const z1 = rect === careReturns[1] ? rect.z1 - 0.024 : rect.z1
  const x = (x0+x1)/2, z = (z0+z1)/2
  b.block(x,(height+0.015)/2,z,x1-x0,height-0.015,z1-z0,color,tile)
  b.block(x,0.068,z,x1-x0+0.011,0.113,z1-z0+0.011,black,steel)
}

function publicWashroom(b: Batch, room: typeof centralWashrooms[number]) {
  const { rear, z0, z1, basins, vanity, urinals, portal, width, women } = room
  const color = women ? 0x962345 : 0x145b93
  const face = women ? 'restroomF' : 'restroomM'
  const h = rear.height
  for (const wall of room.walls) wallBox(b,wall,0xe6e2d7)
  wallBox(b,rear,black)
  floorTiles(b,43.69,(z0+z1)/2,4.404,z1-z0-0.035,'light')
  b.block(45.81,(h+2.4)/2,portal,0.197,h-2.4,width,0xe6e2d7,tile)
  b.block(45.858,2.671,portal,0.157,0.484,width,black)
  b.wall(45.942,2.671,portal,1.832,0.43,quarter,umedaFaceMaterial(
    {jp:women?'女性トイレ':'男性トイレ',en:women?'Women':'Men',icons:[face],align:'center'},
    1.832,0.43,'jrDark',women?'Central restroom women':'Central restroom men'))
  for (const s of [-1,1])
    b.block(45.902,1.229,portal+s*(width/2+0.024),0.063,2.361,0.065,steelGrey,steel)
  const panel = portal + (women ? -1.427 : 1.427)
  b.block(45.913,1.421,panel,0.026,2.623,0.734,color)
  b.wall(45.936,1.79,panel,0.518,0.62,quarter,icon(face))
  b.wall(44.063,1.66,portal,0.518,0.62,quarter,icon(face))
  drawCareBasins(b,[basins],tile,Math.min(2.96,h))
  if (urinals) drawCareUrinals(b,urinals,3,tile,Math.min(2.96,h))
  if (vanity) {
    const x=(vanity.x0+vanity.x1)/2, z=vanity.z1-0.121
    b.block(x,0.465,z,vanity.x1-vanity.x0,0.892,0.228,0xb4866a,wood)
    b.block(x,0.928,z-0.044,vanity.x1-vanity.x0,0.056,0.313,black,glaze)
    for(const offset of [-0.54,0.54]) drawCareMirror(b,x+offset,vanity.z1-0.051,Math.PI,0.839)
  }

  const count = women ? 5 : 4
  const pitch = (z1-z0)/count
  for (let i=0; i<count; i++) {
    const z = z0 + (i+0.5)*pitch
    const x = rear.x1
    b.block(x+0.018,1.121,z,0.039,2.122,pitch-0.068,0xded3bf,wood)
    b.block(x+0.049,1.018,z+0.351,0.051,0.209,0.056,steelGrey,steel)
    b.block(x+0.069,2.227,z+0.327,0.14,0.122,0.046,color)
    b.block(x+0.09,2.227,z+0.328,0.078,0.026,0.052,white,glow)
  }
}

export function centralCareArt(parent: T.Group) {
  const root = new T.Group()
  root.name = 'Central ticket hall washrooms'
  parent.add(root)
  const slide = drawCareSuite(root,centralAccessible)
  const b = new Batch(root)
  for (const wall of careReturns) wallBox(b,wall,0xe8e3d9)
  for (const room of centralWashrooms) publicWashroom(b,room)
  b.finish()
  return (p: Pos) => slide(p)
}
