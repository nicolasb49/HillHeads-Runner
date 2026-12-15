export type Ctx = CanvasRenderingContext2D
export type Paint = string | CanvasGradient

export function polygon(c: Ctx, fill: Paint, ...xy: number[]) {
  c.fillStyle = fill
  c.beginPath()
  c.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
  c.closePath()
  c.fill()
}

export function line(c: Ctx, color: string, width: number, ...xy: number[]) {
  c.beginPath()
  c.moveTo(xy[0], xy[1])
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
  c.strokeStyle = color
  c.lineWidth = width
  c.lineCap = c.lineJoin = 'round'
  c.stroke()
}

export function oval(c: Ctx, fill: Paint, x: number, y: number, rx: number, ry = rx, rotation = 0) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2)
  c.fill()
}

export function box(c: Ctx, fill: Paint, x: number, y: number, w: number, h: number, radius = 0) {
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(x, y, w, h, radius)
  c.fill()
}

export function gradient(c: Ctx, top: number, bottom: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  return g
}

export function random(seed: number) {
  let n = seed
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

export function sparkle(c: Ctx, x: number, y: number, size: number, color = '#fff') {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.fillStyle = color
  c.beginPath()
  c.moveTo(0, -1.25)
  c.quadraticCurveTo(0.1, -0.1, 0.9, 0)
  c.quadraticCurveTo(0.1, 0.1, 0, 1.25)
  c.quadraticCurveTo(-0.1, 0.1, -0.9, 0)
  c.quadraticCurveTo(-0.1, -0.1, 0, -1.25)
  c.fill()
  c.restore()
}
