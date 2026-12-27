import './japanMap.css'
import { element as el, icon } from '../core/icons.ts'
import { getLocale, t } from '../i18n/index.ts'
import type { CityId, StationEntry } from '../stations/registry.ts'
import { drawArchipelago } from './archipelago.ts'
import { createCityGuide } from './cityGuide.ts'
import { CITY_GUIDES } from './cityGuides.ts'
import { cityById } from './japanMapData.ts'
import { camera, frame, GUIDE_ZOOM, guideNear, project, transform, zoomLimit, type Camera, type Point } from './mapCamera.ts'
import { bindMapGestures } from './mapGestures.ts'

interface JapanMapOptions {
  stations: readonly StationEntry[]
  onSelectCity: (id: CityId | null) => void
  onHoverCity: (id: CityId) => void
  onPreview: (station?: StationEntry) => void
  onEnter: (station: StationEntry) => void
}

export function createJapanMap(options: JapanMapOptions) {
  const stage = el('japan-map-stage')
  const surface = el('map-surface')
  const svg = document.querySelector<SVGSVGElement>('#japan-map')!
  const popover = el('map-popover')
  const close = popover.querySelector<HTMLButtonElement>('.popover-close')!
  const enter = popover.querySelector<HTMLButtonElement>('.popover-cta')!
  const reset = el<HTMLButtonElement>('map-reset')
  const zoomIn = el<HTMLButtonElement>('map-in')
  const zoomOut = el<HTMLButtonElement>('map-out')
  const country = drawArchipelago(svg, options.onSelectCity, options.onHoverCity)
  const guide = createCityGuide(options.stations, options.onSelectCity, preview)
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  let size = { width: surface.clientWidth, height: surface.clientHeight }
  let view = camera(null)
  let flight = 0
  let gestureTarget: Camera | undefined
  let selected: StationEntry | undefined
  let origin: HTMLElement | undefined

  function draw(next: Camera) {
    view = next
    const f = frame(view, size)
    guide.layer.hidden = !view.city
    svg.style.display = view.city ? 'none' : ''
    if (view.city) guide.draw(view.city, f)
    else country(f)
    zoomIn.disabled = view.zoom >= zoomLimit(view)
    zoomOut.disabled = !view.city && view.zoom <= 1
    if (selected) positionPreview(selected)
  }

  function stopAnimation() {
    cancelAnimationFrame(flight)
    flight = 0
    gestureTarget = undefined
    stage.removeAttribute('aria-busy')
  }

  // Interpolate within each coordinate system. Cross-city flights first pull
  // back to the national map, then approach the destination's own sheet.
  function fly(target: Camera, finish?: () => void, animate = true) {
    stopAnimation()
    if (!animate || reducedMotion.matches) {
      draw(target)
      finish?.()
      return
    }
    const approach = (city: CityId): Camera => {
      const { x, y } = cityById(city)
      return { city: null, x, y, zoom: GUIDE_ZOOM }
    }
    const segments: [Camera, Camera, number][] = []
    let start = view
    if (view.city !== target.city) {
      if (view.city) {
        segments.push([view, { ...camera(view.city), zoom: 0.76 }, 150])
        start = approach(view.city)
      }
      if (target.city) {
        if (view.city) {
          segments.push([start, camera(null), 180])
          start = camera(null)
        }
        segments.push([start, approach(target.city), 270])
        start = { ...camera(target.city), zoom: 0.76 }
      }
    }
    segments.push([start, target, 240])
    stage.setAttribute('aria-busy', 'true')
    let since = performance.now()
    function step(now: number) {
      const [a, b, duration] = segments[0]
      const progress = Math.min(1, Math.max(0, (now - since) / duration))
      const k = progress * progress * (3 - 2 * progress)
      draw({
        city: b.city,
        x: a.x + (b.x - a.x) * k,
        y: a.y + (b.y - a.y) * k,
        zoom: a.zoom + (b.zoom - a.zoom) * k,
      })
      if (progress === 1) {
        segments.shift()
        since = now
      }
      if (segments.length) flight = requestAnimationFrame(step)
      else {
        stopAnimation()
        finish?.()
      }
    }
    flight = requestAnimationFrame(step)
  }

  function positionPreview(station: StationEntry) {
    // On phones the preview docks below the map so neither stop is covered.
    if (getComputedStyle(popover).position === 'relative') {
      popover.style.removeProperty('left')
      popover.style.removeProperty('top')
      return
    }
    const point = CITY_GUIDES[station.cityId].stations[station.id]
    const { x, y } = project(frame(view, size), point)
    const { width, height } = size
    const cardW = popover.offsetWidth, cardH = popover.offsetHeight
    const left = Math.max(10, Math.min(width - cardW - 10, x - cardW / 2))
    const top = Math.max(10, Math.min(height - cardH - 10, y - cardH / 2))
    const bounds = surface.getBoundingClientRect()
    const avoid = Array.from(document.querySelectorAll(
      '.map-controls, .language-switch, #guide-title, .guide-key, .map-credit, .guide-pin:not(.preview-pin), .pin-caption',
    ), el => el.getBoundingClientRect()).filter(r => r.width > 0)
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

  function preview(station: StationEntry, trigger: HTMLElement) {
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

  function focusStation(station: StationEntry, trigger: HTMLElement) {
    dismiss()
    const city = station.cityId
    const point = CITY_GUIDES[city].stations[station.id]
    const target = { city, ...point, zoom: 1.45 }
    target.y += frame(target, size).height * 0.09
    stage.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
    fly(target, () => preview(station, trigger))
  }

  function setSelectedCity(city: CityId | null, animate = true) {
    dismiss()
    if (animate) stage.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' })
    fly(camera(city), undefined, animate)
  }

  function move(from: Point, to: Point, factor: number) {
    // A second wheel/pinch tick belongs to the destination, even while the
    // previous tick is animating the transition between different projections.
    const pending = gestureTarget
    stopAnimation()
    dismiss()
    const next = transform(pending ?? view, size, from, to, factor)
    if (pending || next.city === view.city) draw(next)
    else {
      fly(next)
      if (flight) gestureTarget = next
    }
  }

  function zoom(factor: number) {
    const center = { x: size.width / 2, y: size.height / 2 }
    move(center, center, factor)
  }

  bindMapGestures(surface, {
    move,
    dismiss: () => dismiss(true),
    finishPan() {
      if (!view.city && view.zoom >= GUIDE_ZOOM) {
        const hub = guideNear(view)
        if (hub) fly(camera(hub.id))
      }
    },
  })
  zoomIn.onclick = () => zoom(1.45)
  zoomOut.onclick = () => zoom(1 / 1.45)
  reset.innerHTML = icon('map')
  reset.onclick = () => options.onSelectCity(null)
  close.innerHTML = icon('close')
  close.onclick = () => dismiss(true)
  enter.onclick = () => { if (selected?.enabled) options.onEnter(selected) }

  new ResizeObserver(() => {
    if (!surface.clientWidth || !surface.clientHeight) return
    size = { width: surface.clientWidth, height: surface.clientHeight }
    draw(view)
  }).observe(surface)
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
    },
  }
}
