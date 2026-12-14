import * as T from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import type { Visit } from '../stations/registry.ts'
import type { WalkMap, Pos, Place, Spawn } from './world.ts'
import { getLocale, onLocaleChange, setLocale, t, translate, type Localized } from '../i18n/index.ts'
import { resetArt } from './art.ts'
import { film } from './film.ts'
import { peopleLoader, crowds } from './people.ts'
import { element as el, icons, icon } from './icons.ts'
import { trail } from './trail.ts'
import { maps } from './map.ts'
import { makeGuide } from './route.ts'
import { soundscape } from './sound.ts'
import { disposeScene, loadTogether } from './lifecycle.ts'
import markup from './game.html?raw'

interface StationScene {
  world: WalkMap
  japanese: string
  mapTitle: Localized
  area: Localized
  home: Localized
  shortcut?: { name: Localized; position: Spawn }
  announcement: string
  clockText(time: number): string
  build(scene: T.Scene, textures: KTX2Loader): Promise<(time: number, p: Pos) => void>
}

export async function startGame(visit: Visit, station: StationScene) {
  const { host, signal, report } = visit
  const { world } = station
  const { start, zone, floorIndex, floorNames } = world
  host.innerHTML = markup
  icons()
  el('station-jp').textContent = station.japanese
  let toast = 0,
    animation = 0
  function notify(text: string) {
    el('hint').textContent = text
    el('hint').hidden = false
    clearTimeout(toast)
    toast = window.setTimeout(() => (el('hint').hidden = true), 2600)
  }
  report(0.22, 'prepareDistrict')
  const debugEnabled = import.meta.env.DEV || window.location.search.includes('test=1')
  const canvas = el<HTMLCanvasElement>('street')
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: 'high-performance' })
  const gl = renderer.getContext()
  renderer.info.autoReset = false
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(56, 1, 0.065, 1350)
  const sound = soundscape(world.ramps, station.announcement)
  let image: ReturnType<typeof film> | undefined
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(animation)
      clearTimeout(toast)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      if (debugEnabled) Reflect.deleteProperty(window, 'walk')
      sound.dispose()
      image?.dispose()
      disposeScene(scene, renderer)
      resetArt()
    },
    { once: true },
  )
  image = film(renderer, scene, cam)
  let showHUD = true,
    mode = 'play',
    sensitivity = 1,
    time = 0,
    stats = false
  const resize = () => {
    if (!innerWidth || !innerHeight) return
    cam.aspect = innerWidth / innerHeight
    const h = Math.sqrt((3840 * 2160) / cam.aspect)
    renderer.setSize(Math.round(cam.aspect * h), Math.round(h), false)
    cam.fov = cam.aspect > 2 ? 53 : 56
    cam.updateProjectionMatrix()
  }
  resize()
  window.addEventListener('resize', resize, { signal })
  const textures = new KTX2Loader().setTranscoderPath('').detectSupport(renderer).setWorkerLimit(4)
  signal.addEventListener('abort', () => textures.dispose(), { once: true })
  const model = peopleLoader(textures)
  const resources = loadTogether([
    import('./controller.ts'),
    model('traveller'),
    model('office'),
    model('pedestrian'),
    station.build(scene, textures),
    makeGuide(world).then((guide) => {
      signal.addEventListener('abort', guide.dispose, { once: true })
      return guide
    }),
  ])
  report(0.51, 'loadPeople')
  const [{ controller }, traveller, office, pedestrian, animate, guide] = await resources
  report(0.78, 'prepareWalk')
  await new Promise(requestAnimationFrame)
  const hero = traveller(true)
  scene.add(hero.root)
  const walkers = crowds(scene, [office, pedestrian], world)
  const c = await controller(hero, cam, world)
  signal.addEventListener('abort', c.dispose, { once: true })
  const details: { mesh: T.InstancedMesh; radius: number }[] = []
  scene.traverse((obj) => {
    if (obj instanceof T.InstancedMesh && obj.userData.drawDistance !== undefined)
      details.push({ mesh: obj, radius: obj.userData.drawDistance })
  })
  const p = c.p
  function updatePace() {
    el('pace').textContent = t(c.running ? 'run' : 'walk')
    el('pace').classList.toggle('running', c.running)
  }
  const language = el<HTMLSelectElement>('language')
  language.onchange = () => setLocale(language.value)
  function updateLocation() {
    const place = zone(p)
    el('place').textContent = place.name[getLocale()]
    el('place').title = place.jp
    el('level').textContent = floorNames[floorIndex(p.y)]
  }
  onLocaleChange(() => {
    const lang = getLocale()
    translate(host)
    language.value = lang
    el('station-local').textContent = visit.station.name[lang]
    el('atlas-label').textContent = el('mini-label').textContent = station.mapTitle[lang]
    el('atlas-area').textContent = station.area[lang]
    el('home').textContent = t('returnTo', { place: station.home[lang] })
    if (station.shortcut) el('shortcut').textContent = t('returnTo', { place: station.shortcut.name[lang] })
    updateLocation()
    updatePace()
  }, signal)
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
  const map = maps(c, back, notify, world, signal, guide),
    drawTrail = trail(scene)
  const openMap = (place?: Place) => {
    show('map')
    map.open(place)
  }
  function showPlaceInfo() {
    const a = zone(p),
      info = el('info')
    info.querySelector('h2')!.textContent = a.name[getLocale()]
    info.querySelector('small')!.textContent = a.jp + '   ·   ' + floorNames[floorIndex(a.y)]
    info.querySelector('p')!.textContent = a.info[getLocale()]
    el('infoMap').onclick = () => openMap(a)
    show('info')
  }
  el('mini').onclick = () => openMap()
  el('gear').onclick = () => show('settings')
  el('dismiss').onclick = el('resume').onclick = back
  el('stations').onclick = () => visit.leave()
  function returnTo({ x, y, z, yaw }: Spawn) {
    c.warp(x, y, z, yaw)
    map.clear()
    back()
  }
  el('home').onclick = () => returnTo(start)
  if (station.shortcut) {
    const { position } = station.shortcut
    const shortcut = el('shortcut')
    shortcut.hidden = false
    shortcut.onclick = () => returnTo(position)
  }
  el('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      notify(t('fullscreenError'))
    }
  }
  el('sound').onclick = () => {
    const on = sound.toggle()
    const button = el('sound')
    const title = on ? 'soundOff' : 'soundOn'
    button.innerHTML = icon(on ? 'audio' : 'mute')
    button.setAttribute('aria-pressed', String(on))
    button.dataset.i18nTitle = title
    button.title = t(title)
  }
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
      if (mode === 'settings' && e.code === 'Tab') return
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
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (!e.repeat) {
          c.toggleRun()
          updatePace()
        }
        return
      }
      if (e.code === 'KeyH' && !e.repeat) {
        showHUD = !showHUD
        el('hud').hidden = !showHUD
      }
      if (e.code === 'KeyE' && !e.repeat) {
        showPlaceInfo()
        return
      }
      if (/^Key[WASD]$/.test(e.code)) c.keys.add(e.code)
    },
    { signal },
  )
  window.addEventListener('keyup', (e) => c.keys.delete(e.code), { signal })
  window.addEventListener(
    'blur',
    () => {
      c.reset()
      drag = false
    },
    { signal },
  )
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
  document.addEventListener(
    'mousemove',
    (e) => {
      if (mode === 'play' && (document.pointerLockElement === canvas || drag)) {
        if (Math.abs(e.movementX) + Math.abs(e.movementY) > 0) dragged = true
        c.turn(e.movementX * sensitivity, e.movementY * sensitivity)
      }
    },
    { signal },
  )
  canvas.onwheel = (e) => c.zoom(e.deltaY)
  const tmp = new T.Vector3()
  function render(dt: number) {
    time += dt
    c.frame(dt, time)
    for (const { mesh, radius } of details) {
      mesh.visible =
        tmp.copy(mesh.boundingSphere!.center).distanceTo(p) < radius + mesh.boundingSphere!.radius
    }
    walkers(dt, time, p, cam)
    animate(time, p)
    sound.tick(dt, p, c.keys.size > 0, world.ambience(p, time))
    renderer.info.reset()
    image!.render()
  }
  render(0)
  report(1, 'ready')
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
    get fps() {
      return fps
    },
    get mode() {
      return mode
    },
    gl,
  }
  if (debugEnabled) Object.assign(window, { walk: debug })
  function loop(now: number) {
    animation = requestAnimationFrame(loop)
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
      el('clock').textContent = station.clockText(time)
      updateLocation()
      map.tick()
      drawTrail(map.path, showHUD)
    }
    if (now - measure >= 1100) {
      fps = (frames * 1000) / (now - measure)
      if (stats) el('fps').textContent = Math.round(fps) + ' FPS · ' + canvas.width + ' × ' + canvas.height
      frames = 0
      measure = now
    }
  }
  animation = requestAnimationFrame(loop)
}
