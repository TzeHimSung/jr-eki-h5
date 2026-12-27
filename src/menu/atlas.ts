import { TILE } from './cityGuides.ts'
import type { Frame } from './mapCamera.ts'

export type Place = readonly [number, number, string, string, 'city' | 'town' | 'village']
export type RoadNumber = readonly [number, number, string]
const layers = ['land', 'park', 'river', 'water', 'block', 'road', 'trunk', 'motorway', 'rail', 'jr', 'shinkansen'] as const
type Sheet = Partial<Record<typeof layers[number], string>> & {
  tiles?: string[]
  places?: Place[]
  refs?: RoadNumber[]
}

export function svgElement<K extends keyof SVGElementTagNameMap>(tag: K, group: string) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag)
  element.setAttribute('class', group)
  return element
}

// Each gzip file is a local bundle of plain paths and labels. Neither markup
// from the source nor scripts are inserted into the document.
async function loadSheet(key: string, signal: AbortSignal): Promise<Sheet> {
  const source = await fetch(`./shared/maps/atlas/${key}.bin`, { signal })
  if (!source.ok || !source.body) throw Error(`Atlas ${key}: ${source.status}`)
  return new Response(source.body.pipeThrough(new DecompressionStream('gzip'))).json()
}

async function fetchWithRetry(key: string, signal: AbortSignal): Promise<Sheet> {
  try {
    return await loadSheet(key, signal)
  } catch {
    signal.throwIfAborted()
    // A stationary camera must also recover, without reviving an obsolete view.
    await new Promise<void>(resolve => {
      const timer = setTimeout(resolve, 500)
      signal.addEventListener('abort', () => {
        clearTimeout(timer)
        resolve()
      }, { once: true })
    })
    signal.throwIfAborted()
    return loadSheet(key, signal)
  }
}

export function visibleTiles(f: Frame, keys: ReadonlySet<string>) {
  const result: string[] = []
  for (let x = Math.floor(f.x / TILE); x <= Math.floor((f.x + f.width) / TILE); x++) {
    for (let y = Math.floor(f.y / TILE); y <= Math.floor((f.y + f.height) / TILE); y++) {
      if (keys.has(`${x}-${y}`)) result.push(`${x}-${y}`)
    }
  }
  return result
}

function drawSheet(data: Sheet, key: string) {
  const national = key === 'japan', regional = key === 'overview'
  const group = svgElement('g', national ? 'national' : regional ? 'regional' : 'atlas-tile')
  group.dataset.sheet = key
  if (!national) {
    const sea = svgElement('rect', 'ocean')
    const [x, y] = regional ? [-32, -32] : key.split('-').map(Number)
    const size = regional ? TILE * 128 : TILE
    sea.setAttribute('x', String(x * TILE))
    sea.setAttribute('y', String(y * TILE))
    sea.setAttribute('width', String(size))
    sea.setAttribute('height', String(size))
    group.append(sea)
  }
  for (const name of layers) {
    const path = data[name]
    if (!path) continue
    const node = svgElement('path', name)
    node.setAttribute('d', path)
    group.append(node)
  }
  return group
}

export function createAtlas(svg: SVGSVGElement, refresh: () => void) {
  const sheets = svgElement('g', 'atlas')
  sheets.setAttribute('aria-hidden', 'true')
  svg.append(sheets)
  const pending = new Map<string, AbortController>()
  const cache = new Map<string, { group: SVGGElement; refs?: RoadNumber[]; places?: Place[] }>()
  const retryAfter = new Map<string, number>()
  const tiles = new Set<string>()
  let needed = new Set<string>()

  function load(key: string) {
    if (cache.has(key) || pending.has(key) || performance.now() < (retryAfter.get(key) ?? 0)) return
    const controller = new AbortController()
    pending.set(key, controller)
    fetchWithRetry(key, controller.signal).then(data => {
      if (controller.signal.aborted || !needed.has(key)) return
      if (data.tiles) for (const id of data.tiles) tiles.add(id)
      cache.set(key, { group: drawSheet(data, key), refs: data.refs, places: data.places })
      retryAfter.delete(key)
      refresh()
    }).catch(error => {
      if (controller.signal.aborted) return
      retryAfter.set(key, performance.now() + 5000)
      console.warn('Keeping the previous map layer', error)
    }).finally(() => {
      if (pending.get(key) === controller) pending.delete(key)
    })
  }

  function prune() {
    for (const [key, controller] of pending) {
      if (needed.has(key)) continue
      controller.abort()
      pending.delete(key)
    }
    for (const [key, sheet] of cache) {
      if (needed.has(key)) continue
      sheet.group.remove()
      if (cache.size > 24 && key !== 'japan' && key !== 'overview') cache.delete(key)
    }
  }

  function draw(f: Frame, zoom: number) {
    const detail = zoom >= 21 ? visibleTiles(f, tiles) : []
    needed = new Set(['japan', ...(zoom > 1.4 ? ['overview'] : []), ...detail])
    prune()
    const inside = ([x, y]: readonly [number, number, ...unknown[]]) =>
      x >= f.x && y >= f.y && x <= f.x + f.width && y <= f.y + f.height
    const numbers: RoadNumber[] = []
    for (const key of needed) {
      load(key)
      const sheet = cache.get(key)
      if (!sheet) continue
      if (!sheet.group.isConnected) {
        if (key === 'japan') sheets.prepend(sheet.group)
        else sheets.append(sheet.group)
      }
      if (key !== 'overview' && zoom >= 30 && sheet.refs) numbers.push(...sheet.refs.filter(inside))
    }
    // Fade at scale boundaries and on late arrivals. The coarser view remains
    // underneath until the incoming geometry can actually be drawn.
    const fade = (a: number, b: number) => String(Math.max(0, Math.min(1, (zoom - a) / (b - a))))
    sheets.style.setProperty('--region', fade(1.5, 2.7))
    sheets.style.setProperty('--detail', fade(21, 30))
    sheets.style.setProperty('--roads', fade(26, 47))
    sheets.style.setProperty('--blocks', fade(65, 124))
    const overview = cache.get('overview')
    const places = zoom < 7 ? [] : (overview?.places ?? []).filter(p => inside(p) &&
      zoom >= (p[4] === 'city' ? 7 : p[4] === 'town' ? 18 : 25))
    if (zoom >= 9 && !numbers.length && overview?.refs) numbers.push(...overview.refs.filter(inside))
    return { places, numbers }
  }

  return {
    draw,
    suspend() {
      needed.clear()
      // Keep the last complete drawing behind the station loader. Do not
      // retain requests (including retries) while a visit owns the screen.
      for (const controller of pending.values()) controller.abort()
      pending.clear()
    },
  }
}
