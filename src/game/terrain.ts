// The whole mountain falls away at this constant grade. Hills are generated
// as relief around that line, so their shape never drifts out of proportion.
export const FALL = 0.3

export function difficulty(x: number): number {
  return Math.min(1, Math.max(0, x / 100_000))
}

// Each block has its own stream. Sampling ahead of the rider or jumping back
// across a cache eviction never advances another part of the course.
function random(seed: number) {
  return (lo: number, hi: number) => {
    seed = (seed + 0x9e3779b9) | 0
    let n = Math.imul(seed ^ (seed >>> 16), 0x7feb352d)
    n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
    return lo + (hi - lo) * (((n ^ (n >>> 16)) >>> 0) / 0x100000000)
  }
}

const BLOCK = 9_600
const START = -66
type Feature = 'runout' | 'rollers' | 'bowl' | 'shelf' | 'kicker' | 'flow'
type Knot = { x: number; y: number; bend: number }
/** `relief` is the height relative to the mean descent, positive below it. */
type Profile = { y: number; slope: number; curvature: number; relief: number; reliefSlope: number }

// At a stationary point y'' is the signed curvature. Limit it using BOTH
// neighbours so a tight lip can smoothly join a much longer landing slope.
function knotCurvature(a: Knot, b: Knot, c: Knot) {
  const left = (a.y - b.y) / (b.x - a.x) ** 2
  const right = (c.y - b.y) / (c.x - b.x) ** 2
  if (left * right <= 0) return 0
  return Math.sign(left) * Math.min(0.0048, b.bend * Math.min(Math.abs(left), Math.abs(right)))
}

// Quintic Hermite span with horizontal end tangents. Adjacent spans share
// height, tangent and second derivative. With both normalized bends in [0, 9]
// the relief stays monotonic throughout, even on very asymmetric spans.
function span(a: Knot, b: Knot, start: number, end: number) {
  const width = b.x - a.x
  const dy = b.y - a.y
  const c2 = (start * width * width) / 2
  const e = (end * width * width) / 2
  const c3 = 10 * dy - 3 * c2 + e
  const c4 = -15 * dy + 3 * c2 - 2 * e
  const c5 = 6 * dy - c2 + e
  return {
    x: a.x,
    sample(x: number): Profile {
      const t = (x - a.x) / width
      const relief = a.y + t * t * (c2 + t * (c3 + t * (c4 + t * c5)))
      const reliefSlope = (t * (2 * c2 + t * (3 * c3 + t * (4 * c4 + t * 5 * c5)))) / width
      const d2 = (2 * c2 + t * (6 * c3 + t * (12 * c4 + t * 20 * c5))) / (width * width)
      const slope = reliefSlope + FALL
      const curvature = d2 / (1 + slope * slope) ** 1.5
      return { y: relief + FALL * x, slope, curvature, relief, reliefSlope }
    },
  }
}

type Block = { index: number; knots: Knot[]; spans?: ReturnType<typeof span>[] }

export class Terrain {
  private readonly seed: number
  private readonly blocks: Block[] = []

  readonly courseSeed: number
  constructor(courseSeed: number) {
    this.courseSeed = courseSeed
    this.seed = Math.imul(this.courseSeed, 0x85ebca6b)
  }

  // Both adjacent blocks derive this crest from the same key. Its offset
  // is smaller than half a block, so random access needs at most one correction.
  private boundary(index: number): Knot {
    if (index === 0) return { x: START, y: -90, bend: 0 }
    const pick = random(this.seed + Math.imul(index, 0x27d4eb2d))
    const x = START + index * BLOCK + pick(-340, 340)
    return { x, y: -pick(60, 105 + 45 * difficulty(x)), bend: pick(3, 8) }
  }

