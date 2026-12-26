import { boardQueue } from '../../../src/core/runtime/boardQueue.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Raycaster, SRGBColorSpace, Vector3 } from 'three'

const canvases = []
globalThis.document = {
  createElement: () => {
    const text = [],
      lines = []
    const ctx = new Proxy(
      { fillText: (s) => text.push(s), lineTo: (x, y) => lines.push(x, y) },
      { get: (obj, key) => obj[key] ?? (() => ctx) },
    )
    const el = { getContext: () => ctx, text, lines }
    canvases.push(el)
    return el
  },
}
const { grandVision } = await import('../../../src/stations/osaka/districts/east/grandVision.ts')

function mount() {
  const g = new Group()
  const show = grandVision(g)
  g.updateMatrixWorld(true)
  const hit = (x, y) =>
    new Raycaster(new Vector3(x, y, 1), new Vector3(0, 0, -1), 0, 1).intersectObject(g)[0]?.object
  const face = hit(0, 0)
  return { g, show, hit, face, material: face.material, map: face.material.map }
}

test('Grand Vision has a single 217-inch active picture flanked by permanent 90 mm black strips', () => {
  const { g, face, hit, material, map } = mount()
  const box = new Box3().setFromObject(g)
  assert.ok(box.min.z >= 0 && box.max.z <= 0.008)
  assert.ok(Math.abs(box.min.x + 2.4) < 1e-6 && Math.abs(box.max.x - 2.4) < 1e-6)
  assert.ok(Math.abs(box.min.y + 1.44) < 1e-6 && Math.abs(box.max.y - 1.44) < 1e-6)
  const size = new Box3().setFromObject(face).getSize(new Vector3())
  assert.ok(Math.abs(size.x - 4.8) < 1e-6 && Math.abs(size.y - 2.7) < 1e-6)
  assert.ok(Math.abs(size.length() / 0.0254 - 217) < 0.2)
  for (const x of [-2.399, 2.399]) {
    for (const d of [-1, 1]) {
      assert.equal(hit(x, d * 1.349), face)
      for (const y of [1.351, 1.439]) {
        const band = hit(x, d * y)
        assert.equal(band.material.color.getHex(), 0)
        assert.equal(band.material.map, null)
      }
      assert.equal(hit(x, d * 1.441), undefined)
    }
  }
  assert.equal(g.children.filter((o) => o.material?.map).length, 1)
  assert.equal(material.toneMapped, false)
  assert.ok(map.isCanvasTexture)
  assert.equal(map.colorSpace, SRGBColorSpace)
  assert.deepEqual([map.image.width, map.image.height], [1920, 1080])
})

test('Seven travel posters and three public messages fade through black in the 180-second example roll', () => {
  const before = canvases.length
  const { show, material, map } = mount()
  const { text } = map.image
  const first = text.slice()
  assert.ok(first.includes('大阪城'))
  const initial = map.version
  for (const t of [0, 0.01, 7, 15]) {
    show(t)
    assert.equal(material.color.r, 1)
    assert.equal(map.version, initial)
    assert.deepEqual(text, first)
  }

  // The walk opens 17 seconds into the example roll. Start with the next full cycle.
  let start = 163
  const frames = new Set()
  for (const [duration, caption] of [
    [15, '大阪駅'],
    [19, '大阪城'],
    [19, '京都'],
    [19, '神戸'],
    [15, '点字ブロック'],
    [19, '宮島'],
    [19, '琵琶湖'],
    [19, '姫路城'],
    [19, '瀬戸内'],
    [17, '歩きスマホ'],
  ]) {
    const offset = text.length
    const version = map.version
    show(start)
    assert.equal(material.color.getHex(), 0)
    const frame = text.slice(offset)
    assert.ok(frame.join('').includes(caption))
    frames.add(frame.join(''))
    if (caption === '大阪城') assert.deepEqual(frame, first)
    for (const dt of [1, 2, duration - 2, duration - 1]) {
      show(start + dt)
      const light = dt === 1 || dt === duration - 1 ? 0.5 : 1
      assert.deepEqual(material.color.toArray(), [light, light, light])
      assert.equal(material.map, map)
      assert.equal(map.version, version + 1)
      assert.equal(text.length, offset + frame.length)
    }
    start += duration
  }
  assert.equal(frames.size, 10)
  assert.equal(canvases.length, before + 1)
})

test('Travel illustrations change geometry, not just lettering, and repeat exactly on the next roll', () => {
  const { show, map } = mount()
  const { lines } = map.image
  const first = lines.slice()
  const drawings = new Set([first.join()])
  for (const t of [20, 40, 75, 92, 114, 134]) {
    lines.length = 0
    show(t)
    drawings.add(lines.join())
  }
  assert.equal(drawings.size, 7)
  lines.length = 0
  show(180)
  assert.deepEqual(lines, first)
})

