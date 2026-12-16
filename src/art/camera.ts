import type { RunPhysics } from '../game/physics.ts'

const blend = (from: number, to: number, amount: number) => from + (to - from) * amount

// Closed-form critically damped spring. Unlike a frame-based lerp the
// settling time and the response to a direction change are independent of FPS.
class Spring {
  value: number
  private velocity = 0

  constructor(value: number) {
    this.value = value
  }

  follow(target: number, frequency: number, dt: number) {
    const d = this.value - target
    const v = this.velocity + frequency * d
    const decay = Math.exp(-frequency * dt)
    this.value = target + (d + v * dt) * decay
    this.velocity = (this.velocity - frequency * v * dt) * decay
    return this.value
  }
}

export class RideCamera {
  private previous = { x: 0, y: 0, grounded: true, angle: 0 }
  private height = new Spring(-32)
  private lead = new Spring(0.33)
  private scale = new Spring(1)
  private pitch = new Spring(0)

  x = 0
  y = 0
  focusY = -32
  anchor = 0.33
  zoom = 1
  angle = 0

  constructor(run?: RunPhysics) {
    if (run) {
      this.beforeStep(run)
      this.y = run.y
      this.angle = this.pitch.value = run.angle
    }
  }

  beforeStep(run: RunPhysics) {
    this.previous.x = run.x
    this.previous.y = run.y
    this.previous.angle = run.angle
    this.previous.grounded = run.grounded
  }

  update(p: RunPhysics, alpha: number, dt: number) {
    // The accumulator's remainder locates the render pose between fixed ticks.
    // Reproject on contact to follow even the tightest lip exactly.
    const prev = this.previous
    this.x = blend(prev.x, p.x, alpha)
    const ground = p.terrain.sample(this.x)
    const riding = prev.grounded && p.grounded
    this.y = riding ? ground.y : Math.min(ground.y, blend(prev.y, p.y, alpha))
    const speed = Math.min(1, Math.max(0, (p.vx - 220) / 700))
    const clearance = Math.min(1, (ground.y - this.y) / 240)
    const ahead = p.terrain.sample(this.x + 120 + 0.34 * p.vx)
    const near = p.terrain.sample(this.x + 0.18 * p.vx)
    // Keep the horizon quiet across successive rollers. Give fast runs more
    // space in front of the board and anticipate the landing on a long jump.
    const target = 0.24 * this.y + 0.13 * near.y + 0.09 * ahead.y
    this.focusY = this.height.follow(Math.min(this.y + 158, target), 6.5, dt)
    this.anchor = this.lead.follow(0.35 - speed * 0.085 - clearance * 0.035, 5, dt)
    this.zoom = this.scale.follow(1.02 - 0.115 * speed - clearance * 0.075, 3.6, dt)

    const flight = blend(prev.angle, p.angle, alpha)
    const tangent = Math.atan(ground.slope)
    const pitch = riding ? tangent : blend(tangent, flight * 0.67, Math.min(1, clearance * 5))
    const eased = this.pitch.follow(pitch, p.grounded ? 42 : 16, dt)
    this.angle = p.grounded ? blend(eased, tangent, 0.74) : eased
  }
}
