import { difficulty, FALL, Terrain } from './terrain.ts'

export { FALL, Terrain }

// Coordinates in world pixels, positive Y down. The boarder stands about 2 m tall.
export const PX_PER_METER = 40
export const kmh = (speed: number) => Math.round((speed / PX_PER_METER) * 3.6)

const GRAVITY = 1_450
// A floatier arc gives long jumps the time they need to carry over a hill.
const AIR_GRAVITY = 1_150
const TUCK_GRAVITY = 800
const MIN_SPEED = 260
const START_SPEED = 420
/** Only a numerical safety net. Air resistance sets the speed in practice. */
export const MAX_SPEED = 2_400
const DRAG = 0.0006
const TUCK_DRAG = 0.0004
const AIR_DRAG = 0.00012
// Extra force pinning the board to a crest before the rider takes off.
const GRIP = 900
const TUCK_GRIP = 2_600
const CHARGE_TIME = 0.45

/** `lift` is leaving the ground by speed alone, `touch` a hop too short to score. */
export type RunEvent = 'perfect' | 'land' | 'touch' | 'jump' | 'lift'

/** Call once per fixed 1/120 s tick. The position is the point of contact. */
export class RunPhysics {
  readonly terrain: Terrain
  readonly maxTime = 50
  timeLeft = this.maxTime
  x = 0
  y: number
  vx = 0
  vy = 0
  grounded = true
  perfect = 0
  combo = 0
  airTime = 0
  /** Loaded by tucking, 0 … 1. Releasing turns it into a higher jump. */
  charge = 0
  private tucked = false
  // A press carried over from a flight must not fire a jump on touchdown.
  private carried = false

  constructor(terrain: Terrain) {
    this.terrain = terrain
    const start = terrain.sample(this.x)
    this.y = start.y
    this.align(START_SPEED, start.slope)
  }

  get distance() {
    return this.x / PX_PER_METER
  }
  get speed() {
    return Math.hypot(this.vx, this.vy)
  }
  get angle() {
    return Math.atan2(this.vy, this.vx)
  }
  get over() {
    return this.timeLeft <= 0
  }

  private align(speed: number, slope: number): void {
    this.vx = speed / Math.sqrt(1 + slope * slope)
    this.vy = this.vx * slope
  }

  step(dt: number, held: boolean): RunEvent | null {
    if (this.over || dt <= 0) return null
    // Avoid leaving a fraction of a nanosecond on the clock after 6000 ticks.
    this.timeLeft = this.timeLeft > dt + 1e-9 ? this.timeLeft - dt : 0
    return this.grounded ? this.ride(dt, held) : this.fly(dt, held)
  }

  private takeOff(pop: number): void {
    this.vy -= pop
    this.grounded = false
    this.airTime = 0
    this.charge = 0
    this.tucked = false
  }

  private ride(dt: number, held: boolean): RunEvent | null {
    const initial = this.speed
    // Tucking adds weight and cuts through the air. The weight pulls down a
    // slope but drags on a climb, so momentum comes from pumping the terrain.
    const gravity = GRAVITY + (held ? TUCK_GRAVITY : 0)
    const drag = (held ? TUCK_DRAG : DRAG) * initial * initial
    const midSpeed = Math.max(MIN_SPEED, initial + ((gravity * this.vy) / initial - drag) * dt * 0.5)
    this.x += (this.vx / initial) * midSpeed * dt
    const ground = this.terrain.sample(this.x)
    // Integrate over the actual change of height, even on a tight transition.
    const speedSquared = initial * initial + 2 * (gravity * (ground.y - this.y) - drag * midSpeed * dt)
    const speed = Math.min(MAX_SPEED, Math.sqrt(Math.max(MIN_SPEED * MIN_SPEED, speedSquared)))
    this.y = ground.y
    this.align(speed, ground.slope)

    if (held) {
      this.charge = Math.min(1, this.charge + dt / CHARGE_TIME)
      this.tucked = true
      if (this.charge > 0.6) this.carried = false
    } else if (this.tucked) {
      const jump = !this.carried
      this.tucked = this.carried = false
      if (jump) {
        this.takeOff(280 + 240 * this.charge)
        return 'jump'
      }
      this.charge = 0
    }

    // A convex crest falls away faster than gravity and grip can follow.
    const support = (GRAVITY * this.vx) / speed + (held ? TUCK_GRIP : GRIP)
    if (ground.curvature * speed * speed <= support) return null
    this.takeOff(0)
    return 'lift'
  }

  private fly(dt: number, held: boolean): RunEvent | null {
    this.airTime += dt
    const drag = Math.max(0, 1 - AIR_DRAG * this.speed * dt)
    this.vx *= drag
    this.vy *= drag
    this.x += this.vx * dt
    this.y += (this.vy + AIR_GRAVITY * dt * 0.5) * dt
    this.vy += AIR_GRAVITY * dt
    const ground = this.terrain.sample(this.x)
    if (this.y < ground.y) return null

    const slope = ground.slope
    const error = Math.abs(this.angle - Math.atan(slope))
    const perfect = this.airTime >= 0.4 && error < 0.4 - 0.12 * difficulty(this.x)
    const impact = this.speed
    // Only the component along the surface survives. Landing on a descent
    // keeps the momentum, dropping into a climb sheds it.
    const tangent = (this.vx + this.vy * slope) / Math.sqrt(1 + slope * slope)
    this.y = ground.y
    this.grounded = true
    this.carried = held
    const speed = Math.max(MIN_SPEED, impact * 0.75, tangent) + (perfect ? 70 : 0)
    this.align(Math.min(MAX_SPEED, speed), slope)
    if (this.airTime < 0.4) return 'touch'
    this.combo = perfect ? this.combo + 1 : 0
    if (!perfect) return 'land'
    this.perfect++
    this.timeLeft = Math.min(this.maxTime, this.timeLeft + 1)
    return 'perfect'
  }
}
