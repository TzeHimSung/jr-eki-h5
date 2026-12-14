import './style.css'
import { stationMenu } from './menu/index.ts'
import { element as el } from './core/icons.ts'
import type { StationEntry } from './stations/registry.ts'

const host = el('game')
const title = document.title
let active: AbortController | undefined
const menu = stationMenu(enter)

async function enter(station: StationEntry) {
  if (active || !station.enabled) return
  const visit = new AbortController()
  active = visit
  menu.loading(station)

  function leave(failed = false) {
    if (active !== visit) return
    visit.abort()
    host.hidden = true
    host.replaceChildren()
    active = undefined
    document.title = title
    menu.restore(failed)
  }

  try {
    // Paint the loading state before constructing the station, even on a warm cache.
    await new Promise(requestAnimationFrame)
    const module = await station.load()
    await module.enter({ station, host, signal: visit.signal, report: menu.report, leave })
    if (visit.signal.aborted) return
    document.title = station.name + ' · ' + title
    host.hidden = false
    menu.hide()
  } catch (error) {
    console.error('Unable to start station', station.id, error)
    leave(true)
  }
}
