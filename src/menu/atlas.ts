import { TILE } from './cityGuides.ts'
import type { Frame, Size } from './mapCamera.ts'

export type Place = readonly [number, number, string, string, 'city' | 'town' | 'village']
export type RoadNumber = readonly [number, number, string]
export type AtlasLayer =
  | 'land'
  | 'park'
  | 'river'
  | 'water'
  | 'block'
  | 'road'
  | 'trunk'
  | 'motorway'
  | 'rail'
  | 'jr'
  | 'shinkansen'

const layers: readonly AtlasLayer[] = [
  'land', 'park', 'river', 'water', 'block', 'road', 'trunk', 'motorway', 'rail', 'jr', 'shinkansen',
]

type Sheet = Partial<Record<AtlasLayer, string>> & {
  tiles?: string[]
  places?: Place[]
  refs?: RoadNumber[]
}

export interface JapanOverlayPaths {
  readonly land?: string
  readonly jr?: string
  readonly shinkansen?: string
}

export interface SpatialEntry<T> {
  readonly idx: number
  readonly item: T
}

export interface SpatialIndex<T extends readonly [number, number, ...unknown[]]> {
  readonly cellSize: number
  readonly items: readonly T[]
  readonly cells: ReadonlyMap<number, readonly SpatialEntry<T>[]>
}

export interface AtlasVisibility {
  readonly region: number
  readonly detail: number
  readonly roads: number
  readonly blocks: number
  readonly opaqueDetail: boolean
  readonly opaqueRegional: boolean
  readonly drawNational: boolean
  readonly drawRegional: boolean
  readonly drawDetail: boolean
  readonly drawRoads: boolean
  readonly drawBlocks: boolean
}

const EMPTY_PLACES: readonly Place[] = []
const EMPTY_REFS: readonly RoadNumber[] = []
const FADE_MS = 120
const MAX_CANVAS_PIXELS = 16_777_216
const MAX_CANVAS_DIM = 8192
const OCEAN_COLOR = '#0a192b'

function cellKey(col: number, row: number) {
  return (col + 32768) * 65536 + (row + 32768)
}

export function buildSpatialIndex<T extends readonly [number, number, ...unknown[]]>(
  items: readonly T[],
  cellSize = TILE,
): SpatialIndex<T> {
  const cells = new Map<number, SpatialEntry<T>[]>()
  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx]
    const key = cellKey(Math.floor(item[0] / cellSize), Math.floor(item[1] / cellSize))
    let bucket = cells.get(key)
    if (!bucket) {
      bucket = []
      cells.set(key, bucket)
    }
    bucket.push({ idx, item })
  }
  return { cellSize, items, cells }
}

export function querySpatialIndex<T extends readonly [number, number, ...unknown[]]>(
  index: SpatialIndex<T>,
  f: Frame,
  predicate?: (item: T) => boolean,
): T[] {
  const maxX = f.x + f.width
  const maxY = f.y + f.height
  const x0 = Math.floor(f.x / index.cellSize)
  const x1 = Math.floor(maxX / index.cellSize)
  const y0 = Math.floor(f.y / index.cellSize)
  const y1 = Math.floor(maxY / index.cellSize)
  const span = (x1 - x0 + 1) * (y1 - y0 + 1)

  // Fall back to direct scan only when a frame covers more cells than exist.
  if (span > index.cells.size) {
    const out: T[] = []
    for (let i = 0; i < index.items.length; i++) {
      const item = index.items[i]
      if (item[0] >= f.x && item[1] >= f.y && item[0] <= maxX && item[1] <= maxY && (!predicate || predicate(item))) {
        out.push(item)
      }
    }
    return out
  }

  const hits: SpatialEntry<T>[] = []
  for (let col = x0; col <= x1; col++) {
    for (let row = y0; row <= y1; row++) {
      const bucket = index.cells.get(cellKey(col, row))
      if (!bucket) continue
      for (let i = 0; i < bucket.length; i++) {
        const entry = bucket[i]
        const item = entry.item
        if (item[0] >= f.x && item[1] >= f.y && item[0] <= maxX && item[1] <= maxY && (!predicate || predicate(item))) {
          hits.push(entry)
        }
      }
    }
  }
  if (hits.length > 1) hits.sort((a, b) => a.idx - b.idx)
  return hits.map(h => h.item)
}

