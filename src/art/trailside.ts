import { type Ctx, line, oval, polygon, sparkle } from './shapes'
import type { Obstacle } from '../game/course'
import type { RunPhysics } from '../game/physics'
import type { Light } from './light'

const coral = '#ea5439',
  gold = '#ffc35e',
  teal = '#49c9bf'
const flags = [coral, gold, '#e4f0dc', teal, '#c24f3e']

export function highline(c: Ctx, p: RunPhysics, l: Light, t: number) {
  const a = p.railStart,
    b = p.railEnd
  for (const x of [a, b]) {
    const y = p.railY(x)
    line(c, l.tree, 10, x, y - 58, x, p.terrain.sample(x).y + 6)
    line(c, l.tree, 6, x, y + 58, x + (x === a ? 55 : -55), p.railY(x + (x === a ? 55 : -55)))
    line(c, coral, 11, x, y - 20, x, y - 7)
    polygon(
      c,
      coral,
      x,
      y - 60,
      x - 58,
      y - 55 + Math.sin(t * 4) * 6,
      x - 33,
      y - 46,
      x - 47,
      y - 39,
      x,
      y - 35,
    )
    oval(c, gold, x, y - 59, 6)
  }
  line(c, l.tree, 8, a, p.railY(a) + 3, b, p.railY(b) + 3)
  line(c, l.rim, 2.4, a, p.railY(a), b, p.railY(b))
  const cord = (x: number) => p.railY(x) + 12 + 42 * Math.sin((Math.PI * (x - a)) / (b - a))
  for (let i = 0; i < 32; i++) {
    const x = a + i * 30
    line(c, l.tree, 2, x, cord(x), x + 30, cord(x + 30))
    const tilt = 9 * Math.sin(x * 5 + t * 4)
    polygon(c, flags[i % 5], x, cord(x), x + 24, cord(x + 24), x + 5 + tilt, cord(x) + 26)
  }
}

function bell(c: Ctx, t: number) {
  const halo = c.createRadialGradient(0, 0, 20, 0, 0, 91)
  halo.addColorStop(0, '#ffb34388')
  halo.addColorStop(1, '#ffb34300')
  oval(c, halo, 0, 0, 91)
  c.rotate(0.14 * Math.sin(t * 3))
  c.strokeStyle = '#fffbda'
  c.lineWidth = 2.8
  c.beginPath()
  c.arc(0, 0, 54, 0.4, 5.9)
  c.stroke()
  oval(c, '#ffe5a0', 0, -32, 7)
  oval(c, '#793829', 0, 20, 8)
  c.beginPath()
  c.moveTo(-29, 17)
  c.bezierCurveTo(-14, 6, -29, -29, 0, -29)
  c.bezierCurveTo(29, -29, 14, 6, 29, 17)
  c.closePath()
  c.fillStyle = '#ffb31e'
  c.fill()
  c.lineWidth = 3
  c.strokeStyle = '#984329'
  c.stroke()
  line(c, '#fff2b7', 5, -20, 11, 20, 11)
  line(c, '#fff2b7', 5, -12, 1, -10, -14, -6, -19)
  sparkle(c, 49, 21, 9 + 4 * Math.sin(t * 5))
}

