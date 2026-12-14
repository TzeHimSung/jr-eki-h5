import {
  type Area,
  type Pos,
  type Place,
  type WalkMap,
  type Surface,
  across,
  along,
  inRing,
  onRamp,
  rampY,
  within,
} from '../../core/world.ts'
import { areas, fixtures, obstacles, levels, ramps, gates } from './layout.ts'
import { placeText } from './places.ts'
import { tracks, trainState } from './rail.ts'
import baked from './floors.json' with { type: 'json' }

export * from './layout.ts'
export { tracks }
export { type Pos, within, onRamp, rampY } from '../../core/world.ts'
export const surfaces = baked as Surface[]
export const places: Place[] = []
function at(y: number, x: number, z: number, id: keyof typeof placeText, kind: Place['kind'] = 'mall') {
  places.push({ x, y, z, id, ...placeText[id], kind })
}
at(18, 0, 8, 'tokiPlaza', 'view')
at(12, 0, -14, 'northSouthBridge', 'rail')
at(6, 0, -91, 'atriumPlaza', 'view')
at(6, 99, -89, 'carillonPlaza', 'view')
at(6, -60, -72, 'lucua1100')
at(6, 58, -72, 'lucua')
at(6, 0, -166, 'grandFrontSouth')
at(6, 29, -334, 'grandFrontNorth')
at(6, 112, -162, 'linksUmeda')
at(6, 300, -81, 'hankyuStation', 'rail')
at(6, -209, -80, 'inogate')
at(6, 0, 86, 'southGate', 'rail')
at(0, 3, 1, 'centralGate', 'rail')
at(0, 72, -9, 'midosujiGate', 'rail')
at(0, -65, 17, 'sakurabashiGate', 'rail')
at(0, -121, -5, 'westGate', 'rail')
at(0, -181, 65, 'kitte')
at(0, -12, 88, 'daimaru')
at(0, 247, 15, 'hankyuStore')
at(0, -64, -155, 'umekitaPlaza', 'view')
at(0, -169, -221, 'grandGreen', 'view')
at(-6, 0, 132, 'hanshinStation', 'rail')
at(-6, 58, 141, 'hanshinStore')
at(-6, 0, 262, 'diamor', 'view')
function landmark(
  id: string,
  y: number,
  x: number,
  z: number,
  zh: string,
  en: string,
  jp: string,
  kind: Place['kind'] = 'rail',
) {
  places.push({
    id,
    x,
    y,
    z,
    name: { 'zh-CN': zh, en },
    jp,
    kind,
    info: {
      'zh-CN': zh + '，大阪站及梅田步行网络。',
      en: en + ' on the Osaka Station and Umeda pedestrian network.',
    },
  })
}
landmark('bridgeGate', 12, 3, 1, '连络桥口', 'Bridge Gate', '連絡橋口')
landmark('umekitaGate', -6, -93, -155, '梅北地下口', 'Umekita Gate', 'うめきた地下口')
landmark('southTicketGate', 0, 36, 50, 'JR 大阪站南口', 'JR South Gate', '大阪駅 南口')
landmark('ekiMarcheGate', 0, -20, 0, 'Eki Marche 大阪口', 'Eki Marche Gate', 'エキマルシェ大阪口')
landmark('waterClock', 0, 15, 87, '水之时钟', 'Water Clock', '水の時計', 'view')
landmark('whity', -6, 245, 99, 'Whity 梅田', 'Whity Umeda', 'ホワイティうめだ', 'mall')
landmark('metroUmeda', -6, 184, 3, '地铁梅田站', 'Metro Umeda', '地下鉄梅田駅')
landmark('higashi', -6, 221, 243, '东梅田站', 'Higashi-Umeda', '東梅田駅')
landmark('nishi', -6, -101, 237, '西梅田站', 'Nishi-Umeda', '西梅田駅')
landmark('kitashinchi', -6, -69, 424, '北新地站', 'Kitashinchi', '北新地駅')
landmark('garden', -6, -176, 110, '花园大道', 'Garden Avenue', 'ガーデンアベニュー', 'mall')
for (const t of tracks) {
  const lane = t.side * 3.7
  const x = t.axis === 'x' ? 0 : t.x + lane,
    z = t.axis === 'x' ? t.z + lane : t.z
  landmark(
    'track' + t.number,
    t.y,
    x,
    z,
    t.number + ' 番站台',
    'Platform ' + t.number,
    t.number + '番のりば ' + t.line,
  )
  const p = places.at(-1)!
  p.info = {
    'zh-CN': t.line + ' · ' + t.service + '　' + t.destination + ' 方向',
    en: t.english + ' bound, platform ' + t.number + '.',
  }
}
export function floorIndex(y: number) {
  let best = 0
  for (let i = 1; i < levels.length; i++) if (Math.abs(y - levels[i]) < Math.abs(y - levels[best])) best = i
  return best
}
export function paid(p: Pos) {
  return (
    areas.some((a) => a.paid && a.y === p.y && within(a, p.x, p.z)) ||
    ramps.some(
      (r) =>
        onRamp(r, p.x, p.z) &&
        Math.abs(p.y - rampY(r, p.x, p.z)) < 0.2 &&
        areas.some((a) => a.paid && a.y === r.from.y && within(a, r.from.x, r.from.z)),
    )
  )
}

