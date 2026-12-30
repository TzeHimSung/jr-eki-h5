import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Group } from 'three'
import { isExpressStock, jrTimetable, tracks } from '../../../src/stations/osaka/rail/rail.ts'
import { carSignSlot, paintTrainSignSlot, resolveTrainSigns } from '../../../src/stations/osaka/rail/trainSigns.ts'
import { paintPlatform } from '../../../src/stations/osaka/rail/platformPainter.ts'
import { osakaDepartures } from '../../../src/stations/osaka/rail/departuresInfo.ts'
import { places } from '../../../src/stations/osaka/world.ts'

function mockCanvas2D() {
  const words = []
  let gradientStops = []
  const ctx = new Proxy(
    {
      fillText(text, x, y, maxW) {
        words.push({ text: String(text), x, y, maxW, fill: ctx.fillStyle })
      },
      createLinearGradient() {
        const stops = []
        gradientStops.push(stops)
        return {
          addColorStop(offset, color) {
            stops.push([offset, color])
          },
        }
      },
      clearRect() {},
    },
    { get: (t, k) => t[k] ?? (() => ctx) },
  )
  return { ctx, words, gradientStops }
}

test('trainSigns.ts stays strictly Three.js-free for Node tests and OffscreenCanvas workers', async () => {
  const src = await readFile(new URL('../../../src/stations/osaka/rail/trainSigns.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /from\s+['"]three/)
  assert.doesNotMatch(src, /signage\/index\.ts/)
})

test('every scheduled JR Osaka trip resolves and paints clean signs with zero invalid copy', () => {
  let totalTrips = 0
  const combos = new Set()
  for (const [trackNum, entries] of jrTimetable.entries()) {
    for (const trip of entries) {
      totalTrips++
      // Negative check: 323 series never operates on Hanwa Line destinations
      if (trackNum === 1 && ['日根野', '東岸和田', '鳳'].includes(trip.destination)) {
        assert.notEqual(trip.stock, '323', `323 must not run to ${trip.destination}`)
        assert.equal(trip.stock, '225-loop')
      }
      const key = `${trackNum}|${trip.service}|${trip.trainName}|${trip.destination}|${trip.via}|${trip.stock}|${trip.cars}`
      if (combos.has(key)) continue
      combos.add(key)

      const plan = resolveTrainSigns(trip)
      assert.ok(plan.uiBadgeBg.length > 0 && plan.boardLedColor.startsWith('#'), key)
      for (const [slotIdx, slot] of [plan.slot0, plan.slot1, plan.slot2, plan.slot3].entries()) {
        assert.ok(slot.serviceJp.trim() && slot.destJp.trim(), `${key} slot ${slotIdx}`)
        assert.ok(!/undefined|NaN/.test(slot.serviceJp + slot.serviceEn + slot.destJp + slot.destEn), key)
        const { ctx, words } = mockCanvas2D()
        const compact = isExpressStock(trip.stock) && ((slotIdx === 2 && trip.stock !== '281') || slotIdx === 3)
        paintTrainSignSlot(ctx, 0, 0, 640, 140, slot, compact)
        assert.ok(words.length >= 2, `${key} slot ${slotIdx} drew too few labels`)
        const joined = words.map((w) => w.text).join(' ')
        assert.ok(!/undefined|NaN/.test(joined), `${key} slot ${slotIdx} bad text: ${joined}`)
      }
    }
  }
  assert.ok(totalTrips >= 1300, 'expected full Osaka timetable: ' + totalTrips)
  assert.ok(combos.size >= 115, 'expected >= 115 unique service combos: ' + combos.size)
})

test('coupled consists split cleanly per car: Kanku/Kishuji, Yamatoji/Wakayama, Shinkaisoku 12-car and Sunrise', () => {
  const track1 = tracks.find((t) => t.number === 1)
  const track2 = tracks.find((t) => t.number === 2)
  const track9 = tracks.find((t) => t.number === 9)
  const track11 = tracks.find((t) => t.number === 11)

  // 1. Track 1 Kanku / Kishuji Rapid (18:23 関空・紀州路快速 関西空港／和歌山)
  const kankuKishuji = jrTimetable.get(1).find((t) => t.service === '関空・紀州路快速' && t.destination === '関西空港／和歌山')
  assert.ok(kankuKishuji)
  const kkPlan = resolveTrainSigns(kankuKishuji)
  assert.equal(kkPlan.split, true)
  assert.equal(kkPlan.slot0.lineCode, 'S')
  assert.equal(kkPlan.slot0.airplane, true)
  assert.equal(kkPlan.slot0.serviceJp, '関空快速')
  assert.equal(kkPlan.slot0.destJp, '関西空港')
  assert.equal(kkPlan.slot0.style, 'jrWhiteBand')
  assert.equal(kkPlan.slot1.lineCode, 'R')
  assert.equal(kkPlan.slot1.airplane, false)
  assert.equal(kkPlan.slot1.serviceJp, '紀州路快速')
  assert.equal(kkPlan.slot1.destJp, '和歌山')
  assert.equal(kkPlan.slot1.style, 'jrWhiteBand')
  assert.match(kkPlan.uiBadgeBg, /^linear-gradient\(.*#0068b7.*#e86c16/)
  assert.equal(kkPlan.boardLedSplitColor, '#ffa033')
  for (let i = 0; i < 8; i++) {
    assert.equal(carSignSlot(track1, '225-loop', 8, i), i < 4 ? 0 : 1)
  }

  // 2. Track 2 Outer Loop Kanku / Kishuji Rapid uses [O] and NEVER shows airplane or Kansai Airport
  const outerKK = jrTimetable.get(2).find((t) => t.service === '関空・紀州路快速')
  assert.ok(outerKK)
  const outerPlan = resolveTrainSigns(outerKK)
  assert.equal(outerPlan.slot0.lineCode, 'O')
  assert.equal(outerPlan.slot1.lineCode, 'O')
  assert.equal(outerPlan.slot0.airplane, false)
  assert.equal(outerPlan.slot1.airplane, false)
  assert.notEqual(outerPlan.slot0.destJp, '関西空港')

  // 3. Track 1 Regional Rapid split (加茂／五条: Cars 1-4 [Q] Kamo, Cars 5-8 [T] Gojo)
  const splitReg = jrTimetable.get(1).find((t) => t.service === '区間快速' && t.destination.includes('／'))
  assert.ok(splitReg)
  const regPlan = resolveTrainSigns(splitReg)
  assert.equal(regPlan.split, true)
  assert.equal(regPlan.slot0.lineCode, 'Q')
  assert.equal(regPlan.slot1.lineCode, 'T')
  for (let i = 0; i < 8; i++) {
    assert.equal(carSignSlot(track1, '221', 8, i), i < 4 ? 0 : 1)
  }

  // 4. Track 9/10 12-car Special Rapid splits (米原／敦賀 [A] and 湖西経由 敦賀 [B])
  const maiTsu = [...jrTimetable.get(9), ...jrTimetable.get(10)].find(
    (t) => t.kind === 'specialRapid' && t.destination === '米原／敦賀',
  )
  assert.ok(maiTsu)
  const mtPlan = resolveTrainSigns(maiTsu)
  assert.equal(mtPlan.split, true)
  assert.equal(mtPlan.slot0.lineCode, 'A')
  assert.equal(mtPlan.slot0.destJp, '米原')
  assert.equal(mtPlan.slot1.destJp, '敦賀')
  for (let i = 0; i < 12; i++) {
    assert.equal(carSignSlot(track9, '225-main', 12, i), i < 8 ? 0 : 1)
  }
  const kosei12 = [...jrTimetable.get(9), ...jrTimetable.get(10)].find(
    (t) => t.kind === 'specialRapid' && t.via === '湖西経由' && t.cars >= 12 && t.destination === '敦賀',
  )
  assert.ok(kosei12)
  const kPlan = resolveTrainSigns(kosei12)
  assert.equal(kPlan.split, true)
  assert.equal(kPlan.slot0.lineCode, 'B')
  assert.equal(kPlan.slot0.destJp, '近江今津')
  assert.equal(kPlan.slot1.destJp, '敦賀')

  // 5. Track 11 Sunrise Seto / Izumo (285 series, 12 modeled cars)
  const sunrise = jrTimetable.get(11).find((t) => t.stock === '285')
  assert.ok(sunrise)
  const sPlan = resolveTrainSigns(sunrise)
  assert.equal(sPlan.split, true)
  assert.equal(sPlan.slot0.serviceJp, 'サンライズ出雲')
  assert.equal(sPlan.slot1.serviceJp, 'サンライズ瀬戸')
  for (let i = 0; i < 12; i++) {
    assert.equal(carSignSlot(track11, '285', 12, i), i < 6 ? 0 : 1)
  }
})

test('HC85 Hida 25 livery, diesel-electric roof (zero pantographs), 281 Haruka slots, boards and departures UI', async () => {
  // 1. HC85 Hida 25 timetable & sign contract
  const hida = jrTimetable.get(11).find((t) => t.trainName === 'ひだ25号')
  assert.ok(hida, 'missing Hida 25 on Track 11')
  assert.equal(hida.stock, 'hc85')
  assert.equal(hida.cars, 4)
  assert.equal(isExpressStock('hc85'), true)
  const hidaPlan = resolveTrainSigns(hida)
  assert.equal(hidaPlan.slot0.primaryColor, '#f37021')
  assert.equal(hidaPlan.slot0.serviceJp, 'ひだ')

  // 2. 281 Haruka Car 1 Green (slot2), Cars 2-4 Reserved (slot0), Cars 5-7 Non-Reserved (slot1)
  const track21 = tracks.find((t) => t.number === 21)
  const haruka = jrTimetable.get(21).find((t) => t.stock === '281')
  assert.ok(haruka)
  const hPlan = resolveTrainSigns(haruka)
  assert.equal(hPlan.slot0.airplane, true)
  assert.equal(hPlan.slot0.seatJp, '指定席')
  assert.equal(hPlan.slot1.seatJp, '自由席')
  assert.equal(hPlan.slot2.seatJp, 'グリーン車')
  // On 281, variantCarNumber = cars - index (index cars-1 is Car 1 Green Car!)
  assert.equal(carSignSlot(track21, '281', 9, 8), 2)
  assert.equal(carSignSlot(track21, '281', 9, 7), 0)
  assert.equal(carSignSlot(track21, '281', 9, 3), 1)

  // 3. Departures UI returns split blue/orange gradient for Track 1 Kanku/Kishuji Rapid
  const track1Place = places.find((p) => p.id === 'track1')
  const board = osakaDepartures(track1Place, 0, 'zh-CN')
  const kkRow = board.rows.find((r) => r.service === '関空・紀州路快速')
  assert.ok(kkRow, 'expected 18:23 関空・紀州路快速 in Track 1 departures at 18:18')
  assert.match(kkRow.color, /^linear-gradient\(/i)

  // 4. Platform overhead board paints Track 1 Kanku/Kishuji with blue-orange gradient and exact text
  const { ctx, words, gradientStops } = mockCanvas2D()
  paintPlatform(ctx, { track: 1, face: 1, time: 0 })
  assert.ok(words.some((w) => w.text === '関空・紀州路快速'))
  assert.ok(gradientStops.some((stops) => stops.some(([, c]) => c === '#35a3ff') && stops.some(([, c]) => c === '#ffa033')))

  // 5. Real carriages() builds HC85 livery and distinct UV slots on 225-loop:8 without error
  globalThis.document = {
    createElement() {
      const m = mockCanvas2D()
      return { width: 0, height: 0, getContext: () => m.ctx }
    },
  }
  try {
    const { roofEquipment } = await import('../../../src/stations/osaka/rail/railRoofs.ts')
    const roof = roofEquipment('hc85', 4)
    assert.deepEqual(roof.live, [])
    assert.deepEqual(roof.folded, [])
    assert.equal(roof.split, 2)

    const { carriages, stockLivery } = await import('../../../src/stations/osaka/rail/carriages.ts')
    assert.deepEqual(stockLivery('hc85'), [0xeef2f5, 0xf37021, 0x262c33])
    const parent = new Group()
    const track1 = tracks.find((t) => t.number === 1)
    const update1 = carriages(parent, track1)
    const kkTrip = jrTimetable.get(1).find((t) => t.stock === '225-loop' && t.cars === 8)
    update1({ phase: 'stopped', offset: 0, speed: 0, doors: 0, fade: 1, departure: 300, activeTrip: kkTrip }, -1, 0, 5, true)
    const consist = parent.getObjectByName('consist-1-225-loop-8')
    assert.ok(consist, 'expected 225-loop:8 consist')
    // Count distinct UV-cropped sign meshes sharing the 640x560 dynamic destination texture
    const destMeshes = []
    consist.traverse((o) => {
      if (o.isInstancedMesh && o.material?.map?.image?.width === 640 && o.material?.map?.image?.height === 560) {
        destMeshes.push(o)
      }
    })
    assert.equal(destMeshes.length, 4, 'expected 4 UV-slot meshes (side slot0, side slot1, west cab slot2, east cab slot3)')

    // Track 11 HC85 builds cleanly and mounts compact express cab headmark
    const parent11 = new Group()
    const track11 = tracks.find((t) => t.number === 11)
    const update11 = carriages(parent11, track11)
    update11({ phase: 'stopped', offset: 0, speed: 0, doors: 0, fade: 1, departure: 300, activeTrip: hida }, 1, 0, 5, true)
    const hc85Consist = parent11.getObjectByName('consist-11-hc85-4')
    assert.ok(hc85Consist, 'expected HC85 4-car consist on Track 11')
  } finally {
    delete globalThis.document
  }
})
