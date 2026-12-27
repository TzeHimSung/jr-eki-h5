// Bake the offline 2048x1024 equirectangular Earth data map for the cosmic menu intro.
// Source: Natural Earth 50m (Public Domain, naturalearthdata.com). See public/CREDITS.txt.
// Channels:
//   R = crisp anti-aliased land mask (lakes subtracted)
//   G = soft blurred land mask (coastal shelf bathymetry & inland depth shading)
//   B = global metropolitan night-lights radiance map
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { gunzipSync } from 'node:zlib'
import sharp from 'sharp'

const WIDTH = 2048
const HEIGHT = 1024
const CACHE = resolve('.cache/earth')
const OUT = resolve('public/shared/maps/earth.png')
const NE_SOURCES = [
  'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson',
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson',
]
const FILES = [
  'ne_50m_land.geojson',
  'ne_50m_lakes.geojson',
  'ne_50m_populated_places_simple.geojson',
]

async function fetchGeoJson(name) {
  mkdirSync(CACHE, { recursive: true })
  const local = resolve(CACHE, name)
  if (existsSync(local)) return JSON.parse(readFileSync(local, 'utf8'))
  console.log('Downloading', name, '...')
  let lastError
  for (const base of NE_SOURCES) {
    const url = `${base}/${name}`
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const text = await res.text()
      writeFileSync(local, text, 'utf8')
      return JSON.parse(text)
    } catch (err) {
      lastError = err
      try {
        execFileSync('curl', ['-fsSL', '-o', local, url], { stdio: 'pipe' })
        return JSON.parse(readFileSync(local, 'utf8'))
      } catch (curlErr) {
        lastError = curlErr
      }
    }
  }
  throw lastError
}

function projectX(lon) {
  return ((lon + 180) / 360) * WIDTH
}

function projectY(lat) {
  return ((90 - lat) / 180) * HEIGHT
}

function ringsToPath(rings) {
  const parts = []
  for (const ring of rings) {
    if (ring.length < 3) continue
    let d = ''
    for (let i = 0; i < ring.length; i++) {
      const [lon, lat] = ring[i]
      const x = projectX(lon).toFixed(2)
      const y = projectY(lat).toFixed(2)
      d += (i === 0 ? 'M' : 'L') + x + ',' + y
    }
    parts.push(d + 'Z')
  }
  return parts.join('')
}

function featurePaths(collection) {
  const paths = []
  for (const feature of collection.features) {
    const geom = feature.geometry
    if (!geom) continue
    if (geom.type === 'Polygon') {
      const d = ringsToPath(geom.coordinates)
      if (d) paths.push(d)
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates) {
        const d = ringsToPath(poly)
        if (d) paths.push(d)
      }
    }
  }
  return paths.join('')
}

async function renderSvgGray(svg) {
  const buf = await sharp(Buffer.from(svg), { limitInputPixels: false })
    .resize(WIDTH, HEIGHT)
    .extractChannel(0)
    .raw()
    .toBuffer()
  if (buf.length !== WIDTH * HEIGHT) throw new Error(`Expected ${WIDTH * HEIGHT} bytes, got ${buf.length}`)
  return buf
}

async function blurGray(buf, sigma) {
  const out = await sharp(buf, { raw: { width: WIDTH, height: HEIGHT, channels: 1 } })
    .blur(sigma)
    .extractChannel(0)
    .raw()
    .toBuffer()
  if (out.length !== WIDTH * HEIGHT) throw new Error(`Expected ${WIDTH * HEIGHT} bytes after blur, got ${out.length}`)
  return out
}

