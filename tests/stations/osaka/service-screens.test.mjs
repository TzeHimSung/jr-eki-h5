import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import * as world from '../../../src/stations/osaka/world.ts'

globalThis.document = {
  createElement: () => {
    const words = []
    const ctx = new Proxy(
      {
        fillText: (s) => words.push(s),
        clearRect: () => {
          words.length = 0
        },
      },
      { get: (o, k) => o[k] ?? (() => ctx) },
    )
    return { getContext: () => ctx, words }
  },
}
const { Shop } = await import('../../../src/stations/osaka/districts/interiors/interiorArt.ts')
const { Batch } = await import('../../../src/core/art.ts')
const pin = (id) => world.places.find((p) => p.id === id)
function sheets(scene) {
  const channels = new Map()
  scene.traverse((m) => {
    const key = m.material?.userData.serviceScreen
    if (!key) return
    const line = channels.get(key) ?? { map: m.material.map, items: [] }
    assert.equal(m.material.map, line.map, 'one shared canvas for ' + key)
    assert.ok(m.isInstancedMesh)
    for (let i = 0; i < m.count; i++) {
      const transform = new T.Matrix4()
      m.getMatrixAt(i, transform)
      transform.premultiply(m.matrixWorld)
      const pos = new T.Vector3().setFromMatrixPosition(transform)
      const normal = new T.Vector3(0, 0, 1).transformDirection(transform)
      line.items.push({ mesh: m, pos, normal })
    }
    channels.set(key, line)
  })
  return channels
}
function monitor(channels, role) {
  assert.ok(channels.has(role), 'missing ' + role)
  return channels.get(role)
}

test('Service LCDs share only within a visit, update by simulated seconds in range and sleep behind closed districts', async () => {
  const { serviceScreens, servicePanel } = await import('../../../src/stations/osaka/station/serviceScreens.ts')
  function visit() {
    const scene = new T.Scene(),
      group = new T.Group(),
      signal = new AbortController()
    scene.add(group)
    group.rotation.y = Math.PI / 2
    group.position.set(90, 0, -52)
    const stock = new Shop(group)
    servicePanel(stock.at({ x: 0, z: 7, yaw: -Math.PI / 2 }), 'locker', 0, 1.36, 0.37, 0.383, 0.249)
    const b = new Batch(group)
    servicePanel(b, 'locker', 0, 1.36, 9, 0.383, 0.249)
    servicePanel(b, 'fare', 0, 1.34, 105, 0.56, 0.366)
    stock.compile()
    b.finish()
    scene.updateMatrixWorld(true)
    return { scene, group, signal, update: serviceScreens(scene, signal.signal), channels: sheets(scene) }
  }
  const { group, signal, update, channels } = visit(),
    p = { x: 97, y: 0, z: -51 }
  const locker = monitor(channels, 'locker'),
    fare = monitor(channels, 'fare')
  assert.equal(locker.items.length, 2)
  assert.equal(fare.items.length, 1)
  const initial = locker.map.version,
    other = fare.map.version
  const words = [...locker.map.image.words]
  update(0.2, p)
  assert.equal(locker.map.version, initial)
  group.visible = false
  update(8, p)
  assert.equal(locker.map.version, initial)
  group.visible = true
  update(8, { ...p, y: 12 })
  assert.equal(locker.map.version, initial)
  update(8, p)
  assert.equal(locker.map.version, initial + 1)
  assert.notDeepEqual(words, locker.map.image.words)
  assert.equal(fare.map.version, other)
  update(8.07, p)
  assert.equal(locker.map.version, initial + 1)
  signal.abort()
  update(17, p)
  assert.equal(locker.map.version, initial + 1)
  const next = visit()
  assert.notEqual(monitor(next.channels, 'locker').map, locker.map)
  assert.deepEqual(next.channels.get('locker').map.image.words, words)
})

