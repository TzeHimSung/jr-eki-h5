import type { CityId } from '../stations/registry.ts'
import { svgElement, type Place, type RoadNumber } from './atlas.ts'
import { CITIES } from './cityGuides.ts'
import type { LabelSpace } from './cityGuide.ts'
import { CITY_HUBS, HOME_CITIES, type AtlasCity } from './japanMapData.ts'
import { project, type Frame, type Size } from './mapCamera.ts'

function intersects(taken: LabelSpace[], x: number, y: number, w: number, h: number) {
  return taken.some(r => x < r.x + r.width + 4 && x + w + 4 > r.x && y < r.y + r.height + 3 && y + h + 3 > r.y)
}

function rank(city: AtlasCity) {
  const i = HOME_CITIES.indexOf(city.id)
  return i < 0 ? HOME_CITIES.length : i
}

// Keep the large-city labels and their focus targets stable as more places appear.
// Rendered in a fixed-pixel SVG (viewBox="0 0 width height") so zooming only
// translates nodes at constant scale, avoiding per-frame SVG text reshaping.
export function drawArchipelago(
  labelSvg: SVGSVGElement,
  select: (city: AtlasCity, trigger: SVGElement) => void,
  hover: (id: CityId) => void,
) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const details = svgElement('g', 'atlas-labels')
  details.setAttribute('aria-hidden', 'true')
  const layer = svgElement('g', 'map-cities')
  labelSvg.append(details, layer)

  const cities = [...CITIES].sort((a, b) => rank(a) - rank(b)).map(city => {
    const hub = CITY_HUBS.find(h => h.id === city.id)
    const node = svgElement('g', hub ? 'city-node' : 'future-city')
    node.dataset.city = city.id
    node.setAttribute('role', 'button')
    node.setAttribute('tabindex', '-1')
    node.setAttribute('aria-hidden', 'true')
    node.setAttribute('aria-label', city.jp + ' ' + city.en)
    node.classList.add('is-hidden', 'snap-hide')
    if (hub) {
      node.style.color = hub.colorVar
      node.onfocus = () => hover(hub.id)
      node.onmouseenter = event => { if (!event.buttons) hover(hub.id) }
    }
    node.innerHTML = (hub
      ? '<circle r="18" fill="transparent"/><circle r="10" class="pulse-ring"/><circle r="9" class="city-rim"/><circle r="4" class="city-core"/>'
      : '<circle r="5" class="future-ring"/><circle r="2" class="future-dot"/>') +
      `<text class="city-caption" lang="ja">${city.jp} <tspan lang="en" x="0" dy="${hub ? 16 : 13}">${city.en}</tspan></text>`
    layer.append(node)
    node.onclick = () => select(city, node)
    node.onkeydown = event => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      if (!event.repeat) select(city, node)
    }
    const label = node.querySelector('text')!
    const left = ['osaka', 'kanazawa', 'hiroshima', 'kyoto'].includes(city.id)
    const dy = city.id === 'osaka' || city.id === 'nagoya' ? 16 : left ? -18 : 0
    return {
      city,
      node,
      label,
      left,
      dy,
      hub,
      primary: HOME_CITIES.includes(city.id),
      shown: false,
      fading: false,
      snapped: true,
      fadeTimer: 0,
      nodeTf: '',
      labelTf: '',
    }
  })

  const measured = new Map(cities.map(({ label }) => [label, label.getBBox()]))
  const extra = new Map<Place | RoadNumber, { node: SVGGElement; fading: boolean; timer?: number; tf: string }>()
  let viewW = 0
  let viewH = 0

  function resize(size: Size) {
    if (!size.width || !size.height) return
    if (size.width === viewW && size.height === viewH) return
    viewW = size.width
    viewH = size.height
    labelSvg.setAttribute('viewBox', `0 0 ${viewW} ${viewH}`)
  }

  function clearCityFade(entry: (typeof cities)[number]) {
    if (entry.fadeTimer) {
      clearTimeout(entry.fadeTimer)
      entry.fadeTimer = 0
    }
    entry.fading = false
  }

  function draw(
    f: Frame,
    zoom: number,
    focus: AtlasCity | undefined,
    taken: LabelSpace[],
    places: readonly Place[],
    refs: readonly RoadNumber[],
  ) {
    const w = f.width * f.scale, h = f.height * f.scale
    if (Math.abs(w - viewW) > 0.01 || Math.abs(h - viewH) > 0.01) resize({ width: w, height: h })
    const size = Math.min(1.55, Math.max(0.8, h / 900))
    const pinsActive = zoom >= 38 && f.scale >= 0.075
    const pinObstacles = [...taken]

    for (let i = 0; i < cities.length; i++) {
      const entry = cities[i]
      const { city, node, label, left, dy, hub, primary } = entry
      const { x, y } = project(f, city)
      const inBounds = x > 8 && y > 7 && x < w - 8 && y < h - 7
      const insideFade = x > 42 && y > 24 && x < w - 42 && y < h - 24
      // Once station pins take over (zoom >= 38), hide all city dots so every
      // city dot morphs seamlessly in place into its core station pin with zero
      // double markers on neighbouring cities.
      const eligible = !pinsActive && city !== focus && (primary || zoom > 1.6) && inBounds

      let shown = false
      if (eligible) {
        const box = measured.get(label)!
        const width = box.width * size, height = box.height * size
        const r = (hub ? 16 : 8) * size
        // A padded hit target can overlap nearby pins (Kyoto and Osaka). The
        // visible circles must never land on another station's name.
        const dot = (hub ? 9 : 5) * size
        const dotBlocked = !hub && pinObstacles.some(b => x + dot > b.x && x - dot < b.x + b.width &&
          y + dot > b.y && y - dot < b.y + b.height)
        if (!dotBlocked) {
          const direction = left ? -1 : 1
          // Near the edge try the other side, then above and below the pin.
          const candidates = [[direction, dy], [-direction, dy], [0, -31], [0, 32], [direction, 0], [-direction, 0]]
          for (let c = 0; c < candidates.length; c++) {
            const [side, offset] = candidates[c]
            const tx = x + (side < 0 ? -width - r : side > 0 ? r : -width / 2)
            const ty = y - height / 2 + offset * size
            if (tx < 3 || tx + width > w - 3 || ty < 3 || ty + height > h - 3 ||
                intersects(taken, tx, ty, width, height)) continue
            const nextNodeTf = `translate(${x} ${y}) scale(${size})`
            if (entry.nodeTf !== nextNodeTf) {
              entry.nodeTf = nextNodeTf
              node.setAttribute('transform', nextNodeTf)
            }
            const nextLabelTf = `translate(${(tx - x) / size - box.x} ${(ty - y) / size - box.y})`
            if (entry.labelTf !== nextLabelTf) {
              entry.labelTf = nextLabelTf
              label.setAttribute('transform', nextLabelTf)
            }
            const caption = { x: tx, y: ty, width, height }
            taken.push(caption, { x: x - r, y: y - r, width: r * 2, height: r * 2 })
            pinObstacles.push(caption, { x: x - dot, y: y - dot, width: dot * 2, height: dot * 2 })
            shown = true
            break
          }
        }
      }

      if (shown) {
        clearCityFade(entry)
        if (!entry.shown || entry.snapped) {
          node.classList.remove('is-hidden', 'snap-hide')
          node.setAttribute('tabindex', '0')
          node.removeAttribute('aria-hidden')
          entry.snapped = false
        }
      } else if (entry.shown && insideFade && !reducedMotion.matches) {
        // Keep anchored to the city while fading out during zoom.
        clearCityFade(entry)
        const nextNodeTf = `translate(${x} ${y}) scale(${size})`
        if (entry.nodeTf !== nextNodeTf) {
          entry.nodeTf = nextNodeTf
          node.setAttribute('transform', nextNodeTf)
        }
        node.setAttribute('tabindex', '-1')
        node.setAttribute('aria-hidden', 'true')
        node.classList.remove('snap-hide')
        node.classList.add('is-hidden')
        entry.fading = true
        entry.snapped = false
        entry.fadeTimer = window.setTimeout(() => {
          entry.fadeTimer = 0
          if (!entry.fading) return
          entry.fading = false
          entry.snapped = true
          node.classList.add('snap-hide')
        }, 200)
      } else if (entry.fading && insideFade && !reducedMotion.matches) {
        const nextNodeTf = `translate(${x} ${y}) scale(${size})`
        if (entry.nodeTf !== nextNodeTf) {
          entry.nodeTf = nextNodeTf
          node.setAttribute('transform', nextNodeTf)
        }
      } else if (!entry.snapped) {
        clearCityFade(entry)
        node.setAttribute('tabindex', '-1')
        node.setAttribute('aria-hidden', 'true')
        node.classList.add('snap-hide', 'is-hidden')
        entry.snapped = true
      }
      entry.shown = shown
    }

    const visible = new Set<Place | RoadNumber>()
    const capacity = Math.min(32, Math.ceil(w * h / 48000))
    function add(place: Place | RoadNumber) {
      const [x, y, jp, en, kind] = place
      const road = !kind
      if (!road && visible.size >= capacity) return
      const label = project(f, { x, y })
      const width = road ? 14 + jp.length * 7 : Math.max(jp.length * 14, en ? en.length * 7.6 : 0)
      const height = road ? 19 : 31
      const left = label.x - width / 2, top = label.y - height / 2
      if (left < 8 || top < 6 || left + width > w - 8 || top + height > h - 6 ||
          intersects(taken, left, top, width, height)) return
      let entry = extra.get(place)
      if (!entry) {
        const g = svgElement('g', road ? 'road-shield' : 'atlas-place')
        if (road) {
          const badge = svgElement('rect', /^[A-Z]/.test(jp) ? 'motor-number' : 'route-number')
          badge.setAttribute('x', String(-width / 2))
          badge.setAttribute('y', '-9')
          badge.setAttribute('width', String(width))
          badge.setAttribute('height', '18')
          badge.setAttribute('rx', '4')
          g.append(badge)
        }
        const name = svgElement('text', kind ?? 'number')
        name.setAttribute('lang', 'ja')
        name.setAttribute('y', road ? '4' : '-1')
        name.textContent = jp
        if (en) {
          const alt = svgElement('tspan', 'town-en')
          alt.setAttribute('lang', 'en')
          alt.setAttribute('x', '0')
          alt.setAttribute('dy', '14')
          alt.textContent = en
          name.append(alt)
        }
        g.append(name)
        details.append(g)
        entry = { node: g, fading: false, tf: '' }
        extra.set(place, entry)
      } else if (entry.fading) {
        if (entry.timer) clearTimeout(entry.timer)
        entry.timer = undefined
        entry.fading = false
        entry.node.classList.remove('is-leaving')
      }
      const nextTf = `translate(${label.x} ${label.y})`
      if (entry.tf !== nextTf) {
        entry.tf = nextTf
        entry.node.setAttribute('transform', nextTf)
      }
      visible.add(place)
      taken.push({ x: left - 15, y: top - 7, width: width + 30, height: height + 14 })
    }

    const usedNumbers = new Set<string>()
    for (let i = 0; i < places.length; i++) if (places[i][4] === 'city') add(places[i])
    const maxRefs = Math.min(7, Math.ceil(w * h / 190000))
    for (let i = 0; i < refs.length; i++) {
      if (usedNumbers.size >= maxRefs) break
      const ref = refs[i]
      if (usedNumbers.has(ref[2])) continue
      add(ref)
      if (visible.has(ref)) usedNumbers.add(ref[2])
    }
    for (let i = 0; i < places.length; i++) if (places[i][4] !== 'city') add(places[i])

    for (const [place, entry] of extra) {
      if (visible.has(place)) continue
      const [x, y] = place
      const p = project(f, { x, y })
      const inside = p.x > 16 && p.x < w - 16 && p.y > 12 && p.y < h - 12
      if (!inside || reducedMotion.matches) {
        if (entry.timer) clearTimeout(entry.timer)
        entry.node.remove()
        extra.delete(place)
        continue
      }
      // Keep fading label pinned to its geographic point while zooming.
      const nextTf = `translate(${p.x} ${p.y})`
      if (entry.tf !== nextTf) {
        entry.tf = nextTf
        entry.node.setAttribute('transform', nextTf)
      }
      if (!entry.fading) {
        entry.fading = true
        entry.node.classList.add('is-leaving')
        const remove = () => {
          if (!entry.fading) return
          if (entry.timer) clearTimeout(entry.timer)
          entry.node.remove()
          extra.delete(place)
        }
        entry.node.addEventListener('transitionend', remove, { once: true })
        entry.timer = window.setTimeout(remove, 220)
      }
    }
  }

  function suspend() {
    for (let i = 0; i < cities.length; i++) clearCityFade(cities[i])
    for (const [place, entry] of extra) {
      if (entry.timer) clearTimeout(entry.timer)
      if (entry.fading) {
        entry.node.remove()
        extra.delete(place)
      }
    }
  }

  return { draw, resize, suspend }
}
