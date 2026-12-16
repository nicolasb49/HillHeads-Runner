import type { Pose } from '../game/tricks.ts'
import { type Light, mix, titleLight } from './light.ts'

export type RiderStyle = 'sunset' | 'mint' | 'berry'

// Shared by the helmet and the photo editor, in a 26 × 26 box at (-8, -9).
export const faceOutline = 'M-7-5Q3-8 15-8L17-1Q18 15 8 16L0 15Q-7 12-7-5Z'

export interface RiderOptions {
  size: number
  skin?: string
  boardColor?: string
  style: RiderStyle
  face?: HTMLImageElement
  /** Elapsed seconds. Crouch, air and speed are normalized to 0 … 1. */
  time: number
  crouch: number
  air: number
  speed: number
  /** Board pitch, in radians. The caller has already rotated the canvas. */
  angle?: number
  light?: Light
  portrait?: boolean
  grab?: number
  turns?: number
  pose?: Pose
}

type Ctx = CanvasRenderingContext2D
const suits = {
  aurora: { coat: '#238edf', light: '#7effec', dark: '#3442a3', shade: '#242546', scarf: '#61ffcb' },
  solar: { coat: '#f6a723', light: '#fff099', dark: '#b44420', shade: '#553443', scarf: '#fa3855' },
  sunset: { coat: '#c85b3e', light: '#f39961', dark: '#8a3934', shade: '#572b32', scarf: '#ff4933' },
  mint: { coat: '#337e7c', light: '#9dcfb9', dark: '#24545d', shade: '#163747', scarf: '#dca459' },
  berry: { coat: '#805275', light: '#d59b98', dark: '#573754', shade: '#362d45', scarf: '#d95f67' },
}
type Suit = (typeof suits)[RiderStyle] & { rim: string }
const ink = '#142634'
const navy = '#203849'

function outfit(style: keyof typeof suits, light: Light): Suit {
  const s = suits[style]
  const rim = mix(light.glow, light.rim, 0.6)
  // Keep the scarf visible against dark pines as the shell falls into shade.
  if (!light.night) return { ...s, rim }
  return {
    ...s,
    rim,
    coat: mix(s.coat, light.rock, 0.32 * light.night),
    dark: mix(s.dark, light.tree, 0.44 * light.night),
    light: mix(s.light, light.rim, 0.54 * light.night),
  }
}

// Keep the cut cloth and shell shapes in local coordinates. Only the scarf
// silhouette is redrawn each frame, as the wave travels away from its knot.
const cuts = new Map<string, Path2D>()
function shape(d: string) {
  let path = cuts.get(d)
  if (!path) {
    path = new Path2D(d)
    cuts.set(d, path)
  }
  return path
}

function paint(c: Ctx, fill: string | CanvasGradient, d: string) {
  c.fillStyle = fill
  c.fill(shape(d))
}

function helmet(c: Ctx, s: Suit, light: Light, face?: HTMLImageElement) {
  // Deep ear padding, dark shell and a narrow strip of light along the brow.
  paint(c, ink, 'M-17 1Q-20-18-1-18Q15-18 17-4L18 3Q18 17 4 17L-8 15Z')
  paint(c, navy, 'M-17 8C-26-17-2-26 11-16Q14-14 17-8L21-6 21-4L-1 0-12 9Z')
  paint(c, '#3e5663', 'M-16-11Q-8-24 8-18L13-14Q4-17-6-12L-14-6Z')
  paint(c, ink, 'M-11-9L-6-13-4-13-9-9ZM-6-10L-2-13 0-13-4-10Z')
  paint(c, s.rim, 'M-3-19Q10-21 17-8L21-6 21-5 15-7Q10-18-3-19Z')
  paint(c, ink, 'M-19-4Q-4-7 11-6L-1 2-18 4Z')
  paint(c, s.coat, 'M-19-3L-2-5-3-3-19-1Z')
  if (face) {
    // The brow casts a shadow across the portrait. The ear pad, cheek guard
    // and scarf overlap the mask so the photo sits inside the gear.
    c.save()
    c.clip(shape(faceOutline))
    c.drawImage(face, -8, -9, 26, 26)
    const shade = c.createRadialGradient(8, 3, 5, 6, 2, 15)
    shade.addColorStop(0, light.horizon + '26')
    shade.addColorStop(0.62, light.tree + '38')
    shade.addColorStop(1, '#122332dd')
    c.fillStyle = shade
    c.fillRect(-8, -9, 26, 26)
    paint(c, s.rim + '78', 'M15-8Q19 3 14 12L19 9 18-9Z')
    c.restore()
  } else {
    // A single mirrored lens picks up the snowline and warm horizon.
    const glass = c.createLinearGradient(0, -6, 3, 8)
    glass.addColorStop(0, mix(light.zenith, '#77503c', 0.7 * light.warmth))
    glass.addColorStop(0.5, mix(light.sky, light.glow, 0.6 * light.warmth))
    glass.addColorStop(0.76, s.rim)
    glass.addColorStop(1, light.rock)
    paint(c, ink, 'M-6-4Q5-7 19-6Q23 3 19 8L12 9 8 11Q-4 11-6-4Z')
    paint(c, glass, 'M-3-3Q9-6 19-5Q21 2 18 6L13 5 7 9Q-2 8-3-3Z')
    paint(c, light.tree + 'ae', 'M0 5L3 5 5 4 8 1 11 4 13 3 15 1 18 4 19 3 18 6 13 5 7 9Z')
    paint(c, '#ffedd776', 'M-2-3L3-4 0 3-2 0ZM6-4L7-4 4 3Z')
    paint(c, '#fff3ce', 'M13-5L19-5 20 1 18 0 17-4Z')
    paint(c, '#be7052', 'M13 8L18 7 17 10Z')
  }
  paint(c, navy, 'M-18 3L-9-3-6 2-5 11-11 13-16 10Z')
  paint(c, '#3a515c', 'M-18 3L-9-3-13 3-13 8Z')
  paint(c, ink, 'M-14 3L-10 1-8 5-10 10-13 8Z')
  paint(c, s.dark, 'M-16 8Q-4 15 8 15L16 13 13 18 4 21-13 19Z')
  paint(c, s.scarf, 'M-13 12Q0 18 16 13L14 17 9 17 3 21Z')
}

