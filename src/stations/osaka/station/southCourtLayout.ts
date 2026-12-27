import { floorplan, type Site } from '../../../kit/floorplan.ts'
import type { Rect, Spawn } from '../../../core/world.ts'
import { crostEntrances } from '../districts/underground/crostLayout.ts'

export const southCourtPlan = floorplan()
const g = southCourtPlan.at()
const courtWell = crostEntrances.find(a=>a.ref===67)!
const left = courtWell.flights[0], right = courtWell.flights.at(-1)!
export const courtRise = 0.36
export const courtFront = 57.256
export const courtLip = {
  // 1F only. East and west short steps flank the deep CROST well;
  // a third set, facing east, meets the lower South Gate concourse.
  west: -16.814, westSide:left.to.x-left.w, eastSide:right.to.x+right.w, back:courtWell.foot,
  westToe:44.528, eastToe:47.295, taxiToe:35.812, run:1.354, treads:3,
  apron:10, seam:48.994, cut:28.96,
  taper:-22.903, crest:58.013, flat:60.683, end:61.811, leftWall:46.05,
  tie0:20.249, tie1:24.841,
}
const q = courtLip
const pi = Math.PI

// At the mall edge, resolve the survey's unmeasured grade into the
// existing door and escalator sills rather than adding an extra floor.
export function courtHeight(x:number,z:number) {
  if (z<=q.westToe || z>q.end || x<=q.taper || x>=q.taxiToe) return 0
  let rise=1
  if(x<q.west) {
    if(z<q.leftWall) return 0
    rise=(x-q.taper)/(q.west-q.taper)
  } else if(x<q.westSide) rise=(z-q.westToe)/q.run
  else if(x<q.eastSide) {
    if(z<q.back) return 0
  } else if(x<q.apron) rise=(z-q.eastToe)/q.run
  else if (z<(x<q.cut?q.seam:courtFront-0.11)) return 0
  const sill = Math.max((q.flat-z)/(q.flat-q.crest),(x-q.tie0)/(q.tie1-q.tie0))
  return courtRise*Math.max(0,Math.min(rise,1,sill,(q.taxiToe-x)/q.run))
}

type ShortStair = Site & { w: number, outer: number }
const flight=(x:number,X:number,z:number,outer:number):ShortStair=>({x:(x+X)/2,z,yaw:0,w:X-x,outer})
export const courtSteps: ShortStair[] = [
  flight(q.west,q.westSide,q.westToe,-1),
  flight(q.eastSide,q.apron,q.eastToe,1),
  {x:q.taxiToe,z:(courtFront+q.end)/2,w:q.end-courtFront,yaw:-pi/2,outer:-1},
]
for (const r of courtSteps) {
  const step=southCourtPlan.at(r)
  const sides=[r.outer, ...(r.w>6?[0]:[])]
  for (const side of sides) step.block(0,side*(r.w/2-0.104),q.run/2,0.17,q.run+0.786,0,1.374)
}
g.pin(courtRise,-14.142,46.882,'centralStairsWest','rail',
  '中央南口 · 西侧短阶','Central South · West Steps','中央南口 西側の段差',
  '通往中央南口的短阶，位于下行地下商街的梯井西侧。','The raised South Gate passage west of the stairs to CROST.',
  {arrival:[{x0:q.west,x1:q.westSide,y:courtRise,z0:q.westToe+q.run,z1:48.15}]})
g.pin(courtRise,7.442,49.986,'centralStairsEast','rail',
  '中央南口 · 东侧短阶','Central South · East Steps','中央南口 東側の段差',
  '下行地下商街的梯井东侧，通往中央商业厅南排和大丸。','Beside the shop windows, east of the stairs to CROST.',
  {arrival:[{x0:q.eastSide,x1:q.apron,y:courtRise,z0:q.eastToe+q.run,z1:51.498}]})
g.pin(courtRise,33.32,59.396,'centralTaxiSteps','rail',
  '中央商业厅 · 出租车方向短阶','Central Court · Taxi Steps','セントラルコート タクシーのりば方面 段差',
  '从南口往西，服装店转角处上短阶，沿横廊通往中央南口。','From South Gate take the steps by the clothing shop and follow the upper passage west to Central South.',
  {arrival:[{x0:32.194,x1:q.taxiToe-q.run,y:courtRise,z0:57.46,z1:61.769}],aliases:['タクシーのりば方面']})
