import { element as el, icon } from '../core/icons.ts'
import { getLocale, t } from '../i18n/index.ts'
import type { CityId, StationEntry } from '../stations/registry.ts'
import { CITIES, STOPS } from './cityGuides.ts'
import { CITY_HUBS, type AtlasCity } from './japanMapData.ts'
import { project, type Camera, type Frame, type Point } from './mapCamera.ts'

export interface LabelSpace { x: number; y: number; width: number; height: number }

function nearestCity(center: Point) {
  let closest: AtlasCity | undefined
  let distance = 1160
  for (const city of CITIES) {
    const d = Math.hypot(city.x - center.x, city.y - center.y)
    if (d < distance) {
      distance = d
      closest = city
    }
  }
  return closest
}

export function createCityGuide(
  stations: readonly StationEntry[],
  onCity: (id: CityId, trigger: HTMLElement) => void,
  onStation: (station: StationEntry, trigger: HTMLElement) => void,
  onIslands: (expand: boolean) => void,
) {
  const menu = el('menu')
  const title = el<HTMLButtonElement>('guide-title')
  const legend = document.querySelector<HTMLElement>('.guide-key')!
  const stops = el('guide-stops')
  const islands = el<HTMLButtonElement>('map-okinawa')
  const [primary, secondary] = islands.querySelectorAll('span')
  const surface = el('map-surface')
  const triggerBar = document.querySelector<HTMLElement>('.menu-trigger-bar')
  const drawerPanels = [...document.querySelectorAll<HTMLElement>('.deck-card, .deck-utility, #menu footer')]
  const staticControls = [
    title,
    islands,
    legend,
    ...document.querySelectorAll<HTMLElement>('.map-credit, .map-controls, .language-switch'),
  ]
  islands.insertAdjacentHTML('afterbegin', icon('southwest'))
  islands.onclick = () => onIslands(islands.getAttribute('aria-pressed') !== 'true')

  const pins = stations.map(station => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.stop = station.id
    button.className = station.enabled ? 'guide-pin' : 'guide-pin locked'
    button.style.setProperty('--beacon', CITY_HUBS.find(h => h.id === station.cityId)!.colorVar)
    button.innerHTML = `<span class="pin-dot"></span><span class="pin-caption">
      <strong lang="ja">${station.japanese}</strong><span lang="en">${station.name.en}</span>
    </span>`
    button.onclick = () => onStation(station, button)
    stops.append(button)
    const caption = button.querySelector<HTMLElement>('.pin-caption')!
    return { button, caption, point: STOPS[station.id] }
  })

  function renderLocale(expanded: boolean) {
    islands.setAttribute('aria-pressed', String(expanded))
    islands.setAttribute('aria-label', t(expanded ? 'resetMap' : 'showOkinawa'))
    islands.title = islands.getAttribute('aria-label')!
    primary.lang = expanded ? getLocale() : 'ja'
    primary.textContent = expanded ? t('mapBack') : '沖縄'
    secondary.hidden = expanded
  }

  function draw(f: Frame, view: Camera, expanded: boolean) {
    const w = f.width * f.scale, h = f.height * f.scale
    const zoom = view.zoom
    const city = zoom >= 38 ? nearestCity(view) : undefined
    const occupied: LabelSpace[] = []
    if (islands.getAttribute('aria-pressed') !== String(expanded)) renderLocale(expanded)
    islands.hidden = !expanded && zoom > 1.25
    legend.hidden = zoom < 2.4 || !islands.hidden
    title.hidden = !city
    if (title.dataset.guide !== city?.id) {
      if (city) {
        const hub = CITY_HUBS.find(h => h.id === city.id)
        title.dataset.guide = city.id
        title.innerHTML = `<strong lang="ja">${city.jp}</strong> <span lang="en">${city.en}</span>`
        title.style.setProperty('--beacon', hub?.colorVar ?? 'var(--rail-pulse-east)')
        title.disabled = !hub
        title.onclick = hub ? () => onCity(hub.id, title) : null
      } else delete title.dataset.guide
    }
    const mobile = window.innerWidth <= 960
    const drawerActive = !mobile && (menu.classList.contains('drawer-open') || menu.classList.contains('loading'))
    const controls = [
      ...staticControls,
      ...(!mobile ? (drawerActive ? drawerPanels : triggerBar ? [triggerBar] : []) : []),
    ]
    const area = surface.getBoundingClientRect()
    for (const control of controls) {
      if (control === title && drawerActive) continue
      const r = control.getBoundingClientRect()
      if (r.width && r.bottom > area.top && r.top < area.bottom) {
        occupied.push({ x: r.x - area.x, y: r.y - area.y, width: r.width, height: r.height })
      }
    }
    // Reserve every tap target before placing text. On a phone the two Tokyo
    // pins can be closer than the full width of a single English caption.
    const visible = []
    for (const { button, point, caption } of pins) {
      const { x, y } = project(f, point)
      button.hidden = zoom < 38 || f.scale < .075 || x < 13 || x > w - 13 || y < 13 || y > h - 16
      if (button.hidden) continue
      button.style.left = x + 'px'
      button.style.top = y + 'px'
      occupied.push({ x: x - 20, y: y - 20, width: 40, height: 40 })
      visible.push({ x, y, caption })
    }
    const width = mobile ? 99 : 118, height = mobile ? 38 : 46
    for (const { x, y, caption } of visible) {
      const outside = (x >= w / 2 ? 1 : -1) * (22 + width / 2)
      const vertical = 23 + height / 2
      const positions = [[outside, 0], [-outside, 0], [0, -vertical], [0, vertical]]
      const match = positions.find(([dx, dy]) => {
        const l = x + dx - width / 2, t = y + dy - height / 2
        return l >= 3 && l + width <= w - 3 && t >= 3 && t + height <= h - 3 &&
          !occupied.some(r => l < r.x + r.width && l + width > r.x && t < r.y + r.height && t + height > r.y)
      })
      caption.hidden = !match
      if (!match) continue
      const [dx, dy] = match
      caption.style.left = dx + 22 + 'px'
      caption.style.top = dy + 22 + 'px'
      caption.style.textAlign = dx < 0 ? 'right' : dx > 0 ? 'left' : 'center'
      occupied.push({ x: x + dx - width / 2, y: y + dy - height / 2, width, height })
    }
    return { city, occupied }
  }
  return { draw, renderLocale }
}
