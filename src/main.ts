import Phaser from 'phaser'
import './ui/game.css'
import { HillScene } from './game/scene'
import { regionIndex, regions } from './art/light'
import { kmh } from './game/physics'
import { Profiles } from './game/profiles'
import { icon } from './ui/icons'
import { meters, paintAvatar, Panels } from './ui/panels'

const byId = (id: string) => document.getElementById(id)!
const profiles = new Profiles()
const panels = new Panels(profiles, refresh)
const panel = document.querySelector<HTMLDialogElement>('#panel')!
const home = byId('home'),
  hud = byId('hud')
const game = byId('game')
const toast = byId('toast')
const advice = byId('advice'),
  feedback = byId('feedback')
const pointers = new Set<number>()
const pumps = new Set<number>()
let down = false
const pumpButton = byId('pump')
function syncPump() {
  scene.pumping = down || pumps.size > 0
  pumpButton.classList.toggle('active', scene.pumping)
}
let space = false
let banked = 0
let tip = ''
let timer = 0

document.querySelectorAll<HTMLElement>('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon as Parameters<typeof icon>[0])
})

function message(el: HTMLElement, value: string) {
  if (el.textContent !== value) el.textContent = value
}

function syncAudio() {
  const button = home.querySelector('button[data-action=sound]')!
  const label = profiles.sound ? 'Ton ausschalten' : 'Ton einschalten'
  button.setAttribute('aria-label', label)
  button.setAttribute('title', label)
  button.innerHTML = icon(profiles.sound ? 'sound' : 'muted')
}

function refresh() {
  scene.select(profiles.current, profiles.gear)
  message(byId('wallet'), String(profiles.coins))
  paintAvatar(byId('portrait') as HTMLCanvasElement, profiles.current, false, profiles.gear)
  message(byId('best'), meters(profiles.best))
}

profiles.onStorageError = () => {
  // A failed write can coincide with a dialog replacing all its children.
  queueMicrotask(() => (panels.open ? panel : byId('stage')).appendChild(toast))
  toast.hidden = false
  toast.textContent = 'Der Browserspeicher ist voll oder gesperrt. Änderungen gelten nur bis zum Neuladen.'
  clearTimeout(timer)
  timer = window.setTimeout(() => {
    toast.hidden = true
    byId('stage').appendChild(toast)
  }, 4500)
}

