import type { Descent } from '../game/descent'
import { FALL, PX_PER_METER, type RunEvent, type Terrain } from '../game/physics'
import { drawRider } from '../../art/rider'
import { type Ctx, line, oval, polygon, random, sparkle } from '../../art/shapes'
import type { Outfit } from './menu'
import { type Light, mix } from './light'
import { avalanche, serac } from '../../art/weather'
import { fir } from '../../art/forest'
import { RideCamera } from './camera'

type Particle = { x: number; y: number; vx: number; vy: number; life: number; r: number }
const ease = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt))

// A thin wooden stake and a single windsock at each 100 m split.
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
    const { y, slope, relief } = terrain.sample(x)
    edge.lineTo(x, y)
    wind.lineTo(x, y + 9 + Math.max(0, 27 * (slope - FALL)) + 6 * Math.sin(x / 88))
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

type Burst = { x: number; y: number; angle: number; age: number; long: boolean }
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
  for (let i = 0; i < 10 + Number(burst.long) * 10; i++) {
    const vx = (rand() - 0.34) * 360
    const vy = (0.32 + rand()) * (burst.long ? 240 : 135)
    const size = (3 + rand() * 8) * (1 - u)
    sparkle(c, vx * u, -vy * u + 100 * u * u, size, i % 3 ? '#fff' : '#ffe076')
  }
  c.restore()
}

export class TrackingView {
  readonly camera: RideCamera
  private cue = false
  private turn = 0
  private crouch = 0
  private air = 0
  private trail: Particle[] = []
  private emission = 0
  private impact = 0
  private burst?: Burst
  private collected: { x: number; y: number; age: number }[] = []
  private wake: { x: number; y: number; life: number }[] = []
  private motion =
    typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(run?: Descent) {
    this.camera = new RideCamera(run)
  }

  // Trace the actual path, including the board's orbit through a flip.
  // Samples expire in seconds, so the streak length is independent of FPS.
  private drawWake(c: Ctx, p: Descent) {
    if (this.wake.length < 2) return
    c.save()
    const first = this.wake[0],
      last = this.wake[this.wake.length - 1]
    const g = c.createLinearGradient(first.x, first.y, last.x, last.y)
    g.addColorStop(0, '#ffb04e00')
    g.addColorStop(0.64, p.combo >= 3 ? '#5cffe4b0' : '#ffb344aa')
    g.addColorStop(1, '#fffae4')
    c.globalAlpha = Math.min(1, last.life * 5)
    c.fillStyle = g
    for (const k of [0, 1]) {
      c.beginPath()
      for (const point of this.wake) c.lineTo(point.x, point.y - k * 16 - point.life * 17)
      for (let i = this.wake.length - 1; i >= 0; i--) {
        const point = this.wake[i]
        c.lineTo(point.x, point.y - k * 16 + point.life * (k ? -3 : 22))
      }
      c.fill()
    }
    c.restore()
  }

  coin(x: number, y: number) {
    this.collected.push({ x, y, age: 0 })
  }

