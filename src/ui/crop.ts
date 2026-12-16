import { faceOutline } from '../art/rider'
import { icon } from './icons'
import './crop.css'

type Point = { x: number; y: number }
type Profile = { name: string; face: string }

const SIZE = 384
const HALF = SIZE / 2
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

const markup = `
  <form class="crop-form">
    <header class="crop-header">
      <h2 id="crop-title">Foto zuschneiden</h2>
      <button type="button" class="round crop-cancel" aria-label="Abbrechen" title="Abbrechen">${icon('close')}</button>
    </header>
    <div class="crop-frame">
      <canvas width="${SIZE}" height="${SIZE}" tabindex="0" autofocus
        aria-label="Bildausschnitt" aria-describedby="crop-help"></canvas>
      <svg viewBox="-8 -9 26 26" aria-hidden="true">
        <path fill-rule="evenodd" d="M-8 -9h26v26H-8Z ${faceOutline}"/>
        <path fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" d="${faceOutline}"/>
      </svg>
    </div>
    <div class="crop-settings">
      <p id="crop-help">Verschiebe das Foto mit dem Finger, der Maus oder den Pfeiltasten.</p>
      <div class="crop-tools">
        <button type="button" data-zoom="-0.1" aria-label="Verkleinern">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path stroke="currentColor" stroke-width="1.5" d="M4 12h16"/></svg>
        </button>
        <input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom">
        <button type="button" data-zoom="0.1" aria-label="Vergrößern">${icon('plus')}</button>
        <button type="button" class="round crop-rotate" aria-label="Um 90 Grad nach rechts drehen" title="Drehen">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path fill="none" stroke="currentColor" stroke-width="1.5" d="M20 5v6h-6M20 11a8 8 0 1 0-2 6"/>
          </svg>
        </button>
      </div>
      <label class="crop-name">Name
        <input type="text" required maxlength="16" placeholder="Dein Name" autocomplete="off">
      </label>
      <button type="submit" class="primary crop-save">${icon('check')} Figur speichern</button>
    </div>
  </form>`

/** Keep the exported square intact. The helmet-shaped guide only overlays the preview. */
function setupPreview(dialog: HTMLDialogElement, image: HTMLImageElement) {
  const canvas = dialog.querySelector('canvas')!
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) throw new Error('Das Foto lässt sich in diesem Browser nicht bearbeiten.')
  const slider = dialog.querySelector<HTMLInputElement>('input[type=range]')!
  const fit = SIZE / Math.min(image.naturalWidth, image.naturalHeight)
  let zoom = 1
  let turns = 0
  let x = 0
  let y = 0

  const draw = () => {
    const w = image.naturalWidth * fit * zoom
    const h = image.naturalHeight * fit * zoom
    const limitX = ((turns % 2 ? h : w) - SIZE) / 2
    const limitY = ((turns % 2 ? w : h) - SIZE) / 2
    x = clamp(x, -limitX, limitX)
    y = clamp(y, -limitY, limitY)
    context.fillStyle = '#fffefa'
    context.fillRect(0, 0, SIZE, SIZE)
    context.save()
    context.translate(HALF + x, HALF + y)
    context.rotate((turns * Math.PI) / 2)
    context.drawImage(image, -w / 2, -h / 2, w, h)
    context.restore()
    slider.value = String(zoom)
    slider.setAttribute('aria-valuetext', Math.round(100 * zoom) + ' %')
  }

  // Keep the source pixel beneath the moving pinch midpoint or wheel cursor.
  const transform = (scale: number, from = { x: 0, y: 0 }, to = from) => {
    const next = clamp(scale, 1, 4)
    x = to.x + ((x - from.x) * next) / zoom
    y = to.y + ((y - from.y) * next) / zoom
    zoom = next
    draw()
  }
  const point = (event: MouseEvent): Point => {
    const box = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - box.left) * SIZE) / box.width - HALF,
      y: ((event.clientY - box.top) * SIZE) / box.height - HALF,
    }
  }
  const touches = new Map<number, Point>()
  const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
  canvas.onpointerdown = (event) => {
    if (event.button !== 0 || touches.size >= 2) return
    canvas.setPointerCapture(event.pointerId)
    touches.set(event.pointerId, point(event))
  }
  canvas.onpointermove = (event) => {
    const prev = touches.get(event.pointerId)
    if (!prev) return
    const next = point(event)
    touches.set(event.pointerId, next)
    if (touches.size === 1) {
      transform(zoom, prev, next)
    } else {
      const other = [...touches.values()].find((p) => p !== next)!
      const ratio = distance(next, other) / Math.max(1, distance(prev, other))
      transform(zoom * ratio, midpoint(prev, other), midpoint(next, other))
    }
  }
  const release = (event: PointerEvent) => touches.delete(event.pointerId)
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release
  canvas.onwheel = (event) => {
    event.preventDefault()
    transform(zoom * Math.exp(-event.deltaY * 0.002), point(event))
  }
  canvas.onkeydown = (event) => {
    const step = event.shiftKey ? 24 : 5
    switch (event.key) {
      case 'ArrowUp':
        y -= step
        break
      case 'ArrowDown':
        y += step
        break
      case 'ArrowLeft':
        x -= step
        break
      case 'ArrowRight':
        x += step
        break
      default:
        return
    }
    event.preventDefault()
    draw()
  }
  slider.oninput = () => transform(slider.valueAsNumber)
  dialog.querySelectorAll<HTMLButtonElement>('[data-zoom]').forEach((button) => {
    button.onclick = () => transform(zoom + Number(button.dataset.zoom))
  })
  dialog.querySelector<HTMLButtonElement>('.crop-rotate')!.onclick = () => {
    turns = (turns + 1) % 4
    const oldX = x
    x = -y
    y = oldX
    draw()
  }
  draw()
  return canvas
}

