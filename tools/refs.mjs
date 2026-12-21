#!/usr/bin/env node
/**
 * Station-agnostic offline reference library tool for `references/<station>/` submodule.
 *
 * Subcommands:
 *   node tools/refs.mjs extract-seeds --station <id> [--out <json>]
 *   node tools/refs.mjs scan-page --url <url> [--referer <url>] [--filter <regex>]
 *   node tools/refs.mjs fetch --station <id> --batch <json> [--concurrency 4] [--min-photo-dim 480]
 *   node tools/refs.mjs audit --station <id>
 *   node tools/refs.mjs index --station <id>
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, posix, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const REFS_ROOT = resolve(ROOT, 'references')
const MAX_FILE_BYTES = 45 * 1024 * 1024
const CATEGORY_DIRS = { map: 'maps', drawing: 'drawings', photo: 'photos' }
const VALID_CATEGORIES = new Set(Object.keys(CATEGORY_DIRS))

const DEFAULT_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'image/webp,image/png,image/jpeg,application/pdf,*/*;q=0.8',
  'Accept-Language': 'ja,en-US;q=0.9,en;q=0.8,zh-CN;q=0.7',
}

function parseArgs(argv) {
  const [command, ...rest] = argv
  const flags = {}
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i]
    if (token.startsWith('--')) {
      const key = token.slice(2)
      const next = rest[i + 1]
      if (!next || next.startsWith('--')) {
        flags[key] = true
      } else {
        flags[key] = next
        i++
      }
    }
  }
  return { command, flags }
}

function requireStation(flags) {
  const station = String(flags.station || '').trim()
  if (!station || !/^[a-z0-9_-]+$/.test(station)) {
    throw new Error('Missing or invalid --station <id> (lowercase alphanumeric/hyphen/underscore).')
  }
  return station
}

function ensureSubmoduleInitialized(stationDir) {
  if (!existsSync(REFS_ROOT) || readdirSync(REFS_ROOT).length === 0) {
    throw new Error(
      'Offline reference submodule `references/` is empty or not initialized.\n' +
        'Run: git submodule update --init references',
    )
  }
  if (!existsSync(stationDir)) {
    throw new Error(`Station reference directory not found: ${relative(ROOT, stationDir)}`)
  }
}

function detectFormat(buf) {
  if (buf.length < 4) return null
  if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) return 'pdf'
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png'
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp'
  }
  if (buf.length >= 6) {
    const hdr6 = buf.subarray(0, 6).toString('ascii')
    if (hdr6 === 'GIF87a' || hdr6 === 'GIF89a') return 'gif'
  }
  const headText = buf.subarray(0, Math.min(buf.length, 1024)).toString('utf8').trimStart()
  if (/^(?:<\?xml[\s\S]{0,400})?<svg[\s>]/i.test(headText)) return 'svg'
  return null
}

function looksLikeHtmlOrBlock(buf) {
  const head = buf.subarray(0, Math.min(buf.length, 1024)).toString('utf8').trimStart().toLowerCase()
  return (
    head.startsWith('<!doctype html') ||
    head.startsWith('<html') ||
    head.includes('just a moment') ||
    head.includes('cf-browser-verification') ||
    head.includes('access denied')
  )
}

function estimatePdfPages(buf) {
  const text = buf.toString('latin1')
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g)
  return matches ? matches.length : 1
}

function sha256Hex(buf) {
  return createHash('sha256').update(buf).digest('hex')
}

function normalizeFilename(name, detectedExt) {
  const base = name.replace(/\.[^.]+$/, '').replace(/[^a-z0-9._-]+/gi, '_').toLowerCase()
  const ext = detectedExt === 'jpeg' ? 'jpg' : detectedExt
  return `${base}.${ext}`
}

async function fetchWithRetry(url, referer, retries = 2, timeoutMs = 25000) {
  const headers = { ...DEFAULT_HEADERS }
  if (referer) headers.Referer = referer
  let lastErr = null
  for (let attempt = 0; attempt <= retries; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const res = await fetch(url, { headers, redirect: 'follow', signal: controller.signal })
      clearTimeout(timer)
      if (!res.ok) {
        if (res.status >= 500 && attempt < retries) {
          await new Promise((r) => setTimeout(r, 800 * (attempt + 1)))
          continue
        }
        throw new Error(`HTTP ${res.status} ${res.statusText}`)
      }
      const arr = await res.arrayBuffer()
      return { buf: Buffer.from(arr), contentType: res.headers.get('content-type') || '', finalUrl: res.url }
    } catch (err) {
      clearTimeout(timer)
      lastErr = err
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)))
      }
    }
  }
  throw lastErr
}

