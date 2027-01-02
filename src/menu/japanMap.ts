import './japanMap.css'
import { element as el, icon } from '../core/icons.ts'
import { getLocale, t } from '../i18n/index.ts'
import type { CityId, StationEntry } from '../stations/registry.ts'
import { drawArchipelago } from './archipelago.ts'
import { createCityGuide } from './cityGuide.ts'
import { buildMapStops, plannedStopForCity, type MapStop } from './guideStations.ts'
import { CITY_HUBS, cityById } from './japanMapData.ts'
import { createAtlas } from './atlas.ts'
import { playEarthIntro } from './earthIntro.ts'
import {
  camera, cityView, clampCamera, dragTransform, frame, project, sampleFlight, sampleMotion, transform, wholeCountry, zoomTarget,
  MAX_ZOOM, MIN_ZOOM, STEP, ZOOM_MS, type Camera, type Point, type Size,
} from './mapCamera.ts'
import { bindMapGestures } from './mapGestures.ts'

type Trigger = HTMLElement | SVGElement

interface JapanMapOptions {
  stations: readonly StationEntry[]
  onSelectCity: (id: CityId | null, trigger?: Trigger) => void
  onHoverCity: (id: CityId) => void
  onPreview: (station?: StationEntry) => void
  onSurfaceClick?: () => boolean
  onEnter: (station: StationEntry) => void
}

interface FocusOptions {
  animate?: boolean
  preserveCloserZoom?: boolean
}

interface Motion {
  kind: 'step' | 'flight'
  start: Camera
  target: Camera
  begin: number
  duration?: number
  finish?: () => void
}

