import { element as el } from '../core/icons.ts'
import type { CityId, StationEntry } from '../stations/registry.ts'
import { CITY_GUIDES, SHEET } from './cityGuides.ts'
import { cityById } from './japanMapData.ts'
import { project, type Frame } from './mapCamera.ts'

export function createCityGuide(
  stations: readonly StationEntry[],
  onCity: (id: CityId) => void,
  onStation: (station: StationEntry, trigger: HTMLElement) => void,
) {
  const layer = el('city-guide')
  const sheet = el<HTMLImageElement>('guide-sheet')
  const title = el('guide-title')
  const landmarks = el('guide-landmarks')
  const key = layer.querySelector<HTMLElement>('.guide-key')!
  const stops = el('guide-stops')
  sheet.width = SHEET.width
  sheet.height = SHEET.height

  function populate(city: CityId) {
    const hub = cityById(city)
    const guide = CITY_GUIDES[city]
    layer.dataset.cityGuide = city
    layer.style.setProperty('--beacon', hub.colorVar)
    sheet.src = `./shared/maps/${city}.svg`
    title.innerHTML = `<strong lang="ja">${hub.jp}</strong> <span lang="en">${hub.name.en}</span>`
    title.onclick = () => onCity(city)
    key.innerHTML = guide.lines.map(line => `<span>${line}</span>`).join('')
    landmarks.replaceChildren(...guide.labels.map(({ name }) => {
      const label = document.createElement('span')
      label.textContent = name
      return label
    }))
    stops.replaceChildren(...stations.filter(s => s.cityId === city).map(station => {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.stop = station.id
      button.className = station.enabled ? 'guide-pin' : 'guide-pin locked'
      button.innerHTML = `<span class="pin-dot"></span><span class="pin-caption">
        <strong lang="ja">${station.japanese}</strong><span lang="en">${station.name.en}</span>
      </span>`
      button.onclick = () => onStation(station, button)
      return button
    }))
  }

  function draw(city: CityId, f: Frame) {
    if (layer.dataset.cityGuide !== city) populate(city)
    sheet.style.transform = `scale(${f.scale}) translate(${-f.x}px, ${-f.y}px)`
    const data = CITY_GUIDES[city]
    const w = f.width * f.scale, h = f.height * f.scale
    const taken = [
      { x: 0, y: 0, width: 178, height: 80 },
      { x: w - 200, y: 0, width: 200, height: 80 },
      { x: w - 82, y: h - 214, width: 82, height: 214 },
    ]
    const intersects = (x: number, y: number, width: number, height: number) =>
      taken.some(r => r.x < x + width && x < r.x + r.width && r.y < y + height && y < r.y + r.height)

    for (const pin of stops.querySelectorAll<HTMLElement>('[data-stop]')) {
      const { x, y } = project(f, data.stations[pin.dataset.stop!])
      pin.hidden = x < 10 || x > w - 10 || y < 12 || y > h - 16
      if (pin.hidden) continue
      pin.style.left = x + 'px'
      pin.style.top = y + 'px'
      const left = x > w - 158
      pin.classList.toggle('pin-left', left)
      taken.push({ x: left ? x - 150 : x - 22, y: y - 32, width: 172, height: 66 })
    }

    // Landmarks yield to selectable stops, the legend, and higher-priority names.
    data.labels.forEach((p, i) => {
      const label = landmarks.children[i] as HTMLElement
      const { x, y } = project(f, p)
      const width = p.name.length * 17 + 16
      label.hidden = x < width / 2 || x > w - width / 2 || y < 22 || y > h - 62 ||
        intersects(x - width / 2, y - 14, width, 28)
      if (!label.hidden) {
        label.style.left = x + 'px'
        label.style.top = y + 'px'
        taken.push({ x: x - width / 2, y: y - 14, width, height: 28 })
      }
    })
  }

  return { layer, draw }
}