  private generate(index: number): Knot[] {
    const pick = random(this.seed ^ Math.imul(index + 1, 0x632be5ab))
    const start = this.boundary(index)
    const end = this.boundary(index + 1)
    const knots = [start]
    // Shuffle a balanced set so each seed gets both recovery and technical
    // sections. Only the first descent and launch have fixed dimensions.
    const features: Feature[] = ['runout', 'rollers', 'bowl', 'shelf', 'kicker']
    if (index === 0) {
      knots.push({ x: 650, y: 74, bend: 4 }, { x: 1_300, y: -65, bend: 5 })
    } else if (end.x - start.x > pick(8_500, 10_400)) {
      features.push('flow')
    }
    for (let i = features.length - 1; i > 0; i--) {
      const j = Math.floor(pick(0, i + 1))
      const previous = features[i]
      features[i] = features[j]
      features[j] = previous
    }

    const pending: { y: number; bend: number; width: number; weight: number }[] = []
    for (const [i, feature] of features.entries()) {
      const level = difficulty(start.x + ((end.x - start.x) * i) / features.length)
      const last = i === features.length - 1
      const peak = last ? end.y : -pick(48, 113 + 36 * level)
      const lip = last ? end.bend : pick(2, 8.5)

      const add = (y: number, weight: number, bend = pick(2, 8)) => {
        const previous = pending.at(-1) ?? knots.at(-1)!
        // Reserve enough room for the height change before distributing spare
        // length. Ramps may be steeper than descents, kickers steepest of all.
        const climb = y < previous.y
        const ratio = !climb
          ? 2.9 - 0.4 * level
          : feature === 'kicker'
            ? 2.1 - 0.3 * level
            : 3.45 - 0.45 * level
        const width = Math.max(climb ? 280 : 340, Math.abs(y - previous.y) * ratio)
        pending.push({ y, bend, width, weight: weight * pick(0.62, 1.38) })
      }

      switch (feature) {
        case 'runout':
          add(pick(96, 142 + 24 * level), 5, pick(4, 8))
          add(peak, 1.2, lip)
          break
        case 'rollers': {
          const offset = pick(-42, 48)
          add(offset + pick(58, 95), 0.65)
          add(offset - pick(54, 82 + 24 * level), 0.3)
          add(pick(65, 110), 0.85)
          add(peak, 0.7, lip)
          break
        }
        case 'bowl':
          add(pick(138, 157) + 32 * level, 1.1, pick(6, 9))
          add(peak, 0.9, lip)
          break
        case 'shelf': {
          const shelf = pick(45, 98)
          add(shelf, 1.3, 0)
          add(shelf + pick(3, 13), 1.6, 0)
          add(peak, 1, lip)
          break
        }
        case 'kicker':
          add(pick(76, 110 + 18 * level), 1.5, pick(2, 4))
          add(peak, 0.15, lip)
          break
        case 'flow':
          add(pick(73, 132), 1.4)
          add(peak, 1.4, lip)
          break
      }
    }

    const available = end.x - knots.at(-1)!.x
    const reserved = pending.reduce((s, p) => s + p.width, 0)
    const extra = Math.max(0, available - reserved) / pending.reduce((s, p) => s + p.weight, 0)
    const scale = Math.min(1, available / reserved)
    for (const { y, bend, width, weight } of pending) {
      knots.push({ x: knots.at(-1)!.x + width * scale + extra * weight, y, bend })
    }
    knots[knots.length - 1] = end
    return knots
  }

  private block(index: number): Block {
    const slot = index & 7
    const cached = this.blocks[slot]
    if (cached?.index === index) return cached
    const block = { index, knots: this.generate(index) }
    this.blocks[slot] = block
    return block
  }

  private compile(block: Block) {
    const { knots, index } = block
    // One point of overlap on each side gives identical curvature at a seam.
    const before = this.block(index - 1).knots.at(-2)!
    const after = this.block(index + 1).knots[1]
    const bends = knots.map((k, i) => knotCurvature(knots[i - 1] ?? before, k, knots[i + 1] ?? after))
    return knots.slice(1).map((b, i) => span(knots[i], b, bends[i], bends[i + 1]))
  }

  sample(x: number): Profile {
    let block = this.block(Math.floor((x - START) / BLOCK))
    if (x < block.knots[0].x) block = this.block(block.index - 1)
    else if (x >= block.knots.at(-1)!.x) block = this.block(block.index + 1)
    const spans = (block.spans ??= this.compile(block))
    let i = 0
    while (i + 1 < spans.length && spans[i + 1].x <= x) i++
    return spans[i].sample(x)
  }
}