export function atlasVisibility(zoom: number, detailReady: boolean, regionalReady: boolean): AtlasVisibility {
  const fade = (a: number, b: number) => Math.max(0, Math.min(1, (zoom - a) / (b - a)))
  const region = fade(1.5, 2.7)
  const detail = fade(21, 30)
  const roads = fade(26, 47)
  const blocks = fade(65, 124)
  const opaqueDetail = detail >= 1 && detailReady
  const opaqueRegional = region >= 1 && regionalReady
  return {
    region,
    detail,
    roads,
    blocks,
    opaqueDetail,
    opaqueRegional,
    drawNational: !opaqueDetail && !opaqueRegional,
    drawRegional: region > 0 && !opaqueDetail,
    drawDetail: detail > 0,
    drawRoads: roads > 0,
    drawBlocks: blocks > 0,
  }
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
      const key = `${x}-${y}`
      if (keys.has(key)) result.push(key)
    }
  }
  return result
}

interface LayerStyle {
  readonly fill?: string
  readonly stroke?: string
  readonly width?: number
  readonly alpha?: number
}

const NATIONAL_STYLES: Partial<Record<AtlasLayer, LayerStyle>> = {
  land: { fill: '#14314adb', stroke: '#679fc9', width: 1.15 },
  jr: { stroke: '#5896ad', width: 0.9 },
  shinkansen: { stroke: '#ffb681', width: 2.2 },
}

const REGIONAL_STYLES: Partial<Record<AtlasLayer, LayerStyle>> = {
  land: { fill: '#142f48', stroke: '#497da0', width: 0.8 },
  water: { fill: '#23567c' },
  river: { stroke: '#245179', width: 0.85, alpha: 0.66 },
  trunk: { stroke: '#466f8a', width: 0.85, alpha: 0.66 },
  motorway: { stroke: '#6490ab', width: 1.15, alpha: 0.75 },
  rail: { stroke: '#63809c', width: 0.85, alpha: 0.66 },
  jr: { stroke: '#63d7c4', width: 1.5 },
  shinkansen: { stroke: '#ffb681', width: 2.3 },
}

const DETAIL_STYLES: Partial<Record<AtlasLayer, LayerStyle>> = {
  land: { fill: '#142f48', stroke: '#142f48', width: 1 },
  park: { fill: '#1a4a46' },
  river: { stroke: '#245179', width: 1.2 },
  water: { fill: '#23567c' },
  block: { stroke: '#28455d', width: 0.8 },
  road: { stroke: '#355671', width: 1.2 },
  trunk: { stroke: '#466f8a', width: 1.2 },
  motorway: { stroke: '#6490ab', width: 1.6 },
  rail: { stroke: '#63809c', width: 1.2 },
  jr: { stroke: '#63d7c4', width: 2 },
  shinkansen: { stroke: '#ffb681', width: 2.8 },
}

interface CompiledSheet {
  readonly key: string
  readonly kind: 'national' | 'regional' | 'tile'
  readonly col: number
  readonly row: number
  readonly paths: Partial<Record<AtlasLayer, Path2D>>
  readonly loadedAt: number
  readonly refs?: readonly RoadNumber[]
  readonly placesIndex?: SpatialIndex<Place>
  readonly refsIndex?: SpatialIndex<RoadNumber>
}

function compileSheet(data: Sheet, key: string, loadedAt: number): CompiledSheet {
  const kind = key === 'japan' ? 'national' : key === 'overview' ? 'regional' : 'tile'
  const [col, row] = kind === 'tile' ? key.split('-').map(Number) : [0, 0]
  const paths: Partial<Record<AtlasLayer, Path2D>> = {}
  for (const name of layers) {
    const d = data[name]
    if (d) paths[name] = new Path2D(d)
  }
  return {
    key,
    kind,
    col,
    row,
    paths,
    loadedAt,
    refs: data.refs,
    placesIndex: data.places ? buildSpatialIndex(data.places, TILE) : undefined,
    refsIndex: data.refs ? buildSpatialIndex(data.refs, TILE) : undefined,
  }
}

