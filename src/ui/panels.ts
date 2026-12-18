import {
  appearance,
  prices,
  skills,
  skillKeys,
  skins,
  skinKeys,
  type Gear,
  type Skill,
  type Skin,
} from '../game/gear'
import { directions, moves, type Pose } from '../game/tricks'
import { Alps } from '../art/alps'
import { titleLight } from '../art/light'
import { type Ctx, gradient, oval } from '../art/shapes'
import { drawRider, type RiderStyle } from '../art/rider'
import { type Profile, type Profiles, type Score } from '../game/profiles'
import { icon } from './icons'
import { cropPhoto } from './crop'
import './panels.css'
import './modes.css'

const format = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 })
export const meters = (n: number) => format.format(Math.floor(n)) + ' m'
const palettes: Record<RiderStyle, string> = { sunset: 'Kupfer', mint: 'Petrol', berry: 'Pflaume' }
const button = (action: string, label: string, symbol: Parameters<typeof icon>[0], css = 'pill') =>
  `<button data-action="${action}" class="${css}">${icon(symbol)}${label}</button>`
const close =
  '<button class="round" data-action="close" aria-label="Schließen">' + icon('close') + '</button>'

const preview = new Alps()

function drawPreview(c: Ctx, w: number, h: number) {
  preview.draw(c, w, h, 0, 0, 0, titleLight, true)
  c.beginPath()
  c.moveTo(0, h)
  c.lineTo(0, h * 0.79)
  c.bezierCurveTo(w * 0.26, h * 0.73, w * 0.6, h * 0.94, w, h * 0.79)
  c.lineTo(w, h)
  c.fillStyle = gradient(c, h * 0.79, h, titleLight.rim, titleLight.snow, titleLight.shade)
  c.fill()
  oval(c, '#2c405b47', w * 0.46, h * 0.9, h * 0.5, h * 0.013)
}

