import test from 'node:test'
import assert from 'node:assert/strict'
import { Descent, defaults } from '../src/classic/game/descent.ts'
import { Terrain, RunPhysics } from '../src/classic/game/physics.ts'

test('the opening line is reachable, time gains respect the cap, pickups expire', () => {
  const r = new Descent(new Terrain(42))
  let held = false,
    gains = 0,
    bells = 0,
    ice = 0
  const seen = new Set()
  for (let tick = 0; !r.over; tick++) {
    assert.ok(tick < 36000)
    if (tick % 12 === 0) held = r.vy > 0
    const before = r.timeLeft
    const event = r.step(1 / 120, held)
    if (event === 'perfect') {
      assert.ok(Math.abs(r.bonus - (r.timeLeft - before + 1 / 120)) < 1e-8)
      if (!gains) assert.ok(r.bonus < 2)
      gains++
    }
    for (const item of r.collected) {
      assert.ok(!seen.has(item))
      seen.add(item)
      if (item.kind === 'bell') bells++
    }
    if (r.encounter?.kind === 'ice') ice++
    if (tick === 220) assert.equal(r.coins, 5)
    assert.ok(r.pickups.length < 25)
  }
  assert.ok(bells > 0 && ice > 0)
  assert.equal(r.coins, seen.size + 4 * bells)
})

test('automatic flips finish before touchdown and cannot steer the board or change rewards', () => {
  const r = new Descent(new Terrain(0))
  const plain = new Descent(new Terrain(0), { ...defaults, flips: false })
  let held = false,
    flips = 0,
    long = 0
  for (let tick = 0; !r.over; tick++) {
    if (tick % 12 === 0) held = r.vy > 0
    const last = r.displayTurn
    const e = r.step(1 / 120, held)
    assert.equal(e, plain.step(1 / 120, held))
    assert.equal(r.x, plain.x)
    assert.equal(r.y, plain.y)
    assert.equal(r.timeLeft, plain.timeLeft)
    assert.equal(plain.displayTurn, 0)
    if (!last && r.displayTurn) flips++
    if (last && r.grounded) assert.equal(last, 1)
    if (e && e !== 'jump' && r.flightMeters > 22) long++
  }
  assert.ok(flips > 0 && long > 0)
  assert.equal(r.coins, plain.coins)
})
test('optional features off leaves the single-input simulation intact', () => {
  const r = new Descent(new Terrain(7, false), { ice: false, bells: false, flips: false, avalanche: false })
  const plain = new RunPhysics(new Terrain(7, false))
  for (let i = 0; !plain.over; i++) {
    const held = plain.vy > 0
    assert.equal(plain.step(1 / 120, held), r.step(1 / 120, held))
    assert.equal(r.x, plain.x)
    assert.equal(r.avalanche, 0)
    assert.ok(r.pickups.every((x) => x.kind === 'coin'))
  }
})

test('a timed release can clear consecutive crests without a jump button', () => {
  const r = new Descent(new Terrain(0))
  let held = false,
    crests = 0
  for (let i = 0; i < 120 * 50; i++) {
    if (i % 12 === 0) held = r.vy > 0
    const slope = r.terrain.sample(r.x).slope
    const e = r.step(1 / 120, held)
    if (e === 'jump') crests = 0
    if (!r.grounded && slope < 0 && r.terrain.sample(r.x).slope >= 0) crests++
    if (r.grounded && crests >= 2) return
  }
  assert.fail('roller pair was never cleared')
})
