import './japanMap.css'
import { element as el, icon } from '../core/icons.ts'
import { getLocale, t } from '../i18n/index.ts'
import type { CityId, StationEntry } from '../stations/registry.ts'
import { drawArchipelago } from './archipelago.ts'
import { createCityGuide } from './cityGuide.ts'
import { STOPS } from './cityGuides.ts'
import { CITY_HUBS, cityById } from './japanMapData.ts'
import { createAtlas } from './atlas.ts'
import {
  camera, cityView, frame, project, sampleFlight, sampleMotion, transform, visualCenter, wholeCountry, zoomTarget,
  MAX_ZOOM, MIN_ZOOM, STEP, ZOOM_MS, type Camera, type Point, type Size,
} from './mapCamera.ts'
import { bindMapGestures } from './mapGestures.ts'

type Trigger = HTMLElement | SVGElement

interface JapanMapOptions {
  stations: readonly StationEntry[]
  onSelectCity: (id: CityId | null, trigger?: Trigger) => void
  onHoverCity: (id: CityId) => void
  onPreview: (station?: StationEntry) => void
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
  const stage = el('japan-map-stage')
  const surface = el('map-surface')
  const deck = document.querySelector<HTMLElement>('.choices')
  const svg = document.querySelector<SVGSVGElement>('#japan-map')!
  const popover = el('map-popover')
  const close = popover.querySelector<HTMLButtonElement>('.popover-close')!
  const enter = popover.querySelector<HTMLButtonElement>('.popover-cta')!
  const reset = el<HTMLButtonElement>('map-reset')
  const zoomIn = el<HTMLButtonElement>('map-in')
  const zoomOut = el<HTMLButtonElement>('map-out')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  // Keep fractional CSS pixels: rounding a half-pixel at national scale can
  // displace a fixed cursor by an entire label at street scale.
  function measureSurface(): Size {
    const rect = surface.getBoundingClientRect()
    let left = 0
    if (deck && window.innerWidth > 960) {
      const deckRect = deck.getBoundingClientRect()
      if (deckRect.width > 0 && deckRect.right > rect.left && deckRect.top < rect.bottom) {
        left = Math.max(0, Math.min(rect.width * 0.48, deckRect.right - rect.left))
      }
    }
    return { width: rect.width, height: rect.height, left }
  }
  let size: Size = measureSurface()
  let view = camera()
  let expanded = false
  let flight = 0
  let motion: Motion | undefined
  let selected: StationEntry | undefined
  let origin: Trigger | undefined

  const atlas = createAtlas(svg, () => {
    if (!flight && !stage.inert) draw(view)
  })
  const labels = drawArchipelago(svg, (city, node) => {
    const hub = CITY_HUBS.find(h => h.id === city.id)
    if (hub) options.onSelectCity(hub.id, node)
    else fly(cityView(city, size))
  }, options.onHoverCity)
  const guide = createCityGuide(
    options.stations,
    (id, trigger) => options.onSelectCity(id, trigger),
    (station, button) => focusStation(station, button, { preserveCloserZoom: true }),
    widen => {
      expanded = widen
      animate({ kind: 'step', start: view, target: expanded ? wholeCountry(size) : camera(), begin: performance.now() })
    },
  )

