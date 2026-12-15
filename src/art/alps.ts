import { type Ctx, box, gradient, line, oval, polygon, random, sparkle } from './shapes'

// Each panorama repeats outside the viewport. Cache the more detailed layers once per resize.
function panorama(w: number, h: number, ratio: number, paint: (c: Ctx) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(w * ratio)
  canvas.height = Math.ceil(h * ratio)
  const c = canvas.getContext('2d')!
  c.scale(canvas.width / w, canvas.height / h)
  paint(c)
  return canvas
}

function peak(c: Ctx, x: number, base: number, width: number, height: number, flip: number, distant = false) {
  c.save()
  c.translate(x, base - height)
  c.scale((width * flip) / 200, height / 100)
  const bright = distant ? '#ecfcff' : '#fffefa'
  const ice = distant ? '#cceffa' : '#c5efff'
  const shade = distant ? '#a4def6' : '#7dc9f4'
  const rock = distant ? '#93d3f0' : '#5baadd'
  const deep = distant ? '#85cdec' : '#468fcb'
  // prettier-ignore
  polygon(c, ice, -110, 102, -77, 70, -69, 64, -53, 43, -35, 32, -30, 23, -25, 19, -21, 20, -7, 4, 0, 0, 5, 4, 11, 15, 19, 21, 24, 31, 32, 28, 40, 40, 53, 47, 63, 61, 72, 65, 84, 82, 110, 102)
  // prettier-ignore
  polygon(c, bright, -108, 102, -77, 70, -69, 64, -53, 43, -35, 32, -30, 23, -25, 19, -21, 20, -7, 4, 0, 0, 5, 4, 13, 22, 18, 31, 4, 23, -4, 40, -14, 46, -7, 34, -26, 49, -36, 53, -53, 74, -49, 62, -75, 84)
  // prettier-ignore
  polygon(c, shade, 0, 0, 5, 4, 11, 15, 19, 21, 24, 31, 32, 28, 40, 40, 53, 47, 63, 61, 72, 65, 84, 82, 110, 102, -32, 102, -6, 72, -12, 71, 7, 48, -2, 55, 6, 36, 0, 40, 6, 19, 4, 20)
  polygon(c, ice, 0, 0, 5, 4, 11, 15, 19, 21, 24, 31, 32, 28, 26, 38, 12, 25, 17, 40, 7, 28, 9, 23)
  // prettier-ignore
  polygon(c, rock, 9, 30, 18, 45, 19, 41, 33, 64, 28, 57, 50, 91, 36, 79, 21, 59, 25, 68, 12, 52, 5, 68, -6, 77, 11, 44)
  polygon(c, bright, 32, 28, 22, 47, 31, 42, 30, 51, 36, 47, 47, 61, 42, 48, 53, 47, 40, 40)
  polygon(c, rock, 32, 28, 39, 44, 47, 48, 45, 50, 63, 72, 61, 63, 74, 79, 63, 61, 53, 47, 40, 40)
  polygon(c, rock, -7, 11, -16, 28, -34, 43, -30, 34, -45, 47, -31, 30, -25, 19, -26, 27, -17, 23)
  polygon(c, shade, -3, 20, -6, 30, -22, 43, -29, 46, -12, 30, -16, 31)
  polygon(c, shade, -44, 39, -54, 60, -66, 72, -60, 62, -82, 81, -69, 64, -53, 43)
  polygon(c, deep, -24, 56, -31, 68, -43, 78, -35, 66, -50, 76)
  polygon(c, deep, 16, 56, 22, 74, 16, 71, 0, 91, 12, 69, 2, 75)
  polygon(c, ice, 30, 55, 43, 71, 39, 61, 56, 81, 39, 70)
  polygon(c, shade, -8, 45, -29, 66, -22, 53, -33, 64, -27, 50)
  c.restore()
}

export function pine(c: Ctx, x: number, y: number, h: number, light = false) {
  c.save()
  c.translate(x, y)
  c.scale(h / 100, h / 100)
  const back = light ? '#3887ac' : '#11446b'
  const top = light ? '#55a6c2' : '#1e7090'
  box(c, back, -3, -23, 6, 24)
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(i % 2, -54 - i * 15)
    c.scale(1 - i * 0.2, 1 - i * 0.13)
    // prettier-ignore
    polygon(c, back, 0, 0, 14, 24, 11, 22, 26, 44, 11, 42, 13, 46, -3, 43, -19, 47, -17, 42, -28, 43, -15, 25, -17, 25)
    polygon(c, top, 0, 0, -12, 36, -4, 31, -12, 44, -18, 45, -17, 42, -27, 43, -15, 24, -17, 25)
    polygon(c, '#b8e3fc', 0, -1, 22, 36, 10, 33, 12, 36, -5, 33, -14, 37, -12, 34, -23, 36)
    polygon(c, '#fcffff', 0, -1, 7, 21, 15, 29, 5, 27, -7, 31, -5, 28, -22, 35)
    c.restore()
  }
  c.restore()
}

