import assert from 'node:assert/strict'
import { landing } from '../../src/core/lift.ts'
import { publicLifts } from '../../src/stations/tokyo/lifts/index.ts'
import * as tokyo from '../../src/stations/tokyo/world.ts'

// Live browser E2E verification for Tokyo Station interactive features inside Visit 6:
// 1. Public barrier-free express lift ride (KITTE 1F Atrium -> 6F Rooftop Garden y = 22 m)
// 2. Interactive seating in The Tokyo Station Hotel 1F Classic Lobby (sit & stand restore)
// 3. Walkable 2F Marunouchi South Dome Hotel Balcony sightline & HUD floor/zone check
// 4. Real physics propulsion along the B2 Keiyo Moving Walkway belt (zero keys pressed)
// 5. 2D Map search for Phase 6 TOKIA & Phase 7 Marunouchi Heritage interiors
export async function verifyTokyoWalk(page, shot) {
  // 1. KITTE Express Lift: 1F Atrium (y = 0) -> 6F KITTE Garden Rooftop Observatory (y = 22)
  const kitteLift = publicLifts.find((l) => l.id === 'kitteLift')
  assert.ok(kitteLift, 'expected kitteLift in publicLifts')
  const kitte1f = landing(kitteLift, 0)
  await page.evaluate(
    ({ x, y, z }) => walk.c.warp(x, y, z, -Math.PI / 2),
    kitte1f,
  )
  await page.locator('#call-lift').waitFor({ state: 'visible', timeout: 6000 })
  await page.click('#call-lift')
  await page.locator('#lift-choice').waitFor({ state: 'visible', timeout: 4000 })
  await page.click('#lift-buttons [data-lift-level="22"]')
  await page.waitForFunction(() => walk.c.ride?.moving, null, { timeout: 12000 })
  await page.waitForFunction(
    () => !walk.c.ride && document.querySelector('#level').textContent === '6F',
    null,
    { timeout: 18000 },
  )
  const kitte6fPos = await page.evaluate(() => walk.c.p.toArray())
  assert.ok(Math.abs(kitte6fPos[1] - 22) < 0.05, 'expected y=22 on KITTE 6F Garden, got ' + kitte6fPos)
  assert.equal(await page.locator('#place').textContent(), 'KITTE 丸之内・6F 屋顶观景台电梯')
  await page.waitForTimeout(250)
  await shot('tokyo-kitte-6f')

  // 2. The Tokyo Station Hotel 1F Classic Lobby: live interactive velvet sofa sit/stand
  const hotelSeat = tokyo.seats.find((s) => s.id === 'hotel:hotel1fFireplace:1')
  assert.ok(hotelSeat, 'expected hotel fireplace sofa seat')
  await page.evaluate(
    ({ x, y, z }) => walk.c.warp(x, y, z, -Math.PI / 2),
    hotelSeat.stand,
  )
  await page.waitForFunction(
    () =>
      document.querySelector('#level').textContent === '1F' &&
      document.querySelector('#place').textContent === '东京站大饭店 1F 经典欧式大堂',
    null,
    { timeout: 5000 },
  )
  const useBtn = page.locator('#use-item')
  await useBtn.waitFor({ state: 'visible', timeout: 5000 })
  await page.keyboard.press('f')
  await page.waitForFunction(() => !!walk.c.seated, null, { timeout: 4000 })
  assert.match(await useBtn.textContent(), /起身/)
  await page.waitForTimeout(200)
  await shot('tokyo-hotel-1f')
  await useBtn.click()
  await page.waitForFunction(() => !walk.c.seated, null, { timeout: 4000 })

  // 3. Walkable 2F Marunouchi South Dome Hotel Balcony overlooking the 22 m octagonal dome
  await page.evaluate(() => {
    walk.c.warp(-14, 6, 122.2, Math.PI)
    walk.c.turn(0, (-0.30 - walk.c.pitch) / 0.0025)
  })
  await page.waitForFunction(
    () =>
      document.querySelector('#level').textContent === '2F' &&
      document.querySelector('#place').textContent === '丸之内南穹顶 2F 酒店回廊观景台',
    null,
    { timeout: 5000 },
  )
  await page.waitForTimeout(250)
  await shot('tokyo-south-dome-2f')

  // 4. Keiyo B2 Moving Walkway live propulsion (southbound belt keiyo-belt-s1 x = 37.5, z in [131,151], +Z travel)
  await page.evaluate(() => walk.c.warp(37.5, -12, 138, 0))
  await page.waitForFunction(() => document.querySelector('#level').textContent === 'B2', null, { timeout: 5000 })
  const beltStartZ = await page.evaluate(() => walk.c.p.z)
  await page.waitForTimeout(550)
  const beltEndZ = await page.evaluate(() => walk.c.p.z)
  assert.ok(
    beltEndZ > beltStartZ + 0.25,
    `Keiyo B2 southbound moving walkway failed to propel player: ${beltStartZ} -> ${beltEndZ}`,
  )

  // 5. Phase 8 Imperial Moat overlook & Phase 9 Shinkansen 14-15 Platform Waiting Room live sit/stand
  const moatPlace = tokyo.places.find((p) => p.id === 'wadakuraMoatOverlook')
  assert.ok(moatPlace, 'expected wadakuraMoatOverlook place')
  await page.evaluate(
    ({ x, y, z }) => walk.c.warp(x, y, z, -Math.PI / 2),
    moatPlace,
  )
  await page.waitForFunction(
    (expected) =>
      document.querySelector('#level').textContent === '1F' &&
      document.querySelector('#place').textContent === expected,
    moatPlace.name['zh-CN'],
    { timeout: 5000 },
  )
  await page.waitForTimeout(200)
  await shot('tokyo-wadakura-moat')

  const waitRoomPlace = tokyo.places.find((p) => p.id === 'shinkansenWaitingRoom14')
  const waitSeat = tokyo.seats.find((s) => s.id === 'plat:wait14N:0')
  assert.ok(waitRoomPlace && waitSeat, 'expected Tokaido Shinkansen 14-15 waiting room & seat')
  await page.evaluate(
    ({ x, y, z }) => walk.c.warp(x, y, z, 0),
    waitSeat.stand,
  )
  await page.waitForFunction(
    (expected) =>
      document.querySelector('#level').textContent === '2F' &&
      document.querySelector('#place').textContent === expected,
    waitRoomPlace.name['zh-CN'],
    { timeout: 5000 },
  )
  await useBtn.waitFor({ state: 'visible', timeout: 5000 })
  await page.keyboard.press('f')
  await page.waitForFunction(() => !!walk.c.seated, null, { timeout: 4000 })
  assert.match(await useBtn.textContent(), /起身/)
  await page.waitForTimeout(200)
  await shot('tokyo-shinkansen-waitroom')
  await useBtn.click()
  await page.waitForFunction(() => !walk.c.seated, null, { timeout: 4000 })

  // 5b. Phase 11 Marunouchi 1914 2F Grand Heritage Spine: Hotel 2F Imperial Axis Grand Lounge
  const imperialLounge = tokyo.places.find((p) => p.id === 'hotelImperialLounge2f')
  assert.ok(imperialLounge, 'expected hotelImperialLounge2f place')
  await page.evaluate(
    ({ x, y, z }) => walk.c.warp(x, y, z, -Math.PI / 2),
    imperialLounge,
  )
  await page.waitForFunction(
    (expected) =>
      document.querySelector('#level').textContent === '2F' &&
      document.querySelector('#place').textContent === expected,
    imperialLounge.name['zh-CN'],
    { timeout: 5000 },
  )
  await page.waitForTimeout(200)
  await shot('tokyo-imperial-lounge-2f')

  // 6. Phase 6-11 trilingual 2D Map search
  await page.keyboard.press('Tab')
  await page.waitForSelector('#map', { state: 'visible' })
  await page.fill('#search', 'TOKIA')
  assert.ok(await page.isVisible('[data-place=tokiaSunkenPlazaB1]'))
  await page.fill('#search', '东京站大饭店')
  assert.ok(await page.isVisible('[data-place=tokyoStationHotel1f]'))
  assert.ok(await page.isVisible('[data-place=tokyoStationHotel2f]'))
  await page.fill('#search', '酒店回廊')
  assert.ok(await page.isVisible('[data-place=southDomeBalcony2f]'))
  await page.fill('#search', '和田仓')
  assert.ok(await page.isVisible('[data-place=wadakuraMoatOverlook]'))
  await page.fill('#search', '空调候车室')
  assert.ok(await page.isVisible('[data-place=shinkansenWaitingRoom14]'))
  await page.fill('#search', '邮筒')
  assert.ok(await page.isVisible('[data-place=kitteHeritagePostbox]'))
  await page.fill('#search', '大手町')
  assert.ok(await page.isVisible('[data-place=otemachiMegaHubB1]'))
  assert.ok(await page.isVisible('[data-place=otemachiForest1f]'))
  await page.fill('#search', '锦鲤池观景露台')
  assert.ok(await page.isVisible('[data-place=tokyoTorchTerrace2f]'))
  await page.fill('#search', '虎屋')
  assert.ok(await page.isVisible('[data-place=torayaTokyo2f]'))
  await page.fill('#search', 'Bar Oak')
  assert.ok(await page.isVisible('[data-place=barOakTokyo2f]'))
  await page.fill('#search', '0 公里')
  assert.ok(await page.isVisible('[data-place=zeroKmTokaidoMonument]'))
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => walk.mode), 'play')
  console.log('Tokyo live walk: KITTE 6F lift, Hotel & Shinkansen waiting room seating, 2F Dome balcony & Imperial Spine, Wadakura Moat, Otemachi/Torch Terrace & Keiyo walkway PASS')
}
