import { type Ctx, gradient, line, oval, polygon, random, sparkle } from './shapes'
import { pine } from './alps'
import { drawRider, type RiderStyle } from './rider'

export type Outfit = { style: RiderStyle; face?: HTMLImageElement }

// Lay out independent glyphs along an arc. Multiple passes give the lettering a
// single continuous border, a dark extrusion and a colored front bevel.
export function paintLogo(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d')!
  const navy = '#102847'
  c.lineJoin = 'round'
  c.clearRect(0, 0, canvas.width, canvas.height)
  c.save()
  c.translate(800, 248)
  c.rotate(-0.061)
  c.transform(1, 0, -0.085, 1, 0, 0)
  c.font = '280px "Lilita One"'
  c.textAlign = 'center'
  const letters = [...'HILLHEADS'].map((char, i) => {
    const scale = [1.18, 1.03, 1.01, 1, 1.15, 1.02, 1.04, 1.05, 1.09][i]
    const w = c.measureText(char).width * scale
    return { char, scale, w, tilt: [-0.075, -0.036, -0.02, -0.029, 0.014, 0.025, -0.03, 0.053, 0.08][i] }
  })
  const width = letters.reduce((sum, g) => sum + g.w, 0)
  c.scale(1400 / width, 1.12)
  const draw = (y: number, stroke: number, color?: string) => {
    let x = -width / 2
    letters.forEach(({ char, w, scale, tilt }, i) => {
      c.save()
      c.translate(x + w / 2, 76 + 35 * ((x + w / 2) / (width / 2)) ** 2 + y)
      c.rotate(tilt)
      c.scale(scale, scale)
      if (stroke) {
        c.strokeStyle = color!
        c.lineWidth = stroke
        c.strokeText(char, 0, 0)
      } else {
        c.fillStyle =
          color ||
          (i < 4
            ? gradient(c, -96, 0, '#ffffff', '#ebfdff', '#bde8ff')
            : gradient(c, -152, 0, '#fff582', '#ffda43', '#ffaf16'))
        c.fillText(char, 0, 0)
      }
      c.restore()
      x += w
    })
  }
  draw(17, 45, '#f3fdff')
  draw(0, 45, '#f3fdff')
  draw(17, 32, navy)
  draw(0, 32, navy)
  draw(9, 0, '#ef6a1a')
  draw(0, 11, navy)
  draw(0, 0)
  c.restore()
  // Snow caps with icicles
  function snow(x: number, y: number, width: number, tilt: number) {
    c.save()
    c.translate(x, y)
    c.rotate(tilt)
    c.scale(width / 200, width / 200)
    const cap = new Path2D(
      'M0 23 Q-5 3 21 3 Q34 -13 67 -8 Q87 -16 114 -10 Q149 -19 172 -4 Q204 -4 200 17 Q199 39 180 34 Q167 28 158 34 L155 49 Q150 67 140 51 L138 38 Q135 26 111 33 Q99 36 90 31 Q66 27 60 41 Q51 54 41 41 Q34 29 22 36 Q-1 48 0 23Z',
    )
    c.lineWidth = 12
    c.strokeStyle = navy
    c.stroke(cap)
    c.fillStyle = '#bae8ff'
    c.fill(cap)
    c.clip(cap)
    oval(c, 'white', 100, 1, 145, 26)
    c.restore()
  }
  snow(84, 122, 198, -0.13)
  snow(668, 52, 170, -0.062)
  snow(1398, 57, 102, 0.02)
  sparkle(c, 48, 294, 32)
  sparkle(c, 1530, 94, 34)
  sparkle(c, 1568, 158, 17)
  sparkle(c, 481, 40, 20)
}

export function marker(c: Ctx, x: number, y: number, size: number, flip = 1) {
  c.save()
  c.translate(x, y)
  c.scale((size * flip) / 100, size / 100)
  c.rotate(0.083)
  line(c, '#204564', 5, 0, 0, 0, -98)
  line(c, '#f4fcff', 3, 0, -70, 0, -90)
  polygon(c, '#d32f3f', 0, -93, 57, -84, 0, -58)
  polygon(c, '#ff553b', 0, -94, 56, -84, 0, -68)
  line(c, '#ffeaca', 4, 13, -89, 13, -69)
  oval(c, '#ff6144', 0, -100, 4)
  c.restore()
}