  function draw(next: Camera) {
    view = next
    const f = frame(view, size)
    const { city, occupied } = guide.draw(f, view, expanded, size.left ?? 0)
    svg.setAttribute('viewBox', `${f.x} ${f.y} ${f.width} ${f.height}`)
    const { places, numbers } = atlas.draw(f, view.zoom)
    labels(f, view.zoom, city, occupied, places, numbers)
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

  function positionPreview(station: StationEntry) {
    // On phones the preview docks below the map so neither stop is covered.
    if (getComputedStyle(popover).position === 'relative') {
      popover.style.removeProperty('left')
      popover.style.removeProperty('top')
      return
    }
    const point = STOPS[station.id]
    const { x, y } = project(frame(view, size), point)
    const { width, height } = size
    const safeLeft = size.left ?? 0
    const minLeft = safeLeft ? safeLeft + 10 : 10
    const cardW = popover.offsetWidth, cardH = popover.offsetHeight
    const left = Math.max(minLeft, Math.min(width - cardW - 10, x - cardW / 2))
    const top = Math.max(10, Math.min(height - cardH - 10, y - cardH / 2))
    const bounds = surface.getBoundingClientRect()
    const avoid = Array.from(document.querySelectorAll(
      '.deck-card, .deck-utility, #menu footer, .map-controls, .language-switch, #guide-title, #map-okinawa, .guide-key, .map-credit, .guide-pin:not(.preview-pin), .pin-caption',
    ), el => el.getBoundingClientRect()).filter(r => r.width > 0 && r.bottom > bounds.top && r.top < bounds.bottom)
    const candidates = [[left, y + 25], [left, y - cardH - 25], [x + 26, top], [x - cardW - 26, top]]
      .filter(([l, t]) => l >= minLeft - 2 && l + cardW <= width - 8 && t >= 8 && t + cardH <= height - 8)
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
    enter.querySelector('span')!.textContent = t(selected.enabled ? 'enterStation' : 'comingSoon')
    positionPreview(selected)
  }

  function dismiss(restoreFocus = false) {
    if (!selected) return
    selected = undefined
    popover.hidden = true
    delete enter.dataset.mapStation
    surface.querySelector('.preview-pin')?.classList.remove('preview-pin')
    options.onPreview()
    if (restoreFocus) origin?.focus()
    origin = undefined
  }

  function preview(station: StationEntry, trigger: Trigger) {
    stopAnimation()
    dismiss()
    selected = station
    origin = trigger
    options.onPreview(station)
    surface.querySelector(`[data-stop="${station.id}"]`)!.classList.add('preview-pin')
    enter.dataset.mapStation = station.id
    enter.disabled = !station.enabled
    popover.hidden = false
    renderLocale()
    if (document.activeElement === trigger || document.activeElement === document.body) {
      const focus = station.enabled ? enter : close
      focus.focus({ preventScroll: true })
      popover.scrollIntoView({ block: 'nearest' })
    }
  }

  function focusStation(station: StationEntry, trigger: Trigger, opts: FocusOptions = {}) {
    const { animate: allowAnimate = true, preserveCloserZoom = false } = opts
    const target = cityView(STOPS[station.id], size)
    if (preserveCloserZoom && view.zoom > target.zoom) {
      target.zoom = Math.min(MAX_ZOOM, view.zoom)
    }
    expanded = false
    if (allowAnimate) {
      stage.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
    }
    const f = frame(view, size)
    const pixelDist = Math.hypot((target.x - view.x) * f.scale, (target.y - view.y) * f.scale)
    const zoomDiff = Math.abs(target.zoom - view.zoom) / Math.max(target.zoom, view.zoom)
    if (!allowAnimate || (pixelDist < 1 && zoomDiff < 0.01)) {
      stopAnimation()
      draw(target)
      preview(station, trigger)
      return
    }
    const shortPan = Math.abs(Math.log(target.zoom / view.zoom)) < 0.15 && pixelDist < Math.max(size.width, size.height)
    fly(target, () => preview(station, trigger), allowAnimate, shortPan ? 460 : 640)
  }

  function setSelectedCity(city: CityId | null, animate = true) {
    expanded = false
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
    dismiss: () => dismiss(true),
    move(from, to, factor) {
      stopAnimation()
      dismiss()
      draw(transform(view, size, from, to, factor))
    },
  })
  const center = () => visualCenter(size)
  zoomIn.onclick = () => zoom(center(), STEP)
  zoomOut.onclick = () => zoom(center(), 1 / STEP)
  reset.innerHTML = icon('map')
  reset.onclick = () => options.onSelectCity(null)
  close.innerHTML = icon('close')
  close.onclick = () => dismiss(true)
  enter.onclick = () => { if (selected?.enabled) options.onEnter(selected) }

  const observer = new ResizeObserver(() => {
    const next = measureSurface()
    if (!next.width || !next.height) return
    size = next
    draw(view)
  })
  observer.observe(surface)
  if (deck) observer.observe(deck)
  draw(view)

  return {
    setSelectedCity,
    focusStation,
    renderLocale,
    escape() {
      if (selected) dismiss(true)
      else options.onSelectCity(null)
    },
    suspend() {
      stopAnimation()
      dismiss()
      stage.inert = true
      atlas.suspend()
    },
  }
}
