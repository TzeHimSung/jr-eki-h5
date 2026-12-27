import { element as el, icon } from '../core/icons.ts'
import { getLocale, t } from '../i18n/index.ts'
import type { CityId } from '../stations/registry.ts'
import { CITIES } from './cityGuides.ts'
import type { MapStop } from './guideStations.ts'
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
  mapStops: readonly MapStop[],
  onCity: (id: CityId, trigger: HTMLElement) => void,
  onStation: (stop: MapStop, trigger: HTMLElement) => void,
  onIslands: (expand: boolean) => void,
) {
  const menu = el('menu')
  const title = el<HTMLButtonElement>('guide-title')
  const legend = document.querySelector<HTMLElement>('.guide-key')!
  const stops = el('guide-stops')
  const islands = el<HTMLButtonElement>('map-okinawa')
  const [primary, secondary] = islands.querySelectorAll('span')
  const surface = el('map-surface')
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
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
  title.tabIndex = -1

  const pins = mapStops.map(stop => {
    const button = document.createElement('button')
    button.type = 'button'
    button.dataset.stop = stop.id
    button.className = (stop.status === 'enabled' ? 'guide-pin' : 'guide-pin locked') + ' is-hidden snap-hide'
    button.tabIndex = -1
    const hub = CITY_HUBS.find(h => h.id === stop.cityId)
    button.style.setProperty('--beacon', hub?.colorVar ?? '#c5d2e1')
    button.innerHTML = `<span class="pin-dot"></span><span class="pin-caption is-hidden snap-hide">
      <strong lang="ja">${stop.japanese}</strong><span lang="en">${stop.name.en}</span>
    </span>`
    button.onclick = () => onStation(stop, button)
    stops.append(button)
    const caption = button.querySelector<HTMLElement>('.pin-caption')!
    return { button, caption, point: stop.point }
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
    if (city) {
      title.classList.remove('is-hidden', 'snap-hide')
      title.tabIndex = 0
    } else {
      title.tabIndex = -1
      if (reducedMotion.matches) title.classList.add('snap-hide', 'is-hidden')
      else {
        title.classList.remove('snap-hide')
        title.classList.add('is-hidden')
      }
    }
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
      if (control === title && (drawerActive || !city)) continue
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
      const inBounds = x >= 13 && x <= w - 13 && y >= 13 && y <= h - 16
      const showPin = zoom >= 38 && f.scale >= .075 && inBounds
      if (showPin) {
        button.style.left = x + 'px'
        button.style.top = y + 'px'
        button.classList.remove('is-hidden', 'snap-hide')
        button.tabIndex = 0
        occupied.push({ x: x - 20, y: y - 20, width: 40, height: 40 })
        visible.push({ x, y, caption })
      } else {
        button.tabIndex = -1
        if (inBounds && !reducedMotion.matches && !button.classList.contains('is-hidden')) {
          button.style.left = x + 'px'
          button.style.top = y + 'px'
          button.classList.remove('snap-hide')
          button.classList.add('is-hidden')
        } else if (inBounds && !reducedMotion.matches && !button.classList.contains('snap-hide')) {
          button.style.left = x + 'px'
          button.style.top = y + 'px'
        } else {
          button.classList.add('snap-hide', 'is-hidden')
        }
      }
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
      if (!match) {
        if (reducedMotion.matches) caption.classList.add('snap-hide', 'is-hidden')
        else {
          caption.classList.remove('snap-hide')
          caption.classList.add('is-hidden')
        }
        continue
      }
      const [dx, dy] = match
      caption.style.left = dx + 22 + 'px'
      caption.style.top = dy + 22 + 'px'
      caption.style.textAlign = dx < 0 ? 'right' : dx > 0 ? 'left' : 'center'
      caption.classList.remove('is-hidden', 'snap-hide')
      occupied.push({ x: x + dx - width / 2, y: y + dy - height / 2, width, height })
    }
    return { city, occupied }
  }
  return { draw, renderLocale }
}
