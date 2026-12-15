// Coordinates in world pixels, positive Y down. The boarder stands about 2 m tall.
export const PX_PER_METER = 40
export const kmh = (speed: number) => Math.round((speed / PX_PER_METER) * 3.6)
const HALF_HILL = 402
const START_OFFSET = 66
const GRAVITY = 1_450
const MIN_SPEED = 220

function difficulty(x: number): number {
  return Math.min(1, Math.max(0, x / 36_000))
}

// Hash an index rather than advancing an RNG. The camera can sample ahead
// of the player or revisit a hill without changing the course.
function noise(n: number): number {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 0x80000000 - 1
}

type Knot = { index: number; x: number; y: number }
type Profile = { y: number; slope: number; curvature: number }

export class Terrain {
  private readonly seed: number
  private readonly knots: Knot[] = []

  constructor(seed: number) {
    this.seed = Math.imul(seed, 0x9e3779b9)
  }

  private knot(index: number): Knot {
    const slot = index & 31
    const cached = this.knots[slot]
    if (cached?.index === index) return cached

    const center = index * HALF_HILL - START_OFFSET
    const level = difficulty(center)
    const key = this.seed + 2 * index
    const offset = noise(key) * (37 + 35 * level)
    const height = 106 + 24 * level + noise(key + 1) * (14 + 10 * level)
    // The opening descent is equally forgiving for every seed.
    const opening = index === 0 || index === 1
    const point = {
      index,
      x: center + (opening ? 0 : offset),
      y: (index % 2 === 0 ? -1 : 1) * (opening ? 106 : height),
    }
    this.knots[slot] = point
    return point
  }

  sample(x: number): Profile {
    let i = Math.floor((x + START_OFFSET) / HALF_HILL)
    // The jitter is smaller than half a cell, so at most one correction.
    if (x < this.knot(i).x) i--
    else if (x >= this.knot(i + 1).x) i++
    const a = this.knot(i)
    const b = this.knot(i + 1)

    // Half cosines meet with horizontal tangents. Use their analytic slope
    // and signed curvature for both riding and takeoff.
    const w = Math.PI / (b.x - a.x)
    const phase = (x - a.x) * w
    const amplitude = (b.y - a.y) / 2
    const cos = Math.cos(phase)
    const slope = amplitude * w * Math.sin(phase)
    return {
      y: a.y + amplitude * (1 - cos),
      slope,
      curvature: (amplitude * w * w * cos) / (1 + slope * slope) ** 1.5,
    }
  }
}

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
  private charge = 0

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
    const level = difficulty(this.x)
    const cap = 900 + level * 120
    return this.grounded ? this.ride(dt, held, cap) : this.fly(dt, held, cap, level)
  }

  private ride(dt: number, held: boolean, cap: number): RunEvent | null {
    const initial = this.speed
    const sin = this.vy / initial
    // Tucking increases the pull down the hill, but also costs momentum
    // when climbing. A little rolling resistance keeps speed in check.
    const gravity = GRAVITY + (held ? 930 : 0)
    const acceleration = gravity * sin - 0.32 * (initial - MIN_SPEED)
    const speed = Math.min(cap, Math.max(MIN_SPEED, initial + acceleration * dt))
    this.x += (this.vx / initial) * (initial + speed) * 0.5 * dt
    const ground = this.terrain.sample(this.x)
    this.y = ground.y
    this.align(speed, ground.slope)

    // Store compression during the descent. A release around the bottom
    // carries through to the steep part of the launch ramp.
    if (sin < 0 && this.vy >= 0) this.charge = 0
    if (held && this.vy > 0) this.charge = Math.min(1, this.charge + (this.vy * dt) / 95)
    // Require a fresh tuck so grazing a crest can't cause a second jump.
    if (held || ground.slope >= 0 || speed < 390 || this.charge < 0.1) return null

    // At a convex crest the runner loses contact when following the arc
    // would require a negative normal force. A charged release helps lift.
    const support = (GRAVITY * this.vx) / speed - ground.curvature * speed * speed
    if (support > this.charge * 1_060) return null
    this.vy -= this.charge * 215
    this.charge = 0
    this.grounded = false
    this.airTime = 0
    return 'jump'
  }

  private fly(dt: number, held: boolean, cap: number, level: number): RunEvent | null {
    this.airTime += dt
    const g = GRAVITY * (held ? 1.85 : 1)
    this.x += this.vx * dt
    this.y += (this.vy + g * dt * 0.5) * dt
    this.vy += g * dt
    const ground = this.terrain.sample(this.x)
    if (this.y < ground.y) return null

    const slope = ground.slope
    const error = Math.abs(this.angle - Math.atan(slope))
    const perfect = this.airTime >= 0.25 && slope > 0.22 && error < 0.48 - 0.17 * level
    // Preserve the component along the surface. Steep impacts shed speed.
    const tangent = (this.vx + this.vy * slope) / Math.sqrt(1 + slope * slope)
    this.y = ground.y
    this.grounded = true
    const speed = Math.max(MIN_SPEED, this.vx * 0.72, tangent + (perfect ? 65 : 0))
    this.align(Math.min(cap, speed), slope)
    this.combo = perfect ? this.combo + 1 : 0
    if (!perfect) return 'land'
    this.perfect++
    this.timeLeft = Math.min(this.maxTime, this.timeLeft + 2)
    return 'perfect'
  }
}
