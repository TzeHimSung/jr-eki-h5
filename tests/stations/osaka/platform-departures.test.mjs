import test from 'node:test'
import assert from 'node:assert/strict'
import { trackAt, tracks, trainState, clockText, nextDepartures } from '../../../src/stations/osaka/rail/rail.ts'
import {
  platformRows,
  boarding,
  trackOnLeft,
  displayEnglish,
} from '../../../src/stations/osaka/rail/platformDepartures.ts'

const rail = (n) => tracks.find((t) => t.number === n)

test('five Loop Line rows, the four shared JR Kyoto rows and three Thunderbird rows refer to actual trains', () => {
  for (const n of [1, 2, 3, 5, 7, 9, 11, 21, 22, 23, 24]) {
    const sources = n === 22 || n === 23 ? [22, 23] : n > 2 && n < 11 ? [n, n + 1] : [n]
    const count = n < 3 ? 5 : n === 11 ? 3 : 4
    for (const time of [0, 5.99, 6, 18.99, 19, 48, 126.91, 340.52, 763.7, 20519.91, 20520, 26791]) {
      const rows = platformRows(n, time)
      const expected = []
      for (const number of sources) {
        for (const occ of nextDepartures(number, time, count)) expected.push([number, occ.departure])
      }
      assert.deepEqual(
        rows.map(({ track, departure }) => [track.number, departure]),
        expected.sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, count),
        'P' + n + ' @ ' + time,
      )
      for (const { track: t, departure } of rows) {
        assert.ok(departure > time)
        assert.equal(trainState(t, departure - 0.1).departure, departure)
      }
    }
  }
  assert.equal(clockText(platformRows(7, 20518)[0].departure).slice(0, 2), '00')
})

test('combined signs reverse the arrow to each train across the two faces, including after a curve', () => {
  for (const t of tracks) {
    const s = t.y > 0 ? -53 : -40
    const p = trackAt(t, s)
    const standing = trackAt(t, s, 4 * t.side)
    for (const face of [-1, 1]) {
      const left = { x: face * Math.sin(p.yaw), z: face * Math.cos(p.yaw) }
      const toward = left.x * (p.x - standing.x) + left.z * (p.z - standing.z)
      assert.equal(trackOnLeft(t, face), toward > 0, 'track ' + t.number)
    }
  }
})

test('only 3–10 show This Train in the slot column; the approach message clears at arrival', () => {
  for (const t of tracks) {
    const n = t.number < 3 || t.number > 10 ? t.number : t.number - (1 - (t.number % 2))
    const [first, second] = nextDepartures(t.number, 0, 2)
    const at = (dt) => platformRows(n, first.departure + dt).find((r) => r.track === t)
    assert.equal(at(-37).state, 'arriving')
    assert.equal(at(-32).state, n >= 3 && n < 11 ? 'here' : 'next')
    assert.equal(at(-1).state, n >= 3 && n < 11 ? 'here' : 'next')
    assert.equal(at(0.04).state, 'next')
    assert.equal(at(0.04).departure, second.departure)
    assert.ok(
      platformRows(n, first.departure - 1)
        .filter((r) => r.track === t)
        .slice(1)
        .every((r) => r.state === 'next'),
    )
  }
})

test('Umekita alternates real 22/23 trains in time order, never implies the opposite train is on this track', () => {
  for (const time of [0, 36, 51.8, 53.2, 79, 111, 118, 242, 300]) {
    const a = platformRows(22, time),
      b = platformRows(23, time)
    assert.deepEqual(
      a.map((r) => r.departure),
      b.map((r) => r.departure),
    )
    for (const [i, r] of a.entries()) {
      const peer = r.track.number === 22 ? b[i] : a[i]
      assert.equal(peer.state, 'other')
      assert.equal(peer.track, r.track)
    }
  }
})

test('boarding symbols distinguish 323, the four-door locals and the offset Takarazuka and Osaka Higashi stops', () => {
  for (const t of tracks) {
    const { mark, first } = boarding(t)
    if (t.doors.length === 2) assert.equal(mark, '')
    else if (t.stock === 'local' || t.stock === 'loop') assert.equal(mark, '○')
    else if (t.number === 4) assert.equal(mark, '↑')
    else assert.equal(mark, '△')
    assert.ok(first >= 1 && first + t.cars - 1 <= 12)
    if (t.number === 4 || t.stock === 'east') assert.equal(first, 3)
    if (t.number === 9) assert.deepEqual([first,t.cars],[1,12])
  }
  for (const n of [1, 3, 7, 21, 23, 24]) {
    const modes = Array.from({ length: 21 }, (_, i) => displayEnglish(n, i))
    assert.ok(modes[0] === false && modes.includes(true))
    assert.equal(modes[0], modes[10])
  }
})
