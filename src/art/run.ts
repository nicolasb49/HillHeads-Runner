import { FALL, PX_PER_METER, type RunPhysics, type RunEvent, type Terrain } from '../game/physics'
import { drawRider } from './rider'
import { type Ctx, line, oval, polygon, random, sparkle } from './shapes'
import type { Outfit } from './menu'
import { type Light, mix } from './light'
import { avalanche, serac } from './weather'
import { fir } from './forest'
import { RideCamera } from './camera'

type Particle = { x: number; y: number; vx: number; vy: number; life: number; r: number }
const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))

// A thin wooden stake and a single windsock at each 50 m split.
function marker(c: Ctx, x: number, y: number, t: number, light: Light) {
  c.save()
  c.translate(x, y)
  const sway = Math.sin(t * 3.6 + x) * 3
  line(c, light.tree, 2.4, 0, 7, 0, -89)
  polygon(c, '#bd5941', 1, -88, 52, -82 + sway, 44, -73 + sway, 53, -64 + sway, 1, -66)
  line(c, '#f2a271', 1, 1, -88, 51, -82 + sway)
  c.fillStyle = '#fff6e8'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = '650 12px "Manrope Variable", sans-serif'
  c.fillText(x / PX_PER_METER + ' m', 22, -76 + sway * 0.5, 39)
  c.restore()
}

// A gradient across the mean descent, so the shading of the snow keeps its
// distance from the surface all the way down the mountain.
function slopeGradient(c: Ctx, x: number, top: number, bottom: number, ...colors: string[]) {
  const k = (bottom - top) / (1 + FALL * FALL)
  const y = FALL * x + top
  const g = c.createLinearGradient(x, y, x - FALL * k, y + k)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}

function snowfield(c: Ctx, terrain: Terrain, left: number, right: number, bottom: number, light: Light) {
  const edge = new Path2D()
  const wind = new Path2D()
  const bank = new Path2D()
  const { snow, shade, deep, rim } = light
  const start = Math.floor(left / 5) * 5 - 10
  // These are shading boundaries inside a single clipped snow surface.
  // The upper edge always comes straight from the simulation.
  for (let x = start; x < right + 15; x += 5) {
    const { y, slope, relief, reliefSlope } = terrain.sample(x)
    edge.lineTo(x, y)
    wind.lineTo(x, y + 9 + Math.max(0, 27 * reliefSlope) + 6 * Math.sin(x / 88))
    bank.lineTo(x, FALL * x + 0.68 * relief + 88 + 19 * Math.cos(x / 146) - 25 * slope)
  }
  for (const path of [edge, wind, bank]) {
    path.lineTo(right + 15, bottom)
    path.lineTo(start, bottom)
    path.closePath()
  }
  c.save()
  c.clip(edge)
  c.fillStyle = slopeGradient(c, left, -175, 180, rim, snow)
  c.fill(edge)
  c.fillStyle = slopeGradient(c, left, -140, 560, mix(snow, shade, 0.28), shade, deep)
  c.fill(wind)
  c.fillStyle = slopeGradient(c, left, 28, 560, shade + '54', deep + '9c')
  c.fill(bank)
  // Small streaks of spindrift, stationary in world space.
  for (let i = Math.floor(left / 260); i * 260 < right; i++) {
    const rand = random(Math.imul(i, 970087))
    for (let j = 0; j < 17; j++) {
      const x = 260 * (i + rand())
      const g = terrain.sample(x)
      const y = g.y + 7 + rand() ** 2 * 170
      oval(
        c,
        j % 3 ? rim + '51' : deep + '27',
        x,
        y,
        1 + rand() * 10,
        0.45 + rand(),
        Math.atan(g.slope * 0.7),
      )
    }
  }
  c.strokeStyle = rim
  c.lineWidth = 5
  c.stroke(edge)
  c.restore()
}

type Burst = { x: number; y: number; angle: number; age: number; flips: number }
const burstLife = 0.56

