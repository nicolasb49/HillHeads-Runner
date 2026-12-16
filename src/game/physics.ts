import { difficulty, Terrain } from './terrain.ts'

export { Terrain }
export { FALL } from './terrain.ts'

// Coordinates in world pixels, positive Y down. The boarder stands about 2 m tall.
export const PX_PER_METER = 40
export const kmh = (speed: number) => Math.round((speed / PX_PER_METER) * 3.6)
const GRAVITY = 1_450
const MIN_SPEED = 220

export type RunEvent = 'perfect' | 'land' | 'jump'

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
  private airTime = 0
  charge = 0
  bonus = 0
  boostLeft = 0
  private compression = 0
  private takeoff = 0
  flightMeters = 0
  get sweetSpot() {
    return (
      this.grounded &&
      this.charge >= 0.25 &&
      this.speed >= 390 &&
      this.terrain.sample(this.x + this.vx * 0.13).slope < 0
    )
  }
  get zoomSpeed() {
    return Math.min(1, Math.max(0, (this.speed - 350) / 690))
  }

  constructor(terrain: Terrain) {
    this.terrain = terrain
    const start = terrain.sample(this.x)
    this.y = start.y
    this.align(330, start.slope)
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
    this.compression = Math.max(0, this.compression - dt)
    this.boostLeft = Math.max(0, this.boostLeft - dt)
    const level = difficulty(this.x)
    const cap = 900 + level * 95
    return this.grounded ? this.ride(dt, held, cap) : this.fly(dt, held, cap, level)
  }

  private ride(dt: number, held: boolean, cap: number): RunEvent | null {
    const initial = this.speed
    const sin = this.vy / initial
    // Tucking increases the pull down the hill, but also costs momentum
    // when climbing. A little rolling resistance keeps speed in check.
    const gravity = GRAVITY + (held ? 930 : 0)
    const drag = 0.24 * (initial - MIN_SPEED)
    const midSpeed = initial + (gravity * sin - drag) * dt * 0.5
    this.x += (this.vx / initial) * midSpeed * dt
    const ground = this.terrain.sample(this.x)
    // Integrate over the actual change of height, even on a tight transition.
    const drop = ground.y - this.y
    const speedSquared = initial * initial + 2 * (gravity * drop - drag * midSpeed * dt)
    const speed = Math.min(cap, Math.sqrt(Math.max(MIN_SPEED * MIN_SPEED, speedSquared)))
    this.y = ground.y
    this.align(speed, ground.slope)

    // Store compression during the descent. A release around the bottom
    // carries through to the steep part of the launch ramp.
    if (sin < 0 && this.vy >= 0) this.charge = 0
    if (held && drop > 0) this.charge = Math.min(1, this.charge + drop / 95)
    // Require a fresh tuck so grazing a crest can't cause a second jump.
    if (this.compression || held || ground.slope >= 0 || speed < 390 || this.charge < 0.25) return null

    // At a convex crest the runner loses contact when following the arc
    // would require a negative normal force. A charged release helps lift.
    const support = (GRAVITY * this.vx) / speed - ground.curvature * speed * speed
    if (support > this.charge * 1_060) return null
    // Scale the pop to the remaining climb. Subtract the vertical speed the
    // ramp already supplied, so short rollers don't get a full bowl-sized kick.
    const lift = Math.sqrt(2 * GRAVITY * ground.rise * 1.32) + this.vy
    this.vy -= this.charge * Math.min(315, Math.max(65, lift))
    // A fully loaded lip at the start of a roller pair can clear both crests.
    if (ground.ramp) {
      const pop = this.charge ** 2 * Math.min(1, speed / 620)
      this.vx += Math.max(0, cap - this.vx) * pop * 0.82
      this.vy -= 360 * pop
    }
    this.charge = 0
    this.takeoff = this.x
    this.grounded = false
    this.airTime = 0
    return 'jump'
  }

  // Copy only the state used in flight. Predictions never collect items or trigger effects.
  protected flightPreview() {
    const probe = new RunPhysics(this.terrain)
    probe.x = this.x
    probe.y = this.y
    probe.vx = this.vx
    probe.vy = this.vy
    probe.airTime = this.airTime
    probe.grounded = false
    probe.timeLeft = this.timeLeft
    return probe
  }

  private fly(dt: number, held: boolean, cap: number, level: number): RunEvent | null {
    this.airTime += dt
    // Ease in the dive so immediately pressing again still clears the lip.
    const dive = held ? Math.min(1, this.airTime / 0.16) : 0
    const g = GRAVITY * (1 + 0.85 * dive)
    this.x += this.vx * dt
    this.y += (this.vy + g * dt * 0.5) * dt
    this.vy += g * dt
    const ground = this.terrain.sample(this.x)
    if (this.y < ground.y) return null

    const slope = ground.slope
    const error = Math.abs(this.angle - Math.atan(slope))
    const perfect = this.airTime >= 0.25 && slope > 0.18 && error < 0.63 - 0.19 * level
    // Preserve the component along the surface. Steep impacts shed speed.
    const tangent = (this.vx + this.vy * slope) / Math.sqrt(1 + slope * slope)
    this.y = ground.y
    this.compression = Math.min(0.24, 0.07 + this.airTime * 0.1)
    this.flightMeters = (this.x - this.takeoff) / PX_PER_METER
    this.grounded = true
    const speed = Math.max(
      MIN_SPEED,
      this.vx * 0.78,
      tangent + (perfect ? 85 + Math.min(4, this.combo) * 8 : 0),
    )
    this.align(Math.min(cap, speed), slope)
    this.combo = perfect ? this.combo + 1 : 0
    if (!perfect) return 'land'
    this.perfect++
    this.boostLeft = 0.75
    this.bonus = Math.min(2, this.maxTime - this.timeLeft)
    this.timeLeft = Math.min(this.maxTime, this.timeLeft + 2)
    return 'perfect'
  }
}