g.lane(courtRise,2.916,57.952,19.669,57.952,3)
g.lane(courtRise,24.998,59.227,33.815,59.763,2)
export const southCourtCamera: Rect & {clear:number,top:number} =
  {y:0,x0:9.993,x1:47.16,z0:40.634,z1:57.294,clear:4.023,top:4.28}

// On the older JR column plan these units share a boundary. The branded
// glass frontage and goods now belong to three separate public rooms.
export const fashionHeight = 4.143
export const southRetail = [
  {x0:10,x1:22.073,z0:49.007,z1:courtFront,y:courtRise},
  {x0:22.086,x1:28.951,z0:49.007,z1:courtFront,y:courtRise},
  {x0:28.967,x1:47.132,z0:49.007,z1:courtFront,y:0},
] as const
export const [indexPres,foxy,opaque] = southRetail
export type RackType = 'wall'|'window'|'column'|'rail'|'bags'|'forms'|'fold'|'staff'|'reserve'|'products'|'table'
export type BoutiqueFixture = Site & { y:number,w:number,d:number,h:number,kind:RackType }
export const outfits:BoutiqueFixture[]=[]
const wall=0.197
function place(room:Rect) {
  const y=room.y
  return (kind:RackType,x0:number,x1:number,z0:number,z1:number,h=fashionHeight-y, yaw=0)=>{
    const x=(x0+x1)/2,z=(z0+z1)/2
    const swapped = Math.abs(Math.sin(yaw))>0.5
    const w=swapped?z1-z0:x1-x0, d=swapped?x1-x0:z1-z0
    southCourtPlan.fixtures.push({y:0,x0,x1,z0,z1,height:h+y})
    const a={x,z,w,d,y,yaw,h,kind}
    outfits.push(a)
    return a
  }
}
const ix=place(indexPres),fx=place(foxy),op=place(opaque)
const south=courtFront, north=indexPres.z0
const east=pi/2
const {x0:i0,x1:i1}=indexPres
ix('wall',i0,i1,north,north+wall)
ix('wall',i1-wall,i1,north+wall,south-wall)
ix('window',i0,i0+wall,north+wall,53.539,undefined,-east)
ix('column',i0,i0+0.409,53.067,53.567,undefined,-east)
ix('column',i0,i0+0.413,56.318,south,undefined,-east)
ix('window',i0+0.413,12.523,south-wall,south)
ix('window',15.766,i1,south-wall,south)
ix('column',15.766,16.227,south-0.463,south)
ix('column',i1-0.442,i1,south-0.433,south)
ix('bags',10.213,11.019,49.221,50.921,2.57,-east)
ix('rail',10.213,11.019,50.931,53.004,2.4,-east)
ix('rail',11.052,15.461,49.228,50.042,2.364)
ix('rail',15.475,18.105,49.228,50.042,2.364)
ix('staff',18.136,21.847,49.233,51.159,1.254)
ix('bags',21.146,21.871,51.179,54.717,2.457,-east)
ix('rail',12.914,14.524,51.765,52.614,1.566)
ix('fold',16.278,18.694,52.919,54.039,1.184)
ix('forms',10.458,12.349,56.113,57.014,1.89)
ix('rail',16.296,18.537,55.676,56.961,1.647)
ix('forms',18.607,21.492,55.682,56.977,1.895)

const {x0:f0,x1:f1}=foxy
// Only the reception side of this appointment salon is open to visitors.
export const salonBase=fx('reserve',f0,f1,north,53.566)
fx('wall',f0,f0+wall,53.566,south-wall)
fx('wall',f1-wall,f1,53.566,south-wall)
fx('window',f0,24.264,south-wall,south)
fx('column',26.532,f1,south-0.426,south)
fx('staff',22.331,24.39,53.574,55.295,1.267)
fx('products',24.402,26.122,53.583,53.914,2.292)
fx('reserve',26.207,28.724,53.577,54.708)
fx('table',27.038,27.795,54.803,55.428,1.192)
fx('products',28.141,28.726,54.729,56.801,2.314,-east)

