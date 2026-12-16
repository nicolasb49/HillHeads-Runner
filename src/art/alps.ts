import { type Ctx, gradient, oval, polygon, random } from './shapes'
import { type Light, mix } from './light'
import { aurora, balloons } from './weather'
import { mountains, paintMountains } from './mountains'

// In panorama coordinates the screen is 1000 units high. All the layers
// move with the continuous camera position, including the snow in the air.
const wrap = (x: number, span: number) => ((x % span) + span) % span

function glow(c: Ctx, x: number, y: number, radius: number, color: string) {
  const halo = c.createRadialGradient(x, y, 0, x, y, radius)
  halo.addColorStop(0, color)
  halo.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = halo
  c.fillRect(x - radius, y - radius, 2 * radius, 2 * radius)
}

function sky(c: Ctx, w: number, t: number, travel: number, light: Light, menu: boolean) {
  const { zenith, sky, horizon, glow: warm, night, warmth } = light
  const g = c.createLinearGradient(0, 0, 0, 590)
  g.addColorStop(0, zenith)
  g.addColorStop(0.35, mix(zenith, sky, 0.62))
  g.addColorStop(0.68, mix(sky, horizon, 0.7))
  g.addColorStop(1, horizon)
  c.fillStyle = g
  c.fillRect(0, 0, w, 1000)

  aurora(c, w, t, night)
  const rand = random(3787)
  const stars = menu ? 0.54 : night + warmth * 0.1
  if (stars > 0) {
    for (let i = 0; i < 160; i++) {
      const x = rand() * w
      const y = rand() * 450
      c.globalAlpha = stars * (0.63 + 0.3 * Math.sin(t * 0.87 + i)) * (1 - y / 510)
      oval(c, '#f3f6ff', x, y, 0.4 + rand() ** 3 * 1.6)
    }
    c.globalAlpha = 1
  }

  const x = w * (menu ? 0.71 : 0.74 - 0.05 * warmth)
  const y = (menu ? 350 : 170 + warmth * 222) + night * 300
  const r = menu ? 76 : 49 + warmth * 19
  c.globalAlpha = 1 - night
  glow(c, x, y, 510, warm + '9c')
  glow(c, x, y, 190, '#fff0bdad')
  for (const radius of [1.32, 1.72, 2.25]) oval(c, '#ffe9a817', x, y, r * radius)
  oval(c, '#fffbe2', x, y, r)
  const moonX = w * 0.6
  const moonY = 480 - night * 285
  c.globalAlpha = night
  glow(c, moonX, moonY, 173, '#badfff59')
  oval(c, '#eaf5fb', moonX, moonY, 28)
  c.globalAlpha = 1

  // Long, torn wisps of cirrus. Drawn with tapering ends to avoid edges
  // where the wind wraps them back around the panorama.
  const wind = random(223)
  for (let i = 0; i < 20; i++) {
    const length = 65 + wind() * 290
    const a = wrap(wind() * (w + 2 * length) - travel * 0.012 - t * (1 + wind() * 3), w + 2 * length) - length
    const b = 115 + wind() * 330
    const h = 2 + wind() * 13
    c.fillStyle = light.sunlit
    c.globalAlpha = (0.045 + wind() * 0.15) * (1 - 0.69 * night)
    c.beginPath()
    c.moveTo(a - length * 0.6, b)
    for (let j = 0; j < 18; j++) {
      const u = j / 18
      c.lineTo(a + (u - 0.6) * length, b - h * Math.sin(u * Math.PI) * (wind() * 0.55 + 0.46) - u * 5)
    }
    c.lineTo(a + 0.6 * length, b - 3)
    c.lineTo(a + length * 0.085, b + h * 0.15)
    c.fill()
  }
  c.globalAlpha = 1
  balloons(c, w, t, travel, light.balloons)
  if (night < 1) birds(c, w, t, travel, light)
  return { x, y }
}

