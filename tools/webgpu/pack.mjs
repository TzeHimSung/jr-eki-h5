import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { Matrix4, Box3, Vector3 } from 'three'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { decodeLight } from '../../src/core/bakedLight.ts'
import { parseStationArgs, loadStationTools } from '../stations.mjs'
const { stationId } = parseStationArgs()
const adapter = await loadStationTools(stationId)
const gi = readFileSync(resolve(adapter.assetsDir, 'lighting.gi'))
const atlas = decodeLight(gunzipSync(gi), 8192)
assert.deepEqual(atlas.header.key, adapter.lightBake.key)
process.chdir(resolve('.cache/webgpu', stationId))
mkdirSync('shots', { recursive: true })
const read = (f) => JSON.parse(readFileSync(f)),
  write = (k, x) => writeFileSync('pack/' + k, JSON.stringify(x))
const c = read('raw/capture.json')
const ids = new Map(c.frames.map((f) => [f.id, f])),
  rows = c.rows.filter((x) => ids.has(x.id))
assert.equal(c.outcome.total, c.outcome.reached)
assert.ok(rows.length >= 30)
assert.deepEqual(c.failures, [])
mkdirSync('pack', { recursive: true })
const binary = (k, a) => writeFileSync('pack/' + k + '.bin', Buffer.from(a.buffer, a.byteOffset, a.byteLength))
function raw(id) {
  const b = readFileSync('raw/' + id + '.bin')
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
}
const groups = Map.groupBy(
  rows.flatMap((r) => r.draws).filter((d) => d.kind === 'replay' && d.source !== 'merged'),
  (d) => d.id,
)
for (const ds of groups.values())
  if (ds.some((d) => d.world.some((n, i) => Math.abs(n - ds[0].world[i]) > 1e-5)))
    for (const d of ds) d.kind = 'movingParent'
const totals = {}
let all = 0
for (const r of rows) {
  assert.deepEqual([r.ct, r.tri], [ids.get(r.id).calls, ids.get(r.id).triangles])
  assert.equal(r.rev, true)
  assert.equal(
    r.ct,
    r.draws.reduce((s, d) => s + d.dc, 0),
  )
  assert.equal(
    r.tri,
    r.draws.reduce((s, d) => s + d.dn, 0),
  )
  for (const d of r.draws) {
    all += d.dn
    for (const k of [
      d.kind,
      ...(d.kind === 'replay'
        ? [
            'type.' + d.type,
            'g.' + d.geo,
            'style.' + d.style,
            d.surface.maps.length ? 'mapped' : 'plain',
            d.inst ? 'instanced' : 'individual',
            d.surface.receive ? 'recv' : 'noRecv',
            'instColor.' + d.surface.instColor,
          ]
        : []),
    ]) {
      const t = (totals[k] ??= { tri: 0, calls: 0, instances: 0 })
      t.tri += d.dn
      t.calls += d.dc
      t.instances += d.n
    }
  }
}
console.table(Object.fromEntries(Object.entries(totals).filter(([k]) => !k.startsWith('g.'))))
const geo = {},
  vertices = [],
  indices = []
for (const g of Object.values(c.geo)) {
  if (!totals['g.' + g.id]) continue
  const b = raw('g' + g.id),
    p = new Float32Array(b, 0, g.xyz),
    idx = new Uint32Array(b, g.xyz * 4, g.idx),
    norm = new Float32Array(b, (g.xyz + g.idx) * 4, g.xyz),
    vcol = new Float32Array(b, (g.xyz * 2 + g.idx) * 4, g.xyz)
  const uv = new Float32Array(b, (3 * g.xyz + g.idx) * 4, (g.xyz / 3) * 2)
  const off = vertices.length / 11,
    first = indices.length,
    box = new Box3(),
    point = new Vector3()
  for (let j = 0; j < g.xyz; j += 3) {
    for (const a of [p, norm, vcol]) vertices.push(a[j], a[j + 1], a[j + 2])
    vertices.push(uv[(j / 3) * 2], uv[(j / 3) * 2 + 1])
  }
  for (const id of idx) {
    assert.ok(id < p.length / 3)
    box.expandByPoint(point.fromArray(p, id * 3))
    indices.push(id + off)
  }
  geo[g.id] = { ...g, box, first }
}
assert.ok(vertices.every(Number.isFinite))
const block = Object.values(geo)
  .filter((g) => g.type === 'BoxGeometry' && g.idx === 36)
  .sort((a, b) => totals['g.' + b.id].tri - totals['g.' + a.id].tri)[0]
