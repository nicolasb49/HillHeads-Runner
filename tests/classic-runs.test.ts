import assert from 'node:assert/strict'
import test from 'node:test'
import { RunPhysics, Terrain } from '../src/classic/game/physics.ts'

const hz = 120

function finish(seed: number, input: (run: RunPhysics) => boolean) {
  const run = new RunPhysics(new Terrain(seed))
  let ticks = 0
  let held = false
  let remaining = run.maxTime * hz

  while (!run.over) {
    // Sample the controls every 100 ms so releases needn't be frame-perfect.
    if (ticks % 12 === 0) held = input(run)
    const { x, grounded } = run
    const event = run.step(1 / hz, held)
    ticks++
    assert.ok(ticks <= 300 * hz, 'run did not finish within five simulated minutes')

    assert.ok(run.x > x && Number.isFinite(run.speed))
    const ground = run.terrain.sample(run.x)
    assert.ok(run.y <= ground.y)
    if (run.grounded) {
      assert.equal(run.y, ground.y)
      assert.ok(Math.abs(run.vy - run.vx * ground.slope) < 1e-8)
    }
    assert.equal(event === 'jump', grounded && !run.grounded)
    assert.equal(event === 'land' || event === 'perfect', !grounded && run.grounded)

    // Track the clock in integer ticks, including bonuses clipped by the cap.
    remaining--
    if (event === 'perfect') remaining = Math.min(run.maxTime * hz, remaining + 2 * hz)
    assert.ok(Math.abs(run.timeLeft * hz - remaining) < 1e-6)
  }
  assert.equal(run.timeLeft, 0)
  return { ticks, distance: run.distance }
}

for (const seed of [0, 7, 42, 0x1234abcd, 0x7fffffff]) {
  test(`timing still pays off with 100 ms inputs through game over (seed ${seed})`, () => {
    const coast = finish(seed, () => false)
    const tuck = finish(seed, () => true)
    const timed = finish(seed, (run) => run.vy > 0)
    assert.ok(timed.ticks > coast.ticks)
    assert.ok(timed.distance > Math.max(coast.distance, tuck.distance))
  })
}

test('different jumps reward diving before or after the apex', () => {
  // Replay each takeoff twice, changing only when the player starts diving.
  function landing(takeoff: RunPhysics, threshold: number) {
    const flight = Object.assign(new RunPhysics(takeoff.terrain), takeoff)
    while (!flight.grounded && !flight.over) {
      const event = flight.step(1 / hz, flight.vy > threshold)
      if (event) return event
    }
  }

  let earlyWins = 0
  let lateWins = 0
  for (const seed of [1, 42, 123]) {
    const run = new RunPhysics(new Terrain(seed))
    for (let tick = 0; tick < run.maxTime * hz; tick++) {
      if (run.step(1 / hz, run.vy > 0) !== 'jump') continue
      const early = landing(run, -225)
      const late = landing(run, 225)
      if (early === 'perfect' && late === 'land') earlyWins++
      if (late === 'perfect' && early === 'land') lateWins++
    }
  }
  assert.ok(earlyWins > 0 && lateWins > 0)
})
