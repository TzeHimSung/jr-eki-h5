import test from 'node:test'
import assert from 'node:assert/strict'
import * as world from '../../../src/stations/osaka/world.ts'
import { pedestrians } from '../../../src/core/pedestrians.ts'
import { costumes, animator, packWalkers, motionStride, stride, poseOffset } from '../../../src/core/frameData.ts'
import { conversationCue, overheard } from '../../../src/core/conversation.ts'

test('Nearby subtitles follow gestures once, in both languages, and stay on their own floor', () => {
  const sample = overheard(world.conversations)
  for (const group of world.conversations) {
    const friends = world.meetingPoints.filter(p => p.conversation === group.id)
    assert.equal(group.lines.length, friends.length)
    const displayed = []
    let last
    for (let i = 0; i < 400; i++) {
      const time = i / 10
      const line = sample(group, time)
      if (line && line !== last) {
        assert.ok(line.en && line['zh-CN'])
        displayed.push(line)
        const targets = friends.map(() => 0)
        assert.ok(friends.some((_, seat) => conversationCue({
          circle: group.id, seat, yaw: targets, pitch: targets,
        }, time + 0.1, {}).speaking > 0))
      }
      last = line
    }
    assert.deepEqual(displayed, group.lines)
    assert.equal(sample({ ...group, y: group.y - 6 }, 41), undefined)
    assert.equal(sample({ ...group, x: group.x + 6 }, 42), undefined)
  }
})

test('Only plaza circles talk, with staggered turns, actual listeners and time to breathe', () => {
  const { agents } = pedestrians(world)
  const looks = structuredClone(costumes(agents, 5))
  const circles = Map.groupBy(agents.filter(a => a.conversation), a => a.conversation)
  assert.equal(circles.size, 5)
  assert.equal(looks.filter(a => a.social).length, Array.from(circles.values()).flat().length)
  for (const friends of circles.values()) {
    assert.ok(friends.length >= 3)
    assert.equal(new Set(friends.map(a => looks[a.index].profile)).size, friends.length)
    const heard = new Set()
    let pauses = 0
    for (let i = 0; i < 600; i++) {
      let speakers = 0
      for (const a of friends) {
        const look = looks[a.index]
        assert.ok(a.waiting && !a.role && !a.ramp && !a.queue)
        const cue = conversationCue(look.social, i / 20, {})
        assert.ok(Math.abs(cue.yaw) <= 1 && Math.abs(cue.pitch) < 0.33)
        if (cue.speaking > 0) speakers++
        if (cue.speaking > 0.9) heard.add(a.index)
        if (cue.listening > 0.98) {
          const target = friends.find(b => b !== a && conversationCue(looks[b.index].social, i / 20, {}).speaking > 0.98)
          if (target) {
            const direction = Math.atan2(target.x - a.x, target.z - a.z)
            assert.ok(Math.cos(direction - a.yaw - cue.yaw) > 0.97)
          }
        }
      }
      assert.ok(speakers <= 1)
      if (!speakers) pauses++
    }
    assert.ok(pauses > 0)
    assert.equal(heard.size, friends.length)
  }
})

test('Near-field gestures follow the same individual after culling and frame skips', () => {
  const { agents } = pedestrians(world)
  const friends = agents.filter(a => a.conversation === 1)
  const looks = costumes(agents, 5)
  const scratch = new Float32Array(motionStride * friends.length)
  const p = { x: -9, y: 6, z: -85 }
  const prepare = animator(looks)
  const read = (actors, time) => {
    const { data } = prepare(packWalkers(scratch, actors, p, 150), time, 0)
    const k = stride * (actors.indexOf(friends[0]) + 1) + poseOffset
    return data.slice(k, k + 45)
  }
  const first = read(friends, 2.5)
  read([], 2.5)
  assert.deepEqual(read(friends.slice().reverse(), 2.5), first)
  assert.notDeepEqual(read(friends, 4.5), first)
})