// The stair well takes a bite out of the rear line; there is no route
// between the clothing aisles and the flight or the pharmacy.
export const opaqueOutline: [number,number][] = [
  [opaque.x0,north],[38.502,north],[38.502,53.126],[41.267,53.126],
  [41.267,50.914],[opaque.x1,50.914],[opaque.x1,south],[opaque.x0,south],
]
const {x0:o0,x1:o1}=opaque
op('wall',o0,38.502,north,north+wall)
op('wall',38.502-wall,38.502,north+wall,53.327)
op('wall',38.502,41.267,53.126,53.327)
op('wall',41.267,41.267+wall,50.914,53.327)
op('wall',41.267+wall,o1,50.914,51.127)
op('wall',o0,o0+wall,north+wall,south-wall)
op('wall',o0,35.982,south-wall,south)
op('window',35.982,39.337,south-wall,south)
op('window',42.042,o1,south-wall,south)
op('window',o1-wall,o1,51.127,52.937,undefined,east)
op('column',o1-0.428,o1,55.796,south-wall,undefined,east)
op('staff',29.206,32.658,49.258,51.195,1.221)
op('rail',32.693,37.461,49.253,50.06,2.413)
op('bags',37.488,38.264,49.254,51.273,2.26,-east)
op('rail',29.208,29.958,51.218,54.704,1.946,east)
op('bags',29.211,29.96,54.729,57.006,2.157,east)
op('fold',32.051,34.651,52.793,53.914,1.093)
op('rail',31.527,35.563,55.872,57.021,1.714,pi)
op('forms',35.811,38.539,55.943,57.029,1.927)
op('rail',36.422,37.978,52.989,53.913,1.602)
op('rail',41.504,44.593,51.161,52.087,1.662)
op('fold',44.606,46.872,51.161,52.089,1.154)
op('forms',42.457,44.112,55.908,57.023,1.916)
op('rail',44.172,46.679,55.897,57.02,1.652,pi)

function inside(r: Rect,ring?:[number,number][]) {
  const exclude = southCourtPlan.fixtures.filter(f=>f.x1>r.x0 && f.z1>r.z0 && f.x0<r.x1 && f.z0<r.z1)
  return [{...r,ring,exclude}]
}
g.pin(courtRise,14.075,54.72,'courtIndex','mall','index pres · 中央商业厅',
  'Index Pres · Central Court','index pres JR大阪駅構内 セントラルコート インデックス プレ',
  '东侧短阶顶，灯箱下的入口通往女装、手袋和配饰陈列区。','The womenswear and accessories shop at the head of the east steps.',
  {arrival:inside({...indexPres,x0:10.34,z1:south-0.351}), aliases:['index prés','インデックスプレ','Index']})
g.pin(courtRise,25.356,55.161,'courtFoxyLash','mall','FOXY LASH · 接待厅',
  'Foxy Lash · Reception','フォクシーラッシュ 大阪梅田本店 FOXY LASH the beauty',
  '南侧横廊的粉色门厅。女性专用预约沙龙，只开放接待区。',
  'Pink entrance hall in the south arcade. Only the reception area of this appointment salon is public.',
  {arrival:inside({...foxy,z0:53.568,z1:south-0.3}),aliases:['フォクシーラッシュ','Foxy Lash','美睫']})
g.pin(0,43.959,54.169,'courtOpaque','mall','OPAQUE.CLIP · 中央商业厅',
  'Opaque.Clip · Central Court','OPAQUE.CLIP JR大阪駅構内 セントラルコート',
  '从南口前往中央厅，在出租车短阶旁的玻璃店面进入。','Glass-fronted clothing store by the taxi steps on the way from South Gate to Central Court.',
  {arrival:inside({...opaque,x1:o1-0.323,z1:south-0.336},opaqueOutline.map(([x,z])=>[Math.min(o1-0.323,x),Math.min(south-0.336,z)])),
    aliases:['オペークドットクリップ','OPAQUE CLIP','Opaque.Clip']})
export const southCourtStaff: (Spawn & {role:'retail'})[] = [
  {x:20.17,y:courtRise,z:49.936,yaw:0,role:'retail'},
  {x:23.151,y:courtRise,z:54.042,yaw:0,role:'retail'},
  {x:31.476,y:0,z:49.91,yaw:0,role:'retail'},
]
