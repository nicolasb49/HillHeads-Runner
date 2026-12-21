import type { Terrain } from './terrain.ts'

export type Feature = 'stone' | 'logs' | 'gate' | 'bell' | 'ice' | 'spring'
export type Obstacle = {
  kind: Feature
  x: number
  y: number
  angle: number
  height: number
  result?: 'cleared' | 'hit' | 'miss' | 'smash'
}
const rotation: Feature[] = ['stone', 'gate', 'bell', 'logs', 'ice', 'spring']
export const railSpacing = 4800
export const railOffset = 3850

// Each saddle has two to three challenges and one clear stretch for a high line.
// Shuffle a full set before repeating. The approach and the first rail are fixed.
export class Course {
  readonly items: Obstacle[] = []
  private block = 0
  private bag: Feature[] = []
  private seed: number
  private last?: Feature
  constructor(seed: number) {
    this.seed = seed ^ 0x672b93e1
  }
  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  private draw() {
    if (!this.bag.length) this.bag = rotation.slice()
    const options = this.bag.filter((k) => k !== this.last)
    const k = options[Math.floor(this.random() * options.length)]
    this.bag.splice(this.bag.indexOf(k), 1)
    return k
  }
  populate(x: number, terrain: Terrain, ahead = 5600) {
    while (this.items.length && this.items[0].x < x - 2000) this.items.shift()
    while (this.block * railSpacing < x + ahead) {
      const base = this.block * railSpacing
      const slots = this.block === 0 ? [1610, 3130] : this.block % 3 === 1 ? [540, 1920, 3290] : [810, 2650]
      for (const slot of slots) {
        const kind = this.block === 0 ? (slot === 1610 ? 'logs' : 'bell') : this.draw()
        this.last = kind
        const center = base + slot + (this.block === 0 ? 0 : this.random() * 360 - 180)
        // Find a local seat without putting tall obstacles on a near-vertical face.
        let at = center,
          best = Infinity
        for (let d = -200; d <= 200; d += 25) {
          const g = terrain.sample(center + d)
          const penalty =
            Math.abs(g.slope - (kind === 'ice' ? 0.6 : kind === 'spring' ? -0.28 : 0.05)) +
            Math.abs(d) * 0.00145
          if (penalty < best) {
            best = penalty
            at = center + d
          }
        }
        const ground = terrain.sample(at)
        const height = { stone: 54, logs: 45, gate: 115, bell: 198, ice: 0, spring: 0 }[kind]
        this.items.push({ kind, x: at, y: ground.y, angle: Math.atan(ground.slope), height })
      }
      this.block++
    }
  }
}

export function crossing(
  item: Obstacle,
  clearance: number,
  tucked: boolean,
  boost: boolean,
): Obstacle['result'] {
  switch (item.kind) {
    case 'bell':
      return Math.abs(clearance + 42 - item.height) < 88 ? 'cleared' : 'miss'
    case 'ice':
    case 'spring':
      return clearance < 12 ? 'cleared' : 'miss'
    case 'gate':
      if (tucked && clearance < 12) return 'cleared'
  }
  if (clearance >= item.height) return 'cleared'
  return boost ? 'smash' : 'hit'
}
