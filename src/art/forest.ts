import { type Ctx, random } from './shapes'

type Fir = { crown: Path2D; snow: Path2D; distant: Path2D }
type Point = [number, number]
const trees: Fir[] = []

// Keep both sides wound clockwise so overlapping branches form one silhouette.
function cut(path: Path2D, points: Point[], side = 1) {
  if (side < 0) points.reverse()
  path.moveTo(...points[0])
  for (let i = 1; i < points.length; i++) path.lineTo(...points[i])
  path.closePath()
}

function grow(variant: number): Fir {
  const rand = random(Math.imul(variant + 1, 0x85ebca6b))
  const crown = new Path2D()
  const distant = new Path2D()
  const snow = new Path2D()
  const lean = rand() * 78 - 53
  const spread = 128 + rand() * 85
  const density = 0.78 + rand() * 0.36
  const skirt = 0.68 + rand() * 0.16
  const spine = (t: number): Point => [lean * (1 - t) ** 2, (t - 1) * 1000]
  const trunk: Point[] = [spine(0)]
  for (let i = 1; i <= 12; i++) {
    const t = i / 12
    const [x, y] = spine(t)
    const r = 1 + t * 8 + (i === 12 ? 4 : 0)
    trunk.push([x + r, y])
    trunk.unshift([x - r, y])
  }
  cut(crown, trunk)
  cut(distant, trunk)

  for (const side of [-1, 1]) {
    // The highest shoots stand nearly upright. Older boughs droop under snow.
    for (let t = 0.025 + rand() * 0.02; t < skirt; t += 0.021 + t * 0.018 + rand() * 0.035) {
      const [x, y] = spine(t)
      const length = spread * t ** 0.65 * (0.63 + rand() * 0.58) * (1 + (side * lean) / 310)
      const fall = length * (0.08 + rand() * 0.38 + 0.33 * (1 - t))
      const depth = density * (10 + 42 * Math.sqrt(t)) * (0.78 + rand() * 0.5)
      const point = (u: number, v: number): Point => [
        x + side * length * u,
        y + fall * u * (1.76 - 0.76 * u) + v * depth,
      ]

      // The distant path keeps the outline without subpixel needle clusters.
      cut(
        distant,
        [
          point(0, -0.3),
          point(0.48, -0.39),
          point(1.05, 0.06),
          point(0.57, 0.31),
          point(0.76, 0.96),
          point(0, 0.65),
        ],
        side,
      )
      const branch = [point(0, -0.3), point(0.24, -0.18)]
      const needles = 1 + Math.floor(length / 60)
      for (let i = 0; i < needles; i++) {
        const u = 0.19 + (0.61 * i) / needles
        branch.push(point(u + 0.27, -0.48 - rand() * 0.32), point(u + 0.18, -0.27))
      }
      branch.push(point(1, -0.3), point(0.8, 0.1), point(1.08, 0.16 + rand() * 0.29))
      for (let i = needles + 1; i > 0; i--) {
        const u = (0.8 * (i - 0.1)) / (needles + 1)
        const tip = 0.56 + rand() * 0.8
        branch.push(point(u, 0.22 + rand() * 0.25), point(u + 0.07 + rand() * 0.12, tip))
        if (rand() > 0.38) branch.push(point(u - 0.05, tip * 0.64))
      }
      branch.push(point(0, 0.43), point(0.035, 1 + rand() * 0.93), point(-0.1, 0.64))
      cut(crown, branch, side)

      // Wind-packed snow catches on the upper edge in broken, tapering planes.
      if (rand() < (side === 1 ? 0.88 : 0.46)) {
        const u = -0.09 + rand() * 0.35
        const w = 0.38 + rand() * 0.46
        cut(
          snow,
          [
            point(u, -0.11),
            point(u + w * 0.27, -0.52),
            point(u + w * 0.63, -0.44),
            point(u + w, 0.02),
            point(u + w * 0.58, -0.11),
            point(u + w * 0.65, 0.12),
            point(u + w * 0.34, -0.16),
          ],
          side,
        )
      }
    }

    // Broken lower twigs leave daylight between the skirt and the snow line.
    for (let i = 0; i < 4; i++) {
      const [x, y] = spine(skirt + rand() * (0.94 - skirt))
      const dx = side * (17 + rand() * 48)
      const dy = rand() * 45 - 5
      const elbowX = x + dx * 0.55
      const elbowY = y + dy * 0.72
      cut(
        crown,
        [
          [x, y],
          [elbowX, elbowY],
          [x + dx, y + dy],
          [elbowX + side * 4, elbowY + 3],
          [elbowX + side * 9, elbowY + 17],
          [elbowX - side * 2, elbowY + 4],
          [x, y + 9],
        ],
        side,
      )
    }
  }
  return { crown, snow, distant }
}

/** Draw a rooted alpine fir. Geometry is shared across sizes and lighting phases. */
export function fir(c: Ctx, x: number, y: number, height: number, seed: number, ink: string, light?: string) {
  const variant = Math.imul(seed, 0x9e3779b1) >>> 27
  const tree = (trees[variant] ??= grow(variant))
  c.save()
  c.translate(x, y)
  c.scale(height / 1000, height / 1000)
  c.fillStyle = ink
  c.fill(height < 105 ? tree.distant : tree.crown)
  if (light) {
    c.fillStyle = light
    c.fill(tree.snow)
  }
  c.restore()
}
