import { PX_PER_METER, type RunPhysics, type RunEvent } from '../game/physics'
import { drawRider } from './rider'
import { type Ctx, gradient, line, oval, random, sparkle } from './shapes'
import { marker, type Outfit } from './menu'
import { pine } from './alps'

type Particle = { x: number; y: number; vx: number; vy: number; life: number; r: number; star: boolean }
const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))

export class TrackingView {
  private focusY = -30
  private crouch = 0
  private air = 0
  private angle = 0.37
  private zoom = 1
  private trail: Particle[] = []
  private emission = 0
  private impact = 0

  private puff(p: RunPhysics, count: number, burst = false, gold = false) {
    for (let i = 0; i < count; i++) {
      const vx = -70 - Math.random() * (burst ? 290 : 120)
      const vy = -75 - Math.random() * (burst ? 270 : 84)
      this.trail.push({
        x: p.x - 12,
        y: p.y - 4,
        vx,
        vy,
        life: 0.19 + Math.random() * (burst ? 0.42 : 0.17),
        r: 2 + Math.random() * (burst ? 8 : 4),
        star: gold && i % 3 === 0,
      })
    }
  }

  event(event: RunEvent, p: RunPhysics) {
    this.puff(p, event === 'jump' ? 11 : 25, true, event === 'perfect')
    if (event !== 'jump') this.impact = 0.85
  }

  update(p: RunPhysics, dt: number, held: boolean) {
    this.zoom = ease(this.zoom, 1.04 - 0.18 * Math.min(1, p.speed / 980), 2, dt)
    this.focusY = ease(this.focusY, Math.min(42, p.y * 0.31, p.y + 163), 5, dt)
    this.crouch = ease(this.crouch, held ? 1 : 0, 15, dt)
    this.air = ease(this.air, p.grounded ? 0 : 1, 12, dt)
    this.angle = ease(this.angle, p.angle, p.grounded ? 34 : 12, dt)
    this.impact *= Math.exp(-8 * dt)
    if (p.grounded) {
      this.emission += dt * p.speed * (held ? 0.17 : 0.09)
      this.puff(p, Math.floor(this.emission))
      this.emission %= 1
    }
    for (const f of this.trail) {
      f.life -= dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.vy += 850 * dt
    }
    this.trail = this.trail.filter((f) => f.life > 0)
  }

  draw(c: Ctx, w: number, h: number, t: number, p: RunPhysics, outfit: Outfit) {
    const scale = Math.min(h / 645, w / Math.max(635, Math.min(1260, (w / h) * 790))) * this.zoom
    const front = w / h < 0.9 ? 0.245 : 0.29
    const left = p.x - (w * front) / scale,
      right = left + w / scale
    const bottom = this.focusY + (0.4 * h) / scale + 80
    const playerSize = Math.max(84, Math.min(110, 47 / scale))
    c.save()
    c.translate(-left * scale, h * 0.6 - this.focusY * scale)
    c.scale(scale, scale)
    this.drawTerrain(c, p, left, right, bottom)
    const floor = p.terrain.sample(p.x)
    const height = floor.y - p.y
    c.globalAlpha = Math.max(0.12, 0.48 - height / 600)
    oval(c, '#468acc', p.x, floor.y + 5, playerSize * 0.56, 6, Math.atan(floor.slope))
    c.globalAlpha = 1
    for (const f of this.trail) {
      c.globalAlpha = Math.min(1, f.life * 6)
      if (f.star) sparkle(c, f.x, f.y, f.r * 1.6, '#ffda28')
      else oval(c, 'white', f.x, f.y, f.r)
    }
    c.globalAlpha = 1
    c.translate(p.x, p.y - 2)
    c.rotate(this.angle)
    drawRider(c, {
      size: playerSize,
      time: t,
      air: this.air,
      crouch: Math.min(1, this.crouch + this.impact),
      speed: Math.min(1, p.speed / 1000),
      ...outfit,
    })
    c.restore()
  }

  private drawTerrain(c: Ctx, p: RunPhysics, left: number, right: number, bottom: number) {
    const terrain = p.terrain
    const start = Math.floor((left - 140) / 5) * 5
    const end = right + 140
    // Draw landmarks behind the collision edge, fixed in world coordinates.
    for (let i = Math.floor(start / 250); i * 250 < end; i++) {
      if (i === 0) continue
      const rand = random(Math.imul(i, 1234567))
      const x = 250 * i + (i % 4 === 0 ? 0 : rand() * 55)
      const y = terrain.sample(x).y
      if (i % 4 === 0) {
        marker(c, x, y, 70)
        if (i > 0) {
          line(c, '#183b59', 3, x + 4, y - 61, x + 4, y - 84)
          c.font = '22px "Lilita One"'
          c.lineWidth = 5
          c.strokeStyle = '#163a56'
          c.fillStyle = 'white'
          c.strokeText(x / PX_PER_METER + ' m', x, y - 83)
          c.fillText(x / PX_PER_METER + ' m', x, y - 83)
        }
      } else if (rand() > 0.42) {
        pine(c, x, y + 20, 82 + rand() * 76, true)
        pine(c, x - 36, y + 16, 65 + rand() * 27, true)
      }
    }
    const path = new Path2D()
    path.moveTo(start, bottom + 260)
    for (let x = start; x <= end; x += 5) path.lineTo(x, terrain.sample(x).y)
    path.lineTo(end, bottom + 260)
    path.closePath()
    c.save()
    c.clip(path)
    c.fillStyle = gradient(c, -200, bottom, '#f1ffff', '#ade1fc', '#61afe5')
    c.fillRect(start, -200, end - start, bottom + 200)
    // Lower snow strata have a softer contour than the riding surface.
    for (let j = 0; j < 3; j++) {
      c.beginPath()
      c.moveTo(start, bottom + 300)
      for (let x = start; x <= end; x += 10) {
        c.lineTo(x, terrain.sample(x - 40 * j).y * (0.95 - 0.17 * j) + 74 + 95 * j + 15 * Math.sin(x / 93))
      }
      c.lineTo(end, bottom + 300)
      c.fillStyle = ['#7cc5f264', '#428ed043', '#2d80c453'][j]
      c.fill()
    }
    for (const [color, width] of [
      ['#7ebeea', 67],
      ['#ecfbff', 58],
      ['white', 32],
    ] as const) {
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke(path)
    }
    for (let i = Math.floor(start / 100); i * 100 < end; i++) {
      const rand = random(i * 83828)
      for (let j = 0; j < 16; j++) {
        const x = i * 100 + 100 * rand()
        const g = terrain.sample(x)
        const y = g.y + 16 + (bottom - g.y) * rand()
        oval(c, j % 2 ? '#ffffff66' : '#4599da30', x, y, 1 + rand() * 6, 1 + rand() * 1.5, Math.atan(g.slope))
      }
    }
    c.restore()
  }
}
