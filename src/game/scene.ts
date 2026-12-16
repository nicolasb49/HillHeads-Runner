import { appearance, type Gear } from './gear'
import Phaser from 'phaser'
import { Alps, flurries } from '../art/alps'
import { drawMenu, type Outfit } from '../art/menu'
import { daylight, titleLight } from '../art/light'
import { TrackingView } from '../art/run'
import type { Trick } from './tricks'
import { MAX_SPEED, RunPhysics, Terrain, type RunEvent } from './physics'
import { GameSound } from './sound'
import type { Profile } from './profiles'

const STEP = 1 / 120
type Hooks = {
  ready: () => void
  hud: (physics: RunPhysics) => void
  landing: (run: RunPhysics, crash: boolean) => void
  crossing: (run: RunPhysics) => void
  finish: (physics: RunPhysics, maxSpeed: number) => void
}

// Phaser owns the display list, frame clock and canvas. A single Canvas game
// object draws the continuous vector terrain without uploading per-frame textures.
class Panorama extends Phaser.GameObjects.GameObject {
  private alps = new Alps()
  private gameScene: HillScene
  private valley = document.createElement('canvas').getContext('2d', { alpha: false })!

  constructor(scene: HillScene) {
    super(scene, 'Panorama')
    this.gameScene = scene
  }

  renderCanvas(renderer: Phaser.Renderer.Canvas.CanvasRenderer) {
    const c = renderer.currentContext
    const scene = this.gameScene
    const { w, h, ratio, t, outfit, run } = scene
    c.save()
    c.scale(ratio, ratio)
    const travel = run ? scene.view.camera.x : 0
    const elevation = run ? scene.view.camera.elevation : 0
    const light = run ? daylight(run.distance) : titleLight
    // Keep fast foreground animation sharp. When frame time is tight
    // composite the distant layers on a smaller, opaque backing surface.
    if (run && scene.detail < 1) {
      const bg = this.valley
      const scale = Math.min(ratio, Math.sqrt(320_000 / (w * h))) * scene.detail
      const width = Math.ceil(w * scale)
      const height = Math.ceil(h * scale)
      if (bg.canvas.width !== width || bg.canvas.height !== height) {
        bg.canvas.width = width
        bg.canvas.height = height
      }
      bg.setTransform(width / w, 0, 0, height / h, 0, 0)
      this.alps.draw(bg, w, h, travel, elevation, t, light, false)
      c.drawImage(bg.canvas, 0, 0, w, h)
    } else this.alps.draw(c, w, h, travel, elevation, t, light, !run)
    if (run) scene.view.draw(c, w, h, t, run, outfit, light)
    else drawMenu(c, w, h, t, outfit)
    flurries(c, w, h, t, travel, run ? scene.view.rush : 0)
    c.restore()
  }
}

export class HillScene extends Phaser.Scene {
  w = 1
  h = 1
  ratio = 1
  detail = 1
  private resolution = 1
  private frameCost = 0
  private frames = 0
  t = 0
  run?: RunPhysics
  outfit: Outfit = { style: 'sunset' }
  view = new TrackingView()
  audioFx = new GameSound()
  paused = false
  move?: Trick
  pumping = false
  held = false
  private pressed = false
  press() {
    if (!this.held) this.pressed = true
    this.held = true
  }
  private hooks: Hooks
  private elapsed = 0
  private maxSpeed = 0

  constructor(hooks: Hooks) {
    super({ key: 'HillHeads' })
    this.hooks = hooks
  }

  create() {
    this.add.existing(new Panorama(this))
    const container = document.getElementById('game')!
    const resize = () => {
      this.w = container.clientWidth || 1
      this.h = container.clientHeight || 1
      this.resizeCanvas()
    }
    resize()
    // Only lower the resolution of the artwork, never the DOM or the
    // physics tick. Measure sustained frame cost, not one expensive frame.
    this.events.on('preupdate', (_t: number, delta: number) => {
      if (!this.run || this.paused || delta > 100 || delta <= 0) return
      this.frameCost += delta
      if (++this.frames < 22) return
      const average = this.frameCost / this.frames
      this.frameCost = this.frames = 0
      if (average <= 20) return
      if (this.detail === 1) this.detail = 0.94
      else if (this.resolution > 0.76) {
        this.detail = 0.82
        this.resolution = Math.max(0.76, this.resolution - 0.12)
        this.resizeCanvas()
      }
    })
    const observer = new ResizeObserver(resize)
    observer.observe(container)
    this.events.once('shutdown', () => observer.disconnect())
    this.hooks.ready()
  }

