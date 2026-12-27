import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, Matrix4, Raycaster, Scene, Vector3 } from 'three'
import { rampPoint } from '../../../src/core/world.ts'
import { westBanks } from '../../../src/stations/osaka/station/platformAccess.ts'
import { platformExits, walkY } from '../../../src/stations/osaka/world.ts'

function paper() {
  const words = new Map(),
    panels = []
  let turns = 0
  const ctx = new Proxy(
    {
      arc(x, y, radius, start, end) {
        if (Math.abs(end - start) === Math.PI) turns++
      },
      fillText(text, x, y) {
        const panel = panels.findLast((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h)
        words.set(text, { y, background: panel?.fill })
      },
      fillRect(x, y, w, h) {
        panels.push({ x, y, w, h, fill: ctx.fillStyle })
      },
    },
    { get: (o, k) => o[k] ?? (() => ctx) },
  )
  return { words, turns: () => turns, getContext: () => ctx }
}
globalThis.document = { createElement: paper }
const { wayfinding } = await import('../../../src/stations/osaka/signage/wayfinding.ts')
const scene = new Scene()
wayfinding(scene)({ x: 0, y: 6, z: 0 })
scene.updateMatrixWorld(true)
delete globalThis.document

const meshes = []
scene.traverseVisible((m) => {
  if (m.isMesh) meshes.push(m)
})

function checkPrint({ words, turns }, exit, face, mode) {
  for (const word of [
    'のりかえ',
    'Transfer',
    'F',
    'おおさか東線',
    'HARUKA',
    'KUROSHIO',
    exit.jp,
    exit.en,
    exit.floor,
    'うめきた地下出口',
    'Umekita Underground Exit',
    'B1',
  ])
    assert.ok(words.has(word), word)
  assert.equal(words.has('後方'), face < 0)
  assert.equal(words.has('Behind'), face < 0)
  const label = mode === 'stairs' ? 'Stairs' : mode === 'both' ? 'Stairs / Esc.' : 'Escalator'
  assert.equal(words.has(label), face > 0)
  assert.equal(turns(), face < 0 ? 3 : 0, 'reverse the transfer arrow and both exit arrows together')
  const west = words.get(exit.jp)
  const umekita = words.get('うめきた地下出口')
  assert.ok(west.y < umekita.y)
  assert.equal(west.background, umekita.background)
  const yellow = new Color(west.background)
  const white = new Color(words.get('21–24').background)
  assert.ok(yellow.r > 0.8 && yellow.g > 0.5 && yellow.b < 0.1)
  assert.ok(white.r > 0.8 && white.g > 0.8 && white.b > 0.8)
  assert.ok(![...words.keys()].some((word) => /[0-9]+m\b/.test(word)))
}

test('The Loop up-only belt turns passengers around the well at group 81', () => {
  const r = westBanks.get(82)[0]
  const ray = new Raycaster(new Vector3(r.to.x, 8.94, r.to.z), new Vector3(r.dx, 0, r.dz), 0, 1.5)
  const meta = ray.intersectObject(scene)[0]?.object.material.userData.signMeta
  assert.equal(meta?.arrows?.[0], 'left')
})

test('The inner west hall suspends the platform boards from the actual deck above the open light wells', () => {
  for (const [ref, group] of westBanks) {
    const r = group[0]
    if (r.from.x < -194) continue
    const shift = ref === 81 ? -0.93 : 0
    for (const d of [-1, 1]) {
      const p = rampPoint(r, -1.22, shift + d * (ref === 81 ? 4.62 : 3.7) * 0.38)
      const ray = new Raycaster(new Vector3(p.x, 6, p.z), new Vector3(0, -1, 0), 0, 0.22)
      assert.ok(ray.intersectObject(scene).length, 'detached west bracket ' + ref)
    }
  }
})

test('Exit arrows turn down the paid aisle rather than into AA or the ticket partition', () => {
  for (const [ref, group] of westBanks) {
    for (const r of group) {
      const h = new Vector3(r.from.x, 2.86, r.from.z)
      const ray = new Raycaster(h, new Vector3(-r.dx, 0, -r.dz), 0, 1.45)
      const meta = ray.intersectObject(scene)[0]?.object.material.userData.signMeta
      assert.equal(meta?.arrows?.[0], ref < 87 ? 'right' : 'left', 'west landing ' + ref)
    }
  }
})

test('west stairheads distinguish the paid 21–24 transfer from both exits on each island approach', () => {
  const mouths = [...platformExits].filter(([, exit]) => exit.transfer)
  assert.deepEqual(mouths.map(([r]) => r.platform), [1,1,1,3,3,5,5,7,7,9,9,11])
  const prints = new Map()
  for (const [id, group] of westBanks) {
    if (id === 82) continue // The up-only exit leads on towards the stair at 81.
    const r = group[0]
    const exit = platformExits.get(r)
    const mode = id === 81 ? 'both' : r.moving ? 'escalator' : 'stairs'
    const shift = id === 81 ? -0.93 : 0
    const head = rampPoint(r, r.length + 1.22, shift)
    const aim = new Vector3(head.x, r.to.y + 2.94, head.z)
    for (const face of [1, -1]) {
      // The short Loop island ends immediately beyond the sides of the stairs.
      const approaches = face > 0 ? [-0.82, 0.82] : id === 81 ? [-2.94, 2.94] : [-2.04, 2.04]
      for (const lane of approaches) {
        const p = rampPoint(r, r.length + (face > 0 ? 2.31 : -1.66), lane + shift)
        assert.equal(walkY(p.x, r.to.y, p.z, 0.314), r.to.y)
        const eye = new Vector3(p.x, r.to.y + 1.61, p.z)
        const ray = new Raycaster(eye, aim.clone().sub(eye).normalize(), 0, eye.distanceTo(aim))
        const hit = ray.intersectObjects(meshes, false)[0]
        const image = hit?.object.material.map?.image
        assert.ok(image?.words.has('21–24'), 'missing transfer at ' + [r.platform, face, lane])
        const key = mode + face
        if (!prints.has(key)) {
          checkPrint(image, exit, face, mode)
          prints.set(key, image)
        }
        assert.ok(prints.get(key) === image, 'each approach shares its print within a flight type')
        const matrix = new Matrix4()
        hit.object.getMatrixAt(hit.instanceId, matrix)
        matrix.premultiply(hit.object.matrixWorld)
        assert.ok(new Vector3().setFromMatrixPosition(matrix).distanceTo(aim) < 0.2)
        const normal = new Vector3(0, 0, 1).transformDirection(matrix)
        assert.ok(normal.dot(new Vector3(r.dx, 0, r.dz)) * face > 0.999)
        const h = matrix.elements[5] * 0.5
        assert.ok(matrix.elements[13] - h > r.to.y + 2.45 && matrix.elements[13] + h < r.to.y + 4.35)
      }
    }
  }
})
