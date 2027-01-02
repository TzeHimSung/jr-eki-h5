import * as T from 'three'
import type { Visit } from '../stations/registry.ts'
import type { Pos, Place, Spawn } from './world.ts'
import type { StationScene } from './station.ts'
import { getLocale, onLocaleChange, setLocale, t, translate } from '../i18n/index.ts'
import { fsrControls, presentation, resolutionControl, savedSelect, type RenderSettings } from './resolution.ts'
import { element as el, icons, icon } from './icons.ts'
import { maps } from './map.ts'
import { soundscape } from './sound.ts'
import { overheard } from './conversation.ts'
import { liftAt, liftDisplay, liftKeyAction } from './lift.ts'
import { exhibitSession } from './exhibit.ts'
import markup from './game.html?raw'

export async function startGame(visit: Visit, station: StationScene) {
  const { host, signal, report } = visit
  signal.throwIfAborted()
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
  report(0.24, 'prepareDistrict')
  const debugEnabled = import.meta.env.DEV || window.location.search.includes('test=1')
  const canvas = el<HTMLCanvasElement>('street')
  const cam = new T.PerspectiveCamera(56, 1, 0.065, 1350)
  const sound = soundscape(world.ramps, station.audio)
  signal.addEventListener(
    'abort',
    () => {
      cancelAnimationFrame(animation)
      clearTimeout(toast)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      if (debugEnabled) Reflect.deleteProperty(window, 'walk')
      sound.dispose()
    },
    { once: true },
  )
  let showHUD = true,
    mode = 'play',
    sensitivity = 1,
    time = 0,
    stats = false,
    redraw = false
  const display: RenderSettings = { width: 1, height: 1, fast: false, presentation }
  if (visit.station.bakedLighting && (presentation === 'scene' || el<HTMLInputElement>('baked-lighting').checked))
    display.bakedLighting = new URL(visit.station.bakedLighting, document.baseURI).href
  const fsr = el('fsr-controls')
  const syncFsr = fsrControls(fsr, display, signal, () => {
    redraw = true
  })
  for (const setting of ['probe', 'ssgi'] as const) {
    const select = el<HTMLSelectElement>(setting)
    if (presentation !== 'gl') select.value = 'on'
    savedSelect(select, 'jr-eki.' + setting, signal, (value) => {
      display[setting] = value === 'on'
      redraw = true
    })
  }
  savedSelect(el('effects'), 'jr-eki.effects', signal, (value) => {
    display.fast = value === 'fast'
    syncFsr?.()
    redraw = true
  })
  resolutionControl(
    el<HTMLSelectElement>('resolution'),
    (width, height) => {
      display.width = width
      display.height = height
      cam.aspect = innerWidth / innerHeight
      cam.fov = cam.aspect > 2 ? 53 : 56
      cam.updateProjectionMatrix()
      redraw = true
    },
    signal,
  )
  let distance = 150,
    speed = 0
  savedSelect(el('crowd-distance'), 'jr-eki.crowdDistance', signal, (value) => {
    distance = Number(value)
    redraw = true
  })
  // Physics only needs the player's transform and speed. No scene graph,
  // WebGL calls or synchronous renderer queries on the simulation clock.
  const hero = {
    root: new T.Group(),
    animate(_dt: number, value: number) {
      speed = value
    },
  }
  let logicDone = false,
    controllerDone = false
  const markPeopleReady = () => {
    if (logicDone && controllerDone && !signal.aborted) report(0.51, 'loadPeople')
  }
  const [graphics, c] = await Promise.all([
    station.openGraphics(
      canvas,
      display,
      signal,
      debugEnabled,
      (error) => {
        console.error('Rendering stopped', error)
        visit.leave(true)
      },
      (stage) => {
        if (signal.aborted) return
        if (stage === 'logic') {
          logicDone = true
          markPeopleReady()
        } else if (stage === 'warmed') {
          report(0.92, 'prepareWalk')
        }
      },
    ),
    import('./controller.ts').then(async ({ controller }) => {
      const c = await controller(hero, cam, world)
      if (signal.aborted) c.dispose()
      else {
        signal.addEventListener('abort', c.dispose, { once: true })
        controllerDone = true
        markPeopleReady()
      }
      return c
    }),
  ])
  signal.throwIfAborted()
  report(0.78, 'prepareWalk')
  const p = c.p
  const exhibit = station.exhibit && exhibitSession(station.exhibit, signal)
  const exhibitButtons =
    station.exhibit?.options.map((option, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.i18n = option.label
      button.dataset.program = option.id
      button.setAttribute('aria-keyshortcuts', String(index + 1))
      button.style.setProperty('--swatch', option.color)
      button.addEventListener(
        'click',
        () => {
          if (mode === 'exhibit' && exhibit?.select(index, time)) selectProgram(index)
        },
        { signal },
      )
      el('exhibit-programs').append(button)
      return button
    }) ?? []
  if (station.exhibit) el('exhibit-title').textContent = station.exhibit.title
  function selectProgram(index: number) {
    // An inspection in this input event must publish the new lens and
    // programme even when the next animation frame has not started yet.
    redraw = true
    const postmark = station.exhibit?.options[index]?.postmark
    const frame = el('exhibit-postmark')
    frame.hidden = !postmark
    frame.querySelector('span')!.textContent = postmark ?? ''
    el('exhibit').classList.remove('clean')
    for (const [i, b] of exhibitButtons.entries()) b.setAttribute('aria-pressed', String(i === index))
    exhibitButtons[index].focus({ preventScroll: true })
  }
  function toggleExhibitControls() {
    const hidden = el('exhibit').classList.toggle('clean')
    if (!hidden)
      el('exhibit').querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
  }
  canvas.addEventListener(
    'click',
    () => {
      if (mode === 'exhibit') toggleExhibitControls()
    },
    { signal },
  )
  const dialogue = overheard(world.conversations)
  const caption = el('overheard')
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
    const line = !c.ride && dialogue(p, time)
    if (caption.hidden !== !line) caption.hidden = !line
    if (line && caption.textContent !== line[getLocale()]) caption.textContent = line[getLocale()]
    el('hud').classList.toggle('riding', !!c.ride)
    el('call-lift').hidden = !lift || !!c.ride || c.jumping
    const action = el('use-item')
    const screen = !lift && !c.ride && !c.jumping && !c.seated && station.exhibit?.at(p)
    action.hidden = !!lift || !(screen || c.seated || c.nearbySeat())
    if (!action.hidden) {
      const title = t(c.seated ? 'stand' : screen ? 'exhibit' : 'sit')
      const symbol = action.querySelector('i')!
      const name = screen ? 'touchscreen' : 'seat'
      if (symbol.dataset.icon !== name) {
        symbol.dataset.icon = name
        symbol.innerHTML = icon(name)
      }
      el('use-label').textContent = title
      action.title = title + ' (F)'
    }
    el('place-action').textContent = t(lift ? 'elevator' : 'place')
    if (c.ride) {
      el('place').textContent = c.ride.lift.name[getLocale()]
      el('place').title = el('place').textContent ?? ''
      el('level').textContent = liftDisplay(c.ride.lift, c.ride.floor)
      return
    }
    const place = zone(c.placePoint)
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
    if (mode === 'info') renderPlaceInfo()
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
    if (mode === 'exhibit' && to !== 'exhibit') {
      exhibit?.close()
      el('exhibit-postmark').hidden = true
      redraw = true
    }
    mode = to
    pauseAudio()
    drag = false
    c.reset()
    if (to !== 'play' && document.pointerLockElement) document.exitPointerLock()
    el('hud').hidden = !showHUD || to !== 'play'
    el('map').hidden = to !== 'map'
    el('exhibit').hidden = to !== 'exhibit'
    el('cover').hidden = !['settings', 'info', 'lift'].includes(to)
    el('lift-choice').hidden = to !== 'lift'
    el('settings').hidden = to !== 'settings'
    el('info').hidden = to !== 'info'
    el('hint').hidden = true
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    if (to === 'play' && returnLock) lock()
  }
  const back = () => show('play')
  const map = maps(c, back, notify, world, signal, graphics.guide)
  let trail: Pos[] = []
  const openMap = (place?: Place) => {
    if (c.ride) return
    show('map')
    map.open(place)
  }
  function renderPlaceInfo() {
    const a = zone(c.placePoint),
      info = el('info'),
      lang = getLocale()
    info.querySelector('h2')!.textContent = a.name[lang]
    info.querySelector('small')!.textContent = a.jp + '   ·   ' + floorLabel(a)
    info.querySelector('p')!.textContent = a.info[lang]
    const box = el('info-departures')
    const board = world.departures?.(a, time, lang)
    if (board && board.rows.length) {
      box.querySelector('h3')!.textContent = board.heading
      const ul = box.querySelector('ul')!
      ul.replaceChildren()
      for (const row of board.rows) {
        const li = document.createElement('li')
        if (row.boarding) li.className = 'boarding'
        else if (!row.time) li.className = 'dep-dir'
        const trk = document.createElement('span')
        trk.className = 'dep-track'
        trk.textContent = row.track
        const svc = document.createElement('span')
        svc.className = 'dep-svc'
        svc.style.background = row.color
        svc.textContent = row.service
        const dst = document.createElement('span')
        dst.className = 'dep-dest'
        dst.textContent = row.destination
        if (row.time) {
          const tm = document.createElement('time')
          tm.className = 'dep-time'
          tm.textContent = row.time
          const meta = document.createElement('span')
          meta.className = 'dep-meta'
          const status = row.boarding ? t('boardingNow') : t('departInMin', { min: String(row.minutes ?? 0) })
          meta.textContent = row.cars ? `${status} · ${t('carsUnit', { cars: String(row.cars) })}` : status
          li.append(trk, svc, dst, tm, meta)
        } else {
          li.append(trk, svc, dst)
        }
        ul.append(li)
      }
      box.hidden = false
    } else {
      box.hidden = true
    }
  }
  function showPlaceInfo() {
    renderPlaceInfo()
    show('info')
  }
  function selectLanding() {
    const lift = liftAt(world, p)
    if (c.ride) return
    if (!lift) return showPlaceInfo()
    if (c.jumping) return
    const buttons = el('lift-buttons'),
      next = map.nextLift()
    const compact = lift.levels.length > 8
    el('lift-title').textContent = lift.name[getLocale()]
    buttons.replaceChildren()
    buttons.classList.toggle('cols-2', compact)
    el('lift-choice').classList.toggle('wide', compact)
    for (let i = lift.levels.length - 1; i >= 0; i--) {
      const y = lift.levels[i]
      const button = document.createElement('button')
      const num = document.createElement('b')
      num.textContent = liftDisplay(lift, lift.numbers[i])
      button.append(num, lift.stops[i][getLocale()])
      button.disabled = y === p.y
      if (button.disabled) button.setAttribute('aria-current', 'location')
      const keyNum = lift.levels.length - i
      if (!button.disabled && keyNum <= 9) {
        const kbd = document.createElement('kbd')
        kbd.textContent = String(keyNum)
        button.append(kbd)
      }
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
      trail = []
      updateLocation()
      back()
    },
    { signal },
  )
  function useItem() {
    if (mode !== 'play' || c.ride || c.jumping) return
    if (!c.seated && !liftAt(world, p) && exhibit?.open(p, time)) {
      show('exhibit')
      selectProgram(0)
      return
    }
    if (c.toggleSeat()) updateLocation()
  }
  el('exhibit-close').addEventListener('click', back, { signal })
  el('use-item').addEventListener('click', useItem, { signal })
  el('call-lift').addEventListener('click', selectLanding, { signal })
  el('lift-back').addEventListener('click', back, { signal })
  el('mini').addEventListener('click', () => openMap(), { signal })
  el('infoMap').addEventListener('click', () => openMap(zone(c.placePoint)), { signal })
  el('gear').addEventListener('click', () => show('settings'), { signal })
  el('dismiss').addEventListener('click', back, { signal })
  el('resume').addEventListener('click', back, { signal })
  el('stations').addEventListener('click', () => visit.leave(), { signal })
  function returnTo({ x, y, z, yaw }: Spawn) {
    c.warp(x, y, z, yaw)
    map.clear()
    trail = []
    // Publish the new eye, player and cabin mask as one tick, even when
    // returning from the paused settings screen between animation frames.
    render(0)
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
      if (mode === 'exhibit') {
        const all = [...exhibitButtons, el('exhibit-close')]
        const current = all.findIndex((b) => b === document.activeElement)
        if (e.code === 'KeyF' || e.code === 'Escape') {
          e.preventDefault()
          if (!e.repeat) back()
        } else if (e.code === 'KeyH' && !e.repeat) {
          toggleExhibitControls()
        } else if (e.code === 'Tab') {
          e.preventDefault()
          if (el('exhibit').classList.contains('clean')) return toggleExhibitControls()
          all[(current + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus()
        } else if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
          e.preventDefault()
          const count = exhibitButtons.length
          const index = exhibitButtons.findIndex((b) => b.getAttribute('aria-pressed') === 'true')
          exhibitButtons[(index + (e.code === 'ArrowLeft' ? -1 : 1) + count) % count].click()
        } else if (!e.repeat && /^Digit[1-9]$/.test(e.code)) {
          exhibitButtons[Number(e.code.slice(-1)) - 1]?.click()
        } else if (e.code === 'KeyM' && !e.repeat) openMap()
        return
      }
      if (mode === 'lift') {
        const choices = Array.from(el('lift-choice').querySelectorAll<HTMLButtonElement>('button:enabled'))
        const floors = Array.from(el('lift-buttons').querySelectorAll<HTMLButtonElement>('button[data-lift-level]'))
        const action = liftKeyAction(
          e.code,
          e.shiftKey,
          choices.indexOf(document.activeElement as HTMLButtonElement),
          choices.length,
          floors.length,
        )
        if (action) {
          e.preventDefault()
          if (action.type === 'focus') choices[action.index]?.focus()
          else if (!e.repeat && floors[action.index] && !floors[action.index].disabled) floors[action.index].click()
          return
        }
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
      if (e.code === 'Space') {
        e.preventDefault()
        if (!e.repeat) c.jump()
        return
      }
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
      if (e.code === 'KeyF') {
        if (!e.repeat) useItem()
        return
      }
      if (e.code === 'KeyE' && !e.repeat) {
        selectLanding()
        return
      }
      if (!c.ride && !c.seated && /^Key[WASD]$/.test(e.code)) c.keys.add(e.code)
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
      if (mode !== 'play') return
      drag = true
      dragged = false
      canvas.setPointerCapture(e.pointerId)
    },
    { signal },
  )
  canvas.addEventListener(
    'pointerup',
    () => {
      if (mode !== 'play') return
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
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (mode === 'play') c.zoom(e.deltaY)
    },
    { signal },
  )
  function render(dt: number) {
    redraw = false
    time += dt
    const footstep = c.frame(dt, time)
    const focus = exhibit?.frame(cam.aspect)
    graphics.update({
      c,
      cam,
      time,
      dt,
      distance,
      trail: focus ? [] : trail,
      speed,
      yaw: hero.root.rotation.y,
      exhibit: focus,
    })
    if (sound.enabled) sound.tick(p, footstep, world.ambience(p, time, c.yaw), c.ride)
  }
  render(0)
  await graphics.first
  fsr.hidden = graphics.stats.presentation !== 'fsr'
  for (const id of ['probe', 'ssgi']) {
    const control = el<HTMLSelectElement>(id)
    control.disabled = graphics.stats.presentation === 'scene'
    if (control.disabled) control.value = 'off'
  }
  const presenter = el('current-presenter')
  if (presentation !== 'gl' && graphics.stats.presentation === 'gl') {
    presenter.setAttribute('data-i18n', 'gpuUnavailable')
    presenter.textContent = t('gpuUnavailable')
  } else if (presentation === 'gl') {
    presenter.removeAttribute('data-i18n')
    presenter.textContent = 'WebGL 2'
  } else {
    const key = graphics.stats.presentation === 'scene' ? 'sceneGpu' : presentation === 'fsr' ? 'fsrGpu' : 'nativeGpu'
    presenter.setAttribute('data-i18n', key)
    presenter.textContent = t(key)
  }
  report(1, 'ready')
  let last = performance.now(),
    frames = graphics.stats.frames,
    measure = last,
    ui = 0,
    fps = 0
  if (debugEnabled)
    Object.assign(window, {
      walk: {
        c,
        cam,
        threads: graphics,
        inspect() {
          if (redraw) render(0)
          return graphics.inspect()
        },
        get time() {
          return time
        },
        get fps() {
          return fps
        },
        get mode() {
          return mode
        },
      },
    })
  function loop(now: number) {
    animation = requestAnimationFrame(loop)
    const dt = Math.min(0.085, (now - last) / 1000)
    last = now
    if ((mode !== 'play' && mode !== 'exhibit') || document.hidden) {
      if (redraw && !document.hidden) render(0)
      frames = graphics.stats.frames
      measure = now
      return
    }
    const riding = !!c.ride
    render(Math.max(0, dt))
    if (mode === 'play' && (now - ui > 110 || ui === 0 || (riding && !c.ride))) {
      ui = now
      el('clock').textContent = station.clockText(time)
      updateLocation()
      map.tick()
      trail = showHUD && !c.ride ? map.path.slice(0, 39) : []
    }
    if (now - measure >= 1100) {
      fps = ((graphics.stats.frames - frames) * 1000) / (now - measure)
      if (stats)
        el('fps').textContent =
          Math.round(fps) + ' FPS · ' + graphics.stats.width + ' × ' + graphics.stats.height
      frames = graphics.stats.frames
      measure = now
    }
  }
  animation = requestAnimationFrame(loop)
}
