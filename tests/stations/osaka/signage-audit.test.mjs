import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import * as T from 'three'

const drawnCalls = []
function makeCtx() {
  const state = { fillStyle: '#000', strokeStyle: '#000', font: '' }
  return new Proxy(state, {
    get(target, prop) {
      if (prop in target) return target[prop]
      if (prop === 'fillText') {
        return (text, x, y) => {
          drawnCalls.push({ text: String(text), fillStyle: String(target.fillStyle), x, y })
        }
      }
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient') {
        return () => ({ addColorStop() {} })
      }
      if (prop === 'measureText') {
        return (s) => ({ width: String(s).length * 20 })
      }
      return () => {}
    },
    set(target, prop, value) {
      target[prop] = value
      return true
    },
  })
}

globalThis.document = {
  createElement() {
    return {
      width: 0,
      height: 0,
      getContext() {
        return makeCtx()
      },
    }
  },
}

const { resetArt } = await import('../../../src/core/art.ts')
const { stationSign, tracks } = await import('../../../src/stations/osaka/rail/rail.ts')
const { JR_LINES, jrStationNameplate, signCacheSize } = await import('../../../src/stations/osaka/signage/index.ts')
const { paintPlatform } = await import('../../../src/stations/osaka/rail/platformPainter.ts')
const { station } = await import('../../../src/stations/osaka/station/station.ts')
const { landmarks } = await import('../../../src/stations/osaka/districts/umekita/landmarks.ts')
const { district } = await import('../../../src/stations/osaka/district.ts')
const { stationLifts } = await import('../../../src/stations/osaka/lifts/jrLiftArt.ts')

function collectTsFiles(dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...collectTsFiles(full))
    else if (entry.name.endsWith('.ts')) out.push(full)
  }
  return out
}

test('zero legacy art.ts board()/hanging() imports or #111e2a remain in src/stations/osaka', () => {
  const files = collectTsFiles(path.resolve('src/stations/osaka'))
  assert.ok(files.length > 40)
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8')
    const rel = path.relative(process.cwd(), file)
    assert.ok(!src.includes('#111e2a'), `Legacy #111e2a found in ${rel}`)
    const artImports = [...src.matchAll(/import\s*\{([^}]*)\}\s*from\s*['"][^'"]*core\/art\.ts['"]/g)]
    for (const match of artImports) {
      const names = match[1]
        .split(',')
        .map((s) => s.trim().split(/\s+as\s+/)[0])
        .filter(Boolean)
      assert.ok(!names.includes('board'), `Legacy core/art.ts board() imported in ${rel}`)
      assert.ok(!names.includes('hanging'), `Legacy core/art.ts hanging() imported in ${rel}`)
    }
  }
})

test('all 15 JR Osaka tracks match real-world line colors, band ink, neighbors and terminus blanks', () => {
  const expected = {
    1: { code: 'JR-O11', line: 'O', band: '#ce3320', ink: '#fff8e9', next: 'ふくしま', prev: 'てんま' },
    2: { code: 'JR-O11', line: 'O', band: '#ce3320', ink: '#fff8e9', next: 'てんま', prev: 'ふくしま' },
    3: { code: 'JR-G47', line: 'G', band: '#f3c11d', ink: '#14161a', next: 'つかもと', prev: 'しんおおさか' },
    4: { code: 'JR-G47', line: 'G', band: '#f3c11d', ink: '#14161a', next: 'つかもと', prev: 'しんおおさか' },
    5: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'つかもと', prev: 'しんおおさか' },
    6: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'つかもと', prev: 'しんおおさか' },
    7: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'しんおおさか', prev: 'つかもと' },
    8: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'しんおおさか', prev: 'つかもと' },
    9: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'しんおおさか', prev: 'つかもと' },
    10: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'しんおおさか', prev: 'つかもと' },
    11: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'しんおおさか', prev: 'つかもと' },
    21: { code: 'JR-O11', line: 'O', band: '#ce3320', ink: '#fff8e9', next: 'にしくじょう', prev: 'しんおおさか' },
    22: { code: 'JR-F01', line: 'F', band: '#476f8f', ink: '#fff9ee', next: 'しんおおさか', prev: undefined },
    23: { code: 'JR-F01', line: 'F', band: '#476f8f', ink: '#fff9ee', next: 'しんおおさか', prev: undefined },
    24: { code: 'JR-A47', line: 'A', band: '#0072bc', ink: '#fff9ee', next: 'しんおおさか', prev: 'にしくじょう' },
  }
  assert.equal(tracks.length, 15)
  for (const t of tracks) {
    const spec = stationSign(t)
    const exp = expected[t.number]
    assert.ok(exp, `Unexpected track ${t.number}`)
    assert.equal(spec.code, exp.code, `Track ${t.number} station code`)
    assert.equal(spec.line, exp.line, `Track ${t.number} line`)
    assert.equal(JR_LINES[spec.line].band, exp.band, `Track ${t.number} band`)
    assert.equal(JR_LINES[spec.line].bandInk, exp.ink, `Track ${t.number} bandInk`)
    assert.equal(spec.reading, exp.next, `Track ${t.number} next`)
    assert.equal(spec.previous?.reading, exp.prev, `Track ${t.number} previous`)
    const mat = jrStationNameplate({
      trackNumber: t.number,
      line: spec.line,
      left: spec.right ? spec.previous : { reading: spec.reading, english: spec.english },
      right: spec.right ? { reading: spec.reading, english: spec.english } : spec.previous,
      arrowSide: spec.right ? 'right' : 'left',
    })
    assert.equal(mat.side, T.FrontSide)
    assert.equal(mat.userData.signMeta.role, 'jr-station-nameplate')
  }
})

