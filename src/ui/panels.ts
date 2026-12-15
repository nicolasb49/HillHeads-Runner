import { drawRider, type RiderStyle } from '../art/rider'
import { type Profile, type Profiles, type Score } from '../game/profiles'
import { icon } from './icons'
import { cropPhoto } from './crop'
import './panels.css'

const format = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })
export const meters = (n: number) => format.format(Math.floor(n)) + ' m'
const palettes: Record<RiderStyle, string> = { sunset: 'Orange', mint: 'Türkis', berry: 'Violett' }
const button = (action: string, label: string, symbol: Parameters<typeof icon>[0], css = 'pill') =>
  `<button data-action="${action}" class="${css}">${icon(symbol)}${label}</button>`
const close =
  '<button class="round" data-action="close" aria-label="Schließen">' + icon('close') + '</button>'

export function paintAvatar(canvas: HTMLCanvasElement, profile: Profile, full = false) {
  const c = canvas.getContext('2d')!
  const w = canvas.width,
    h = canvas.height
  const size = full ? h * 0.94 : h / 0.67
  function paint(face?: HTMLImageElement) {
    c.clearRect(0, 0, w, h)
    c.save()
    c.translate(full ? w * 0.55 : w * 0.47, full ? h * 0.967 : h * 0.5 + 0.71 * size)
    drawRider(c, {
      size,
      style: profile.style,
      time: 0,
      speed: 0.3,
      air: 0,
      crouch: 0,
      portrait: !full,
      face,
    })
    c.restore()
  }
  paint()
  if (profile.face) {
    const face = new Image()
    face.onload = () => {
      if (canvas.dataset.profile === profile.id) paint(face)
    }
    canvas.dataset.profile = profile.id
    face.src = profile.face
  } else delete canvas.dataset.profile
}

export class Panels {
  private el = document.querySelector<HTMLDialogElement>('#panel')!
  private input = document.querySelector<HTMLInputElement>('#upload')!
  private profiles: Profiles
  private onChange: () => void

  constructor(profiles: Profiles, onChange: () => void) {
    this.profiles = profiles
    this.onChange = onChange
    this.input.addEventListener('change', () => this.edit())
    this.el.addEventListener('click', (e) => {
      if (
        e.target === this.el &&
        (e.clientX < this.el.offsetLeft ||
          e.clientX > this.el.offsetLeft + this.el.offsetWidth ||
          e.clientY < this.el.offsetTop ||
          e.clientY > this.el.offsetTop + this.el.offsetHeight)
      )
        this.el.close()
    })
  }

  get open() {
    return this.el.open
  }
  hide() {
    this.el.close()
  }

