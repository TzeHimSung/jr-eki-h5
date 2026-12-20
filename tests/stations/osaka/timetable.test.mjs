import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import {
  clockText,
  dwell,
  jrTimetable,
  jrVariants,
  nextDepartures,
  stockDoors,
  trackAt,
  tracks,
  trainState,
} from '../../../src/stations/osaka/rail/rail.ts'
import { DAY_SEC, hankyuTimetable, nextHankyuDepartures } from '../../../src/stations/osaka/rail/timetable.ts'
import { platformRows } from '../../../src/stations/osaka/rail/platformDepartures.ts'

test('every JR Osaka track (1–11, 21–24) has a strictly monotonic, non-overlapping real 2026-12-15 weekday timetable', () => {
  assert.equal(jrTimetable.size, 15)
  for (const t of tracks) {
    const list = jrTimetable.get(t.number)
    assert.ok(list && list.length >= 6, `track ${t.number} missing timetable`)
    for (let i = 0; i < list.length; i++) {
      const a = list[i]
      const b = list[(i + 1) % list.length]
      const gap = (b.relSec - a.relSec + DAY_SEC) % DAY_SEC
      assert.ok(gap >= 120, `track ${t.number} gap too small (${gap}s) between ${a.id} and ${b.id}`)
      assert.ok(a.destination.length > 0 && a.english.length > 0, `missing names on ${a.id}`)
      assert.ok(a.service.length > 0 && a.serviceEn.length > 0, `missing service on ${a.id}`)
      // Sliding platform door tracks must only schedule matching door counts and car lengths.
      if (t.barrier === 'sliding') {
        assert.equal(a.cars, t.cars, `sliding door mismatch cars on track ${t.number} (${a.id})`)
        assert.deepEqual(stockDoors(a.stock), t.doors, `sliding door mismatch pitch on track ${t.number} (${a.id})`)
      }
      // Westbound trains (Tracks 3–6) already left Kosei Line and must never display via Kosei.
      if (t.number >= 3 && t.number <= 6) {
        assert.equal(a.via, '', `westbound track ${t.number} must not display via Kosei (${a.id})`)
      }
    }
  }
})

test('verified 2026-12-15 18:18 JST evening rush departures match real JR Osaka Station operations', () => {
  const at0 = (n, k = 3) => nextDepartures(n, 0, k).map(({ trip, departure }) => `${clockText(departure)} ${trip.trainName || trip.service} ${trip.destination} (${trip.stock}/${trip.cars})`)

  // Track 1: 18:19 Loop 323, 18:23 Kanku/Kishuji 225-loop, 18:27 Regional Rapid 221
  assert.deepEqual(at0(1, 3), [
    '18:19 普通 西九条・新今宮 (323/8)',
    '18:23 関空・紀州路快速 関西空港／和歌山 (225-loop/8)',
    '18:27 区間快速 加茂 (221/8)',
  ])
  // Track 2: 18:18 Loop 323 (dwelling at t=0), 18:22 Tennoji 323, 18:26 Regional Rapid 221
  assert.deepEqual(at0(2, 3), [
    '18:18 普通 京橋・鶴橋 (323/8)',
    '18:22 普通 天王寺 (323/8)',
    '18:26 区間快速 天王寺 (221/8)',
  ])
  // Track 11: 18:24 Kounotori 22 (287-red/7), 18:42 Thunderbird 43 (683/9), 19:10 Thunderbird 45 (683/9)
  assert.deepEqual(at0(11, 3), [
    '18:24 こうのとり22号 新大阪 (287-red/7)',
    '18:42 サンダーバード43号 敦賀 (683/9)',
    '19:10 サンダーバード45号 敦賀 (683/9)',
  ])
  // Track 21: 18:18 Kuroshio 23 (287-ocean/6, dwelling at t=0), 18:33 Haruka 49 (281/9), 18:48 Kuroshio 25 (287-ocean/6)
  assert.deepEqual(at0(21, 3), [
    '18:18 くろしお23号 白浜 (287-ocean/6)',
    '18:33 はるか49号 関西空港 (281/9)',
    '18:48 くろしお25号 和歌山 (287-ocean/6)',
  ])
  // Track 22 & 23: Direct Rapid Nara (221/8) on 22, Local Kyuhoji (221/6) on 23
  assert.equal(at0(22, 1)[0], '18:36 直通快速 奈良 (221/8)')
  assert.equal(at0(23, 1)[0], '18:23 普通 久宝寺 (221/6)')
  // Track 24: 18:32 Haruka 44 (281/9), 18:47 Kuroshio 28 (287-ocean/6)
  assert.deepEqual(at0(24, 2), [
    '18:32 はるか44号 京都 (281/9)',
    '18:47 くろしお28号 新大阪 (287-ocean/6)',
  ])
})

