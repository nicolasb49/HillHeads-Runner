import test from 'node:test'
import assert from 'node:assert/strict'
import { Course, crossing } from '../src/game/course.ts'
import { RunPhysics, Terrain } from '../src/game/physics.ts'

test('all six encounters repeat in shuffled sets with clear rail approaches and bounded storage', () => {
  const terrain = new Terrain(25)
  const course = new Course(25)
  const items = new Map<number, string>()
  for (let x = 0; x < 100000; x += 400) {
    course.populate(x, terrain)
    assert.ok(course.items.length < 12)
    for (const item of course.items) {
      assert.ok(item.x % 4800 < 3700)
      assert.equal(item.y, terrain.sample(item.x).y)
      items.set(item.x, item.kind)
    }
  }
  const list = [...items.entries()]
  for (let i = 1; i < list.length; i++) {
    assert.notEqual(list[i - 1][1], list[i][1])
    assert.ok(list[i][0] - list[i - 1][0] > 600)
  }
  for (let i = 2; i + 6 <= list.length; i += 6)
    assert.equal(new Set(list.slice(i, i + 6).map((x) => x[1])).size, 6)
})

test('crossing rewards jumping, ducking and taking the aerial bell line', () => {
  const r = new RunPhysics(new Terrain(42))
  const [log, bell] = r.course.items
  assert.equal(crossing(log, 0, true, false), 'hit')
  assert.equal(crossing(log, 46, false, false), 'cleared')
  assert.equal(crossing(log, 0, false, true), 'smash')
  assert.equal(crossing({ ...log, kind: 'gate' }, 0, true, false), 'cleared')
  assert.equal(crossing(bell, 0, true, false), 'miss')
  assert.equal(crossing(bell, 155, false, false), 'cleared')
})
test('each encounter resolves once, penalties leave the board rideable and springs launch', () => {
  for (const kind of ['stone', 'ice', 'spring', 'gate'] as const) {
    const r = new RunPhysics(new Terrain(42))
    const item = r.course.items[0]
    Object.assign(item, { kind, x: 1 })
    r.step(1 / 120, false, false, kind === 'gate')
    assert.equal(r.hits, kind === 'stone' ? 1 : 0)
    assert.equal(r.passed, 1 - r.hits)
    assert.equal(r.grounded, kind !== 'spring')
    if (kind === 'ice') assert.ok(r.boostLeft > 0)
    if (kind === 'stone') assert.ok(r.timeLeft < 49)
    for (let i = 0; i < 60; i++) r.step(1 / 120, false)
    assert.equal(r.passed + r.hits, 1)
    assert.ok(r.speed > 0 && !r.over)
  }
})
