import { RunPhysics, Terrain, type RunEvent } from './physics.ts'

export const defaults = { avalanche: true, bells: true, ice: true, flips: true }
type Pickup = { x: number; y: number; spent?: boolean; kind: 'coin' | 'bell' | 'ice' }

// Trace a playable line ahead with the same fixed tick and a 100 ms reaction time.
// This keeps the arcs reachable and independent of camera size and player input.
export class Descent extends RunPhysics {
  readonly features: typeof defaults
  private guide: RunPhysics
  private ticks = 0
  private holding = false
  private next = 510
  private group = 0
  private rowIndex = 0
  private spinTime = 0
  private checked = false
  private nextIce = 3800
  pickups: Pickup[] = []
  collected: Pickup[] = []
  coins = 0
  encounter?: Pickup
  constructor(terrain: Terrain, features = defaults) {
    super(terrain)
    this.features = features
    this.guide = new RunPhysics(terrain)
    this.populate()
  }
  get avalanche() {
    return this.features.avalanche ? Math.max(0, 1 - this.timeLeft / 12) : 0
  }
  private populate() {
    const r = this.guide
    while (r.x < this.x + 3200) {
      if (this.ticks++ % 12 === 0) this.holding = r.vy > 0
      r.timeLeft = r.maxTime
      r.step(1 / 120, this.holding)
      if (r.x >= this.nextIce && r.grounded && r.vy > 0) {
        if (this.features.ice) this.pickups.push({ x: r.x, y: r.y, kind: 'ice' })
        this.nextIce = r.x + 6500
      }
      if (r.x < this.next) continue
      // Alternate flight lines with easy rows along the snow.
      if (this.rowIndex === 0 && this.group % 2 === 0 && r.grounded && r.x - this.next < 1200) continue
      const target = this.features.bells && this.rowIndex === 0 && this.group % 4 === 2
      const high = r.terrain.sample(r.x).y - r.y > 46
      if (target && !high && r.x - this.next < 1200) continue
      const bell = target && high
      this.pickups.push({ x: r.x, y: r.y - 44, kind: bell ? 'bell' : 'coin' })
      this.rowIndex++
      if (bell || this.rowIndex === 5) {
        this.group++
        this.rowIndex = 0
        this.next = r.x + 1350
      } else this.next = r.x + 66
    }
  }
  get displayTurn() {
    const t = Math.min(1, this.spinTime / 0.46)
    return t * t * (3 - 2 * t)
  }
  private animate(dt: number) {
    if (this.grounded) {
      this.spinTime = 0
      this.checked = false
    } else if (this.spinTime > 0) this.spinTime += dt
    else if (!this.checked && this.terrain.sample(this.x).y - this.y > 80) {
      this.checked = true
      // Only start if a full dive would still leave room to unfold.
      const probe = Object.assign(new RunPhysics(this.terrain), this)
      for (let i = 0; i < 66; i++) {
        probe.step(1 / 120, true)
        if (probe.grounded || probe.over) return
      }
      this.spinTime = dt
    }
  }
  override step(dt: number, held: boolean): RunEvent | null {
    if (this.over || dt <= 0) return null
    const event = super.step(dt, held)
    if (this.features.flips) this.animate(dt)
    this.encounter = undefined
    this.collected.length = 0
    this.populate()
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const item = this.pickups[i]
      const dx = this.x - item.x
      if (dx < -45) continue
      const ice = item.kind === 'ice'
      const hit = ice
        ? this.grounded && Math.abs(dx) < 40
        : Math.hypot(dx, this.y - 44 - item.y) < (item.kind === 'bell' ? 45 : 34)
      if (hit && !item.spent) {
        if (ice) {
          item.spent = true
          const factor = 1 + Math.min(0.055, Math.max(0, 900 / this.speed - 1))
          this.vx *= factor
          this.vy *= factor
          this.boostLeft = 0.45
        } else {
          this.collected.push(item)
          this.coins += item.kind === 'bell' ? 5 : 1
        }
        if (item.kind !== 'coin') this.encounter = item
      }
      if (ice ? dx > 240 : hit || dx > 48) this.pickups.splice(i, 1)
    }
    return event
  }
}
