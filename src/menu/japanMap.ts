import { getLocale, t } from '../i18n/index.ts'
import type { CityId, StationEntry } from '../stations/registry.ts'
import {
  CITY_HUBS,
  COMPACT_VIEWBOX,
  FULL_VIEWBOX,
  FUTURE_CITIES,
  GRATICULE_LABELS,
  JAPAN_MAIN_ISLANDS,
  JAPAN_OKINAWA_ISLANDS,
  SHINKANSEN_CORRIDORS,
  cityById,
} from './japanMapData.ts'

export interface JapanMapOptions {
  readonly stage: HTMLElement
  readonly svg: SVGSVGElement
  readonly popover: HTMLElement
  readonly resetButton: HTMLButtonElement
  readonly stations: readonly StationEntry[]
  readonly onSelectCity: (cityId: CityId | null) => void
  readonly onHoverCity: (cityId: CityId) => void
  readonly onSelectStation: (station: StationEntry) => void
}

export interface JapanMapController {
  setSelectedCity(cityId: CityId | null, animate?: boolean): void
  renderLocale(): void
  positionPopover(): void
  stopAnimation(): void
}

function reducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function baseViewBox() {
  if (typeof window !== 'undefined' && window.innerWidth <= 960) return COMPACT_VIEWBOX
  return FULL_VIEWBOX
}

function formatSummary(open: number, soon: number) {
  if (soon > 0) {
    return t('cityMixedSummary').replace('{open}', String(open)).replace('{soon}', String(soon))
  }
  return t('cityOpenSummary').replace('{open}', String(open))
}

