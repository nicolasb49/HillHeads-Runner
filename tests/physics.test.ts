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

function launch(seed = 42, frames = 150) {
  const r = new RunPhysics(new Terrain(seed))
  for (let i = 0; i < frames; i++) r.step(dt, true)
  assert.ok(r.sweetSpot)
  assert.equal(r.step(dt, false), 'jump')
  return r
}

test('a tap between frames launches once, a cancelled hold never jumps', () => {
  const tap = new RunPhysics(new Terrain(42))
  assert.equal(tap.step(dt, false, true), 'jump')
  for (let i = 0; i < 50; i++) tap.step(dt, false)
  assert.equal(tap.turns, 0)
  const r = new RunPhysics(new Terrain(42))
  for (let i = 0; i < 145; i++) r.step(dt, true)
  r.cancelInput()
  assert.ok(!r.step(dt, false) && r.grounded)
})

test('a clean landing rewards time and a rough landing breaks the combo', () => {
  const run = new RunPhysics(new Terrain(42))
  run.timeLeft = 30
  let held = false
  for (let frame = 0; frame < 6000; frame++) {
    const before = run.timeLeft
    if (frame % 12 === 0) held = run.grounded && !run.sweetSpot && run.distance < 120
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

test('the first bowl gives time for a double across seeds', () => {
  for (const seed of [0, 1, 123, 12345, -1, 42]) {
    const r = launch(seed)
    assert.ok(r.airtimeLeft > 2 * r.flipSeconds)
    assert.equal(r.coins, 5)
    for (let i = 0; !r.grounded && !r.over; i++) {
      const before = r.coins
      if (r.step(dt, i === 12 || i === 140) === 'perfect') assert.ok(r.coins >= before + 6)
    }
    assert.equal(r.totalFlips, 2)
    assert.equal(r.combo, 1)
    assert.ok(r.hills >= 1)
  }
})

test('each upgrade changes the relevant part of a run', () => {
  const stock = new RunPhysics(new Terrain(1))
  const tuned = new RunPhysics(new Terrain(1), { wax: 3, pop: 3, spin: 3, magnet: 3, balance: 3 })
  for (const r of [stock, tuned]) {
    r.pickups.unshift({ x: 0, y: r.y - 180 })
    for (let i = 0; i < 150; i++) r.step(dt, true)
  }
  assert.ok(tuned.speed > stock.speed && tuned.coins > stock.coins)
  for (const r of [stock, tuned]) {
    r.step(dt, false)
    for (let i = 0; i < 52; i++) r.step(dt, true)
  }
  assert.ok(tuned.turns > stock.turns && tuned.vy < stock.vy)
  for (const r of [stock, tuned]) {
    // Isolate balance from rotation speed with a fresh midair pose.
    const landing = new RunPhysics(new Terrain(1), {
      spin: 0,
      wax: 0,
      magnet: 0,
      pop: 0,
      balance: r === stock ? 0 : 3,
    })
    landing.grounded = false
    landing.y -= 1
    landing.vy = 1500
    landing.turns = 0.8
    assert.equal(landing.step(dt, false), r === stock ? 'crash' : 'perfect')
  }
})

test('a late flip still crashes and loses the unbanked grab', () => {
  const r = launch()
  while (r.airtimeLeft > 0.64) r.step(dt, false)
  while (!r.over && !r.grounded) r.step(dt, true)
  assert.ok(r.crashed && !r.totalFlips && !r.trickScore)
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
    assert.equal(r.step(dt, false, true), 'jump')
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

test('early and late releases both work without accidental extra rotations', () => {
  for (const frames of [134, 145, 158, 174, 187]) {
    const r = launch(42, frames)
    for (let i = 0; !r.grounded && !r.over; i++) r.step(dt, i >= 9)
    assert.equal(r.totalFlips, 1)
    assert.ok(r.grabbed && r.trickScore === 145)
    assert.ok(r.boostLeft > 0 && !r.crashed)
    assert.notEqual(r.step(dt, false), 'jump')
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

test('one air tap and holding are different tricks without a change in trajectory', () => {
  const flip = launch(),
    grab = launch()
  for (let i = 0; !flip.grounded && !flip.over; i++) {
    flip.step(dt, i === 12)
    grab.step(dt, i >= 12)
    assert.equal(flip.y, grab.y)
  }
  assert.equal(flip.totalFlips, 1)
  assert.equal(grab.totalFlips, 1)
  assert.equal(grab.trickScore - flip.trickScore, 45)
  assert.ok(grab.bonus > flip.bonus)
})

test('landing compresses into the snow without blocking a deliberate jump', () => {
  for (const manual of [true, false]) {
    const r = launch()
    while (!r.grounded && !r.over) r.step(dt, false)
    if (manual) assert.equal(r.step(dt, false, true), 'jump')
    else
      for (let i = 0; i < 35; i++) {
        r.step(dt, false)
        assert.ok(r.grounded)
      }
  }
})

test('every release in the opening cue leaves enough airtime for a single', () => {
  for (const seed of [0, 1, 42, 123, 1234, -1]) {
    const line = new RunPhysics(new Terrain(seed))
    let count = 0
    for (let i = 1; i <= 200; i++) {
      line.step(dt, true)
      if (!line.sweetSpot) continue
      const r = launch(seed, i)
      assert.ok(r.airtimeLeft > r.flipSeconds + 0.3)
      count++
    }
    assert.ok(count >= 60)
  }
})

test('a centered launch can collect the entire first coin arc before landing', () => {
  for (const seed of [0, 1, 42, 123, 1234, -1]) {
    const r = launch(seed)
    const arc = r.pickups.filter((c) => c.x < 2400)
    assert.equal(arc.length, 9)
    let count = 0
    while (r.x < 2400 && !r.over) {
      r.step(dt, false)
      count += r.collected.length
    }
    assert.equal(count, arc.length)
  }
})
