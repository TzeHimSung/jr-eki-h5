import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
export function summarize(tag) {
  const root = 'gpu/' + tag + '/'
  const get = (p) => JSON.parse(readFileSync(p))
  const meta = get('pack/meta.json'),
    info = get(root + 'info.json')
  const { width, height, from, limit, repeat } = info.options
  const rows = meta.frames.slice(from, from + limit).map(({ k }) => get(root + k + '.json'))
  const sum = (a) => a.reduce((s, x) => s + x, 0),
    avg = (a) => sum(a) / a.length
  function med(a) {
    const v = a.toSorted((a, b) => a - b)
    return 0.5 * (v[Math.floor(v.length / 2)] + v[Math.floor((v.length - 1) / 2)])
  }
  const totals = Object.fromEntries(Object.entries(meta.totals).filter(([k]) => !k.startsWith('g.')))
  const out = {
    tag,
    n: rows.length,
    width,
    height,
    repeat,
    capture: meta.path,
    all: meta.all,
    totals,
    coverage: totals.replay.tri / meta.main,
    main: meta.main,
    comparisons: {},
    modes: {},
    paired: {},
    sha: meta.sha,
  }
  const csv = [
    'frame,mode,t,id,triangles,preTriangles,submittedDraws,nonemptyDraws,medGPUms,meanGPUms,preMS,mipMS,cullMS,compactMS,colorDepthMS,toneMS,covered,depthLost,depthExtra,depthDelta,hdrDelta,rgbDelta,rgbAbsSum,rgbPeak',
  ]
  for (const mode of info.modes) {
    const perFrame = [],
      perRun = []
    const tri = [],
      draws = [],
      commands = [],
      items = []
    const compare = Object.fromEntries(info.diffKeys.map((k) => [k, 0]))
    let shots = 0
    for (const r of rows) {
      const m = r.runs[mode],
        c = r.counts[mode],
        d = r.diff[mode]
      assert.equal(m.length, repeat)
      assert.equal(r.order.length, repeat)
      for (const seq of r.order) assert.deepEqual(seq.toSorted(), info.modes.toSorted())
      const dur = m.map((a) => a.total)
      assert.ok(dur.every((t) => t > 0 && Number.isFinite(t)))
      const elapsed = med(dur)
      perFrame.push(elapsed)
      perRun.push(...dur)
      tri.push(c.tri)
      draws.push(c.draws)
      items.push(c.items)
      commands.push(c.commands)
      for (const [k, v] of Object.entries(d)) {
        if (k === 'peak') compare[k] = Math.max(v, compare[k])
        else compare[k] += v
      }
      assert.ok(d.covered > 0)
      assert.equal(d.invalid, 0)
      if (mode === 'direct' || mode === 'unlitgi') assert.equal(c.tri, r.info.tris)
      if (mode === 'hiz') {
        assert.equal(c.pre, r.info.occluders * 12)
        const png = (k) => root + r.k + '-' + k + '.png'
        if (existsSync(png('direct')) && existsSync(png('hiz'))) {
          const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex')
          if (hash(png('direct')) === hash(png('hiz'))) shots++
        }
      }
      const stage = (key) => avg(m.map((v) => v[key] ?? 0))
      csv.push(
        [
          r.k,
          mode,
          r.info.t,
          r.info.id,
          c.tri,
          c.pre,
          c.commands,
          c.draws,
          elapsed,
          avg(dur),
          stage('pre'),
          stage('mip0') + stage('mip1') + stage('mip2'),
          stage('cull'),
          stage('compact'),
          stage('draw'),
          stage('tone'),
          d.covered,
          d.lost,
          d.extra,
          d.depth,
          d.hdr,
          d.rgb,
          d.absSum,
          d.peak,
        ].join(','),
      )
    }
    out.comparisons[mode] = {
      ...compare,
      meanAbs: compare.absSum / (width * height * 3 * rows.length),
      samePNG: mode === 'hiz' ? shots : undefined,
    }
    const stages = Object.fromEntries(
      Object.keys(rows[0].runs[mode][0]).map((k) => [k, avg(rows.flatMap((r) => r.runs[mode].map((v) => v[k])))]),
    )
    out.modes[mode] = {
      medFrame: med(perFrame),
      meanFrame: avg(perFrame),
      medRun: med(perRun),
      medTris: med(tri),
      meanTris: avg(tri),
      meanItems: avg(items),
      meanCommands: avg(commands),
      meanNonempty: avg(draws),
      meanStages: stages,
    }
  }
  for (const [x, y] of [
    ['direct', 'frustum'],
    ['direct', 'hiz'],
    ['frustum', 'hiz'],
    ['direct', 'unlitgi'],
  ]) {
    const deltas = rows.map((r) => med(r.runs[x].map((t) => t.total)) - med(r.runs[y].map((t) => t.total)))
    out.paired[x + '-' + y] = {
      medDelta: med(deltas),
      meanDelta: avg(deltas),
      min: Math.min(...deltas),
      max: Math.max(...deltas),
      wins: deltas.filter((v) => v > 0).length,
      losses: deltas.filter((v) => v < 0).length,
      tied: deltas.filter((v) => v === 0).length,
      ratioOfMeans: 1 - out.modes[y].meanFrame / out.modes[x].meanFrame,
    }
  }
  writeFileSync(tag + '-summary.json', JSON.stringify(out, null, 2) + '\n')
  writeFileSync(tag + '-summary.csv', csv.join('\n') + '\n')
  console.table(
    Object.fromEntries(
      Object.entries(out.modes).map(([k, v]) => [k, { gpuMs: v.meanFrame, triangles: v.meanTris }]),
    ),
  )
  console.log('Main triangle coverage', out.coverage, 'time reduction', out.paired['direct-hiz'].ratioOfMeans)
  for (const mode of ['frustum', 'hiz', 'unlitgi']) {
    const diff = out.comparisons[mode]
    assert.equal(diff.depth, 0, mode + ' changed depth')
    if (mode !== 'unlitgi') {
      assert.equal(diff.hdr, 0, mode + ' changed HDR')
      assert.equal(diff.rgb, 0, mode + ' changed output')
    } else assert.ok(diff.rgb > 0, 'Lighting control had no effect')
  }
}