function lodge(c: Ctx, x: number, y: number, size: number) {
  c.save()
  c.translate(x, y)
  c.scale(size / 100, size / 100)
  box(c, '#793f3d', -23, -61, 9, 26)
  box(c, '#fff', -26, -64, 15, 6, 2)
  box(c, '#a65436', -48, -28, 96, 28)
  polygon(c, '#80423a', -3, 0, -3, -35, 22, -54, 48, -34, 48, 0)
  for (let i = 0; i < 5; i++) line(c, '#73373588', 1, -48, -25 + i * 5, 48, -25 + i * 5)
  polygon(c, '#593e47', -58, -23, -28, -58, 22, -58, 56, -25, 49, -22, 21, -45, -6, -22)
  polygon(c, '#f7ffff', -59, -29, -31, -59, 24, -59, 56, -31, 53, -28, 21, -51, -7, -28)
  polygon(c, '#b3dffa', -59, -29, -9, -29, 22, -59, 25, -56, -6, -24, -59, -24)
  for (const a of [-39, -20, 26]) {
    box(c, '#533446', a - 2, -21, 14, 15)
    box(c, '#ffca50', a, -20, 10, 11)
    line(c, '#a95831', 1, a + 5, -20, a + 5, -9)
    line(c, '#a95831', 1, a, -15, a + 10, -15)
  }
  box(c, '#4e3b46', 7, -21, 12, 21)
  oval(c, 'white', 21, -34, 5)
  oval(c, '#ffba37', 21, -34, 3)
  oval(c, '#f4fcff', -3, 0, 64, 4)
  c.restore()
}

function forest(c: Ctx, w: number, h: number, near: boolean) {
  const rand = random(near ? 273 : 785)
  const ground = (x: number) =>
    h *
    ((near ? 0.77 : 0.7) - 0.07 * Math.cos((x / w) * Math.PI * 2) + 0.022 * Math.sin((x / w) * Math.PI * 6))
  const n = Math.round((w / h) * 245)
  const fill = gradient(c, h * 0.54, h * 0.91, near ? '#3480ab' : '#71b7d6', near ? '#93cee8' : '#b8e7f6')
  c.fillStyle = fill
  c.beginPath()
  c.moveTo(-2, h)
  for (let i = 0; i <= n; i++) {
    const x = (i * w) / n,
      y = ground(x),
      l = (0.022 + rand() * 0.084) * h * (near ? 1 : 0.73)
    c.lineTo(x - l * 0.22, y)
    c.lineTo(x, y - l)
    c.lineTo(x + l * 0.22, y)
  }
  c.lineTo(w + 2, h)
  c.fill()
  if (!near) return
  c.fillStyle = gradient(c, h * 0.66, h, '#dbf7ff', '#8ed0f3')
  c.beginPath()
  c.moveTo(-1, h)
  for (let x = 0; x < w + 10; x += 8) c.lineTo(x, ground(x))
  c.lineTo(w + 2, h)
  c.fill()
  for (let i = 0; i < 75; i++) {
    const x = rand() * w
    if (x > 0.73 * w && x < 0.85 * w) continue
    const y = ground(x) + 0.035 * h
    const size = (0.055 + rand() * 0.1) * h
    oval(c, '#5ca9d444', x + size * 0.12, y, size * 0.28, size * 0.025)
    pine(c, x, y, size, true)
  }
  lodge(c, w * 0.797, ground(w * 0.797) + h * 0.017, h * 0.145)
  pine(c, w * 0.863, ground(w * 0.863) + h * 0.05, h * 0.166)
  pine(c, w * 0.885, ground(w * 0.885) + h * 0.035, h * 0.128, true)
}

