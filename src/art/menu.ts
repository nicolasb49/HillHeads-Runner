import { type Ctx, gradient, oval, polygon, random, line } from './shapes'
import { fir } from './forest'
import { drawRider, type RiderStyle } from './rider'
import { titleLight as light } from './light'

export type Outfit = { skin?: string; boardColor?: string; style: RiderStyle; face?: HTMLImageElement }

const ink = '#141e3b'
function chalet(c: Ctx, x: number, y: number, scale: number, t: number) {
  c.save()
  c.translate(x, y)
  c.scale(scale, scale)
  for (let i = 0; i < 24; i++) {
    const u = (t * 0.105 + i / 24) % 1
    c.globalAlpha = (1 - u) * 0.16
    oval(c, '#fff6df', 22 - u * 116 + Math.sin(7 * u + t) * 10 * u, -122 - u * 126, 4 + u * 21, 6 + u * 9)
  }
  c.globalAlpha = 1
  c.fillStyle = ink
  c.fillRect(16, -121, 13, 60)
  c.fillRect(13, -122, 20, 7)
  c.fillRect(-97, -62, 168, 88)
  polygon(c, '#353654', -97, -65, -52, -105, -6, -64, -6, 9, -97, 9)
  polygon(c, ink, -115, -56, -53, -115, 40, -112, 96, -55, -12, -55, -52, -94, -98, -54)
  polygon(c, '#ffe4cd', -118, -63, -53, -119, 39, -116, 97, -62, 3, -65, -53, -111)
  polygon(c, '#cca0ad', -49, -109, 4, -66, 96, -61, 81, -74, 31, -81)
  for (let i = 0; i < 18; i++) {
    const x = -98 + i * 10
    const y = x < -52 ? -71 - (x + 98) * 0.82 : Math.min(-61, -108 + (x + 52) * 0.87)
    oval(c, '#ffbd6d', x, y, 1.6)
  }
  for (const wx of [-79, -38, 15, 46]) {
    const halo = c.createRadialGradient(wx + 8, -36, 1, wx + 8, -36, 35)
    halo.addColorStop(0, '#ff96339c')
    halo.addColorStop(1, '#ff733000')
    oval(c, halo, wx + 8, -36, 35)
    c.fillStyle = '#ffae52'
    c.fillRect(wx, -46, 16, 19)
    c.fillStyle = '#fff4a8'
    c.fillRect(wx + 1, -45, 6, 8)
    line(c, ink, 2, wx + 8, -46, wx + 8, -27)
    line(c, ink, 2, wx, -37, wx + 16, -37)
  }
  c.fillStyle = ink
  c.fillRect(-60, -29, 17, 42)
  c.fillStyle = '#ffd477'
  c.fillRect(-58, -26, 13, 14)
  oval(c, '#ffc156', -52, -79, 6)
  c.restore()
}

function streamer(c: Ctx, x: number, y: number, to: number, base: number, t: number) {
  const height = (u: number) => y + (base - y) * u + Math.sin(u * Math.PI) * 29
  const pos = (u: number) => x + (to - x) * u
  line(c, ink, 4, to, base, to, base + 108)
  line(c, '#ce4a32', 6, to, base + 10, to, base + 19)
  line(c, '#faf0ce', 5, to, base + 19, to, base + 26)
  for (let i = 0; i < 18; i++) {
    const a = i / 18,
      b = (i + 1) / 18
    line(c, ink, 1.3, pos(a), height(a), pos(b), height(b))
    if (i % 2 === 0)
      polygon(
        c,
        ['#d54d37', '#ffe1a3', '#478083'][i % 3],
        pos(a),
        height(a),
        pos(b),
        height(b),
        pos(a) - 4 + Math.sin(t * 3 + i) * 4,
        height(a) + 17,
      )
  }
}

