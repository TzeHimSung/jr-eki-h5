import { beltCenter, guideStep, inArrival, rampPoint, type Pos, type Place, type Ramp, type Rect, type WalkMap } from './world.ts'
import { dictionaries, getLocale, onLocaleChange, t } from '../i18n/index.ts'
import type { makeGuide } from './route.ts'
import { element as el } from './icons.ts'
import type { Controller } from './controller.ts'
import { landing, liftAt, liftDisplay, liftStep, type LiftBank } from './lift.ts'

export type MapFilter = 'all' | 'rail' | 'mall' | 'view' | 'lift'

export function liftMarkers(world: Pick<WalkMap, 'lifts' | 'paid'>, floor: number) {
  const markers: { x: number; z: number; paid: boolean; lift: LiftBank }[] = []
  for (const lift of world.lifts) {
    if (!lift.levels.includes(floor)) continue
    const p = landing(lift, floor)
    markers.push({ x: p.x, z: p.z, paid: world.paid(p), lift })
  }
  return markers
}

export function matchesPlace(
  place: Pick<Place, 'kind'>,
  isLift: boolean,
  filter: MapFilter,
  searchText: string,
  term: string,
) {
  if (filter === 'lift') {
    if (!isLift) return false
  } else if (filter !== 'all' && place.kind !== filter) {
    return false
  }
  return !term || searchText.includes(term)
}

const colors: Record<string, string> = { mall: '#f99c91', rail: '#76c2ff', view: '#74dbc4' }
const font = '"Segoe UI","Microsoft YaHei",sans-serif'

const normalize = (word: string) => word.trim().normalize('NFKC').toLowerCase()
export function searchRank(p: Place, term: string) {
  const names = [p.name['zh-CN'], p.name.en, p.jp, ...(p.aliases ?? [])].map(normalize)
  if (names.includes(term)) return 0
  if (names.some((s) => s.startsWith(term))) return 1
  return 2
}

// The map layer stays selected across buildings, even when their signs
// give the same landing a different floor number.
export function selectionFloor(world: Pick<WalkMap, 'floorNames' | 'floorIndex' | 'floorLabel'>, p: Place) {
  const layer = world.floorNames[world.floorIndex(p.y)]
  const floor = world.floorLabel(p)
  return layer === floor ? layer : layer + ' · ' + t('localFloor', { floor })
}