  private puff(p: Descent, count: number, burst = false) {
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

  event(event: RunEvent, p: Descent) {
    const leaving = event === 'jump'
    this.puff(p, leaving ? 16 : 34, true)
    if (!leaving) this.impact = event === 'perfect' ? 0.66 : 0.85
    if (event === 'perfect')
      this.burst = { x: p.x, y: p.y, angle: p.angle, long: p.flightMeters >= 22, age: 0 }
  }

  update(p: Descent, dt: number, held: boolean, alpha: number) {
    this.camera.update(p, alpha, dt)
    this.cue = held && p.sweetSpot
    this.turn = this.motion && p.features.flips ? p.displayTurn : 0
    this.crouch = ease(
      this.crouch,
      p.grounded
        ? Math.max(held ? p.charge : 0, p.boostLeft > 0 ? 0.68 : Math.min(0.55, p.speed / 1600))
        : held
          ? 0.32
          : 0,
      12,
      dt,
    )
    this.air = ease(this.air, p.grounded ? 0 : 1, 10, dt)
    this.impact *= Math.exp(-8 * dt)
    for (const point of this.collected) point.age += dt
    while (this.collected.length && this.collected[0].age > 0.28) this.collected.shift()
    for (const point of this.wake) point.life -= dt
    while (this.wake.length && this.wake[0].life <= 0) this.wake.shift()
    if (this.motion && p.boostLeft > 0) {
      const { x, y, angle } = this.camera
      const rot = angle - this.turn * 2 * Math.PI
      const radius = 32
      this.wake.push({
        x: x - radius * Math.sin(rot) - 22 * Math.cos(rot) + radius * Math.sin(angle),
        y: y + radius * (Math.cos(rot) - Math.cos(angle)) - 22 * Math.sin(rot) - 5,
        life: p.combo >= 3 ? 0.36 : 0.26,
      })
    }
    if (this.burst) {
      this.burst.age += dt
      if (this.burst.age >= burstLife) this.burst = undefined
    }
    if (p.grounded) {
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

  draw(c: Ctx, w: number, h: number, t: number, p: Descent, outfit: Outfit, light: Light) {
    const { x, y, zoom, focusY, anchor, angle } = this.camera
    const beat = this.burst && this.motion ? this.burst.age / burstLife : 0
    const recoil = 1 + Math.sin(beat * Math.PI) * 0.035 * (1 - beat)
    const scale = Math.min(h / 760, w / Math.max(760, Math.min(1570, (w / h) * 920))) * zoom * recoil
    const front = w / h < 0.9 ? anchor - 0.065 : anchor
    const left = x - (w * front) / scale
    const right = left + w / scale
    const bottom = focusY + (0.4 * h) / scale + 90
    const playerSize = Math.max(94, Math.min(172, 70 / scale))
    c.save()
    c.translate(-left * scale, h * 0.615 - focusY * scale)
    c.scale(scale, scale)

    for (let i = Math.floor((left - 110) / 250); i * 250 < right + 60; i++) {
      if (i % 16 === 0) {
        const at = i * 250
        if (at > 0) marker(c, at, p.terrain.sample(at).y, t, light)
        continue
      }
      const rand = random(Math.imul(i, 94267))
      if (rand() > 0.23) continue
      const base = i * 250 + rand() * 67
      for (let k = 0; k < 3; k++) {
        const u = base + k * 28
        const height = 68 + rand() * (k === 1 ? 149 : 81)
        const root = p.terrain.sample(u).y + 18
        if (light.ice < 1) fir(c, u, root, height * (1 - light.ice), i * 3 + k, light.forest, light.rock)
        if (light.ice > 0) serac(c, u, root, height * light.ice, light)
      }
    }
    snowfield(c, p.terrain, left, right, bottom, light)
    for (const coin of p.pickups) {
      if (coin.kind === 'ice') {
        for (let dx = -150; dx < 150; dx += 12) {
          const x = coin.x + dx
          const a = p.terrain.sample(x).y,
            b = p.terrain.sample(x + 12).y
          line(c, '#59e8f4', 12, x, a + 5, x + 12, b + 5)
          line(c, '#248cb9', 4, x, a + 9, x + 12, b + 9)
          if (dx % 60 === 6) sparkle(c, x, a - 10, 7)
        }
        continue
      }
      if (coin.kind === 'bell') {
        c.save()
        c.translate(coin.x, coin.y)
        bell(c, t)
        c.restore()
        continue
      }
      if (coin.x < left - 24 || coin.x > right + 24) continue
      const { x: cx, y: cy } = coin
      const width = 10 + 2 * Math.cos(t * 4 + cx * 0.01)
      oval(c, '#ffbd3940', cx, cy, 20)
      oval(c, '#aa541e', cx, cy + 1, width + 1, 13)
      oval(c, '#ffbd36', cx, cy, width, 12)
      oval(c, '#fff4b1', cx - 2, cy - 3, width * 0.64, 6.8)
      if (Math.sin(t * 4 + cx * 0.01) > 0.72) sparkle(c, cx + 8, cy - 10, 6)
    }
    for (const point of this.collected) {
      const u = point.age / 0.28
      c.globalAlpha = 1 - u
      sparkle(c, point.x, point.y - 40 * u, 26 - 9 * u, '#fff6b8')
      sparkle(c, point.x + 31 * u, point.y - 70 * u, 10)
      sparkle(c, point.x - 34 * u, point.y - 52 * u, 8)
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
    if (this.cue) {
      c.save()
      c.translate(x, y)
      c.rotate(angle)
      const glow = c.createRadialGradient(0, 0, 1, 0, 0, 90)
      glow.addColorStop(0, '#ffcf599e')
      glow.addColorStop(1, '#ffcf5900')
      oval(c, glow, 0, 0, 90, 54)
      for (const dx of [-92, -63]) {
        const v = 6 * Math.sin(t * 8)
        line(c, '#b26f27', 10, dx - 8, -21 + v, dx, -30 + v, dx + 8, -21 + v)
        line(c, '#ffeb99', 6, dx - 8, -21 + v, dx, -30 + v, dx + 8, -21 + v)
      }
      c.restore()
    }
    this.drawWake(c, p)
    c.translate(x, y - 1)
    c.rotate(angle)
    // Rotate around the tucked rider’s centre of mass.
    c.translate(0, -playerSize * 0.36)
    c.rotate(-this.turn * Math.PI * 2)
    c.translate(0, playerSize * 0.36)
    drawRider(c, {
      size: playerSize,
      time: t,
      air: this.air,
      turns: this.turn,
      grab: Math.sin(this.turn * Math.PI),
      angle,
      light,
      crouch: Math.min(1, this.crouch + this.impact),
      speed: Math.min(1, p.speed / 1000),
      ...outfit,
    })
    c.restore()
    avalanche(c, w, h, w * front * 0.68, h * 0.615 + (y - focusY) * scale, t, p.avalanche)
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
