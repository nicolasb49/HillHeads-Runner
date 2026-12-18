import { PX_PER_METER } from '../game/physics'
import { type Ctx, gradient, oval, polygon, random } from '../../art/shapes'
import { daylight, regionLength, regions, transition, type Light, mix } from './light'
import { aurora, balloons } from '../../art/weather'
import { mountains, paintMountains } from '../../art/mountains'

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
  const narrow = w < 960
  const g = c.createLinearGradient(0, 0, 0, 680)
  g.addColorStop(0, zenith)
  g.addColorStop(0.28, mix(zenith, sky, 0.68))
  g.addColorStop(0.63, sky)
  g.addColorStop(1, horizon)
  c.fillStyle = g
  c.fillRect(0, 0, w, 1000)
  aurora(c, w, t, night)
  const rand = random(3787)
  if (night > 0) {
    for (let i = 0; i < 180; i++) {
      const x = rand() * w,
        y = rand() * 540
      c.globalAlpha = night * (0.66 + 0.3 * Math.sin(t * 0.87 + i)) * (1 - y / 610)
      oval(c, '#f3f6ff', x, y, 0.4 + rand() ** 3 * 1.6)
    }
  }
  const x = w * (menu ? (narrow ? 0.72 : 0.686) : 0.55 + 0.052 * Math.cos(travel / 4900))
  const y = menu ? (narrow ? 399 : 300) : 268 + warmth * 115 + night * 260
  const r = menu ? (narrow ? 60 : 92) : 36 + warmth * 19
  c.globalAlpha = 1 - night
  glow(c, x, y, 560, warm + 'ae')
  glow(c, x, y, 340, '#fff3ce97')
  glow(c, x, y, 225, '#ffe7a9cd')
  const disk = c.createLinearGradient(x, y - r, x, y + r)
  disk.addColorStop(0, '#ffffed')
  disk.addColorStop(1, '#fffae2')
  oval(c, disk, x, y, r)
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
    const length = 90 + wind() * 435
    const a = wrap(wind() * (w + 2 * length) - travel * 0.012 - t * (1 + wind() * 3), w + 2 * length) - length
    const b = 148 + wind() * 360
    const h = 2 + wind() * 13
    c.fillStyle = light.sunlit
    c.globalAlpha = (0.06 + wind() * 0.21) * (1 - 0.69 * night)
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
  if (night < 1) birds(c, w, t, travel, light, menu)
  return { x, y }
}