// Keep detailed premises out of the overview, but never hide an active destination.
export function floorMarkers(
  pins: Place[],
  scale: number,
  tiny: boolean,
  choice?: Place,
  dest?: Place,
  matches?: Set<Place>,
) {
  const main: Place[] = [],
    detail: Place[] = [],
    priority: Place[] = []
  for (const p of pins) {
    if (p === choice || p === dest || matches?.has(p)) priority.push(p)
    else if (!p.arrival) main.push(p)
    else if (!tiny && scale >= 3) detail.push(p)
  }
  const visible = [...priority, ...main]
  const spacing = (20 / scale) ** 2
  for (const p of detail)
    if (!visible.some((q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 < spacing)) visible.push(p)
  return visible
}

// Short flights inside a concourse change walking height but do not create
// a floor button. Keep actual coordinates for walking and arrival checks.
export function mapLevels({ places, levels, floorIndex }: Pick<WalkMap, 'places' | 'levels' | 'floorIndex'>) {
  const byLevel = new Map(levels.map((h) => [h, [] as Place[]]))
  const floors = new Map<Place, number>()
  for (const p of places) {
    const level = levels[floorIndex(p.y, p)]
    floors.set(p, level)
    byLevel.get(level)!.push(p)
  }
  return { byLevel, floorOf: (p: Place) => floors.get(p) ?? levels[floorIndex(p.y, p)] }
}

export function otherFloorMarkers(
  places: Place[], floor: number, scale: number, dest?: Place, floorOf = (p: Place) => p.y,
) {
  const result: Place[] = []
  const occupied = new Set<number>()
  const sorted = places
    .filter((p) => floorOf(p) !== floor && (p === dest || (!p.arrival && !p.id.startsWith('track'))))
    .sort((a, b) => Number(b === dest) - Number(a === dest) || Math.abs(a.y - floor) - Math.abs(b.y - floor))
  for (const p of sorted) {
    const cell = Math.round((p.x * scale) / 8) * 65536 + Math.round((p.z * scale) / 8)
    if (occupied.has(cell)) continue
    occupied.add(cell)
    result.push(p)
  }
  return result
}
// The footprint is visible on both levels, but a one-way belt can
// only be boarded at one end. At ordinary zoom use one arrow per bank.
export function rampArrows(ramps: Ramp[], floor: number, scale: number) {
  const result: { x: number; z: number; label: string }[] = []
  if (scale <= 1.55) return result
  for (const a of ramps) {
    const up = a.from.y === floor
    if (!up && a.to.y !== floor) continue
    if (a.direction && a.direction !== (up ? 1 : -1)) continue
    const { x, z } = rampPoint(a, a.length / 2, a.paired ? beltCenter(a, up ? 1 : -1) : 0)
    const label = up ? '↑' : '↓'
    const near = result.find((m) => Math.abs(m.x - x) * scale < 13 && Math.abs(m.z - z) * scale < 16)
    if (!near) result.push({ x, z, label })
    else if (near.label !== label) near.label = '↕'
  }
  return result
}

export function atDestination(world: WalkMap, position: Pos, dest: Place) {
  const lift = liftAt(world, dest)
  if (lift) return position.y === dest.y && liftAt(world, position) === lift
  if (dest.arrival)
    return (
      inArrival(position, dest.arrival) &&
      world.paid(position) === world.paid(dest) &&
      world.walkY(position.x, position.y, position.z) === position.y
    )
  const dx = dest.x - position.x, dz = dest.z - position.z
  const distance = Math.hypot(dx, dest.y - position.y, dz)
  if (distance >= (dest.id.startsWith('track') ? 1.7 : 2.7)) return false
  // Nearby on the overview does not imply the same side of a wall.
  // Probe the last few metres using the route's normal walking clearance.
  const paid = world.paid(dest)
  if (world.paid(position) !== paid) return false
  const steps = Math.ceil(distance / guideStep)
  let y = position.y
  for (let i = 1; i <= steps; i++) {
    const x = position.x + dx * i / steps, z = position.z + dz * i / steps
    const h = world.walkY(x, y, z)
    if (h === undefined || world.paid({ x, y: h, z }) !== paid) return false
    y = h
  }
  return Math.abs(y - dest.y) < 0.001
}

export type RouteSummary = {
  distanceM: number
  walkMin: number
  liftCount: number
  gateCrossings: number
}

// Compute walking distance, estimated walk time (~1.45 m/s), lift rides,
// and JR ticket-gate crossings along a routed 3D path.
export function routeSummary(world: WalkMap, path: readonly Pos[]): RouteSummary {
  let dist = 0
  let liftCount = 0
  let gateCrossings = 0
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i]
    dist += Math.hypot(b.x - a.x, b.z - a.z, b.y - a.y)
    if (liftStep(world, a, b)) liftCount++
    if (world.paid(a) !== world.paid(b)) gateCrossings++
  }
  const distanceM = Math.round(dist)
  return {
    distanceM,
    walkMin: Math.max(1, Math.round(distanceM / 84 + liftCount * 0.6)),
    liftCount,
    gateCrossings,
  }
}