export function createJapanMap(options: JapanMapOptions): JapanMapController {
  const { stage, svg, popover, resetButton, stations, onSelectCity, onHoverCity, onSelectStation } = options
  let selectedCity: CityId | null = null
  let currentVB = [...baseViewBox()]
  let targetVB = [...baseViewBox()]
  let rafId = 0

  const stationsByCity = new Map<CityId, StationEntry[]>()
  for (const hub of CITY_HUBS) stationsByCity.set(hub.id, [])
  for (const station of stations) {
    stationsByCity.get(station.cityId)?.push(station)
  }

  function applyViewBox() {
    svg.setAttribute('viewBox', currentVB.map((v) => v.toFixed(1)).join(' '))
  }

  function stopAnimation() {
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  function stepAnimation() {
    rafId = 0
    let done = true
    for (let i = 0; i < 4; i++) {
      const diff = targetVB[i] - currentVB[i]
      if (Math.abs(diff) > 0.35) {
        currentVB[i] += diff * 0.16
        done = false
      } else {
        currentVB[i] = targetVB[i]
      }
    }
    applyViewBox()
    positionPopover()
    if (!done) rafId = requestAnimationFrame(stepAnimation)
  }

  function setTargetViewBox(vb: readonly [number, number, number, number], animate: boolean) {
    targetVB = [...vb]
    stopAnimation()
    if (!animate || reducedMotion()) {
      currentVB = [...vb]
      applyViewBox()
      positionPopover()
      return
    }
    rafId = requestAnimationFrame(stepAnimation)
  }

  function svgToStage(x: number, y: number) {
    const pt = svg.createSVGPoint()
    pt.x = x
    pt.y = y
    const ctm = svg.getScreenCTM()
    if (!ctm) return null
    const screenPt = pt.matrixTransform(ctm)
    const rect = stage.getBoundingClientRect()
    return { x: screenPt.x - rect.left, y: screenPt.y - rect.top, width: rect.width, height: rect.height }
  }

  function buildStaticSvg() {
    const mainPaths = JAPAN_MAIN_ISLANDS.map(
      (d) => `<path d="${d}" class="map-land" />`,
    ).join('')
    const okinawaPaths = JAPAN_OKINAWA_ISLANDS.map(
      (d) => `<path d="${d}" class="map-land map-land-inset" />`,
    ).join('')
    const graticule = GRATICULE_LABELS.map(
      ({ x, y, text }) => `<text x="${x}" y="${y}">${text}</text>`,
    ).join('')
    const corridors = SHINKANSEN_CORRIDORS.map((c) => {
      const baseClass = c.hero ? 'rail-base rail-hero' : c.dashed ? 'rail-base rail-dashed' : 'rail-base'
      const pulse = c.dashed
        ? ''
        : `<path d="${c.d}" class="rail-pulse ${c.pulseClass}" style="stroke:${c.colorVar}" filter="url(#jp-glow-soft)" />`
      const rev = c.reverseD
        ? `<path d="${c.reverseD}" class="rail-pulse shinkansen-pulse-rev" style="stroke:var(--rail-pulse-east)" filter="url(#jp-glow-soft)" />`
        : ''
      return `<path d="${c.d}" class="${baseClass}" />${pulse}${rev}`
    }).join('')

    svg.innerHTML = `
      <defs>
        <filter id="jp-glow-soft" x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="3" result="blur" />
          <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <pattern id="jp-grid" width="46" height="46" patternUnits="userSpaceOnUse">
          <path d="M 46 0 L 0 0 0 46" fill="none" class="map-grid-line" />
        </pattern>
        <radialGradient id="jp-halo-tokyo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="var(--beacon-tokyo)" stop-opacity="0.34" />
          <stop offset="100%" stop-color="var(--beacon-tokyo)" stop-opacity="0" />
        </radialGradient>
        <radialGradient id="jp-halo-osaka" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="var(--beacon-osaka)" stop-opacity="0.34" />
          <stop offset="100%" stop-color="var(--beacon-osaka)" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect class="map-ocean-hit" x="-400" y="-200" width="1800" height="1200" fill="url(#jp-grid)" />
      <g class="map-graticule" aria-hidden="true">${graticule}</g>
      <circle cx="575.1" cy="493.5" r="74" class="map-halo" fill="url(#jp-halo-tokyo)" pointer-events="none" />
      <circle cx="406.3" cy="538.7" r="66" class="map-halo" fill="url(#jp-halo-osaka)" pointer-events="none" />
      <g class="map-islands" aria-hidden="true">${mainPaths}</g>
      <g class="map-okinawa" aria-hidden="true">
        <rect x="646" y="548" width="186" height="162" rx="8" class="map-inset-box" />
        <g transform="translate(612, 412)">${okinawaPaths}</g>
        <text id="jp-okinawa-label" x="658" y="698" class="map-inset-label"></text>
      </g>
      <g class="map-corridors" aria-hidden="true">${corridors}</g>
      <g id="jp-future-cities" aria-hidden="true"></g>
      <g id="jp-city-pulses" aria-hidden="true" pointer-events="none"></g>
      <g id="jp-active-cities"></g>
    `
    applyViewBox()

    svg.querySelector('.map-ocean-hit')?.addEventListener('click', () => {
      if (selectedCity) onSelectCity(null)
    })
  }

  function renderFutureCities() {
    const lang = getLocale()
    const layer = svg.querySelector('#jp-future-cities')
    if (!layer) return
    layer.innerHTML = FUTURE_CITIES.map((city) => {
      const anchor = city.anchor ?? 'start'
      return `
        <g class="future-city">
          <circle cx="${city.x}" cy="${city.y}" r="3" class="future-dot" />
          <circle cx="${city.x}" cy="${city.y}" r="5.5" class="future-ring" />
          <text x="${city.x + city.dx}" y="${city.y + city.dy}" text-anchor="${anchor}" class="future-label">${city.name[lang]}</text>
        </g>
      `
    }).join('')
  }

  function renderActiveCities() {
    const lang = getLocale()
    const pulseLayer = svg.querySelector('#jp-city-pulses')
    if (pulseLayer) {
      pulseLayer.innerHTML = CITY_HUBS.map(
        (hub) => `
          <circle cx="${hub.x}" cy="${hub.y}" r="11" class="pulse-ring" style="stroke:${hub.colorVar}" />
          <circle cx="${hub.x}" cy="${hub.y}" r="11" class="pulse-ring-delay" style="stroke:${hub.colorVar}" />
        `,
      ).join('')
    }
    const layer = svg.querySelector('#jp-active-cities')
    if (!layer) return
    layer.innerHTML = CITY_HUBS.map((hub) => {
      const list = stationsByCity.get(hub.id) ?? []
      const open = list.filter((s) => s.enabled).length
      const soon = list.length - open
      const summary = formatSummary(open, soon)
      const isSelected = selectedCity === hub.id
      const { dx, dy, anchor } = hub.labelOffset
      return `
        <g
          class="city-node${isSelected ? ' selected' : ''}"
          role="button"
          tabindex="0"
          data-city="${hub.id}"
          aria-pressed="${String(isSelected)}"
          aria-label="${hub.name[lang]} ${summary}"
        >
          <circle cx="${hub.x}" cy="${hub.y}" r="${isSelected ? 30 : 24}" fill="transparent" />
          ${isSelected ? `<circle cx="${hub.x}" cy="${hub.y}" r="19" class="city-select-ring" style="stroke:${hub.colorVar}" />` : ''}
          <circle cx="${hub.x}" cy="${hub.y}" r="9.5" class="city-rim" style="stroke:${hub.colorVar}" filter="url(#jp-glow-soft)" />
          <circle cx="${hub.x}" cy="${hub.y}" r="4.6" class="city-core" style="fill:${hub.colorVar}" />
          <g transform="translate(${hub.x + dx}, ${hub.y + dy})" class="city-caption">
            <text x="0" y="0" text-anchor="${anchor}" class="city-title">${hub.name[lang]} <tspan class="city-jp" style="fill:${hub.colorVar}">${hub.jp}</tspan></text>
            <text x="0" y="16" text-anchor="${anchor}" class="city-sub">${summary}</text>
          </g>
        </g>
      `
    }).join('')

    for (const node of layer.querySelectorAll<SVGGElement>('[data-city]')) {
      const id = node.dataset.city as CityId
      node.addEventListener('click', (event) => {
        event.stopPropagation()
        onSelectCity(selectedCity === id ? null : id)
      })
      node.addEventListener('mouseenter', () => onHoverCity(id))
      node.addEventListener('focus', () => onHoverCity(id))
      node.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelectCity(selectedCity === id ? null : id)
        }
      })
    }
  }

  function renderPopover() {
    if (!selectedCity) {
      popover.hidden = true
      popover.replaceChildren()
      resetButton.hidden = true
      return
    }
    const lang = getLocale()
    const hub = cityById(selectedCity)
    const list = [...(stationsByCity.get(selectedCity) ?? [])].sort((a, b) => Number(b.enabled) - Number(a.enabled))
    resetButton.hidden = false
    popover.hidden = false
    popover.replaceChildren()

    const card = document.createElement('div')
    card.className = 'popover-card'

    const head = document.createElement('div')
    head.className = 'popover-head'

    const heading = document.createElement('div')
    heading.className = 'popover-title'
    heading.textContent = `${hub.name[lang]} · ${hub.region[lang]}`

    const closeBtn = document.createElement('button')
    closeBtn.type = 'button'
    closeBtn.className = 'popover-close'
    closeBtn.setAttribute('aria-label', t('closePopover'))
    closeBtn.textContent = '✕'
    closeBtn.onclick = () => onSelectCity(null)

    head.append(heading, closeBtn)
    card.append(head)

    const items = document.createElement('div')
    items.className = 'popover-list'
    for (const station of list) {
      const row = document.createElement('div')
      row.className = 'popover-item'
      row.style.setProperty('--station-accent', station.accent)

      const info = document.createElement('div')
      info.className = 'popover-info'
      const title = document.createElement('div')
      title.className = 'popover-station-name'
      title.innerHTML = `<strong></strong><span></span>`
      title.querySelector('strong')!.textContent = station.name[lang]
      title.querySelector('span')!.textContent = station.japanese
      const area = document.createElement('div')
      area.className = 'popover-station-area'
      area.textContent = station.area[lang]
      info.append(title, area)

      const action = document.createElement('button')
      action.type = 'button'
      action.className = 'popover-cta'
      action.dataset.mapStation = station.id
      action.disabled = !station.enabled
      action.textContent = station.enabled ? `${t('enterStation')} →` : t('comingSoon')
      if (station.enabled) {
        action.onclick = () => onSelectStation(station)
      }

      row.append(info, action)
      items.append(row)
    }

    card.append(items)
    popover.append(card)
    positionPopover()
  }

  function positionPopover() {
    if (popover.hidden || !selectedCity) return
    const hub = cityById(selectedCity)
    const pt = svgToStage(hub.x, hub.y)
    if (!pt || pt.width < 10) return
    const cardW = Math.min(286, pt.width - 24)
    const cardH = popover.offsetHeight || 168
    let left = pt.x + 28
    let top = pt.y - cardH * 0.45
    if (left + cardW > pt.width - 14) left = pt.x - cardW - 28
    if (left < 14) left = Math.max(14, (pt.width - cardW) / 2)
    if (top < 14) top = 14
    if (top + cardH > pt.height - 64) top = Math.max(14, pt.height - cardH - 64)
    popover.style.left = `${Math.round(left)}px`
    popover.style.top = `${Math.round(top)}px`
  }

  function renderLocale() {
    svg.setAttribute('aria-label', t('japanMapLabel'))
    const okinawa = svg.querySelector('#jp-okinawa-label')
    if (okinawa) okinawa.textContent = t('okinawaLabel')
    renderFutureCities()
    renderActiveCities()
    renderPopover()
  }

  function setSelectedCity(cityId: CityId | null, animate = true) {
    selectedCity = cityId
    const target = cityId ? cityById(cityId).zoomViewBox : baseViewBox()
    setTargetViewBox(target, animate)
    renderActiveCities()
    renderPopover()
  }

  buildStaticSvg()
  renderLocale()
  resetButton.onclick = () => onSelectCity(null)

  return {
    setSelectedCity,
    renderLocale,
    positionPopover,
    stopAnimation,
  }
}
