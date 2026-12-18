import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import type { Visit } from '../stations/registry.ts'
import type { WalkMap, Pos, Place, Spawn } from './world.ts'
import { getLocale, onLocaleChange, setLocale, t, translate, type Localized } from '../i18n/index.ts'
import { resetArt } from './art.ts'
import { cameraClip } from './cameraClip.ts'
import { film } from './film.ts'
import { prepareDepth, walkCamera } from './depth.ts'
import { resolutionControl, savedSelect, type RenderSettings } from './resolution.ts'
import { peopleLoader, crowds } from './people.ts'
import { crowdReady } from './crowdLod.ts'
import { element as el, icons, icon } from './icons.ts'
import { trail } from './trail.ts'
import { maps } from './map.ts'
import { makeGuide } from './route.ts'
import { soundscape } from './sound.ts'
import { disposeScene, loadTogether } from './lifecycle.ts'
import { cabinLayer, liftAt, liftFloor, type LiftRide } from './lift.ts'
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
  build(
    scene: T.Scene,
    textures: KTX2Loader,
    display: RenderSettings,
  ): Promise<(time: number, p: Pos, ride?: LiftRide) => void>
}

export async function startGame(visit: Visit, station: StationScene) {
  const { host, signal, report } = visit
  const { world } = station
  const { start, zone, floorLabel } = world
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
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    reversedDepthBuffer: true,
  })
  const gl = renderer.getContext()
  renderer.info.autoReset = false
  const scene = new T.Scene(),
    cam = walkCamera(renderer.capabilities.reversedDepthBuffer)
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
    stats = false,
    redraw = false
  const display: RenderSettings = { width: 1, height: 1, fast: false }
  savedSelect(el('effects'), 'jr-eki.effects', signal, (value) => {
    display.fast = value === 'fast'
    redraw = true
  })
  resolutionControl(
    el<HTMLSelectElement>('resolution'),
    (width, height) => {
      display.width = width
      display.height = height
      cam.aspect = innerWidth / innerHeight
      if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false)
      cam.fov = cam.aspect > 2 ? 53 : 56
      cam.updateProjectionMatrix()
      redraw = true
    },
    signal,
  )
  const textures = new KTX2Loader().setTranscoderPath('').detectSupport(renderer).setWorkerLimit(4)
  signal.addEventListener('abort', () => textures.dispose(), { once: true })
  const model = peopleLoader(textures)
  const resources = loadTogether([
    import('./controller.ts'),
    model('traveller'),
    model('office'),
    model('pedestrian'),
    model('commuter'),
    model('tailored'),
    model('visitor'),
    station.build(scene, textures, display),
    makeGuide(world).then((guide) => {
      signal.addEventListener('abort', guide.dispose, { once: true })
      return guide
    }),
    crowdReady,
  ])
  report(0.51, 'loadPeople')
  const [{ controller }, traveller, office, pedestrian, commuter, tailored, visitor, animate, guide] =
    await resources
  report(0.78, 'prepareWalk')
  await new Promise(requestAnimationFrame)
  // Index only the building and furniture batches, before adding actors.
  prepareDepth(scene, cam)
  scene.updateMatrixWorld(true)
  const cast = cameraClip(scene)
  const hero = traveller(true)
  scene.add(hero.root)
  const walkers = crowds(scene, [office, pedestrian, commuter, tailored, visitor], world, {
    renderer,
    signal,
  })
  savedSelect(el('crowd-distance'), 'jr-eki.crowdDistance', signal, (value) => {
    walkers.settings.distance = Number(value)
    redraw = true
  })
  const c = await controller(hero, cam, world)
  signal.addEventListener('abort', c.dispose, { once: true })
  scene.updateMatrixWorld(true)
  // The reflection and HDR passes use the same simulation pose. Update the
  // hierarchy once, instead of recomputing the entire city for each camera.
  scene.matrixWorldAutoUpdate = false
  const details: { mesh: T.InstancedMesh; radius: number }[] = []
  scene.traverse((obj) => {
    if (obj instanceof Reflector && obj.layers.isEnabled(cabinLayer)) {
      // Keep the first-person camera out of the passenger's head, but
      // include their pose in the cabin mirror's secondary view.
      const draw = obj.onBeforeRender
      obj.onBeforeRender = function (...args) {
        if (args[2] !== cam || !c.ride) return
        const shown = hero.root.visible
        hero.root.visible = true
        try {
          hero.root.updateMatrixWorld(true)
          draw.apply(this, args)
        } finally {
          hero.root.visible = shown
        }
      }
    }
    if (obj instanceof T.InstancedMesh && obj.userData.drawDistance !== undefined)
      details.push({ mesh: obj, radius: obj.userData.drawDistance })
  })
  const p = c.p
  function updatePace() {
    el('pace').textContent = t(c.running ? 'run' : 'walk')
    el('pace').classList.toggle('running', c.running)
  }
  const language = el<HTMLSelectElement>('language')
  // Controls can outlive the page in DevTools or assistive software.
  // Link their listeners to the visit, not to the DOM node's lifetime.
  language.addEventListener('change', () => setLocale(language.value), { signal })
  function updateLocation() {
    const lift = liftAt(world, p)
    el('hud').classList.toggle('riding', !!c.ride)
    el('call-lift').hidden = !lift || !!c.ride
    el('place-action').textContent = t(lift ? 'elevator' : 'place')
    if (c.ride) {
      el('place').textContent = c.ride.lift.name[getLocale()]
      el('place').title = el('place').textContent ?? ''
      el('level').textContent = liftFloor(c.ride.floor)
      return
    }
    const place = zone(p)
    el('place').textContent = place.name[getLocale()]
    el('place').title = place.jp
    el('level').textContent = floorLabel(p)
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
  el('sens').addEventListener(
    'input',
    (e) => {
      sensitivity = Number((e.target as HTMLInputElement).value)
    },
    { signal },
  )
  el('stats').addEventListener(
    'change',
    (e) => {
      stats = (e.target as HTMLInputElement).checked
      el('fps').hidden = !stats
    },
    { signal },
  )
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
  function pauseAudio() {
    sound.pause(mode !== 'play' || document.hidden)
  }
  document.addEventListener('visibilitychange', pauseAudio, { signal })
  function show(to: string) {
    if (mode === 'play') returnLock = !!document.pointerLockElement
    mode = to
    pauseAudio()
    drag = false
    c.reset()
    if (to !== 'play' && document.pointerLockElement) document.exitPointerLock()
    el('hud').hidden = !showHUD || to !== 'play'
    el('map').hidden = to !== 'map'
    el('cover').hidden = !['settings', 'info', 'lift'].includes(to)
    el('lift-choice').hidden = to !== 'lift'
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
    if (c.ride) return
    show('map')
    map.open(place)
  }
  function showPlaceInfo() {
    const a = zone(p),
      info = el('info')
    info.querySelector('h2')!.textContent = a.name[getLocale()]
    info.querySelector('small')!.textContent = a.jp + '   ·   ' + floorLabel(a)
    info.querySelector('p')!.textContent = a.info[getLocale()]
    show('info')
  }
  function selectLanding() {
    const lift = liftAt(world, p)
    if (c.ride) return
    if (!lift) return showPlaceInfo()
    const buttons = el('lift-buttons'),
      next = map.nextLift()
    el('lift-title').textContent = lift.name[getLocale()]
    buttons.replaceChildren()
    for (let i = lift.levels.length - 1; i >= 0; i--) {
      const y = lift.levels[i]
      const button = document.createElement('button')
      const num = document.createElement('b')
      num.textContent = liftFloor(lift.numbers[i])
      button.append(num, lift.stops[i][getLocale()])
      button.disabled = y === p.y
      if (button.disabled) button.setAttribute('aria-current', 'location')
      button.dataset.liftLevel = String(y)
      if (next?.lift === lift && next.to === y) button.className = 'primary'
      buttons.append(button)
    }
    show('lift')
    const first = buttons.querySelector('button.primary') ?? buttons.querySelector('button:enabled')
    if (first instanceof HTMLButtonElement) first.focus()
  }
  el('lift-buttons').addEventListener(
    'click',
    (event) => {
      const button =
        event.target instanceof Element && event.target.closest<HTMLButtonElement>('button[data-lift-level]')
      if (!button || button.disabled || !c.takeLift(Number(button.dataset.liftLevel))) return
      drawTrail([], false)
      updateLocation()
      back()
    },
    { signal },
  )
  el('call-lift').addEventListener('click', selectLanding, { signal })
  el('lift-back').addEventListener('click', back, { signal })
  el('mini').addEventListener('click', () => openMap(), { signal })
  el('infoMap').addEventListener('click', () => openMap(zone(p)), { signal })
  el('gear').addEventListener('click', () => show('settings'), { signal })
  el('dismiss').addEventListener('click', back, { signal })
  el('resume').addEventListener('click', back, { signal })
  el('stations').addEventListener('click', () => visit.leave(), { signal })
  function returnTo({ x, y, z, yaw }: Spawn) {
    c.warp(x, y, z, yaw)
    map.clear()
    updateLocation()
    back()
  }
  el('home').addEventListener('click', () => returnTo(start), { signal })
  if (station.shortcut) {
    const { position } = station.shortcut
    const shortcut = el('shortcut')
    shortcut.hidden = false
    shortcut.addEventListener('click', () => returnTo(position), { signal })
  }
  el('full').addEventListener(
    'click',
    async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        notify(t('fullscreenError'))
      }
    },
    { signal },
  )
  el('sound').addEventListener(
    'click',
    () => {
      const on = sound.toggle()
      const button = el('sound')
      const title = on ? 'soundOff' : 'soundOn'
      button.innerHTML = icon(on ? 'audio' : 'mute')
      button.setAttribute('aria-pressed', String(on))
      button.dataset.i18nTitle = title
      button.title = t(title)
    },
    { signal },
  )
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
      if (mode === 'lift' && e.code === 'Tab') {
        const choices = Array.from(el('lift-choice').querySelectorAll<HTMLButtonElement>('button:enabled'))
        const i = choices.indexOf(document.activeElement as HTMLButtonElement)
        e.preventDefault()
        choices[(i + choices.length + (e.shiftKey ? -1 : 1)) % choices.length]?.focus()
        return
      }
      if (
        mode === 'settings' &&
        (e.code === 'Tab' || (e.target instanceof HTMLSelectElement && e.code !== 'Escape'))
      )
        return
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
        selectLanding()
        return
      }
      if (!c.ride && /^Key[WASD]$/.test(e.code)) c.keys.add(e.code)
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
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      drag = true
      dragged = false
      canvas.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    () => {
      drag = false
      if (!dragged) lock()
    },
    { signal },
  )
  canvas.addEventListener(
    'pointercancel',
    () => {
      drag = false
    },
    { signal },
  )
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
  canvas.addEventListener('wheel', (e) => c.zoom(e.deltaY), { signal })
  const tmp = new T.Vector3()
  function render(dt: number) {
    redraw = false
    time += dt
    c.frame(dt, time)
    for (const { mesh, radius } of details) {
      mesh.visible =
        tmp.copy(mesh.boundingSphere!.center).applyMatrix4(mesh.matrixWorld).distanceTo(p) <
        radius + mesh.boundingSphere!.radius
    }
    animate(time, p, c.ride)
    c.constrainCamera(cast)
    walkers(dt, time, p, cam)
    if (sound.enabled) sound.tick(dt, p, c.keys.size > 0, world.ambience(p, time, c.yaw), c.ride)
    scene.updateMatrixWorld()
    renderer.info.reset()
    image!.render(display.fast)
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
    crowd: { stats: walkers.stats, settings: walkers.settings },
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
      if (redraw && !document.hidden) render(0)
      frames = 0
      measure = now
      return
    }
    const riding = !!c.ride
    render(Math.max(0, dt))
    frames++
    if (now - ui > 110 || ui === 0 || (riding && !c.ride)) {
      ui = now
      el('clock').textContent = station.clockText(time)
      updateLocation()
      map.tick()
      drawTrail(map.path, showHUD && !c.ride)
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