export function maps(
  c: Controller,
  close: () => void,
  notify: (text: string) => void,
  world: WalkMap,
  signal: AbortSignal,
  guide: Awaited<ReturnType<typeof makeGuide>>,
) {
  const { surfaces, obstacles, places, ramps, floorIndex, floorNames, levels, zone } = world
  const { byLevel, floorOf } = mapLevels(world)
  const atlasMarkers = new Set<Place>()
  let matches: Set<Place> | undefined

  const atlas = el<HTMLCanvasElement>('atlas'),
    mini = el<HTMLCanvasElement>('radar')
  const screen = el('map'),
    selected = el('selection'),
    list = el('destinations'),
    input = el<HTMLInputElement>('search'),
    clearSearch = el<HTMLButtonElement>('search-clear'),
    matchCount = el('match-count'),
    emptyState = el('map-empty'),
    filterBar = el('map-filters')
  const filterButtons = Array.from(filterBar.querySelectorAll<HTMLButtonElement>('button[data-filter]'))
  const controls = [el('leave'), el('floors'), el('zoom')]
  let activeFilter: MapFilter = 'all'
  let x = 0,
    z = 0,
    zoom = 3,
    y = 0,
    choice: Place | undefined,
    hovered: Place | undefined,
    dest: Place | undefined
  let route: Pos[] = [],
    preview: Pos[] = [],
    navigate: ReturnType<typeof guide> | undefined
  let width = 0,
    height = 0,
    drag = false,
    moved = false
  function draw(canvas: HTMLCanvasElement, tiny = false) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      dpr = Math.min(2, devicePixelRatio * 1.35)
    if (!w || !h) return
    const lang = getLocale()
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    const ctx = canvas.getContext('2d')!
    const fx = tiny ? c.p.x : x,
      fz = tiny ? c.p.z : z
    const floor = tiny ? levels[floorIndex(c.p.y, c.p)] : y,
      scale = tiny ? w / 164 : zoom
    const X = (v: number) => w / 2 + (v - fx) * scale,
      Z = (v: number) => h / 2 + (v - fz) * scale
    const pins = byLevel.get(floor) ?? []
    const visible = floorMarkers(pins, scale, tiny, tiny ? undefined : choice, dest, tiny ? undefined : matches)
    if (!tiny) atlasMarkers.clear()
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#17283a'
    ctx.fillRect(0, 0, w, h)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    function rect(x0: number, z0: number, x1: number, z1: number, fill: string) {
      ctx.fillStyle = fill
      ctx.fillRect(X(x0), Z(z0), (x1 - x0) * scale + 0.45, (z1 - z0) * scale + 0.45)
    }
    function ring(cx: number, cy: number, r: number, fill: string) {
      ctx.beginPath()
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
      ctx.fillStyle = fill
      ctx.fill()
    }
    function text(word: string, cx: number, cy: number, size = 14, color = '#ecf5ff') {
      ctx.font = '600 ' + size + 'px ' + font
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.strokeStyle = '#17283a'
      ctx.lineWidth = 3.5
      ctx.strokeText(word, cx, cy, w - 8)
      ctx.fillStyle = color
      ctx.fillText(word, cx, cy, w - 8)
    }
    // Use the same street network and building outlines as the walk.
    const outline = (ps: [number, number][]) => {
      ctx.beginPath()
      for (const [x, z] of ps) ctx.lineTo(X(x), Z(z))
    }
    ctx.globalAlpha = floor < 0 ? 0.38 : 0.91
    for (const a of world.streetMap.parks) {
      outline(a.points)
      ctx.fillStyle = a.type === 'water' ? '#164864' : '#23483f'
      ctx.fill()
    }
    for (const a of world.streetMap.roads) {
      outline(a.points)
      ctx.strokeStyle = '#273b4f'
      ctx.lineWidth = Math.max(0.75, scale * a.width * 0.8)
      ctx.stroke()
    }
    ctx.fillStyle = '#203245'
    ctx.strokeStyle = '#2a4156'
    ctx.lineWidth = 1
    for (const b of world.buildings) {
      if (X(b.x1) < 0 || X(b.x0) > w || Z(b.z1) < 0 || Z(b.z0) > h) continue
      outline(b.ring)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    for (const a of surfaces) {
      if (a.y !== floor || X(a.x1) < 0 || X(a.x0) > w || Z(a.z1) < 0 || Z(a.z0) > h) continue
      ctx.beginPath()
      for (const ring of a.rings) {
        ctx.moveTo(X(ring[0][0]), Z(ring[0][1]))
        for (let j = 1; j < ring.length; j++) ctx.lineTo(X(ring[j][0]), Z(ring[j][1]))
        ctx.closePath()
      }
      ctx.fillStyle =
        a.style === 'park' ? '#386957' : a.style === 'paid' || a.style === 'platform' ? '#326f88' : '#506980'
      ctx.fill('evenodd')
    }
    if (!tiny && scale >= 3) {
      // Use the actual arrival polygons rather than making a second map of shop fronts.
      const trace = (a: Rect) => {
        outline(a.ring ?? [[a.x0, a.z0], [a.x1, a.z0], [a.x1, a.z1], [a.x0, a.z1]])
        ctx.closePath()
      }
      ctx.strokeStyle = '#98d2cc99'
      for (const p of pins) {
        for (const a of p.arrival ?? []) {
          if (X(a.x1) < 0 || X(a.x0) > w || Z(a.z1) < 0 || Z(a.z0) > h) continue
          trace(a)
          ctx.fillStyle = '#64c5bb38'
          ctx.fill()
          ctx.stroke()
          if (!a.exclude) continue
          ctx.save()
          ctx.clip()
          ctx.fillStyle = '#334861'
          for (const solid of a.exclude) {
            trace(solid)
            ctx.fill()
          }
          ctx.restore()
        }
      }
    }
    for (const t of world.tracks) {
      if (t.y !== floor) continue
      ctx.beginPath()
      for (const [j, [x, z]] of t.path.entries()) {
        if (j === 0) ctx.moveTo(X(x), Z(z))
        else ctx.lineTo(X(x), Z(z))
      }
      ctx.strokeStyle = '#101c28'
      ctx.lineWidth = Math.max(0.75, 2.94 * scale)
      ctx.stroke()
      if (!tiny && scale > 1.7) {
        for (const q of [0.22, 0.78]) {
          const [u, v] = t.path[Math.floor(q * t.path.length)]
          text(String(t.number), X(u), Z(v), 11, '#91d8ff')
        }
      }
    }
    for (const b of obstacles) {
      if (b.y !== floor) continue
      if (!b.ring) rect(b.x0, b.z0, b.x1, b.z1, '#334861')
      else {
        ctx.beginPath()
        for (const [x, z] of b.ring) ctx.lineTo(X(x), Z(z))
        ctx.closePath()
        ctx.fillStyle = '#334861'
        ctx.fill()
      }
    }
    for (const a of ramps) {
      if (a.from.y !== floor && a.to.y !== floor) continue
      const cx = X((a.from.x + a.to.x) / 2),
        cy = Z((a.from.z + a.to.z) / 2)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(Math.atan2(a.dz, a.dx))
      ctx.fillStyle = '#829aaf'
      ctx.fillRect((-a.length * scale) / 2, -a.w * scale, a.length * scale, a.w * 2 * scale)
      ctx.restore()
    }
    if (!tiny) {
      for (const m of rampArrows(ramps, floor, scale)) text(m.label, X(m.x), Z(m.z), 14)
      for (const [label, px, pz] of world.mapLabels) {
        ctx.font = '700 20px ' + font
        ctx.textAlign = 'center'
        ctx.fillStyle = '#a2c0e445'
        ctx.fillText(label[lang], X(px), Z(pz))
      }
      width = w
      height = h
    }
    // Reserve space for the map controls before placing longer translated labels.
    const occupied: [number, number, number, number][] = []
    const toolbar: [number, number, number][] = []
    if (!tiny) {
      const origin = canvas.getBoundingClientRect()
      for (const node of controls) {
        const box = node.getBoundingClientRect()
        toolbar.push([box.left - origin.left, box.top - origin.top, box.bottom - origin.top])
      }
      for (const panel of [el('key'), selected]) {
        if (panel.hidden) continue
        const box = panel.getBoundingClientRect()
        occupied.push([
          box.left - origin.left,
          box.top - origin.top,
          box.right - origin.left,
          box.bottom - origin.top,
        ])
      }
    }
    function label(word: string, cx: number, cy: number, offset: number, size: number, color: string) {
      ctx.font = '600 ' + size + 'px ' + font
      const width = Math.min(w - 8, ctx.measureText(word).width)
      for (const row of [cy + offset, cy - offset]) {
        if (row < 10 || row > h - 10) continue
        let right = w
        for (const [x, top, bottom] of toolbar)
          if (row + 10 > top && row - 10 < bottom) right = Math.min(right, x)
        const left = Math.min(Math.max(4, cx - width / 2), right - width - 4)
        if (left < 0 || cx > left + width + 4) continue
        const overlaps = occupied.some(
          ([x, y, endX, endY]) => left < endX + 6 && left + width + 6 > x && row + 10 > y && row - 10 < endY,
        )
        if (overlaps) continue
        text(word, left + width / 2, row, size, color)
        occupied.push([left, row - 10, left + width, row + 10])
        break
      }
    }
    // Ghost landmarks from other levels take lower priority than this floor's labels.
    const secondaryLabels: [string, number, number][] = []
    for (const p of otherFloorMarkers(places, floor, scale, dest, floorOf)) {
      const cx = X(p.x),
        cy = Z(p.z)
      if (cx < 0 || cx > w || cy < 0 || cy > h || Math.hypot(cx - X(c.p.x), cy - Z(c.p.z)) < (tiny ? 15 : 36))
        continue
      if (visible.some((o) => Math.abs(cx - X(o.x)) < 65 && Math.abs(cy - Z(o.z)) < 33))
        continue
      if (!tiny) atlasMarkers.add(p)
      ctx.globalAlpha = tiny ? 0.85 : 0.77
      ring(cx, cy, tiny ? 2.7 : 4, colors[p.kind])
      if (!tiny || world.miniLabels.includes(p.id))
        secondaryLabels.push([p.name[lang] + (tiny ? '' : ' · ' + world.floorLabel(p)), cx, cy])
      ctx.globalAlpha = 1
    }
    if (!tiny && preview.length && choice && choice !== dest) {
      ctx.strokeStyle = '#5bc0e866'
      ctx.lineWidth = 2.5
      ctx.setLineDash([3, 7])
      ctx.beginPath()
      for (const p of preview) ctx.lineTo(X(p.x), Z(p.z))
      ctx.stroke()
      ctx.strokeStyle = '#6ee2ff'
      ctx.lineWidth = 4
      ctx.setLineDash([9, 6])
      ctx.beginPath()
      let pen = false
      for (const p of preview) {
        if (floorIndex(p.y, p) !== floorIndex(floor)) {
          pen = false
          continue
        }
        if (pen) ctx.lineTo(X(p.x), Z(p.z))
        else ctx.moveTo(X(p.x), Z(p.z))
        pen = true
      }
      ctx.stroke()
      ctx.setLineDash([])
    }
    if (route.length) {
      if (!tiny) {
        ctx.strokeStyle = '#b49042'
        ctx.lineWidth = 3
        ctx.setLineDash([4, 7])
        ctx.beginPath()
        for (const p of route) ctx.lineTo(X(p.x), Z(p.z))
        ctx.stroke()
        ctx.setLineDash([])
      }
      ctx.strokeStyle = '#ffca4c'
      ctx.lineWidth = tiny ? 3 : 5
      ctx.beginPath()
      let pen = false
      for (const p of route) {
        if (floorIndex(p.y, p) !== floorIndex(floor)) {
          pen = false
          continue
        }
        if (pen) ctx.lineTo(X(p.x), Z(p.z))
        else ctx.moveTo(X(p.x), Z(p.z))
        pen = true
      }
      ctx.stroke()
    }
    const primaryLabels: [Place, number, number, boolean][] = []
    const drawnLifts = !tiny && scale > 0.85
    const here = tiny ? zone(c.p) : undefined
    for (const p of visible) {
      const cx = X(p.x),
        cy = Z(p.z),
        highlight = (!tiny && p === choice) || p === dest,
        isLift = drawnLifts && !!liftAt(world, p)
      if (cx < 0 || cx > w || cy < 0 || cy > h) continue
      if (!tiny) atlasMarkers.add(p)
      if (highlight) ring(cx, cy, 15, '#ffc34c66')
      if (!isLift) {
        ring(cx, cy, tiny ? 5 : 9, '#102238')
        ring(cx, cy, tiny ? 3 : 6, highlight ? '#ffc34c' : colors[p.kind])
      }
      if (highlight) primaryLabels.unshift([p, cx, cy, true])
      else if (!tiny || p === here) primaryLabels.push([p, cx, cy, false])
    }
    if (drawnLifts) {
      for (const m of liftMarkers(world, floor)) {
        const cx = X(m.x),
          cy = Z(m.z)
        if (cx < -16 || cx > w + 16 || cy < -16 || cy > h + 16) continue
        const s = scale > 1.8 ? 10 : 8
        ctx.fillStyle = m.paid ? '#193b56' : '#4a3816'
        ctx.strokeStyle = m.paid ? '#76c2ff' : '#ffca4c'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.roundRect(cx - s, cy - s, s * 2, s * 2, 4)
        ctx.fill()
        ctx.stroke()
        ctx.font = '700 ' + (scale > 1.8 ? 12 : 10) + 'px ' + font
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = m.paid ? '#d8f1ff' : '#ffe6a3'
        ctx.fillText('⇅', cx, cy + 0.5)
      }
    }
    for (const [p, cx, cy, highlight] of primaryLabels) {
      const above = Math.abs(cy - Z(c.p.z)) < 24 && cy < Z(c.p.z)
      const offset = (above ? -1 : 1) * (tiny ? 15 : 20)
      label(p.name[lang], cx, cy, offset, tiny ? 11 : 14, highlight ? '#ffc34c' : '#fff')
    }
    ctx.globalAlpha = tiny ? 0.85 : 0.77
    for (const [word, cx, cy] of secondaryLabels)
      label(word, cx, cy, tiny ? 10 : 16, tiny ? 10 : 13, '#cee1ef')
    ctx.globalAlpha = 1
    if (!tiny && hovered && hovered !== choice && atlasMarkers.has(hovered)) {
      const hx = X(hovered.x),
        hy = Z(hovered.z)
      if (hx >= -40 && hx <= w + 40 && hy >= -40 && hy <= h + 40) {
        ctx.save()
        ctx.strokeStyle = '#ffdf85'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(hx, hy, 12, 0, Math.PI * 2)
        ctx.stroke()
        const tip = hovered.name[lang] + ' · ' + world.floorLabel(hovered)
        ctx.font = '600 13px ' + font
        const tw = ctx.measureText(tip).width + 18
        const bx = Math.min(Math.max(8, hx - tw / 2), w - tw - 8)
        const by = Math.max(8, hy - 38)
        ctx.fillStyle = '#0d1a2be8'
        ctx.strokeStyle = '#ffca4c99'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.roundRect(bx, by, tw, 26, 7)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#fff'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(tip, bx + tw / 2, by + 13.5)
        ctx.restore()
      }
    }
    if (floor === levels[floorIndex(c.p.y, c.p)]) {
      ctx.save()
      ctx.translate(X(c.p.x), Z(c.p.z))
      ctx.rotate(c.yaw)
      ctx.fillStyle = '#ffcf5838'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.arc(0, 0, 42, -2.23, -0.91)
      ctx.fill()
      ctx.beginPath()
      ctx.moveTo(0, -12)
      ctx.lineTo(8, 9)
      ctx.lineTo(0, 5)
      ctx.lineTo(-8, 9)
      ctx.closePath()
      ctx.strokeStyle = '#112035'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.fillStyle = '#ffca4c'
      ctx.fill()
      ctx.restore()
    }
    ctx.save()
    ctx.translate(tiny ? w - 19 : 34, tiny ? 20 : 38)
    ctx.rotate(-0.55)
    ring(0, 0, tiny ? 12 : 17, '#112135')
    text('N', 0, 0, tiny ? 11 : 15)
    ctx.restore()
  }
  const paint = () => {
    if (!screen.hidden) draw(atlas)
  }
  function updateSelection() {
    selected.hidden = !choice
    if (choice) {
      const active = choice === dest && route.length ? route : preview
      let meta: string
      if (active.length >= 2) {
        const s = routeSummary(world, active)
        meta = s.distanceM + ' m (~' + s.walkMin + ' min)' + (s.liftCount ? ' · ⇅×' + s.liftCount : '')
      } else {
        const meters = Math.round(Math.hypot(choice.x - c.p.x, choice.z - c.p.z, choice.y - c.p.y))
        const eta = Math.max(1, Math.round(meters / 84))
        meta = meters + ' m (~' + eta + ' min)'
      }
      selected.querySelector('h2')!.textContent = choice.name[getLocale()]
      selected.querySelector('small')!.textContent = selectionFloor(world, choice) + ' · ' + choice.jp + ' · ' + meta
      el('navigate').textContent = t(dest === choice ? 'cancel' : 'navigate')
    }
    for (const { button, place } of destinations) button.classList.toggle('selected', place === choice)
  }
  function choose(p?: Place, focus = true) {
    choice = p
    preview = p ? (p === dest ? route : guide(p)(c.p)) : []
    updateSelection()
    if (p && focus) {
      x = p.x
      z = p.z
      y = floorOf(p)
      if (zoom < 2.5) zoom = 2.5
      if (p.arrival) zoom = Math.max(zoom, 8)
      if (p.id.startsWith('track')) zoom = Math.max(zoom, 6)
    }
    floors()
    paint()
  }
  const destinations = places.map((p) => {
    const isLift = !!liftAt(world, p)
    const b = document.createElement('button')
    const dot = document.createElement('b')
    dot.style.background = isLift ? '#ffca4c' : colors[p.kind]
    const name = document.createTextNode('')
    const floor = document.createElement('span')
    floor.textContent = world.floorLabel(p)
    b.append(dot, name, floor)
    b.dataset.place = p.id
    b.title = p.jp
    b.addEventListener('click', () => choose(p), { signal })
    b.addEventListener(
      'dblclick',
      () => {
        choose(p)
        if (choice === p && dest !== p) el('navigate').click()
      },
      { signal },
    )
    list.append(b)
    const terms = [
      p.name['zh-CN'],
      p.name.en,
      p.jp,
      ...(p.aliases ?? []),
      dictionaries['zh-CN'][p.kind],
      dictionaries.en[p.kind],
      ...(isLift ? [dictionaries['zh-CN'].elevator, dictionaries.en.elevator, dictionaries.en.filterLifts] : []),
    ]
    return { button: b, name, place: p, isLift, search: normalize(terms.join('\n')), rank: 0 }
  })
  let filtered = destinations
  function applyFilter() {
    const term = normalize(input.value)
    filtered = destinations.filter((item) => {
      const show = matchesPlace(item.place, item.isLift, activeFilter, item.search, term)
      item.button.hidden = !show
      if (show && term) item.rank = searchRank(item.place, term)
      return show
    })
    if (term) filtered.sort((a, b) => a.rank - b.rank)
    const visible = filtered.length
    // Keep keyboard selection and visual order identical, including after clearing the search.
    list.prepend(...filtered.map((item) => item.button))
    matches = term ? new Set(filtered.map((item) => item.place)) : undefined
    paint()
    clearSearch.hidden = !input.value
    matchCount.textContent =
      visible === destinations.length ? String(destinations.length) : visible + '/' + destinations.length
    emptyState.hidden = visible > 0
  }
  function setFilter(next: MapFilter) {
    activeFilter = next
    for (const btn of filterButtons) {
      const active = btn.dataset.filter === next
      btn.classList.toggle('active', active)
      btn.setAttribute('aria-pressed', String(active))
    }
    applyFilter()
  }
  for (const btn of filterButtons) {
    btn.addEventListener('click', () => setFilter((btn.dataset.filter as MapFilter) ?? 'all'), { signal })
  }
  input.addEventListener('input', applyFilter, { signal })
  input.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Enter' && !e.isComposing) {
        const first = filtered[0]
        if (first) {
          e.preventDefault()
          choose(first.place)
        }
      }
    },
    { signal },
  )
  clearSearch.addEventListener(
    'click',
    () => {
      input.value = ''
      applyFilter()
      input.focus()
    },
    { signal },
  )
  window.addEventListener(
    'keydown',
    (e) => {
      if (screen.hidden || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
      if (document.activeElement === input) return
      if (e.key === '/') {
        e.preventDefault()
        input.focus()
        return
      }
      if (e.code === 'PageUp' || e.code === 'BracketRight') {
        e.preventDefault()
        const idx = levels.indexOf(y)
        if (idx >= 0 && idx < levels.length - 1) {
          y = levels[idx + 1]
          choose()
        }
        return
      }
      if (e.code === 'PageDown' || e.code === 'BracketLeft') {
        e.preventDefault()
        const idx = levels.indexOf(y)
        if (idx > 0) {
          y = levels[idx - 1]
          choose()
        }
        return
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        magnify(1.25)
        return
      }
      if (e.key === '-') {
        e.preventDefault()
        magnify(0.8)
        return
      }
      if (e.key === '0') {
        e.preventDefault()
        resetView()
        choose()
      }
    },
    { signal },
  )
  const floorBar = el('floors')
  floorBar.classList.toggle('cols-2', floorNames.length > 16)
  function floors() {
    const current = levels[floorIndex(c.p.y, c.p)]
    let activeBtn: Element | undefined
    Array.from(floorBar.children).forEach((b, i) => {
      const h = levels[levels.length - 1 - i]
      const active = h === y
      b.classList.toggle('active', active)
      b.classList.toggle('current', h === current)
      if (active) activeBtn = b
    })
    if (activeBtn && !screen.hidden) activeBtn.scrollIntoView({ block: 'nearest' })
  }
  for (const [i, h] of levels.entries()) {
    const b = document.createElement('button')
    b.textContent = floorNames[i]
    b.addEventListener(
      'click',
      () => {
        y = h
        choose()
      },
      { signal },
    )
    floorBar.prepend(b)
  }
  function resetView() {
    x = c.p.x
    z = c.p.z
    y = levels[floorIndex(c.p.y, c.p)]
  }
  function magnify(factor: number, dx = 0, dz = 0) {
    const old = zoom
    zoom = Math.min(15, Math.max(0.35, zoom * factor))
    x += dx / old - dx / zoom
    z += dz / old - dz / zoom
    paint()
  }
  el('centre').addEventListener(
    'click',
    () => {
      resetView()
      choose()
    },
    { signal },
  )
  el('plus').addEventListener('click', () => magnify(1.35), { signal })
  el('minus').addEventListener('click', () => magnify(1 / 1.35), { signal })
  el('leave').addEventListener('click', close, { signal })
  atlas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      magnify(Math.exp(-e.deltaY * 0.0017), e.offsetX - width / 2, e.offsetY - height / 2)
    },
    { signal },
  )
  function placeAtCanvas(offsetX: number, offsetY: number) {
    const dist = (p: Place) =>
      Math.hypot(offsetX - width / 2 - (p.x - x) * zoom, offsetY - height / 2 - (p.z - z) * zoom)
    return Array.from(atlasMarkers)
      .filter((p) => dist(p) < 20)
      .sort((a, b) => Number(floorOf(a) !== y) - Number(floorOf(b) !== y) || dist(a) - dist(b))[0]
  }
  atlas.addEventListener(
    'pointerdown',
    (e) => {
      atlas.setPointerCapture(e.pointerId)
      drag = true
      moved = false
      atlas.style.cursor = 'grabbing'
    },
    { signal },
  )
  atlas.addEventListener(
    'pointermove',
    (e) => {
      if (drag) {
        if (e.movementX || e.movementY) moved = true
        x -= e.movementX / zoom
        z -= e.movementY / zoom
        paint()
        return
      }
      const next = placeAtCanvas(e.offsetX, e.offsetY)
      if (next !== hovered) {
        hovered = next
        atlas.style.cursor = hovered ? 'pointer' : 'grab'
        paint()
      }
    },
    { signal },
  )
  atlas.addEventListener(
    'pointerleave',
    () => {
      if (!hovered) return
      hovered = undefined
      atlas.style.cursor = 'grab'
      paint()
    },
    { signal },
  )
  atlas.addEventListener(
    'pointerup',
    (e) => {
      drag = false
      if (!moved) {
        choose(placeAtCanvas(e.offsetX, e.offsetY))
      }
      atlas.style.cursor = hovered ? 'pointer' : 'grab'
    },
    { signal },
  )
  atlas.addEventListener(
    'dblclick',
    (e) => {
      const target = placeAtCanvas(e.offsetX, e.offsetY)
      if (!target) return
      choose(target)
      if (dest !== target) el('navigate').click()
    },
    { signal },
  )
  atlas.addEventListener(
    'lostpointercapture',
    () => {
      drag = false
    },
    { signal },
  )
  function clear() {
    navigate = undefined
    dest = undefined
    route = []
    el('direction').hidden = true
  }
  el('navigate').addEventListener(
    'click',
    () => {
      if (choice === dest) {
        clear()
        close()
        notify(t('canceled'))
        return
      }
      if (!choice) return
      dest = choice
      navigate = guide(choice)
      route = preview.length ? preview : navigate(c.p)
      preview = []
      close()
      notify(t('navigating', { place: dest.name[getLocale()] }))
    },
    { signal },
  )
  function updateDirection() {
    if (!dest || !route.length) return
    const ride = nextLift()
    if (ride && liftAt(world, c.p) === ride.lift) {
      el('direction').textContent = t('liftRide', {
        floor: liftDisplay(ride.lift, ride.lift.numbers[ride.lift.levels.indexOf(ride.to)]),
      })
      el('direction').hidden = false
      return
    }
    const p = route[Math.min(6, (ride?.index ?? route.length) - 1)]
    const delta = Math.atan2(p.x - c.p.x, c.p.z - p.z) - c.yaw
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
      (Math.round((delta * 4) / Math.PI) + 8 * 100000) % 8
    ]
    const lift = p.y > c.p.y + 0.1 ? t('up') : p.y < c.p.y - 0.1 ? t('down') : ''
    const summary = routeSummary(world, route)
    const detail = t('direction', {
      place: dest.name[getLocale()],
      floor: world.floorLabel(dest),
      distance: summary.distanceM,
    })
    const rideTag = summary.liftCount > 0 ? `⇅×${summary.liftCount}` : ''
    el('direction').textContent = [arrow, lift, detail, rideTag, `~${summary.walkMin} min`].filter(Boolean).join('  ')
    el('direction').hidden = false
  }
  function nextLift() {
    for (let i = 1; i < route.length; i++) {
      const ride = liftStep(world, route[i - 1], route[i])
      if (ride) return { ...ride, index: i }
    }
  }
  function tick() {
    if (c.ride) return
    if (dest && navigate) {
      if (!route.length || c.p.distanceToSquared(route[0]) > 0.2 ** 2) route = navigate(c.p)
      if (!route.length) el('direction').hidden = true
      if (atDestination(world, c.p, dest)) {
        notify(t('arrived', { place: dest.name[getLocale()] }))
        clear()
      } else updateDirection()
    }
    draw(mini, true)
  }
  window.addEventListener('resize', paint, { signal })
  onLocaleChange(() => {
    for (const { name, place } of destinations) name.data = place.name[getLocale()]
    updateSelection()
    updateDirection()
    paint()
    draw(mini, true)
  }, signal)
  return {
    tick,
    get path() {
      return route
    },
    nextLift,
    open: (p?: Place) => {
      input.value = ''
      setFilter('all')
      zoom = Math.max(0.58, Math.min(2.65, atlas.clientHeight / 670))
      resetView()
      choose(p ?? dest, !!p)
    },
    clear,
  }
}