function birds(c: Ctx, w: number, t: number, travel: number, light: Light) {
  const cx = wrap(w * 0.19 + t * 9 - travel * 0.024 + 90, w + 180) - 90
  c.save()
  c.globalAlpha = (1 - light.night) * 0.68
  c.fillStyle = light.tree
  for (const [dx, dy, s] of [
    [-60, -8, 0.68],
    [-34, 3, 0.8],
    [-15, 15, 0.68],
    [10, 4, 1],
    [41, -15, 0.76],
  ]) {
    c.save()
    c.translate(cx + dx, 280 + dy + 6 * Math.sin(t * 0.8 + s * 5))
    c.scale(s, s)
    const wing = Math.sin(t * 3.2 + dx) * 3 - 3
    c.beginPath()
    c.moveTo(-12, wing)
    c.quadraticCurveTo(-3, wing - 1, 0, 0)
    c.quadraticCurveTo(4, wing - 2, 11, wing - 2)
    c.quadraticCurveTo(5, wing, 0, 2.4)
    c.quadraticCurveTo(-4, wing + 1, -12, wing)
    c.fill()
    c.restore()
  }
  c.restore()
}

// Compact silhouettes for the hundreds of trees in the valley. The forest
// height and density follow the same continuous ridgeline at the tile edges.
function woodland(span: number, layer: number) {
  const rand = random(4318 + layer * 243)
  const path = new Path2D()
  const ground = (x: number) => {
    const u = (x / span) * Math.PI * 2
    return (
      563 +
      layer * 64 -
      (72 - layer * 9) * Math.cos(u + 0.9 - 0.83 * layer) +
      32 * Math.sin(u * 2 + layer * 2.6) +
      10 * Math.cos(u * 4 - 0.5 * layer)
    )
  }
  path.moveTo(0, 1080)
  path.lineTo(0, ground(0))
  const step = 2 + layer * 2.4
  for (let x = step; x < span - step; x += step * (0.72 + 0.7 * rand())) {
    const y = ground(x)
    const h = (9 + layer * 25) * (0.23 + rand() ** 2) * (1 - 0.35 * Math.sin(x / 56))
    path.lineTo(x - step * 0.45, y)
    path.lineTo(x - step * 0.87, y - h * 0.27)
    path.lineTo(x - step * 0.35, y - h * 0.26)
    path.lineTo(x + (rand() - 0.5) * 2, y - h)
    path.lineTo(x + step * 0.5, y - h * 0.46)
    path.lineTo(x + step * 0.26, y - h * 0.49)
    path.lineTo(x + step * 0.6, y)
  }
  path.lineTo(span, ground(span))
  path.lineTo(span, 1080)
  path.closePath()
  return { path, ground }
}

// Tiny inhabited silhouettes give a sense of scale as the valley opens up.
function village(c: Ctx, x: number, ground: (x: number) => number, light: Light) {
  const rand = random(819)
  for (let i = 0; i < 8; i++) {
    const a = x + i * 22 + rand() * 10
    const y = ground(a) - 2
    const size = i === 3 ? 2 : 0.6 + rand() * 0.6
    c.save()
    c.translate(a, y)
    c.scale(size, size)
    c.fillStyle = light.forest
    c.fillRect(-10, -13, 20, 17)
    polygon(c, light.tree, -14, -12, -6, -21, 6, -21, 14, -12)
    polygon(c, light.shade, -14, -12, -6, -21, 6, -21, -1, -12)
    if (i === 3) {
      c.fillRect(8, -30, 6, 30)
      polygon(c, light.tree, 7, -30, 11, -45, 15, -30)
    }
    c.fillStyle = light.rim
    c.globalAlpha = 0.4 + 0.6 * light.night
    for (let j = 0; j < 3; j++) c.fillRect(j * 6 - 7, -9, 2, 3)
    if (light.night > 0) glow(c, 0, -7, 18, '#ffd6967a')
    c.restore()
  }
}

function tile(c: Ctx, width: number, span: number, offset: number, draw: () => void) {
  const left = -wrap(offset, span)
  c.save()
  c.translate(left, 0)
  draw()
  if (left + span < width) {
    c.translate(span - 0.55, 0)
    draw()
  }
  c.restore()
}