const scene = new HillScene({
  ready() {
    scene.audioFx.enabled = profiles.sound
    refresh()
    syncAudio()
    home.hidden = false
  },
  hud(p) {
    if (p.coins > banked) {
      profiles.earn(p.coins - banked)
      banked = p.coins
      byId('coins').animate([{ scale: 1.26 }, { scale: 1 }], { duration: 170 })
    }
    message(byId('coins'), String(p.coins))
    message(byId('distance'), meters(p.distance))
    message(byId('speed'), (scene.waiting ? 0 : kmh(p.speed)) + ' km/h')
    byId('speed').classList.toggle('boost', p.boostLeft > 0)
    message(byId('perfect'), String(p.perfect))
    message(byId('seconds'), String(Math.ceil(p.timeLeft)))
    byId('progress').style.transform = 'scaleX(' + p.timeLeft / p.maxTime + ')'
    const clock = byId('seconds').parentElement!
    clock.classList.toggle('low', p.avalanche > 0)
    clock.classList.toggle('urgent', p.timeLeft <= 5)
    message(byId('region'), regions[regionIndex(p.distance)])
    pumpButton.style.setProperty('--charge', p.pump * 360 + 'deg')
    const ring = byId('rotation')
    ring.hidden = !p.rotating
    ring.style.setProperty('--turn', (p.turns % 1) * 360 + 'deg')
    message(ring.firstElementChild as HTMLElement, Math.ceil(p.turns) + '×')
    const next = p.course.items.find((o) => o.x > p.x && o.x - p.x < Math.max(340, p.vx * 1.1))
    const blocked = next?.kind === 'stone' || next?.kind === 'logs'
    hud.classList.toggle('dark', p.distance % 800 > 205 && p.distance % 800 < 585)
    byId('guide').classList.toggle('go', p.sweetSpot || p.canFlip)
    let hint = ''
    if (scene.waiting)
      hint = matchMedia('(pointer:coarse)').matches
        ? 'Zum Starten gedrückt halten'
        : 'Maustaste oder Leertaste halten'
    else if (p.grinding) hint = 'Grind · ' + Math.floor(p.grindMeters) + ' m'
    else if (p.rotating) hint = p.grab > 0.8 ? 'Indy Grab' : 'Backflip'
    else if (p.canFlip)
      hint = p.turns
        ? 'Tippen für ' + (p.turns + 1) + '×'
        : p.totalFlips === 0
          ? 'Tippen für Salto'
          : 'Salto möglich'
    else if (p.grounded) {
      if (next?.kind === 'gate' && !p.boostLeft) hint = 'Halten zum Ducken'
      else if (p.sweetSpot) hint = 'Jetzt loslassen'
      else if (blocked && !p.boostLeft) hint = scene.held ? 'Loslassen' : 'Antippen zum Springen'
      else if (p.distance < 20) hint = 'Im Tal loslassen'
      else if (p.distance < 110 && !scene.held) hint = 'Bergab halten'
    }
    byId('guide').hidden = !hint
    if (hint !== tip) {
      tip = hint
      message(advice, hint)
    }
  },
  crossing(p) {
    const item = p.encounter!
    const label = byId('crossing')
    const hit = item.result === 'hit'
    label.classList.toggle('hit', hit)
    const awards = {
      ice: 'Eisspur',
      spring: 'Schanze',
      bell: 'Glocke  +5',
      gate: 'Tor',
      logs: 'Holzstapel',
      stone: 'Fels',
    }
    if (!hit && (item.kind === 'stone' || item.kind === 'logs') && item.result !== 'smash') return
    label.textContent = hit ? 'Treffer  −1,5 s' : item.result === 'smash' ? 'Durchbruch' : awards[item.kind]
    label.getAnimations().forEach((a) => a.cancel())
    label.animate(
      [
        { opacity: 0, translate: '0 8px' },
        { opacity: 1, translate: '0 0', offset: 0.18 },
        { opacity: 1, offset: 0.67 },
        { opacity: 0, translate: '0 -12px' },
      ],
      { duration: 930, fill: 'forwards' },
    )
  },
  landing(p, crash) {
    const tricks = []
    if (p.flips) tricks.push((p.flips > 1 ? p.flips + '× ' : '') + 'Backflip')
    if (p.grabbed) tricks.push('Indy')
    if (p.landedGrinds) tricks.push('Grind')
    const trick =
      tricks.join(' + ') ||
      (p.hills >= 2 ? p.hills + ' Hügel' : p.launch > 0.44 ? 'Perfekter Absprung' : 'Sanft gelandet')
    feedback.replaceChildren(crash ? 'Sturz' : trick)
    if (!crash) {
      byId('seconds').parentElement!.animate([{ backgroundColor: '#287760da', scale: 1.09 }, { scale: 1 }], {
        duration: 580,
        easing: 'ease-out',
      })
      const reward = document.createElement('span')
      const chain = p.combo > 1 ? ' · Serie ' + p.combo : ''
      reward.textContent = '+' + Number(p.bonus.toFixed(1)).toLocaleString('de-DE') + ' s' + chain
      feedback.append(reward)
    }
    feedback.getAnimations().forEach((a) => a.cancel())
    feedback.animate(
      [
        { opacity: 0, translate: '0 18px', scale: 0.78 },
        { opacity: 1, translate: '0 0', scale: 1.04, offset: 0.12 },
        { opacity: 1, translate: '0 -3px', scale: 1, offset: 0.7 },
        { opacity: 0, translate: '0 -18px', scale: 1 },
      ],
      { duration: 1280, easing: 'ease-out', fill: 'forwards' },
    )
  },
  finish(p, speed) {
    clearControls()
    const result = {
      rider: profiles.current.id,
      distance: Math.floor(p.distance),
      speed: kmh(speed),
      perfect: p.perfect,
    }
    const record = result.distance > profiles.best
    scene.audioFx.cue(record && !p.crashed ? 'record' : 'over')
    profiles.save(result)
    message(byId('best'), meters(profiles.best))
    panels.result(
      result,
      record,
      p.coins,
      p.totalFlips,
      p.crashed,
      p.trickScore,
      p.bestTrick,
      p.passed,
      p.hits,
    )
  },
})

function clearControls() {
  scene.run?.cancelInput()
  pointers.clear()
  pumps.clear()
  down = false
  syncPump()
  space = false
  scene.held = false
}

function start() {
  panels.hide()
  clearControls()
  home.hidden = true
  hud.hidden = false
  feedback.textContent = ''
  byId('crossing').textContent = ''
  banked = 0
  scene.startRun(profiles.gear.levels)
}

function pause() {
  if (!scene.run || scene.paused) return
  clearControls()
  scene.freeze()
  panels.pause(profiles.sound)
}

function resume() {
  clearControls()
  scene.paused = false
  panels.hide()
}

function menu() {
  clearControls()
  scene.home()
  if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur()
  refresh()
  panels.hide()
  home.hidden = false
  hud.hidden = true
}

panel.addEventListener('cancel', (e) => {
  if (!scene.run) return
  e.preventDefault()
  if (scene.run.over) menu()
  else resume()
})
panel.addEventListener('close', () => {
  if (panels.open || !scene.run || !scene.paused) return
  if (scene.run.over) menu()
  else resume()
})

