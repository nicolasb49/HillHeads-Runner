import { PX_PER_METER } from '../game/physics'
import { type Ctx, box, gradient, line, oval, polygon, random, sparkle } from './shapes'
import { daylight, regionLength, regions, transition, type Light, mix } from './light'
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
  const narrow = w < 960
  const g = c.createLinearGradient(0, 0, 0, 680)
  g.addColorStop(0, zenith)
  g.addColorStop(0.29, mix(zenith, sky, menu ? 0.27 : 0.42))
  g.addColorStop(0.66, sky)
  g.addColorStop(1, horizon)
  c.fillStyle = g
  c.fillRect(0, 0, w, 1000)
  aurora(c, w, t, night)
  const rand = random(3787)
  const stars = Math.max(night, menu ? 0.85 : warmth * 0.76)
  if (stars > 0) {
    for (let i = 0; i < 164; i++) {
      const x = rand() * w,
        y = rand() * (320 + 220 * night)
      c.globalAlpha = stars * (0.63 + 0.36 * Math.sin(t * 0.87 + i)) * (1 - y / (320 + 290 * night))
      oval(c, '#f3f6ff', x, y, 0.4 + rand() ** 3 * 1.3)
      if (i % 23 === 0) sparkle(c, x, y, 4.2)
    }
  }
  const x = w * (menu ? (narrow ? 0.72 : 0.686) : 0.55 + 0.052 * Math.cos(travel / 4900))
  const y = menu ? (narrow ? 398 : 332) : 268 + warmth * 115 + night * 260
  const r = menu ? (narrow ? 64 : 102) : 42 + warmth * 21
  c.globalAlpha = 1 - night
  glow(c, x, y, 635, warm + 'bf')
  glow(c, x, y, 348, '#ffb460bf')
  glow(c, x, y, 180, '#ffed99cd')
  if (warmth) {
    c.save()
    c.globalAlpha *= warmth
    for (const scale of [1.32, 1.75, 2.45]) oval(c, '#fff3cf12', x, y, scale * r)
    c.restore()
  }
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
    c.globalAlpha = (0.04 + wind() * 0.16) * (1 - 0.69 * night)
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

// A pair of cabins crosses the pass behind the riding line. Space
// neighbouring spans far enough apart for quiet stretches between them.
function tramway(c: Ctx, width: number, travel: number, t: number, light: Light) {
  const offset = travel * 0.21
  const gap = 4300
  const length = 1760
  const x = 1830 - wrap(offset + 130, gap) + 130
  const cable = (u: number) => 660 - 340 * u + 67 * Math.sin(Math.PI * u)
  const ink = light.foothill
  for (let start = x; start < width; start += gap) {
    if (start + length < 0) continue
    c.save()
    c.translate(start, 0)
    c.globalAlpha = 0.68
    c.strokeStyle = ink
    c.lineWidth = 2
    c.beginPath()
    for (let i = 0; i <= 56; i++) c.lineTo((length * i) / 56, cable(i / 56))
    c.stroke()
    for (const u of [0, 0.62, 1]) {
      const px = u * length
      const py = cable(u)
      polygon(c, ink, px - 3, py, px + 3, py, px + 12, 1000, px - 12, 1000)
      line(c, ink, 5, px - 14, py + 4, px + 14, py - 4)
    }
    for (let i = 0; i < 4; i++) {
      const u = wrap(t * 0.024 + i * 0.25, 1)
      c.save()
      c.translate(u * length, cable(u))
      c.rotate(0.048 * Math.sin(t * 1.98 + i))
      line(c, ink, 3, 0, 0, -6, 12, 0, 19)
      box(c, ink, -21, 17, 42, 30, 8)
      for (let j = -1; j <= 1; j++)
        box(c, mix(light.sunlit, '#ffc364', light.night), -5 + j * 12, 21, 10, 13, 2)
      line(c, light.rim, 2, -15, 17, 15, 17)
      if (light.night) glow(c, 0, 27, 38, '#ffba6f5c')
      c.restore()
    }
    c.restore()
  }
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
    c.globalAlpha = (1 - light.night) * (0.11 + 0.2 * light.warmth)
    glow(c, sun.x, sun.y + 44, 377, light.glow + 'cf')
    c.globalAlpha = 1
    c.fillStyle = gradient(c, 396, 693, light.horizon + '00', light.horizon + '76')
    c.fillRect(0, 396, width, 310)
    inversion(c, width, travel, t, light)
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
      tramway(c, width, travel, t, light)
      // The light carries down through the valley. Keep the distant pines
      // lower in contrast than the silhouette of the board and its landing.
      c.globalAlpha = 0.35 - 0.2 * light.night
      c.fillStyle = gradient(c, 360, 960, light.horizon + '00', light.horizon + 'b8', light.rock + '34')
      c.fillRect(0, 360, width, 610)
      c.globalAlpha = light.warmth * 0.38
      glow(c, sun.x, sun.y + 110, 475, '#fff0beac')
    }
    c.restore()
  }
}

export function flurries(c: Ctx, w: number, h: number, t: number, travel: number, rush = 0) {
  const rand = random(183)
  c.save()
  c.fillStyle = '#fff9ec'
  for (let i = 0; i < 84; i++) {
    const depth = 0.18 + rand() ** 2
    const x = wrap(rand() * w - t * 13 * depth - travel * depth * 0.38 + Math.sin(t * 0.69 + i) * 7, w)
    const y = (rand() * h + t * (3 + depth * 17)) % h
    c.globalAlpha = 0.25 + 0.43 * rand()
    c.beginPath()
    const size = Math.max(0.42, depth * 1.43)
    // Taper the flakes into streaks at the edges of the frame. Leave
    // the rider and the oncoming section clear.
    const streak = rush * depth ** 2 * Math.max(0, Math.abs(y / h - 0.5) - 0.18)
    c.globalAlpha *= 1 - rush * 0.32
    c.ellipse(x, y, size + 72 * streak, size * (1 - rush * 0.48), -0.035, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}
