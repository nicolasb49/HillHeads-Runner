import { type Ctx, gradient, random } from './shapes'
import { type Light, mix } from './light'

type Point = [number, number]
type Ridge = {
  outline: Path2D
  rock: Path2D
  shadow: Path2D
  snow: Path2D
  glint: Path2D
}

// Work in a 1,000-unit high panorama. The control points define a composition,
// then midpoint displacement breaks the skyline into progressively finer crags.
function crags(points: Point[], displacement: number, rand: () => number) {
  const result = [points[0]]
  function split(a: Point, b: Point, roughness: number) {
    const length = b[0] - a[0]
    if (length < 5) {
      result.push(b)
      return
    }
    const u = 0.4 + rand() * 0.2
    const mid: Point = [a[0] + length * u, a[1] + (b[1] - a[1]) * u + length * (rand() - 0.5) * roughness]
    split(a, mid, roughness * 1.08)
    split(mid, b, roughness * 1.08)
  }
  for (let i = 1; i < points.length; i++) split(points[i - 1], points[i], displacement)
  return result
}

function face(p: Path2D, points: Point[]) {
  p.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) p.lineTo(...points[i])
  p.closePath()
}

const skyline: Point[][] = [
  [
    [0, 455],
    [0.042, 390],
    [0.105, 456],
    [0.17, 431],
    [0.27, 505],
    [0.34, 452],
    [0.401, 481],
    [0.433, 440],
    [0.49, 492],
    [0.548, 390],
    [0.563, 407],
    [0.58, 392],
    [0.626, 455],
    [0.72, 373],
    [0.85, 428],
    [0.92, 368],
    [1, 455],
  ],
  [
    [0, 514],
    [0.092, 470],
    [0.185, 528],
    [0.264, 502],
    [0.343, 582],
    [0.422, 528],
    [0.47, 469],
    [0.495, 489],
    [0.55, 430],
    [0.578, 443],
    [0.642, 387],
    [0.708, 473],
    [0.751, 402],
    [0.795, 449],
    [0.85, 399],
    [0.91, 354],
    [0.962, 401],
    [1, 514],
  ],
  [
    [0, 452],
    [0.055, 539],
    [0.125, 495],
    [0.162, 541],
    [0.178, 526],
    [0.258, 579],
    [0.304, 546],
    [0.401, 611],
    [0.458, 548],
    [0.471, 558],
    [0.506, 529],
    [0.528, 488],
    [0.545, 502],
    [0.57, 473],
    [0.612, 524],
    [0.677, 563],
    [0.719, 482],
    [0.736, 445],
    [0.748, 456],
    [0.791, 361],
    [0.799, 372],
    [0.823, 302],
    [0.845, 281],
    [0.868, 212],
    [0.88, 239],
    [0.899, 333],
    [0.922, 401],
    [0.951, 367],
    [0.983, 444],
    [1, 452],
  ],
]

export function mountains(width: number, layer: number): Ridge {
  const rand = random(5645 + 392 * layer)
  const points: Point[] = skyline[layer].map(([u, y]) => [u * width, y])
  const profile = crags(points, 0.23, rand)
  const outline = new Path2D()
  const shadow = new Path2D()
  const rock = new Path2D()
  const snow = new Path2D()
  const glint = new Path2D()
  face(outline, [...profile, [width, 1100], [0, 1100]])

  // Long spurs descend from each summit. Broken, converging snowfields follow
  // the actual skyline, so every massif has distinct folds and shaded gullies.
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1]
    const [x1, y1] = points[i]
    const sunny = x0 + x1 < width * 1.34 === y0 < y1
    const lean = x0 + x1 < width * 1.34 ? -1 : 1
    const foot: Point = [(x0 + x1) / 2 + lean * (rand() * 150 + 28), Math.max(y0, y1) + 145 + rand() * 170]
    face(sunny ? rock : shadow, [points[i - 1], points[i], foot])
    if (layer === 0) continue
    const edge = profile.filter(([x]) => x >= x0 && x <= x1)
    for (let k = 1; k < edge.length; ) {
      const first = k - 1
      k = Math.min(edge.length - 1, k + Math.floor(rand() * 6))
      const [x, y] = edge[first]
      const [ex, ey] = edge[k]
      const exposure = sunny || (ey - y) * lean < -2
      const length = (0.13 + rand() * 0.65) * (exposure ? 1 : 0.44)
      const dx = (foot[0] - x) * length
      const dy = (foot[1] - y) * length
      const spur: Point[] = [
        ...edge.slice(first, k + 1),
        [ex + dx * 0.24, ey + dy * 0.28],
        [ex + dx * 0.46 + 2, ey + dy * 0.52],
        [x + dx, y + dy],
        [x + dx * 0.55, y + dy * 0.49],
        [x + dx * 0.32 - 3, y + dy * 0.4],
      ]
      face(exposure ? snow : rock, spur)
      if (exposure) {
        face(glint, [
          ...edge.slice(first, k + 1),
          [ex + dx * 0.21, ey + dy * 0.28],
          [x + dx * 0.15 + 3, y + dy * 0.14],
          [x + dx * 0.64, y + dy * 0.65],
        ])
      }
      k++
    }
  }
  return { outline, shadow, rock, snow, glint }
}

export function paintMountains(c: Ctx, ridge: Ridge, layer: number, light: Light) {
  const { distant, rock, ridge: mid, sunlit, horizon } = light
  const base = [distant, mid, rock][layer]
  const foot = mix(base, horizon, [0.68, 0.57, 0.44][layer])
  const snow = mix(base, sunlit, layer === 1 ? 0.42 : 0.73)
  c.save()
  c.clip(ridge.outline)
  c.fillStyle = gradient(c, 315, 700, base, foot)
  c.fillRect(0, 0, 10000, 1100)
  c.fillStyle = gradient(c, 320, 675, mix(base, light.foothill, layer === 2 ? 0.35 : 0.1), foot)
  c.fill(ridge.shadow)
  c.fillStyle = gradient(c, 315, 630, mix(base, sunlit, 0.36), foot)
  c.globalAlpha = 0.18
  c.fill(ridge.rock)
  c.globalAlpha = 0.7
  c.fillStyle = gradient(c, 310, 585, snow, foot)
  c.fill(ridge.snow)
  c.fillStyle = gradient(c, 340, 540, sunlit, mix(foot, snow, 0.16))
  c.globalAlpha = 0.36
  c.fill(ridge.glint)
  c.restore()
}
