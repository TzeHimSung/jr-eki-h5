// Bake the offline 2048x1024 equirectangular Earth data map for the cosmic menu intro.
// Source: Natural Earth 50m Land & Lakes (Public Domain, naturalearthdata.com). See public/CREDITS.txt.
// Channels:
//   R = crisp anti-aliased land mask (lakes subtracted)
//   G = coastal shelf / near-shore field (sigma 5.0 blur of land)
//   B = broad continental interior depth field (sigma 18.0 blur of land)
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import sharp from 'sharp'

const WIDTH = 2048
const HEIGHT = 1024
const CACHE = resolve('.cache/earth')
const OUT = resolve('public/shared/maps/earth.png')
const NE_SOURCES = [
  'https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@master/geojson',
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson',
]
const FILES = ['ne_50m_land.geojson', 'ne_50m_lakes.geojson']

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

  // G channel: coastal shelf / near-shore glow.
  const gRaw = await blurGray(rRaw, 5.0)
  // B channel: broad continental interior gradient (no synthetic city lights).
  const bRaw = await blurGray(rRaw, 18.0)

  const rgb = Buffer.alloc(WIDTH * HEIGHT * 3)
  for (let i = 0; i < WIDTH * HEIGHT; i++) {
    rgb[i * 3] = rRaw[i]
    rgb[i * 3 + 1] = gRaw[i]
    rgb[i * 3 + 2] = bRaw[i]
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
