import type { CityId } from '../stations/registry.ts'
import { svgElement, type Place, type RoadNumber } from './atlas.ts'
import { CITIES } from './cityGuides.ts'
import type { LabelSpace } from './cityGuide.ts'
import { CITY_HUBS, HOME_CITIES, type AtlasCity } from './japanMapData.ts'
import { project, type Frame } from './mapCamera.ts'

function intersects(taken: LabelSpace[], x: number, y: number, w: number, h: number) {
  return taken.some(r => x < r.x + r.width + 4 && x + w + 4 > r.x && y < r.y + r.height + 3 && y + h + 3 > r.y)
}

function rank(city: AtlasCity) {
  const i = HOME_CITIES.indexOf(city.id)
  return i < 0 ? HOME_CITIES.length : i
}

// Keep the large-city labels and their focus targets stable as more places appear.
export function drawArchipelago(
  svg: SVGSVGElement,
  select: (city: AtlasCity, trigger: SVGElement) => void,
  hover: (id: CityId) => void,
) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const details = svgElement('g', 'atlas-labels')
  details.setAttribute('aria-hidden', 'true')
  const layer = svgElement('g', 'map-cities')
  svg.append(details, layer)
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
    return { city, node, label, left, dy, hub, primary: HOME_CITIES.includes(city.id), shown: false }
  })
  const measured = new Map(cities.map(({ label }) => [label, label.getBBox()]))
  const extra = new Map<Place | RoadNumber, { node: SVGGElement; fading: boolean; timer?: number }>()

  return (f: Frame, zoom: number, focus: AtlasCity | undefined, taken: LabelSpace[],
          places: readonly Place[], refs: readonly RoadNumber[]) => {
    const w = f.width * f.scale, h = f.height * f.scale
    const size = Math.min(1.55, Math.max(0.8, h / 900))
    const scale = size / f.scale
    const pinObstacles = [...taken]
    for (const entry of cities) {
      const { city, node, label, left, dy, hub, primary } = entry
      const { x, y } = project(f, city)
      const inBounds = x > 8 && y > 7 && x < w - 8 && y < h - 7
      const insideFade = x > 42 && y > 24 && x < w - 42 && y < h - 24
      const eligible = city !== focus && (primary || zoom > 1.6) && inBounds
      const box = measured.get(label)!
      const width = box.width * size, height = box.height * size
      const r = (hub ? 16 : 8) * size
      // A padded hit target can overlap nearby pins (Kyoto and Osaka). The
      // visible circles must never land on another station's name.
      const dot = (hub ? 9 : 5) * size
      const dotBlocked = !hub && pinObstacles.some(b => x + dot > b.x && x - dot < b.x + b.width &&
        y + dot > b.y && y - dot < b.y + b.height)

      let shown = false
      if (eligible && !dotBlocked) {
        const direction = left ? -1 : 1
        // Near the edge try the other side, then above and below the pin.
        const candidates = [[direction, dy], [-direction, dy], [0, -31], [0, 32], [direction, 0], [-direction, 0]]
        for (const [side, offset] of candidates) {
          const tx = x + (side < 0 ? -width - r : side > 0 ? r : -width / 2)
          const ty = y - height / 2 + offset * size
          if (tx < 3 || tx + width > w - 3 || ty < 3 || ty + height > h - 3 ||
              intersects(taken, tx, ty, width, height)) continue
          node.setAttribute('transform', `translate(${city.x} ${city.y}) scale(${scale})`)
          label.setAttribute('transform', `translate(${(tx - x) / size - box.x} ${(ty - y) / size - box.y})`)
          const caption = { x: tx, y: ty, width, height }
          taken.push(caption, { x: x - r, y: y - r, width: r * 2, height: r * 2 })
          pinObstacles.push(caption, { x: x - dot, y: y - dot, width: dot * 2, height: dot * 2 })
          shown = true
          break
        }
      }

      if (shown) {
        node.classList.remove('is-hidden', 'snap-hide')
        node.setAttribute('tabindex', '0')
        node.removeAttribute('aria-hidden')
      } else {
        node.setAttribute('tabindex', '-1')
        node.setAttribute('aria-hidden', 'true')
        if (entry.shown && insideFade && !reducedMotion.matches) {
          // Keep anchored to the city while fading out during zoom.
          node.setAttribute('transform', `translate(${city.x} ${city.y}) scale(${scale})`)
          node.classList.remove('snap-hide')
          node.classList.add('is-hidden')
        } else if (!entry.shown && !node.classList.contains('snap-hide') && insideFade && !reducedMotion.matches) {
          node.setAttribute('transform', `translate(${city.x} ${city.y}) scale(${scale})`)
        } else {
          node.classList.add('snap-hide', 'is-hidden')
        }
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
        entry = { node: g, fading: false }
        extra.set(place, entry)
      } else if (entry.fading) {
        if (entry.timer) clearTimeout(entry.timer)
        entry.timer = undefined
        entry.fading = false
        entry.node.classList.remove('is-leaving')
      }
      entry.node.setAttribute('transform', `translate(${x} ${y}) scale(${1 / f.scale})`)
      visible.add(place)
      taken.push({ x: left - 15, y: top - 7, width: width + 30, height: height + 14 })
    }
    const usedNumbers = new Set<string>()
    for (const p of places) if (p[4] === 'city') add(p)
    for (const ref of refs) {
      if (usedNumbers.size >= Math.min(7, Math.ceil(w * h / 190000))) break
      if (usedNumbers.has(ref[2])) continue
      add(ref)
      if (visible.has(ref)) usedNumbers.add(ref[2])
    }
    for (const p of places) if (p[4] !== 'city') add(p)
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
      entry.node.setAttribute('transform', `translate(${x} ${y}) scale(${1 / f.scale})`)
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
}
