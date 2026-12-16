import { Descent as RunPhysics } from '../src/game/descent.ts'
import { Terrain, PX_PER_METER, kmh } from '../src/game/physics.ts'
import assert from 'node:assert/strict'

const count = Number(process.argv[2] ?? 100)
const strategies = {
  coast: () => false,
  hold: () => true,
  rhythm: (r) => r.vy > 0,
  early: (r) => (r.grounded ? r.vy > 0 : r.vy > -225),
  late: (r) => (r.grounded ? r.vy > 0 : r.vy > 225),
  uphill: (r) => r.vy < 0,
  anticipate: (r) => (r.grounded ? r.terrain.sample(r.x + 0.05 * r.vx).slope > 0 : r.vy > 100),
}
const results = {}
for (const [name, input] of Object.entries(strategies)) {
  let distance = 0,
    ticks = 0,
    speed = 0,
    jumps = 0,
    perfect = 0,
    air = 0,
    peak = 0
  for (let seed = 0; seed < count; seed++) {
    const r = new RunPhysics(new Terrain(seed))
    let i = 0,
      held = false,
      height = 0
    while (!r.over) {
      if (i % 12 === 0) held = input(r)
      const event = r.step(1 / 120, held)
      speed += r.speed
      if (event === 'jump') jumps++
      if (!r.grounded) {
        air++
        height = Math.max(height, r.terrain.sample(r.x).y - r.y)
      } else if (height) {
        peak += height
        height = 0
      }
      assert.ok(++i <= 36000, name + ' exceeded five minutes on seed ' + seed)
    }
    peak += height
    ticks += i
    distance += r.distance
    perfect += r.perfect
  }
  const seconds = ticks / count / 120
  const metrics = {
    meters: distance / count,
    seconds,
    kmh: kmh(speed / ticks),
    jumps: jumps / count,
    perfect: perfect / count,
    flight: air / 120 / (jumps || 1),
    height: peak / PX_PER_METER / (jumps || 1),
    bonus: seconds - 50,
  }
  results[name] = Object.fromEntries(Object.entries(metrics).map(([k, v]) => [k, +v.toFixed(2)]))
}
console.table(results)
assert.ok(results.rhythm.meters >= 2 * Math.max(results.hold.meters, results.coast.meters))