assert.ok(block.box.getSize(new Vector3()).distanceTo(new Vector3(1, 1, 1)) < 1e-6)
binary('vertices', Float32Array.from(vertices))
binary('indices', Uint32Array.from(indices))
for (const k of ['pages', 'depth', 'bounce']) binary(k, atlas[k])
const sha = createHash('sha256').update(gi).digest('hex')
binary('sky', new Uint8Array(raw('e0')))
const meta = {
  stationId,
  path: c.outcome,
  renderer: c.renderer,
  n: rows.length,
  all,
  totals,
  block: block.id,
  frames: [],
  header: atlas.header,
  layout: atlas.layout,
  sha,
  ambient: rows[0].ambient,
}
console.log(stationId, c.outcome, rows.length, atlas.header, sha)
const tex = Object.values(c.textures)
const bc = tex.filter((t) => t.compressed)
assert.ok(bc.length === 12 && bc.every((t) => t.format === 36492 && t.w === 2048 && t.h === 2048))
meta.pbr = bc
  .filter((t) => t.srgb)
  .map((t) => {
    const s = rows.flatMap((r) => r.draws).find((d) => d.surface?.diff === t.id).surface
    return [t.id, s.arm, s.norm]
  })
meta.mips = bc[0].mips
for (const t of bc) {
  assert.deepEqual(t.mips, meta.mips)
  binary('m' + t.id, new Uint8Array(raw('m' + t.id)))
}
meta.cards = tex.filter((t) => t.sheet != null).length
meta.sheets = Math.ceil(meta.cards / 64)
for (let k = 0; k < meta.sheets; k++) binary('t' + k, new Uint8Array(raw('t' + k)))
const mul = new Matrix4(),
  parent = new Matrix4(),
  box = new Box3(),
  size = new Vector3(),
  center = new Vector3()
