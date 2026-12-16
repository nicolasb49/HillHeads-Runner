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

function launch(seed = 42, frames = 200) {
  const r = new RunPhysics(new Terrain(seed))
  for (let i = 0; i < frames; i++) r.step(dt, false)
  assert.equal(r.step(dt, true), 'jump')
  assert.ok(!r.grounded && r.vy < 0)
  return r
}

test('even a short tap jumps immediately and releasing does not start a flip', () => {
  const tap = new RunPhysics(new Terrain(42))
  assert.equal(tap.step(dt, false, true), 'jump')
  const hold = launch(42, 0)
  for (let i = 0; i < 15; i++) {
    tap.step(dt, false)
    hold.step(dt, true)
    assert.equal(hold.y, tap.y)
  }
  hold.cancelInput()
  while (!hold.grounded) hold.step(dt, false)
  assert.equal(hold.turns, 0)
  assert.ok(!hold.crashed && !hold.totalFlips)
})

test('releasing mid-flip brakes, and pressing again can recover before contact', () => {
  for (const recover of [false, true]) {
    const r = launch()
    for (let i = 0; i < 76; i++) r.step(dt, true)
    const velocity = r.spinRate
    for (let i = 0; i < 24; i++) r.step(dt, false)
    assert.ok(r.spinRate < velocity / 10 && r.turns > 0.4 && r.turns < 0.65)
    let held = recover
    while (!r.grounded && !r.over) {
      if (r.releaseTurn) held = false
      r.step(dt, held)
    }
    assert.equal(r.crashed, !recover)
    assert.equal(r.totalFlips, recover ? 1 : 0)
  }
})

test('pressing just ahead of contact jumps once and cancelling drops the buffered input', () => {
  for (const cancel of [true, false]) {
    const r = launch()
    while (r.airtimeLeft > 0.06) r.step(dt, false)
    r.step(dt, false, true)
    if (cancel) r.cancelInput()
    while (!r.grounded) r.step(dt, false)
    assert.equal(r.step(dt, false), cancel ? null : 'jump')
    assert.equal(r.step(dt, false), null)
  }
})

test('a clean landing rewards time and a rough landing breaks the combo', () => {
  const run = launch()
  run.timeLeft = 30
  for (let frame = 0; !run.grounded; frame++) {
    const before = run.timeLeft
    if (run.step(dt, frame < 140) === 'perfect') {
      assert.equal(run.timeLeft, before - dt + run.bonus)
      assert.ok(run.bonus > 0)
    }
  }
  assert.equal(run.combo, 1)
  // Approach the same patch steeply, with no pending tricks.
  run.grounded = false
  run.y -= 1
  run.vx = 180
  run.vy = 820
  run.hills = 0
  assert.equal(run.step(dt, false), 'land')
  assert.equal(run.combo, 0)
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

test('a held input continues through the first turn and can land a double on a long descent', () => {
  const r = launch(42, 160)
  let held = true
  const windows = new Set<number>()
  while (!r.grounded && !r.over) {
    if (r.releaseTurn) windows.add(r.releaseTurn)
    if (r.releaseTurn === 2) held = false
    r.step(dt, held)
  }
  assert.deepEqual([...windows], [1, 2])
  assert.equal(r.totalFlips, 2)
  assert.equal(r.trickScore, 490)
  assert.ok(r.combo && r.coins >= 6 && r.boostLeft > 0)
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

test('opening the body either side of level banks one flip without a second jump', () => {
  for (const frames of [128, 138, 150, 160]) {
    const r = launch()
    for (let i = 0; !r.grounded && !r.over; i++) r.step(dt, i < frames)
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

test('a brief air tap keeps the same flight path as a held flip but earns no trick', () => {
  const tap = launch(),
    flip = launch()
  for (let i = 0; !flip.grounded && !flip.over; i++) {
    tap.step(dt, i === 36)
    flip.step(dt, i < 139)
    assert.equal(tap.y, flip.y)
    assert.equal(tap.x, flip.x)
  }
  assert.equal(flip.totalFlips, 1)
  assert.equal(tap.totalFlips, 0)
  assert.equal(tap.trickScore, 0)
  assert.ok(flip.bonus > tap.bonus)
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

test('a first jump anywhere on the approach gives enough time to land a single', () => {
  for (const seed of [0, 1, 42, 123, 1234, -1]) {
    for (let i = 0; i <= 275; i += 5) {
      const r = launch(seed, i)
      for (let j = 0; !r.grounded && !r.over; j++) r.step(dt, j < 140)
      assert.equal(r.totalFlips, 1, 'seed ' + seed + ', frame ' + i)
    }
  }
})

test('a centered launch can collect the entire first coin arc before landing', () => {
  for (const seed of [0, 1, 42, 123, 1234, -1]) {
    const r = launch(seed)
    const arc = r.pickups.filter((c) => c.x < 2400)
    assert.equal(arc.length, 9)
    let count = 0
    while (!r.grounded && !r.over) {
      r.step(dt, false)
      count += r.collected.length
    }
    assert.equal(count, arc.length)
  }
})

test('even the fastest spin upgrade gives at least a quarter second to react and brake', () => {
  for (const spin of [0, 1, 2, 3]) {
    const gear = { wax: 0, pop: 0, balance: 0, magnet: 0, spin }
    const start = () => {
      const r = new RunPhysics(new Terrain(42), gear)
      for (let i = 0; i < 200; i++) r.step(dt, false)
      r.step(dt, true)
      return r
    }
    const probe = start()
    const window: number[] = []
    for (let i = 1; !probe.grounded; i++) {
      probe.step(dt, true)
      if (probe.releaseTurn === 1) window.push(i)
    }
    assert.ok((window.at(-1)! - window[0]) * dt >= 0.25)
    for (const until of window) {
      const r = start()
      for (let i = 1; !r.grounded; i++) r.step(dt, i <= until)
      assert.equal(r.totalFlips, 1, 'spin ' + spin + ', release tick ' + until)
    }
  }
})

test('continuing well past the first window can still over-rotate and lose the trick', () => {
  const r = launch()
  for (let i = 0; !r.grounded; i++) r.step(dt, i < 188)
  assert.ok(r.crashed && r.turns > 1 && r.turns < 2)
  assert.equal(r.trickScore, 0)
  assert.equal(r.boostLeft, 0)
})