// The rings stay on the contact patch while the board accelerates away.
function touchdown(c: Ctx, burst: Burst) {
  const u = burst.age / burstLife
  const rand = random(121)
  c.save()
  c.translate(burst.x, burst.y)
  c.rotate(burst.angle)
  c.globalAlpha = (1 - u) ** 1.5
  c.strokeStyle = '#fff9ce'
  c.lineWidth = 4
  for (const size of [1, 0.68]) {
    const radius = size * (30 + 146 * (1 - (1 - u) ** 3))
    c.beginPath()
    c.ellipse(0, 0, radius, radius * 0.16, 0, 0, Math.PI * 2)
    c.stroke()
  }
  for (let i = 0; i < 10 + burst.flips * 10; i++) {
    const vx = (rand() - 0.34) * 360
    const vy = (0.32 + rand()) * (burst.flips ? 240 : 135)
    const size = (3 + rand() * 8) * (1 - u)
    sparkle(c, vx * u, -vy * u + 100 * u * u, size, i % 3 ? '#fff' : '#ffe076')
  }
  c.restore()
}

export class TrackingView {
  readonly camera: RideCamera
  private crouch = 0
  private air = 0
  private trail: Particle[] = []
  private emission = 0
  private impact = 0
  private burst?: Burst

  constructor(run?: RunPhysics) {
    this.camera = new RideCamera(run)
  }

  private puff(p: RunPhysics, count: number, burst = false) {
    for (let i = 0; i < count; i++) {
      const offset = burst ? Math.random() * 45 - 22 : -22 - Math.random() * 18
      const x = (burst ? p.x : this.camera.x) + offset
      this.trail.push({
        x,
        y: p.terrain.sample(x).y - 2,
        vx: -30 - Math.random() * (burst ? 230 : 100),
        vy: -24 - Math.random() * (burst ? 200 : 92),
        life: 0.18 + Math.random() * 0.34,
        r: 0.42 + Math.random() ** 2 * (burst ? 3.4 : 2.1),
      })
    }
  }

  event(event: RunEvent, p: RunPhysics) {
    if (event === 'touch' || event === 'grind' || p.y < p.terrain.sample(p.x).y - 10) return
    const leaving = event === 'jump' || event === 'lift'
    this.puff(p, leaving ? 16 : 34, true)
    if (!leaving) this.impact = event === 'perfect' ? 0.66 : 0.85
    if (event === 'perfect') this.burst = { x: p.x, y: p.y, angle: p.angle, flips: p.flips, age: 0 }
  }

  update(p: RunPhysics, dt: number, held: boolean, alpha: number) {
    this.camera.update(p, alpha, dt)
    this.crouch = ease(
      this.crouch,
      p.grounded ? Math.max(p.pump, p.boostLeft > 0 ? 0.68 : Math.min(0.55, p.speed / 1600)) : held ? 1 : 0,
      12,
      dt,
    )
    this.air = ease(this.air, p.grounded ? 0 : 1, 10, dt)
    this.impact *= Math.exp(-8 * dt)
    if (this.burst) {
      this.burst.age += dt
      if (this.burst.age >= burstLife) this.burst = undefined
    }
    if (p.grounded && !p.grinding) {
      this.emission += dt * p.speed * (held ? 0.19 : 0.12)
      this.puff(p, Math.floor(this.emission))
      this.emission %= 1
    }
    for (const f of this.trail) {
      f.life -= dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.vy += 510 * dt
    }
    this.trail = this.trail.filter((f) => f.life > 0)
  }

