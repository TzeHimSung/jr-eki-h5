import type { CityId } from '../stations/registry.ts'
import {
  CITY_HUBS, FUTURE_CITIES, GRATICULE_LABELS, JAPAN_MAIN_ISLANDS,
  JAPAN_OKINAWA_ISLANDS, SHINKANSEN_CORRIDORS,
} from './japanMapData.ts'
import type { Frame } from './mapCamera.ts'

function corridors() {
  return SHINKANSEN_CORRIDORS.map((c) => {
    const base = c.hero ? 'rail-hero' : c.dashed ? 'rail-dashed' : ''
    const pulse = (path: string, motion: string, color: string) =>
      `<path d="${path}" class="rail-pulse ${motion}" style="stroke:${color}"/>`
    return `<path d="${c.d}" class="rail-base ${base}"/>` +
      (c.dashed ? '' : pulse(c.d, c.pulseClass, c.colorVar)) +
      (c.reverseD ? pulse(c.reverseD, 'shinkansen-pulse-rev', 'var(--rail-pulse-east)') : '')
  }).join('')
}

export function drawArchipelago(
  svg: SVGSVGElement,
  select: (id: CityId) => void,
  hover: (id: CityId) => void,
) {
  const cities = [...CITY_HUBS, ...FUTURE_CITIES]
  const islands = (paths: readonly string[]) => paths.map(d => `<path d="${d}" class="map-land"/>`).join('')
  svg.innerHTML = `
    <defs>
      <pattern id="jp-grid" width="46" height="46" patternUnits="userSpaceOnUse">
        <path d="M46 0H0V46" fill="none" class="map-grid-line"/>
      </pattern>
    </defs>
    <g aria-hidden="true">
      <rect x="-2000" y="-2000" width="5000" height="5000" fill="url(#jp-grid)"/>
      <g class="map-graticule">${GRATICULE_LABELS.map(p => `<text x="${p.x}" y="${p.y}">${p.text}</text>`).join('')}</g>
      ${islands(JAPAN_MAIN_ISLANDS)}
      <g class="map-okinawa">
        <rect x="646" y="548" width="186" height="162" rx="8" class="map-inset-box"/>
        <g transform="translate(612, 412)">${islands(JAPAN_OKINAWA_ISLANDS)}</g>
        <text text-anchor="middle" class="map-inset-label">沖縄 Okinawa</text>
      </g>
      <g class="map-corridors">${corridors()}</g>
    </g>
    ${cities.map(city => {
      const active = 'colorVar' in city
      const anchor = city.anchor ?? 'start'
      const dx = active ? (anchor === 'end' ? -18 : 18) : city.dx
      const dy = active ? (anchor === 'end' ? 21 : -7) : city.dy
      const attributes = active
        ? `class="city-node" role="button" tabindex="0" data-city="${city.id}" style="color:${city.colorVar}" aria-label="${city.jp} ${city.name.en}"`
        : 'class="future-city"'
      return `<g ${attributes}>
        ${active
          ? '<circle r="20" fill="transparent"/><circle r="10" class="pulse-ring"/><circle r="9" class="city-rim"/><circle r="4" class="city-core"/>'
          : '<circle r="4" class="future-ring"/><circle r="1.8" class="future-dot"/>'}
        <text class="city-caption" x="${dx}" y="${dy}" text-anchor="${anchor}" lang="ja">${city.jp} <tspan lang="en" x="${dx}" dy="${active ? 16 : 13}">${city.name.en}</tspan></text>
      </g>`
    }).join('')}`

  const nodes = [...svg.querySelectorAll<SVGGElement>('.city-node, .future-city')]
  const inset = svg.querySelector('.map-inset-label')!
  const captions = nodes.map(node => node.querySelector<SVGTextElement>('.city-caption')!)
  const boxes = captions.map(label => label.getBBox())
  for (const hub of CITY_HUBS) {
    const node = svg.querySelector<SVGGElement>(`[data-city="${hub.id}"]`)!
    node.onclick = () => select(hub.id)
    node.onfocus = () => hover(hub.id)
    node.onmouseenter = (event) => { if (!event.buttons) hover(hub.id) }
    node.onkeydown = (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return
      event.preventDefault()
      if (!event.repeat) select(hub.id)
    }
  }

  return (f: Frame) => {
    svg.setAttribute('viewBox', `${f.x} ${f.y} ${f.width} ${f.height}`)
    // Size labels in screen space, independently of the zoomable coastline.
    const labelScale = Math.min(1.55, Math.max(0.8, svg.clientHeight / 900)) / f.scale
    inset.setAttribute('transform', `translate(739 696) scale(${labelScale})`)
    const taken: { x: number; y: number; right: number; bottom: number }[] = []
    nodes.forEach((node, i) => {
      const { x, y } = cities[i]
      node.setAttribute('transform', `translate(${x} ${y}) scale(${labelScale})`)
      // On short landscape screens the islands shrink more than their labels.
      // Give the selectable cities first choice, then move secondary labels apart.
      const box = boxes[i]
      const left = x / labelScale + box.x
      const top = y / labelScale + box.y
      const opposite = (cities[i].anchor === 'end' ? 1 : -1) * (box.width + 18)
      const candidates = [[0, 0], [0, -12], [-14, 0], [0, 12], [0, -24], [0, 24],
        [opposite, 0], [opposite, -12], [opposite, 12], [0, -36], [0, 36]]
      const [dx, dy] = candidates.find(([u, v]) => !taken.some(r =>
        left + u < r.right + 2 && left + u + box.width + 2 > r.x &&
        top + v < r.bottom + 3 && top + v + box.height + 3 > r.y,
      )) ?? [0, 0]
      captions[i].setAttribute('transform', `translate(${dx} ${dy})`)
      taken.push({ x: left + dx, y: top + dy, right: left + dx + box.width, bottom: top + dy + box.height })
    })
  }
}