const floors = levels.map((y) => surfaces.filter((s) => s.y === y))
const solids = levels.map((y) => [...fixtures, ...obstacles].filter((s) => s.y === y))
export function walkY(x: number, y: number, z: number, clearance = 0.3): number | undefined {
  for (const r of ramps) {
    if (!onRamp(r, x, z)) continue
    const h = rampY(r, x, z)
    if (
      Math.abs(y - h) < 0.45 &&
      Math.abs(across(r, x, z)) < r.w - clearance &&
      along(r, x, z) >= 0 &&
      along(r, x, z) <= r.length
    )
      return h
    if (y < r.to.y + 0.1 && y >= r.from.y - 0.1 && h - y < 2.2 && h - y > -0.42) return
  }
  const i = floorIndex(y),
    floor = levels[i]
  if (
    Math.abs(floor - y) > 0.45 ||
    solids[i].some(
      (s) =>
        within(s, x, z, clearance) &&
        Math.hypot(Math.max(s.x0 - x, 0, x - s.x1), Math.max(s.z0 - z, 0, z - s.z1)) <
          Math.max(0.001, clearance),
    )
  )
    return
  for (const a of floors[i]) {
    if (!within(a, x, z) || !inRing(a.rings[0], x, z)) continue
    if (!a.rings.some((ring, j) => j > 0 && inRing(ring, x, z))) return floor
  }
}

export const mapLabels: WalkMap['mapLabels'] = [
  [{ 'zh-CN': '梅北', en: 'Umekita' }, -171, -340],
  [{ 'zh-CN': '大阪站', en: 'Osaka Station' }, -23, 0],
  [{ 'zh-CN': '梅田', en: 'Umeda' }, 242, 93],
  [{ 'zh-CN': '西梅田', en: 'Nishi-Umeda' }, -188, 157],
]
export const miniLabels = ['lucua', 'southGate', 'sakurabashiGate', 'midosujiGate']
export function walkwaySpeed(p: Pos) {
  return p.y === 0 && Math.abs(p.x - 287) < 1.9 && p.z > -23 && p.z < 11 ? 0.83 * Math.sign(p.x - 287) : 0
}
export function ambience(p: Pos, time: number) {
  const gate = gates.some(
    (g) =>
      Math.abs(g.y - p.y) < 0.5 &&
      Math.abs(p.x - g.x) < (g.south ? 6.6 : 0.44) &&
      Math.abs(p.z - g.z) < (g.south ? 0.44 : 6.6),
  )
  const indoor =
    p.y < 0 ||
    areas.some(
      (a) => a.y === p.y && within(a, p.x, p.z) && ['paid', 'hall', 'underground', 'mall'].includes(a.style),
    )
  let closest = 8
  let track: (typeof tracks)[number] | undefined
  for (const t of tracks) {
    const distance = Math.abs(p.y - t.y) * 2 + Math.abs(t.axis === 'x' ? t.z - p.z : t.x - p.x)
    if (distance < closest && Math.abs(t[t.axis] - p[t.axis]) < t.halfLength) {
      closest = distance
      track = t
    }
  }
  if (!track) return { indoor, gate, speed: 0, doors: 0, pan: 0 }
  const { speed, doors, offset } = trainState(track, time)
  const relative = track[track.axis] + offset - p[track.axis]
  return {
    gate,
    indoor,
    platform: track.number,
    line: track.destination,
    speed: speed / (1 + Math.abs(relative) / 125),
    doors,
    pan: Math.tanh(relative / 95),
  }
}
export function enclosure(a: Area) {
  if (a.ring || a.style === 'platform' || a.style === 'plaza' || a.style === 'bridge') return
  const indoor = ['underground', 'mall', 'hall', 'paid'].includes(a.style)
  const atrium =
    indoor && ((a.y === 6 && a.z0 <= -100) || (a.y === 0 && a.x0 === -214) || (a.y === -6 && a.z1 === 285))
  const height = indoor ? (a.y === 0 ? 4.05 : a.y === 3 ? 2.42 : 5.12) : 1.08
  return { indoor, height, atrium }
}
export function boundary(
  a: Area,
  callback: (x: number, z: number, X: number, Z: number, rotation: number) => void,
) {
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2,
      dx = Math.round(Math.sin(angle)),
      dz = Math.round(Math.cos(angle))
    const length = i % 2 ? a.z1 - a.z0 : a.x1 - a.x0,
      x = i === 1 ? a.x1 : a.x0,
      z = i === 0 ? a.z1 : a.z0
    const n = Math.ceil(length * 2)
    let start = -1
    for (let j = 0; j <= n; j++) {
      const t = ((j + 0.5) * length) / n,
        u = x + Math.abs(dz) * t + dx * 0.25,
        v = z + Math.abs(dx) * t + dz * 0.25
      if (
        j < n &&
        !areas.some((o) => o.y === a.y && within(o, u, v) && (!o.ring || inRing(o.ring, u, v))) &&
        !ramps.some((r) => (a.y === r.from.y || a.y === r.to.y) && onRamp(r, u, v, 0.28)) &&
        walkY(u, a.y, v, 0) == null
      ) {
        if (start < 0) start = j
      } else if (start >= 0) {
        callback(
          x + (Math.abs(dz) * start * length) / n,
          z + (Math.abs(dx) * start * length) / n,
          x + (Math.abs(dz) * j * length) / n,
          z + (Math.abs(dx) * j * length) / n,
          angle,
        )
        start = -1
      }
    }
  }
}
export function zone(p: Pos) {
  const floor = levels[floorIndex(p.y)]
  let best = places[0],
    dist = Infinity
  for (const a of places) {
    if (a.y !== floor && !(floor === 3 && a.y === 0)) continue
    let d = Math.hypot(a.x - p.x, a.z - p.z)
    if (a.id.startsWith('track')) {
      const high = a.y === 6
      const across = Math.abs(high ? a.z - p.z : a.x - p.x)
      if (across > 6 || Math.abs(high ? p.x : p.z + 160) > (high ? 150 : 120)) continue
      d = across
    }
    if (d < dist) {
      dist = d
      best = a
    }
  }
  return best
}