async function main() {
  const landGeo = await fetchGeoJson(FILES[0])
  const lakesGeo = await fetchGeoJson(FILES[1])
  const placesGeo = await fetchGeoJson(FILES[2])
  const landD = featurePaths(landGeo)
  const lakesD = featurePaths(lakesGeo)

  // R channel: crisp land mask with lakes subtracted.
  const landSvg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="#000"/>` +
    `<path d="${landD}" fill="#fff" fill-rule="evenodd"/>` +
    `<path d="${lakesD}" fill="#000" fill-rule="evenodd"/>` +
    `</svg>`
  const rRaw = await renderSvgGray(landSvg)

  // G channel: soft blurred land field for coastal shelf glow & interior continent depth.
  const gRaw = await blurGray(rRaw, 5.5)

  // B channel: global metropolitan city lights (Natural Earth populated places + Japan 60 cities).
  const japanCities = JSON.parse(readFileSync(resolve('tools/menu-cities.json'), 'utf8'))
  const japanAtlas = JSON.parse(gunzipSync(readFileSync(resolve('public/shared/maps/atlas/japan.bin'))))
  const dots = []
  for (const feature of placesGeo.features) {
    const geom = feature.geometry
    if (!geom || geom.type !== 'Point') continue
    const [lon, lat] = geom.coordinates
    const pop = Number(feature.properties?.pop_max || feature.properties?.POP_MAX || 0)
    if (pop < 45000) continue
    const x = projectX(lon)
    const y = projectY(lat)
    const strength = Math.min(1, Math.max(0.18, (Math.log10(pop) - 4.5) / 2.9))
    const rOuter = 1.4 + strength * 4.4
    const rCore = 0.7 + strength * 1.4
    const aOuter = (0.14 + strength * 0.28).toFixed(3)
    const aCore = (0.42 + strength * 0.55).toFixed(3)
    dots.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rOuter.toFixed(2)}" fill="rgba(255,255,255,${aOuter})"/>`)
    dots.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rCore.toFixed(2)}" fill="rgba(255,255,255,${aCore})"/>`)
  }
  // Emphasize Japan's major rail corridor cities for warm evening glow on approach.
  for (const c of japanCities) {
    const x = projectX(c.lon)
    const y = projectY(c.lat)
    const major = c.id === 'tokyo' || c.id === 'osaka' || c.id === 'nagoya' || c.id === 'fukuoka' || c.id === 'sapporo'
    const rOuter = major ? 5.2 : 2.4
    const rCore = major ? 2.0 : 1.0
    dots.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rOuter}" fill="rgba(255,255,255,${major ? 0.45 : 0.24})"/>`)
    dots.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${rCore}" fill="rgba(255,255,255,${major ? 0.92 : 0.62})"/>`)
  }
  // Subtle glow along Japan's Shinkansen trunk line in B channel.
  const shinkansenEqui = (japanAtlas.shinkansen || '').replace(/([ML])(\d+),(\d+)/g, (_, cmd, xs, ys) => {
    const lon = 122 + Number(xs) / 9000
    const lat = 46 - Number(ys) / 11100
    return `${cmd}${projectX(lon).toFixed(2)},${projectY(lat).toFixed(2)}`
  })
  const lightsSvg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">` +
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="#000"/>` +
    `<g>${dots.join('')}</g>` +
    (shinkansenEqui ? `<path d="${shinkansenEqui}" fill="none" stroke="rgba(255,255,255,0.42)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>` : '') +
    `</svg>`
  const bBase = await renderSvgGray(lightsSvg)
  const bHalo = await blurGray(bBase, 2.2)

  // Combine R, G, B cleanly into one 3-channel RGB PNG.
  const rgb = Buffer.alloc(WIDTH * HEIGHT * 3)
  for (let i = 0; i < WIDTH * HEIGHT; i++) {
    rgb[i * 3] = rRaw[i]
    rgb[i * 3 + 1] = gRaw[i]
    // Clamp city lights strictly onto land + immediate coast so oceans stay clean.
    const landGate = rRaw[i] > 16 || gRaw[i] > 105 ? 1 : 0.2
    const lit = Math.min(255, Math.round((bBase[i] * 0.72 + bHalo[i] * 0.55) * landGate))
    rgb[i * 3 + 2] = lit
  }

  await sharp(rgb, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(OUT)

  const bytes = readFileSync(OUT).length
  console.log(`Wrote ${OUT} (${WIDTH}x${HEIGHT} RGB PNG, ${(bytes / 1024).toFixed(1)} KB)`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