export function obstacle(c: Ctx, item: Obstacle, p: RunPhysics, l: Light, t: number) {
  if (item.result === 'smash') return
  const { x, y, kind, height } = item
  c.save()
  c.translate(x, y)
  if (kind === 'bell') {
    if (!item.result) {
      c.translate(0, -height)
      c.scale(0.77, 0.77)
      bell(c, t)
    }
  } else if (kind === 'ice') {
    for (let dx = -150; dx < 150; dx += 12) {
      const from = p.terrain.sample(x + dx).y - y
      const to = p.terrain.sample(x + dx + 12).y - y
      line(c, '#59e8f4', 12, dx, from + 4, dx + 12, to + 4)
      line(c, '#248cb9', 4, dx, from + 9, dx + 12, to + 9)
      if (dx % 60 === -6 || dx % 60 === 6) sparkle(c, dx, from - 10, 7 + 5 * Math.sin(t * 4 + dx))
    }
  } else if (kind === 'gate') {
    for (const dx of [-51, 51]) {
      line(c, l.tree, 8, dx, -height, dx, p.terrain.sample(x + dx).y - y + 3)
      line(c, coral, 9, dx, -78, dx, -56)
    }
    polygon(c, l.tree, -65, -118, 65, -118, 60, -78, -60, -78)
    line(c, teal, 6, -62, -116, 62, -116)
    for (const dx of [-30, 0, 30]) line(c, '#fffde3', 5, dx - 9, -101, dx, -92, dx + 9, -101)
  } else {
    c.rotate(item.angle)
    oval(c, l.tree + '44', 0, 2, 63, 7)
    if (kind === 'stone') {
      polygon(c, l.tree, -56, 2, -44, -32, -13, -55, 19, -49, 48, -27, 53, 4)
      polygon(c, l.foothill, -13, -55, 19, -49, 48, -27, 53, 4, 12, 2)
      polygon(c, l.rim, -47, -30, -16, -57, 19, -52, 44, -30, 20, -38, 3, -30, -12, -40)
    } else if (kind === 'logs') {
      for (const [dx, dy] of [
        [-36, -12],
        [-7, -12],
        [21, -12],
        [-21, -35],
        [8, -35],
      ]) {
        oval(c, '#392c33', dx, dy, 16)
        oval(c, '#cc7641', dx, dy, 12)
        oval(c, '#f9b772', dx, dy, 8)
        oval(c, '#a6583c', dx, dy, 4)
      }
      line(c, l.rim, 8, -28, -48, 14, -48, 26, -43)
    } else {
      polygon(c, l.tree, -116, 2, 5, -36, 10, 6)
      line(c, coral, 7, -112, 0, 7, -37)
      for (let j = 0; j < 3; j++)
        line(c, gold, 4, -42 + 15 * j, -9 - 5 * j, -36 + 15 * j, -5 - 5 * j, -39 + 15 * j, -1 - 5 * j)
    }
  }
  c.restore()
}

// An optional upper line. The bright centre stays open so the board and
// rotation cue are readable when they pass through the same screen space.
export function trickRing(c: Ctx, x: number, y: number, t: number, alpha: number, burst = 0) {
  c.save()
  c.translate(x, y)
  c.globalAlpha = alpha
  const bloom = c.createRadialGradient(0, 0, 20, 0, 0, 178)
  bloom.addColorStop(0, '#8effed08')
  bloom.addColorStop(0.65, '#8effed6a')
  bloom.addColorStop(1, '#8effed00')
  oval(c, bloom, 0, 0, 178)
  const width = 77 + Math.sin(t * 2.7) * 5 + burst * 135
  const height = 116 + burst * 128
  c.lineCap = 'round'
  for (const [color, weight] of [
    ['#19537566', 14],
    ['#76fff5', 9],
    ['#f5fff0', 4],
  ] as const) {
    c.strokeStyle = color
    c.lineWidth = weight
    c.beginPath()
    c.ellipse(0, 0, width, height, -0.16, 0, 2 * Math.PI)
    c.stroke()
  }
  for (let i = 0; i < (burst ? 18 : 4); i++) {
    const a = i * Math.PI * 0.5 + t * 1.7 + i * burst
    const radius = 1 + burst * (i % 4) * 0.25
    sparkle(c, Math.cos(a) * width * radius, Math.sin(a) * height * radius, 8 + Math.sin(t * 4 + i) * 4)
  }
  if (!burst) {
    for (const dx of [-11, 11]) {
      line(c, '#19537580', 11, dx - 6, -16, dx + 8, 0, dx - 6, 16)
      line(c, '#efffff', 6, dx - 6, -16, dx + 8, 0, dx - 6, 16)
    }
  }
  c.restore()
}