export function createJapanMap(options: JapanMapOptions) {
  const menu = el('menu')
  const stage = el('japan-map-stage')
  const surface = el('map-surface')
  const canvas = el<HTMLCanvasElement>('atlas-canvas')
  const svg = document.querySelector<SVGSVGElement>('#japan-map')!
  const labelSvg = document.querySelector<SVGSVGElement>('#japan-map-labels')!
  const popover = el('map-popover')
  const lighting = el('lighting-option')
  const baked = el<HTMLInputElement>('baked-lighting')
  const mode = el<HTMLSelectElement>('menu-presentation')
  let choice = new URLSearchParams(location.search).get('lighting') === 'baked'
  baked.addEventListener('change', () => { choice = baked.checked })
  function syncLighting() {
    baked.disabled = mode.value === 'scene'
    baked.checked = baked.disabled || choice
  }
  mode.addEventListener('change', syncLighting)
  syncLighting()
  const close = popover.querySelector<HTMLButtonElement>('.popover-close')!
  const enter = popover.querySelector<HTMLButtonElement>('.popover-cta')!
  const reset = el<HTMLButtonElement>('map-reset')
  const zoomIn = el<HTMLButtonElement>('map-in')
  const zoomOut = el<HTMLButtonElement>('map-out')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  // Keep fractional CSS pixels: rounding a half-pixel at national scale can
  // displace a fixed cursor by an entire label at street scale.
  const mapStops = buildMapStops(options.stations)
  const stopById = new Map(mapStops.map(stop => [stop.id, stop]))
  let size: Size = surface.getBoundingClientRect()
  let view = camera()
  let expanded = false
  let flight = 0
  let pendingMoveDraw = 0
  let motion: Motion | undefined
  let selected: MapStop | undefined
  let origin: Trigger | undefined

  const atlas = createAtlas(canvas, svg, () => {
    if (!flight && !pendingMoveDraw && !stage.inert) draw(view)
  })
  const labels = drawArchipelago(labelSvg, (city, node) => {
    const hub = CITY_HUBS.find(h => h.id === city.id)
    if (hub) options.onSelectCity(hub.id, node)
    else {
      const planned = plannedStopForCity(city.id)
      if (planned) focusStop(planned, node)
      else fly(cityView(city, size))
    }
  }, options.onHoverCity)
  const guide = createCityGuide(
    mapStops,
    (id, trigger) => options.onSelectCity(id, trigger),
    (stop, button) => focusStop(stop, button, { preserveCloserZoom: true }),
    widen => {
      expanded = widen
      animate({ kind: 'step', start: view, target: expanded ? wholeCountry(size) : camera(), begin: performance.now() })
    },
  )

  function syncSize() {
    const rect = surface.getBoundingClientRect()
    if (!rect.width || !rect.height) return false
    if (rect.width === size.width && rect.height === size.height) return false
    size = rect
    atlas.resize(size)
    labels.resize(size)
    guide.invalidateHud()
    return true
  }

  function cancelPendingMove() {
    if (!pendingMoveDraw) return
    cancelAnimationFrame(pendingMoveDraw)
    pendingMoveDraw = 0
  }

  function draw(next: Camera) {
    cancelPendingMove()
    view = next
    const f = frame(view, size)
    const { city, occupied } = guide.draw(f, view, expanded)
    svg.setAttribute('viewBox', `${f.x} ${f.y} ${f.width} ${f.height}`)
    const { places, numbers } = atlas.draw(f, view.zoom, size)
    labels.draw(f, view.zoom, city, occupied, places, numbers)
    zoomIn.disabled = view.zoom >= MAX_ZOOM
    zoomOut.disabled = view.zoom <= MIN_ZOOM
    if (selected) positionPreview(selected)
  }

  function stopAnimation() {
    cancelAnimationFrame(flight)
    flight = 0
    motion = undefined
    stage.removeAttribute('aria-busy')
  }

  function step() {
    if (!motion) return
    const { kind, start, target, begin, duration, finish } = motion
    const span = duration ?? (kind === 'step' ? ZOOM_MS : 640)
    const progress = (performance.now() - begin) / span
    draw(kind === 'step' ? sampleMotion(start, target, progress) : sampleFlight(start, target, size, progress))
    if (progress < 1) flight = requestAnimationFrame(step)
    else {
      stopAnimation()
      finish?.()
    }
  }

  function animate(next: Motion, enabled = true) {
    dismiss()
    if (!enabled || reducedMotion.matches) {
      stopAnimation()
      draw(next.target)
      next.finish?.()
      return
    }
    motion = next
    stage.setAttribute('aria-busy', 'true')
    if (!flight) flight = requestAnimationFrame(step)
  }

  function fly(target: Camera, finish?: () => void, enabled = true, duration?: number) {
    animate({ kind: 'flight', start: view, target, begin: performance.now(), duration, finish }, enabled)
  }

  function positionPreview(stop: MapStop) {
    // On phones the preview docks below the map so neither stop is covered.
    if (getComputedStyle(popover).position === 'relative') {
      popover.style.removeProperty('left')
      popover.style.removeProperty('top')
      return
    }
    const { x, y } = project(frame(view, size), stop.point)
    const { width, height } = size
    const cardW = popover.offsetWidth, cardH = popover.offsetHeight
    const left = Math.max(10, Math.min(width - cardW - 10, x - cardW / 2))
    const top = Math.max(10, Math.min(height - cardH - 10, y - cardH / 2))
    const bounds = surface.getBoundingClientRect()
    const drawerActive = window.innerWidth > 960 && menu.classList.contains('drawer-open')
    const avoidSelector = drawerActive
      ? '.deck-card, .deck-utility, #menu footer, .map-controls, .language-switch, #map-okinawa, .guide-key, .map-credit, .guide-pin:not(.preview-pin), .pin-caption'
      : '.menu-trigger-bar, .map-controls, .language-switch, #guide-title, #map-okinawa, .guide-key, .map-credit, .guide-pin:not(.preview-pin), .pin-caption'
    const avoid = Array.from(document.querySelectorAll(avoidSelector), el => el.getBoundingClientRect())
      .filter(r => r.width > 0 && r.bottom > bounds.top && r.top < bounds.bottom)
    const candidates = [[left, y + 25], [left, y - cardH - 25], [x + 26, top], [x - cardW - 26, top]]
      .filter(([l, t]) => l >= 8 && l + cardW <= width - 8 && t >= 8 && t + cardH <= height - 8)
    const [l, t] = candidates.find(([l, t]) => {
      const boxX = bounds.left + l, boxY = bounds.top + t
      return !avoid.some(r => r.left < boxX + cardW && r.right > boxX && r.top < boxY + cardH && r.bottom > boxY)
    }) ?? candidates[0] ?? [left, top]
    popover.style.left = l + 'px'
    popover.style.top = t + 'px'
  }

  function renderLocale() {
    guide.renderLocale(expanded)
    if (!stage.inert) draw(view)
    if (!selected) return
    const lang = getLocale()
    const other = lang === 'zh-CN' ? 'en' : 'zh-CN'
    el('preview-name').textContent = selected.name[lang]
    el('preview-alt').textContent = selected.name[other]
    el('preview-alt').lang = other
    el('preview-area').textContent = selected.area[lang]
    const ctaKey = selected.status === 'enabled'
      ? 'enterStation'
      : selected.status === 'developing'
        ? 'comingSoon'
        : 'planned'
    enter.querySelector('span')!.textContent = t(ctaKey)
    positionPreview(selected)
  }

  function dismiss(restoreFocus = false) {
    if (!selected) return
    selected = undefined
    popover.hidden = true
    delete enter.dataset.mapStation
    surface.querySelector('.preview-pin')?.classList.remove('preview-pin')
    options.onPreview()
    if (restoreFocus && origin && !origin.closest('[inert]')) origin.focus()
    origin = undefined
  }

  function preview(stop: MapStop, trigger: Trigger) {
    stopAnimation()
    dismiss()
    selected = stop
    origin = trigger
    options.onPreview(stop.station)
    surface.querySelector(`[data-stop="${stop.id}"]`)!.classList.add('preview-pin')
    enter.dataset.mapStation = stop.id
    syncLighting()
    lighting.hidden = !stop.station?.bakedLighting
    enter.disabled = stop.status !== 'enabled'
    popover.hidden = false
    renderLocale()
    if (document.activeElement === trigger || document.activeElement === document.body) {
      const focus = stop.status === 'enabled' ? enter : close
      focus.focus({ preventScroll: true })
      popover.scrollIntoView({ block: 'nearest' })
    }
  }

  function focusStop(stop: MapStop, trigger: Trigger, opts: FocusOptions = {}) {
    const { animate: allowAnimate = true, preserveCloserZoom = false } = opts
    const target = cityView(stop.point, size)
    if (preserveCloserZoom && view.zoom > target.zoom) {
      target.zoom = Math.min(MAX_ZOOM, view.zoom)
    }
    if (stop.cityId !== 'naha') expanded = false
    if (allowAnimate) {
      stage.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
    }
    const f = frame(view, size)
    const pixelDist = Math.hypot((target.x - view.x) * f.scale, (target.y - view.y) * f.scale)
    const zoomDiff = Math.abs(target.zoom - view.zoom) / Math.max(target.zoom, view.zoom)
    if (!allowAnimate || (pixelDist < 1 && zoomDiff < 0.01)) {
      stopAnimation()
      draw(target)
      preview(stop, trigger)
      return
    }
    const shortPan = Math.abs(Math.log(target.zoom / view.zoom)) < 0.15 && pixelDist < Math.max(size.width, size.height)
    fly(target, () => preview(stop, trigger), allowAnimate, shortPan ? 460 : 640)
  }

  function focusStation(station: StationEntry, trigger: Trigger, opts: FocusOptions = {}) {
    const stop = stopById.get(station.id)
    if (stop) focusStop(stop, trigger, opts)
  }

  function setSelectedCity(city: CityId | null, animate = true) {
    expanded = false
    syncSize()
    if (!animate) guide.invalidateHud()
    if (animate) stage.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
    fly(city ? cityView(cityById(city), size) : camera(), undefined, animate)
  }

  function zoom(point: Point, factor: number) {
    // Input can arrive before every frame. Advance the unfinished trajectory
    // without cancelling its scheduled frame; reverse from the visible pose.
    const begin = performance.now()
    const continuing = motion?.kind === 'step' && (motion.target.zoom - motion.start.zoom) * (factor - 1) > 0
    const start = motion && continuing ? sampleMotion(motion.start, motion.target, (begin - motion.begin) / ZOOM_MS) : view
    const target = zoomTarget(start, continuing ? motion?.target : undefined, size, point, factor)
    animate({ kind: 'step', start, target, begin })
  }

  bindMapGestures(surface, {
    interrupt: stopAnimation,
    zoom,
    dismiss: () => {
      const closedDrawer = options.onSurfaceClick?.() ?? false
      dismiss(!closedDrawer)
    },
    move(from, to, factor, elastic) {
      stopAnimation()
      dismiss()
      view = (elastic ? dragTransform : transform)(view, size, from, to, factor)
      const f = frame(view, size)
      svg.setAttribute('viewBox', `${f.x} ${f.y} ${f.width} ${f.height}`)
      if (!pendingMoveDraw) {
        pendingMoveDraw = requestAnimationFrame(() => {
          pendingMoveDraw = 0
          draw(view)
        })
      }
    },
    release() {
      if (pendingMoveDraw) draw(view)
      const clamped = clampCamera(view, size)
      if (Math.abs(clamped.x - view.x) > 1e-3 || Math.abs(clamped.y - view.y) > 1e-3) {
        animate({ kind: 'step', start: view, target: clamped, begin: performance.now(), duration: 360 })
      }
    },
  })
  const center = () => ({ x: size.width / 2, y: size.height / 2 })
  zoomIn.onclick = () => zoom(center(), STEP)
  zoomOut.onclick = () => zoom(center(), 1 / STEP)
  reset.innerHTML = icon('map')
  reset.onclick = () => options.onSelectCity(null)
  close.innerHTML = icon('close')
  close.onclick = () => dismiss(true)
  enter.onclick = () => { if (selected?.station?.enabled) options.onEnter(selected.station) }

  new ResizeObserver(() => {
    if (stage.inert || menu.hidden) return
    if (!syncSize()) return
    draw(flight ? view : clampCamera(view, size))
  }).observe(surface)
  atlas.resize(size)
  labels.resize(size)
  draw(view)
  const intro = playEarthIntro({
    host: menu,
    getJapanPaths: atlas.getJapanPaths,
    onJapanReady: atlas.onJapanReady,
    onFinish() {
      if (!stage.inert) {
        guide.invalidateHud()
        draw(view)
      }
    },
  })

  return {
    setSelectedCity,
    focusStation,
    renderLocale,
    hasPreview: () => Boolean(selected),
    relayout() {
      if (stage.inert || menu.hidden) return
      syncSize()
      guide.invalidateHud()
      draw(view)
    },
    escape() {
      if (selected) dismiss(true)
      else options.onSelectCity(null)
    },
    suspend() {
      intro.abort()
      stopAnimation()
      cancelPendingMove()
      dismiss()
      stage.inert = true
      stage.setAttribute('aria-hidden', 'true')
      atlas.suspend()
      labels.suspend()
      guide.suspend()
    },
  }
}
