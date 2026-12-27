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
    return {
      button,
      caption,
      point: stop.point,
      state: 'hidden' as 'hidden' | 'fading' | 'visible',
      captionShown: false,
      fadeTimer: 0,
      tf: '',
      captionPos: '',
    }
  })

  let activePins = 0
  let hudDirty = true
  let hudOccupied: LabelSpace[] = []
  let lastMobile = false
  let lastDrawerActive = false
  let lastIslandsHidden: boolean | undefined
  let lastLegendHidden: boolean | undefined
  let lastTitleShown = false
  let lastTitleId: string | undefined

  function invalidateHud() {
    hudDirty = true
  }

  function clearPinTimer(pin: (typeof pins)[number]) {
    if (pin.fadeTimer) {
      clearTimeout(pin.fadeTimer)
      pin.fadeTimer = 0
    }
  }

  function setPinState(pin: (typeof pins)[number], next: 'hidden' | 'fading' | 'visible') {
    if (pin.state === next) return
    const wasActive = pin.state !== 'hidden'
    const isActive = next !== 'hidden'
    if (wasActive !== isActive) activePins += isActive ? 1 : -1
    pin.state = next
  }

  function renderLocale(expanded: boolean) {
    islands.setAttribute('aria-pressed', String(expanded))
    islands.setAttribute('aria-label', t(expanded ? 'resetMap' : 'showOkinawa'))
    islands.title = islands.getAttribute('aria-label')!
    primary.lang = expanded ? getLocale() : 'ja'
    primary.textContent = expanded ? t('mapBack') : '沖縄'
    secondary.hidden = expanded
    hudDirty = true
  }

  function measureHud(mobile: boolean, drawerActive: boolean, hasCity: boolean) {
    const controls = [
      ...staticControls,
      ...(!mobile ? (drawerActive ? drawerPanels : triggerBar ? [triggerBar] : []) : []),
    ]
    const area = surface.getBoundingClientRect()
    const boxes: LabelSpace[] = []
    for (let i = 0; i < controls.length; i++) {
      const control = controls[i]
      if (control === title && (drawerActive || !hasCity)) continue
      const r = control.getBoundingClientRect()
      if (r.width && r.bottom > area.top && r.top < area.bottom) {
        boxes.push({ x: r.x - area.x, y: r.y - area.y, width: r.width, height: r.height })
      }
    }
    hudOccupied = boxes
    hudDirty = false
  }

  function draw(f: Frame, view: Camera, expanded: boolean) {
    const w = f.width * f.scale, h = f.height * f.scale
    const zoom = view.zoom
    const city = zoom >= 38 ? nearestCity(view) : undefined
    if (islands.getAttribute('aria-pressed') !== String(expanded)) renderLocale(expanded)

    const nextIslandsHidden = !expanded && zoom > 1.25
    if (nextIslandsHidden !== lastIslandsHidden) {
      lastIslandsHidden = nextIslandsHidden
      islands.hidden = nextIslandsHidden
      hudDirty = true
    }
    const nextLegendHidden = zoom < 2.4 || !nextIslandsHidden
    if (nextLegendHidden !== lastLegendHidden) {
      lastLegendHidden = nextLegendHidden
      legend.hidden = nextLegendHidden
      hudDirty = true
    }

    const nextTitleShown = Boolean(city)
    if (nextTitleShown !== lastTitleShown) {
      lastTitleShown = nextTitleShown
      hudDirty = true
      if (nextTitleShown) {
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
    }
    if (city?.id !== lastTitleId) {
      lastTitleId = city?.id
      hudDirty = true
      if (city) {
        const hub = CITY_HUBS.find(h => h.id === city.id)
        title.dataset.guide = city.id
        title.innerHTML = `<strong lang="ja">${city.jp}</strong> <span lang="en">${city.en}</span>`
        title.style.setProperty('--beacon', hub?.colorVar ?? 'var(--rail-pulse-east)')
        title.disabled = !hub
        title.onclick = hub ? () => onCity(hub.id, title) : null
      } else {
        delete title.dataset.guide
      }
    }

    const mobile = window.innerWidth <= 960
    const drawerActive = !mobile && (menu.classList.contains('drawer-open') || menu.classList.contains('loading'))
    if (mobile !== lastMobile || drawerActive !== lastDrawerActive) {
      lastMobile = mobile
      lastDrawerActive = drawerActive
      hudDirty = true
    }
    if (hudDirty) measureHud(mobile, drawerActive, nextTitleShown)

    const occupied: LabelSpace[] = hudOccupied.slice()
    const allowPins = zoom >= 38 && f.scale >= 0.075
    if (!allowPins && activePins === 0) return { city, occupied }

    // Reserve every tap target before placing text. On a phone the two Tokyo
    // pins can be closer than the full width of a single English caption.
    const visible: { x: number; y: number; pin: (typeof pins)[number] }[] = []
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i]
      const { button, point } = pin
      const { x, y } = project(f, point)
      const inBounds = x >= 13 && x <= w - 13 && y >= 13 && y <= h - 16
      const showPin = allowPins && inBounds
      if (showPin) {
        clearPinTimer(pin)
        const tf = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
        if (pin.tf !== tf) {
          pin.tf = tf
          button.style.transform = tf
        }
        if (pin.state !== 'visible') {
          button.classList.remove('is-hidden', 'snap-hide')
          button.tabIndex = 0
          setPinState(pin, 'visible')
        }
        occupied.push({ x: x - 20, y: y - 20, width: 40, height: 40 })
        visible.push({ x, y, pin })
      } else if (pin.state === 'visible' && inBounds && !reducedMotion.matches) {
        clearPinTimer(pin)
        const tf = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
        if (pin.tf !== tf) {
          pin.tf = tf
          button.style.transform = tf
        }
        button.tabIndex = -1
        button.classList.remove('snap-hide')
        button.classList.add('is-hidden')
        setPinState(pin, 'fading')
        pin.fadeTimer = window.setTimeout(() => {
          pin.fadeTimer = 0
          if (pin.state !== 'fading') return
          button.classList.add('snap-hide')
          setPinState(pin, 'hidden')
        }, 200)
      } else if (pin.state === 'fading' && inBounds && !reducedMotion.matches) {
        const tf = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`
        if (pin.tf !== tf) {
          pin.tf = tf
          button.style.transform = tf
        }
      } else if (pin.state !== 'hidden') {
        clearPinTimer(pin)
        button.tabIndex = -1
        button.classList.add('snap-hide', 'is-hidden')
        setPinState(pin, 'hidden')
      }
    }

    if (visible.length === 0) return { city, occupied }
    const width = mobile ? 99 : 118, height = mobile ? 38 : 46
    for (let i = 0; i < visible.length; i++) {
      const { x, y, pin } = visible[i]
      const { caption } = pin
      const outside = (x >= w / 2 ? 1 : -1) * (22 + width / 2)
      const vertical = 23 + height / 2
      const positions = [[outside, 0], [-outside, 0], [0, -vertical], [0, vertical]]
      const match = positions.find(([dx, dy]) => {
        const l = x + dx - width / 2, t = y + dy - height / 2
        return l >= 3 && l + width <= w - 3 && t >= 3 && t + height <= h - 3 &&
          !occupied.some(r => l < r.x + r.width && l + width > r.x && t < r.y + r.height && t + height > r.y)
      })
      if (!match) {
        if (pin.captionShown) {
          pin.captionShown = false
          if (reducedMotion.matches) caption.classList.add('snap-hide', 'is-hidden')
          else {
            caption.classList.remove('snap-hide')
            caption.classList.add('is-hidden')
          }
        }
        continue
      }
      const [dx, dy] = match
      const align = dx < 0 ? 'right' : dx > 0 ? 'left' : 'center'
      const posKey = `${dx},${dy},${align}`
      if (pin.captionPos !== posKey) {
        pin.captionPos = posKey
        caption.style.left = dx + 22 + 'px'
        caption.style.top = dy + 22 + 'px'
        caption.style.textAlign = align
      }
      if (!pin.captionShown) {
        pin.captionShown = true
        caption.classList.remove('is-hidden', 'snap-hide')
      }
      occupied.push({ x: x + dx - width / 2, y: y + dy - height / 2, width, height })
    }
    return { city, occupied }
  }

  function suspend() {
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i]
      clearPinTimer(pin)
      if (pin.state === 'fading') {
        pin.button.classList.add('snap-hide', 'is-hidden')
        setPinState(pin, 'hidden')
      }
    }
  }

  return { draw, renderLocale, invalidateHud, suspend }
}
