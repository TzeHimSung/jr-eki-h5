import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
function makeCanvas() {
  const ctx = new Proxy({}, { get: (t, k) => t[k] ?? (() => ctx) })
  return { getContext: () => ctx }
}
globalThis.document = { createElement: makeCanvas }
const { Batch, resetArt } = await import('../../../src/core/art.ts')
const {
  JR_LINES,
  SIGN_THEMES,
  aspectCanvasSize,
  jrColumnNameplate,
  jrGateHeader,
  jrPillarStrip,
  jrPlatformEntryBoard,
  jrSplitBoard,
  jrStationNameplate,
  jrTicketHeader,
  reverseArrow,
  signCacheSize,
  umedaDoubleBanner,
  umedaExitPortal,
  umedaFaceMaterial,
  umedaHangingSign,
  umedaMonolith,
  umedaWallSign,
} = await import('../../../src/stations/osaka/signage/index.ts')

test('aspectCanvasSize matches world aspect ratios within 8% across extreme sign shapes', () => {
  const cases = [
    [3.8, 0.55],
    [0.32, 1.28],
    [1.4, 2.2],
    [0.45, 0.14],
    [6.2, 0.9],
    [1.1, 1.1],
    [2.288, 0.736],
  ]
  for (const [w, h] of cases) {
    const { width, height } = aspectCanvasSize(w, h)
    const ratio = (width / height) / (w / h)
    assert.ok(
      ratio >= 0.92 && ratio <= 1.08,
      `Aspect mismatch for ${w}x${h}: canvas ${width}x${height} ratio=${ratio.toFixed(3)}`,
    )
    assert.equal(width % 8, 0)
    assert.equal(height % 8, 0)
  }
})

test('sign material cache deduplicates identical panels and clears completely on resetArt()', () => {
  resetArt()
  assert.equal(signCacheSize(), 0)
  const a = jrStationNameplate({
    trackNumber: 22,
    line: 'F',
    right: { reading: 'しんおおさか', english: 'Shin-Osaka' },
    arrowSide: 'right',
  })
  const b = jrStationNameplate({
    trackNumber: 22,
    line: 'F',
    right: { reading: 'しんおおさか', english: 'Shin-Osaka' },
    arrowSide: 'right',
  })
  assert.equal(a, b)
  assert.equal(signCacheSize(), 1)
  resetArt()
  assert.equal(signCacheSize(), 0)
})

test('official JR West line badge contrasts protect legibility on G yellow and F blue-grey', () => {
  assert.equal(JR_LINES.G.fg, '#14161a')
  assert.equal(JR_LINES.G.bandInk, '#14161a')
  assert.equal(JR_LINES.R.fg, '#14161a')
  assert.equal(JR_LINES.F.bg, '#476f8f')
  assert.equal(JR_LINES.O.bg, '#d62a20')
  assert.equal(JR_LINES.A.bg, '#0072bc')
})

test('umedaHangingSign requires explicit back face for forward arrows and mirrors lateral arrows', () => {
  resetArt()
  const root = new T.Group()
  const batch = new Batch(root)

  assert.throws(() =>
    umedaHangingSign(batch, {
      x: 0,
      y: 3,
      z: 0,
      w: 3.2,
      theme: 'hankyu',
      front: { jp: '阪急 大阪梅田駅', en: 'Hankyu Railway', arrow: 'up' },
      ceilingY: 4.5,
    }),
  )

  umedaHangingSign(batch, {
    x: 0,
    y: 3,
    z: 0,
    w: 3.2,
    theme: 'hankyu',
    front: { jp: '阪急 大阪梅田駅', en: 'Hankyu Railway', arrow: 'up' },
    back: { jp: 'JR 大阪駅', en: 'JR Osaka Station', arrow: 'up' },
    ceilingY: 4.5,
  })
  umedaHangingSign(batch, {
    x: 5,
    y: 3,
    z: 0,
    w: 2.8,
    theme: 'osc',
    front: { jp: '時空の広場', en: 'Toki-no-Hiroba', arrow: 'left' },
    ceilingY: 4.5,
  })
  assert.equal(reverseArrow('left'), 'right')
  assert.equal(reverseArrow('upLeft'), 'upRight')
  assert.equal(reverseArrow('down'), 'down')
  assert.equal(reverseArrow('up'), undefined)
  batch.finish()
  assert.ok(root.children.length > 0)
})

