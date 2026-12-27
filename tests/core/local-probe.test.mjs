import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { localProbe } from '../../src/core/localProbe.ts'

test('a moving floor probe publishes complete cubes, holds the last origin and isolates new floors', () => {
  const actor = new T.Group()
  const cubes = new Set()
  const target = {}
  let current = target, disposed = 0
  const renderer = {
    shadowMap: { autoUpdate: true },
    setRenderTarget(value) {
      current = value
      if (current !== target && !cubes.has(current)) {
        cubes.add(current)
        current.addEventListener('dispose', () => disposed++)
      }
    },
    getRenderTarget: () => current,
    render() {
      assert.equal(actor.visible, false)
      assert.equal(this.shadowMap.autoUpdate, false)
    },
  }
  const { update, stats, uniforms, dispose } = localProbe(renderer, new T.Scene())
  const capture = (floor, x, busy = false) => update(floor, { x, y: 0, z: 2 }, [actor], busy)
  for (let i = 0; i < 20; i++) capture(0, 0)
  assert.equal(stats.faces, 6)
  const first = uniforms.probeMap.value
  for (let i = 0; i < 6; i++) capture(0, 13)
  assert.equal(stats.active, true)
  assert.ok(stats.faces > 6 && stats.faces < 12)
  assert.equal(uniforms.probeMap.value, first)
  assert.equal(uniforms.probeCenter.value.x, 0)
  for (let i = 0; i < 32; i++) capture(0, 13, true)
  assert.equal(stats.faces, 12, 'even sustained busy frames cannot starve a refresh')
  assert.notEqual(uniforms.probeMap.value, first)
  assert.equal(uniforms.probeCenter.value.x, 13)
  // Starting the next refresh moves the staging center only. Moving less
  // than 12 m from there can still leave the completed cube's local box.
  capture(0, 26)
  assert.equal(stats.active, true)
  capture(0, 34)
  assert.equal(stats.active, false)
  assert.equal(uniforms.probeStrength.value, 0)
  for (let i = 0; i < 15; i++) capture(0, 34)
  assert.equal(stats.active, true)
  assert.equal(uniforms.probeCenter.value.x, 26)
  capture(6, 34)
  assert.equal(uniforms.probeStrength.value, 0)
  assert.equal(stats.active, false)
  capture(null, 13)
  assert.equal(stats.active, false)
  assert.equal(current, target)
  assert.equal(actor.visible, true)
  assert.equal(renderer.shadowMap.autoUpdate, true)
  dispose()
  assert.equal(disposed, 2)
})
