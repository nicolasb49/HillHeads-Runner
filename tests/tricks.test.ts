import test from 'node:test'
import assert from 'node:assert/strict'
import { RunPhysics, Terrain } from '../src/game/physics.ts'
import { directions, TrickLine, type Trick } from '../src/game/tricks.ts'

const dt = 1 / 120
function approach() {
  const r = new RunPhysics(new Terrain(42))
  for (let i = 0; i < 200; i++) r.step(dt, false)
  return r
}

for (const move of directions) {
  test(move + ' starts a jump, reaches the pose and banks only on snow', () => {
    const r = approach()
    assert.equal(r.step(dt, false, false, false, move), 'jump')
    assert.ok(r.line.pose[move] > 0)
    for (let i = 0; i < 20; i++) r.step(dt, false)
    assert.ok(r.line.pose[move] > 0.95)
    assert.equal(r.trickScore, 0)
    assert.equal(r.pendingScore, 65)
    while (!r.grounded && !r.over) r.step(dt, false)
    assert.deepEqual(r.landedMoves, [move])
    assert.equal(r.trickScore, 65)
    assert.ok(r.boostLeft > 0 && r.bonus > 0 && !r.crashed)
    assert.equal(r.line.pose[move], 0)
    assert.equal(r.line.pending.length, 0)
  })
}

test('changing direction blends both poses and pause clears an early second input', () => {
  for (const cancel of [true, false]) {
    const line = new TrickLine()
    line.request('nose')
    for (let i = 0; i < 15; i++) line.update(dt, 1)
    line.request('tail')
    line.update(dt, 1)
    if (cancel) line.cancel()
    for (let i = 0; i < 14; i++) line.update(dt, 1)
    if (!cancel) assert.ok(line.pose.nose > 0.25 && line.pose.tail > 0.25)
    for (let i = 0; i < 24; i++) line.update(dt, 1)
    assert.deepEqual(line.pending, cancel ? ['nose'] : ['nose', 'tail'])
  }
})

test('four grabs can mix with a flip without changing rotation, repeats and late taps do not farm points', () => {
  const r = approach()
  const stock = approach()
  const inputs = new Map<number, Trick>([
    [0, 'tail'],
    [30, 'rocket'],
    [60, 'nose'],
    [90, 'method'],
    [120, 'tail'],
  ])
  for (let i = 0; i < 480 && !r.over; i++) {
    const event = r.step(dt, i < 140, i === 0, false, inputs.get(i))
    stock.step(dt, i < 140)
    assert.equal(stock.turns, r.turns)
    if (event === 'perfect') break
    assert.equal(stock.y, r.y)
  }
  assert.equal(r.totalFlips, 1)
  assert.equal(r.trickScore, (100 + 4 * 65) * 5)
  assert.ok(r.speed > stock.speed && r.bonus > stock.bonus && r.coins === stock.coins + 4)
  const late = approach()
  late.step(dt, true)
  while (late.airtimeLeft > 0.05) late.step(dt, false)
  late.step(dt, false, false, false, 'method')
  while (!late.grounded && !late.over) late.step(dt, false)
  assert.equal(late.trickScore, 0)
})

test('a rail carries the line through a ring, but crashing loses both bonuses', () => {
  for (const ring of [false, true])
    for (const fail of [true, false]) {
      const r = approach()
      r.step(dt, false, false, false, 'method')
      for (let i = 0; i < 30; i++) r.step(dt, false)
      r.x = r.railStart + (ring ? 180 : 610)
      r.y = r.railY(r.x) - 1
      r.vy = 520
      assert.equal(r.step(dt, false), 'grind')
      assert.equal(r.trickScore, 0)
      assert.deepEqual(r.line.pending, ['method'])
      r.step(dt, false, false, false, 'nose')
      if (fail) r.turns = 0.5
      while (!r.grounded && !r.over) r.step(dt, false)
      assert.equal(r.crashed, fail)
      assert.equal(r.trickScore, fail ? 0 : ring ? (130 + 50 + 100) * 4 : (130 + 50) * 3)
      assert.equal(r.landedRings, ring && !fail ? 1 : 0)
      assert.equal(r.line.rings, 0)
      assert.equal(r.line.pending.length, 0)
    }
})

test('at top speed a ring only scores once, inside its opening with a committed trick', () => {
  for (const offset of [-150, 0, 149])
    for (const move of ['method', undefined] as const) {
      const r = approach()
      r.step(dt, false, true, false, move)
      for (let i = 0; i < 18; i++) r.step(dt, false)
      r.x = r.ringX - 10
      r.y = r.ringY + 38 + offset
      r.vx = 2400
      r.vy = 0
      const hit = offset === 0 && !!move
      r.step(dt, false)
      assert.equal(r.ringPassed, hit)
      r.step(dt, false)
      assert.equal(r.ringPassed, false)
      assert.equal(r.line.rings, hit ? 1 : 0)
      assert.equal(r.trickScore, 0)
    }
})