  private show(title: string, html: string, kind: string, closeButton = close) {
    this.el.className = kind
    this.el.innerHTML = `<header><h2 id="heading">${title}</h2>${closeButton}</header>${html}`
    if (!this.el.open) this.el.showModal()
    this.el.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true })
  }

  help() {
    this.show(
      'So spielst du',
      `
      <p class="intro">Fahre in 50 Sekunden so weit wie möglich.</p>
      <ol class="guide">
        <li>${icon('downhill')}<div><h3>Bergab gedrückt halten</h3>Halte die Leertaste, die linke Maustaste oder den Bildschirm gedrückt, um Tempo aufzubauen.</div></li>
        <li>${icon('uphill')}<div><h3>Im Tal loslassen</h3>Mit Schwung hebst du am nächsten Hügel ab. Halte in der Luft erneut gedrückt, um schneller zu sinken.</div></li>
        <li>${icon('star')}<div><h3>Perfekt landen</h3>Triff den nächsten Abhang im passenden Winkel. Das gibt Tempo und bis zu 2 Sekunden extra.</div></li>
      </ol>
      ${button('start', 'Spielen', 'play', 'primary')}`,
      'help',
    )
  }

  riders(error = '') {
    const p = this.profiles.current
    const list = this.profiles.all
    this.show(
      'Deine Figuren',
      `
      <div class="showcase"><canvas width="550" height="360"></canvas></div>
      <div class="selected"><h3></h3>${p.face ? `<button aria-label="Figur löschen" data-action="delete">${icon('trash')}</button>` : ''}</div>
      ${
        p.face
          ? `<div class="suits">${Object.entries(palettes)
              .map(
                ([v, n]) =>
                  `<button class="${v}" data-color="${v}" data-action="style" aria-pressed="${v === p.style}" aria-label="${n}">${v === p.style ? icon('check') : ''}</button>`,
              )
              .join('')}</div>`
          : ''
      }
      <div class="roster">${list.map((r, i) => `<button data-action="select" data-index="${i}" aria-pressed="${r === p}"><canvas width="124" height="124"></canvas><span></span></button>`).join('')}</div>
      <p role="alert"></p>
      <footer>${button('upload', 'Eigenes Foto', 'plus')}${button('close', 'Fertig', 'check', 'primary')}</footer>
      <p class="note">Fotos bleiben auf diesem Gerät.</p>`,
      'riders',
    )
    this.el.querySelector('h3')!.textContent = p.name
    this.el.querySelector('[role=alert]')!.textContent = error
    paintAvatar(this.el.querySelector('.showcase canvas')!, p, true)
    this.el.querySelectorAll<HTMLButtonElement>('.roster button').forEach((el, i) => {
      el.querySelector('span')!.textContent = list[i].name
      paintAvatar(el.querySelector('canvas')!, list[i])
      if (list[i] === p) el.scrollIntoView({ block: 'nearest', inline: 'center' })
    })
  }

  private async edit() {
    const file = this.input.files?.[0]
    this.input.value = ''
    if (!file) return
    try {
      const result = await cropPhoto(file)
      if (!result) return
      this.profiles.add(result.name, result.face)
      this.onChange()
      this.riders()
    } catch (e) {
      this.riders(e instanceof Error ? e.message : 'Das Foto konnte nicht geladen werden.')
    }
  }

  handle(action: string, el: HTMLElement) {
    switch (action) {
      case 'close':
        this.hide()
        break
      case 'riders':
        this.riders()
        break
      case 'scores':
        this.scores()
        break
      case 'help':
        this.help()
        break
      case 'upload':
        this.input.click()
        break
      case 'delete':
        this.show(
          'Figur löschen?',
          `<p>Das Foto wird entfernt. Die gefahrenen Strecken bleiben anonym in der Bestenliste.</p>
        <footer>${button('riders', 'Abbrechen', 'close')}${button('remove', 'Löschen', 'trash', 'primary')}</footer>`,
          'delete',
        )
        break
      case 'select':
      case 'style':
      case 'remove':
        if (action === 'select') this.profiles.select(this.profiles.all[Number(el.dataset.index)])
        if (action === 'style') this.profiles.changeStyle(el.dataset.color as RiderStyle)
        if (action === 'remove') this.profiles.removeCurrent()
        this.onChange()
        this.riders()
        this.el
          .querySelector<HTMLElement>(
            action === 'style' ? '.suits [aria-pressed=true]' : '.roster [aria-pressed=true]',
          )
          ?.focus({ preventScroll: true })
        break
    }
  }

  scores() {
    const scores = this.profiles.scores
    this.show(
      'Bestenliste',
      scores.length
        ? `
      <ol class="ranking">${scores
        .map(
          (s, i) => `<li><b>${i + 1}</b><canvas width="90" height="90"></canvas><span></span>
        <small>${icon('star')}${s.perfect}</small><strong>${meters(s.distance)}</strong></li>`,
        )
        .join('')}</ol>
      <p class="note">Top 10 auf diesem Gerät · Sterne für perfekte Landungen</p>`
        : `<div class="empty">${icon('cup')}<h3>Noch keine Abfahrten</h3><p>Hol dir den ersten Platz auf diesem Gerät.</p></div>
        ${button('start', 'Spielen', 'play', 'primary')}`,
      'scores',
    )
    this.el.querySelectorAll('.ranking li').forEach((li, i) => {
      const p = this.profiles.find(scores[i].rider)
      li.querySelector('span')!.textContent = p?.name ?? 'Gast'
      if (p) paintAvatar(li.querySelector('canvas')!, p)
    })
  }

  pause(sound: boolean) {
    this.show(
      'Pause',
      `
      ${button('resume', 'Weiter', 'play', 'primary')}
      <footer>${button('start', 'Neustart', 'again')}${button('home', 'Menü', 'home')}</footer>`,
      'pause',
      `<button class="round" data-action="sound" aria-label="${sound ? 'Ton ausschalten' : 'Ton einschalten'}">${icon(sound ? 'sound' : 'muted')}</button>`,
    )
  }

  result(s: Score, record: boolean) {
    this.show(
      record ? 'Neuer Rekord!' : 'Zeit vorbei!',
      `
      <div class="result-score">${icon(record ? 'cup' : 'flag')}${meters(s.distance)}</div>
      <div class="summary"><div><strong>${s.speed} km/h</strong>Höchsttempo</div><div><strong>${s.perfect}</strong>${s.perfect === 1 ? 'Perfekte Landung' : 'Perfekte Landungen'}</div></div>
      ${button('start', 'Nochmal', 'again', 'primary')}
      <footer>${button('home', 'Menü', 'home')}${button('scores', 'Bestenliste', 'cup')}</footer>`,
      'result',
      '',
    )
  }
}
