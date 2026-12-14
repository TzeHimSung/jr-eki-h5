import type { Pos, Place, WalkMap } from './world.ts'
import { dictionaries, getLocale, onLocaleChange, t } from '../i18n/index.ts'
import type { makeGuide } from './route.ts'
import { element as el } from './icons.ts'
import type { Controller } from './controller.ts'

const colors: Record<string, string> = { mall: '#f99c91', rail: '#76c2ff', view: '#74dbc4' }
const font = '"Segoe UI","Microsoft YaHei",sans-serif'
export function maps(
  c: Controller,
  close: () => void,
  notify: (text: string) => void,
  world: WalkMap,
  signal: AbortSignal,
  guide: Awaited<ReturnType<typeof makeGuide>>,
) {
  const { surfaces, obstacles, places, ramps, floorIndex, floorNames, levels, zone } = world

  const atlas = el<HTMLCanvasElement>('atlas'),
    mini = el<HTMLCanvasElement>('radar')
  const screen = el('map'),
    selected = el('selection'),
    list = el('destinations'),
    input = el<HTMLInputElement>('search')
  const controls = [el('leave'), el('floors'), el('zoom')]
  let x = 0,
    z = 0,
    zoom = 3,
    y = 0,
    choice: Place | undefined,
    dest: Place | undefined
  let route: Pos[] = [],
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
    const floor = tiny ? levels[floorIndex(c.p.y)] : y,
      scale = tiny ? w / 164 : zoom
    const X = (v: number) => w / 2 + (v - fx) * scale,
      Z = (v: number) => h / 2 + (v - fz) * scale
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
    // Street grid, rail lines and the rest of the station give context on upper floors.
    for (let i = -19; i <= 19; i++)
      for (let j = -19; j <= 19; j++) rect(i * 32 + 2, j * 29 + 2, i * 32 + 31, j * 29 + 28, '#203348')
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
    for (const t of world.tracks) {
      if (t.y !== floor) continue
      const dx = t.axis === 'x' ? t.halfLength : 1.5,
        dz = t.axis === 'z' ? t.halfLength : 1.5
      rect(t.x - dx, t.z - dz, t.x + dx, t.z + dz, '#101c28')
      if (!tiny && scale > 1.7) {
        const s = t.axis === 'x'
        const offset = s ? 1 : 0
        const number = t.number
        for (const dir of [-1, 1])
          text(String(number), X(t.x + dir * offset * 72), Z(t.z + dir * (1 - offset) * 58), 11, '#91d8ff')
      }
    }
    for (const b of obstacles) if (b.y === floor) rect(b.x0, b.z0, b.x1, b.z1, '#334861')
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
      if (!tiny && scale > 1.55) text(a.from.y === floor ? '↑' : '↓', cx, cy, 14)
    }
    if (!tiny) {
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
    const secondary = places
      .filter((p) => p.y !== floor)
      .sort((a, b) => Math.abs(b.y - floor) - Math.abs(a.y - floor))
    for (const p of secondary) {
      if (p.id.startsWith('track') && p !== dest) continue
      const cx = X(p.x),
        cy = Z(p.z)
      if (cx < 0 || cx > w || cy < 0 || cy > h || Math.hypot(cx - X(c.p.x), cy - Z(c.p.z)) < (tiny ? 15 : 36))
        continue
      if (places.some((o) => o.y === floor && Math.abs(cx - X(o.x)) < 65 && Math.abs(cy - Z(o.z)) < 33))
        continue
      ctx.globalAlpha = tiny ? 0.85 : 0.77
      ring(cx, cy, tiny ? 2.7 : 4, colors[p.kind])
      if (!tiny || world.miniLabels.includes(p.id))
        secondaryLabels.push([p.name[lang] + (tiny ? '' : ' · ' + floorNames[floorIndex(p.y)]), cx, cy])
      ctx.globalAlpha = 1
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
        if (floorIndex(p.y) !== floorIndex(floor)) {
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
    for (const p of places) {
      if (p.y !== floor) continue
      const cx = X(p.x),
        cy = Z(p.z),
        highlight = (!tiny && p === choice) || p === dest
      if (cx < 0 || cx > w || cy < 0 || cy > h) continue
      if (highlight) ring(cx, cy, 14, '#ffc34c66')
      ring(cx, cy, tiny ? 5 : 9, '#102238')
      ring(cx, cy, tiny ? 3 : 6, highlight ? '#ffc34c' : colors[p.kind])
      if (highlight) primaryLabels.unshift([p, cx, cy, true])
      else if (!tiny || p === zone(c.p)) primaryLabels.push([p, cx, cy, false])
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
    if (floor === levels[floorIndex(c.p.y)]) {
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
      selected.querySelector('h2')!.textContent = choice.name[getLocale()]
      selected.querySelector('small')!.textContent = floorNames[floorIndex(choice.y)] + ' · ' + choice.jp
      el('navigate').textContent = t(dest === choice ? 'cancel' : 'navigate')
    }
    for (const { button, place } of destinations) button.classList.toggle('selected', place === choice)
  }
  function choose(p?: Place, focus = true) {
    choice = p
    updateSelection()
    if (p && focus) {
      x = p.x
      z = p.z
      y = p.y
      if (zoom < 2.5) zoom = 2.5
      if (p.id.startsWith('track')) zoom = Math.max(zoom, 6)
    }
    floors()
    paint()
  }
  const destinations = places.map((p) => {
    const b = document.createElement('button')
    const dot = document.createElement('b')
    dot.style.background = colors[p.kind]
    const name = document.createTextNode('')
    const floor = document.createElement('span')
    floor.textContent = floorNames[floorIndex(p.y)]
    b.append(dot, name, floor)
    b.dataset.place = p.id
    b.title = p.jp
    b.onclick = () => choose(p)
    list.append(b)
    const terms = [p.name['zh-CN'], p.name.en, p.jp, dictionaries['zh-CN'][p.kind], dictionaries.en[p.kind]]
    return { button: b, name, place: p, search: terms.join('\n').normalize('NFKC').toLowerCase() }
  })
  input.oninput = () => {
    const term = input.value.trim().normalize('NFKC').toLowerCase()
    for (const { button, search } of destinations) button.hidden = !search.includes(term)
  }
  function floors() {
    Array.from(el('floors').children).forEach((b, i) =>
      b.classList.toggle('active', levels[levels.length - 1 - i] === y),
    )
  }
  for (const [i, h] of levels.entries()) {
    const b = document.createElement('button')
    b.textContent = floorNames[i]
    b.onclick = () => {
      y = h
      choose()
    }
    el('floors').prepend(b)
  }
  function resetView() {
    x = c.p.x
    z = c.p.z
    y = levels[floorIndex(c.p.y)]
  }
  function magnify(factor: number, dx = 0, dz = 0) {
    const old = zoom
    zoom = Math.min(15, Math.max(0.35, zoom * factor))
    x += dx / old - dx / zoom
    z += dz / old - dz / zoom
    paint()
  }
  el('centre').onclick = () => {
    resetView()
    choose()
  }
  el('plus').onclick = () => magnify(1.35)
  el('minus').onclick = () => magnify(1 / 1.35)
  el('leave').onclick = close
  atlas.onwheel = (e) => {
    e.preventDefault()
    magnify(Math.exp(-e.deltaY * 0.0017), e.offsetX - width / 2, e.offsetY - height / 2)
  }
  atlas.onpointerdown = (e) => {
    atlas.setPointerCapture(e.pointerId)
    drag = true
    moved = false
  }
  atlas.onpointermove = (e) => {
    if (!drag) return
    if (e.movementX || e.movementY) moved = true
    x -= e.movementX / zoom
    z -= e.movementY / zoom
    paint()
  }
  atlas.onpointerup = (e) => {
    drag = false
    if (!moved) {
      const hit = (p: Place) =>
        Math.hypot(e.offsetX - width / 2 - (p.x - x) * zoom, e.offsetY - height / 2 - (p.z - z) * zoom) < 20
      const matches = places
        .filter(hit)
        .sort(
          (a, b) =>
            Number(a.y !== y) - Number(b.y !== y) ||
            Math.hypot(e.offsetX - width / 2 - (a.x - x) * zoom, e.offsetY - height / 2 - (a.z - z) * zoom) -
              Math.hypot(e.offsetX - width / 2 - (b.x - x) * zoom, e.offsetY - height / 2 - (b.z - z) * zoom),
        )
      choose(matches[0])
    }
  }
  atlas.onlostpointercapture = () => {
    drag = false
  }
  function clear() {
    navigate = undefined
    dest = undefined
    route = []
    el('direction').hidden = true
  }
  el('navigate').onclick = () => {
    if (choice === dest) {
      clear()
      close()
      notify(t('canceled'))
      return
    }
    if (!choice) return
    dest = choice
    navigate = guide(choice)
    route = navigate(c.p)
    close()
    notify(t('navigating', { place: dest.name[getLocale()] }))
  }
  function updateDirection() {
    if (!dest || !route.length) return
    const p = route[Math.min(6, route.length - 1)]
    const delta = Math.atan2(p.x - c.p.x, c.p.z - p.z) - c.yaw
    const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][
      (Math.round((delta * 4) / Math.PI) + 8 * 100000) % 8
    ]
    const lift = p.y > c.p.y + 0.1 ? t('up') : p.y < c.p.y - 0.1 ? t('down') : ''
    const detail = t('direction', {
      place: dest.name[getLocale()],
      floor: floorNames[floorIndex(dest.y)],
      distance: Math.round(
        route
          .slice(1)
          .reduce((d, b, i) => d + Math.hypot(b.x - route[i].x, b.z - route[i].z, b.y - route[i].y), 0),
      ),
    })
    el('direction').textContent = [arrow, lift, detail].filter(Boolean).join('  ')
    el('direction').hidden = false
  }
  function tick() {
    if (dest && navigate) {
      route = navigate(c.p)
      if (!route.length) el('direction').hidden = true
      if (c.p.distanceTo(dest) < (dest.id.startsWith('track') ? 1.7 : 2.7)) {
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
    open: (p?: Place) => {
      input.value = ''
      input.dispatchEvent(new Event('input'))
      zoom = Math.max(0.58, Math.min(2.65, atlas.clientHeight / 670))
      resetView()
      choose(p ?? dest, !!p)
    },
    clear,
  }
}
