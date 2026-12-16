import { type Ctx, gradient, oval, polygon, random } from './shapes'
import { fir } from './forest'
import { drawRider, type RiderStyle } from './rider'
import { titleLight as light } from './light'

export type Outfit = { skin?: string; boardColor?: string; style: RiderStyle; face?: HTMLImageElement }

// A fixed overlook on the first ridge. Only wind-driven details move here.
export function drawMenu(c: Ctx, w: number, h: number, t: number, outfit: Outfit) {
  const narrow = w / h < 0.96
  const size = Math.min(h * 0.177, w * 0.245)
  const x = w * (narrow ? 0.285 : 0.246)
  const edge = (px: number) => {
    const u = px / w
    return (
      h *
      (narrow
        ? 0.565 + 0.116 * u - 0.019 * Math.cos(u * 5.2)
        : 0.575 + 0.214 * u - 0.044 * Math.cos(u * 5.5) + 0.012 * Math.sin(u * 12))
    )
  }
  const y = edge(x)
  const angle = Math.atan((edge(x + size * 0.32) - edge(x - size * 0.32)) / (size * 0.64))
  const rand = random(630)
  const treeScale = Math.min(h, w * 0.86)
  const groups = [
    [-0.021, 0.5],
    [0.02, 0.34],
    [0.048, 0.24],
    [0.062, 0.39],
    [0.083, 0.21],
    [0.108, 0.15],
    [0.86, 0.11],
    [0.89, 0.156],
    [0.92, 0.26],
    [0.954, 0.17],
    [0.966, 0.39],
    [0.999, 0.48],
  ]
  for (const [q, s] of groups) {
    const u = q * w
    fir(c, u, edge(u) + 8, s * treeScale, Math.floor(rand() * 100), light.tree, '#383158')
  }

  c.save()
  const slope = new Path2D()
  slope.moveTo(0, h)
  for (let i = 0; i <= w + 4; i += 4) slope.lineTo(i, edge(i))
  slope.lineTo(w + 4, h)
  slope.closePath()
  c.clip(slope)
  c.fillStyle = gradient(c, h * 0.56, h, light.snow, light.shade, light.deep)
  c.fillRect(0, 0, w, h)
  // Late light on the cornice and long cool shadows on the leeward side.
  for (const [depth, fill] of [
    [0.08, '#d7bcc03b'],
    [0.037, '#ffe2c83f'],
    [0.009, '#ffe0bfbb'],
  ] as const) {
    c.beginPath()
    c.moveTo(0, 0)
    for (let i = 0; i <= w + 5; i += 5) {
      const d = depth * h * (0.63 + 0.28 * Math.sin((i / w) * 24) + 0.32 * Math.cos((i / w) * 9))
      c.lineTo(i, edge(i) + d)
    }
    c.lineTo(w + 5, 0)
    c.fillStyle = fill
    c.fill()
  }

  for (const [q, s] of groups) {
    const u = q * w
    const l = treeScale * s
    polygon(
      c,
      '#31466663',
      u - l * 0.032,
      edge(u),
      u + l * 0.032,
      edge(u),
      u - l * 1.22,
      edge(u) + l * 0.56,
      u - l * 1.46,
      edge(u) + l * 0.6,
    )
  }
  // The cut left by the board curves in from behind the trees.
  c.beginPath()
  c.moveTo(-2, edge(0) + h * 0.066)
  c.bezierCurveTo(x * 0.55, y + h * 0.043, x * 0.56, y - size * 0.15, x, y)
  c.lineWidth = size * 0.016
  c.strokeStyle = '#637896aa'
  c.stroke()
  c.translate(0, size * 0.014)
  c.strokeStyle = '#fbf2da8a'
  c.stroke()
  c.restore()

  c.save()
  c.translate(x, y)
  c.rotate(angle)
  oval(c, '#2b3c5973', -size * 0.14, 2, size * 0.62, size * 0.028)
  for (let i = 0; i < 105; i++) {
    const u = (rand() + t * 0.21) % 1
    const spray = Math.sin(Math.PI * u) * rand()
    c.globalAlpha = 0.6 * (1 - u)
    oval(c, light.rim, -size * (0.38 + u * 0.87), -spray * size * 0.13, size * 0.014, size * 0.005)
  }
  c.globalAlpha = 1
  drawRider(c, { size, time: t, angle, air: 0, speed: 0.46, crouch: 0.14, ...outfit })
  c.restore()
}