export function drawMenu(c: Ctx, w: number, h: number, t: number, outfit: Outfit) {
  const narrow = w / h < 0.96
  const s = Math.min(h / 850, w / 1040)
  const edge = (x: number) => {
    const u = x / w
    return (
      h *
      (narrow
        ? 0.664 + 0.12 * u - 0.016 * Math.cos(u * 8 - 4.4)
        : 0.657 + 0.157 * u - 0.066 * Math.cos(u * 6.6 - 3.68) + 0.01 * Math.sin(u * 19))
    )
  }
  const rand = random(613)
  const size = Math.min(h * 0.17, w * 0.248)
  const x = w * (narrow ? 0.587 : 0.608),
    y = edge(x)
  c.save()
  for (const [u, height] of [
    [0.008, 440],
    [0.06, 371],
    [0.113, 222],
    [0.146, 178],
    [0.26, 178],
    [0.32, 137],
    [0.36, 103],
    [0.79, 121],
    [0.856, 155],
    [0.936, 207],
    [0.98, 359],
  ]) {
    for (let j = 0; j < 4; j++) {
      const a = w * u + (rand() - 0.5) * 95 * s
      fir(
        c,
        a,
        edge(a) + 16 * s,
        height * s * (0.42 + 0.54 * rand()),
        Math.floor(rand() * 100),
        '#302e53',
        '#746084',
      )
    }
  }
  c.save()
  c.scale(s, s)
  chalet(c, (0.233 * w) / s, edge(w * 0.233) / s - 7, 1, t)
  streamer(c, (0.289 * w) / s, edge(w * 0.233) / s - 65, (0.454 * w) / s, edge(w * 0.454) / s - 82, t)
  c.restore()
  for (const [u, height] of [
    [-0.015, 498],
    [0.04, 346],
    [0.089, 213],
    [0.135, 157],
    [0.31, 110],
    [0.336, 157],
    [0.997, 431],
    [0.945, 310],
    [0.903, 162],
  ]) {
    fir(c, w * u, edge(w * u) + s * 12, height * s, Math.floor(rand() * 80), ink, '#555074')
  }
  const field = new Path2D()
  field.moveTo(-2, h)
  for (let a = -2; a < w + 5; a += 3) field.lineTo(a, edge(a))
  field.lineTo(w + 5, h)
  field.closePath()
  c.clip(field)
  c.fillStyle = gradient(c, h * 0.61, h, light.rim, '#a6a4ce', '#454779', '#171e38')
  c.fill(field)
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    c.moveTo(-2, h)
    for (let a = -2; a < w + 6; a += 3) {
      const u = a / w
      c.lineTo(
        a,
        edge(a) + h * (0.013 + 0.023 * j + 0.006 * Math.sin(u * 17 + j) + 0.024 * (1 + Math.cos(u * 8 + j))),
      )
    }
    c.lineTo(w + 4, h)
    c.fillStyle = ['#4f5c9d49', '#2c397064', '#1c295391'][j]
    c.fill()
  }
  for (let i = 0; i < 22; i++) {
    const a = w * (i < 13 ? rand() * 0.36 : 0.85 + rand() * 0.21),
      y = edge(a)
    polygon(
      c,
      '#292d5543',
      a - 8 * s,
      y,
      a + 7 * s,
      y,
      a - (165 + rand() * 177) * s,
      y + 192 * s,
      a - 420 * s,
      y + 167 * s,
    )
  }
  for (let i = 0; i < 340; i++) {
    const a = rand() * w
    oval(c, '#fffee971', a, edge(a) + rand() ** 2 * 0.156 * h, rand() * 3, 0.44)
  }
  c.restore()
  c.save()
  c.translate(x, y + size * 0.014)
  const angle = Math.atan((edge(x + size * 0.36) - edge(x - size * 0.36)) / (size * 0.72))
  c.rotate(angle)
  oval(c, ink + '72', -size * 0.06, 2, size * 0.53, size * 0.019)
  drawRider(c, { size, time: t, angle, air: 0, speed: 0.61, crouch: 0.12, ...outfit })
  c.restore()
}
