import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { boarding } from '../../../src/stations/osaka/rail/platformDepartures.ts'
import { carNumber, carDoors, doorCenters, nearestOnTrack, trackAt, tracks } from '../../../src/stations/osaka/rail/rail.ts'
import { onRamp } from '../../../src/core/world.ts'
import { ramps } from '../../../src/stations/osaka/layout.ts'

// Read ink from the UVs actually selected by each door, not every label in the atlas.
globalThis.document = {
  createElement() {
    let x = 0,
      y = 0
    const stack = [],
      ink = []
    const ctx = new Proxy(
      {
        save() {
          stack.push([x, y])
        },
        restore() {
          ;[x, y] = stack.pop()
        },
        translate(u, v) {
          x += u
          y += v
        },
        fillRect(u, v, w, h) {
          if (w >= 90 && h >= 80) ink.push({ x: x + u + w / 2, y: y + v + h / 2, field: ctx.fillStyle })
        },
        lineTo(u, v) {
          ink.push({ x: x + u, y: y + v, edge: true })
        },
        fillText(s, u, v) {
          ink.push({ x: x + u, y: y + v, s })
        },
        roundRect(u, v, w, h) {
          ink.push({ x: x + u + w / 2, y: y + v + h / 2, w, h })
        },
      },
      { get: (o, k) => o[k] ?? (() => ctx) },
    )
    return { ink, getContext: () => ctx }
  },
}

const { boardingArt } = await import('../../../src/stations/osaka/rail/boardingArt.ts')
const views = tracks.map((t) => {
  const parent = new Group()
  parent.position.y = t.y
  const { mark, first } = boarding(t)
  boardingArt(parent, t, mark, first)
  parent.updateMatrixWorld()
  return { t, parent }
})

test('Fixed platform labels reuse a bounded, mipmapped sheet rather than textures per door', () => {
  const maps = new Set()
  for (const { t, parent } of views) {
    if (t.number === 21) {
      assert.equal(parent.children.length,0,'The variable screen shows the boarding positions, not a fixed nine-car mat')
      continue
    }
    assert.ok(parent.children.length > 0 && parent.children.length <= 2)
    for (const mesh of parent.children) {
      assert.ok(mesh.isMesh && mesh.material.map.isCanvasTexture)
      assert.equal(mesh.geometry.groups.length, 0)
      assert.ok(mesh.material.map.generateMipmaps)
      maps.add(mesh.material.map)
    }
  }
  const bytes = [...maps].reduce((sum, m) => sum + (m.image.width * m.image.height * 4 * 4) / 3, 0)
  assert.ok(maps.size <= 2 && bytes < 35e6, String(bytes))
})

function doors({ t, parent }) {
  const stops = doorCenters(t).map((s) => ({ s, ink: [], near: Infinity, far: 0, directRapid8: false }))
  if (t.number === 22) {
    for (const centerS of [-70,-50]) {
      for (const doorOff of t.doors) {
        const s = centerS + doorOff
        if (s >= t.start + 1.5 && s <= t.end - 1.5)
          stops.push({ s, ink: [], near: Infinity, far: 0, directRapid8: true })
      }
    }
  }
  const fullDepth = (t.number >= 3 && t.number <= 10) || t.number === 11 || t.number === 24
  for (const mesh of parent.children) {
    const { position, normal, uv } = mesh.geometry.attributes
    const { width, height, ink } = mesh.material.map.image
    const index = mesh.geometry.index
    const point = (i) => new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => point(index.getX(i + k)))
      assert.ok(b.sub(a).cross(c.sub(a)).y > 0, 'wound toward the platform ceiling')
    }
    for (let i = 0; i < position.count; i += 4) {
      const corners = [0, 1, 2, 3].map((k) => {
        const p = point(i + k)
        assert.ok(Math.abs(p.y - t.y - 0.024) < 0.001 && normal.getY(i + k) > 0.999)
        const { along, cross } = nearestOnTrack(t, p.x, p.z)
        return { along, d: cross * t.side, x: uv.getX(i + k) * width, y: (1 - uv.getY(i + k)) * height }
      })
      const s = corners.reduce((sum, p) => sum + p.along / 4, 0)
      const stop = stops.reduce((a, b) => (Math.abs(a.s - s) < Math.abs(b.s - s) ? a : b))
      for (const p of corners) {
        assert.ok(p.d >= 2.695 && p.d <= (t.stock === 'loop' ? 5.65 : fullDepth ? 4.95 : 3.64))
        assert.ok(Math.abs(p.along - stop.s) <= (t.stock === 'loop' ? 2.12 : fullDepth ? 1.56 : 0.89))
        for (const q of corners) {
          if (p.x < q.x && p.y === q.y) assert.ok((q.along - p.along) * t.side > 0, 'reader right')
          if (p.y < q.y && p.x === q.x) assert.ok(p.d < q.d, 'print faces the aisle')
        }
        stop.near = Math.min(stop.near, p.d)
        stop.far = Math.max(stop.far, p.d)
      }
      const xs = corners.map((p) => p.x),
        ys = corners.map((p) => p.y)
      const left = Math.min(...xs),
        right = Math.max(...xs)
      const top = Math.min(...ys),
        bottom = Math.max(...ys)
      const depth = corners.reduce((sum, p) => sum + p.d / 4, 0)
      for (const p of ink) {
        if (p.x > left && p.x < right && p.y > top && p.y < bottom)
          stop.ink.push({ ...p, along: (s - stop.s) * t.side, depth })
      }
    }
  }
  return stops
}