export function paintAvatar(
  canvas: HTMLCanvasElement,
  profile: Profile,
  full = false,
  gear?: Gear,
  preview?: Skin,
) {
  const c = canvas.getContext('2d')!
  const w = canvas.width,
    h = canvas.height
  const size = full ? h * 0.81 : h / 0.67
  function paint(face?: HTMLImageElement) {
    c.clearRect(0, 0, w, h)
    c.save()
    if (full) drawPreview(c, w, h)
    c.translate(full ? w * 0.51 : w * 0.47, full ? h * 0.9 : h * 0.5 + 0.71 * size)
    drawRider(c, {
      size,
      style: profile.style,
      ...(gear ? appearance(gear, preview) : {}),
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
    // A cached menu can hold an outdated wallet after playing the other mode.
    window.addEventListener('pageshow', (event) => {
      if (event.persisted && !document.getElementById('home')!.hidden) location.reload()
    })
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

  private show(title: string, html: string, kind: string, accessory = close) {
    this.el.className = kind
    this.el.innerHTML = `<header><h2 id="heading">${title}</h2>${accessory}</header>${html}`
    if (!this.el.open) this.el.showModal()
    this.el.querySelector<HTMLElement>('[autofocus]')?.focus({ preventScroll: true })
  }

  shop(preview?: Skin) {
    const g = this.profiles.gear
    const coin = '<i class="gold"></i>'
    const classic = this.profiles.mode === 'classic'
    if (classic) preview ??= g.suit ?? 'aurora'
    const upgrades = skillKeys
      .map((k) => {
        const level = g.levels[k],
          price = prices[level]
        return `<button class="upgrade" data-action="upgrade" data-key="${k}" ${price === undefined || price > g.coins ? 'disabled' : ''}>
        <span>${skills[k][0]} <small>${level}/3</small><small>${skills[k][1]} je Stufe</small></span>
        <b>${price === undefined ? 'Max.' : coin + price}</b></button>`
      })
      .join('')
    const item = preview && skins[preview]
    const owned = preview && g.owned.includes(preview)
    const active = item && g[item.slot] === preview
    const styles =
      preview && item
        ? `
      <div class="try"><canvas width="820" height="400"></canvas></div>
      <div class="swatches">${skinKeys.map((k) => `<button data-action="try" data-key="${k}" aria-pressed="${preview === k}"><i style="background:${skins[k].color}"></i>${skins[k].name}</button>`).join('')}</div>
      <p>${item.slot === 'board' ? 'Snowboard' : 'Outfit'} · ${item.name}</p>
      <button class="primary" data-action="equip" data-key="${preview}" ${!owned && item.price > g.coins ? 'disabled' : ''}>
      ${active ? 'Ablegen' : owned ? 'Ausrüsten' : 'Kaufen & nutzen ' + coin + item.price}</button>`
        : ''
    this.show(
      'Shop',
      `
      ${classic ? `<div class="tabs">Guthaben<b>${coin}${g.coins}</b></div>` : `<div class="tabs"><button data-action="shop" aria-pressed="${!preview}">Upgrades</button><button data-action="try" data-key="${preview ?? 'aurora'}" aria-pressed="${!!preview}">Styles</button><b>${coin}${g.coins}</b></div>`}
      ${preview ? styles : upgrades}
      <p class="note">${classic ? 'Jedes Board fährt gleich schnell.' : 'Upgrades gelten nur im Freestyle-Modus.'}</p>`,
      'shop',
    )
    if (preview) paintAvatar(this.el.querySelector('canvas')!, this.profiles.current, true, g, preview)
  }

  help() {
    if (this.profiles.mode === 'classic') {
      return this.show(
        'So spielst du',
        `
      <p class="intro">Du startest mit 50 Sekunden. Perfekte Landungen geben dir bis zu zwei Sekunden zurück.</p>
<ol class="guide">
<li>${icon('downhill')}<div><h3>Bergab halten</h3>Halte die Piste, die linke Maustaste oder die Leertaste gedrückt.</div></li>
<li>${icon('uphill')}<div><h3>Im Tal loslassen</h3>Die goldenen Pfeile zeigen dir, wann du Schwung für den Sprung mitnehmen kannst.</div></li>
<li>${icon('star')}<div><h3>Auf dem Abhang landen</h3>Drücke im Flug erneut, um schneller zu sinken. Triff den Hang im passenden Winkel für Tempo und Zeit.</div></li>
<li>${icon('bag')}<div><h3>Dein Look</h3>Folge Münzbögen und triff Glocken für neue Outfits und Boards.</div></li>
      </ol>
      ${button('start', 'Spielen', 'play', 'primary')}`,
        'help',
      )
    }
    this.show(
      'So spielst du',
      `
      <p class="intro">Du hast 50 Sekunden. Lande Tricks für mehr Zeit und Tempo.</p>
      <div class="poses">
        ${directions.map((key) => `<div><canvas aria-hidden="true" width="220" height="180"></canvas><kbd>${moves[key].arrow}</kbd>${moves[key].name}</div>`).join('')}
      </div>
      <ol class="guide">
        <li>${icon('downhill')}<div><h3>Springen und drehen</h3>Tippe auf die Piste oder drücke die Leertaste. Halte für einen Salto gedrückt. Lass beim goldenen Bogen los, sonst riskierst du einen Sturz.</div></li>
        <li>${icon('star')}<div><h3>Tricks kombinieren</h3>Nutze im Flug die Pfeiltasten oder tippe auf die Pfeile. Jede Richtung zählt einmal. Grinds und Tricks im Ring erhöhen den Multiplikator. Die Landung im Schnee sichert deine Punkte.</div></li>
        <li>${icon('uphill')}<div><h3>Schwung holen</h3>Halte bergab ↓ zum Ducken. Lass in der Mulde los. Mit dem Doppelpfeil oder der rechten Maustaste sinkst du im Flug schneller.</div></li>
        <li>${icon('clock')}<div><h3>Hindernisse durchbrechen</h3>Ein Treffer kostet Tempo und 1,5 Sekunden. Leuchtet die Boardspitze, kannst du durchfahren.</div></li>
      </ol>
      ${button('start', 'Spielen', 'play', 'primary')}`,
      'help',
    )
    this.el.querySelectorAll<HTMLCanvasElement>('.poses canvas').forEach((canvas, index) => {
      const c = canvas.getContext('2d')!
      c.translate(116, 140)
      const pose: Pose = { tail: 0, nose: 0, method: 0, rocket: 0 }
      pose[directions[index]] = 1
      drawRider(c, {
        size: 146,
        style: this.profiles.current.style,
        ...appearance(this.profiles.gear),
        air: 1,
        time: 0,
        speed: 0,
        crouch: 0,
        pose,
      })
    })
  }

  riders(error = '') {
    const p = this.profiles.current
    const list = this.profiles.all
    this.show(
      'Deine Figuren',
      `
      <div class="showcase" aria-hidden="true"><canvas width="820" height="400"></canvas></div>
      ${
        p.face
          ? `<div class="selected">
              <h3></h3>
              <div class="suits" role="group" aria-label="Jackenfarbe">${Object.entries(palettes)
                .map(
                  ([v, n]) =>
                    `<button class="${v}" data-color="${v}" data-action="style" aria-pressed="${v === p.style}" aria-label="${n}" title="${n}">${v === p.style ? icon('check') : ''}</button>`,
                )
                .join('')}</div>
              <button class="round" aria-label="Figur löschen" data-action="delete">${icon('trash')}</button>
            </div>`
          : ''
      }
      <div class="roster">${list.map((r, i) => `<button data-action="select" data-index="${i}" aria-pressed="${r === p}"><canvas width="124" height="124"></canvas><span></span></button>`).join('')}</div>
      <p role="alert"></p>
      <footer>${button('upload', 'Eigenes Foto', 'plus')}${button('close', 'Fertig', 'check', 'primary')}</footer>
      <p class="note">Fotos bleiben auf diesem Gerät.</p>`,
      'riders',
    )
    if (p.face) this.el.querySelector('h3')!.textContent = p.name
    this.el.querySelector('[role=alert]')!.textContent = error
    paintAvatar(this.el.querySelector('.showcase canvas')!, p, true, this.profiles.gear)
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
      case 'upgrade':
        if (this.profiles.mode === 'classic') break
        this.profiles.upgrade(el.dataset.key as Skill)
        this.onChange()
        this.shop()
        break
      case 'equip':
        this.profiles.equip(el.dataset.key as Skin)
        this.onChange()
        this.shop(el.dataset.key as Skin)
        break
      case 'shop':
      case 'try':
        this.shop(el.dataset.key as Skin | undefined)
        break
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
      const avatar = li.querySelector('canvas')!
      if (p) paintAvatar(avatar, p)
      else avatar.outerHTML = icon('mountain')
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

  classicResult(s: Score, record: boolean, coins: number) {
    this.show(
      record ? 'Neuer Rekord' : 'Zeit abgelaufen',
      `
      <div class="result-score">${format.format(Math.floor(s.distance))} <small>m</small></div>
      <p class="loot">+${coins} ${coins === 1 ? 'Münze' : 'Münzen'}</p>
      <div class="summary"><div><strong>${s.speed} km/h</strong>Höchsttempo</div><div><strong>${s.perfect}</strong>${s.perfect === 1 ? 'Perfekte Landung' : 'Perfekte Landungen'}</div></div>
      ${button('start', 'Nochmal', 'again', 'primary')}
      <footer>${button('home', 'Menü', 'home')}${button('scores', 'Bestenliste', 'cup')}</footer>`,
      'result',
      icon(record ? 'cup' : 'flag'),
    )
  }

  result(
    s: Score,
    record: boolean,
    coins: number,
    flips: number,
    failedTurns: number,
    score: number,
    best: number,
    passed: number,
    hits: number,
  ) {
    const crashed = failedTurns > 0
    const hint =
      failedTurns % 1 < 0.5
        ? failedTurns < 1
          ? 'Für einen kleinen Sprung reicht ein kurzer Tipp.'
          : 'Du hast zu weit gedreht. Lass beim goldenen Bogen los.'
        : 'Das Board war noch nicht unten. Starte die Drehung früher oder halte etwas länger.'
    this.show(
      crashed ? 'Salto misslungen' : record ? 'Neuer Rekord' : 'Von der Lawine eingeholt',
      `
      ${crashed ? `<p>${record ? 'Neuer Rekord · ' : ''}${hint}</p>` : ''}
      <div class="result-score">${format.format(Math.floor(s.distance))} <small>m</small></div>
      <p>${passed} ${passed === 1 ? 'Hindernis' : 'Hindernisse'} gemeistert · ${hits} Treffer</p>
      <p class="loot">+${coins} ${coins === 1 ? 'Münze' : 'Münzen'} · ${flips} ${flips === 1 ? 'Backflip' : 'Backflips'}</p>
      ${score ? `<p>${format.format(score)} Trickpunkte · Beste Kombo ${format.format(best)}</p>` : ''}
      <div class="summary"><div><strong>${s.speed} km/h</strong>Höchsttempo</div><div><strong>${s.perfect}</strong>${s.perfect === 1 ? 'Perfekte Landung' : 'Perfekte Landungen'}</div></div>
      ${button('start', 'Nochmal', 'again', 'primary')}
      <footer>${button('home', 'Menü', 'home')}${button('scores', 'Bestenliste', 'cup')}</footer>`,
      'result',
      icon(record ? 'cup' : 'flag'),
    )
  }
}