function board(c: Ctx, s: Suit, color?: string) {
  paint(c, ink, 'M-94-11Q-78-4-55-5L61-5Q85-5 97-15 101-15 98-11 89 0 66 0H-63Q-87 0-94-9Z')
  paint(c, s.light, 'M-92-10Q-80-4-53-5L-28-5-42-3Q-81-2-92-10ZM45-5H60Q85-5 97-15 94-8 77-5L56-3Z')
  if (color) {
    paint(c, color, 'M-94-12Q-78-5-55-6L61-6Q85-6 97-16Q92 1 62 1H-63Q-87 1-94-12Z')
    paint(c, ink, 'M-17-6H-8L-14 1H-23ZM-3-6H6L0 1H-9ZM11-6H20L14 1H5Z')
  }
  for (const x of [-32, 30]) {
    c.save()
    c.translate(x, -5)
    paint(c, ink, 'M-11-18L6-18 8-7 16-4Q20-1 16 1L-12 1Z')
    paint(c, '#516370', 'M-12-10L7-12 7-9-12-7ZM-8-2H16L12 0H-9Z')
    paint(c, s.dark, 'M3-9L8-10 11-3 6-3Z')
    c.restore()
  }
}

// Work down each leg from hip to knee, then from knee to the fixed binding.
// The apparent length of each section changes as the knee angles toward us.
function leg(c: Ctx, x: number, y: number, bend: number, front: boolean, edge: string, tuck: number) {
  const ankle = front ? 30 : -32
  const kneeX = front ? 36 + 8 * bend + tuck * 15 : -24 + 9 * bend - tuck * 18
  const kneeY = y * 0.51 - 8 - (front ? 4 : -1) - 14 * tuck
  const base = front ? ink : navy

  function segment(x0: number, y0: number, x1: number, y1: number) {
    c.save()
    c.translate(x0, y0)
    c.rotate(Math.atan2(x0 - x1, y1 - y0))
    c.scale(1, Math.hypot(x1 - x0, y1 - y0) / 40)
  }

  segment(kneeX, kneeY, ankle, -17)
  paint(c, base, 'M-11-3Q-4-15 9-6L12 6 9 30 12 38Q3 42-11 40L-10 29-12 23-10 16Z')
  paint(c, ink, 'M-10 8L-5 12-6 29 6 26-9 33-11 22Z')
  paint(c, edge, 'M9-2L12 6 9 28 7 21Z')
  c.restore()
  segment(x, y, kneeX, kneeY)
  paint(c, base, 'M-14-5Q-4-14 13-6L12 19 10 29 11 40Q7 50-8 46L-13 38-11 26Z')
  paint(c, ink, 'M-14-5L6 4-5 9-4 23-10 36-8 45-13 38-11 26Z')
  paint(c, front ? '#304655' : '#3a5361', 'M6 3L13 1 12 19 8 29 10 15Z')
  if (front) paint(c, edge, 'M10 3L13 2 12 19 10 29 11 40 8 38 9 20Z')
  c.restore()
}

