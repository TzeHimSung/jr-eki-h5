import './menu.css'
import { stations, type CityId, type StationEntry } from '../stations/registry.ts'
import { element as el, icon } from '../core/icons.ts'
import { resolutionControl, presentationControl } from '../core/resolution.ts'
import { dictionaries, getLocale, onLocaleChange, setLocale, t, translate, type MessageKey } from '../i18n/index.ts'
import { createJapanMap } from './japanMap.ts'
import { CITY_HUBS } from './japanMapData.ts'

const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
const lock =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></svg>'

export function stationMenu(select: (station: StationEntry) => void) {
  const root = el('menu')
  const drawer = el('choices-drawer')
  const menuToggle = el<HTMLButtonElement>('menu-toggle')
  const brandTrigger = el<HTMLButtonElement>('menu-brand-trigger')
  const menuClose = el<HTMLButtonElement>('menu-close')
  menuToggle.innerHTML = icon('menu')
  menuClose.innerHTML = icon('close')
  const compactLayout = matchMedia('(max-width: 960px)')
  resolutionControl(el<HTMLSelectElement>('menu-resolution'))
  presentationControl(el<HTMLSelectElement>('menu-presentation'))
  const list = el('station-list')
  const cityFilters = el('city-filters')
  const loader = el('loader')
  const error = el('load-error')
  const progress = loader.querySelector('progress')!
  const status = loader.querySelector('p')!
  const languages = root.querySelectorAll<HTMLButtonElement>('.language-switch button')
  for (const button of languages) button.onclick = () => setLocale(button.lang)

  const sceneryByStation = new Map<string, HTMLImageElement>()
  for (const img of root.querySelectorAll<HTMLImageElement>('.scenery[data-scenery]')) {
    sceneryByStation.set(img.dataset.scenery!, img)
  }
  const backdropLabel = root.querySelector<HTMLElement>('.location-note [data-i18n="backdrop"]')
  const backdropLevel = backdropLabel?.nextElementSibling as HTMLElement | null

  let featured = stations.find((s) => s.enabled && s.backdrop) ?? stations.find((s) => s.backdrop)
  let selectedCity: CityId | null = null
  let drawerOpen = false
  let loading: StationEntry | undefined

  function applyBackdrop(station?: StationEntry) {
    if (!station?.backdrop) return
    featured = station
    const targetImg = sceneryByStation.get(station.id)
    if (targetImg) {
      if (targetImg.getAttribute('src') !== station.backdrop.image) {
        targetImg.src = station.backdrop.image
      }
      for (const [id, img] of sceneryByStation) {
        img.classList.toggle('active', id === station.id)
      }
    }
    if (backdropLabel) backdropLabel.textContent = station.backdrop.label[getLocale()]
    if (backdropLevel) backdropLevel.textContent = station.backdrop.level
  }

  function coreStation(cityId: CityId) {
    const hub = CITY_HUBS.find((c) => c.id === cityId)
    return (
      (hub ? stations.find((s) => s.id === hub.coreStationId && s.cityId === cityId) : undefined) ??
      stations.find((s) => s.cityId === cityId && s.enabled) ??
      stations.find((s) => s.cityId === cityId)
    )
  }

  function cityLeadStation(cityId: CityId) {
    const core = coreStation(cityId)
    if (core?.backdrop) return core
    return (
      stations.find((s) => s.cityId === cityId && s.enabled && s.backdrop) ??
      stations.find((s) => s.cityId === cityId && s.backdrop)
    )
  }

  // Keep #station-list buttons in exact registry order for keyboard Tab entry & E2E contracts.
  const buttonByStation = new Map<string, HTMLButtonElement>()
  const buttons = stations.map((station) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.station = station.id
    button.dataset.city = station.cityId
    button.style.setProperty('--station-accent', station.accent)
    button.classList.toggle('locked', !station.enabled)
    button.setAttribute('aria-controls', 'map-popover')
    button.setAttribute('aria-expanded', 'false')
    const badge = station.enabled
      ? `<span class="enter-icon">${arrow}</span>`
      : `<span class="unavailable">${lock}<span data-i18n="comingSoon"></span></span>`
    button.innerHTML =
      `<span class="station-text">` +
      `<span class="station-head"><strong></strong><span class="station-alt"></span></span>` +
      `<span class="station-area"></span>` +
      `</span>${badge}`
    button.onclick = () => {
      if (!loading) {
        applyBackdrop(station)
        japanMap.focusStation(station, button)
      }
    }
    if (station.backdrop) {
      button.onmouseenter = () => applyBackdrop(station)
      button.onfocus = () => applyBackdrop(station)
    }
    list.append(button)
    buttonByStation.set(station.id, button)
    return button
  })

  const pillOrder = [null, ...CITY_HUBS.map(hub => hub.id)]
  const pills = pillOrder.map((cityId) => {
    const pill = document.createElement('button')
    pill.type = 'button'
    pill.className = 'city-pill'
    pill.dataset.cityFilter = cityId ?? 'all'
    pill.onclick = () => setCity(cityId, true, pill)
    if (cityId) {
      pill.onmouseenter = () => applyBackdrop(cityLeadStation(cityId))
    }
    cityFilters.append(pill)
    return { cityId, el: pill }
  })

  const japanMap = createJapanMap({
    stations,
    onSelectCity(cityId, trigger) {
      setCity(cityId, true, trigger)
    },
    onHoverCity(cityId) {
      applyBackdrop(cityLeadStation(cityId))
    },
    onPreview(station) {
      buttons.forEach((b) => b.setAttribute('aria-expanded', String(b.dataset.station === station?.id)))
      applyBackdrop(station)
    },
    onSurfaceClick() {
      if (!compactLayout.matches && drawerOpen) {
        setDrawerOpen(false)
        return true
      }
      return false
    },
    onEnter: select,
  })

  function syncDrawer() {
    const mobile = compactLayout.matches
    const active = !mobile && drawerOpen
    root.classList.toggle('drawer-open', active)
    menuToggle.setAttribute('aria-expanded', String(active))
    drawer.inert = !mobile && !drawerOpen && !loading
  }

  function setDrawerOpen(open: boolean, moveFocus = false) {
    if (compactLayout.matches) return
    const changed = drawerOpen !== open
    drawerOpen = open
    syncDrawer()
    if (moveFocus) {
      if (open) {
        const target =
          list.querySelector<HTMLButtonElement>('button:not([hidden]):enabled') ??
          list.querySelector<HTMLButtonElement>('button:not([hidden])') ??
          menuClose
        target.focus({ preventScroll: true })
      } else {
        menuToggle.focus({ preventScroll: true })
      }
    }
    if (changed) japanMap.relayout()
  }

  menuToggle.onclick = () => {
    if (!loading) setDrawerOpen(!drawerOpen, true)
  }
  brandTrigger.onclick = () => {
    if (!loading) setDrawerOpen(true, true)
  }
  menuClose.onclick = () => {
    if (!loading) setDrawerOpen(false, true)
  }
  compactLayout.addEventListener('change', () => {
    root.classList.add('drawer-instant')
    syncDrawer()
    void root.offsetWidth
    root.classList.remove('drawer-instant')
    japanMap.relayout()
  })
  drawer.querySelector('.deck-card')!.addEventListener('transitionend', (event) => {
    if ((event as TransitionEvent).propertyName === 'transform') japanMap.relayout()
  })

  function syncCityFilterUI() {
    for (const { cityId, el: pill } of pills) {
      const active = selectedCity === cityId
      pill.classList.toggle('active', active)
      pill.setAttribute('aria-pressed', String(active))
    }
    buttons.forEach((button, i) => {
      const match = !selectedCity || stations[i].cityId === selectedCity
      button.hidden = !match
    })
  }

  function setCity(cityId: CityId | null, animate: boolean, trigger?: HTMLElement | SVGElement) {
    selectedCity = cityId
    const core = cityId ? coreStation(cityId) : undefined
    if (cityId) applyBackdrop(cityLeadStation(cityId))
    syncCityFilterUI()
    if (core) {
      japanMap.focusStation(core, trigger ?? buttonByStation.get(core.id)!, { animate })
    } else {
      japanMap.setSelectedCity(cityId, animate)
    }
  }

  function report(value: number, message: MessageKey) {
    progress.value = value
    status.dataset.i18n = message
    status.textContent = t(message)
  }

  // Register window listeners once at boot so menu teardown/restore never leaks listeners.
  window.addEventListener('keydown', (event) => {
    if (root.hidden || loading) return
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
    if (event.key === 'Escape' && !event.repeat) {
      if (japanMap.hasPreview()) {
        japanMap.escape()
      } else if (!compactLayout.matches && drawerOpen) {
        setDrawerOpen(false, true)
      } else {
        japanMap.escape()
      }
    }
  })

  onLocaleChange(() => {
    translate(root)
    const lang = getLocale()
    const other = lang === 'zh-CN' ? 'en' : 'zh-CN'
    for (const button of languages) button.setAttribute('aria-pressed', String(button.lang === lang))
    el('choose-alt').lang = other
    el('choose-alt').textContent = dictionaries[other].selectStation

    for (const { cityId, el: pill } of pills) {
      if (!cityId) {
        pill.textContent = t('allRegions')
      } else {
        const hub = CITY_HUBS.find((c) => c.id === cityId)!
        pill.textContent = hub.region[lang]
      }
    }

    buttons.forEach((button, i) => {
      const station = stations[i]
      const alt = button.querySelector<HTMLElement>('.station-alt')!
      button.querySelector('strong')!.textContent = station.name[lang]
      alt.lang = other
      alt.textContent = station.name[other]
      button.querySelector<HTMLElement>('.station-area')!.textContent = station.area[lang]
    })

    if (featured?.backdrop) {
      if (backdropLabel) backdropLabel.textContent = featured.backdrop.label[lang]
      if (backdropLevel) backdropLevel.textContent = featured.backdrop.level
    }
    if (loading) loader.querySelector('h2')!.textContent = loading.name[lang]
    syncCityFilterUI()
    japanMap.renderLocale()
  })

  syncCityFilterUI()
  syncDrawer()

  return {
    report,
    loading(station: StationEntry) {
      loading = station
      applyBackdrop(station)
      japanMap.suspend()
      el('choose').hidden = true
      root.classList.add('loading')
      syncDrawer()
      loader.hidden = false
      loader.querySelector('h2')!.textContent = station.name[getLocale()]
      report(0.08, 'loadStation')
    },
    hide() {
      loading = undefined
      root.hidden = true
    },
    restore(failed: boolean) {
      loading = undefined
      root.hidden = false
      el('japan-map-stage').inert = false
      root.classList.remove('loading')
      loader.hidden = true
      el('choose').hidden = false
      error.hidden = !failed
      // Reset map view instantaneously (no rAF left running after leaving a station).
      setCity(null, false)
      drawerOpen = failed
      syncDrawer()
      if (!compactLayout.matches && !failed) {
        menuToggle.focus({ preventScroll: true })
      } else {
        list.querySelector<HTMLButtonElement>('button:enabled')?.focus()
      }
    },
  }
}
