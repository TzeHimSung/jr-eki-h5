import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { resolve } from 'node:path'
import { parseStationArgs } from '../stations.mjs'
import { summarize } from './stats.mjs'
import assert from 'node:assert/strict'
const { stationId, rest } = parseStationArgs()
assert(
  rest.every((s) => ['--4k', '--edge', '--smoke', '--shots'].includes(s)),
  'Unknown replay argument',
)
const channel = rest.includes('--edge') ? 'msedge' : 'chrome',
  high = rest.includes('--4k')
const tag = [channel, high ? '2160p' : '1440p', Date.now()].join('-'),
  out = 'gpu/' + tag
const source = import.meta.dirname
process.chdir(resolve('.cache/webgpu', stationId))
console.log('Replay in', resolve(out))
mkdirSync(out, { recursive: true })
const server = createServer((req, res) => {
  if (req.url === '/favicon.ico') return res.writeHead(204).end()
  if (req.url === '/') {
    res.setHeader('Content-Type', 'text/html')
    return res.end('<!doctype html><title>Osaka WebGPU lit GI benchmark</title>')
  }
  if (!/^\/(?:[a-z]+\.(?:wgsl|js)|pack\/[a-z0-9]+\.(?:json|bin))$/.test(req.url)) return res.writeHead(404).end()
  try {
    const common = /^\/(atlas|cull|compact|depth|min|tone)\.wgsl$/.test(req.url)
    const dir = common ? resolve(source, '../../src/core/runtime') : req.url.startsWith('/pack/') ? '.' : source
    res.end(readFileSync(resolve(dir, '.' + req.url)))
  } catch {
    res.writeHead(404).end()
  }
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))
let b
try {
  b = await chromium.launch({ channel, headless: true })
  const p = await b.newPage()
  p.on('console', (m) => console.log(m.type(), m.text().slice(0, 1200)))
  p.on('pageerror', (e) => console.error(e))
  await p.goto('http://127.0.0.1:' + server.address().port + '/')
  await p.addScriptTag({ path: resolve(source, 'bench.js') })
  const opts = {
    channel,
    version: b.version(),
    repeat: 8,
    limit: rest.includes('--smoke') ? 1 : 32,
    from: 0,
    save: rest.includes('--shots'),
    width: high ? 3840 : 2560,
    height: high ? 2160 : 1440,
  }
  await p.exposeFunction('saveRow', (r) => {
    writeFileSync(out + '/' + r.k + '.json', JSON.stringify(r))
    console.log(r.k, r.name ?? '', r.report ?? r.options)
  })
  await p.exposeFunction('saveImg', (k, s) => {
    if (!/^[a-z0-9-]+$/.test(k)) throw Error('image')
    writeFileSync(out + '/' + k + '.png', Buffer.from(s.split(',').pop(), 'base64'))
  })
  await p.evaluate((options) => runLit(options), opts)
  summarize(tag)
} finally {
  await b?.close()
  server.close()
}