function loadManifest(complexDir, station, zone, complex) {
  const manifestPath = resolve(complexDir, 'manifest.json')
  if (existsSync(manifestPath)) {
    return JSON.parse(readFileSync(manifestPath, 'utf8'))
  }
  return {
    station,
    zone,
    complex,
    updatedAt: new Date().toISOString().slice(0, 10),
    items: [],
  }
}

function saveManifest(complexDir, manifest) {
  const order = { map: 0, drawing: 1, photo: 2 }
  manifest.updatedAt = new Date().toISOString().slice(0, 10)
  manifest.items.sort((a, b) => (order[a.category] ?? 9) - (order[b.category] ?? 9) || a.file.localeCompare(b.file))
  writeFileSync(resolve(complexDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8')
}

function listComplexDirs(stationDir) {
  const results = []
  for (const zoneEntry of readdirSync(stationDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (!zoneEntry.isDirectory()) continue
    const zoneDir = resolve(stationDir, zoneEntry.name)
    for (const compEntry of readdirSync(zoneDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (!compEntry.isDirectory()) continue
      const compDir = resolve(zoneDir, compEntry.name)
      if (existsSync(resolve(compDir, 'manifest.json')) || existsSync(resolve(compDir, 'README.md'))) {
        results.push({ zone: zoneEntry.name, complex: compEntry.name, dir: compDir })
      }
    }
  }
  return results
}

function formatBytes(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${bytes} B`
}

async function cmdExtractSeeds(flags) {
  const station = requireStation(flags)
  const docFiles = []
  const topRef = resolve(ROOT, 'docs', `${station}-reference.md`)
  if (existsSync(topRef)) docFiles.push(topRef)
  const refDir = resolve(ROOT, 'docs', 'reference')
  if (existsSync(refDir)) {
    for (const entry of readdirSync(refDir, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.md')) docFiles.push(resolve(refDir, entry.name))
    }
  }
  const seen = new Map()
  for (const abs of docFiles) {
    const rel = relative(ROOT, abs).replace(/\\/g, '/')
    const lines = readFileSync(abs, 'utf8').split(/\r?\n/)
    let heading = ''
    for (const line of lines) {
      const hm = /^#+\s+(.+)$/.exec(line)
      if (hm) heading = hm[1].trim()
      for (const m of line.matchAll(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g)) {
        const [, label, rawUrl] = m
        const cleanUrl = rawUrl.split('#')[0]
        if (!seen.has(cleanUrl)) {
          const isPdf = /\.pdf(\?|$)/i.test(cleanUrl)
          const isImage = /\.(png|jpe?g|webp|svg|gif)(\?|$)/i.test(cleanUrl)
          seen.set(cleanUrl, {
            url: cleanUrl,
            label: label.trim(),
            doc: rel,
            heading,
            kind: isPdf ? 'pdf' : isImage ? 'image' : 'page',
          })
        }
      }
    }
  }
  const list = [...seen.values()]
  const pdfCount = list.filter((x) => x.kind === 'pdf').length
  const imgCount = list.filter((x) => x.kind === 'image').length
  const pageCount = list.filter((x) => x.kind === 'page').length
  console.log(`Extracted ${list.length} unique seed URLs (pdf: ${pdfCount}, image: ${imgCount}, page: ${pageCount})`)
  if (flags.out) {
    const outPath = resolve(ROOT, String(flags.out))
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, `${JSON.stringify(list, null, 2)}\n`, 'utf8')
    console.log(`Wrote seed list -> ${relative(ROOT, outPath)}`)
  }
}

async function cmdScanPage(flags) {
  const url = String(flags.url || '').trim()
  if (!url) throw new Error('Missing --url <url>')
  const filterRe = flags.filter ? new RegExp(String(flags.filter), 'i') : null
  const { buf, finalUrl } = await fetchWithRetry(url, flags.referer ? String(flags.referer) : undefined)
  const html = buf.toString('utf8')
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : ''

  const found = new Map()
  const addUrl = (raw, tag, alt = '') => {
    if (!raw || raw.startsWith('data:') || raw.startsWith('javascript:') || raw.startsWith('mailto:')) return
    try {
      const abs = new URL(raw.trim(), finalUrl).href
      if (!/^https?:\/\//i.test(abs)) return
      if (filterRe && !filterRe.test(abs) && !filterRe.test(alt)) return
      if (!found.has(abs)) found.set(abs, { url: abs, tag, alt: alt.trim().slice(0, 120) })
    } catch {
      // ignore malformed
    }
  }

  for (const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1]
    const text = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (/\.(pdf|png|jpe?g|webp|svg)(\?|#|$)/i.test(href) || /floor|map|guide|pdf/i.test(href)) {
      addUrl(href, 'a', text)
    }
  }
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    const tag = m[0]
    const alt = (/\balt=["']([^"']*)["']/i.exec(tag) || [])[1] || ''
    for (const attr of ['data-original', 'data-src', 'data-lazy-src', 'src']) {
      const sm = new RegExp(`\\b${attr}=["']([^"']+)["']`, 'i').exec(tag)
      if (sm) addUrl(sm[1], `img:${attr}`, alt)
    }
    const srcset = /\b(?:data-)?srcset=["']([^"']+)["']/i.exec(tag)
    if (srcset) {
      for (const part of srcset[1].split(',')) {
        const candidate = part.trim().split(/\s+/)[0]
        if (candidate) addUrl(candidate, 'img:srcset', alt)
      }
    }
  }
  for (const m of html.matchAll(/<source\b[^>]*srcset=["']([^"']+)["'][^>]*>/gi)) {
    for (const part of m[1].split(',')) {
      const candidate = part.trim().split(/\s+/)[0]
      if (candidate) addUrl(candidate, 'source:srcset', '')
    }
  }
  for (const m of html.matchAll(/https?:\/\/[^"'\s<>)]+\.(?:pdf|png|jpe?g|webp|svg)(?:\?[^"'\s<>)]*)?/gi)) {
    addUrl(m[0], 'raw', '')
  }

  console.log(JSON.stringify({ url: finalUrl, title, count: found.size, assets: [...found.values()] }, null, 2))
}

async function cmdFetch(flags) {
  const station = requireStation(flags)
  const batchPath = flags.batch ? resolve(ROOT, String(flags.batch)) : ''
  if (!batchPath || !existsSync(batchPath)) throw new Error('Missing or nonexistent --batch <json>')
  const stationDir = resolve(REFS_ROOT, station)
  ensureSubmoduleInitialized(stationDir)

  const batch = JSON.parse(readFileSync(batchPath, 'utf8'))
  if (!Array.isArray(batch)) throw new Error('Batch file must be a JSON array')

  const concurrency = Math.max(1, Math.min(8, Number(flags.concurrency || 4)))
  const minPhotoDim = Number(flags['min-photo-dim'] || 480)
  const minMapDim = Number(flags['min-map-dim'] || 360)

  const manifests = new Map()
  const getManifest = (zone, complex) => {
    const key = `${zone}/${complex}`
    if (!manifests.has(key)) {
      const dir = resolve(stationDir, zone, complex)
      mkdirSync(dir, { recursive: true })
      for (const sub of Object.values(CATEGORY_DIRS)) mkdirSync(resolve(dir, sub), { recursive: true })
      manifests.set(key, { dir, data: loadManifest(dir, station, zone, complex) })
    }
    return manifests.get(key)
  }

  const stats = { saved: 0, skippedDup: 0, failed: 0, failures: [] }
  let cursor = 0

  async function worker() {
    while (true) {
      const idx = cursor++
      if (idx >= batch.length) return
      const entry = batch[idx]
      try {
        const { zone, complex, category, filename, floor = 'ALL', subject, sourceUrl, referer, sourceType = 'official', date = '' } = entry
        if (!zone || !complex || !VALID_CATEGORIES.has(category) || !filename || !subject || !sourceUrl) {
          throw new Error('Missing required fields (zone, complex, category, filename, subject, sourceUrl)')
        }
        const { dir, data } = getManifest(zone, complex)
        const existingByUrl = data.items.find((it) => it.sourceUrl === sourceUrl && existsSync(resolve(dir, it.file)))
        if (existingByUrl && !entry.overwrite) {
          stats.skippedDup++
          continue
        }

        const { buf } = await fetchWithRetry(sourceUrl, referer)
        if (buf.length === 0) throw new Error('Empty 0-byte response')
        if (buf.length > MAX_FILE_BYTES) {
          throw new Error(`File exceeds 45 MB limit (${formatBytes(buf.length)})`)
        }
        if (looksLikeHtmlOrBlock(buf)) {
          throw new Error('Response looks like HTML or anti-bot block page')
        }
        const detected = detectFormat(buf)
        if (!detected) {
          throw new Error(`Unsupported binary signature (${buf.subarray(0, 8).toString('hex')})`)
        }

        let width = null
        let height = null
        let pages = null
        if (detected === 'pdf') {
          pages = estimatePdfPages(buf)
        } else if (detected !== 'svg') {
          const meta = await sharp(buf).metadata()
          width = meta.width || 0
          height = meta.height || 0
          const maxDim = Math.max(width, height)
          const minDim = Math.min(width, height)
          const minRequired = Number(entry.minDim || (category === 'photo' ? minPhotoDim : minMapDim))
          const minShort = Number(entry.minShort || 180)
          if (maxDim < minRequired || minDim < minShort) {
            throw new Error(`Image too small or thin strip (${width}x${height})`)
          }
          if (maxDim / Math.max(1, minDim) > 5.5 && !entry.allowWide) {
            throw new Error(`Extreme banner aspect ratio (${width}x${height})`)
          }
        }

        const sha256 = sha256Hex(buf)
        const existingByHash = data.items.find((it) => it.sha256 === sha256 && existsSync(resolve(dir, it.file)))
        if (existingByHash && !entry.overwrite) {
          stats.skippedDup++
          continue
        }

        const finalName = normalizeFilename(filename, detected)
        const relFile = posix.join(CATEGORY_DIRS[category], finalName)
        const absFile = resolve(dir, relFile)
        writeFileSync(absFile, buf)

        const record = {
          file: relFile,
          category,
          floor,
          subject,
          sourceUrl,
          sourceType,
          date,
          format: detected,
          bytes: buf.length,
          ...(width != null ? { width, height } : {}),
          ...(pages != null ? { pages } : {}),
          sha256,
        }
        const existingIdx = data.items.findIndex((it) => it.file === relFile)
        if (existingIdx >= 0) data.items[existingIdx] = record
        else data.items.push(record)

        stats.saved++
        console.log(
          `[OK] ${zone}/${complex}/${relFile} (${formatBytes(buf.length)}${width ? `, ${width}x${height}` : ''}${pages ? `, ${pages}p` : ''})`,
        )
      } catch (err) {
        stats.failed++
        const msg = err instanceof Error ? err.message : String(err)
        stats.failures.push({ index: idx, complex: entry?.complex, filename: entry?.filename, url: entry?.sourceUrl, error: msg })
        console.warn(`[SKIP] ${entry?.complex || '?'}/${entry?.filename || '?'} <- ${entry?.sourceUrl || '?'}: ${msg}`)
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()))
  for (const { dir, data } of manifests.values()) {
    saveManifest(dir, data)
  }
  console.log(`\nBatch complete: saved=${stats.saved}, skippedDup=${stats.skippedDup}, failed=${stats.failed}`)
  if (stats.failures.length > 0 && flags['failures-out']) {
    const outPath = resolve(ROOT, String(flags['failures-out']))
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, `${JSON.stringify(stats.failures, null, 2)}\n`, 'utf8')
  }
}

async function cmdAudit(flags) {
  const station = requireStation(flags)
  const stationDir = resolve(REFS_ROOT, station)
  ensureSubmoduleInitialized(stationDir)

  const complexes = listComplexDirs(stationDir)
  const errors = []
  let totalMaps = 0
  let totalDrawings = 0
  let totalPhotos = 0
  let totalBytes = 0
  let maxFileBytes = 0
  let maxFileRel = ''

  console.log(`\nAuditing references/${station}/ (${complexes.length} complex units)...\n`)
  console.log('Zone / Complex                                     Maps  Draw  Photo  Total     Size')
  console.log('--------------------------------------------------------------------------------------')

  for (const { zone, complex, dir } of complexes) {
    const manifestPath = resolve(dir, 'manifest.json')
    if (!existsSync(manifestPath)) {
      errors.push(`Missing manifest.json in ${zone}/${complex}`)
      continue
    }
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    const diskFiles = new Set()
    for (const sub of Object.values(CATEGORY_DIRS)) {
      const subDir = resolve(dir, sub)
      if (!existsSync(subDir)) continue
      for (const entry of readdirSync(subDir, { withFileTypes: true })) {
        if (entry.isFile() && entry.name !== '.gitkeep') {
          diskFiles.add(posix.join(sub, entry.name))
        }
      }
    }

    const registered = new Set()
    let cMaps = 0
    let cDraw = 0
    let cPhoto = 0
    let cBytes = 0

    for (const item of manifest.items || []) {
      const key = `${zone}/${complex}/${item.file}`
      if (registered.has(item.file)) errors.push(`Duplicate manifest entry: ${key}`)
      registered.add(item.file)

      if (!VALID_CATEGORIES.has(item.category)) errors.push(`Invalid category "${item.category}" in ${key}`)
      if (!item.sourceUrl || !/^https?:\/\//.test(item.sourceUrl)) errors.push(`Missing/invalid sourceUrl in ${key}`)
      if (!item.subject) errors.push(`Missing subject in ${key}`)

      const abs = resolve(dir, item.file)
      if (!existsSync(abs)) {
        errors.push(`Missing file on disk for manifest entry: ${key}`)
        continue
      }
      const st = statSync(abs)
      if (st.size === 0) errors.push(`0-byte file: ${key}`)
      if (st.size > MAX_FILE_BYTES) errors.push(`File exceeds 45 MB (${formatBytes(st.size)}): ${key}`)
      const buf = readFileSync(abs)
      const fmt = detectFormat(buf)
      if (!fmt) errors.push(`Unrecognized magic bytes in ${key}`)
      if (looksLikeHtmlOrBlock(buf)) errors.push(`HTML/block page saved as asset: ${key}`)
      const actualHash = sha256Hex(buf)
      if (item.sha256 && item.sha256 !== actualHash) errors.push(`SHA-256 mismatch in ${key}`)

      if (item.category === 'map') cMaps++
      else if (item.category === 'drawing') cDraw++
      else if (item.category === 'photo') cPhoto++

      cBytes += st.size
      if (st.size > maxFileBytes) {
        maxFileBytes = st.size
        maxFileRel = key
      }
    }

    for (const f of diskFiles) {
      if (!registered.has(f)) errors.push(`Orphan file not in manifest.json: ${zone}/${complex}/${f}`)
    }

    totalMaps += cMaps
    totalDrawings += cDraw
    totalPhotos += cPhoto
    totalBytes += cBytes

    const label = `${zone}/${complex}`.padEnd(50)
    console.log(
      `${label} ${String(cMaps).padStart(4)}  ${String(cDraw).padStart(4)}  ${String(cPhoto).padStart(5)}  ${String(
        cMaps + cDraw + cPhoto,
      ).padStart(5)}  ${formatBytes(cBytes).padStart(9)}`,
    )
  }

  console.log('--------------------------------------------------------------------------------------')
  const totalFiles = totalMaps + totalDrawings + totalPhotos
  console.log(
    `${'TOTAL'.padEnd(50)} ${String(totalMaps).padStart(4)}  ${String(totalDrawings).padStart(4)}  ${String(
      totalPhotos,
    ).padStart(5)}  ${String(totalFiles).padStart(5)}  ${formatBytes(totalBytes).padStart(9)}`,
  )
  if (maxFileRel) {
    console.log(`Largest file: ${maxFileRel} (${formatBytes(maxFileBytes)})`)
  }
  if (errors.length > 0) {
    console.error(`\nAUDIT FAILED with ${errors.length} error(s):`)
    for (const e of errors) console.error(`  - ${e}`)
    process.exit(1)
  }
  console.log('\nAUDIT PASSED: 0 orphans, 0 missing files, 0 corrupt assets, all files < 45 MB.')
}

function replaceBlock(content, startMarker, endMarker, inner) {
  const s = content.indexOf(startMarker)
  const e = content.indexOf(endMarker)
  if (s === -1 || e === -1 || e < s) return content
  return `${content.slice(0, s + startMarker.length)}\n${inner}\n${content.slice(e)}`
}

async function cmdIndex(flags) {
  const station = requireStation(flags)
  const stationDir = resolve(REFS_ROOT, station)
  ensureSubmoduleInitialized(stationDir)

  const complexes = listComplexDirs(stationDir)
  let totalMaps = 0
  let totalDrawings = 0
  let totalPhotos = 0
  let totalBytes = 0
  const indexRows = []

  for (const { zone, complex, dir } of complexes) {
    const manifest = loadManifest(dir, station, zone, complex)
    const items = manifest.items || []
    const maps = items.filter((i) => i.category === 'map')
    const drawings = items.filter((i) => i.category === 'drawing')
    const photos = items.filter((i) => i.category === 'photo')
    const bytes = items.reduce((sum, i) => sum + (i.bytes || 0), 0)

    totalMaps += maps.length
    totalDrawings += drawings.length
    totalPhotos += photos.length
    totalBytes += bytes

    indexRows.push(
      `| \`${zone}\` | [${complex}](${zone}/${complex}/README.md) | ${maps.length} | ${drawings.length} | ${photos.length} | ${items.length} | ${formatBytes(bytes)} |`,
    )

    const readmePath = resolve(dir, 'README.md')
    if (existsSync(readmePath)) {
      const md = readFileSync(readmePath, 'utf8')
      const lines = []
      const sections = [
        ['地图（`maps/`）', maps],
        ['设计图纸与规格资料（`drawings/`）', drawings],
        ['实景图（`photos/`）', photos],
      ]
      for (const [title, group] of sections) {
        lines.push(`### ${title}（${group.length} 份）`)
        lines.push('')
        if (group.length === 0) {
          lines.push('_暂缺，待后续补充。_')
        } else {
          lines.push('| 文件 | 楼层/范围 | 说明 | 规格 | 日期 | 来源 |')
          lines.push('| --- | --- | --- | --- | --- | --- |')
          for (const it of group) {
            const spec = it.width
              ? `${it.width}×${it.height} / ${formatBytes(it.bytes)}`
              : it.pages
                ? `${it.pages}p PDF / ${formatBytes(it.bytes)}`
                : formatBytes(it.bytes)
            const escSubject = String(it.subject || '').replace(/\|/g, '\\|')
            lines.push(
              `| [\`${posix.basename(it.file)}\`](${it.file}) | ${it.floor || '-'} | ${escSubject} | ${spec} | ${it.date || '-'} | [原链](${it.sourceUrl}) |`,
            )
          }
        }
        lines.push('')
      }
      const updated = replaceBlock(md, '<!-- AUTO-FILES-START -->', '<!-- AUTO-FILES-END -->', lines.join('\n').trimEnd())
      if (updated !== md) writeFileSync(readmePath, updated, 'utf8')
    }
  }

  const indexPath = resolve(stationDir, 'INDEX.md')
  if (existsSync(indexPath)) {
    const md = readFileSync(indexPath, 'utf8')
    const table = [
      `> 自动统计更新时间：\`${new Date().toISOString().slice(0, 10)}\` · 共 **${complexes.length}** 个商业体/枢纽单元 · **${
        totalMaps + totalDrawings + totalPhotos
      }** 份资料（地图 **${totalMaps}** · 设计图纸 **${totalDrawings}** · 实景图 **${totalPhotos}** · 合计 **${formatBytes(
        totalBytes,
      )}**）`,
      '',
      '| 分区 | 商业体 / 枢纽 | 地图 | 图纸 | 实景 | 合计 | 体积 |',
      '| --- | --- | ---: | ---: | ---: | ---: | ---: |',
      ...indexRows,
      `| **总计** | **${complexes.length} 个单元** | **${totalMaps}** | **${totalDrawings}** | **${totalPhotos}** | **${
        totalMaps + totalDrawings + totalPhotos
      }** | **${formatBytes(totalBytes)}** |`,
    ].join('\n')
    const updated = replaceBlock(md, '<!-- AUTO-INDEX-START -->', '<!-- AUTO-INDEX-END -->', table)
    if (updated !== md) writeFileSync(indexPath, updated, 'utf8')
  }
  console.log(
    `Updated INDEX.md and ${complexes.length} complex README files (maps=${totalMaps}, drawings=${totalDrawings}, photos=${totalPhotos}, size=${formatBytes(totalBytes)}).`,
  )
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2))
  switch (command) {
    case 'extract-seeds':
      await cmdExtractSeeds(flags)
      break
    case 'scan-page':
      await cmdScanPage(flags)
      break
    case 'fetch':
      await cmdFetch(flags)
      break
    case 'audit':
      await cmdAudit(flags)
      break
    case 'index':
      await cmdIndex(flags)
      break
    default:
      console.error('Usage: node tools/refs.mjs <extract-seeds|scan-page|fetch|audit|index> [options]')
      process.exit(1)
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
})
