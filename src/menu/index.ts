import './menu.css'
import { stations, type StationEntry } from '../stations/registry.ts'
import { element as el } from '../core/icons.ts'

const arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>'
const lock =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></svg>'

export function stationMenu(select: (station: StationEntry) => void) {
  const root = el('menu')
  const list = el('station-list')
  const loader = el('loader')
  const error = el('load-error')
  const progress = loader.querySelector('progress')!
  for (const station of stations) {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.station = station.id
    button.disabled = !station.enabled
    button.innerHTML = `
      <span class="station-text"><strong>${station.name}</strong><span lang="en">${station.english}</span></span>
      ${station.enabled ? '<span class="enter-icon">' + arrow + '</span>' : '<span class="unavailable">' + lock + '开发中</span>'}`
    if (station.enabled) button.onclick = () => select(station)
    list.append(button)
  }
  function report(value: number, message: string) {
    progress.value = value
    loader.querySelector('p')!.textContent = message
  }
  return {
    report,
    loading(station: StationEntry) {
      el('choose').hidden = true
      root.classList.add('loading')
      loader.hidden = false
      loader.querySelector('h2')!.textContent = station.name
      report(0.08, '正在加载车站…')
    },
    hide() {
      root.hidden = true
    },
    restore(failed: boolean) {
      root.hidden = false
      root.classList.remove('loading')
      loader.hidden = true
      el('choose').hidden = false
      error.hidden = !failed
      error.textContent = failed ? '加载失败，请检查网络和浏览器的 WebGL2 支持后重试。' : ''
      list.querySelector<HTMLButtonElement>('button:enabled')?.focus()
    },
  }
}