export function drawMenu(c: Ctx, w: number, h: number, t: number, outfit: Outfit) {
  const narrow = w / h < 0.96
  const x = w * (narrow ? 0.472 : 0.214)
  const size = narrow ? Math.min(h * 0.231, w * 0.48) : Math.min(h * 0.34, w * 0.218)
  const y = h * (narrow ? 0.84 : 0.724)
  const curve = (i: number) => {
    const q = i / w
    if (narrow) return h * (0.826 + 0.047 * Math.sin((q - 0.26) * 5.4) + 0.007 * Math.cos(q * 10 - 2.7))
    return h * (0.754 + 0.086 * Math.sin((q - 0.258) * 5.4) + 0.034 * Math.cos(q * 10.4 - 2.7))
  }
  // Pines framing the run
  for (const [q, s] of [
    [0.038, 0.232],
    [0.089, 0.179],
    [-0.008, 0.324],
    [0.934, 0.21],
    [0.987, 0.35],
    [0.892, 0.145],
    [1.026, 0.394],
  ]) {
    pine(c, q * w, curve(q * w) + s * h * 0.13, s * h * (narrow ? 0.71 : 1), q === 0.089 || q === 0.934)
  }
  c.save()
  c.beginPath()
  c.moveTo(-2, h)
  for (let i = -2; i <= w + 6; i += 5) c.lineTo(i, curve(i))
  c.lineTo(w + 6, h)
  c.closePath()
  c.fillStyle = gradient(c, h * (narrow ? 0.835 : 0.715), h, 'white', '#f4fdff', '#cff0ff')
  c.fill()
  c.clip()
  c.fillStyle = '#b8e4fa'
  c.beginPath()
  c.moveTo(0, h)
  c.lineTo(0, h * 0.88)
  c.bezierCurveTo(w * 0.44, h * 0.86, w * 0.42, h * 1.13, w, h * 0.84)
  c.lineTo(w, h)
  c.fill()
  c.fillStyle = '#7ec5e765'
  c.beginPath()
  c.moveTo(0, h)
  c.bezierCurveTo(0, h * 0.99, w * 0.27, h * 0.91, w * 0.35, h * 1.03)
  c.fill()
  if (!narrow)
    polygon(
      c,
      '#80c9f052',
      w * 0.93,
      curve(0.93 * w),
      w,
      curve(w) - h * 0.03,
      w,
      h * 0.815,
      w * 0.79,
      h * 0.847,
      w * 0.888,
      h * 0.808,
      w * 0.759,
      h * 0.809,
    )
  const rand = random(442)
  for (let i = 0; i < 96; i++) {
    const u = rand() * w,
      v = curve(u) + rand() * h * 0.26
    oval(c, i % 3 ? '#70c1ec45' : '#fff', u, v, ((1 + rand() * 12) * w) / 1450, 1.8 * rand() + 0.45, -0.08)
  }
  c.restore()
  if (!narrow) {
    for (const i of [0.74, 0.839]) {
      oval(c, '#77c3ed55', i * w - 9, curve(i * w) + 8, 22, 3, -0.17)
      marker(c, i * w, curve(i * w) + 8, h * (i === 0.74 ? 0.092 : 0.142))
    }
  }
  // A powder trail curls off the lip of the jump.
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  oval(c, '#459ad750', 0.048, 0.126, 0.42, 0.048, 0.12)
  for (let i = 0; i < 96; i++) {
    const d = rand() * 0.86
    const a = -0.33 - d
    const b = 0.05 - d * d * rand() + 0.07 * rand()
    const r = 0.006 + 0.037 * rand()
    oval(c, i % 4 ? '#ffffffed' : '#cff2ff', a, b, r * 1.33, r, -0.12)
  }
  for (const [a, b, r] of [
    [-0.65, -0.13, 0.038],
    [-0.83, -0.44, 0.029],
    [0.43, -0.56, 0.038],
    [0.57, -0.27, 0.022],
  ]) {
    sparkle(c, a, b, r * (1 + 0.2 * Math.sin(t * 5 + a * 9)))
  }
  c.restore()
  c.save()
  c.translate(x, y + size * 0.012 * Math.sin(2.6 * t))
  c.rotate(-0.17 + 0.02 * Math.sin(t * 2.7))
  drawRider(c, { size, time: t, air: 1, speed: 0.83, crouch: 0.12, ...outfit })
  c.restore()
}