function gondola(c: Ctx, x: number, y: number, size: number, angle: number) {
  c.save()
  c.translate(x, y)
  c.scale(size / 100, size / 100)
  c.rotate(angle)
  line(c, '#264e69', 6, -8, 3, 7, -4)
  line(c, '#264e69', 5, 0, 0, 12, 20, 0, 32)
  box(c, '#254865', -32, 26, 64, 7, 3)
  box(c, '#183c58', -46, 31, 92, 68, 16)
  box(c, '#ec4230', -44, 32, 88, 64, 15)
  box(c, '#ff7444', -44, 32, 65, 63, 15)
  box(c, '#264667', -44, 40, 88, 33, 5)
  for (const n of [-40, -12, 16]) {
    box(c, n > 0 ? '#37769a' : '#63b5d5', n, 43, 23, 26, 3)
    polygon(c, '#bcf0ff88', n, 60, n, 48, n + 4, 43, n + 17, 43)
  }
  line(c, '#fff6dc', 4, -41, 80, 40, 80)
  line(c, '#fff', 5, -31, 32, 30, 32)
  c.restore()
}

function cloud(c: Ctx, x: number, y: number, s: number) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.fillStyle = '#ffffffed'
  c.beginPath()
  c.moveTo(-130, 0)
  c.quadraticCurveTo(-130, -10, -87, -11)
  c.bezierCurveTo(-78, -28, -76, -24, -59, -24)
  c.bezierCurveTo(-42, -64, 10, -72, 32, -32)
  c.quadraticCurveTo(62, -36, 72, -15)
  c.quadraticCurveTo(76, -19, 88, -9)
  c.quadraticCurveTo(130, -7, 130, 0)
  c.closePath()
  c.fill()
  oval(c, '#ffffffaa', 50, 9, 64, 2)
  oval(c, '#ffffffcc', -122, -22, 17, 2)
  c.restore()
}

// Fade to alpenglow, then to a clear moonlit sky on longer runs.
function sky(c: Ctx, w: number, h: number, t: number, dusk: number, night: number) {
  c.save()
  c.globalAlpha = dusk
  c.fillStyle = gradient(c, 0, h * 0.53, '#7967cb', '#fc8792', '#ffcc7b', '#fff5d5')
  c.fillRect(0, 0, w, h)
  c.globalAlpha = dusk * (1 - night)
  const sx = w * 0.325,
    sy = h * (0.23 + night * 0.22)
  oval(c, '#ffe7b44f', sx, sy, h * 0.113)
  oval(c, '#fffae5', sx, sy, h * 0.074)
  if (night > 0) {
    c.globalAlpha = night
    c.fillStyle = gradient(c, 0, h * 0.63, '#181f59', '#404797', '#9284d6', '#f0b4dd')
    c.fillRect(0, 0, w, h)
    const rand = random(3776)
    for (let i = 0; i < 102; i++) {
      const x = rand() * w,
        y = rand() * h * 0.51
      if (i % 8 === 0) sparkle(c, x, y, 2.4 + Math.sin(t * 2 + i))
      else oval(c, '#ffffffaa', x, y, 0.45 + rand())
    }
    const x = w * 0.705,
      y = h * 0.185
    oval(c, '#f3ffff1e', x, y, 0.084 * h)
    oval(c, '#fffde9', x, y, 0.052 * h)
    oval(c, '#e2edf8', x - h * 0.02, y + h * 0.016, h * 0.013)
    oval(c, '#e2edf8', x + h * 0.008, y + h * 0.031, h * 0.006)
  }
  c.restore()
}

export class Alps {
  private layers: HTMLCanvasElement[] = []
  private width = 0
  private height = 0
  private tile = 0
  private makeLayers(w: number, h: number, ratio: number) {
    this.width = w
    this.height = h
    const span = (this.tile = Math.max(w, h * 1.35))
    const density = Math.min(1.6, ratio, 2850 / span)
    this.layers = [
      panorama(span, h, density, (c) => {
        c.fillStyle = gradient(c, 0, h * 0.68, '#44b7f4', '#85dfff', '#e0f9ff')
        c.fillRect(0, 0, span, h)
        const x = span * 0.154,
          y = h * 0.205,
          r = h * 0.064
        const glow = c.createRadialGradient(x, y, r * 0.7, x, y, r * 3.4)
        glow.addColorStop(0, '#fffac970')
        glow.addColorStop(1, '#fffec400')
        oval(c, glow, x, y, 3.4 * r)
        oval(c, '#ffffff36', x, y, r * 1.39)
        oval(c, '#fffde5', x, y, r)
      }),
      panorama(span, h, density, (c) => {
        for (let i = -1; i <= 1; i++) {
          const left = i * span
          for (const [x, ht, f] of [
            [0.05, 0.49, 1],
            [0.28, 0.45, -1],
            [0.37, 0.38, 1],
            [0.58, 0.44, 1],
            [0.7, 0.48, -1],
            [0.93, 0.44, 1],
          ]) {
            peak(c, left + x * span, h * 0.83, span * 0.54, h * ht, f, true)
          }
          for (const [x, ht, f] of [
            [0.09, 0.5, 1],
            [0.218, 0.42, -1],
            [0.88, 0.46, -1],
            [0.78, 0.53, 1],
          ]) {
            peak(c, left + x * span, h * 0.805, span * 0.55, h * ht, f)
          }
        }
        c.fillStyle = gradient(c, h * 0.42, h * 0.79, '#cff4ff00', '#d6f5ff')
        c.fillRect(0, h * 0.42, span, h * 0.5)
      }),
      panorama(span, h, density, (c) => forest(c, span, h, false)),
      panorama(span, h, density, (c) => forest(c, span, h, true)),
    ]
  }

