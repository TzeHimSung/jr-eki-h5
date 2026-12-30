import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, Raycaster, Scene, Vector3 } from 'three'
import { bridgeLine } from '../../../src/stations/osaka/station/jrGateLayout.ts'

const ctx = new Proxy({}, { get: () => () => ctx })
globalThis.document = { createElement: () => ({ getContext: () => ctx }) }
const { bridgeConcourseArt } = await import('../../../src/stations/osaka/station/bridgeConcourseArt.ts')
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const { stationUnderpass } = await import('../../../src/stations/osaka/districts/underground/stationUnderpass.ts')
const scene = new Scene()
const update = bridgeConcourseArt(scene)
const signsAt = wayfinding(scene)
const basement = new Group()
basement.position.y = -6
scene.add(basement)
stationUnderpass(basement)

const north = new Vector3(0, 0, -1)
const south = new Vector3(0, 0, 1)
const east = new Vector3(1, 0, 0)
const west = new Vector3(-1, 0, 0)

function face(x, y, z, heading, level) {
  const start = new Vector3(x, y, z).addScaledVector(heading, -3.1)
  const player = { x: start.x, y: level, z: start.z }
  update(player)
  signsAt(player)
  scene.updateMatrixWorld(true)
  const signs = []
  scene.traverseVisible((m) => {
    if (m.material?.userData.signMeta) signs.push(m)
  })
  return new Raycaster(start, heading, 0, 3.3).intersectObjects(signs, false)[0]?.object.material.userData.signMeta
}

function board(x, y, z, heading, level = bridgeLine.y) {
  const sign = face(x, y, z, heading, level)
  assert.ok(sign, 'missing face at ' + [x, z, heading.x, heading.z])
  return sign
}

test('Both approaches point across the public bridge to the turnstiles, never towards the west windows', () => {
  for (const [z, heading] of [
    [-9.5, south],
    [-9.5, north],
    [11.5, north],
  ]) {
    const sign = board(2.8, 15.18, z, heading)
    assert.match(sign.texts.join(' '), /連絡橋口/)
    const rightX = -heading.z
    const side = (bridgeLine.x - 2.8) * rightX > 0 ? 'right' : 'left'
    assert.deepEqual(sign.arrows, [side], 'facing ' + (heading === south ? 'south' : 'north') + ' at z=' + z)
  }
  const plaza = board(2.8, 15.18, 11.5, south)
  assert.match(plaza.texts.join(' '), /South Gate/)
  assert.deepEqual(plaza.arrows, ['up'])
})

test('From the north, the split sign distinguishes the gate on the left from the straight route to South Gate', () => {
  const approach = board(-4.2, 15.22, -26, south)
  assert.match(approach.texts.join(' '), /連絡橋口.*South Gate/)
  assert.deepEqual(approach.arrows, ['upLeft', 'up'])
  const reverse = board(-4.2, 15.22, -26, north)
  assert.match(reverse.texts.join(' '), /LUCUA/)
  assert.deepEqual(reverse.arrows, ['up'])
})

test('The OSC junction directs northbound travellers left to the public toilets and right to the J lockers', () => {
  const front = board(-6.2, 15.36, -64.2, north)
  assert.deepEqual(front.arrows, ['left', 'left', 'up', 'up', 'upRight', 'right', 'up'])
  assert.match(front.texts.join(' '), /お手洗.*Restrooms.*LUCUA.*案内所.*コインロッカー.*Coin Lockers/)
  const back = board(-6.2, 15.36, -64.2, south)
  assert.match(back.texts.join(' '), /Bridge Gate.*South Gate Bldg\./)
  assert.deepEqual(back.arrows, ['up', 'up', 'up'])
})

for (const [name, x, y, z, level, outbound, inbound] of [
  [
    'South Gate deck at 15/16',
    0,
    9.4,
    79,
    6,
    [south, /Daimaru Umeda.*South Gate/],
    [north, /JR Osaka Station.*Toki-no-Hiroba/],
  ],
  [
    'Y11 to Sakurabashi',
    -101,
    -2.59,
    231,
    -6,
    [south, /Nishi-Umeda.*Dojima/],
    [north, /JR Osaka Station.*Sakurabashi/],
  ],
  ['Central North junction', -3, -2.84, -72, -6, [east, /Midosuji.*Hankyu/], [west, /Grand Front.*Umekita/, 'right']],
  ['Midosuji approach', 55, -2.84, -72, -6, [east, /Yodobashi/], [west, /JR Osaka Central North/]],
  ['North mall corridor', 55, -2.84, -97, -6, [east, /LINKS UMEDA.*Hankyu/], [west, /Grand Front.*Umekita/]],
  ['Grand Front link', -4, -2.84, -110, -6, [north, /Umekita.*Grand Front/], [south, /JR Osaka Central North/]],
  [
    'Umekita gate connection',
    -95,
    -2.84,
    -133,
    -6,
    [east, /Umekita Plaza.*Midosuji/],
    [west, /JR Umekita Underground Gate/],
  ],
  ['Daimaru to Hanshin', 85, -2.84, 141, -6, [east, /Hanshin.*Whity/], [west, /Daimaru.*JR Osaka/]],
]) {
  test(name + ' shows the onward destination on each approach', () => {
    for (const [heading, destination, arrow = 'up'] of [outbound, inbound]) {
      const sign = board(x, y, z, heading, level)
      assert.match(sign.texts.join(' '), destination)
      assert.deepEqual(sign.arrows, [arrow])
    }
  })
}

test('The Umekita connection has no second sign buried in the cascade basin', () => {
  for (const heading of [north, south]) assert.equal(face(-100, -2.59, -143, heading, -6), undefined)
})

test('Fixed stair signs give JR line directions instead of the first train of the simulation', () => {
  const rows = new Map()
  scene.traverse((m) => {
    const sign = m.material?.userData.signMeta
    if (sign?.role !== 'jr-platform-entry') return
    for (let i = 0; i < sign.texts.length; i += 4) {
      const [number, line, direction, english] = sign.texts.slice(i, i + 4)
      assert.notEqual(line, direction, 'repeated heading at ' + number)
      const text = [line, direction, english].join(' ')
      if (rows.has(number)) assert.equal(text, rows.get(number))
      rows.set(number, text)
    }
  })
  const directions = [
    [1, /内回り.*西九条.*弁天町.*Bentencho/],
    [2, /外回り.*京橋.*鶴橋.*Kyobashi/],
    [3, /宝塚線.*神戸線.*三ノ宮.*Himeji/],
    [4, /宝塚線.*神戸線.*三ノ宮.*Himeji/],
    [5, /神戸線.*三ノ宮.*Sannomiya/],
    [6, /神戸線.*宝塚線.*三田.*Sanda/],
    ...[7, 8, 9, 10].map((n) => [n, /京都線.*新大阪.*高槻.*Shin-Osaka/]),
    [11, /特急.*敦賀.*Tsuruga/],
    [21, /はるか.*くろしお.*関西空港.*和歌山.*Wakayama/],
    [22, /新大阪.*放出.*久宝寺.*Kyuhoji/],
    [23, /新大阪.*放出.*久宝寺.*Kyuhoji/],
    [24, /はるか.*くろしお.*新大阪.*京都.*Shin-Osaka/],
  ]
  for (const [number, pattern] of directions) assert.match(rows.get(String(number)), pattern, 'track ' + number)
})
