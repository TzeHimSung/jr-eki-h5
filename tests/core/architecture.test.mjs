import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, posix, relative, resolve } from 'node:path'
import test from 'node:test'

const ROOT = resolve(new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))

function walkFiles(dir, exts) {
  const out = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = resolve(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full, exts))
    else if (exts.some((ext) => entry.name.endsWith(ext))) out.push(full)
  }
  return out
}

function toPosixRel(absPath) {
  return relative(ROOT, absPath).replace(/\\/g, '/')
}

function extractImports(source) {
  const staticSpecs = []
  const dynamicSpecs = []
  for (const m of source.matchAll(
    /(?:^|[\n;])\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
  )) {
    staticSpecs.push({ spec: m[1], isTypeOnly: /^\s*(?:import|export)\s+type\b/.test(m[0]) })
  }
  for (const m of source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)) {
    dynamicSpecs.push(m[1])
  }
  return { staticSpecs, dynamicSpecs }
}

function resolveImport(fileRel, spec) {
  if (!spec.startsWith('.')) return spec
  return posix.normalize(posix.join(posix.dirname(fileRel), spec))
}

test('Layer 0 boot shell stays independent of 3D engines, runtime, kit, and concrete stations', () => {
  const heavyPackages = new Set(['three', '@dimforge/rapier3d-compat', 'recast-navigation', 'three-mesh-bvh'])
  const visited = new Set()
  const queue = ['src/main.ts']

  while (queue.length > 0) {
    const fileRel = queue.pop()
    if (visited.has(fileRel)) continue
    visited.add(fileRel)
    const { staticSpecs } = extractImports(readFileSync(resolve(ROOT, fileRel), 'utf8'))
    for (const { spec, isTypeOnly } of staticSpecs) {
      if (isTypeOnly) continue
      const resolved = resolveImport(fileRel, spec)
      assert.ok(
        !heavyPackages.has(spec) && !spec.startsWith('three/'),
        `${fileRel} in boot graph must not statically import ${spec}`,
      )
      assert.ok(!resolved.startsWith('src/kit/'), `${fileRel} in boot graph must not import kit module ${resolved}`)
      assert.ok(
        !resolved.startsWith('src/core/runtime/'),
        `${fileRel} in boot graph must not import runtime module ${resolved}`,
      )
      assert.ok(
        !/^src\/stations\/[^/]+\//.test(resolved),
        `${fileRel} in boot graph must not statically import station implementation ${resolved}`,
      )
      if (resolved.startsWith('src/') && resolved.endsWith('.ts')) queue.push(resolved)
    }
  }
})

test('Layer 1 src/core never depends on src/kit or any concrete station implementation', () => {
  for (const abs of walkFiles(resolve(ROOT, 'src/core'), ['.ts'])) {
    const fileRel = toPosixRel(abs)
    const { staticSpecs, dynamicSpecs } = extractImports(readFileSync(abs, 'utf8'))
    for (const spec of [...staticSpecs.map((s) => s.spec), ...dynamicSpecs]) {
      const resolved = resolveImport(fileRel, spec)
      assert.ok(!resolved.startsWith('src/kit/'), `${fileRel} must not import ${resolved}`)
      assert.ok(
        !/^src\/stations\/(?!registry\.ts$)/.test(resolved),
        `${fileRel} must not import concrete station module ${resolved}`,
      )
    }
  }
})

test('Layer 2 src/kit never depends on any station under src/stations', () => {
  for (const abs of walkFiles(resolve(ROOT, 'src/kit'), ['.ts'])) {
    const fileRel = toPosixRel(abs)
    const { staticSpecs, dynamicSpecs } = extractImports(readFileSync(abs, 'utf8'))
    for (const spec of [...staticSpecs.map((s) => s.spec), ...dynamicSpecs]) {
      const resolved = resolveImport(fileRel, spec)
      assert.ok(!resolved.startsWith('src/stations/'), `${fileRel} must not import ${resolved}`)
    }
  }
})

test('Layer 3 stations never cross-import another station directory', () => {
  const stationsRoot = resolve(ROOT, 'src/stations')
  const stationIds = readdirSync(stationsRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)

  for (const id of stationIds) {
    for (const abs of walkFiles(resolve(stationsRoot, id), ['.ts'])) {
      const fileRel = toPosixRel(abs)
      const { staticSpecs, dynamicSpecs } = extractImports(readFileSync(abs, 'utf8'))
      for (const spec of [...staticSpecs.map((s) => s.spec), ...dynamicSpecs]) {
        const resolved = resolveImport(fileRel, spec)
        const match = /^src\/stations\/([^/]+)\//.exec(resolved)
        if (match) {
          assert.equal(match[1], id, `${fileRel} must not cross-import station "${match[1]}" (${resolved})`)
        }
      }
    }
  }
})

test('All browser source files under src/ avoid Node built-in imports', () => {
  for (const abs of walkFiles(resolve(ROOT, 'src'), ['.ts'])) {
    const fileRel = toPosixRel(abs)
    const { staticSpecs, dynamicSpecs } = extractImports(readFileSync(abs, 'utf8'))
    for (const spec of [...staticSpecs.map((s) => s.spec), ...dynamicSpecs]) {
      assert.ok(!spec.startsWith('node:'), `${fileRel} must stay browser-clean (found ${spec})`)
    }
  }
})

test('Node CLI tools under tools/ stay station-agnostic (no hardcoded Osaka paths)', () => {
  for (const abs of walkFiles(resolve(ROOT, 'tools'), ['.mjs'])) {
    const fileRel = toPosixRel(abs)
    const source = readFileSync(abs, 'utf8')
    assert.doesNotMatch(
      source,
      /src\/stations\/osaka|public\/stations\/osaka/,
      `${fileRel} must resolve stations via tools/stations.mjs instead of hardcoding osaka`,
    )
  }
})

test('public/ root keeps shared and per-station assets cleanly isolated', () => {
  const entries = readdirSync(resolve(ROOT, 'public')).sort()
  assert.deepEqual(entries, ['CREDITS.txt', 'shared', 'stations'])
})

test('Source files under src/ never import from offline references/ submodule', () => {
  for (const abs of walkFiles(resolve(ROOT, 'src'), ['.ts'])) {
    const fileRel = toPosixRel(abs)
    const { staticSpecs, dynamicSpecs } = extractImports(readFileSync(abs, 'utf8'))
    for (const spec of [...staticSpecs.map((s) => s.spec), ...dynamicSpecs]) {
      const resolved = resolveImport(fileRel, spec)
      assert.ok(
        !resolved.startsWith('references/') && !spec.includes('references/'),
        `${fileRel} must not import offline reference material (${spec})`,
      )
    }
  }
})