// Gondolas crossing the saddle behind the foreground pines.
function cableway(c: Ctx, width: number, t: number, light: Light) {
  const narrow = width < 980
  const length = Math.min(width * 0.52, 850)
  const start = width - length
  const height = (u: number) => 690 - (narrow ? 289 : 414) * u + 48 * u * (1 - u)
  c.save()
  c.translate(start, 0)
  c.strokeStyle = light.tree
  c.globalAlpha = 0.76
  c.lineWidth = 1.6
  c.beginPath()
  c.moveTo(0, height(0))
  c.quadraticCurveTo(length / 2, (height(0) + height(1)) / 2 + 24, length, height(1))
  c.stroke()
  for (let i = 0; i < 3; i++) {
    const u = wrap(0.69 + i * 0.4 - t * 0.009, 1.2)
    c.save()
    c.translate(u * length, height(u))
    c.scale(narrow ? 0.68 : 1, narrow ? 0.68 : 1)
    c.rotate(0.048 * Math.sin(t * 1.7 + i))
    c.beginPath()
    c.moveTo(-5, 2)
    c.lineTo(5, -2)
    c.moveTo(0, 0)
    c.lineTo(0, 14)
    c.stroke()
    c.fillStyle = light.tree
    c.beginPath()
    c.roundRect(-14, 13, 28, 22, 6)
    c.fill()
    c.fillStyle = '#ffb377'
    for (const x of [-10, 1]) c.fillRect(x, 17, 9, 8)
    c.restore()
  }
  c.restore()
}

export class Alps {
  private width = 0
  private ridges: ReturnType<typeof mountains>[] = []
  private woods: ReturnType<typeof woodland>[] = []

  draw(
    c: Ctx,
    w: number,
    h: number,
    travel: number,
    elevation: number,
    t: number,
    light: Light,
    menu: boolean,
  ) {
    const width = (w / h) * 1000
    const span = Math.max(width, 1080)
    if (span !== this.width) {
      this.width = span
      this.ridges = [0, 1, 2].map((i) => mountains(span, i))
      this.woods = [0, 1, 2].map((i) => woodland(span, i))
    }
    c.save()
    c.scale(h / 1000, h / 1000)
    const sun = sky(c, width, t, travel, light, menu)
    const center = (span - width) * 0.5
    for (const [i, ridge] of this.ridges.entries()) {
      const offset = center + travel * [0.012, 0.031, 0.066][i]
      tile(c, width, span, offset, () => {
        c.translate(0, -elevation * (i + 1) * 0.054)
        paintMountains(c, ridge, i, light)
        c.translate(0, elevation * (i + 1) * 0.054)
      })
    }

    // Scattered light falls across both the sky and the mountain silhouettes.
    c.globalAlpha = (1 - light.night) * (0.19 + 0.5 * light.warmth)
    glow(c, sun.x, sun.y + 44, 377, light.glow + 'cf')
    c.globalAlpha = 1
    c.fillStyle = gradient(c, 396, 693, light.horizon + '00', light.horizon + '91')
    c.fillRect(0, 396, width, 310)
    if (menu) cableway(c, width, t, light)
    const base = [mix(light.ridge, light.horizon, 0.24), light.foothill, light.forest]
    for (const [i, woods] of this.woods.entries()) {
      const offset = center + travel * [0.097, 0.17, 0.285][i]
      const shift = -elevation * (0.2 + i * 0.12)
      tile(c, width, span, offset, () => {
        c.translate(0, shift)
        if (i === 1) village(c, span * 0.79, woods.ground, light)
        c.fillStyle = gradient(c, 495 + i * 62, 745 + i * 62, base[i], mix(base[i], light.horizon, 0.47))
        c.fill(woods.path)
        c.translate(0, -shift)
      })
    }
    c.restore()
  }
}

export function flurries(c: Ctx, w: number, h: number, t: number, travel: number) {
  const rand = random(183)
  c.save()
  c.fillStyle = '#fff9ec'
  for (let i = 0; i < 84; i++) {
    const depth = 0.18 + rand() ** 2
    const x = wrap(rand() * w - t * 13 * depth - travel * depth * 0.38 + Math.sin(t * 0.69 + i) * 7, w)
    const y = (rand() * h + t * (3 + depth * 17)) % h
    c.globalAlpha = 0.25 + 0.43 * rand()
    c.beginPath()
    c.arc(x, y, Math.max(0.42, depth * 1.43), 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}
