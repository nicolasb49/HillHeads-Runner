import { directions, type Pose } from '../game/tricks.ts'
import { FALL, MAX_SPEED, type RunPhysics } from '../game/physics.ts'

const LOOK_AHEAD = 210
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
  private previous = {
    x: 0,
    y: 0,
    grounded: true,
    angle: 0,
    turns: 0,
    grab: 0,
    pose: { tail: 0, nose: 0, rocket: 0, method: 0 },
  }
  readonly pose: Pose = { tail: 0, nose: 0, rocket: 0, method: 0 }
  turns = 0
  grab = 0
  // Height is tracked relative to the mean descent. Following the absolute
  // position would make the spring lag behind further the faster you ride.
  private height = new Spring(-32)
  private lead = new Spring(0.25)
  private scale = new Spring(1)
  private pitch = new Spring(0)

  x = 0
  y = 0
  focusY = -32
  /** Vertical offset from the mean descent, for the distant panorama. */
  elevation = 0
  anchor = 0.25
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
    this.previous.turns = run.turns
    this.previous.grab = run.grab
    for (const move of directions) this.previous.pose[move] = run.line.pose[move]
    this.previous.x = run.x
    this.previous.y = run.y
    this.previous.angle = run.angle
    this.previous.grounded = run.grounded
  }

  update(p: RunPhysics, alpha: number, dt: number) {
    // The accumulator's remainder locates the render pose between fixed ticks.
    // Reproject on contact to follow even the tightest lip exactly.
    const prev = this.previous
    // Clearing a landed turn must not interpolate 360° back to zero.
    this.turns = p.grounded ? p.turns : blend(prev.turns, p.turns, alpha)
    this.grab = blend(prev.grab, p.grab, alpha)
    for (const move of directions) this.pose[move] = blend(prev.pose[move], p.line.pose[move], alpha)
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
    const target = 0.31 * relief + 0.12 * near.relief + 0.08 * ahead.relief
    this.elevation = this.height.follow(Math.min(relief + 192, target), 5.2, dt)
    // Look down the mountain, so the rider sits above the middle of the screen.
    const reach = 258 + altitude * 94
    this.focusY = Math.min(this.y + reach, this.elevation + FALL * (this.x + LOOK_AHEAD) + altitude * 88)
    this.anchor = this.lead.follow(0.25 - speed * 0.036 - clearance * 0.009, 3.8, dt)
    const fast = Math.max(0, (p.speed - 1400) / (MAX_SPEED - 1400))
    const framing = 1 - 0.34 * speed - fast * 0.14 - clearance * 0.045 - altitude * 0.085
    this.zoom = this.scale.follow(Math.max(0.44, framing), 4.2 + fast * 1.8, dt)

    const flight = blend(prev.angle, p.angle, alpha)
    const tangent = Math.atan(p.grinding ? FALL : ground.slope)
    // The undulating surface under a jump must not steer the board.
    // Aim into the landing only during the last part of the descent.
    const approach = p.vy > 0 ? Math.max(0, 1 - clearance * 2.4) : 0
    const pitch = p.grounded ? tangent : blend(flight * 0.63, tangent, approach)
    const eased = this.pitch.follow(pitch, p.grounded ? 42 : 19, dt)
    this.angle = p.grounded ? blend(eased, tangent, 0.74) : blend(eased, tangent, approach ** 3)
  }
}
