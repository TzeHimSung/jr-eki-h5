import type { Pos, Place, WalkMap } from './world.ts'
import { makeGuide } from './route.ts'
import { element as el } from './icons.ts'
import type { Controller } from './controller.ts'

const colors: Record<string, string> = { mall: '#f99c91', rail: '#76c2ff', view: '#74dbc4' }
const names: Record<string, string> = { mall: '商场', rail: '车站', view: '广场' }
const font = '"Segoe UI","Microsoft YaHei",sans-serif'
export function maps(
  c: Controller,
  close: () => void,
  notify: (text: string) => void,
  world: WalkMap,
  signal: AbortSignal,
) {
  const { areas, obstacles, places, ramps, floorIndex, floorNames, levels, zone } = world
  const guide = makeGuide(world)
  const atlas = el<HTMLCanvasElement>('atlas'),
    mini = el<HTMLCanvasElement>('radar')
  const screen = el('map'),
    selected = el('selection'),
    list = el('destinations'),
    input = el<HTMLInputElement>('search')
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
      ctx.strokeText(word, cx, cy)
      ctx.fillStyle = color
      ctx.fillText(word, cx, cy)
    }
    // Street grid, rail lines and the rest of the station give context on upper floors.
    for (let i = -7; i <= 7; i++)
      for (let j = -9; j <= 7; j++) rect(i * 32 + 2, j * 29 + 2, i * 32 + 31, j * 29 + 28, '#203348')
    for (const a of areas) rect(a.x0, a.z0, a.x1, a.z1, a.style === 'park' ? '#254948' : '#293f55')
    for (let i = -3; i <= 3; i++) rect(-235, i * 10 - 1.6, 215, i * 10 + 1.6, '#16263a')
    for (const a of areas)
      if (a.y === floor) rect(a.x0, a.z0, a.x1, a.z1, a.style === 'park' ? '#386957' : '#506980')
    for (const b of obstacles) if (b.y === floor) rect(b.x0, b.z0, b.x1, b.z1, '#334861')
    for (const a of ramps) {
      if (a.y !== floor && a.y + 6 !== floor) continue
      rect(a.x - a.w, Math.min(a.from, a.to), a.x + a.w, Math.max(a.from, a.to), '#829aaf')
      const cx = X(a.x),
        cy = Z((a.from + a.to) / 2)
      if (!tiny || scale > 2) text(a.y === floor ? '↑' : '↓', cx, cy, 14)
    }
    if (!tiny) {
      for (const [t, px, pz] of world.mapLabels) {
        ctx.font = '700 20px ' + font
        ctx.textAlign = 'center'
        ctx.fillStyle = '#a2c0e445'
        ctx.fillText(t, X(px), Z(pz))
      }
      width = w
      height = h
    }
    // Ghost landmarks from other levels orient the player in the stacked station.
    const anchors: number[][] = []
    const secondary = places
      .filter((p) => p.y !== floor)
      .sort((a, b) => Math.abs(b.y - floor) - Math.abs(a.y - floor))
    for (const p of secondary) {
      const cx = X(p.x),
        cy = Z(p.z)
      if (cx < 0 || cx > w || cy < 0 || cy > h || Math.hypot(cx - X(c.p.x), cy - Z(c.p.z)) < (tiny ? 15 : 36))
        continue
      if (places.some((o) => o.y === floor && Math.abs(cx - X(o.x)) < 65 && Math.abs(cy - Z(o.z)) < 33))
        continue
      ctx.globalAlpha = tiny ? 0.85 : 0.77
      ring(cx, cy, tiny ? 2.7 : 4, colors[p.kind])
      if (
        (!tiny || world.miniLabels.includes(p.name)) &&
        !anchors.some(([u, v]) => Math.abs(u - cx) < (tiny ? 54 : 110) && Math.abs(v - cy) < 26)
      ) {
        text(
          tiny ? p.name : p.name + ' · ' + floorNames[floorIndex(p.y)],
          cx,
          cy + (tiny ? 10 : 16),
          tiny ? 10 : 13,
          '#cee1ef',
        )
        anchors.push([cx, cy])
      }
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
        if (Math.abs(p.y - floor) > 3) {
          pen = false
          continue
        }
        if (pen) ctx.lineTo(X(p.x), Z(p.z))
        else ctx.moveTo(X(p.x), Z(p.z))
        pen = true
      }
      ctx.stroke()
    }
    const labels: number[][] = []
    for (const p of places) {
      if (p.y !== floor) continue
      const cx = X(p.x),
        cy = Z(p.z),
        highlight = (!tiny && p === choice) || p === dest
      if (cx < 0 || cx > w || cy < 0 || cy > h) continue
      if (highlight) ring(cx, cy, 14, '#ffc34c66')
      ring(cx, cy, tiny ? 5 : 9, '#102238')
      ring(cx, cy, tiny ? 3 : 6, highlight ? '#ffc34c' : colors[p.kind])
      if (!tiny || highlight || p === zone(c.p)) {
        const label = tiny ? p.jp : p.name,
          size = tiny ? 11 : 14
        ctx.font = '600 ' + size + 'px ' + font
        const rw = ctx.measureText(label).width / 2
        const cy2 = cy + (Math.abs(cy - Z(c.p.z)) < 24 && cy < Z(c.p.z) ? -1 : 1) * (tiny ? 15 : 20)
        if (highlight || !labels.some(([a, b, r]) => Math.abs(cx - a) < rw + r + 6 && Math.abs(cy2 - b) < 21)) {
          text(label, cx, cy2, size, highlight ? '#ffc34c' : '#fff')
          labels.push([cx, cy2, rw])
        }
      }
    }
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
  function choose(p?: Place) {
    choice = p
    selected.hidden = !p
    if (p) {
      selected.querySelector('h2')!.textContent = p.name
      selected.querySelector('small')!.textContent = floorNames[floorIndex(p.y)] + ' · ' + p.jp
      el('navigate').textContent = dest === p ? '取消导航' : '开始导航'
      x = p.x
      z = p.z
      y = p.y
      if (zoom < 2.5) zoom = 2.5
    }
    Array.from(list.children).forEach((b, i) => b.classList.toggle('selected', places[i] === p))
    floors()
    paint()
  }
  for (const p of places) {
    const b = document.createElement('button')
    b.innerHTML =
      '<b style="background:' +
      colors[p.kind] +
      '"></b>' +
      p.name +
      '<span>' +
      floorNames[floorIndex(p.y)] +
      '</span>'
    b.title = p.jp
    b.onclick = () => choose(p)
    list.append(b)
  }
  input.oninput = () => {
    const term = input.value.trim().toLowerCase()
    Array.from(list.children).forEach((b, i) => {
      const p = places[i]
      ;(b as HTMLButtonElement).hidden = !(p.name + p.jp + names[p.kind]).toLowerCase().includes(term)
    })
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
  function centre() {
    x = c.p.x
    z = c.p.z
    y = levels[floorIndex(c.p.y)]
    choose()
  }
  function magnify(factor: number, dx = 0, dz = 0) {
    const old = zoom
    zoom = Math.min(15, Math.max(0.95, zoom * factor))
    x += dx / old - dx / zoom
    z += dz / old - dz / zoom
    paint()
  }
  el('centre').onclick = centre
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
      choose(places.find((p) => p.y === y && hit(p)) ?? places.find(hit))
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
      notify('已取消导航')
      return
    }
    if (!choice) return
    dest = choice
    navigate = guide(choice)
    route = navigate(c.p)
    close()
    notify('正在前往 ' + dest.name + ' · Tab 查看路线')
  }
  function tick() {
    if (dest && navigate) {
      route = navigate(c.p)
      if (c.p.distanceTo(dest) < 2.7) {
        notify('已到达 ' + dest.name)
        clear()
      } else if (route.length) {
        const p = route[Math.min(6, route.length - 1)]
        const delta = Math.atan2(p.x - c.p.x, c.p.z - p.z) - c.yaw
        const a = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round((delta * 4) / Math.PI) + 8 * 100000) % 8]
        const lift = p.y > c.p.y + 0.1 ? '上楼' : p.y < c.p.y - 0.1 ? '下楼' : ''
        el('direction').textContent =
          a +
          '  ' +
          lift +
          '  ' +
          dest.name +
          ' · ' +
          floorNames[floorIndex(dest.y)] +
          '   ' +
          (route.length - 1) +
          ' m'
        el('direction').hidden = false
      }
    }
    draw(mini, true)
  }
  window.addEventListener('resize', paint, { signal })
  return {
    tick,
    get path() {
      return route
    },
    open: (p?: Place) => {
      input.value = ''
      input.dispatchEvent(new Event('input'))
      zoom = Math.max(1.25, Math.min(3.4, atlas.clientHeight / 328))
      centre()
      choose(p)
      if (!p && dest) {
        choice = dest
        selected.hidden = false
        selected.querySelector('h2')!.textContent = dest.name
        selected.querySelector('small')!.textContent = dest.jp
        el('navigate').textContent = '取消导航'
      }
    },
    clear,
  }
}
