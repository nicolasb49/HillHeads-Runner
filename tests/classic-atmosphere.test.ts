import assert from 'node:assert/strict'
import test from 'node:test'
import { RideCamera } from '../src/classic/art/camera.ts'
import { daylight, regionIndex } from '../src/classic/art/light.ts'
import { Descent } from '../src/classic/game/descent.ts'
import { Terrain } from '../src/classic/game/physics.ts'

test('all four biomes crossfade into the next and wrap without a colour jump', () => {
  for (const distance of [200, 400, 600, 800]) {
    assert.notEqual(regionIndex(distance - 1), regionIndex(distance))
    assert.equal(daylight(distance - 0.01).sky, daylight(distance).sky)
    assert.notEqual(daylight(distance - 25).sky, daylight(distance).sky)
  }
  assert.equal(daylight(200).ice, 1)
  assert.equal(daylight(400).night, 1)
  assert.equal(daylight(600).balloons, 1)
  assert.deepEqual(daylight(800), daylight(0))
})

test('camera widens smoothly with speed even on snow and recovers when slowing down', () => {
  const run = new Descent(new Terrain(42))
  const camera = new RideCamera(run)
  run.vx = 1350
  camera.update(run, 1, 1 / 60)
  assert.ok(camera.zoom > 0.99 && camera.zoom < 1)
  for (let i = 0; i < 120; i++) camera.update(run, 1, 1 / 60)
  assert.ok(Math.abs(camera.zoom - 0.795) < 0.002)
  run.vx = 350
  run.vy = 0
  for (let i = 0; i < 120; i++) camera.update(run, 1, 1 / 60)
  assert.ok(camera.zoom > 0.99)
})

test('a perfect landing buys distance from the avalanche', () => {
  const run = new Descent(new Terrain(42))
  assert.equal(run.avalanche, 0)
  run.timeLeft = 10
  for (let i = 0; i < 800; i++) {
    const before = run.avalanche
    const event = run.step(1 / 120, run.vy > 0)
    if (event === 'perfect') {
      assert.ok(run.avalanche < before - 0.15)
      return
    }
  }
  assert.fail('expected a scored landing')
})