export async function cropPhoto(file: File): Promise<Profile | null> {
  const supported = file.type
    ? /^image\/(jpeg|png|webp|avif|heif|heic)$/i.test(file.type)
    : /\.(jpe?g|png|webp|avif|heif|heic)$/i.test(file.name)
  if (!file.size || !supported) {
    throw new Error('Wähle ein Foto aus, zum Beispiel als JPG, PNG oder WebP.')
  }
  if (file.size > 25 * 1024 * 1024) throw new Error('Wähle ein Foto mit höchstens 25 MB.')

  const image = new Image()
  const dialog = document.createElement('dialog')
  image.src = URL.createObjectURL(file)
  try {
    await image.decode().catch(() => {
      throw new Error('Das Foto ließ sich nicht öffnen. Probiere eine JPG- oder PNG-Datei.')
    })
    dialog.className = 'crop-dialog'
    dialog.setAttribute('aria-labelledby', 'crop-title')
    dialog.innerHTML = markup
    const canvas = setupPreview(dialog, image)
    const name = dialog.querySelector<HTMLInputElement>('input[type=text]')!
    document.body.append(dialog)
    return await new Promise<Profile | null>((resolve, reject) => {
      let profile: Profile | null = null
      dialog.onclose = () => resolve(profile)
      dialog.onkeydown = dialog.onkeyup = (event) => event.stopPropagation()
      dialog.querySelector<HTMLButtonElement>('.crop-cancel')!.onclick = () => dialog.close()
      name.oninput = () => name.setCustomValidity('')
      dialog.querySelector('form')!.onsubmit = (event) => {
        event.preventDefault()
        if (!name.value.trim()) {
          name.setCustomValidity('Gib deiner Figur einen Namen.')
          name.reportValidity()
          return
        }
        try {
          profile = { name: name.value.trim(), face: canvas.toDataURL('image/jpeg', 0.9) }
        } catch {
          reject(new Error('Das Foto konnte nicht gespeichert werden.'))
        }
        dialog.close()
      }
      dialog.showModal()
    })
  } finally {
    dialog.remove()
    URL.revokeObjectURL(image.src)
  }
}
