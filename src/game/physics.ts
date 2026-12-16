import { baseLevels } from './gear.ts'
import { difficulty, FALL, Terrain } from './terrain.ts'

export { FALL, Terrain }

// Coordinates in world pixels, positive Y down. The boarder stands about 2 m tall.
export const PX_PER_METER = 40
export const kmh = (speed: number) => Math.round((speed / PX_PER_METER) * 3.6)

const GRAVITY = 9.81 * PX_PER_METER
// Forward crawl only prevents a stall on the steepest generated kickers.
const MIN_SPEED = 120
const START_SPEED = 440
export const MAX_SPEED = 2400
const DRAG = 0.000095
const AIR_DRAG = 0.000085
const SNOW_FRICTION = 0.038
const TAP_WINDOW = 0.14

/** `lift` is leaving the ground by speed alone, `touch` a hop too short to score. */
export type RunEvent = 'perfect' | 'land' | 'touch' | 'jump' | 'lift' | 'crash' | 'grind'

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
  coins = 0
  readonly pickups: { x: number; y: number }[] = []
  private row = 0
  crashed = false
  spinRate = 0
  turns = 0
  flips = 0
  hills = 0
  bonus = 0
  totalFlips = 0
  private manual = false
  private wasHeld = false
  private climbing = false
  perfect = 0
  combo = 0
  airTime = 0
  boostLeft = 0
  // Rails follow the mountain's mean grade, above even the tallest local crest.
  railStart = 3850
  get railEnd() {
    return this.railStart + 960
  }
  railY(x: number) {
    return FALL * x - 183
  }
  grinding = false
  grinds = 0
  pendingFlips = 0
  grindMeters = 0
  trickScore = 0
  bestTrick = 0
  get pendingScore() {
    const count = this.pendingFlips + this.grinds
    return (this.pendingFlips * 100 + this.grinds * 50 + Math.floor(this.grindMeters) * 4) * count
  }
  private lastRail = -1
  landedGrinds = 0
  private pressTime = 0

  private levels: typeof baseLevels
  constructor(terrain: Terrain, levels = baseLevels) {
    this.levels = { ...levels }
    this.terrain = terrain
    const start = terrain.sample(this.x)
    this.y = start.y
    this.populate()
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
  get landingTolerance() {
    return 0.115 + 0.025 * this.levels.balance
  }
  get releaseTurns() {
    // Integral of the remaining angular velocity after extending.
    return this.turns + this.spinRate / 9
  }
  get over() {
    return this.crashed || this.timeLeft <= 0
  }

  private align(speed: number, slope: number): void {
    this.vx = speed / Math.sqrt(1 + slope * slope)
    this.vy = this.vx * slope
  }

  step(dt: number, held: boolean, pressed = held && !this.wasHeld): RunEvent | null {
    if (this.over || dt <= 0) return null
    // Avoid leaving a fraction of a nanosecond on the clock after 6000 ticks.
    this.timeLeft = this.timeLeft > dt + 1e-9 ? this.timeLeft - dt : 0
    this.wasHeld = held
    this.pressTime = held ? (pressed ? dt : this.pressTime + dt) : 0
    this.boostLeft = Math.max(0, this.boostLeft - dt)
    const event = this.grounded ? this.ride(dt, pressed) : this.fly(dt, held)
    if (this.crashed) return event
    if (this.x > this.railEnd + 1600) this.railStart += 4800
    this.populate()
    for (let i = 0; i < this.pickups.length; i++) {
      const coin = this.pickups[i]
      if (coin.x > this.x + 200) break
      const hit = Math.hypot(coin.x - this.x, coin.y - this.y + 46) <= 58 + 40 * this.levels.magnet
      if (hit) this.coins++
      if (hit || coin.x < this.x - 200) this.pickups.splice(i--, 1)
    }
    return event
  }

  private populate() {
    // Alternate easy ground lines with arcs spanning the local terrain.
    while (this.row * 1400 < this.x + 4800) {
      const start = 200 + this.row * 1400
      const arc = this.row++ % 2 === 1
      const length = arc ? 860 : 440
      const from = this.terrain.sample(start).y
      const to = this.terrain.sample(start + length).y
      const count = arc ? 7 : 5
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1)
        const x = start + length * u
        const ground = this.terrain.sample(x).y
        const path = from + (to - from) * u - 4 * u * (1 - u) * 245
        this.pickups.push({ x, y: (arc ? Math.min(ground, path) : ground) - 48 })
      }
    }
  }

  private takeOff(pop: number): void {
    if (this.grinding && pop > 0 && !this.grinds) this.grinds++
    this.grinding = false
    this.manual = pop > 0
    this.climbing = this.vy < 0
    this.turns = this.hills = this.flips = this.bonus = 0
    // Push perpendicular to the board, preserving tangential momentum.
    const speed = this.speed
    const normalX = this.vy / speed
    this.vy -= (pop * this.vx) / speed
    this.vx = Math.max(50, this.vx + pop * normalX)
    this.spinRate = 0
    this.grounded = false
    this.airTime = 0
  }

  private ride(dt: number, pressed: boolean): RunEvent | null {
    const initial = this.speed
    const cosine = this.vx / initial
    const curvature = this.grinding ? 0 : this.terrain.sample(this.x).curvature
    const load = Math.max(0, GRAVITY * cosine - curvature * initial * initial)
    const friction = SNOW_FRICTION * load * (1 - 0.08 * this.levels.wax)
    const drag = DRAG * initial * initial + friction
    const drive = Math.min(1, this.boostLeft * 2) * Math.max(0, 1 - initial / 1450) * 360
    const midSpeed = Math.max(MIN_SPEED, initial + ((GRAVITY * this.vy) / initial + drive - drag) * dt * 0.5)
    if (this.grinding) this.grindMeters += (midSpeed * dt) / PX_PER_METER
    this.x += (this.vx / initial) * midSpeed * dt
    const ground = this.grinding
      ? { y: this.railY(this.x), slope: FALL, curvature: 0 }
      : this.terrain.sample(this.x)
    // Integrate over the actual change of height, even on a tight transition.
    const speedSquared =
      initial * initial + 2 * (GRAVITY * (ground.y - this.y) + (drive - drag) * midSpeed * dt)
    const speed = Math.min(MAX_SPEED, Math.sqrt(Math.max(MIN_SPEED * MIN_SPEED, speedSquared)))
    this.y = ground.y
    this.align(speed, ground.slope)

    if (pressed) {
      // A downhill tap must clear the snow even when pointing into a bowl.
      const pop = (185 + Math.max(0, this.vy) * 0.46) * (1 + 0.07 * this.levels.pop)
      this.takeOff(pop)
      return 'jump'
    }

    if (this.grinding && this.x >= this.railEnd) {
      this.takeOff(0)
      return 'lift'
    }
    // A convex crest falls away faster than gravity can follow.
    const support = (GRAVITY * this.vx) / speed
    if (ground.curvature * speed * speed <= support) return null
    this.takeOff(0)
    return 'lift'
  }

  private fly(dt: number, held: boolean): RunEvent | null {
    const above = this.y < this.railY(this.x)
    this.airTime += dt

    // Tuck to spin up. Extending slows rotation without reversing it.
    const spinning = held && this.pressTime > TAP_WINDOW
    const target = spinning ? 1.12 * (1 + 0.15 * this.levels.spin) : 0
    const damping = spinning ? 10 : 9
    const change = (target - this.spinRate) * (1 - Math.exp(-damping * dt))
    this.turns += target * dt - change / damping
    this.spinRate += change
    const drag = Math.max(0, 1 - AIR_DRAG * this.speed * dt)
    this.vx *= drag
    this.vy *= drag
    this.x += this.vx * dt
    this.y += (this.vy + GRAVITY * dt * 0.5) * dt
    this.vy += GRAVITY * dt
    const ground = this.terrain.sample(this.x)
    if (this.climbing && ground.slope >= 0) this.hills++
    this.climbing = ground.slope < 0
    // Only a downward crossing catches the rail. Passing below is safe.
    const catchRail =
      above && this.x >= this.railStart && this.x < this.railEnd && this.y >= this.railY(this.x)
    if (!catchRail && this.y < ground.y) return null

    const slope = catchRail ? FALL : ground.slope
    const error = Math.abs(this.angle - Math.atan(slope))
    this.y = catchRail ? this.railY(this.x) : ground.y
    this.grounded = true

    let rotations = Math.round(this.turns)
    const miss = Math.abs(this.turns - rotations)
    this.spinRate = 0
    if (miss > this.landingTolerance) {
      this.combo = 0
      this.grindMeters = this.grinds = this.pendingFlips = 0
      this.crashed = true
      this.vx = this.vy = 0
      return 'crash'
    }
    this.turns = 0

    if (catchRail) {
      this.grinding = true
      if (this.lastRail !== this.railStart && (this.manual || rotations > 0)) this.grinds++
      this.lastRail = this.railStart
      this.pendingFlips += rotations
      this.align(Math.max(MIN_SPEED, (this.vx + this.vy * FALL) / Math.hypot(1, FALL)), FALL)
      return 'grind'
    }

    this.pendingFlips += rotations
    rotations = this.pendingFlips
    this.trickScore += this.pendingScore
    this.bestTrick = Math.max(this.bestTrick, this.pendingScore)
    this.grindMeters = 0
    this.landedGrinds = this.grinds
    this.grinds = this.pendingFlips = 0
    this.flips = rotations
    this.totalFlips += rotations
    this.coins += rotations * 3
    const clean = error < 0.4 - 0.12 * difficulty(this.x)
    const skip = this.manual && this.hills >= 2
    const scored =
      this.landedGrinds > 0 || rotations > 0 || (this.manual && this.airTime >= 0.4 && (clean || skip))
    const tangent = (this.vx + this.vy * slope) / Math.sqrt(1 + slope * slope)
    // Board flex recovers part of the normal energy through a soft landing.
    const normal = (this.vy - this.vx * slope) / Math.hypot(1, slope)
    const recovery = Math.max(0, 0.42 - normal / 1800)
    const retained = Math.max(MIN_SPEED, Math.hypot(Math.max(0, tangent), normal * Math.sqrt(recovery)))
    const boost = scored ? 30 + 12 * rotations + 6 * Math.min(this.combo, 4) : 0
    this.align(Math.min(MAX_SPEED, retained + boost), slope)
    if (!scored && this.airTime < 0.4) return 'touch'
    this.combo = scored ? this.combo + 1 : 0
    if (!scored) return 'land'
    this.perfect++
    this.boostLeft = Math.min(
      3,
      0.75 + this.landedGrinds * 0.5 + 0.52 * rotations + 0.24 * this.combo + (skip ? 0.35 : 0),
    )
    const reward =
      this.landedGrinds +
      (clean ? 1 : 0) +
      rotations * 2 +
      (skip ? 1 : 0) +
      Math.min(1, (this.combo - 1) * 0.25)
    this.bonus = Math.min(this.maxTime - this.timeLeft, reward / (1 + (this.distance / 1100) ** 2))
    this.timeLeft += this.bonus
    return 'perfect'
  }
}
