// Local-only, static build. No package dependencies are needed with a built dist.
import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { extname, resolve, sep } from 'node:path'

const dir = fileURLToPath(new URL('../dist/', import.meta.url))
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.ktx2': 'image/ktx2',
  '.jpg': 'image/jpeg',
  '.nav': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
}
const app = createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  const url = req.url.split('?')[0]
  const file = resolve(dir, url === '/' ? 'index.html' : url.slice(1))
  if (!file.startsWith(resolve(dir) + sep) || !/^\/[a-zA-Z0-9./_-]*$/.test(url)) return res.writeHead(400).end()
  const stat = statSync(file, { throwIfNoEntry: false })
  if (!stat?.isFile()) return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': mime[extname(file)] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-cache',
  })
  if (req.method === 'HEAD') return res.end()
  createReadStream(file)
    .on('error', () => res.destroy())
    .pipe(res)
})
app.on('error', (e) => {
  if (e.code === 'EADDRINUSE') app.listen(0, '127.0.0.1')
  else throw e
})
app.on('listening', () => {
  const url = 'http://127.0.0.1:' + app.address().port + '/'
  console.log('JR Station Walk   ' + url + '\nKeep this window open during your visit. Ctrl+C to stop.')
  if (!process.env.OSAKA_NO_OPEN) {
    const opener =
      process.platform === 'win32'
        ? ['explorer.exe', [url], { windowsHide: true, stdio: 'ignore' }]
        : process.platform === 'darwin'
          ? ['open', [url], { stdio: 'ignore' }]
          : process.platform === 'linux'
            ? ['xdg-open', [url], { stdio: 'ignore' }]
            : null
    if (opener) spawn(...opener).on('error', () => {}).unref()
  }
})
app.listen(4188, '127.0.0.1')
