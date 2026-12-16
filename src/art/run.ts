import { highline, obstacle, trickRing } from './trailside'
import { FALL, PX_PER_METER, type RunPhysics, type RunEvent, type Terrain } from '../game/physics'
import { deckPose, drawRider } from './rider'
import { type Ctx, line, oval, polygon, random, sparkle } from './shapes'
import type { Outfit } from './menu'
import { type Light, mix } from './light'
import { avalanche, serac } from './weather'
import { fir } from './forest'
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
    const { y, slope, relief, reliefSlope } = terrain.sample(x)
    edge.lineTo(x, y)
    wind.lineTo(x, y + 16 + Math.max(0, 36 * reliefSlope) + 11 * Math.sin(x / 104))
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
  // Long blue shadows drift across the warm side of each snowfield.
  // Clip them to the surface, just like the contact shadow of the rider.
  for (let i = Math.floor(left / 740) - 1; i * 740 < right + 400; i++) {
    const rand = random(Math.imul(i, 611729))
    const x = 740 * (i + rand())
    const y = terrain.sample(x).y
    const width = 145 + 330 * rand()
    c.save()
    c.translate(x, y)
    c.rotate(-0.49)
    const shadeBand = c.createLinearGradient(0, -width, 0, width)
    shadeBand.addColorStop(0, deep + '00')
    shadeBand.addColorStop(0.5, deep + '2a')
    shadeBand.addColorStop(1, deep + '00')
    c.fillStyle = shadeBand
    c.fillRect(-1200, -width, 1750, width * 2)
    polygon(c, deep + '10', -1200, -width * 0.56, 450, -width * 0.1, 0, 0, -940, width * 0.07)
    c.restore()
  }
  // Small streaks of spindrift, stationary in world space.
  for (let i = Math.floor(left / 260); i * 260 < right; i++) {
    const rand = random(Math.imul(i, 970087))
    for (let j = 0; j < 8; j++) {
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

// A fan of powder continues along the tangent of the impact, catching
// the light for half a second as the rider pulls ahead.
function touchdown(c: Ctx, burst: Burst) {
  const u = burst.age / burstLife
  const rand = random(121)
  c.save()
  c.translate(burst.x, burst.y)
  c.rotate(burst.angle)
  const reach = 1 - (1 - u) ** 3
  const strength = Math.min(1.45, 0.8 + burst.flips * 0.25)
  c.globalAlpha = (1 - u) ** 1.5
  c.strokeStyle = '#fff9ce'
  c.lineWidth = 3.5
  c.beginPath()
  c.ellipse(0, 0, 36 + reach * 146, 6 + reach * 16, 0, 0, Math.PI * 2)
  c.stroke()
  for (let i = 0; i < 20; i++) {
    const length = (38 + rand() * 134) * strength * reach
    const h = Math.sin(u * Math.PI) * (8 + 65 * rand()) * strength
    const r = (8 + 23 * rand()) * (1 - u * u)
    oval(c, i % 3 ? '#fffbf180' : '#f5ffffa6', -length, -h, r * 1.8, r * 0.67, 0.44)
  }
  for (let i = 0; i < 10 + burst.flips * 10; i++) {
    const vx = (rand() - 0.34) * 360
    const vy = (0.32 + rand()) * (burst.flips ? 240 : 135)
    const size = (3 + rand() * 8) * (1 - u)
    sparkle(c, vx * u, -vy * u + 100 * u * u, size, i % 3 ? '#fff' : '#ffe076')
  }
  c.restore()
}

// Only a live boost lets the board break through an obstacle. Its leading
// edge fades with the remaining protection, independently of the speed trail.
function bowWave(c: Ctx, p: RunPhysics, size: number, t: number) {
  c.save()
  c.rotate(p.angle)
  c.scale(size / 100, size / 100)
  c.translate(0, -36)
  const fade = Math.min(1, p.boostLeft * 3)
  c.globalAlpha = fade * 0.94
  const edge = c.createLinearGradient(36, 0, 74, 0)
  edge.addColorStop(0, '#fff8c300')
  edge.addColorStop(1, '#fffce9f7')
  c.fillStyle = edge
  c.beginPath()
  c.moveTo(20, -58)
  c.bezierCurveTo(84, -38, 88, 18, 42, 37)
  c.bezierCurveTo(76, 11, 69, -32, 20, -58)
  c.fill()
  for (let i = 0; i < 7; i++) {
    const phase = (i / 7 + t * 1.24) % 1
    const angle = -0.85 + ((i * 13) % 7) * 0.26
    c.globalAlpha = fade * Math.sin(Math.PI * phase)
    const x = 70 * Math.cos(angle) - phase ** 2 * 72
    const y = 44 * Math.sin(angle) - 6
    line(c, '#fffae8', 2, x, y, x - 5 - phase * 10, y)
  }
  c.restore()
}

const worldScale = (w: number, h: number, zoom: number) =>
  Math.min(h / 760, w / Math.max(760, Math.min(1570, (w / h) * 920))) * zoom
const boardSize = (scale: number) => Math.max(92, Math.min(171, 74 / scale))
const pivotRatio = 0.36

export class TrackingView {
  readonly camera: RideCamera
  rush = 0
  private crouch = 0
  private air = 0
  private trail: Particle[] = []
  private emission = 0
  private impact = 0
  private burst?: Burst
  private ringFlash?: { x: number; y: number; age: number }
  private crossing?: { x: number; y: number; age: number; hit: boolean }
  private collected: { x: number; y: number; age: number }[] = []
  private wake: { x: number; y: number; life: number }[] = []
  private motion =
    typeof matchMedia === 'undefined' || !matchMedia('(prefers-reduced-motion: reduce)').matches

  constructor(run?: RunPhysics) {
    this.camera = new RideCamera(run)
  }

  // Trace the actual path, including the board's orbit through a flip.
  // Samples expire in seconds, so the streak length is independent of FPS.
  private drawWake(c: Ctx, p: RunPhysics) {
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
      for (const point of this.wake) c.lineTo(point.x, point.y - point.life * (k ? 42 : 13))
      for (let i = this.wake.length - 1; i >= 0; i--) {
        const point = this.wake[i]
        c.lineTo(point.x, point.y + point.life * (k ? -31 : 14))
      }
      c.fill()
    }
    c.restore()
  }

  coin(x: number, y: number) {
    this.collected.push({ x, y, age: 0 })
  }

  ring(p: RunPhysics) {
    this.ringFlash = { x: p.ringX, y: p.ringY, age: 0 }
  }

  encounter(p: RunPhysics) {
    const o = p.encounter!
    this.crossing = { x: o.x, y: o.y - o.height * 0.72, age: 0, hit: o.result === 'hit' }
    if (o.result === 'hit') this.impact = 0.85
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
    if (!leaving) this.impact = 0.42 + 0.46 * (1 - p.landingQuality)
    if (event === 'perfect')
      this.burst = { x: p.x, y: p.y, angle: p.angle, flips: p.flips + p.landedMoves.length, age: 0 }
  }

  update(p: RunPhysics, dt: number, held: boolean, alpha: number, w: number, h: number) {
    this.camera.update(p, alpha, dt)
    if (this.motion) this.rush = ease(this.rush, Math.min(1, Math.max(0, (p.speed - 970) / 1300)), 6, dt)
    this.crouch = ease(
      this.crouch,
      p.grounded
        ? Math.max(p.pump, p.boostLeft > 0 ? 0.66 : Math.min(0.48, p.speed / 1800))
        : p.rotating
          ? 0.84
          : held
            ? 0.32
            : 0,
      p.grounded ? 15 : 19,
      dt,
    )
    this.air = ease(this.air, p.grounded ? 0 : Math.min(1, p.airtimeLeft * 5), 18, dt)
    this.impact *= Math.exp(-10 * dt)
    if (this.ringFlash) {
      this.ringFlash.age += dt
      if (this.ringFlash.age >= 0.43) this.ringFlash = undefined
    }
    if (this.crossing) {
      this.crossing.age += dt
      if (this.crossing.age > 0.45) this.crossing = undefined
    }
    for (const point of this.collected) point.age += dt
    while (this.collected.length && this.collected[0].age > 0.28) this.collected.shift()
    for (const point of this.wake) point.life -= dt
    this.wake = this.wake.filter((point) => point.life > 0)
    if (this.motion && (p.boostLeft > 0 || p.rotating || p.grinding || p.line.active)) {
      // Follow both centres of rotation, then sample the rear edge of
      // the deck. A nose grab lifts the emitter away from the contact point.
      const { x, y, angle, pose, turns, zoom } = this.camera
      const { tip, pivot, lift } = deckPose(pose)
      const unit = boardSize(worldScale(w, h, zoom)) / 200
      const radius = 200 * pivotRatio
      const rot = angle - turns * 2 * Math.PI
      const deck = rot + tip
      const along = -76,
        below = pivot - lift - 6
      const dx = radius * Math.sin(angle) - (radius - pivot) * Math.sin(rot)
      const dy = -radius * Math.cos(angle) + (radius - pivot) * Math.cos(rot)
      this.wake.push({
        x: x + unit * (dx + along * Math.cos(deck) - below * Math.sin(deck)),
        y: y - 1 + unit * (dy + along * Math.sin(deck) + below * Math.cos(deck)),
        life: p.rotating ? 0.2 : p.combo >= 3 ? 0.36 : 0.26,
      })
    }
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
    const scale = worldScale(w, h, zoom)
    const front = w / h < 0.9 ? Math.max(0.25, anchor) : anchor
    const left = x - (w * front) / scale
    const right = left + w / scale
    const bottom = focusY + (0.4 * h) / scale + 90
    const playerSize = boardSize(scale)
    c.save()
    c.translate(-left * scale, h * 0.615 - focusY * scale)
    c.scale(scale, scale)

    for (let i = Math.floor((left - 110) / 250); i * 250 < right + 60; i++) {
      if (p.course.items.some((item) => Math.abs(item.x - i * 250) < 190)) continue
      if (i % 16 === 0) {
        const at = i * 250
        if (at > 0) marker(c, at, p.terrain.sample(at).y, t, light)
        continue
      }
      const rand = random(Math.imul(i, 94267))
      if (rand() > 0.26) continue
      const base = i * 250 + rand() * 67
      const stand = Math.min(1, Math.abs(x - base - 52) / 270)
      c.save()
      c.globalAlpha = 0.16 + stand * 0.75
      for (let k = 0; k < 3; k++) {
        const u = base + k * 49
        const height = 95 + rand() * (k === 1 ? 284 : 149)
        const root = p.terrain.sample(u).y + 18
        if (light.ice < 1) fir(c, u, root, height * (1 - light.ice), i * 3 + k, light.forest, light.rock)
        if (light.ice > 0) serac(c, u, root, height * light.ice, light)
      }
      c.restore()
    }
    if (p.railStart < right && p.railEnd > left) highline(c, p, light, t)
    if (
      p.ringX > left - 140 &&
      p.ringX < right + 140 &&
      p.ringX >= p.x - 150 &&
      p.ringX !== this.ringFlash?.x
    )
      trickRing(c, p.ringX, p.ringY, t, Math.min(1, 1 + (p.ringX - p.x) / 150))
    if (this.ringFlash) {
      const { x: rx, y: ry, age } = this.ringFlash
      trickRing(c, rx, ry, t, 1 - age / 0.43, age / 0.43)
    }
    snowfield(c, p.terrain, left, right, bottom, light)
    for (const item of p.course.items)
      if (item.x >= left - 160 && item.x < right + 160) obstacle(c, item, p, light, t)
    for (const coin of p.pickups) {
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
    if (p.rotating && !p.crashed) {
      // Keep the timing cue beside the deck. A warm segment marks the
      // upcoming release, even when the player's eyes track the rider.
      const turn = this.camera.turns % 1
      const release = !!p.releaseTurn
      const radius = playerSize * 0.79
      const top = -Math.PI * 0.5
      const turnAngle = Math.PI * 2
      const sweep = (color: string, from: number, to: number, stroke: number) => {
        c.beginPath()
        c.strokeStyle = color
        c.lineWidth = stroke
        c.arc(0, 0, radius, top - turnAngle * from, top - turnAngle * to, true)
        c.stroke()
      }
      c.save()
      c.translate(x, y - playerSize * pivotRatio)
      c.lineCap = 'round'
      c.globalAlpha = Math.min(1, p.spinRate * 4)
      sweep('#15364559', 0, 1, 3.8)
      sweep('#fffdf3cc', turn - 0.24, turn, 3.4)
      sweep(
        release ? '#ffbd39' : '#ffecc2',
        -p.landingTolerance + 0.01,
        p.landingTolerance - 0.06,
        release ? 7 : 4,
      )
      const a = top - turn * turnAngle
      oval(c, release ? '#ffad28' : '#fff', radius * Math.cos(a), radius * Math.sin(a), 6.2)
      if (release) {
        const halo = c.createRadialGradient(0, 0, 0, 0, 0, radius)
        halo.addColorStop(0, '#ffdc7f00')
        halo.addColorStop(1, '#ffdf794c')
        oval(c, halo, 0, 0, radius)
        sparkle(c, 0, -radius, 14, '#fffada')
      }
      c.restore()
    }
    if (p.sweetSpot) {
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
    if (this.crossing) {
      const { x: cx, y: cy, age, hit } = this.crossing
      const u = age / 0.45
      const rand = random(324)
      for (let i = 0; i < 16; i++) {
        c.globalAlpha = 1 - u
        const dx = cx + (rand() - 0.25) * u * 210,
          dy = cy - rand() * u * 175 + 100 * u * u
        if (hit) oval(c, '#ee7659', dx, dy, (1 - u) * 7)
        else sparkle(c, dx, dy, rand() * 10 + 3, i % 2 ? '#ffcd57' : '#fffbe6')
      }
      c.globalAlpha = 1
    }
    c.translate(x, y - 1)
    if (p.boostLeft && this.motion && !p.rotating) bowWave(c, p, playerSize, t)
    c.rotate(angle)
    // Rotate around the tucked rider’s centre of mass.
    c.translate(0, -playerSize * pivotRatio)
    c.rotate(-this.camera.turns * Math.PI * 2)
    c.translate(0, playerSize * pivotRatio)
    drawRider(c, {
      size: playerSize,
      time: t,
      air: this.air,
      grab: this.camera.grab,
      turns: this.camera.turns,
      pose: this.camera.pose,
      angle,
      light,
      crouch: Math.min(1, this.crouch + this.impact),
      speed: Math.min(1, p.speed / 2_000),
      ...outfit,
    })
    c.restore()
    avalanche(c, w, h, w * front, h * 0.615 + (y - focusY) * scale, t, p.avalanche)
  }
}
