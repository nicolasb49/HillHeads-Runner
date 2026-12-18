import assert from 'node:assert/strict'
import test from 'node:test'
import { Terrain } from '../src/classic/game/terrain.ts'

const seeds = [0, 1, 42, -1, 0x7fffffff]

test('all seeds start on the same descent', () => {
  const opening = new Terrain(123)
  for (const seed of seeds) {
    const terrain = new Terrain(seed)
    for (let x = 0; x <= 336; x += 8) assert.deepEqual(terrain.sample(x), opening.sample(x))
  }
})

test('height, slope and curvature are continuous across crests and valleys', () => {
  for (const seed of seeds) {
    const terrain = new Terrain(seed)
    const descending = (x: number) => terrain.sample(x).slope > 0
    let downhill = descending(-500)
    let turns = 0
    for (let x = -460; x < 80_000; x += 40) {
      if (descending(x) === downhill) continue
      // Locate each extremum independently of the generator's internal knots.
      let left = x - 40
      let right = x
      while (right - left > 1e-5) {
        const mid = (left + right) / 2
        if (descending(mid) === downhill) left = mid
        else right = mid
      }
      const a = terrain.sample(left - 1e-4)
      const b = terrain.sample(right + 1e-4)
      assert.ok(Math.abs(a.y - b.y) < 1e-6)
      assert.ok(Math.abs(a.slope - b.slope) < 1e-5)
      assert.ok(Math.abs(a.curvature - b.curvature) < 1e-6)
      downhill = !downhill
      turns++
    }
    assert.ok(turns > 100)
  }
})

test('each course mixes long descents, short ramps, deep bowls and gentle stretches', () => {
  for (const seed of seeds) {
    const terrain = new Terrain(seed)
    let last = 0
    let flat = 0
    let longestFlat = 0
    let longestDescent = 0
    let shortestClimb = Infinity
    let relief = 0
    let steepest = 0
    let downhill = true
    for (let x = 0; x < 60_000; x += 8) {
      const { y, slope, curvature } = terrain.sample(x)
      assert.ok(Math.abs(curvature) < 0.02 && Math.abs(slope) < 1.7)
      flat = Math.abs(slope) < 0.1 ? flat + 8 : 0
      longestFlat = Math.max(longestFlat, flat)
      steepest = Math.max(steepest, -slope)
      const descending = slope > 0
      if (slope === 0 || descending === downhill) continue
      if (downhill) longestDescent = Math.max(longestDescent, x - last)
      else shortestClimb = Math.min(shortestClimb, x - last)
      relief = Math.max(relief, Math.abs(y - terrain.sample(last).y))
      last = x
      downhill = !downhill
    }
    assert.ok(longestDescent > 650 && shortestClimb < 300)
    assert.ok(steepest > 1 && relief > 260)
    assert.ok(longestFlat > 200)
  }
})

test('the height profile does not repeat at a dominant hill spacing', () => {
  for (const seed of seeds) {
    const terrain = new Terrain(seed)
    const heights = Array.from({ length: 3000 }, (_, i) => terrain.sample(i * 16).relief)
    const mean = heights.reduce((sum, y) => sum + y, 0) / heights.length
    const centered = heights.map((y) => y - mean)
    // Scan periods from 400 to 1,600 px, including the old ~800 px rhythm.
    for (let lag = 25; lag <= 100; lag++) {
      let product = 0
      let squares = 0
      for (let i = lag; i < centered.length; i++) {
        product += centered[i] * centered[i - lag]
        squares += centered[i] ** 2
      }
      assert.ok(product / squares < 0.6, `repeating terrain at ${lag * 16} px for seed ${seed}`)
    }
  }
})

test('the mean descent never distorts local relief', () => {
  for (const seed of seeds) {
    const t = new Terrain(seed)
    for (const x of [0, 4000, 40000, 400000]) {
      const p = t.sample(x)
      assert.ok(Math.abs(p.y - 0.045 * x - p.relief) < 1e-8)
      assert.ok(Math.abs(p.relief) < 240)
    }
  }
})
