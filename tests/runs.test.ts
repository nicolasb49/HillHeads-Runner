import assert from 'node:assert/strict'
import test from 'node:test'
import { RunPhysics, Terrain } from '../src/game/physics.ts'

const hz = 120

function finish(seed: number, input: (run: RunPhysics) => boolean) {
  const run = new RunPhysics(new Terrain(seed))
  let ticks = 0,
    skips = 0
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

    assert.ok(run.x > x && Number.isFinite(run.speed))
    const ground = run.terrain.sample(run.x)
    assert.ok(run.y <= ground.y)
    if (run.grounded) {
      assert.equal(run.y, ground.y)
      assert.ok(Math.abs(run.vy - run.vx * ground.slope) < 1e-8)
    }
    assert.equal(event === 'jump' || event === 'lift', grounded && !run.grounded)
    assert.equal(
      event === 'land' || event === 'touch' || event === 'crash' || event === 'perfect',
      !grounded && run.grounded,
    )

    // Track the clock in integer ticks, including bonuses clipped by the cap.
    remaining = Math.max(0, remaining - 1)
    if (event === 'perfect') remaining = Math.min(run.maxTime * hz, remaining + run.bonus * hz)
    if (event === 'crash') remaining = Math.max(0, remaining - 2 * hz)
    assert.ok(Math.abs(run.timeLeft * hz - remaining) < 1e-6)
  }
  assert.equal(run.timeLeft, 0)
  return { ticks, distance: run.distance, flips: run.totalFlips, skips }
}

for (const seed of [0, 7, 42, 0x1234abcd, 0x7fffffff]) {
  test(`timing still pays off with 100 ms inputs through game over (seed ${seed})`, () => {
    const coast = finish(seed, () => false)
    const tuck = finish(seed, () => true)
    const timed = finish(seed, (run) => run.grounded && run.vy > 0)
    const tricks = finish(seed, (r) => (r.grounded ? r.vy > 0 : r.turns < 0.82))
    assert.ok(tricks.flips > 0 && tricks.distance > timed.distance)
    assert.ok(timed.skips > 0)
    assert.ok(timed.ticks > coast.ticks)
    assert.ok(timed.distance > Math.max(coast.distance, tuck.distance))
  })
}

test('a late release costs speed, two seconds and the chain', () => {
  const r = new RunPhysics(new Terrain(42))
  r.grounded = false
  r.y -= 1
  r.vy = 900
  r.combo = 3
  r.turns = 0.5
  const speed = r.speed
  assert.equal(r.step(1 / hz, false), 'crash')
  assert.equal(r.combo, 0)
  assert.ok(r.speed < speed && r.timeLeft < 48 && r.totalFlips === 0)
})
