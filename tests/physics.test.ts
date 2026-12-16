import assert from 'node:assert/strict'
import test from 'node:test'
import { RunPhysics, Terrain } from '../src/game/physics.ts'

const dt = 1 / 120

test('a seed recreates the same course after sampling distant terrain', () => {
  const terrain = new Terrain(123)
  const points = [-1_234, 0, 400, 900, 1_234_567]
  const original = points.map((x) => terrain.sample(x))
  for (let x = 0; x < 100_000; x += 200) terrain.sample(x)
  assert.deepEqual(
    points.map((x) => terrain.sample(x)),
    original,
  )
  assert.deepEqual(new Terrain(123).sample(900), terrain.sample(900))
  assert.notDeepEqual(new Terrain(124).sample(900), terrain.sample(900))
})

test('the analytic slope and curvature match the rendered hill profile', () => {
  const terrain = new Terrain(42)
  const h = 0.001
  for (let x = -500; x < 60_000; x += 17) {
    const a = terrain.sample(x - h)
    const b = terrain.sample(x + h)
    const { slope, curvature } = terrain.sample(x)
    assert.ok(Math.abs((b.y - a.y) / (2 * h) - slope) < 1e-5)
    const d2y = (b.slope - a.slope) / (2 * h)
    assert.ok(Math.abs(d2y / (1 + slope * slope) ** 1.5 - curvature) < 1e-5)
  }
})

test('press launches immediately and only a sustained hold rotates', () => {
  const tap = new RunPhysics(new Terrain(42))
  const spin = new RunPhysics(new Terrain(42))
  assert.equal(tap.step(dt, false, true), 'jump')
  assert.equal(spin.step(dt, true), 'jump')
  for (let i = 0; i < 15; i++) {
    tap.step(dt, false)
    spin.step(dt, true)
  }
  assert.equal(spin.turns, 0)
  for (let i = 0; i < 20; i++) {
    tap.step(dt, false)
    spin.step(dt, true)
  }
  assert.equal(tap.turns, 0)
  assert.ok(spin.turns > 0)
  assert.equal(tap.y, spin.y)
})

test('a clean landing rewards time and a rough landing breaks the combo', () => {
  const run = new RunPhysics(new Terrain(42))
  run.timeLeft = 30
  let held = false
  for (let frame = 0; frame < 6000; frame++) {
    const before = run.timeLeft
    if (frame % 12 === 0) held = run.grounded && run.vy < -0.2 * run.vx
    const event = run.step(dt, held)
    if (event === 'perfect') {
      assert.equal(run.timeLeft, before - dt + run.bonus)
      assert.equal(run.combo, run.perfect)
    }
    if (event === 'land') {
      if (!run.perfect) continue
      assert.equal(run.combo, 0)
      return
    }
  }
  assert.fail('Expected a rough landing on this course')
})

test('the clock expires without input and the final distance stays fixed', () => {
  const run = new RunPhysics(new Terrain(42))
  for (let i = 0; i < 50 * 120; i++) run.step(dt, false)
  assert.ok(run.over)
  const distance = run.distance
  assert.ok(distance > 0)
  assert.equal(run.step(dt, true), null)
  assert.equal(run.distance, distance)
})

test('timing the first kicker creates airtime for a double on every course', () => {
  for (const seed of [0, 1, 123, 12345, -1]) {
    const terrain = new Terrain(seed)
    const timed = new RunPhysics(terrain)
    for (let i = 0; i < 200; i++) timed.step(dt, false)
    assert.equal(timed.step(dt, true), 'jump')
    while (!timed.grounded && !timed.over) timed.step(dt, false)
    assert.ok(timed.airTime > 2)
    assert.ok(timed.hills >= 1)
  }
})

test('ground rows are collected once and a double adds six coins on landing', () => {
  const r = new RunPhysics(new Terrain(42))
  assert.deepEqual(r.pickups, new RunPhysics(new Terrain(42)).pickups)
  for (let i = 0; i < 200; i++) r.step(dt, false)
  assert.equal(r.coins, 5)
  assert.equal(r.step(dt, true), 'jump')
  for (let i = 0; i < 314; i++) r.step(dt, true)
  while (!r.grounded && !r.over) {
    const before = r.coins
    if (r.step(dt, false) === 'perfect') assert.ok(r.coins >= before + 6)
  }
  assert.equal(r.totalFlips, 2)
  assert.equal(r.combo, 1)
})

