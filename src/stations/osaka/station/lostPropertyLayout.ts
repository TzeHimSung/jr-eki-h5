import { floorplan } from '../../../kit/floorplan.ts'

export const lostPlan = floorplan()
const g = lostPlan.at()
export const lostDoor = { id:'osakaLostProperty', x:-44.17, z:-66.344, y:0, yaw: Math.PI, width:1.974,
  height:2.27, trim:0x7d898c, stripe:0xf1f4f4, inner:1.63 }
export const lostFlight = {
  x0:-38.28, x1:-24.18, z0:-70.222, z1:-66.499, y:0,
  rise:0.72, length:2.196, steps:6, style:'lost-passage',
}
const a = lostFlight
export function lostHeight(x: number, z: number) {
  if (x <= a.x0 || x >= a.x1 || z < a.z0 || z > a.z1) return 0
  return -Math.min(1,(a.x1-x)/a.length,(x-a.x0)/a.length)*a.rise
}
export const lostWalls = [
  // A glazed light well on the north side, the low office apron opposite.
  { x0:a.x0-1.27,x1:a.x1+0.6,z0:a.z0-0.204,z1:a.z0, glass:true },
  { x0:-41.364,x1:a.x1+0.62,z0:a.z1,z1:-60.14 },
  { x0:-52.942,x1:-47.83,z0:a.z1,z1:-60.06 },
  { x0:-47.83,x1:-41.364,z0:-61.17,z1:-60.14 },
  { x0:-47.83,x1:lostDoor.x-lostDoor.width/2,z0:-66.274,z1:-66.077 },
  { x0:lostDoor.x+lostDoor.width/2,x1:-41.364,z0:-66.274,z1:-66.077 },
]
for(const w of lostWalls) {
  const {x0,x1,z0,z1} = w
  g.block(0,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,0,3.95)
}
// The passenger apron stops in front of the desk; the records and
// luggage store are not a route to either the ticket hall or the arcade.
g.block(0,-44.56,-61.89,6.426,1.458,0,1.26)
g.block(0,-47.39,-64.239,0.78,3.26,0,1.13)
g.block(0,-46.361,-66.899,1.876,0.374,0,1.058)
g.pin(0,-44.294,-64.328,lostDoor.id,'rail',
  '大阪站失物招领中心','Osaka Station Lost and Found','大阪駅 忘れ物センター',
  '中央北检票口外往西，经过两段短阶，左侧玻璃门内的问询厅。行李寄存在中央厅另一侧。',
  'From Central North Gate take the short stairs west, then enter the glass door on the left. Baggage storage is in a separate building.',
  {arrival:[{x0:-47,x1:-41.364,y:0,z0:-65.932,z1:-62.62}],
    aliases:['失物招領','失物招领处','落とし物','忘れ物承り所','お忘れ物','Lost & Found','Lost property']})
export const lostStaff = { x:-43.28,y:0,z:-61.646,yaw:Math.PI,role:'retail' as const }