test('Gate arrays use the actual booking, collection, pass, credit-only and adjustment screens; cash lockers stay mechanical', async (t) => {
  const { halls } = await import('../../../src/stations/osaka/station/halls.ts')
  const { bridgeConcourseArt } = await import('../../../src/stations/osaka/station/bridgeConcourseArt.ts')
  const { skyCorridorArt } = await import('../../../src/stations/osaka/station/skyCorridorArt.ts')
  const { northReturn } = await import('../../../src/stations/osaka/station/midoNorth.ts')
  const { serviceScreens } = await import('../../../src/stations/osaka/station/serviceScreens.ts')
  const scene = new T.Scene()
  const hallsTick = halls(scene),
    bridge = bridgeConcourseArt(scene),
    sky = skyCorridorArt(scene)
  const north = northReturn(scene)
  const update = serviceScreens(scene)
  scene.updateMatrixWorld(true)
  const displays = sheets(scene)
  const notices = new Map()
  scene.traverse((mesh) => {
    const { name, map } = mesh.material ?? {}
    if (map?.image?.words) notices.set(name, map.image.words)
  })
  assert.ok(notices.get('Midori pier notice')?.includes('みどりの窓口 06:00–22:00'))
  assert.ok(notices.get('Crosta north panel right')?.some((t) => t.includes('12:00')))
  const testFace = (id, key, range = 2.34) => {
    const p = pin(id)
    assert.ok(p, id)
    const bank = monitor(displays, key)
    const ok = bank.items.some(({ pos, normal }) => {
      const delta = new T.Vector3(p.x, p.y + 1.32, p.z).sub(pos)
      return delta.length() < range && delta.normalize().dot(normal) > 0.79
    })
    assert.ok(ok, 'screen facing ' + id + ' ' + key)
  }
  for (const [id, key] of [
    ['centralNorthPickup1', 'pickup'],
    ['centralNorthPickup2', 'credit'],
    ['centralSouthPickup1', 'pickup'],
    ['centralSouthPickup2', 'credit'],
    ['midoSouthTicket1', 'pickup'],
    ['midoNorthTicket1', 'ticket'],
    ['sakuraTicket5', 'pass'],
    ['westTicket5', 'pass'],
    ['bridgeTicket5', 'pass'],
    ['centralMachineW1', 'officeTicket'],
    ['centralMachineW3', 'officePickup'],
    ['centralMachineW4', 'localTicket'],
    ['centralNorthFare1', 'fare'],
    ['centralSouthFare2', 'fare'],
    ['sakuraFare1', 'fare'],
    ['westPaidFare1', 'fare'],
    ['midoPaidFareEast1', 'fare'],
    ['midoPaidFareSouth2', 'fare'],
    ['bridgeFare1', 'fare'],
    ['bridgeCharge1', 'charge'],
    ['umekitaMidori', 'ticket'],
    ['umekitaTicketPlus', 'plus'],
    ['umekitaTicket1', 'localGate'],
    ['umekitaTicket2', 'localGate'],
    ['umekitaInfoKiosk', 'ayumi'],
    ['umekitaFare1', 'fare'],
    ['umekitaFare2', 'fare'],
    ['umekitaEkibenColdPlus', 'chilled'],
    ['umekitaDrink1', 'reader'],
    ['umekitaDrink2', 'reader'],
    ['umekitaLockerOutside', 'parcel'],
    ['umekitaLockerInside', 'locker'],
    ['midoAeon', 'atm'],
    ['centralAtmCommon', 'atm'],
    ['centralAtmResona', 'atm'],
    ['bridgeAeon', 'atm'],
    ['entreeAtm1', 'atm'],
    ['lockerR1', 'locker'],
    ['bridgeLockerW', 'locker'],
    ['midoPikuraku', 'parcel'],
    ['midoLockerP', 'locker'],
    ['midoLockerB7', 'locker'],
    ['midoNorthDrinks1', 'reader'],
    ['midoPickupDrinks', 'reader'],
    ['midoPaidCuricoMid_2', 'reader'],
    ['centralPaidCuricoNE_1', 'reader'],
    ['paidCuricoNW1', 'reader'],
    ['westPaidCuricoN_1', 'reader'],
  ])
    testFace(id, key)
  for (const id of ['southCashLockers', 'centralLockerLCash', 'midoNorthCash']) {
    const p = pin(id)
    assert.ok(p, id)
    assert.ok(!monitor(displays, 'locker').items.some((a) => Math.hypot(a.pos.x - p.x, a.pos.z - p.z) < 1.35), id)
  }
  for (const [kind, expected] of [
    ['credit', 2],
    ['pickup', 3],
    ['ticket', 22],
    ['plus', 1],
    ['localGate', 2],
    ['work', 2],
    ['pass', 3],
    ['officeTicket', 6],
    ['officePickup', 3],
    ['localTicket', 2],
    ['charge', 2],
    ['fare', 20],
  ]) {
    assert.equal(monitor(displays, kind).items.length, expected, kind)
  }
  const p = pin('centralMachineW1')
  const touch = (where, t) => {
    hallsTick(t, where)
    bridge(where)
    sky(where)
    north(where)
    update(t, where)
  }
  // Test from the visitor side, not just inside the device's own group.
  const common = pin('centralAtmCommon')
  touch(common, 0)
  scene.updateMatrixWorld(true)
  const visible = []
  scene.traverseVisible((o) => {
    if (o.isMesh && !o.material.transparent) visible.push(o)
  })
  const face = (x, y, z, d) =>
    new T.Raycaster(new T.Vector3(x, y, z), new T.Vector3(0, 0, d), 0, 1.8).intersectObjects(visible, false)[0]
      ?.object.material
  for (const u of [-0.23, 0, 0.23]) {
    const x = common.x + u
    assert.equal(face(x, 1.32, common.z, -1)?.userData.serviceScreen, 'atm', 'unobstructed Seven Bank')
    assert.equal(world.walkY(x, 0, common.z - 1.5, 0.12), undefined)
  }
  assert.ok(face(common.x, 1.72, common.z - 3, 1)?.map.image.words.some((s) => s.includes('のりば案内')))
  touch(p, 0)
  const machine = monitor(displays, 'officeTicket')
  const pickup = monitor(displays, 'officePickup')
  assert.notDeepEqual(machine.map.image.words, pickup.map.image.words)
  assert.match(monitor(displays, 'credit').map.image.words.join(' '), /クレジット/)
  assert.ok(!monitor(displays, 'pickup').map.image.words.includes('入場券'))
  const queue = monitor(displays, 'queue')
  assert.equal(queue.items.length, 3)
  function numbers() {
    return queue.map.image.words.filter((s) => /^\d{3}$/.test(s))
  }
  const first = numbers()
  assert.deepEqual(first, ['204', '207', '211'])
  // The three physical boards read disjoint tiles of a single live sheet.
  const boards = queue.items.slice().sort((a, b) => a.pos.x - b.pos.x)
  for (const [i, { mesh }] of boards.entries()) {
    const uv = mesh.geometry.getAttribute('uv')
    const us = Array.from({ length: uv.count }, (_, j) => uv.getX(j))
    assert.ok(Math.abs(Math.min(...us) - i / 3) < 0.002 && Math.abs(Math.max(...us) - (i + 1) / 3) < 0.002)
  }
  touch(pin('centralWindow3'), 21)
  assert.equal(numbers().length, 3)
  assert.equal(numbers().filter((n, i) => n !== first[i]).length, 1)
  assert.deepEqual(numbers(), ['212', '207', '211'])
  const close = (22 * 60 - 18 * 60 - 18) * 60
  touch(p, close)
  assert.match(machine.map.image.words.join(' '), /終了|休止/)
  touch(pin('centralWindow3'), close)
  assert.equal(numbers().length, 0)
  assert.match(monitor(displays, 'window').map.image.words.join(' '), /終了|休止/)
  touch(pin('midoNorthTicket1'), close)
  assert.doesNotMatch(monitor(displays, 'ticket').map.image.words.join(' '), /終了|休止/)
  touch(pin('bridgeTicket5'), close + 3600)
  assert.match(monitor(displays, 'pass').map.image.words.join(' '), /終了|休止/)
  assert.doesNotMatch(monitor(displays, 'ticket').map.image.words.join(' '), /終了|休止/)
  touch(pin('bridgeTicket5'), close + 6000)
  assert.match(monitor(displays, 'ticket').map.image.words.join(' '), /終了|休止/)
  const plus = monitor(displays, 'plus').map.image.words
  touch(pin('umekitaMidori'), 0)
  assert.match(plus.join(' '), /オペレーター/)
  touch(pin('umekitaMidori'), (20 * 60 - 18 * 60 - 18) * 60)
  assert.doesNotMatch(plus.join(' '), /オペレーター/)
  touch(pin('umekitaMidori'), (23 * 60 - 18 * 60 - 18) * 60)
  assert.match(plus.join(' '), /終了|休止/)
  assert.doesNotMatch(monitor(displays, 'ticket').map.image.words.join(' '), /終了|休止/)
  touch(pin('bridgeKiosk'), 0)
  const directory = monitor(displays, 'south').map.image.words
  assert.ok(directory.includes('South Gate Building'), directory.join(' '))
  touch(pin('bridgeKiosk'), 10)
  assert.ok(directory.includes('Daimaru Umeda'))
  touch(pin('oscInfo3f'), 0)
  const room = monitor(displays, 'prayer')
  assert.match(room.map.image.words.join(' '), /受付終了/)
  const nextMorning = (24 * 60 + 10 * 60 - 18 * 60 - 18) * 60
  touch(pin('oscInfo3f'), nextMorning)
  assert.doesNotMatch(room.map.image.words.join(' '), /受付終了/)
  touch(pin('oscInfo3f'), nextMorning + 450 * 60)
  assert.match(room.map.image.words.join(' '), /受付終了/)
  assert.doesNotMatch(monitor(displays, 'north').map.image.words.join(' '), /受付終了/)
  touch(pin('oscInfo3f'), nextMorning + 480 * 60)
  assert.match(monitor(displays, 'north').map.image.words.join(' '), /受付終了/)
  const bytes = [...displays.values()].reduce((n, p) => n + p.map.image.width * p.map.image.height * 4, 0)
  t.diagnostic(`Shared service screens: ${bytes} bytes`)
  assert.ok(bytes < 6 * 1024 ** 2, bytes)
  let time = 0
  for (const [kind, bank] of displays) {
    const first = bank.items[0]
    const vantage = first.pos.clone().addScaledVector(first.normal, 1.27)
    vantage.y = world.levels[world.floorIndex(first.pos.y - 1.47, vantage)]
    const before = bank.map.version
    time += 23
    touch(vantage, time)
    assert.equal(bank.map.version, before + 1, 'local activation ' + kind)
    touch(vantage, time + 0.1)
    assert.equal(bank.map.version, before + 1, 'no re-upload ' + kind)
    for (const { mesh, pos, normal } of bank.items) {
      const start = pos.clone().addScaledVector(normal, 0.046)
      const surfaces = new T.Raycaster(start, normal.clone().negate(), 0, 0.061).intersectObject(mesh.parent, true)
      assert.ok(surfaces[0]?.object.material.userData.glazing, 'missing cover ' + kind + ' ' + pos.toArray())
      const opaque = surfaces.find((h) => !h.object.material.transparent)
      assert.equal(
        opaque?.object.material.userData.serviceScreen,
        kind,
        'hidden screen ' + kind + ' ' + pos.toArray(),
      )
    }
  }
})
