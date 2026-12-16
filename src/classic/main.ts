import Phaser from 'phaser'
import './ui/game.css'
import { HillScene } from './game/scene'
import { regionIndex, regions } from './art/light'
import { kmh } from './game/physics'
import { Profiles } from '../game/profiles'
import { icon } from '../ui/icons'
import { meters, paintAvatar, Panels } from '../ui/panels'

const byId = (id: string) => document.getElementById(id)!
const profiles = new Profiles()
const panels = new Panels(profiles, refresh, 'classic')
const panel = document.querySelector<HTMLDialogElement>('#panel')!
const home = byId('home'),
  hud = byId('hud')
const game = byId('game')
const toast = byId('toast')
const advice = byId('advice'),
  feedback = byId('feedback')
const pointers = new Set<number>()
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
    clock.classList.toggle('low', p.timeLeft <= 12)
    byId('warning').hidden = !p.features.avalanche
    clock.classList.toggle('urgent', p.timeLeft <= 5)
    message(byId('region'), regions[regionIndex(p.distance)])
    hud.classList.toggle('dark', p.distance % 800 > 205 && p.distance % 800 < 585)
    const release = p.sweetSpot && scene.held
    byId('guide').classList.toggle('go', release)
    let hint = ''
    if (scene.waiting)
      hint = matchMedia('(pointer:coarse)').matches
        ? 'Zum Starten gedrückt halten'
        : 'Maustaste oder Leertaste halten'
    else if (p.distance < 100) {
      if (release) hint = 'Jetzt loslassen'
      else if (!p.grounded && !scene.held) hint = 'Drücken zum Sinken'
      else if (p.grounded && p.vy > 0) hint = scene.held ? 'Im Tal loslassen' : 'Bergab halten'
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
    label.textContent = item.kind === 'ice' ? 'Eisspur' : 'Glocke  +5'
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
  landing(p) {
    feedback.replaceChildren(
      p.flightMeters >= 22 ? 'Weitsprung · ' + Math.floor(p.flightMeters) + ' m' : 'Perfekt',
    )
    byId('seconds').parentElement!.animate([{ backgroundColor: '#287760da', scale: 1.09 }, { scale: 1 }], {
      duration: 580,
      easing: 'ease-out',
    })
    const reward = document.createElement('span')
    const chain = p.combo > 1 ? ' · Serie ' + p.combo : ''
    reward.textContent = '+' + Number(p.bonus.toFixed(1)).toLocaleString('de-DE') + ' s' + chain
    feedback.append(reward)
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
    scene.audioFx.cue(record ? 'record' : 'over')
    profiles.save(result)
    message(byId('best'), meters(profiles.best))
    panels.classicResult(result, record, p.coins)
  },
})

function clearControls() {
  pointers.clear()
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
  scene.startRun()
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
  if (e.code === 'Escape' || e.code === 'KeyP') {
    e.preventDefault()
    if (!e.repeat) pause()
    return
  }
  if (e.code !== 'Space' || (e.target instanceof HTMLButtonElement && !scene.run)) return
  e.preventDefault()
  if (e.repeat) return
  scene.audioFx.unlock()
  if (!scene.run && !home.hidden) start()
  if (scene.run && !scene.paused) {
    space = true
    scene.press()
  }
})
window.addEventListener('keyup', (e) => {
  if (e.code !== 'Space') return
  space = false
  scene.held = !!pointers.size
})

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
