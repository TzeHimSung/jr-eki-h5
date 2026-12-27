import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import sharp from 'sharp'
import { cityById } from '../../src/menu/japanMapData.ts'

test('The offline atlas covers all prefectural centres, designated cities and eight additional destinations', () => {
  const cities = JSON.parse(readFileSync(new URL('../../tools/menu-cities.json', import.meta.url)))
  const prefectures = '札幌 青森 盛岡 仙台 秋田 山形 福島 水戸 宇都宮 前橋 さいたま 千葉 東京 横浜 新潟 富山 金沢 福井 甲府 長野 岐阜 静岡 名古屋 津 大津 京都 大阪 神戸 奈良 和歌山 鳥取 松江 岡山 広島 山口 徳島 高松 松山 高知 福岡 佐賀 長崎 熊本 大分 宮崎 鹿児島 那覇'
  const others = '川崎 相模原 浜松 堺 北九州 函館 旭川 松本 高山 鎌倉 姫路 倉敷 別府'
  assert.deepEqual(cities.map(p => p.jp).sort(), (prefectures + ' ' + others).split(' ').sort())
  assert.equal(new Set(cities.map(p => p.id)).size, 60)
  for (const p of cities) {
    assert.ok(p.lon > 122 && p.lon < 146 && p.lat > 24 && p.lat < 46, p.id)
    assert.match(p.en, /^[A-Z][a-z]+$/)
  }
})

const read = (key) => JSON.parse(gunzipSync(readFileSync(new URL(`../../public/shared/maps/atlas/${key}.bin`, import.meta.url))))

test('simplifying coastlines does not drop whole islands from either overview', async () => {
  for (const key of ['japan', 'overview']) {
    const { land } = read(key)
    for (const id of ['sapporo', 'tokyo', 'kochi', 'kumamoto', 'naha']) {
      const { x, y } = cityById(id)
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x-300} ${y-300} 600 600"><path d="${land}" fill="white"/></svg>`
      const pixels = await sharp(Buffer.from(svg)).resize(50).raw().toBuffer()
      assert.ok(pixels.some(c => c > 0), `${key}/${id}: missing land`)
    }
  }
})

test('the landing view includes the southwestern islands; geography does not depend on station availability', () => {
  const japan = read('japan')
  assert.ok(japan.land.split('Z').length > 30)
  const atlas = read('overview')
  assert.ok(atlas.places.some(p => p[2] === '高槻' && p[3] === 'Takatsuki'))
  assert.ok(atlas.places.some(p => p[2] === '枚方' && p[3] === 'Hirakata'))
  assert.ok(!atlas.places.some(([, , , en]) => en === 'Tokyo'), 'Tokyo already has a primary label')
  const tiles = atlas.tiles.map(read)
  assert.ok(tiles.every(tile => !tile.places))
  assert.ok(atlas.places.every(([, , jp, en, kind]) => jp && en && ['city', 'town', 'village'].includes(kind)))
  const cities = JSON.parse(readFileSync(new URL('../../tools/menu-cities.json', import.meta.url)))
  for (const { id, lon, lat } of cities) {
    const x = (lon - 122) * 9000
    const y = (46 - lat) * 11100
    const sheet = read(`${Math.floor(x / 6400)}-${Math.floor(y / 6400)}`)
    assert.ok(sheet.land && sheet.road && sheet.park && sheet.block, id)
  }
})