document.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLElement>('[data-action]')
  if (!button) return
  const action = button.dataset.action!
  scene.audioFx.unlock()
  if (action !== 'start') scene.audioFx.cue('click')
  switch (action) {
    case 'sound':
      profiles.toggleAudio()
      scene.audioFx.setEnabled(profiles.sound)
      syncAudio()
      if (panels.open) panels.pause(profiles.sound)
      if (profiles.sound) scene.audioFx.cue('click')
      break
    case 'start':
      start()
      break
    case 'pause':
      pause()
      break
    case 'resume':
      resume()
      break
    case 'home':
      menu()
      break
    default:
      panels.handle(action, button)
  }
})

window.addEventListener('keydown', (e) => {
  if (panel.open) {
    if (scene.run?.over && e.code === 'Space' && !e.repeat && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      start()
    }
    return
  }
  if (e.code === 'KeyF' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else
      void byId('stage')
        .requestFullscreen?.()
        .catch(() => {})
    return
  }
  if (e.code === 'ArrowDown' && scene.run && !scene.paused) {
    e.preventDefault()
    if (!e.repeat) {
      down = true
      syncPump()
    }
    return
  }
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault()
    if (!e.repeat) pause()
    return
  }
  if (e.code !== 'Space' || (e.target instanceof HTMLButtonElement && !scene.run)) return
  e.preventDefault()
  if (e.repeat) return
  scene.audioFx.unlock()
  if (!scene.run && !home.hidden) return start()
  if (scene.run && !scene.paused) {
    space = true
    scene.press()
  }
})
window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowDown') {
    down = false
    syncPump()
    return
  }
  if (e.code !== 'Space') return
  space = false
  scene.held = !!pointers.size
})

for (const el of [pumpButton, game]) {
  el.addEventListener('pointerdown', (e) => {
    if (!scene.run || scene.paused || (el === game ? e.button !== 2 : e.button !== 0)) return
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    pumps.add(e.pointerId)
    syncPump()
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    el.addEventListener(name, (e) => {
      if (pumps.delete(e.pointerId)) syncPump()
    })
  }
}
game.addEventListener('pointerdown', (e) => {
  if (!scene.run || scene.paused || e.button !== 0) return
  e.preventDefault()
  game.setPointerCapture(e.pointerId)
  pointers.add(e.pointerId)
  scene.press()
})
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
  game.addEventListener(type, (e) => {
    pointers.delete(e.pointerId)
    scene.held = space || !!pointers.size
  })
}
game.addEventListener('contextmenu', (e) => e.preventDefault())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
window.addEventListener('blur', pause)

document.fonts.load('500 16px "Manrope Variable"')
new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  scene: [scene],
  backgroundColor: '#344760',
  width: window.innerWidth,
  height: window.innerHeight,
  scale: { mode: Phaser.Scale.NONE },
  // We own the fixed-step accumulator. Phaser's startup smoothing would
  // otherwise stretch the first descent on displays below its target rate.
  fps: { smoothStep: false },
  banner: false,
  audio: { noAudio: true },
  input: { keyboard: false, mouse: false, touch: false },
  render: { clearBeforeRender: false, antialias: true },
})

// Test-only controls for deterministic input replays.
if (import.meta.env.DEV) {
  Object.assign(window, {
    render_game_to_text() {
      const p = scene.run
      return JSON.stringify({
        mode: panel.open ? panel.className : p ? 'run' : 'home',
        coordinates: 'world px, right and down',
        wallet: profiles.coins,
        gear: profiles.gear,
        obstacles: p?.course.items.filter((o) => o.x > p.x - 100 && o.x < p.x + 2200),
        pickups: p?.pickups.filter((c) => c.x < p.x + 1800),
        rider: p && {
          waiting: scene.waiting,
          coins: p.coins,
          x: p.x,
          y: p.y,
          vx: p.vx,
          vy: p.vy,
          grounded: p.grounded,
          passed: p.passed,
          hits: p.hits,
          turns: p.turns,
          crashed: p.crashed,
          spinRate: p.spinRate,
          boostLeft: p.boostLeft,
          pump: p.pump,
          zoom: scene.view.camera.zoom,
          ready: p.canFlip,
          sweetSpot: p.sweetSpot,
          airtimeLeft: p.airtimeLeft,
          grab: p.grab,
          avalanche: p.avalanche,
          region: regions[regionIndex(p.distance)],
          grinding: p.grinding,
          trickScore: p.trickScore,
          bestTrick: p.bestTrick,
          pendingFlips: p.pendingFlips,
          rail: [p.railStart, p.railEnd, p.railY(p.railStart)],
          flips: p.totalFlips,
          combo: p.combo,
          time: p.timeLeft,
          distance: p.distance,
        },
      })
    },
    advanceTime(ms: number) {
      scene.game.loop.sleep()
      for (let left = ms; left > 0; left -= 1000 / 60) {
        const dt = Math.min(left, 1000 / 60)
        if (left > 1000 / 60) scene.update(0, dt)
        else scene.game.step(scene.t * 1000, dt)
      }
    },
  })
}