  draw(c: Ctx, w: number, h: number, ratio: number, travel: number, t: number, menu: boolean) {
    if (w !== this.width || h !== this.height) this.makeLayers(w, h, ratio)
    const span = this.tile
    const layer = (i: number, speed: number) => {
      const offset = (span - w) / 2 + travel * speed
      const x = -((offset % span) + span) % span
      c.drawImage(this.layers[i], x, 0, span, h)
      if (x + span < w) c.drawImage(this.layers[i], x + span - 0.5, 0, span + 1, h)
    }
    layer(0, 0)
    const phase = Math.abs(1 - (travel % 56000) / 28000)
    const dusk = smoothstep(1 - phase, 0.16, 0.51)
    const night = smoothstep(1 - phase, 0.55, 0.92)
    if (dusk > 0) sky(c, w, h, t, dusk, night)
    c.globalAlpha = 1 - night * 0.72
    for (const [px, py, s] of [
      [0.044, 0.26, 1.22],
      [0.315, 0.37, 0.79],
      [0.5, 0.19, 0.53],
      [0.892, 0.165, 0.9],
      [0.982, 0.326, 1.12],
      [0.632, 0.34, 0.48],
    ]) {
      const x = (px * span - travel * 0.016 + t * s * 2.7) % span
      for (let a = -1; a <= 1; a++) cloud(c, x + a * span + (w - span) / 2, py * h, (s * h) / 790)
    }
    c.globalAlpha = 1
    layer(1, 0.049)
    layer(2, 0.11)
    // The lift vanishes behind the last ridge.
    if (w / h > 0.84) {
      const x0 = w * 0.33,
        y0 = h * 0.868
      const slope = (h / w) * 0.99
      line(c, '#17486fb3', h * 0.003, x0, y0, w, y0 - slope * (w - x0))
      for (let i = 0; i < 3; i++) {
        const q = (((0.155 + i / 3 + t * 0.012 - travel * 0.0001) % 1) + 1) % 1
        const x = x0 + q * w * 0.72
        gondola(c, x, y0 - slope * (x - x0), h * (0.031 + 0.054 * q), 0.033 * Math.sin(t * 1.5 + i))
      }
    }
    layer(3, 0.22)
    if (dusk > 0) {
      c.globalAlpha = dusk * 0.33
      c.fillStyle = gradient(c, 0, h * 0.8, '#ff896400', '#fa808e', '#c269b1')
      c.fillRect(0, 0, w, h)
      c.globalAlpha = night * 0.73
      c.fillStyle = gradient(c, 0, h * 0.8, '#1c276200', '#344497', '#122251')
      c.fillRect(0, 0, w, h)
      c.globalAlpha = 1
    }
    if (menu) {
      for (let i = 0; i < 7; i++) {
        const k = (t * 0.18 + i / 7) % 1
        oval(
          c,
          `rgba(255,255,255,${0.64 * (1 - k)})`,
          w * 0.5 + span * 0.297 - h * (0.029 + k * 0.06),
          h * (0.691 - k * 0.104),
          h * (0.008 + k * 0.021),
        )
      }
    }
  }
}

export function flurries(c: Ctx, w: number, h: number, t: number, travel: number) {
  const rand = random(183)
  for (let i = 0; i < 73; i++) {
    const depth = rand()
    const x = (((rand() * w - t * depth * 17 - travel * depth * 0.4) % w) + w) % w
    const y = (rand() * h + t * (8 + depth * 18)) % h
    if (i % 13 === 0) sparkle(c, x, y, 3 + depth * 4 + Math.sin(t * 3 + i) * 1.6)
    else oval(c, '#ffffffaf', x, y, 0.6 + depth * 1.9)
  }
}

function smoothstep(x: number, from: number, to: number) {
  const u = Math.min(1, Math.max(0, (x - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