test('each upgrade changes the relevant part of a run', () => {
  const stock = new RunPhysics(new Terrain(1))
  const tuned = new RunPhysics(new Terrain(1), { wax: 3, pop: 3, spin: 3, magnet: 3, balance: 3 })
  for (const r of [stock, tuned]) {
    r.pickups.unshift({ x: 0, y: r.y - 180 })
    for (let i = 0; i < 200; i++) r.step(dt, false)
  }
  assert.ok(tuned.speed > stock.speed && tuned.coins > stock.coins)
  for (const r of [stock, tuned]) {
    r.step(dt, true)
    for (let i = 0; i < 52; i++) r.step(dt, true)
  }
  assert.ok(tuned.turns > stock.turns && tuned.vy < stock.vy)
  for (const r of [stock, tuned]) {
    r.y = r.terrain.sample(r.x).y - 1
    r.vy = 1500
    r.turns = 0.8
    assert.equal(r.step(dt, true), r === stock ? 'crash' : 'perfect')
  }
})

test('opening out slows a flip without unwinding it, even with full balance', () => {
  const r = new RunPhysics(new Terrain(42), { spin: 0, wax: 0, magnet: 0, pop: 0, balance: 3 })
  for (let i = 0; i < 200; i++) r.step(dt, false)
  r.step(dt, true)
  for (let i = 0; i < 70; i++) r.step(dt, true)
  const expected = r.releaseTurns
  while (!r.grounded && !r.over) {
    const turns = r.turns,
      rate = r.spinRate
    r.step(dt, false)
    assert.ok(r.turns >= turns && r.spinRate <= rate)
  }
  assert.ok(Math.abs(r.turns - expected) < 1e-6)
  assert.ok(r.crashed && r.totalFlips === 0)
})

test('apex acceleration follows the same gravity in world units', () => {
  const r = new RunPhysics(new Terrain(42))
  r.y -= 200
  r.grounded = false
  r.vy = 0
  r.step(dt, false)
  assert.ok(Math.abs(r.vy / dt - 9.81 * 40) < 1e-6)
})

test('rail defers a flip until the snow landing and allows a second takeoff', () => {
  for (const miss of [false, true]) {
    const r = new RunPhysics(new Terrain(42))
    r.pickups.length = 0 // isolate trick rewards from the coin arc
    r.x = r.railStart + 700
    r.y = r.railY(r.x) - 1
    r.vx = 500
    r.vy = 360
    r.turns = 1
    r.grounded = false
    assert.equal(r.step(dt, false), 'grind')
    assert.equal(r.totalFlips, 0)
    assert.equal(r.pendingFlips, 1)
    assert.equal(r.coins, 0)
    assert.equal(r.step(dt, true), 'jump')
    if (miss) r.turns = 0.5
    while (!r.grounded && !r.over) r.step(dt, false)
    assert.equal(r.crashed, miss)
    assert.equal(r.totalFlips, miss ? 0 : 1)
    assert.equal(r.pendingFlips, 0)
    assert.equal(r.boostLeft > 0, !miss)
    assert.equal(r.trickScore, miss ? 0 : 300)
    assert.equal(r.bestTrick, r.trickScore)
  }
})

test('riding underneath a rail never snaps the board onto it', () => {
  const r = new RunPhysics(new Terrain(42))
  r.grounded = false
  r.x = r.railStart + 100
  r.y = r.railY(r.x) + 5
  r.vy = 500
  r.step(dt, false)
  assert.ok(!r.grinding && r.y > r.railY(r.x))
})

test('the starting kicker accepts both early and late releases without over-rotating', () => {
  for (const seconds of [1.18, 1.3, 1.45, 1.6, 1.7]) {
    const r = new RunPhysics(new Terrain(42))
    for (let i = 0; i < 200; i++) r.step(dt, false)
    for (let i = 0; i < Math.round(seconds / dt); i++) r.step(dt, true)
    assert.ok(r.releaseReady)
    while (!r.over && !r.grounded) r.step(dt, false)
    assert.equal(r.totalFlips, 1)
    assert.ok(r.boostLeft > 0 && !r.crashed)
  }
})
test('pumping the descent and releasing in the bowl launches faster than coasting', () => {
  const r = new RunPhysics(new Terrain(42)),
    coast = new RunPhysics(new Terrain(42))
  for (let i = 0; i < 140; i++) {
    r.step(dt, false, false, true)
    coast.step(dt, false)
  }
  assert.ok(r.speed > coast.speed * 1.15 && r.pump > 0.8)
  for (let i = 0; i < 44 && r.grounded; i++) r.step(dt, false)
  assert.ok(!r.grounded && r.vy < 0 && r.pump === 0)
})

test('holding through a landed double does not start a flip on the next bump', () => {
  const r = new RunPhysics(new Terrain(42))
  for (let i = 0; i < 200; i++) r.step(dt, false)
  for (let i = 0; i < 600 && !r.over && !r.totalFlips; i++) r.step(dt, true)
  assert.equal(r.totalFlips, 2)
  let airborne = false
  for (let i = 0; i < 900; i++) {
    const event = r.step(dt, true)
    if (event === 'lift') airborne = true
    assert.equal(r.turns, 0)
    if (airborne && r.grounded) return
  }
  assert.fail('expected a passive hop after the double')
})
