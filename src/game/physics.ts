import { Course, crossing, railOffset, railSpacing, type Obstacle } from './course.ts'
import { TrickLine, type Trick } from './tricks.ts'
import { baseLevels } from './gear.ts'
import { difficulty, FALL, Terrain } from './terrain.ts'

export { FALL, Terrain }

// Coordinates in world pixels, positive Y down. The boarder stands about 2 m tall.
export const PX_PER_METER = 40
export const kmh = (speed: number) => Math.round((speed / PX_PER_METER) * 3.6)

const GRAVITY = 9.81 * PX_PER_METER
// Forward crawl only prevents a stall on the steepest generated kickers.
const MIN_SPEED = 245
const START_SPEED = 455
export const MAX_SPEED = 2400
const DRAG = 0.00015
const AIR_DRAG = 0.000078
const SNOW_FRICTION = 0.024
const FLIP_SECONDS = 1.04
const TUCK_DELAY = 0.145
const railLength = 960

function limitSpeed(body: { vx: number; vy: number }, limit: number) {
  const speed = Math.hypot(body.vx, body.vy)
  if (speed > limit) {
    body.vx *= limit / speed
    body.vy *= limit / speed
  }
}

function advanceFlight(body: { x: number; y: number; vx: number; vy: number }, dt: number, gravity: number) {
  // A fast, tucked rider sheds less momentum over a long flight. Limit
  // the drag acceleration instead of losing every boost to quadratic drag.
  const drag = Math.max(0, 1 - AIR_DRAG * Math.min(800, Math.hypot(body.vx, body.vy)) * dt)
  body.vx *= drag
  body.vy *= drag
  body.x += body.vx * dt
  body.y += (body.vy + gravity * dt * 0.5) * dt
  body.vy += gravity * dt
  limitSpeed(body, MAX_SPEED)
}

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
  readonly collected: { x: number; y: number }[] = []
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
  private compression = 0
  private buffer = 0
  private tuck = false
  private holdTime = 0
  grab = 0
  grabbed = false
  launch = 0
  landingQuality = 0
  airtimeLeft = 0
  private climbing = false
  perfect = 0
  combo = 0
  airTime = 0
  private flightGravity = GRAVITY
  boostLeft = 0
  pump = 0
  private loading = false
  // Rails follow the mountain's mean grade, above even the tallest local crest.
  readonly course: Course
  passed = 0
  hits = 0
  encounter?: Obstacle
  railStart = railOffset
  get railEnd() {
    return this.railStart + railLength
  }
  railY(x: number) {
    return FALL * x - 183
  }
  get ringX() {
    return this.railStart + railLength * 0.5
  }
  get ringY() {
    const index = (this.railStart - railOffset) / railSpacing
    return FALL * this.ringX - [425, 490, 395, 535][index % 4]
  }
  ringPassed = false
  landedRings = 0
  grinding = false
  grinds = 0
  pendingFlips = 0
  grindMeters = 0
  readonly line = new TrickLine()
  landedMoves: Trick[] = []
  trickScore = 0
  landedScore = 0
  bestTrick = 0
  get pendingScore() {
    const moves = this.line.pending.length
    const count = this.pendingFlips + this.grinds + moves + this.line.rings
    return (
      ((this.pendingFlips + this.line.rings) * 100 +
        (moves ? moves * 65 : this.grabbed ? 45 : 0) +
        this.grinds * 50 +
        Math.floor(this.grindMeters) * 4) *
      count
    )
  }
  private lastRail = -1
  landedGrinds = 0

  private levels: typeof baseLevels
  constructor(terrain: Terrain, levels = baseLevels) {
    this.levels = { ...levels }
    this.terrain = terrain
    this.course = new Course(terrain.courseSeed)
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
    return 0.155 + 0.025 * this.levels.balance
  }
  get flipSeconds() {
    return FLIP_SECONDS / (1 + this.levels.spin * 0.15)
  }
  // Upgrades shorten both the turn and the time it takes to open up.
  // Leave the slow part around the landing long enough to react to the cue.
  private get brakeTime() {
    return 0.065 * (this.flipSeconds / FLIP_SECONDS) ** 2
  }
  get canFlip() {
    return !this.grounded && !this.rotating && this.airtimeLeft >= this.flipSeconds + TUCK_DELAY
  }
  get rotating() {
    return this.tuck || this.spinRate > 0.03
  }
  // Estimate the residual rotation while opening the body. The cue only
  // lights once the board itself is already inside the touchdown window.
  get releaseTurn() {
    const n = Math.round(this.turns)
    const stop = this.turns + this.spinRate * this.brakeTime
    return this.tuck &&
      n > 0 &&
      this.turns >= n - this.landingTolerance + 0.01 &&
      stop <= n + this.landingTolerance - 0.01
      ? n
      : 0
  }
  get sweetSpot() {
    if (!this.grounded || this.grinding || this.pump < 0.27) return false
    const here = this.terrain.sample(this.x).slope
    const next = this.terrain.sample(this.x + this.vx * 0.19).slope
    return here < 0.06 || (here < 0.37 && next < 0.04)
  }
  cancelInput() {
    // Keep the last flight input until the first resumed step so releasing
    // a dive during a pause invalidates its contact prediction.
    this.line.cancel()
    this.tuck = this.wasHeld = false
    this.pump = this.holdTime = this.buffer = 0
  }
  get avalanche() {
    return Math.max(0, 1 - this.timeLeft / 12)
  }
  get zoomSpeed() {
    return Math.min(1, Math.max(0, (this.speed - 430) / 730))
  }
  get over() {
    return this.crashed || this.timeLeft <= 0
  }

  private align(speed: number, slope: number): void {
    this.vx = speed / Math.sqrt(1 + slope * slope)
    this.vy = this.vx * slope
  }

  step(
    dt: number,
    held: boolean,
    pressed = held && !this.wasHeld,
    pump = false,
    move?: Trick,
  ): RunEvent | null {
    if (this.over || dt <= 0) return null
    // Avoid leaving a fraction of a nanosecond on the clock after 6000 ticks.
    this.timeLeft = this.timeLeft > dt + 1e-9 ? this.timeLeft - dt : 0
    // Primary presses take off on the very next tick, even if a tap began
    // and ended in one display frame. An early press can bridge touchdown.
    if (
      pressed &&
      !this.grounded &&
      this.airtimeLeft < 0.09 &&
      this.vy > 0 &&
      this.terrain.sample(this.x).y - this.y < 115 &&
      Math.abs(this.turns - Math.round(this.turns)) <= this.landingTolerance
    )
      this.buffer = 0.1
    const jump = this.grounded && (pressed || this.buffer > 0 || !!move)
    if (move) this.line.request(move)
    this.buffer = jump ? 0 : Math.max(0, this.buffer - dt)
    const releaseDive = this.loading && !pump && this.pump > 0.22 && this.grounded
    this.collected.length = 0
    this.wasHeld = held
    const wasDiving = this.loading
    this.loading = pump
    this.boostLeft = Math.max(0, this.boostLeft - dt)
    const previousX = this.x
    const previousY = this.y
    this.ringPassed = false
    let event = this.grounded ? this.ride(dt, jump || releaseDive) : this.fly(dt, held && !this.buffer)
    this.encounter = undefined
    if (!this.crashed) {
      const item = this.course.items.find((item) => !item.result && item.x >= previousX && item.x <= this.x)
      if (item && this.cross(item, !event)) event = 'jump'
    }
    if (!this.grounded) {
      this.airtimeLeft =
        event === 'jump' || event === 'lift' || this.loading !== wasDiving || this.encounter
          ? this.forecastContact(dt)
          : Math.max(0, this.airtimeLeft - dt)
      this.line.update(dt, this.airtimeLeft)
      // Sweep the centre of the rider through the plane of the hoop.
      // Passing it upright is safe, but only a real pose earns the bonus.
      if (previousX < this.ringX && this.x >= this.ringX) {
        const height =
          previousY + (this.y - previousY) * ((this.ringX - previousX) / (this.x - previousX)) - 38
        const trick =
          (this.rotating && this.turns > 0.2) ||
          (this.line.active && this.line.pending.includes(this.line.active))
        if (trick && Math.abs(height - this.ringY) <= 116) {
          this.ringPassed = true
          this.line.rings++
        }
      }
    } else this.airtimeLeft = 0
    if (this.crashed) return event
    if (this.x > this.railEnd + 1600) this.railStart += railSpacing
    this.populate()
    for (let i = 0; i < this.pickups.length; i++) {
      const coin = this.pickups[i]
      if (coin.x > this.x + 200) break
      const hit = Math.hypot(coin.x - this.x, coin.y - this.y + 46) <= 58 + 40 * this.levels.magnet
      if (hit) {
        this.coins++
        this.collected.push(coin)
      }
      if (hit || coin.x < this.x - 200) this.pickups.splice(i--, 1)
    }
    return event
  }

  private cross(item: Obstacle, canLaunch: boolean) {
    const height = this.terrain.sample(this.x).y - this.y
    item.result = crossing(item, height, this.loading, this.boostLeft > 0)
    if (item.result === 'miss') return false
    this.encounter = item
    if (item.result === 'hit') {
      this.hits++
      this.combo = 0
      this.timeLeft = Math.max(0, this.timeLeft - 1.5)
      this.vx *= 0.64
      if (this.grounded) this.vy *= 0.64
      return false
    }
    this.passed++
    this.coins += item.kind === 'bell' ? 5 : 1
    if (item.kind === 'spring' && canLaunch && this.grounded) {
      this.takeOff(true)
      this.vy = Math.min(this.vy, -365)
      limitSpeed(this, MAX_SPEED)
      this.launch = 1
      return true
    }
    if (item.kind === 'ice' || item.kind === 'gate' || item.kind === 'bell') {
      this.boostLeft = Math.max(this.boostLeft, 1.35)
      if (this.grounded) this.align(Math.min(MAX_SPEED, this.speed + 235), this.terrain.sample(this.x).slope)
    }
    return false
  }

  private populate() {
    this.course.populate(this.x, this.terrain)
    // Alternate easy ground lines with arcs spanning the local terrain.
    while (this.row * 1400 < this.x + 4800) {
      // The first airborne line follows the unmodified board through the
      // first shallow lip. No upgrades or secondary inputs needed.
      if (this.row === 1) {
        const apex = 1250
        const speed = 620
        for (let x = 990; x <= 1950; x += 120) {
          const t = (x - apex) / speed
          this.pickups.push({ x, y: 206 + GRAVITY * t * t * 0.5 })
        }
        this.row++
        continue
      }
      const start = 200 + this.row * 1400
      const arc = this.row++ % 2 === 1
      const high = arc && this.row % 4 === 0
      const length = arc ? (high ? 1190 : 860) : 440
      const from = this.terrain.sample(start).y
      const to = this.terrain.sample(start + length).y
      const count = high ? 9 : arc ? 7 : 5
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1)
        const x = start + length * u
        const ground = this.terrain.sample(x).y
        // Long aerial lines hang above the mean grade so even the highest
        // launches have a line to aim for. Other rows hug the local hill.
        const path = high
          ? FALL * x - 295 - 4 * u * (1 - u) * 300
          : from + (to - from) * u - 4 * u * (1 - u) * 245
        const near = this.course.items.find((item) => Math.abs(item.x - x) < 155)
        if (near?.kind === 'bell') continue
        const rise = near && (near.kind === 'logs' || near.kind === 'stone') ? near.height + 32 : 0
        this.pickups.push({ x, y: (arc ? Math.min(ground, path) : ground) - 48 - rise })
      }
    }
  }

  // Predict once at takeoff and when an input or a collision changes the
  // trajectory. Use the actual integration step: a coarse sample can miss
  // the last few pixels of a rail. A likely hit ends the safe trick window.
  private forecastContact(dt: number) {
    this.course.populate(this.x, this.terrain, this.vx * 5)
    const flight = { x: this.x, y: this.y, vx: this.vx, vy: this.vy }
    let rail = this.railStart
    let index = this.course.items.findIndex((o) => o.x > this.x)
    const gravity = this.flightGravity * (this.loading ? 1.85 : 1)
    for (let i = 1; i * dt <= 5; i++) {
      const above = flight.y < this.railY(flight.x)
      advanceFlight(flight, dt, gravity)
      const { x, y } = flight
      const clearance = this.terrain.sample(x).y - y
      if (clearance <= 0 || (above && x >= rail && x < rail + railLength && y >= this.railY(x))) return i * dt
      if (x > rail + railLength + 1600) rail += railSpacing
      const item = this.course.items[index]
      if (item && x >= item.x) {
        if (crossing(item, clearance, this.loading, this.boostLeft > i * dt) === 'hit') return i * dt
        index++
      }
    }
    return 5
  }

  private takeOff(jump: boolean): void {
    if (this.grinding && jump && !this.grinds) this.grinds++
    this.launch = jump ? this.pump * (this.sweetSpot ? 1 : 0.25) : 0
    if (!this.grinding) this.grabbed = false
    this.manual = jump
    this.grinding = false
    this.climbing = this.vy < 0
    this.turns = this.hills = this.flips = this.bonus = 0
    this.grab = this.holdTime = 0
    this.tuck = false
    const speed = this.speed
    // Above racing speed, compress the arc in time so a single kicker
    // does not float past a whole valley. Lock this in for both prediction
    // and integration, including free departures and rail exits.
    this.flightGravity = GRAVITY * (1 + Math.max(0, speed - 1100) / 1180)
    if (jump) {
      // Preserve travel along the mountain. A flatter lip gives a higher
      // takeoff than a steep descent. Never wait for a hidden launch point.
      const rise = this.vy - FALL * this.vx
      const pop = 1 + 0.07 * this.levels.pop
      const lift = (297 + this.launch * 86) * pop
      this.vx = Math.min(MAX_SPEED, Math.max(this.vx, speed * 0.93) + this.launch * 48)
      this.vy = Math.min(-110 * pop, this.vx * FALL - lift + Math.min(45, rise * 0.46))
      // At the foot of a short kicker the far wall may rise faster than
      // this arc. Extend harder at takeoff so the board clears the lip.
      for (const t of [0.008, 0.036, 0.08, 0.14, 0.21, 0.29, 0.38, 0.52, 0.72, 0.94, 1.15]) {
        const wall = this.terrain.sample(this.x + this.vx * t)
        this.vy = Math.min(this.vy, (wall.y - this.y) / t - 0.5 * this.flightGravity * t - 90 * pop)
      }
      // Redirect momentum up a steep face instead of clamping the vertical
      // component and hitting the same face again one frame later.
      const ceiling = Math.hypot(speed + this.launch * 48, lift)
      limitSpeed(this, Math.min(MAX_SPEED, ceiling))
    }
    // Exceptionally steep late kickers can otherwise keep the board
    // above the entire visible course for several seconds.
    const riseSpeed = Math.max(0, FALL * this.vx - this.vy)
    this.flightGravity = Math.max(this.flightGravity, (riseSpeed * riseSpeed) / 1640)
    this.spinRate = this.pump = 0
    this.grounded = false
    this.airTime = 0
  }

  private ride(dt: number, pressed: boolean): RunEvent | null {
    this.compression = Math.max(0, this.compression - dt)
    const initial = this.speed
    const cosine = this.vx / initial
    const curvature = this.grinding ? 0 : this.terrain.sample(this.x).curvature
    const load = Math.max(0, GRAVITY * cosine - curvature * initial * initial)
    const friction = SNOW_FRICTION * load * (1 - 0.08 * this.levels.wax)
    const drag = DRAG * initial * Math.min(960, initial) + friction
    // Press into a downhill, then extend through the transition. Holding
    // through the uphill instead loses speed and drains the stored impulse.
    const downhill = this.vy / initial
    const loadBoard = this.loading && !this.grinding
    if (loadBoard)
      this.pump = Math.max(0, Math.min(1, this.pump + dt * (downhill >= 0 ? downhill * 3.4 : downhill * 4)))
    else if (!pressed) this.pump = 0
    const squeeze = loadBoard ? downhill * 665 : 0
    const boost = Math.min(1, this.boostLeft * 2) * 680
    const drive =
      Math.max(0, downhill) * 100 * Math.max(0, 1 - initial / 1480) +
      (squeeze + boost) * Math.max(0, 1 - initial / MAX_SPEED)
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
      this.takeOff(true)
      return 'jump'
    }
    if (this.grinding && this.x >= this.railEnd) {
      this.takeOff(false)
      return 'lift'
    }
    // A convex crest falls away faster than gravity can follow.
    // Flex and a short compression phase keep a touchdown from bouncing
    // into an involuntary second jump. Deliberate releases bypass both.
    const support = GRAVITY * (this.vx / speed + 1.55)
    if (
      loadBoard ||
      this.compression > 0 ||
      ground.slope > -0.12 ||
      speed < 810 ||
      ground.curvature * speed * speed <= support
    )
      return null
    this.takeOff(false)
    return 'lift'
  }

  private rotate(dt: number, held: boolean) {
    this.holdTime = held ? this.holdTime + dt : 0
    // Give a normal jump time to clear the snow. Re-gripping in mid-air
    // resumes immediately so a rider can still correct a short release.
    this.tuck = held && (this.airTime > TUCK_DELAY || this.turns > 0)
    if (this.tuck) {
      // The legs draw in through inversion and extend as the deck comes
      // back underfoot. No hard stop or queued turn at 360 degrees.
      const taper = 0.32 + this.levels.spin * 0.05
      const speed =
        (1 - taper * Math.cos(this.turns * 2 * Math.PI)) / (this.flipSeconds * Math.sqrt(1 - taper ** 2))
      const response = 0.057 * (this.flipSeconds / FLIP_SECONDS)
      this.spinRate += (speed - this.spinRate) * (1 - Math.exp(-dt / response))
      this.turns += this.spinRate * dt
    } else {
      const previousRate = this.spinRate
      this.spinRate *= Math.exp(-dt / this.brakeTime)
      this.turns += (previousRate - this.spinRate) * this.brakeTime
      // Only a nearly level board can settle. Letting go upside down
      // preserves that pose until the rider corrects it or crashes.
      const correction = Math.round(this.turns) - this.turns
      if (Math.abs(correction) <= this.landingTolerance && this.spinRate < 0.32) {
        this.turns += correction * (1 - Math.exp(-dt / 0.066))
      }
    }
    const reaching = this.tuck && this.holdTime > 0.28
    this.grab += ((reaching ? 1 : 0) - this.grab) * (1 - Math.exp(-13 * dt))
    if (this.grab > 0.9) this.grabbed = true
  }

  private fly(dt: number, held: boolean): RunEvent | null {
    const above = this.y < this.railY(this.x)
    this.airTime += dt

    this.rotate(dt, held)
    advanceFlight(this, dt, this.flightGravity * (this.loading ? 1.85 : 1))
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
    this.compression = Math.min(0.38, 0.13 + this.airTime * 0.12)
    this.tuck = false
    this.grab = 0

    let rotations = Math.round(this.turns)
    const miss = Math.abs(this.turns - rotations)
    this.spinRate = 0
    if (miss > this.landingTolerance) {
      this.combo = 0
      this.grindMeters = this.grinds = this.pendingFlips = 0
      this.line.contact(false)
      this.crashed = true
      this.boostLeft = 0
      this.vx = this.vy = 0
      return 'crash'
    }
    this.turns = 0

    if (catchRail) {
      this.line.contact(true)
      this.grinding = true
      if (this.lastRail !== this.railStart && (this.manual || rotations > 0)) this.grinds++
      this.lastRail = this.railStart
      this.pendingFlips += rotations
      this.align(
        Math.min(MAX_SPEED, Math.max(MIN_SPEED, (this.vx + this.vy * FALL) / Math.hypot(1, FALL))),
        FALL,
      )
      return 'grind'
    }

    this.pendingFlips += rotations
    rotations = this.pendingFlips
    this.landedScore = this.pendingScore
    this.landedRings = this.line.rings
    this.landedMoves = this.line.pending.slice()
    this.line.contact(false)
    const variety = this.landedMoves.length
    this.trickScore += this.landedScore
    this.bestTrick = Math.max(this.bestTrick, this.landedScore)
    this.grindMeters = 0
    this.landedGrinds = this.grinds
    this.grinds = this.pendingFlips = 0
    this.flips = rotations
    this.totalFlips += rotations
    this.coins += (rotations + this.landedRings) * 3 + variety
    this.landingQuality = Math.max(0, 1 - error / 1.1)
    const clean = error < 0.4 - 0.12 * difficulty(this.x)
    const skip = this.manual && this.hills >= 2
    const scored =
      variety > 0 ||
      this.landedGrinds > 0 ||
      rotations > 0 ||
      (this.manual && this.airTime >= 0.4 && (clean || skip || this.launch > 0.44))
    const tangent = (this.vx + this.vy * slope) / Math.sqrt(1 + slope * slope)
    // Board flex recovers part of the normal energy through a soft landing.
    const normal = (this.vy - this.vx * slope) / Math.hypot(1, slope)
    const recovery = Math.max(0, 0.42 - normal / 1800)
    const projected = Math.hypot(Math.max(0, tangent), normal * Math.sqrt(recovery))
    // Banking a trick carries forward momentum even on a short runout.
    const retained = Math.max(MIN_SPEED, projected, this.speed * (scored ? 0.95 : 0.7))
    const boost = scored
      ? 70 + 70 * variety + 148 * rotations + 60 * this.landingQuality + 28 * Math.min(this.combo, 4)
      : 0
    this.align(Math.min(MAX_SPEED, retained + boost), slope)
    if (!scored && this.airTime < 0.4) return 'touch'
    this.combo = scored ? this.combo + 1 : 0
    if (!scored) return 'land'
    this.perfect++
    this.boostLeft = Math.min(
      3,
      0.75 +
        0.28 * variety +
        this.landedGrinds * 0.5 +
        0.52 * rotations +
        0.24 * this.combo +
        (skip ? 0.35 : 0),
    )
    const reward =
      this.landedRings * 1.25 +
      this.landedGrinds +
      (clean ? 1 : 0) +
      (this.launch > 0.44 ? 0.65 : 0) +
      (variety ? variety * 0.65 : this.grabbed ? 0.5 : 0) +
      rotations * 2 +
      (skip ? 1 : 0) +
      Math.min(1, (this.combo - 1) * 0.25)
    this.bonus = Math.min(this.maxTime - this.timeLeft, reward / (1 + (this.distance / 1100) ** 2))
    this.timeLeft += this.bonus
    return 'perfect'
  }
}
