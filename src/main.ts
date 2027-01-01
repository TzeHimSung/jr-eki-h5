import './style.css'
import { stationMenu } from './menu/index.ts'
import { element as el } from './core/icons.ts'
import { getLocale, onLocaleChange, t } from './i18n/index.ts'
import type { StationEntry } from './stations/registry.ts'

const host = el('game')
let active: StationEntry | undefined
const menu = stationMenu(enter)

function updateDocument() {
  document.documentElement.lang = getLocale()
  const prefix = active && !host.hidden ? active.name[getLocale()] + ' · ' : ''
  document.title = prefix + t('appName')
}
onLocaleChange(updateDocument)

async function enter(station: StationEntry) {
  if (active || !station.enabled) return
  const visit = new AbortController()
  active = station

  function leave(failed = false) {
    if (visit.signal.aborted) return
    visit.abort()
    host.hidden = true
    host.replaceChildren()
    active = undefined
    updateDocument()
    menu.restore(failed)
  }

  menu.loading(station, () => leave(false))

  try {
    // Paint the loading state before constructing the station, even on a warm cache.
    await new Promise(requestAnimationFrame)
    if (visit.signal.aborted) return
    const module = await station.load()
    if (visit.signal.aborted) return
    await module.enter({ station, host, signal: visit.signal, report: menu.report, leave })
    if (visit.signal.aborted) return
    host.hidden = false
    updateDocument()
    menu.hide()
  } catch (error) {
    if (visit.signal.aborted) return
    console.error('Unable to start station', station.id, error)
    leave(true)
  }
}
