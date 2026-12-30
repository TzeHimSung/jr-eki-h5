import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { localPoint, rampPoint, beltCenter, beltDirections } from '../../../src/core/world.ts'
import { escalatorBanks, amenities } from '../../../src/stations/osaka/station/midoBeltsLayout.ts'
import osm from '../../../public/stations/osaka/street.json' with { type: 'json' }
const words = new Set()
const prints = []
globalThis.document = { createElement() {
  let panel
  const ctx = new Proxy({
    clip() {
      panel = []
      prints.push(panel)
    },
    fillText(s) {
      words.add(s)
      panel?.push(s)
    },
  }, { get: (o, k) => o[k] ?? (() => ctx) })
  return { getContext: () => ctx }
} }
const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
const { stationExits } = await import('../../../src/stations/osaka/station/landingRails.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const scene = new T.Scene(),
  inside = halls(scene),
  signs = wayfinding(scene),
  rail = stationExits(scene, osm)
function see(b, y = 0) {
  const p = { x: b.x, z: b.z, y }
  inside(0, p)
  signs(p)
  rail(p)
  scene.updateMatrixWorld(true)
}
function cast(root, p, d, len, glass = false) {
  const items = []
  root.traverseVisible((o) => {
    if (o.isMesh && (glass || !o.material.transparent)) items.push(o)
  })
  return new T.Raycaster(new T.Vector3(...p), new T.Vector3(...d).normalize(), 0, len).intersectObjects(
    items,
    false,
  )[0]
}
const line = (s, u, y, v) => {
  const [x, z] = localPoint(s.x, s.z, s.yaw, u, v)
  return [x, y, z]
}
const dir = (s, u, y, v) => line({ x: 0, z: 0, yaw: s.yaw }, u, y, v)
test('JR 36–43 read as eight banks, with one fitted sign over each end rather than overlapping boards per lane', () => {
  for (const b of escalatorBanks) {
    see(b)
    assert.ok(!words.has(String(b.id)), 'No diagram-only stair number on the physical sign: ' + b.id)
    const root = scene.getObjectByName('Midosuji escalator hall')
    for (const high of [false, true]) {
      see(b, high ? 6 : 0)
      const faces = new Set()
      for (const u of [0, 0.69 * b.halfWidth, -0.69 * b.halfWidth]) {
        const a = line(b, u, high ? 8.943 : 2.956, high ? 14.7 : -2.52)
        const h = cast(root, a, dir(b, 0, 0, high ? -1 : 1), 3.14)
        assert.ok(h?.object.material.map?.isCanvasTexture, JSON.stringify([b.id, high, h?.point]))
        faces.add(h.object)
      }
      assert.equal(faces.size, 1)
    }
  }
  for (const label of ['9・10', '7・8', '5・6', '3・4', 'JR京都線', 'JR神戸線', 'JR宝塚線', '御堂筋口・南口'])
    assert.ok(words.has(label), label)
  assert.ok(words.has('下り専用'), '37 is the only bank with two outbound belts')
  see({ x: 429, z: -110 }, 0)
  assert.equal(scene.getObjectByName('Midosuji escalator hall').visible, false)
})
test('Both Midosuji banks show each westbound branch, with the local Takarazuka service on 6 only', () => {
  for (const pair of ['3・4', '5・6']) {
    const panels = prints.filter((row) => row.includes(pair))
    assert.equal(panels.length, 2, pair)
    for (const panel of panels) {
      assert.deepEqual(panel.filter((s) => s === 'A' || s === 'G'), pair === '3・4' ? ['G', 'A'] : ['A', 'G'])
      for (const s of ['JR神戸線', 'JR宝塚線', '三ノ宮・姫路方面', 'Sannomiya, Himeji'])
        assert.ok(panel.includes(s), pair + ' ' + s)
      assert.ok(panel.some((s) => s.includes(pair === '3・4' ? '福知山' : '三田')))
      assert.ok(panel.some((s) => s.includes(pair === '3・4' ? 'Fukuchiyama' : 'Sanda')))
      for (const s of ['6番のみ', 'Track 6 only']) assert.equal(panel.includes(s), pair === '5・6')
    }
  }
  const nine = prints.filter((row) => row.includes('9・10'))
  assert.equal(nine.filter((row) => row.includes('Down only') && row.includes('上りは奥')).length, 1)
  assert.equal(nine.filter((row) => row.includes('新大阪・高槻・京都方面')).length, 1)
})
test('The ground-side return face splits Midosuji and South by direction rather than showing a second descent', () => {
  for (const b of escalatorBanks) {
    see(b)
    const root = scene.getObjectByName('Midosuji escalator hall')
    const face = cast(root, line(b, 0, 2.956, 1.2), dir(b, 0, 0, -1), 2)
    const meta = face?.object.material.userData.signMeta
    const mido = b.id === 41 ? 'up' : b.platform >= 7 ? 'upRight' : 'upLeft'
    assert.deepEqual(meta?.arrows, [mido, 'right'], '1F bank ' + b.id)
    for (const label of ['御堂筋出口', '南出口']) assert.ok(meta.texts.includes(label))
  }
})

test('The two poster wells carry 24 visible, level, independently positioned graphics on uninterrupted walls', () => {
  for (const b of escalatorBanks) {
    see(b, 3)
    const root = scene.getObjectByName('Midosuji escalator hall')
    assert.ok(root)
    for (const s of [-1, 1]) {
      const look = dir(b, s, 0, 0)
      for (const [z, y] of [
        [1.85, 3],
        [4.6, 3.98],
        [6.43, 4.8],
        [8.26, 5.63],
        [9.49, 6.57],
        [10.71, 7.68],
      ]) {
        const hit = cast(root, line(b, 0, y, z), look, b.halfWidth + 0.11)
        assert.ok(
          hit && Math.abs(hit.distance - b.halfWidth) < 0.068,
          JSON.stringify([b.id, s, z, y, hit?.point]),
        )
        const printed = b.id === 38 || b.id === 40
        assert.equal(!!hit.object.material.map?.isCanvasTexture, printed, JSON.stringify([b.id, z]))
        if (printed) assert.ok(Math.abs(hit.distance - b.halfWidth + 0.026) < 0.002)
      }
    }
  }
})
test('Every powered lane has a clear approach, full rising clearance and a protected outer side', () => {
  for (const b of escalatorBanks)
    for (const r of b.ramps)
      for (const d of beltDirections(r)) {
        see(r.from)
        const lane = beltCenter(r, d)
        for (const dx of [-0.177, 0.177])
          for (const h of [0.66, 1.57, 2.044]) {
            for (const [u, v] of [
              [-1.55, 0],
              [0, r.length],
              [r.length, r.length + 1.55],
            ]) {
              const a = rampPoint(r, u, lane + dx),
                end = rampPoint(r, v, lane + dx)
              const vec = [end.x - a.x, Math.min(6, end.y) - Math.max(0, a.y), end.z - a.z]
              const hit = cast(scene, [a.x, h + Math.max(0, a.y), a.z], vec, Math.hypot(...vec), true)
              assert.ok(!hit, JSON.stringify([b.id, d, u, h, hit?.point, hit?.object.parent.name]))
            }
          }
        const cover = cast(scene, line(b, 0, 1.694, -0.625), [0, 1, 0], 3.51)
        assert.ok(cover && cover.point.y < 4.56)
      }
})
test('The colour coded service vestibules face east in the two gaps between banks, ending before the private rooms', () => {
  see(amenities[0])
  const root = scene.getObjectByName('Midosuji escalator hall')
  assert.ok(root && words.has('女子トイレ') && words.has('男子トイレ'))
  for (const s of amenities) {
    const front = dir(s, 0, 0, -1)
    for (const u of [s.opening, s.opening + 0.644, s.opening - 0.644]) {
      const hit = cast(root, line(s, u, 1.414, 1.193), front, 4.395, true)
      assert.ok(Math.abs(hit?.distance - 1.193 - s.lobby) < 0.19, JSON.stringify(hit?.point))
    }
    for (const u of [-0.429, 0.34]) {
      const h = cast(root, line(s, s.opening + u, 0.394, 2.217), [0, -1, 0], 0.391)
      assert.ok(h?.point.y >= 0.007)
    }
  }
})

test('At 1F the raised line actually connects both service lobbies to the aisle and the two end stairs', () => {
  see(amenities[0])
  const g = scene.getObjectByName('Midosuji escalator hall')
  for (const [x, z] of [
    [78.851, -44.133],
    [78.851, -27.556],
    [78.851, 3.47],
    [78.851, 25.715],
    [75.918, 27.042],
    [82.337, -44.643],
    ...amenities.map((a) => localPoint(a.x, a.z, a.yaw, a.opening - 0.822, 1.287)),
  ]) {
    const h = cast(g, [x, 0.213, z], [0, -1, 0], 0.212)
    assert.ok(h?.point.y >= 0.028, JSON.stringify([x, z, h?.point]))
  }
  const bounds = new T.Box3().setFromObject(g)
  assert.ok(bounds.min.y > -0.116 && bounds.max.y < 11.1, JSON.stringify(bounds))
})

test('All 20 upper approaches have a raised warning pad beyond the end of each newel', () => {
  for (const site of escalatorBanks)
    for (const r of site.ramps)
      for (const d of beltDirections(r)) {
        see(site, 6)
        const p = rampPoint(r, r.length + 1.1, beltCenter(r, d))
        const pad = cast(scene, [p.x, 6.22, p.z], [0, -1, 0], 0.216)
        assert.ok(pad?.point.y > 6.02 && pad.point.y < 6.081, JSON.stringify([site.id, p, pad?.point]))
      }
})