for (const r of rows) {
  const mat = new Float32Array(raw('s' + r.key)),
    colors = new Float32Array(raw('c' + r.key)),
    record = r.draws.filter((d) => d.kind === 'replay'),
    n = record.reduce((s, d) => s + d.n, 0)
  assert.equal(mat.length, r.index * 16)
  assert.equal(colors.length, r.index * 3)
  let cursor = 0
  const candidate = record.reduce((s, d) => s + d.dn, 0)
  const xform = new Float32Array(n * 16),
    occ = [],
    items = new Float32Array(n * 8),
    surface = new Float32Array(n * 20)
  const bi = new Uint32Array(items.buffer),
    packets = [],
    sides = [],
    tiles = []
  for (const d of record) {
    const g = geo[d.geo],
      s = d.surface,
      group = packets.length,
      src = d.at - cursor
    d.at = cursor
    cursor += d.n
    sides.push(d.side)
    packets.push([g.idx, d.n, g.first, 0, d.at])
    parent.fromArray(d.world)
    const start = tiles.length / 4
    for (let i = d.at; i < d.at + d.n; i += 128) tiles.push(i, Math.min(d.at + d.n - i, 128), group, start)
    const t = c.textures[s.diff],
      bc = meta.pbr.findIndex((a) => a[0] === s.diff),
      card = t?.sheet != null
    const code = bc >= 0 ? bc + 1 : card ? -(1 + t.layer + t.sheet * 64) : 0
    const mark = bc >= 0 ? 'bc7' : card ? 'canvas' : s.maps.length ? 'unresolved' : 'unmapped'
    totals[mark] ??= { tri: 0, calls: 0, instances: 0 }
    totals[mark].tri += d.dn
    totals[mark].calls++
    totals[mark].instances += d.n
    const uv = s.uv ?? [1, 0, 0, 0, 1, 0, 0, 0, 1]
    for (let i = d.at; i < d.at + d.n; i++) {
      mul.fromArray(mat, 16 * (i + src)).premultiply(parent)
      mul.toArray(xform, 16 * i)
      mul.fromArray(xform, 16 * i)
      assert.ok(mul.determinant() > 0)
      box.copy(g.box).applyMatrix4(mul)
      box.getSize(size)
      box.getCenter(center)
      const k = i * 8
      center.toArray(items, k)
      bi[k + 3] = i
      items[k + 4] = 0.5 * size.x + 0.002
      items[k + 5] = 0.5 * size.y + 0.002
      items[k + 6] = 0.5 * size.z + 0.002
      const e = mul.elements
      const x = e[0] ** 2 + e[1] ** 2 + e[2] ** 2,
        y = e[4] ** 2 + e[5] ** 2 + e[6] ** 2,
        z = e[8] ** 2 + e[9] ** 2 + e[10] ** 2
      if (g.id === block.id && d.side !== 1 && Number(x >= 2.25) + Number(y >= 2.25) + Number(z >= 2.25) >= 2) {
        occ.push(i)
        bi[k + 7] = 1
      }
      const p = i * 20
      for (let j = 0; j < 3; j++) {
        surface[p + j] = s.base[j] * colors[(i + src) * 3 + j]
        surface[p + 4 + j] = s.emit[j] * s.power
      }
      surface[p + 3] = s.rough
      surface[p + 7] = s.metal
      surface[p + 8] = +s.receive
      surface[p + 9] = +s.vcol
      surface[p + 10] = +(d.style === 'MeshBasicMaterial')
      surface[p + 11] = code
      surface[p + 12] = uv[0]
      surface[p + 13] = uv[3]
      surface[p + 14] = uv[6]
      surface[p + 15] = s.scale?.[0] ?? 0
      surface[p + 16] = uv[1]
      surface[p + 17] = uv[4]
      surface[p + 18] = uv[7]
      surface[p + 19] = +(bc >= 0 && d.inst)
    }
  }
  assert.ok(occ.length > 0)
  assert.ok(surface.every(Number.isFinite))
  assert.equal(
    packets.reduce((s, [n, k]) => s + (n * k) / 3, 0),
    candidate,
  )
  const k = r.key,
    allBuffers = [xform, items, surface, Uint32Array.from(tiles), Uint32Array.from(occ)]
  writeFileSync('pack/f' + k + '.bin', Buffer.concat(allBuffers.map((a) => Buffer.from(a.buffer))))
  const vp = new Matrix4().fromArray(r.proj).multiply(new Matrix4().fromArray(r.view))
  assert.deepEqual(
    r.lights.map((l) => l.type),
    ['HemisphereLight', 'DirectionalLight', 'DirectionalLight', ...Array(6).fill('PointLight')],
  )
  assert.deepEqual(r.lights[1].pos, atlas.header.key)
  const info = {
    k,
    id: r.id,
    t: r.t,
    p: r.player,
    eye: r.eye,
    vp: vp.toArray(),
    proj: r.proj,
    view: r.view,
    actual: r.actual,
    n,
    candidate,
    bytes: allBuffers.map((a) => a.byteLength),
    occluders: [block.idx, occ.length, block.first, 0, 0],
    packets,
    sides,
    lights: r.lights,
    ambient: r.ambient,
    tiles: tiles.length / 4,
  }
  write('f' + k + '.json', info)
  meta.frames.push({
    k,
    id: r.id,
    t: r.t,
    p: r.player,
    eye: r.eye,
    total: r.tri,
    calls: r.ct,
    tris: candidate,
    n,
    occluders: occ.length,
    raw: info.packets.length,
    tiles: info.tiles,
    bytes: info.bytes,
    webgl: r.webgl,
  })
  if (r.webgl)
    await sharp(Buffer.from(raw('p' + k)), { raw: { width: r.webgl[0], height: r.webgl[1], channels: 4 } })
      .flip()
      .removeAlpha()
      .png()
      .toFile('shots/' + k + '-webgl.png')
}
meta.main = all - (totals.other?.tri ?? 0)
write('meta.json', meta)
console.log('Prepared', meta.frames.length, 'views, main triangle coverage', totals.replay.tri / meta.main)
