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
    [0, 432], [0.09, 341], [0.15, 397], [0.18, 364], [0.24, 416], [0.29, 379],
    [0.39, 494], [0.43, 456], [0.47, 477], [0.55, 403], [0.59, 433], [0.63, 414],
    [0.7, 464], [0.77, 401], [0.82, 422], [0.87, 361], [0.96, 454], [1, 432],
  ],
  [
    [0, 453], [0.138, 308], [0.179, 368], [0.205, 353], [0.244, 406], [0.279, 435],
    [0.309, 399], [0.352, 462], [0.395, 502], [0.413, 490], [0.458, 518], [0.5, 463],
    [0.531, 491], [0.565, 448], [0.634, 521], [0.718, 503], [0.755, 447], [0.792, 453],
    [0.856, 329], [0.889, 347], [0.926, 295], [1, 453],
  ],
  [
    [0, 359], [0.025, 312], [0.065, 374], [0.086, 396], [0.11, 361], [0.182, 483],
    [0.205, 450], [0.263, 523], [0.33, 583], [0.43, 622], [0.52, 540], [0.555, 576],
    [0.607, 550], [0.642, 494], [0.67, 521], [0.73, 440], [0.745, 402], [0.758, 416],
    [0.814, 305], [0.828, 330], [0.839, 328], [0.872, 390], [0.898, 412], [0.924, 368],
    [0.966, 436], [1, 359],
  ],
]

export function mountains(width: number, layer: number): Ridge {
  const rand = random(5645 + 392 * layer)
  const points: Point[] = skyline[layer].map(([u, y]) => [u * width, y])
  const profile = crags(points, 0.32, rand)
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
    const sunny = (x0 + x1 < width * 1.34) === (y0 < y1)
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
          ...edge.slice(first, k + 1), [ex + dx * 0.21, ey + dy * 0.28],
          [x + dx * 0.15 + 3, y + dy * 0.14], [x + dx * 0.64, y + dy * 0.65],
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
  const snow = mix(base, sunlit, layer === 1 ? 0.38 : 0.54)
  c.save()
  c.clip(ridge.outline)
  c.fillStyle = gradient(c, 315, 700, base, foot)
  c.fillRect(0, 0, 10000, 1100)
  c.fillStyle = gradient(c, 320, 675, mix(base, rock, 0.45), foot)
  c.fill(ridge.shadow)
  c.fillStyle = gradient(c, 315, 630, mix(base, sunlit, 0.36), foot)
  c.globalAlpha=0.23
  c.fill(ridge.rock)
  c.globalAlpha=0.86
  c.fillStyle = gradient(c, 310, 585, snow, foot)
  c.fill(ridge.snow)
  c.fillStyle = gradient(c, 340, 540, sunlit, mix(foot, snow, 0.16))
  c.globalAlpha=0.36
  c.fill(ridge.glint)
  c.restore()
}
