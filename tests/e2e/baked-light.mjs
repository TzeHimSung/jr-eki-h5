// Exercise the real WebGL2 material hook, independently of the station art.
// The blocker is present only in the offline scene. There is no live caster.
import assert from 'node:assert/strict'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { BoxGeometry, Mesh, MeshStandardMaterial, Scene } from 'three'
import { bakeLight, encodeLight } from '../../tools/lib/lightBake.mjs'

const base = -4.35, upstairs = -2
const surfaces = [base, upstairs].map(y => ({
  y, rings: [[[-15, 1], [-1, 1], [-1, 15], [-15, 15], [-15, 1]]],
}))
const source = new Scene()
const wall = new Mesh(new BoxGeometry(0.6, 2, 9), new MeshStandardMaterial({ color: 0xff0000 }))
wall.castShadow = true
wall.position.set(-6, base + 1, 8)
source.add(wall)
const file = gzipSync(encodeLight(bakeLight(source, { surfaces }, {
  key: [-8, 26, -7], fillDirection: [1, 2, 1], tier: () => 2,
  zone: () => ({ sun: [0xffffff, 1], hemi: [0xffffff, 0xffffff, 1], fill: [0xffffff, 0.5] }),
})))
const app = await createServer({
  server: { host: '127.0.0.1', port: 5283, watch: null },
  optimizeDeps: { entries: [], include: ['three'] },
  plugins: [{
    name: 'lighting-fixture',
    resolveId(id) { if (id === '/fixture.js') return id },
    load(id) {
      if (id === '/fixture.js') return `export * as T from 'three'
        export { loadBakedLight } from '/src/core/bakedLight.ts'`
    },
  }],
})
let browser
try {
  await app.listen()
  browser = await chromium.launch({ channel: process.env.BROWSER || 'chrome', headless: true })
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', e => { if (e.type() === 'error') errors.push(e.text()) })
  await page.route('**/probe.html', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
  await page.route('**/probe.gi', route => route.fulfill({ contentType: 'application/octet-stream', body: file }))
  await page.goto(app.resolvedUrls.local[0] + 'probe.html')
  const result = await page.evaluate(async ({ base, upstairs }) => {
    const { T, loadBakedLight } = await import('/fixture.js')
    const renderer = new T.WebGLRenderer(), visit = new AbortController()
    const atlas = await loadBakedLight('/probe.gi', visit.signal, renderer.capabilities.maxTextureSize)
    const camera = new T.OrthographicCamera(-8, 8, 8, -8, 0.1, 30)
    camera.position.set(-8, 8, 8)
    camera.up.set(0, 0, -1)
    camera.lookAt(-8, base, 8)
    const scene = new T.Scene(), key = new T.DirectionalLight(0xffffff, 1.7)
    key.position.set(...atlas.key)
    const floor = new T.Mesh(new T.PlaneGeometry(16, 16), new T.MeshStandardMaterial())
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(key, floor)
    atlas.bind(scene)
    const target = new T.WebGLRenderTarget(256, 256)
    renderer.setRenderTarget(target)
    const sample = (x, y, z) => {
      floor.position.set(-8, y, 8)
      renderer.render(scene, camera)
      const pixel = new Uint8Array(4)
      renderer.readRenderTargetPixels(target, Math.floor((16 + x) * 16), Math.floor((16 - z) * 16), 1, 1, pixel)
      return Array.from(pixel.slice(0, 3))
    }
    const dark = sample(-5.45, base, 8), above = sample(-5.45, upstairs, 8), lit = sample(-12, base, 8)
    key.intensity = 0
    const red = sample(-7.5, base, 8), black = sample(-7.5, upstairs, 8)
    visit.abort()
    const reset = sample(-7.5, base, 8)
    const error = renderer.getContext().getError()
    target.dispose()
    renderer.dispose()
    return { dark, above, lit, red, black, reset, error }
  }, { base, upstairs })
  console.log('Linear RGB8', result)
  assert.deepEqual(errors, [])
  assert.equal(result.error, 0)
  assert.ok(result.lit[1] > 80 && result.dark[1] < result.lit[1] * 0.3)
  assert.ok(Math.abs(result.above[1] - result.lit[1]) <= 1)
  assert.ok(result.red[0] > 4 && result.red[1] === 0 && result.red[2] === 0)
  assert.deepEqual(result.black, [0, 0, 0])
  assert.deepEqual(result.reset, result.black)
} finally {
  await browser?.close()
  await app.close()
}
