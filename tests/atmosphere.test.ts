import assert from 'node:assert/strict'
import test from 'node:test'
import { RideCamera } from '../src/art/camera.ts'
import { daylight, regionIndex } from '../src/art/light.ts'
import { RunPhysics, Terrain } from '../src/game/physics.ts'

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
  const run = new RunPhysics(new Terrain(42))
  const camera = new RideCamera(run)
  run.vx = 1350
  camera.update(run, 1, 1 / 60)
  assert.ok(camera.zoom > 0.99 && camera.zoom < 1)
  for (let i = 0; i < 120; i++) camera.update(run, 1, 1 / 60)
  assert.ok(Math.abs(camera.zoom - 0.66) < 0.003)
  run.vx = 350
  run.vy = 0
  for (let i = 0; i < 120; i++) camera.update(run, 1, 1 / 60)
  assert.ok(camera.zoom > 0.99)
})

test('landing a backflip buys distance from the avalanche', () => {
  const run = new RunPhysics(new Terrain(42))
  assert.equal(run.avalanche, 0)
  run.timeLeft = 10
  for (let i = 0; i < 800; i++) {
    const before = run.avalanche
    const event = run.step(1 / 120, i < 150 || i === 170)
    if (event === 'perfect') {
      assert.equal(run.flips, 1)
      assert.ok(run.avalanche < before - 0.15)
      return
    }
  }
  assert.fail('expected a scored landing')
})

test('framing leaves space ahead and keeps the rider clear of the HUD over tall jumps', () => {
  const run = new RunPhysics(new Terrain(123))
  const camera = new RideCamera(run)
  let held = false
  let jumped = 0
  for (let i = 0; i < 4000 && !run.over; i++) {
    camera.beforeStep(run)
    if (i % 12 === 0) held = run.grounded && run.terrain.sample(run.x).slope < 0.05
    if (run.step(1 / 120, held) === 'jump') jumped++
    camera.update(run, 1, 1 / 120)
    assert.ok(camera.anchor > 0.19 && camera.anchor <= 0.251)
    const board = 0.615 + ((camera.y - camera.focusY) * camera.zoom) / 760
    assert.ok(board > 0.23 && board < 0.86)
  }
  assert.ok(jumped > 6)
})

test('render pose interpolates a grab and never unwinds a completed turn at contact', () => {
  const run = new RunPhysics(new Terrain(42))
  const camera = new RideCamera(run)
  camera.beforeStep(run)
  run.step(1 / 120, true, true, false, 'nose')
  camera.update(run, 0.5, 1 / 240)
  assert.equal(camera.pose.nose, run.line.pose.nose / 2)
  run.turns = 0.98
  camera.beforeStep(run)
  run.turns = 0
  run.grounded = true
  camera.update(run, 0.4, 1 / 240)
  assert.equal(camera.turns, 0)
})