test('all signage builders run cleanly in headless canvas stub and attach signMeta', () => {
  resetArt()
  const root = new T.Group()
  const b = new Batch(root)

  const mats = [
    jrStationNameplate({
      trackNumber: 1,
      line: 'O',
      left: { reading: 'ふくしま', english: 'Fukushima' },
      right: { reading: 'てんま', english: 'Temma' },
      arrowSide: 'left',
    }),
    jrColumnNameplate('G'),
    jrPillarStrip('p1', 0.42, 0.62, [
      { jp: '連絡橋出口', en: 'Bridge Gate', floor: '3F', arrow: 'left', kind: 'exit' },
      { jp: '21–24 のりば', en: 'Umekita Platforms', floor: 'B2', arrow: 'right', kind: 'transfer', badges: ['F'] },
    ]),
    jrSplitBoard('s1', 3.4, 0.54, [
      { tone: 'transfer', arrow: 'left', floor: 'B2', jp: '21–24番のりば', en: 'Tracks 21–24', badges: ['F'] },
      { tone: 'exit', arrow: 'right', floor: '1F', jp: '中央出口', en: 'Central Exit', icons: ['elevator'] },
    ]),
    jrGateHeader({
      jp: '中央口',
      en: 'Central Gate',
      multi: '中央检票口 / 중앙 개찰구',
      mode: 'entry',
      showJrMark: true,
      worldW: 4.8,
      worldH: 0.72,
    }),
    jrTicketHeader({ jp: 'みどりの券売機', en: 'Ticket Machine', kind: 'midori', worldW: 3.2, worldH: 0.5 }),
    jrPlatformEntryBoard(
      'pe1',
      3.6,
      0.66,
      [
        { number: '3', line: 'G', extraLine: 'A', lineJp: 'JR宝塚線', destJp: '宝塚・三田方面', destEn: 'Takarazuka / Sanda' },
        { number: '4', line: 'G', extraLine: 'A', lineJp: 'JR宝塚線', destJp: '篠山口・福知山方面', destEn: 'Sasayamaguchi' },
      ],
      'up',
    ),
    umedaFaceMaterial({ jp: 'ホワイティうめだ', en: 'Whity Umeda', exitCode: 'M-10', badges: ['M16'], arrow: 'right' }, 2.4, 0.52, 'umedaExit'),
  ]
  for (const m of mats) {
    assert.ok(m.userData.signMeta, 'signMeta missing')
    assert.ok(m.map, 'texture missing')
  }

  umedaWallSign(b, { x: 0, y: 2.6, z: 0, w: 2.2, h: 0.48, theme: 'kitte', face: { jp: 'KITTE大阪', en: 'KITTE Osaka' } })
  umedaExitPortal(b, { x: 4, y: 2.6, z: 0, w: 2.8, h: 0.56, exitCode: '3A', jp: '大阪メトロ 梅田駅', en: 'Osaka Metro Umeda', badges: ['M16'], arrow: 'down' })
  umedaDoubleBanner(b, { x: 8, y: 5, z: 0, w: 1.4, h: 2.4, ceilingY: 8, theme: 'grandFront', front: { jp: 'ナレッジキャピタル', en: 'Knowledge Capital' } })
  umedaMonolith(b, { x: 12, y: 0, z: 0, w: 0.9, h: 2.4, theme: 'sky', front: { jp: '梅田スカイビル', en: 'Umeda Sky Building', arrow: 'up' }, back: { jp: 'JR大阪駅', en: 'JR Osaka Station', arrow: 'up' } })
  b.finish()

  // Verify no theme uses the legacy generic navy #111e2a
  for (const [id, theme] of Object.entries(SIGN_THEMES)) {
    assert.notEqual(theme.bg.toLowerCase(), '#111e2a', `Theme ${id} must not use legacy navy`)
  }
})