export function createAtlas(canvas: HTMLCanvasElement, svg: SVGSVGElement, refresh: () => void) {
  const ctx = canvas.getContext('2d')!
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const pending = new Map<string, AbortController>()
  const cache = new Map<string, CompiledSheet>()
  const retryAfter = new Map<string, number>()
  const tiles = new Set<string>()
  let needed = new Set<string>()
  let scratch: HTMLCanvasElement | undefined
  let scratchCtx: CanvasRenderingContext2D | null = null
  let fadeFrame = 0
  let backingW = 0
  let backingH = 0
  let lastSizeW = 0
  let lastSizeH = 0
  let lastDpr = 0
  let lastNational = false
  let lastRegional = false
  let lastDetail = false
  let lastBlocks = false
  let japanPaths: JapanOverlayPaths | undefined
  const japanListeners = new Set<(data: JapanOverlayPaths) => void>()

  function syncCanvasSize(size: Size) {
    const w = size.width, h = size.height
    if (!w || !h) return false
    const rawDpr = Math.min(window.devicePixelRatio || 1, 2)
    const maxDpr = Math.min(rawDpr, Math.sqrt(MAX_CANVAS_PIXELS / (w * h)), MAX_CANVAS_DIM / Math.max(w, h))
    const dpr = Math.max(0.5, maxDpr)
    const cw = Math.max(1, Math.round(w * dpr))
    const ch = Math.max(1, Math.round(h * dpr))
    if (cw !== backingW || ch !== backingH || canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw
      canvas.height = ch
      backingW = cw
      backingH = ch
    }
    lastSizeW = w
    lastSizeH = h
    lastDpr = rawDpr
    return true
  }

  function ensureScratch() {
    if (!scratch) {
      scratch = document.createElement('canvas')
      scratchCtx = scratch.getContext('2d')
    }
    if (scratch.width !== backingW || scratch.height !== backingH) {
      scratch.width = backingW
      scratch.height = backingH
    }
    return scratchCtx!
  }

  function arriveAlpha(sheet: CompiledSheet, now: number) {
    if (sheet.kind === 'national' || reducedMotion.matches) return 1
    return Math.max(0, Math.min(1, (now - sheet.loadedAt) / FADE_MS))
  }

  function scheduleFade() {
    if (fadeFrame) return
    fadeFrame = requestAnimationFrame(() => {
      fadeFrame = 0
      refresh()
    })
  }

  function load(key: string) {
    if (cache.has(key) || pending.has(key) || performance.now() < (retryAfter.get(key) ?? 0)) return
    const controller = new AbortController()
    pending.set(key, controller)
    fetchWithRetry(key, controller.signal).then(data => {
      if (controller.signal.aborted || !needed.has(key)) return
      if (data.tiles) for (const id of data.tiles) tiles.add(id)
      cache.set(key, compileSheet(data, key, performance.now()))
      if (key === 'japan') {
        japanPaths = { land: data.land, jr: data.jr, shinkansen: data.shinkansen }
        for (const cb of japanListeners) cb(japanPaths)
        japanListeners.clear()
      }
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
    if (cache.size <= 24) return
    for (const key of cache.keys()) {
      if (cache.size <= 24) break
      if (needed.has(key) || key === 'japan' || key === 'overview') continue
      cache.delete(key)
    }
  }

  function setWorldTransform(target: CanvasRenderingContext2D, f: Frame, size: Size) {
    const sx = backingW / size.width
    const sy = backingH / size.height
    target.setTransform(f.scale * sx, 0, 0, f.scale * sy, -f.x * f.scale * sx, -f.y * f.scale * sy)
    target.lineCap = 'round'
    target.lineJoin = 'round'
  }

  function paintSheet(
    target: CanvasRenderingContext2D,
    sheet: CompiledSheet,
    f: Frame,
    vis: AtlasVisibility,
    paintOcean: boolean,
  ) {
    const styles =
      sheet.kind === 'national' ? NATIONAL_STYLES : sheet.kind === 'regional' ? REGIONAL_STYLES : DETAIL_STYLES
    if (paintOcean) {
      target.globalAlpha = 1
      target.fillStyle = OCEAN_COLOR
      if (sheet.kind === 'regional') {
        target.save()
        target.setTransform(1, 0, 0, 1, 0, 0)
        target.fillRect(0, 0, backingW, backingH)
        target.restore()
      } else if (sheet.kind === 'tile') {
        // Overlap adjacent tile edges by 0.5 CSS px to prevent sub-pixel ocean seams.
        const pad = 0.5 / f.scale
        target.fillRect(sheet.col * TILE - pad, sheet.row * TILE - pad, TILE + pad * 2, TILE + pad * 2)
      }
    }

    const invScale = 1 / f.scale
    for (let i = 0; i < layers.length; i++) {
      const name = layers[i]
      const path = sheet.paths[name]
      if (!path) continue
      if (sheet.kind === 'tile') {
        if (name === 'block' && !vis.drawBlocks) continue
        if ((name === 'road' || name === 'park') && !vis.drawRoads) continue
      }
      const st = styles[name]
      if (!st) continue

      let alpha = st.alpha ?? 1
      if (sheet.kind === 'tile') {
        if (name === 'block') alpha *= vis.blocks
        else if (name === 'road' || name === 'park') alpha *= vis.roads
      }
      if (alpha <= 0) continue

      target.globalAlpha = alpha
      if (st.fill) {
        target.fillStyle = st.fill
        target.fill(path)
      }
      if (st.stroke && st.width) {
        target.strokeStyle = st.stroke
        target.lineWidth = st.width * invScale
        target.stroke(path)
      }
    }
    target.globalAlpha = 1
  }

  function paintGroupWithAlpha(alpha: number, drawInto: (target: CanvasRenderingContext2D) => void) {
    if (alpha >= 1) {
      drawInto(ctx)
      return
    }
    if (alpha <= 0) return
    const sctx = ensureScratch()
    sctx.setTransform(1, 0, 0, 1, 0, 0)
    sctx.clearRect(0, 0, backingW, backingH)
    drawInto(sctx)
    ctx.save()
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = alpha
    ctx.drawImage(scratch!, 0, 0)
    ctx.restore()
  }

  function syncFlags(national: boolean, regional: boolean, detail: boolean, blocks: boolean) {
    if (national !== lastNational) {
      lastNational = national
      if (national) svg.dataset.atlasNational = '1'
      else delete svg.dataset.atlasNational
    }
    if (regional !== lastRegional) {
      lastRegional = regional
      if (regional) svg.dataset.atlasRegional = '1'
      else delete svg.dataset.atlasRegional
    }
    if (detail !== lastDetail) {
      lastDetail = detail
      if (detail) svg.dataset.atlasDetail = '1'
      else delete svg.dataset.atlasDetail
    }
    if (blocks !== lastBlocks) {
      lastBlocks = blocks
      if (blocks) svg.dataset.atlasBlocks = '1'
      else delete svg.dataset.atlasBlocks
    }
  }

  function draw(f: Frame, zoom: number, size: Size) {
    const detailKeys = zoom >= 21 ? visibleTiles(f, tiles) : []
    needed = new Set(['japan', ...(zoom > 1.4 ? ['overview'] : []), ...detailKeys])
    prune()
    for (const key of needed) load(key)

    const now = performance.now()
    const japan = cache.get('japan')
    const overview = cache.get('overview')
    const overviewArrive = overview ? arriveAlpha(overview, now) : 0
    const regionalReady = Boolean(overview && overviewArrive >= 1)

    let animating = false
    let detailReady = tiles.size > 0
    const loadedTiles: { sheet: CompiledSheet; arrive: number }[] = []
    for (let i = 0; i < detailKeys.length; i++) {
      const sheet = cache.get(detailKeys[i])
      if (!sheet) {
        detailReady = false
        continue
      }
      const a = arriveAlpha(sheet, now)
      if (a < 1) {
        detailReady = false
        animating = true
      }
      loadedTiles.push({ sheet, arrive: a })
    }

    const vis = atlasVisibility(zoom, detailReady, regionalReady)
    if (vis.drawRegional && overview && overviewArrive < 1) animating = true

    const rawDpr = Math.min(window.devicePixelRatio || 1, 2)
    if (!backingW || size.width !== lastSizeW || size.height !== lastSizeH || rawDpr !== lastDpr) {
      syncCanvasSize(size)
    }

    if (backingW > 0 && backingH > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      if (vis.opaqueDetail) {
        ctx.globalAlpha = 1
        ctx.fillStyle = OCEAN_COLOR
        ctx.fillRect(0, 0, backingW, backingH)
      } else {
        ctx.clearRect(0, 0, backingW, backingH)
      }

      if (vis.drawNational && japan) {
        setWorldTransform(ctx, f, size)
        paintSheet(ctx, japan, f, vis, false)
      }

      if (vis.drawRegional && overview) {
        const effRegion = vis.region * overviewArrive
        paintGroupWithAlpha(effRegion, target => {
          setWorldTransform(target, f, size)
          paintSheet(target, overview, f, vis, true)
        })
      }

      if (vis.drawDetail && loadedTiles.length > 0) {
        if (vis.opaqueDetail) {
          setWorldTransform(ctx, f, size)
          for (let i = 0; i < loadedTiles.length; i++) {
            paintSheet(ctx, loadedTiles[i].sheet, f, vis, false)
          }
        } else {
          // Batch tiles sharing the same effective alpha into one offscreen pass so
          // adjacent tile borders stay seamless during scale/arrival fades.
          let uniform = true
          const firstAlpha = vis.detail * loadedTiles[0].arrive
          for (let i = 1; i < loadedTiles.length; i++) {
            if (Math.abs(vis.detail * loadedTiles[i].arrive - firstAlpha) > 1e-3) {
              uniform = false
              break
            }
          }
          if (uniform) {
            paintGroupWithAlpha(firstAlpha, target => {
              setWorldTransform(target, f, size)
              for (let i = 0; i < loadedTiles.length; i++) {
                paintSheet(target, loadedTiles[i].sheet, f, vis, true)
              }
            })
          } else {
            for (let i = 0; i < loadedTiles.length; i++) {
              const { sheet, arrive } = loadedTiles[i]
              paintGroupWithAlpha(vis.detail * arrive, target => {
                setWorldTransform(target, f, size)
                paintSheet(target, sheet, f, vis, true)
              })
            }
          }
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.globalAlpha = 1
    }

    if (animating) scheduleFade()

    const hasDetailLand = vis.drawDetail && loadedTiles.some(({ sheet }) => Boolean(sheet.paths.land))
    const hasDetailBlocks = vis.drawDetail && vis.drawBlocks && loadedTiles.some(({ sheet }) => Boolean(sheet.paths.block))
    syncFlags(Boolean(japan), Boolean(overview) && vis.region > 0, hasDetailLand, hasDetailBlocks)

    const maxX = f.x + f.width
    const maxY = f.y + f.height
    const numbers: RoadNumber[] = []
    if (zoom >= 30 && loadedTiles.length > 0) {
      for (let i = 0; i < loadedTiles.length; i++) {
        const refs = loadedTiles[i].sheet.refs
        if (!refs) continue
        for (let j = 0; j < refs.length; j++) {
          const r = refs[j]
          if (r[0] >= f.x && r[1] >= f.y && r[0] <= maxX && r[1] <= maxY) numbers.push(r)
        }
      }
    }

    const places =
      zoom < 7 || !overview?.placesIndex
        ? EMPTY_PLACES
        : querySpatialIndex(
            overview.placesIndex,
            f,
            p => zoom >= (p[4] === 'city' ? 7 : p[4] === 'town' ? 18 : 25),
          )
    const finalNumbers =
      numbers.length > 0
        ? numbers
        : zoom >= 9 && overview?.refsIndex
          ? querySpatialIndex(overview.refsIndex, f)
          : EMPTY_REFS

    return { places, numbers: finalNumbers }
  }

  return {
    draw,
    resize(size: Size) {
      syncCanvasSize(size)
    },
    getJapanPaths: () => japanPaths,
    onJapanReady(cb: (data: JapanOverlayPaths) => void) {
      if (japanPaths) {
        cb(japanPaths)
        return () => {}
      }
      japanListeners.add(cb)
      return () => {
        japanListeners.delete(cb)
      }
    },
    suspend() {
      needed.clear()
      if (fadeFrame) {
        cancelAnimationFrame(fadeFrame)
        fadeFrame = 0
      }
      // Keep the last complete cache in JS memory, release GPU canvas backing stores
      // while a 3D station visit owns the screen, and cancel all in-flight requests.
      for (const controller of pending.values()) controller.abort()
      pending.clear()
      canvas.width = 0
      canvas.height = 0
      backingW = 0
      backingH = 0
      if (scratch) {
        scratch.width = 0
        scratch.height = 0
      }
    },
  }
}