function birds(c: Ctx, w: number, t: number, travel: number, light: Light, menu: boolean) {
  const cx = wrap(w * (menu ? 0.54 : 0.41) + t * 9 - travel * 0.024 + 90, w + 180) - 90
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
    c.translate(cx + dx, (menu ? (w < 960 ? 370 : 214) : 282) + dy + 6 * Math.sin(t * 0.8 + s * 5))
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
      634 +
      layer * 58 -
      (90 - layer * 8) * Math.cos(u + 0.9 - 0.83 * layer) +
      32 * Math.sin(u * 2 + layer * 2.6) +
      10 * Math.cos(u * 4 - 0.5 * layer)
    )
  }
  path.moveTo(0, 1080)
  path.lineTo(0, ground(0))
  const step = 2 + layer * 2.4
  for (let x = step; x < span - step; x += step * (0.72 + 0.7 * rand())) {
    const y = ground(x)
    const h = (15 + layer * 26) * (0.23 + rand() ** 2) * (1 - 0.35 * Math.sin(x / 56))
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

// Low veils of inversion cloud wind in front of the rock but behind the firs.
function inversion(c: Ctx, w: number, x: number, t: number, l: Light) {
  const r = random(9715)
  for (let i = 0; i < 23; i++) {
    const length = 150 + r() * 470
    const left = wrap(r() * (w + length) - x * 0.074 + t * (1 + r() * 3), w + length) - length
    const y = 491 + r() * 227
    const h = r() * 18 + 4
    c.fillStyle = l.horizon
    c.globalAlpha = 0.07 + r() * 0.21
    c.beginPath()
    c.moveTo(left, y)
    c.bezierCurveTo(
      left + length * 0.31,
      y - h * 1.25,
      left + length * 0.34,
      y + h * 0.32,
      left + length,
      y - h * 0.5,
    )
    c.quadraticCurveTo(left + length * 0.5, y + h, left, y)
    c.fill()
  }
  c.globalAlpha = 1
}

// Keep just the two neighbouring palettes during a crossfade. Rasterise detailed
// crags once, then slide the same transparent tile through both wrap positions.
class LandscapeTile {
  private surface = document.createElement('canvas')
  private key = ''
  paint(span: number, top: number, palette: string, draw: (ctx: Ctx) => void) {
    const key = span + '-' + palette
    if (key !== this.key) {
      this.key = key
      const w = Math.min(2550, Math.ceil(span)),
        h = 1050 - top
      if (this.surface.width !== w || this.surface.height !== h) {
        this.surface.width = w
        this.surface.height = h
      }
      const brush = this.surface.getContext('2d')!
      brush.setTransform(1, 0, 0, 1, 0, 0)
      brush.clearRect(0, 0, w, h)
      brush.setTransform(w / span, 0, 0, 1, 0, -top)
      draw(brush)
    }
    return this.surface
  }
}

export class Alps {
  private layers = Array.from({ length: 2 }, () => Array.from({ length: 6 }, () => new LandscapeTile()))
  private palettes = regions.map((_, i) => daylight(i * regionLength))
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
    const phase = transition(travel / PX_PER_METER)
    const layer = (
      index: number,
      offset: number,
      shift: number,
      top: number,
      draw: (ctx: Ctx, l: Light) => void,
    ) => {
      const paint = (sector: number, opacity: number) => {
        const palette = menu ? light : this.palettes[sector]
        const texture = this.layers[sector % 2][index].paint(span, top, palette.zenith, (brush) =>
          draw(brush, palette),
        )
        tile(c, width, span, offset, () => {
          c.globalAlpha = opacity
          c.drawImage(texture, 0, top + shift, span, texture.height)
        })
      }
      paint(phase.i, 1)
      if (phase.blend > 0) paint(phase.j, phase.blend)
    }
    for (const [i, ridge] of this.ridges.entries()) {
      const offset = (menu ? 0 : center) + travel * [0.014, 0.036, 0.078][i]
      const shift = (menu && width < 960 ? 64 : 0) - elevation * (i + 1) * 0.054
      layer(i, offset, shift, [296, 258, 125][i], (brush, palette) =>
        paintMountains(brush, ridge, i, palette),
      )
    }

    // Scattered light falls across both the sky and the mountain silhouettes.
    c.globalAlpha = (1 - light.night) * (0.22 + 0.38 * light.warmth)
    glow(c, sun.x, sun.y + 44, 377, light.glow + 'cf')
    c.globalAlpha = 1
    c.fillStyle = gradient(c, 396, 693, light.horizon + '00', light.horizon + '91')
    c.fillRect(0, 396, width, 310)
    inversion(c, width, travel, t, light)
    if (menu || light.ice > 0) cableway(c, width, t, light, menu ? 0.65 : light.ice * 0.56)
    for (const [i, woods] of this.woods.entries()) {
      const offset = center + travel * [0.097, 0.17, 0.25][i]
      const shift = -elevation * (0.14 + i * 0.07)
      layer(i + 3, offset, shift, 400, (brush, palette) => {
        const base = [mix(palette.ridge, palette.horizon, 0.24), palette.foothill, palette.forest][i]
        if (i === 1) village(brush, span * 0.88, woods.ground, palette)
        brush.fillStyle = gradient(brush, 500 + i * 62, 800 + i * 62, base, mix(base, palette.horizon, 0.61))
        brush.fill(woods.path)
      })
    }
    if (!menu) {
      // The light carries down through the valley. Keep the distant pines
      // lower in contrast than the silhouette of the board and its landing.
      c.globalAlpha = 0.54 - 0.23 * light.night
      c.fillStyle = gradient(c, 360, 960, light.horizon + '00', light.horizon + 'b8', light.rock + '34')
      c.fillRect(0, 360, width, 610)
      c.globalAlpha = light.warmth * 0.72
      glow(c, sun.x, sun.y + 110, 475, '#fff0beac')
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

function cableway(c: Ctx, width: number, t: number, light: Light, opacity: number) {
  const narrow = width < 980
  const length = Math.min(width * (narrow ? 0.32 : 0.45), 850)
  const start = width - length
  const height = (u: number) => 810 - (narrow ? 339 : 514) * u + 48 * u * (1 - u)
  c.save()
  c.translate(start, 0)
  c.strokeStyle = light.tree
  c.globalAlpha = opacity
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