test('JR West Special Rapid (新快速) renders in official blue #35a3ff on LED departure boards', () => {
  drawnCalls.length = 0
  const ctx = makeCtx()
  // Track 3/4 & 9/10 run Special Rapids at 18:18 evening rush; Track 5 runs them off-peak.
  paintPlatform(ctx, { track: 3, face: 1, time: 0 })
  const specialRapid = drawnCalls.find((d) => d.text === '新快速')
  assert.ok(specialRapid, '新快速 should be painted on Track 3/4 LED board at 18:18')
  assert.equal(specialRapid.fillStyle.toLowerCase(), '#35a3ff')
})

test('assembled Osaka station, landmarks and districts respect signage contracts and cache reset', () => {
  resetArt()
  assert.equal(signCacheSize(), 0)

  const scene = new T.Scene()
  stationLifts(scene)
  station(scene)
  landmarks(scene)
  district(scene, { request() {}, cancel() {} })

  const seenMats = new Set()
  const badAspects = []
  const doubleSided = []
  const leakedIds = []
  const forbiddenDiagramIds = /\b(36|37|38|39|40|41|42|43|44|45|46|56|57|58)\b/

  scene.traverse((obj) => {
    if (!obj.isMesh) return
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    for (const mat of mats) {
      const meta = mat?.userData?.signMeta
      if (!meta || seenMats.has(mat)) continue
      seenMats.add(mat)

      if (mat.side === T.DoubleSide) {
        doubleSided.push(meta.name || meta.key)
      }
      if (meta.worldW > 0 && meta.worldH > 0 && meta.canvasW > 0 && meta.canvasH > 0) {
        const worldAspect = meta.worldW / meta.worldH
        const canvasAspect = meta.canvasW / meta.canvasH
        const ratioErr = Math.abs(canvasAspect / worldAspect - 1)
        if (ratioErr > 0.12) {
          badAspects.push({
            name: meta.name || meta.key,
            worldAspect: Number(worldAspect.toFixed(2)),
            canvasAspect: Number(canvasAspect.toFixed(2)),
            ratioErr: Number(ratioErr.toFixed(3)),
          })
        }
      }
      for (const text of meta.texts ?? []) {
        if (text === '3-1') leakedIds.push(`${meta.name}: ${text}`)
        if (
          forbiddenDiagramIds.test(text) &&
          !/\d{1,2}:\d{2}/.test(text) &&
          !/丁目|番地|号|カラッツ|CARATS|STAGE\s*41|ステージ41/i.test(text)
        ) {
          leakedIds.push(`${meta.name}: ${text}`)
        }
      }
    }
  })

  assert.ok(seenMats.size >= 100, `Expected >= 100 unified signage materials, found ${seenMats.size}`)
  assert.deepEqual(doubleSided, [], 'Signage materials must never use DoubleSide')
  assert.deepEqual(badAspects, [], 'Signage canvas aspect ratios must match world geometry within 12%')
  assert.deepEqual(leakedIds, [], 'Diagram-only IDs or street-asset IDs must not appear on signage')

  resetArt()
  assert.equal(signCacheSize(), 0)
})
