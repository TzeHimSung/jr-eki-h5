import './menu.css'
import { stations, type StationEntry } from '../stations/registry.ts'
import { element as el } from '../core/icons.ts'
import { resolutionControl } from '../core/resolution.ts'
import { dictionaries, getLocale, onLocaleChange, setLocale, t, translate, type MessageKey } from '../i18n/index.ts'

const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
const lock =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></svg>'

export function stationMenu(select: (station: StationEntry) => void) {
  const root = el('menu')
  resolutionControl(el<HTMLSelectElement>('menu-resolution'))
  const list = el('station-list')
  const loader = el('loader')
  const error = el('load-error')
  const progress = loader.querySelector('progress')!
  const status = loader.querySelector('p')!
  const languages = root.querySelectorAll<HTMLButtonElement>('.language-switch button')
  for (const button of languages) button.onclick = () => setLocale(button.lang)
  const scenery = root.querySelector<HTMLImageElement>('.scenery')
  const backdropLabel = root.querySelector<HTMLElement>('.location-note [data-i18n="backdrop"]')
  const backdropLevel = backdropLabel?.nextElementSibling as HTMLElement | null
  let featured = stations.find((s) => s.enabled && s.backdrop) ?? stations.find((s) => s.backdrop)
  function applyBackdrop(station?: StationEntry) {
    if (!station?.backdrop) return
    featured = station
    if (scenery && scenery.getAttribute('src') !== station.backdrop.image) scenery.src = station.backdrop.image
    if (backdropLabel) backdropLabel.textContent = station.backdrop.label[getLocale()]
    if (backdropLevel) backdropLevel.textContent = station.backdrop.level
  }
  const buttons = stations.map((station) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.station = station.id
    button.disabled = !station.enabled
    const badge = station.enabled
      ? `<span class="enter-icon">${arrow}</span>`
      : `<span class="unavailable">${lock}<span data-i18n="comingSoon"></span></span>`
    button.innerHTML = `<span class="station-text"><strong></strong><span></span></span>${badge}`
    if (station.enabled) {
      button.onclick = () => select(station)
      if (station.backdrop) {
        button.onmouseenter = () => applyBackdrop(station)
        button.onfocus = () => applyBackdrop(station)
      }
    }
    list.append(button)
    return button
  })
  let loading: StationEntry | undefined
  function report(value: number, message: MessageKey) {
    progress.value = value
    status.dataset.i18n = message
    status.textContent = t(message)
  }
  onLocaleChange(() => {
    translate(root)
    const lang = getLocale()
    const other = lang === 'zh-CN' ? 'en' : 'zh-CN'
    for (const button of languages) button.setAttribute('aria-pressed', String(button.lang === lang))
    el('choose-alt').lang = other
    el('choose-alt').textContent = dictionaries[other].selectStation
    buttons.forEach((button, i) => {
      const alt = button.querySelector<HTMLElement>('.station-text span')!
      button.querySelector('strong')!.textContent = stations[i].name[lang]
      alt.lang = other
      alt.textContent = stations[i].name[other]
    })
    if (featured?.backdrop) {
      if (backdropLabel) backdropLabel.textContent = featured.backdrop.label[lang]
      if (backdropLevel) backdropLevel.textContent = featured.backdrop.level
    }
    if (loading) loader.querySelector('h2')!.textContent = loading.name[lang]
  })
  return {
    report,
    loading(station: StationEntry) {
      el('choose').hidden = true
      root.classList.add('loading')
      loader.hidden = false
      loading = station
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
      root.classList.remove('loading')
      loader.hidden = true
      el('choose').hidden = false
      error.hidden = !failed
      list.querySelector<HTMLButtonElement>('button:enabled')?.focus()
    },
  }
}