function jacket(c: Ctx, s: Suit) {
  paint(c, s.shade, 'M-20-51Q-35-57-25-67L-7-68 4-59Z')
  paint(c, s.dark, 'M-28-63Q-26-70-6-69L2-61-13-61-21-58Z')
  paint(c, s.coat, 'M-11-66L9-65Q23-56 17-30L18-17 15-12 20 1Q1 9-23 4L-21-9-24-12-19-28Q-23-56-11-66Z')
  paint(c, s.dark, 'M-11-66L-1-58-10-33-4-17 10-24-4-11 12-4-23 4-21-9-24-12-19-28Q-23-56-11-66Z')
  paint(c, s.shade, 'M-16-44L-2-53-14-25-10-17-21-10-17-30Z')
  paint(c, s.light, 'M-7-65L9-65Q23-56 17-31L13-51 8-53 10-46Z')
  paint(c, s.rim, 'M9-65Q21-59 18-43L16-55Z')
  paint(c, s.light, 'M18-17L15-12 20 1 14 2 13-11 4-7Z')
  paint(c, s.shade, 'M-23 1Q-3 4 19-2L20 3Q4 10-24 6Z')
  paint(c, s.dark, 'M7-53L11-32 10-6 8-31Z')
}

function arm(c: Ctx, s: Suit, reach: number, elbow: number, front: boolean) {
  c.save()
  c.rotate(reach)
  const coat = front ? s.dark : s.coat
  const shade = front ? s.shade : s.dark
  paint(c, coat, 'M-7-7Q-2-13 8-9L19-8 30-10Q39-6 36 7L25 9 18 7 4 11Q-12 10-7-7Z')
  paint(c, shade, 'M-6 0L4 5 13 1 10 5 31 2 34 7 25 9 18 7 4 11Q-9 11-6 0Z')
  paint(c, s.light, 'M-7-7Q-1-13 8-9L19-8 4-7Z')
  paint(c, '#e8b485', 'M11-8L14-8 16-2 13 0Z')
  c.translate(30, 0)
  c.rotate(elbow)
  paint(c, ink, 'M22-6L32-6 38-2Q42 2 39 6L34 7 29 3 31 7Q28 9 26 6L21 3Z')
  paint(c, '#425663', 'M26-6L32-6 38-2 31-4Z')
  paint(c, coat, 'M-4-7L5-9 12-7 22-8 26-6 25 6 12 8 6 7Q-10 11-4-7Z')
  paint(c, shade, 'M-3 1L6 4 8 0 12 3 25 0 25 6 12 8 6 7Q-6 11-3 1Z')
  paint(c, s.shade, 'M21-8L26-6 25 6 21 7Z')
  if (front) paint(c, s.light, 'M5-9L12-7 22-8 26-6 12-5Z')
  c.restore()
}

function ribbon(c: Ctx, s: Suit, t: number, wind: number, rotation: number) {
  const length = 140 + 114 * wind
  const wave = (u: number) =>
    u * (12 - 33 * wind) +
    Math.sin(u * 7 - t * 5) * (2 + 11 * u) +
    Math.sin(u * 13 - t * 7) * u * 5 +
    42 *
      (Math.cos(rotation) - Math.cos(rotation - u * 2.3)) *
      Math.min(1, Math.abs(rotation)) *
      Math.sin(rotation * 0.5) ** 2
  const band = (lengthRatio: number, top: number, bottom: number, color: string) => {
    const point = (u: number, edge: number) => {
      const drape = u * (1 - lengthRatio) * (22 + Math.sin(9 * u - 4 * t) * 13)
      c.lineTo(-length * u, wave(u) + drape + edge * (1 - 0.41 * u))
    }
    const count = Math.round(lengthRatio * 28)
    c.beginPath()
    for (let i = 0; i <= count; i++) point(i / 28, top)
    point(lengthRatio - 0.05, 0.5 * (top + bottom))
    for (let i = count; i >= 0; i--) point(i / 28, bottom)
    c.fillStyle = color
    c.fill()
  }
  band(0.64, 3, 10, s.dark)
  band(1, -6, 6, s.scarf)
  band(1, -6, -4.4, s.rim)
}

