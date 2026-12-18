export const directions = ['tail', 'method', 'rocket', 'nose'] as const
export type Trick = (typeof directions)[number]
export const moves = {
  tail: { key: 'ArrowLeft', arrow: '←', name: 'Tail Grab' },
  nose: { key: 'ArrowRight', arrow: '→', name: 'Nose Grab' },
  method: { key: 'ArrowUp', arrow: '↑', name: 'Method' },
  rocket: { key: 'ArrowDown', arrow: '↓', name: 'Rocket' },
}

export type Pose = Record<Trick, number>

// Tap once to reach, hold the pose and extend again. Buffer one early
// change of direction, never a backlog of tricks the rider hasn't seen.
export class TrickLine {
  readonly pose: Pose = { tail: 0, nose: 0, method: 0, rocket: 0 }
  readonly pending: Trick[] = []
  rings = 0
  active?: Trick
  private next?: Trick
  private age = 0

  request(move: Trick) {
    this.next = move
  }

  update(dt: number, remaining: number) {
    if (this.next && (!this.active || this.age >= 0.225)) {
      if (remaining >= 0.2) {
        this.active = this.next
        this.age = 0
      }
      this.next = undefined
    }
    this.age += dt
    if (this.age >= 0.47 || remaining < 0.1) this.active = undefined
    const blend = 1 - Math.exp(-dt * (this.active ? 23 : 30))
    for (const move of directions) {
      this.pose[move] += ((this.active === move ? 1 : 0) - this.pose[move]) * blend
    }
    if (this.active && this.age >= 0.1 && !this.pending.includes(this.active)) this.pending.push(this.active)
  }

  cancel() {
    this.next = this.active = undefined
  }

  contact(rail: boolean) {
    this.cancel()
    for (const move of directions) this.pose[move] = 0
    if (!rail) this.rings = this.pending.length = 0
  }
}