test('Queue decals including the outer corners are on the platform, never over a stairwell', async () => {
  const { surfaceAt } = await import('../../../src/stations/osaka/world.ts')
  for (const { t, parent } of views)
    for (const mesh of parent.children) {
      const { position } = mesh.geometry.attributes
      for (let i = 0; i < position.count; ++i) {
        const x = position.getX(i), z = position.getZ(i)
        assert.ok(surfaceAt(x, t.y, z), JSON.stringify({ track: t.number, x, z }))
      }
    }
})

test('Every vestibule faces the aisle beyond the tactile strip and reads the correct position or express car', () => {
  for (const view of views) {
    const { t } = view
    if (t.number === 21) continue
    const { mark, first } = boarding(t)
    const numbers = Array.from({ length: t.cars }, (_, i) =>
      carDoors(t, i).map(() => first + carNumber(t, i) - 1),
    ).flat()
    if (t.number === 22) {
      for (const [carNo, centerS] of [
        [1, -70],
        [2, -50],
      ]) {
        for (const doorOff of t.doors) {
          const s = centerS + doorOff
          if (s >= t.start + 1.5 && s <= t.end - 1.5) numbers.push(carNo)
        }
      }
    }
    const isUpgradedExpress = t.number === 11 || t.number === 24
    const fullDepth = (t.number >= 3 && t.number <= 10) || isUpgradedExpress
    const expectedExpressHeading =
      t.number === 11 ? 'サンダーバード 9両' : t.number === 24 ? 'はるか 9両' : t.number === 3 ? 'こうのとり 7両' : undefined
    doors(view).forEach(({ s, near, far, ink, directRapid8 }, i) => {
      const words = ink.map((p) => p.s).filter(Boolean)
      const id = t.number + ' at ' + s
      const towardWell = [-1.5, 0, 1.5].some((offset) => {
        const p = trackAt(t, s + offset, t.side * far)
        return ramps.some((r) => r.to.y === t.y && onRamp(r, p.x, p.z, 0.28))
      })
      const min = t.stock === 'loop' ? 5.4 : fullDepth ? (towardWell ? 3.8 : 4.7) : 3.4
      assert.ok(near < 2.8 && far > min, id + ' depth ' + far)
      assert.deepEqual([...new Set(words.filter((w) => /^\d+$/.test(w)))], [String(numbers[i])], id)
      assert.ok(words.includes(t.stock === 'east' ? '白△' : mark || '号車'), id)
      assert.equal(words.includes('号車'), !mark, id)
      if (t.stock !== 'loop') {
        const expected = directRapid8 ? '直通快速 8両' : expectedExpressHeading ?? (mark ? t.line : t.service)
        assert.ok(words.includes(expected), `${id}: expected ${expected} in ${JSON.stringify(words)}`)
      }
      if (fullDepth) {
        assert.equal(words.filter((w) => w === '降車エリア').length, 1, id)
        assert.ok(ink.filter((p) => p.h > 1.4 * p.w).length >= 16, 'paired shoe marks on ' + id)
      }
      if (isUpgradedExpress) {
        assert.ok(words.includes('降車専用'), id)
      }
    })
  }
})

test('The Loop has footprint rows, a clear exit and separate inner and outer queue legends', () => {
  for (const view of views.filter(({ t }) => t.stock === 'loop')) {
    for (const { s, ink } of doors(view)) {
      const words = ink.map((p) => p.s)
      assert.equal(words.filter((w) => w === '降車エリア').length, 1)
      assert.ok(words.includes('△'))
      const nums = ink.filter((p) => /^\d+$/.test(p.s))
      assert.ok(nums.some((p) => p.depth < 3) && nums.some((p) => p.depth > 5.3))
      assert.ok(ink.filter((p) => p.edge && p.depth > 3.5 && Math.abs(p.along) < 0.35).length >= 18, 'three vector exit arrows')
      assert.ok(ink.filter((p) => p.h > 1.4 * p.w).length >= 24, 'paired shoe marks in rows')
      if (view.t.number === 1) {
        assert.ok(words.includes('大阪環状線内回り') && words.includes('大和路快速'))
        assert.ok(words.includes(s < 0 ? '関空快速' : '紀州路快速'))
      } else {
        assert.ok(words.includes('大阪環状線外回り') && !words.includes('大和路快速'))
      }
    }
  }
})

test('Sakurabashi marks use Q and S/R identifiers, while Kishuji Cars 5-8 drop S and replace retired Direct Rapid with Rapid', () => {
  const inner = views.find(({ t }) => t.number === 1)
  for (const { ink } of doors(inner).filter(({ s }) => s < 0)) {
    const codes = ink.filter((p) => ['Q', 'S', 'R'].includes(p.s))
    assert.ok(codes.every((p) => p.along < -0.48))
    assert.deepEqual(new Set(codes.map((p) => p.s)), new Set(['Q', 'S', 'R']))
    const words = ink.map((p) => p.s)
    assert.ok(words.includes('快速'))
    assert.ok(!words.includes('直通快速'))
  }
  for (const { ink } of doors(inner).filter(({ s }) => s > 0)) {
    const codes = ink.filter((p) => ['Q', 'S', 'R'].includes(p.s))
    assert.deepEqual(new Set(codes.map((p) => p.s)), new Set(['Q', 'R']))
    const words = ink.map((p) => p.s)
    assert.ok(words.includes('紀州路快速') && words.includes('快速'))
    assert.ok(!words.includes('直通快速'))
  }
})

test('the Kishuji half of the long queue switches from the airport blue to Wakayama orange', () => {
  const inner = views.find((v) => v.t.number === 1)
  for (const stop of doors(inner)) {
    const fields = stop.ink.filter((p) => p.field && p.along < -0.48)
    assert.ok(fields.some((p) => p.field === '#128457'))
    assert.ok(fields.some((p) => p.field === (stop.s < 0 ? '#1774b7' : '#dc681e')))
  }
})
