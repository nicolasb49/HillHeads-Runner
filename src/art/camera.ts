import { FALL, type RunPhysics } from '../game/physics.ts'

const LOOK_AHEAD = 270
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
  // Height is tracked relative to the mean descent. Following the absolute
  // position would make the spring lag behind further the faster you ride.
  private height = new Spring(-32)
  private lead = new Spring(0.33)
  private scale = new Spring(1)
  private pitch = new Spring(0)

  x = 0
  y = 0
  focusY = -32
  /** Vertical offset from the mean descent, for the distant panorama. */
  elevation = 0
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
    const riding = prev.grounded && p.grounded && !p.grinding
    this.y = riding ? ground.y : Math.min(ground.y, blend(prev.y, p.y, alpha))
    const speed = p.zoomSpeed
    const clearance = Math.min(1, (ground.y - this.y) / 340)
    const altitude = Math.min(1, Math.max(0, (ground.y - this.y - 360) / 400))
    const ahead = p.terrain.sample(this.x + 120 + 0.34 * p.vx)
    const near = p.terrain.sample(this.x + 0.18 * p.vx)
    // Keep the horizon quiet across successive rollers. Give fast runs more
    // space in front of the board and anticipate the landing on a long jump.
    const relief = this.y - FALL * this.x
    const target = 0.24 * relief + 0.13 * near.relief + 0.09 * ahead.relief
    this.elevation = this.height.follow(Math.min(relief + 158, target), 6.5, dt)
    // Look down the mountain, so the rider sits above the middle of the screen.
    const reach = 305 + altitude * 120
    this.focusY = Math.min(this.y + reach, this.elevation + FALL * (this.x + LOOK_AHEAD) + altitude * 88)
    this.anchor = this.lead.follow(0.35 - speed * 0.065 - clearance * 0.025, 5, dt)
    this.zoom = this.scale.follow(1 - 0.4 * speed - clearance * 0.07 - altitude * 0.06, 4.5, dt)

    const flight = blend(prev.angle, p.angle, alpha)
    const tangent = Math.atan(p.grinding ? FALL : ground.slope)
    const pitch = riding ? tangent : blend(tangent, flight * 0.67, Math.min(1, clearance * 5))
    const eased = this.pitch.follow(pitch, p.grounded ? 42 : 16, dt)
    this.angle = p.grounded ? blend(eased, tangent, 0.74) : blend(tangent, eased, Math.min(1, clearance * 5))
  }
}
