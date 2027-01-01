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
  const triggerBar = root.querySelector<HTMLElement>('.menu-trigger-bar')!
  const drawer = el('choices-drawer')
  const deckCard = drawer.querySelector<HTMLElement>('.deck-card')!
  const deckUtility = drawer.querySelector<HTMLElement>('.deck-utility')!
  const menuToggle = el<HTMLButtonElement>('menu-toggle')
  const brandTrigger = el<HTMLButtonElement>('menu-brand-trigger')
  const menuClose = el<HTMLButtonElement>('menu-close')
  menuToggle.innerHTML = icon('menu')
  menuClose.innerHTML = icon('close')
  const compactLayout = matchMedia('(max-width: 960px)')
  const resolutionSelect = el<HTMLSelectElement>('menu-resolution')
  const presentationSelect = el<HTMLSelectElement>('menu-presentation')
  const resolutionOutput = resolutionSelect.parentElement!.querySelector<HTMLOutputElement>('output')!
  resolutionControl(resolutionSelect)
  presentationControl(presentationSelect)
  const list = el('station-list')
  const cityFilters = el('city-filters')
  const loader = el('loader')
  const loaderMeta = el('loader-meta')
  const loaderJp = el('loader-jp')
  const loaderArea = el('loader-area')
  const loaderTrack = loader.querySelector<HTMLElement>('.loader-track')!
  const loaderPercent = el<HTMLOutputElement>('loader-percent')
  const loaderCancel = el<HTMLButtonElement>('loader-cancel')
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
  let cancelLoad: (() => void) | undefined
  let currentProgress = 0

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
    const active = !mobile && drawerOpen && !loading
    root.classList.toggle('drawer-open', active)
    menuToggle.setAttribute('aria-expanded', String(active))
    triggerBar.inert = Boolean(loading) || active
    deckUtility.inert = Boolean(loading)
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
    if (!loading) japanMap.relayout()
  })
  deckCard.addEventListener('transitionend', (event) => {
    if (!loading && (event as TransitionEvent).propertyName === 'transform') japanMap.relayout()
  })
  loaderCancel.onclick = () => cancelLoad?.()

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

  function renderLoaderStation() {
    if (!loading) return
    const lang = getLocale()
    loader.querySelector('h2')!.textContent = loading.name[lang]
    loaderJp.textContent = loading.japanese
    loaderArea.textContent = loading.area[lang]
  }

  function renderLoaderMeta() {
    const modeLabel = presentationSelect.selectedOptions[0]?.textContent?.trim() ?? ''
    const presetText = resolutionSelect.selectedOptions[0]?.textContent?.trim() ?? ''
    const resShort =
      resolutionSelect.value === 'auto'
        ? resolutionOutput.value || presetText
        : presetText.split('·')[0]?.trim() || resolutionOutput.value
    loaderMeta.textContent = [modeLabel, resShort].filter(Boolean).join(' · ')
    loaderMeta.title = [modeLabel, resolutionOutput.value || resShort].filter(Boolean).join(' · ')
  }

  function report(value: number, message: MessageKey) {
    const clamped = Math.max(currentProgress, Math.min(1, value))
    currentProgress = clamped
    const pct = Math.round(clamped * 100)
    progress.value = clamped
    progress.setAttribute('aria-valuetext', `${pct}%`)
    loaderTrack.style.setProperty('--progress', `${pct}%`)
    loaderPercent.textContent = `${pct}%`
    status.dataset.i18n = message
    status.textContent = t(message)
  }

  function clearLoadingState() {
    loading = undefined
    cancelLoad = undefined
    currentProgress = 0
    root.classList.remove('loading')
    deckCard.style.removeProperty('--station-accent')
    loader.hidden = true
    loaderMeta.hidden = true
    el('choose').hidden = false
  }

  // Register window listeners once at boot so menu teardown/restore never leaks listeners.
  window.addEventListener('keydown', (event) => {
    if (root.hidden) return
    if (loading) {
      if (event.key === 'Escape' && !event.repeat) {
        event.preventDefault()
        cancelLoad?.()
      }
      return
    }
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
    if (loading) {
      renderLoaderStation()
      renderLoaderMeta()
    }
    syncCityFilterUI()
    japanMap.renderLocale()
  })

  syncCityFilterUI()
  syncDrawer()

  return {
    report,
    loading(station: StationEntry, onCancel?: () => void) {
      loading = station
      cancelLoad = onCancel
      currentProgress = 0
      error.hidden = true
      applyBackdrop(station)
      japanMap.suspend()
      el('choose').hidden = true
      deckCard.style.setProperty('--station-accent', station.accent)
      root.classList.add('loading')
      syncDrawer()
      loader.hidden = false
      loaderMeta.hidden = false
      renderLoaderStation()
      renderLoaderMeta()
      report(0.08, 'loadStation')
      loader.focus({ preventScroll: true })
    },
    hide() {
      clearLoadingState()
      syncDrawer()
      root.hidden = true
    },
    restore(failed: boolean) {
      root.classList.add('drawer-instant')
      clearLoadingState()
      error.hidden = !failed
      const stage = el('japan-map-stage')
      stage.inert = false
      stage.removeAttribute('aria-hidden')
      drawerOpen = failed
      syncDrawer()
      root.hidden = false
      // Reset map view instantaneously (no rAF left running after leaving a station).
      setCity(null, false)
      void root.offsetWidth
      root.classList.remove('drawer-instant')
      if (!compactLayout.matches && !failed) {
        menuToggle.focus({ preventScroll: true })
      } else {
        list.querySelector<HTMLButtonElement>('button:enabled')?.focus()
      }
    },
  }
}