// Two articulated sleeves with a fixed binding target in deck space.
// Solve both joints at full extension, then ease the angles in with the hips.
function grabArm(
  c: Ctx,
  suit: Suit,
  front: boolean,
  lean: number,
  x: number,
  y: number,
  reach: number,
  elbow: number,
  weight: number,
  target: number,
) {
  const sx = front ? 9 : -9
  const sy = -54
  c.save()
  c.translate(sx, sy)
  if (weight > 0.001) {
    const dx = target - x - sx * Math.cos(lean) + sy * Math.sin(lean)
    const dy = -7 - y - sy * Math.cos(lean) - sx * Math.sin(lean)
    const radius = Math.hypot(dx, dy)
    const half = Math.acos(Math.min(1, radius / 66)) * (front ? -1 : 1)
    const aim = Math.atan2(dy, dx) - half
    reach += (aim - reach) * weight
    elbow += (2 * half - elbow) * weight
    const stretch = 1 + weight * Math.max(0, Math.min(0.23, radius / 66 - 1))
    c.scale(stretch, stretch)
  }
  arm(c, suit, reach - lean, elbow, front)
  c.restore()
}

// Shared by the deck and the trail emitter, in the rider's 200-unit frame.
export function deckPose(pose?: Pose) {
  const { tail = 0, nose = 0, method = 0, rocket = 0 } = pose ?? {}
  const strength = tail + nose + method + rocket
  const tip = 0.62 * tail - 0.62 * nose + 1.15 * method - 1.03 * rocket
  return { strength, tip, pivot: 64, lift: 17 * strength }
}

export function drawRider(c: Ctx, options: RiderOptions) {
  const { size, style, face, time, crouch, air, speed, portrait, angle = 0, light = titleLight } = options
  const s = outfit(options.skin === 'aurora' || options.skin === 'solar' ? options.skin : style, light)
  c.save()
  c.scale(size / 200, size / 200)
  if (portrait) {
    // paintAvatar centers a 0.67 × size square around this point.
    c.translate(0, -142)
    c.scale(3.1, 3.1)
    helmet(c, s, light, face)
  } else {
    const pitch = Math.max(-1, Math.min(1, angle))
    const motion = Math.sin(time * 2.6)
    const { tail = 0, nose = 0, method = 0, rocket = 0 } = options.pose ?? {}
    const { strength, tip, pivot, lift } = deckPose(options.pose)
    const rest = 1 - strength
    const bend = (0.73 * crouch + 0.38 * air + 0.04 * motion) * rest + 0.94 * strength
    const grab = (options.grab ?? 0) * rest
    // Tip the deck around the pelvis. Counter-rotate the shoulders, so
    // each trick has a different silhouette even within a full backflip.
    const lean =
      rest * Math.min(1.05, 0.22 + 0.15 * speed + 0.43 * bend - 0.61 * pitch) -
      0.96 * tail +
      1.02 * nose -
      0.52 * method +
      1.36 * rocket
    const x = (-5 - 10 * bend - 3 * pitch) * rest - 19 * tail + 16 * nose - 3 * method + 9 * rocket
    const y = (-93 + 24 * bend) * rest + grab * 19 - 45 * (tail + nose) - 35 * method - 60 * rocket
    c.translate(0, -pivot)
    c.rotate(tip)
    c.translate(0, pivot - lift)
    board(c, s, options.boardColor)
    const edge = mix('#435461', light.rim, light.night * 0.6)
    leg(c, x + 8, y, bend, true, edge, nose + method - rocket * 0.8)
    leg(c, x - 8, y, bend, false, edge, tail + method - rocket * 0.8)

    c.translate(x, y)
    c.rotate(lean)
    c.save()
    c.translate(-6, -66)
    // Keep the loose end in the slipstream as the neck circles the hips.
    const rotation = (options.turns ?? 0) * 2 * Math.PI
    c.rotate(rotation - lean - tip - (0.57 + 0.39 * air) * pitch)
    ribbon(c, s, time, speed, rotation)
    c.restore()
    const spread = air * (1 - 0.72 * crouch)
    grabArm(
      c,
      s,
      true,
      lean,
      x,
      y,
      1.1 + 0.27 * crouch - 0.55 * spread - 0.11 * pitch - tail * 1.5 - method * 1.62,
      -0.71 - 0.12 * motion - 0.26 * crouch,
      nose + rocket,
      84,
    )
    jacket(c, s)
    const reach = 2.48 + 0.29 * spread + 0.05 * motion - 0.49 * pitch
    const elbow = 0.26 + 0.24 * crouch
    const hand = tail + method + rocket
    c.save()
    c.scale(1 + grab * 0.26, 1 + grab * 0.26)
    grabArm(
      c,
      s,
      false,
      lean,
      x,
      y,
      reach * (1 - grab) + 1.55 * grab + 1.32 * nose,
      elbow * (1 - grab) + 0.61 * grab,
      hand,
      (-84 * tail - 28 * method + 74 * rocket) / Math.max(0.001, hand),
    )
    c.restore()
    c.translate(5, -78)
    c.rotate(-lean - 0.81 * tip - 0.67 * pitch + 0.14 * bend + 0.02 * motion)
    helmet(c, s, light, face)
  }
  c.restore()
}