  private resizeCanvas() {
    const scale = this.run ? this.resolution : 1
    this.ratio = scale * Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4_000_000 / (this.w * this.h)))
    this.scale.resize(Math.round(this.w * this.ratio), Math.round(this.h * this.ratio))
  }

  select(profile: Profile, gear: Gear) {
    const outfit: Outfit = { style: profile.style, ...appearance(gear) }
    this.outfit = outfit
    if (profile.face) {
      const img = new Image()
      img.onload = () => {
        outfit.face = img
      }
      img.src = profile.face
    }
  }

  startRun(levels: Gear['levels']) {
    const seed = import.meta.env.DEV ? new URLSearchParams(location.search).get('seed') : null
    this.run = new RunPhysics(
      new Terrain(seed === null ? Math.floor(Math.random() * 2 ** 31) : Number(seed)),
      levels,
    )
    this.view = new TrackingView(this.run)
    if (this.resolution !== 1) this.resizeCanvas()
    this.elapsed = 0
    this.maxSpeed = 0
    this.paused = false
    this.move = undefined
    this.pumping = this.pressed = this.held = false
    this.audioFx.cue('start')
    this.hooks.hud(this.run)
  }

  freeze() {
    this.paused = true
    this.move = undefined
    this.pumping = this.pressed = this.held = false
    this.audioFx.ride(0, false, false)
  }

  home() {
    this.freeze()
    this.run = undefined
    if (this.resolution !== 1) this.resizeCanvas()
    this.paused = false
  }

  private effect(event: RunEvent, run: RunPhysics) {
    this.view.event(event, run)
    if (event !== 'touch' && event !== 'lift')
      this.audioFx.cue(event === 'grind' ? 'coin' : event === 'crash' ? 'land' : event)
    if (event === 'perfect') this.audioFx.chord(run.combo, run.flips + run.landedMoves.length > 1)
    if (event === 'perfect' || event === 'crash') this.hooks.landing(run, event === 'crash')
  }

  update(_time: number, delta: number) {
    if (this.paused) return
    const dt = Math.min(0.09, delta / 1000)
    this.t += dt
    const p = this.run
    if (!p) return
    this.elapsed += dt
    while (this.elapsed >= STEP && !p.over) {
      this.view.camera.beforeStep(p)
      const wasTurning = p.rotating
      const previousWindow = p.releaseTurn
      const moves = p.line.pending.length
      const event = p.step(STEP, this.held, this.pressed, this.pumping, this.move)
      this.move = undefined
      if (p.line.pending.length > moves) this.audioFx.cue('trick', moves)
      for (const coin of p.collected) this.view.coin(coin.x, coin.y)
      if (p.collected.length) this.audioFx.cue('coin')
      if (!wasTurning && p.rotating) this.audioFx.cue('turn')
      if (p.releaseTurn && !previousWindow) this.audioFx.cue('release')
      this.pressed = false
      this.maxSpeed = Math.max(p.speed, this.maxSpeed)
      if (event) this.effect(event, p)
      if (p.ringPassed) {
        this.view.ring(p)
        this.hooks.crossing(p)
        this.audioFx.cue('bell')
      }
      if (p.encounter) {
        this.view.encounter(p)
        this.hooks.crossing(p)
        this.audioFx.cue(
          p.encounter.result === 'hit' ? 'bump' : p.encounter.kind === 'bell' ? 'bell' : 'pass',
        )
      }
      this.elapsed -= STEP
    }
    this.view.update(p, dt, this.held || this.pumping, p.over ? 1 : this.elapsed / STEP, this.w, this.h)
    this.hooks.hud(p)
    if (p.over) {
      this.freeze()
      this.hooks.finish(p, this.maxSpeed)
    } else
      this.audioFx.ride(Math.min(1, (p.speed / MAX_SPEED) ** 0.78), p.grounded, this.pumping, p.avalanche)
  }
}