test('The station clock blanks the display from midnight to 06:00 and seeks without replaying missed frames', () => {
  const { show, material, map } = mount()
  const initial = map.version
  for (const t of [342 * 60, 360 * 60, 702 * 60 - 0.01]) {
    show(t)
    assert.equal(material.color.getHex(), 0)
    assert.equal(map.version, initial)
  }
  show(702 * 60)
  assert.equal(material.color.r, 1)
  show(702 * 60 + 180 * 41 + 40)
  assert.equal(map.version, initial + 1)
  assert.ok(map.image.text.includes('神戸'))
})

function playback() {
  const controller = new AbortController()
  const messages = [], uploads = []
  const worker = { postMessage(job) { messages.push(job) } }
  const queue = boardQueue(controller.signal, (texture) => {
    uploads.push(texture)
    texture.onUpdate?.(texture)
  }, worker)
  const g = new Group()
  const show = grandVision(g, queue.request)
  const display = g.children.find(o => o.material?.map).material
  function step(t) {
    show(t)
    queue.step()
  }
  function reply(name) {
    const image = { name, width: 1920, height: 1080, closed: 0, close() { this.closed++ } }
    worker.onmessage({ data: image })
    queue.step()
    return image
  }
  return { step, reply, queue, display, messages, uploads, controller, worker }
}

test('Grand Vision prepares one picture behind the fade, then switches at the exact 17 s and 36 s boundaries', t => {
  const { step, reply, display, messages, uploads, controller } = playback()
  t.after(() => controller.abort())
  const first = display.map
  let retired = 0
  first.addEventListener('dispose', () => retired++)
  step(0)
  step(14.99)
  assert.deepEqual(messages, [])
  step(15)
  step(15.5)
  assert.equal(messages.length, 1)
  const kyoto = reply('Kyoto')
  assert.equal(uploads.length, 1)
  assert.notEqual(uploads[0], first)
  assert.equal(uploads[0].image, kyoto)
  step(16)
  assert.equal(display.color.r, 0.5)
  assert.equal(display.map, first)
  step(17)
  const second = display.map
  assert.equal(retired, 1)
  second.addEventListener('dispose', () => retired++)
  assert.equal(display.color.r, 0)
  assert.equal(second.image, kyoto)
  assert.equal(second.colorSpace, first.colorSpace)
  assert.equal(second.anisotropy, first.anisotropy)
  assert.equal(uploads.length, 1)
  step(33.98)
  step(34)
  const kobe = reply('Kobe')
  assert.equal(messages.length, 2)
  assert.notDeepEqual(messages[0], messages[1])
  step(35.99)
  assert.equal(display.map, second)
  assert.equal(uploads.length, 2)
  step(36)
  assert.equal(display.map, first)
  assert.equal(retired, 2)
  assert.equal(display.map.image, kobe)
  assert.equal(display.color.r, 0)
  step(37)
  assert.equal(display.color.r, 0.5)
  step(38)
  assert.equal(display.color.r, 1)
  assert.equal(uploads.length, 2)
  controller.abort()
  assert.equal(kyoto.closed, 1)
  assert.equal(kobe.closed, 1)
})

test('Grand Vision seeks locally on missed deadlines, ignores late replies and cancels at visit exit', () => {
  const { step, reply, display, messages, controller } = playback()
  step(15)
  const front = display.map
  step(17.05)
  assert.equal(display.map, front)
  assert.ok(front.image.text.includes('京都'))
  reply('late Kyoto')
  step(18)
  assert.equal(display.map, front)
  step(34)
  step(56)
  assert.ok(display.map.image.text.join('').includes('点字ブロック'))
  const text = display.map.image.text.slice()
  reply('late Kobe')
  step(57)
  assert.deepEqual(display.map.image.text, text)
  step(342 * 60)
  assert.equal(display.color.r, 0)
  step(68.5)
  assert.equal(messages.length, 3)
  controller.abort()
  assert.equal(reply('after exit').closed, 1)
})

test('A failed poster worker paints the standby texture without corrupting the on-screen image', t => {
  const { step, display, worker, controller, uploads } = playback()
  t.after(() => controller.abort())
  const start = display.map
  step(15)
  worker.onmessage({ data: null })
  step(16)
  assert.equal(display.map, start)
  assert.equal(uploads.length, 1)
  assert.notEqual(uploads[0], start)
  step(17)
  assert.ok(display.map.image.text.includes('京都'))
  step(34)
  assert.ok(display.map.image.text.includes('京都'))
  step(36)
  assert.ok(display.map.image.text.includes('神戸'))
})