  draw(c: Ctx, w: number, h: number, t: number, p: RunPhysics, outfit: Outfit, light: Light) {
    const { x, y, zoom, focusY, anchor, angle } = this.camera
    const scale = Math.min(h / 760, w / Math.max(760, Math.min(1570, (w / h) * 920))) * zoom
    const front = w / h < 0.9 ? anchor - 0.065 : anchor
    const left = x - (w * front) / scale
    const right = left + w / scale
    const bottom = focusY + (0.4 * h) / scale + 90
    const playerSize = Math.max(82, Math.min(112, 52 / scale))
    c.save()
    c.translate(-left * scale, h * 0.615 - focusY * scale)
    c.scale(scale, scale)

    for (let i = Math.floor((left - 110) / 250); i * 250 < right + 60; i++) {
      if (i % 8 === 0) {
        const at = i * 250
        if (at > 0) marker(c, at, p.terrain.sample(at).y, t, light)
        continue
      }
      const rand = random(Math.imul(i, 94267))
      if (rand() > 0.51) continue
      const base = i * 250 + rand() * 67
      for (let k = 0; k < 3; k++) {
        const u = base + k * 28
        const height = 68 + rand() * (k === 1 ? 149 : 81)
        const root = p.terrain.sample(u).y + 18
        if (light.ice < 1) fir(c, u, root, height * (1 - light.ice), i * 3 + k, light.forest, light.rock)
        if (light.ice > 0) serac(c, u, root, height * light.ice, light)
      }
    }
    const a = p.railStart,
      b = p.railEnd
    if (a < right && b > left) {
      for (let u = a + 30; u < b; u += 225) {
        const top = p.railY(u)
        line(c, light.tree, 7, u, top, u, p.terrain.sample(u).y + 10)
        line(c, light.tree, 4, u, top + 45, u + 38, p.railY(u + 38))
        line(c, '#f77b4a', 8, u, top + 12, u, top + 23)
      }
      line(c, light.tree, 12, a, p.railY(a) + 5, b, p.railY(b) + 5)
      line(c, '#ffb466', 4, a, p.railY(a), b, p.railY(b))
    }
    snowfield(c, p.terrain, left, right, bottom, light)
    for (const coin of p.pickups) {
      if (coin.x < left - 24 || coin.x > right + 24) continue
      const { x: cx, y: cy } = coin
      const width = 14 + 3 * Math.sin(t * 5 + cx / 82)
      oval(c, '#ffdf7740', cx, cy, 24, 24)
      oval(c, '#9b531c', cx, cy + 1, width, 17)
      oval(c, '#fff0a2', cx, cy - 1, width - 1, 16)
      oval(c, '#f0a629', cx, cy, width - 4, 13)
      polygon(c, '#fff6bd', cx, cy - 9, cx + 5, cy, cx, cy + 9, cx - 5, cy)
    }
    const floor = p.terrain.sample(x)
    const height = floor.y - y
    c.globalAlpha = Math.max(0.04, 0.32 - height / 480)
    oval(c, light.tree, x - 5, floor.y + 3, playerSize * 0.54, 3.3, Math.atan(floor.slope))
    for (const f of this.trail) {
      c.globalAlpha = Math.min(0.95, f.life * 3)
      oval(c, light.rim, f.x, f.y, f.r * 1.4, f.r)
    }
    c.globalAlpha = 1
    if (this.burst) touchdown(c, this.burst)
    if (p.boostLeft > 0) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      const length = Math.min(290, p.speed * 0.27)
      c.globalAlpha = Math.min(1, p.boostLeft * 3)
      const glow = c.createLinearGradient(-length, 0, 0, 0)
      glow.addColorStop(0, '#ffb74700')
      glow.addColorStop(1, '#fff6b8eb')
      c.fillStyle = glow
      for (let j = 0; j < 4; j++) {
        const d = -4 - j * 9
        const reach = length * (1 - j * 0.15 + 0.12 * Math.sin(t * 9 + j))
        c.beginPath()
        c.moveTo(-14, d + 4)
        c.quadraticCurveTo(-reach * 0.5, d, -reach, d - 12 - j * 6)
        c.quadraticCurveTo(-reach * 0.5, d - 9, -14, d - 4)
        c.fill()
      }
      c.restore()
    }
    c.translate(x, y - 1)
    c.rotate(angle)
    // Rotate around the tucked rider’s centre of mass.
    c.translate(0, -playerSize * 0.36)
    c.rotate(-p.turns * Math.PI * 2)
    c.translate(0, playerSize * 0.36)
    drawRider(c, {
      size: playerSize,
      time: t,
      air: this.air,
      angle,
      light,
      crouch: Math.min(1, this.crouch + this.impact),
      speed: Math.min(1, p.speed / 1_500),
      ...outfit,
    })
    c.restore()
    avalanche(c, w, h, w * front, h * 0.615 + (y - focusY) * scale, t, p.avalanche)
  }
}
