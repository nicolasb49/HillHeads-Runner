import { gradient, oval, polygon, random, line, type Ctx } from './shapes'
import type { Light } from './light'

// A folded band of thin, translucent curtains along the northern horizon.
export function aurora(c: Ctx, w: number, t: number, strength: number) {
  if (strength <= 0) return
  c.save()
  c.globalAlpha = strength
  for (let layer = 0; layer < 2; layer++) {
    const path = new Path2D()
    const base = (x: number) =>
      235 + layer * 52 + Math.sin(x / 260 + t * 0.23 + layer) * 52 + Math.sin(x / 105 - t * 0.34) * 17
    for (let x = 0; x <= w + 6; x += 6) path.lineTo(x, base(x))
    for (let x = Math.ceil(w / 6) * 6; x >= 0; x -= 6)
      path.lineTo(x, base(x) - 175 - 32 * Math.cos(t * 0.31 + x / 150))
    c.fillStyle = gradient(
      c,
      10,
      360,
      '#56eeb800',
      '#68efda20',
      layer ? '#9c8bff51' : '#62ffc262',
      '#50ffb900',
    )
    c.fill(path)
  }
  c.restore()
}

export function balloons(c: Ctx, w: number, t: number, travel: number, strength: number) {
  if (strength <= 0) return
  c.save()
  c.globalAlpha = strength
  for (const [u, y, s] of [
    [0.45, 220, 0.76],
    [0.83, 290, 0.45],
    [0.16, 195, 0.34],
  ]) {
    const x = ((w * u + travel * 0.024 + t * 3) % (w + 160)) - 80
    c.save()
    c.translate(x, y + 12 * Math.sin(t * 0.55 + u * 8))
    c.scale(s, s)
    for (const dir of [-1, 1]) line(c, '#49324c', 2, dir * 14, 31, dir * 7, 60)
    c.fillStyle = '#56394b'
    c.fillRect(-8, 56, 16, 10)
    for (const [width, color] of [
      [46, '#bb5550'],
      [31, '#ffcb83'],
      [14, '#dc644d'],
    ] as const) {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(0, -47)
      c.bezierCurveTo(width * 1.35, -47, width * 1.26, 12, width * 0.27, 43)
      c.lineTo(-width * 0.27, 43)
      c.bezierCurveTo(-width * 1.26, 12, -width * 1.35, -47, 0, -47)
      c.fill()
    }
    c.restore()
  }
  c.restore()
}

export function serac(c: Ctx, x: number, y: number, h: number, l: Light) {
  polygon(c, l.rock, x - h * 0.24, y, x - h * 0.2, y - h * 0.78, x + h * 0.12, y - h, x + h * 0.33, y)
  polygon(c, l.distant, x - h * 0.24, y, x - h * 0.2, y - h * 0.78, x, y - h * 0.69, x + h * 0.08, y)
  polygon(c, l.sunlit, x - h * 0.2, y - h * 0.78, x + h * 0.12, y - h, x, y - h * 0.69)
  polygon(c, l.ridge, x, y - h * 0.69, x + h * 0.12, y - h, x + h * 0.08, y)
}

// Screen-space snow front. Its leading edge follows the actual rider, even
// during a high jump. Bonus time moves it back up the slope.
export function avalanche(c: Ctx, w: number, h: number, x: number, y: number, t: number, pressure: number) {
  if (pressure <= 0) return
  const size = Math.min(w * 0.24, h * 0.32)
  const edge = (x + size * 0.6) * pressure - size * 0.6
  const rand = random(5381)
  c.save()
  const intensity = Math.min(1, pressure * 5)
  c.globalAlpha = intensity
  const mist = c.createLinearGradient(0, 0, Math.max(1, edge + size * 0.65), 0)
  mist.addColorStop(0, '#e1f4ff96')
  mist.addColorStop(1, '#e1f4ff00')
  c.fillStyle = mist
  c.fillRect(0, 0, w, h)
  // Each puff rolls forward and rises, fading on both ends of its cycle.
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 20; i++) {
      const phase = (t * (0.48 + rand() * 0.16) + rand()) % 1
      const dy = (rand() * 1.8 - 0.86 - phase * 0.48) * size
      const r = size * (0.24 + rand() * 0.36) * (1 + phase * 0.28)
      const cx = edge - r + size * (0.32 * phase - 0.23 * row - 0.2) - Math.abs(dy) * 0.8
      const cy = y + dy
      if (cx + r < 0) continue
      const snow = c.createRadialGradient(cx + r * 0.2, cy - r * 0.28, 0, cx, cy, r)
      snow.addColorStop(0, '#f8fdff')
      snow.addColorStop(0.72, '#daebf9')
      snow.addColorStop(1, '#98b7d800')
      c.globalAlpha = intensity * Math.sin(phase * Math.PI)
      c.fillStyle = snow
      c.fillRect(cx - r, cy - r, r * 2, r * 2)
    }
  }
  for (let i = 0; i < 95; i++) {
    const phase = (rand() + t * (0.9 + rand())) % 1
    const dy = (rand() - 0.6) * size * 2.3
    c.globalAlpha = (1 - phase) * intensity
    oval(
      c,
      '#fff',
      edge + phase * size * 0.62 - Math.abs(dy) * 0.75,
      y + dy - size * 0.32 * Math.sin(phase * Math.PI),
      rand() * size * 0.024 + 1,
    )
  }
  c.restore()
}
