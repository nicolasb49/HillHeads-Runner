import assert from 'node:assert/strict'
import test from 'node:test'
import { RunPhysics, Terrain, kmh, MAX_SPEED } from '../src/game/physics.ts'

const hz = 120

function finish(seed: number, input: (run: RunPhysics) => boolean) {
  const run = new RunPhysics(new Terrain(seed))
  let ticks = 0,
    skips = 0
  let peak = 0
  let held = false
  let remaining = run.maxTime * hz

  while (!run.over) {
    // Sample the controls every 100 ms so releases needn't be frame-perfect.
    if (ticks % 12 === 0) held = input(run)
    const { x, grounded } = run
    const event = run.step(1 / hz, held)
    ticks++
    if (event === 'perfect' && run.hills >= 2) skips++
    assert.ok(ticks <= 300 * hz, 'run did not finish within five simulated minutes')

    peak = Math.max(peak, run.speed)
    assert.ok(run.speed <= MAX_SPEED + 1e-8)
    assert.ok(run.x > x && Number.isFinite(run.speed))
    const ground = run.terrain.sample(run.x)
    assert.ok(run.y <= ground.y)
    if (run.grinding) assert.equal(run.y, run.railY(run.x))
    else if (run.grounded) {
      assert.equal(run.y, ground.y)
      assert.ok(Math.abs(run.vy - run.vx * ground.slope) < 1e-8)
    }
    assert.equal(event === 'jump' || event === 'lift', grounded && !run.grounded)
    assert.equal(
      event === 'grind' || event === 'land' || event === 'touch' || event === 'crash' || event === 'perfect',
      !grounded && run.grounded,
    )

    // Track the clock in integer ticks, including bonuses clipped by the cap.
    remaining = Math.max(0, remaining - 1)
    if (event === 'perfect') remaining = Math.min(run.maxTime * hz, remaining + run.bonus * hz)
    if (run.encounter?.result === 'hit') remaining = Math.max(0, remaining - 1.5 * hz)
    assert.notEqual(event, 'crash')
    assert.ok(Math.abs(run.timeLeft * hz - remaining) < 1e-6)
  }
  assert.equal(run.timeLeft, 0)
  return { ticks, peak: kmh(peak), distance: run.distance, flips: run.totalFlips, skips }
}

function lip(r: RunPhysics) {
  return r.grounded && (r.grinding || r.terrain.sample(r.x).slope < 0.09)
}

function oneFlip(r: RunPhysics) {
  if (r.grounded) return lip(r)
  return r.turns === 0 ? r.canFlip : r.rotating && !r.releaseTurn && r.turns < 0.9
}

for (const seed of [0, 7, 42, 0x1234abcd, 0x7fffffff]) {
  test(`timing still pays off with 100 ms inputs through game over (seed ${seed})`, () => {
    const coast = finish(seed, () => false)
    const timed = finish(seed, lip)
    const tricks = finish(seed, oneFlip)
    assert.ok(tricks.peak >= 200 && tricks.peak > coast.peak)
    assert.ok(tricks.flips >= 5)
    assert.ok(tricks.skips > 0)
    assert.ok(timed.ticks > coast.ticks)
    assert.ok(timed.distance > coast.distance)
    assert.ok(tricks.distance > timed.distance)
    assert.ok(tricks.ticks > coast.ticks)
  })
}

test('a missed rotation ends the run even with time left', () => {
  const r = new RunPhysics(new Terrain(42))
  r.grounded = false
  r.y -= 1
  r.vy = 900
  r.combo = 3
  r.turns = 0.5
  const speed = r.speed
  const coins = r.coins
  assert.equal(r.step(1 / hz, false), 'crash')
  assert.equal(r.combo, 0)
  assert.ok(r.speed < speed && r.crashed && r.over && r.timeLeft > 49 && r.totalFlips === 0)
  const final = [r.x, r.y, r.timeLeft, r.coins]
  assert.equal(r.coins, coins)
  assert.equal(r.step(1 / hz, true), null)
  assert.deepEqual([r.x, r.y, r.timeLeft, r.coins], final)
})

test('the trick cue accounts for gate collisions and the last tick of a high line', () => {
  for (const seed of [36, 37, 51, 64, 99]) {
    const gear = seed < 64 ? undefined : { wax: 3, pop: 3, spin: 3, magnet: 3, balance: 3 }
    const r = new RunPhysics(new Terrain(seed), gear)
    let held = false
    for (let i = 0; i < 120 * 220 && !r.over; i++) {
      if (i % 12 === 0) held = oneFlip(r)
      assert.notEqual(r.step(1 / 120, held), 'crash', 'unexpected rotation on seed ' + seed)
    }
    assert.equal(r.timeLeft, 0)
    assert.ok(r.totalFlips > 5)
  }
})