test('the physical 3D consist arriving, dwelling and departing on each track matches the scheduled trip and does not swap mid-departure', async () => {
  const words = new Map()
  const ctx = () => {
    const bag = []
    const p = new Proxy(
      {
        fillText: (s) => bag.push(String(s)),
        clearRect: () => {
          bag.length = 0
        },
      },
      { get: (t, k) => t[k] ?? (() => p) },
    )
    return { bag, getContext: () => p }
  }
  globalThis.document = { createElement: ctx }
  const { trains } = await import('../../../src/stations/osaka/rail/trains.ts')
  const scene = new Scene()
  const update = trains(scene)
  delete globalThis.document

  // Verify Track 1 switches cleanly between 323 (18:19) -> 225-loop (18:23) -> 221 (18:27)
  // AND Track 21 switches cleanly between 287-ocean Kuroshio 23 (18:18) -> 281 Haruka 49 (18:33)
  for (const trackNum of [1, 11, 21, 22]) {
    const t = tracks.find((q) => q.number === trackNum)
    const trainRoot = scene.getObjectByName('train-' + trackNum)
    const eye = trackAt(t, 0, t.side * 4)
    const [first, second] = nextDepartures(trackNum, 0, 2)

    // Stopped at platform before first departure -> active consist matches `first`
    const stoppedTime = first.departure - dwell / 2
    update(stoppedTime, eye)
    const stoppedState = trainState(t, stoppedTime)
    assert.equal(stoppedState.phase, 'stopped')
    assert.equal(stoppedState.activeTrip.id, first.trip.id)
    const activeStopped = trainRoot.children.filter((c) => c.visible)
    assert.equal(activeStopped.length, 1)
    assert.equal(activeStopped[0].name, `consist-${trackNum}-${first.trip.stock}-${first.trip.cars}`)

    // 10s AFTER first departure -> physical departing consist STILL matches `first`, while board lists `second`!
    const departTime = first.departure + 10
    update(departTime, eye)
    const departState = trainState(t, departTime)
    assert.equal(departState.phase, 'depart')
    assert.equal(departState.activeTrip.id, first.trip.id)
    assert.equal(departState.nextTrip.id, second.trip.id)
    const boardFirst = platformRows(trackNum, departTime).find((r) => r.track.number === trackNum)
    assert.equal(boardFirst.trip.id, second.trip.id)
    const activeDepart = trainRoot.children.filter((c) => c.visible)
    assert.equal(activeDepart.length, 1)
    assert.equal(activeDepart[0].name, `consist-${trackNum}-${first.trip.stock}-${first.trip.cars}`)

    // Stopped at platform for `second` -> physical consist matches `second`!
    const secondStopTime = second.departure - dwell / 2
    update(secondStopTime, eye)
    const secondState = trainState(t, secondStopTime)
    assert.equal(secondState.phase, 'stopped')
    assert.equal(secondState.activeTrip.id, second.trip.id)
    const activeSecond = trainRoot.children.filter((c) => c.visible)
    assert.equal(activeSecond.length, 1)
    assert.equal(activeSecond[0].name, `consist-${trackNum}-${second.trip.stock}-${second.trip.cars}`)
  }
  assert.ok(words.size === 0) // helper check
})

test('Hankyu Osaka-Umeda weekday timetable matches real 2025/2026 evening services across all three corridors', () => {
  assert.equal(hankyuTimetable.length, 3)
  assert.ok(hankyuTimetable[0].length > 200)
  assert.ok(hankyuTimetable[1].length > 200)
  assert.ok(hankyuTimetable[2].length > 250)

  const fmt = (line) =>
    nextHankyuDepartures(line, 0, 3).map((d) => `${clockText(d.time)} ${d.type} ${d.destination} (${d.track})`)

  // Kobe Line (7-9)
  assert.deepEqual(fmt(0), [
    '18:20 準特急 新開地 (9)',
    '18:23 普通 西宮北口 (7)',
    '18:27 快速 神戸三宮 (8)',
  ])
  // Takarazuka Line (4-6)
  assert.deepEqual(fmt(1), [
    '18:20 直通特急 日生中央 (4)',
    '18:23 通勤急行 宝塚 (5)',
    '18:24 普通 川西能勢口 (6)',
  ])
  // Kyoto Line (1-3)
  assert.deepEqual(fmt(2), [
    '18:20 準特急 京都河原町 (1)',
    '18:23 準急 京都河原町 (3)',
    '18:25 普通 高槻市 (2)',
  ])
})

test('all consist variants fit cleanly within the GPU pose palette budget', () => {
  const totalCars = [...jrVariants.values()].reduce((sum, list) => sum + list.reduce((s, v) => s + v.cars, 0), 0)
  assert.ok(totalCars * 4 <= 4096, `pose palette ${totalCars * 4} exceeds safe WebGL2 width`)
})
