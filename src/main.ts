import './style.css'
import * as T from 'three'
import { light, skyline, ground } from './environment.ts'
import { details } from './art.ts'
import { station } from './station.ts'
import { peopleLoader, crowds } from './people.ts'
import { start, zone, floorNames, floorIndex, type Place } from './world.ts'
import { element as el, icons, icon } from './icons.ts'
import { trail } from './trail.ts'
import { maps } from './map.ts'
import { district } from './district.ts'
import { soundscape } from './sound.ts'

const loader = el('loader'),
  progress = loader.querySelector('progress')!
icons()
let toast = 0
function notify(text: string) {
  el('hint').textContent = text
  el('hint').hidden = false
  clearTimeout(toast)
  toast = window.setTimeout(() => (el('hint').hidden = true), 2600)
}
async function init() {
  const canvas = el<HTMLCanvasElement>('street')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  const gl = renderer.getContext()
  renderer.info.autoReset = false
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(56, 1, 0.065, 1350)
  let quality = 1,
    scale = 1,
    showHUD = true,
    mode = 'play',
    sensitivity = 1,
    time = 0,
    stats = false
  const resize = () => {
    renderer.setSize(Math.floor(innerWidth * scale), Math.floor(innerHeight * scale), false)
    cam.aspect = innerWidth / innerHeight
    cam.fov = cam.aspect > 2 ? 53 : 56
    cam.updateProjectionMatrix()
  }
  function setQuality(q: number) {
    quality = q
    scale =
      q === 2
        ? Math.min(1.35, devicePixelRatio)
        : Math.min(1, (q === 0 ? 800 : Math.min(1050, (2340 * innerHeight) / innerWidth)) / innerHeight)
    el<HTMLSelectElement>('quality').selectedIndex = q
    resize()
  }
  setQuality(1)
  window.addEventListener('resize', resize)
  const physics = import('./controller.ts')
  const model = peopleLoader(renderer),
    loadHero = model('traveller'),
    city = skyline(scene)
  light(scene)
  const reflect = ground(scene)
  station(scene)
  const animate = district(scene)
  progress.value = 0.42
  const hero = (await loadHero)(true)
  scene.add(hero.root)
  const { controller } = await physics
  const [c, walkers] = await Promise.all([controller(hero, cam), crowds(scene, model), city])
  const sound = soundscape()
  progress.value = 0.76
  const p = c.p
  const qualitySelect = el<HTMLSelectElement>('quality')
  qualitySelect.onchange = () => setQuality(qualitySelect.selectedIndex)
  el<HTMLInputElement>('sens').oninput = (e) => (sensitivity = Number((e.target as HTMLInputElement).value))
  el<HTMLInputElement>('stats').onchange = (e) => {
    stats = (e.target as HTMLInputElement).checked
    el('fps').hidden = !stats
  }
  let returnLock = false,
    drag = false,
    dragged = false
  const lock = () => {
    if (!document.pointerLockElement && canvas.requestPointerLock) {
      try {
        canvas.requestPointerLock()?.catch(() => {})
      } catch {
        /* Dragging remains available. */
      }
    }
  }
  function show(to: string) {
    if (mode === 'play') returnLock = !!document.pointerLockElement
    mode = to
    drag = false
    c.reset()
    if (to !== 'play' && document.pointerLockElement) document.exitPointerLock()
    el('hud').hidden = !showHUD || to !== 'play'
    el('map').hidden = to !== 'map'
    el('cover').hidden = !['settings', 'info'].includes(to)
    el('settings').hidden = to !== 'settings'
    el('info').hidden = to !== 'info'
    el('hint').hidden = true
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (to === 'play' && returnLock) lock()
  }
  const back = () => show('play')
  const map = maps(c, back, notify),
    drawTrail = trail(scene)
  const openMap = (place?: Place) => {
    show('map')
    map.open(place)
  }
  function showPlaceInfo() {
    const a = zone(p),
      info = el('info')
    info.querySelector('h2')!.textContent = a.name
    info.querySelector('small')!.textContent = a.jp + '   ·   ' + floorNames[floorIndex(a.y)]
    info.querySelector('p')!.textContent = a.info
    el('infoMap').onclick = () => openMap(a)
    show('info')
  }
  el('mini').onclick = () => openMap()
  el('gear').onclick = () => show('settings')
  el('dismiss').onclick = el('resume').onclick = back
  el('home').onclick = () => {
    c.warp(start.x, start.y, start.z)
    map.clear()
    back()
  }
  el('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify('此窗口无法全屏')
    }
  }
  el('sound').onclick = () => {
    const on = sound.toggle()
    el('sound').innerHTML = icon(on ? 'audio' : 'mute')
    el('sound').title = on ? '关闭环境声' : '开启环境声'
  }
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.code === 'Tab' || (e.code === 'KeyM' && !(e.target instanceof HTMLInputElement))) {
      e.preventDefault()
      if (e.repeat) return
      if (mode === 'map') back()
      else openMap()
      return
    }
    if (e.code === 'Escape') {
      if (!e.repeat) {
        if (mode === 'play') show('settings')
        else back()
      }
      return
    }
    if (mode !== 'play') return
    if (e.code === 'KeyH' && !e.repeat) {
      showHUD = !showHUD
      el('hud').hidden = !showHUD
    }
    if (e.code === 'KeyE' && !e.repeat) {
      showPlaceInfo()
      return
    }
    c.keys.add(e.code)
  })
  window.addEventListener('keyup', (e) => c.keys.delete(e.code))
  window.addEventListener('blur', () => {
    c.reset()
    drag = false
  })
  canvas.onpointerdown = (e) => {
    drag = true
    dragged = false
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointerup = () => {
    drag = false
    if (!dragged) lock()
  }
  canvas.onpointercancel = () => (drag = false)
  document.addEventListener('mousemove', (e) => {
    if (mode === 'play' && (document.pointerLockElement === canvas || drag)) {
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) dragged = true
      c.turn(e.movementX * sensitivity, e.movementY * sensitivity)
    }
  })
  canvas.onwheel = (e) => c.zoom(e.deltaY)
  const tmp = new T.Vector3()
  function render(dt: number) {
    time += dt
    c.frame(dt, time)
    for (const { obj, radius } of details) {
      const mesh = obj as T.InstancedMesh
      mesh.visible = tmp.copy(mesh.boundingSphere!.center).distanceTo(p) < radius + mesh.boundingSphere!.radius
    }
    reflect(quality, p.y)
    walkers(dt, time, p, quality, cam)
    animate(time, p, quality)
    sound.tick(dt, p, c.keys.size > 0)
    renderer.info.reset()
    renderer.render(scene, cam)
  }
  render(0)
  loader.hidden = true
  let last = performance.now(),
    frames = 0,
    measure = last,
    ui = 0,
    fps = 0
  const debug = {
    c,
    cam,
    renderer,
    scene,
    render,
    setQuality,
    get fps() {
      return fps
    },
    get mode() {
      return mode
    },
    gl,
  }
  if (import.meta.env.DEV || window.location.search.includes('test=1')) Object.assign(window, { walk: debug })
  function loop(now: number) {
    requestAnimationFrame(loop)
    const dt = Math.min(0.085, (now - last) / 1000)
    last = now
    if (mode !== 'play' || document.hidden) {
      frames = 0
      measure = now
      return
    }
    render(Math.max(0, dt))
    frames++
    if (now - ui > 110 || ui === 0) {
      ui = now
      el('place').textContent = zone(p).jp
      el('level').textContent = floorNames[floorIndex(p.y)]
      map.tick()
      drawTrail(map.path, showHUD)
    }
    if (now - measure >= 1100) {
      fps = (frames * 1000) / (now - measure)
      if (stats) el('fps').textContent = Math.round(fps) + ' FPS · ' + canvas.width + ' × ' + canvas.height
      frames = 0
      measure = now
      if (quality !== 2) {
        const next = T.MathUtils.clamp(
          scale * (fps < 33 ? 0.9 : fps > 45 ? 1.045 : 1),
          0.48,
          Math.min(1, quality === 1 ? 1250 / innerHeight : 850 / innerHeight),
        )
        if (Math.abs(next - scale) > 0.008) {
          scale = next
          resize()
        }
      }
    }
  }
  requestAnimationFrame(loop)
}
init().catch((e) => {
  console.error(e)
  loader.querySelector('p')!.textContent = '加载失败，请检查 WebGL2 支持或刷新页面。 ' + e.message
})
