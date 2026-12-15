export type RiderStyle = 'sunset' | 'mint' | 'berry'

export interface RiderOptions {
  size: number
  style: RiderStyle
  face?: HTMLImageElement
  /** Elapsed seconds. Crouch, air and speed are normalized to 0 … 1. */
  time: number
  crouch: number
  air: number
  speed: number
  portrait?: boolean
}

const suits = {
  sunset: {
    coat: '#ff711c',
    light: '#ffb831',
    dark: '#e7401a',
    scarf: '#ff3524',
    fold: '#bb1e34',
    sky: '#542585',
    horizon: '#ff4a24',
    sun: '#ffdb4f',
    mountain: '#8a3055',
  },
  mint: {
    coat: '#16cbb2',
    light: '#8affcb',
    dark: '#00899a',
    scarf: '#ffac22',
    fold: '#ea581c',
    sky: '#193784',
    horizon: '#0dbbcc',
    sun: '#d3ff93',
    mountain: '#13668e',
  },
  berry: {
    coat: '#9950fa',
    light: '#d596ff',
    dark: '#6524b7',
    scarf: '#ff388c',
    fold: '#b51565',
    sky: '#431178',
    horizon: '#fd27a6',
    sun: '#ffb45c',
    mountain: '#77217f',
  },
}

type Suit = (typeof suits)[RiderStyle]
type Ctx = CanvasRenderingContext2D
const ink = '#102541'
const blue = '#244569'
const ice = '#9bceea'
const cream = '#fffdf1'

// Only static outlines go into this cache. All motion comes from local transforms.
const shapes = new Map<string, Path2D>()
function shape(d: string) {
  let path = shapes.get(d)
  if (!path) {
    path = new Path2D(d)
    shapes.set(d, path)
  }
  return path
}

function paint(c: Ctx, d: string, fill: string | CanvasGradient, width = 0, stroke = ink) {
  const path = shape(d)
  if (fill) {
    c.fillStyle = fill
    c.fill(path)
  }
  if (width) {
    c.lineWidth = width
    c.strokeStyle = stroke
    c.stroke(path)
  }
}

function goggles(c: Ctx, s: Suit) {
  // One curved lens wraps around the nose. Clip both the reflected peaks and glints.
  const lens =
    'M-18 -9 Q7 -19 53 -16 Q62 -16 60 -3 L58 9 Q56 18 46 18 L39 17 Q32 11 26 19 C22 26 -6 28 -15 20 Q-22 14 -23 1 Q-24 -6 -18 -9Z'
  const mirror = c.createLinearGradient(0, -16, 5, 23)
  mirror.addColorStop(0, s.sky)
  mirror.addColorStop(0.5, s.horizon)
  mirror.addColorStop(0.84, s.sun)
  mirror.addColorStop(1, s.horizon)
  paint(c, lens, mirror, 10)
  c.save()
  c.clip(shape(lens))
  paint(c, 'M-27 4 L-13 12 -3 6 6 12 20 1 36 11 46 5 54 11 63 2 65 30 -27 33Z', s.mountain)
  paint(c, 'M4 13 L20 1 16 8 12 8 10 11Z M36 11 L46 5 45 9 42 8Z', s.sun)
  paint(c, 'M-28 10 L-9 18 9 15 18 17 42 8 55 14 67 8 66 29 -28 30Z', '#28184e9c')
  paint(
    c,
    'M-23 27 L-2 -23 17 -24 -8 30Z M-5 30 L20 -23 24 -22 0 30Z M40 24 L60 -20 65 -17 49 23Z',
    '#fff8d643',
  )
  paint(c, 'M-18 2 Q-19 -5 -12 -6 L2 -10 M8 -11 L11 -11.5 M48 -13 L53 -13', '', 3.2, cream)
  paint(c, 'M-10 18 Q2 24 18 18', '', 1.6, '#ffdcc9')
  c.restore()
  paint(c, lens, '', 1.8, '#051932')
}

function helmet(c: Ctx, s: Suit, face?: HTMLImageElement) {
  // Padded shell and the shaded lower rim.
  paint(c, 'M-51 -6 L47 -12 Q59 16 47 37 Q36 55 9 55 L-14 54 Q-53 53 -51 -6Z', ink, 4)
  paint(
    c,
    'M-49 27 Q-60 12 -54 -14 C-43 -70 36 -72 54 -18 L57 -9 Q58 -4 52 -4 Q12 -3 -20 19 L-27 39 Q-41 41 -49 27Z',
    cream,
    4.5,
  )
  paint(c, 'M-48 24 C-61 -3 -45 -36 -22 -45 Q-41 -29 -31 -7 L-10 7 -25 30 -33 36Z', '#c4e6f5')
  paint(c, 'M-28 -44 Q-12 -54 8 -52 Q25 -46 36 -16 L14 -9 Q7 -34 -10 -40Z', s.coat)
  paint(c, 'M-25 -45 Q-14 -51 2 -51 Q17 -46 28 -26 Q8 -45 -25 -45Z', s.light)
  paint(c, 'M17 -49 Q31 -43 43 -17', '', 3.3, s.coat)
  paint(c, 'M-41 -23 L-38 -28 M-36 -18 L-33 -23', '', 3, blue)
  paint(c, 'M-30 -19 L-20 -34 -15 -28 -11 -32 -1 -19Z', ink)
  paint(c, 'M-25 -24 L-20 -31 -15 -24 -20 -26Z M-14 -26 L-11 -29 -7 -23Z', cream)
  // Wide woven strap behind the lens.
  paint(c, 'M-55 -10 L-9 -4 -13 14 -54 9 Q-58 3 -55 -10Z', blue, 3.5)
  paint(c, 'M-54 -5 L-19 -1 -20 4 -54 0Z', s.coat)
  paint(c, 'M-48 -10 L-41 -9 -43 10 -50 9Z', '#6494b6', 2)
  paint(c, 'M-48 12 Q-35 3 -21 16 L-7 42 Q-15 52 -34 46 Q-51 41 -48 12Z', blue, 3.5)
  paint(c, 'M-43 17 Q-35 11 -29 16 L-21 34 Q-25 43 -36 38 Q-44 34 -43 17Z', '#3c6591')
  paint(c, 'M-39 21 L-36 29', '', 3.5, '#689bc1')
  if (face) {
    c.beginPath()
    c.arc(10, 8, 42, 0, 2 * Math.PI)
    c.lineWidth = 8
    c.strokeStyle = ink
    c.stroke()
    c.save()
    c.clip()
    c.drawImage(face, -32, -34, 84, 84)
    c.restore()
    return
  }
  paint(c, 'M-22 5 L45 -5 Q57 3 52 21 C57 40 33 53 12 52 C-9 52 -24 43 -25 29Z', '#ffbc80', 3.5)
  paint(c, 'M-22 15 L51 7 Q54 19 51 24 Q26 16 22 30 Q-2 39 15 50 Q-15 50 -22 31Z', '#f5935c')
  paint(c, 'M-28 9 L-14 18 -13 35 -20 30 -19 38 Q-29 31 -28 9Z', '#592637', 2.5)
  goggles(c, s)
  paint(c, 'M-9 34 Q-4 30 3 33 M43 28 L47 27', '', 5, '#fc6760')
  paint(c, 'M27 27 Q32 20 36 25 Q39 31 30 30Z', '#ff985e')
  paint(c, 'M29 26 L32 25', '', 2.5, '#ffe1a3')
  paint(c, 'M10 35 Q21 38 32 33 C32 45 16 50 10 35Z', '#421f35', 2.5)
  paint(c, 'M17 41 Q21 37 28 39 Q24 44 17 41Z', '#ff6880')
}

function board(c: Ctx, s: Suit) {
  paint(
    c,
    'M-91 -12 Q-96 -19 -87 -18 Q-69 -12 -48 -12 L55 -12 Q73 -12 90 -21 Q100 -24 94 -14 Q84 -1 61 -1 L-64 -1 Q-81 -1 -91 -12Z',
    ink,
    3,
  )
  paint(c, 'M-88 -15 Q-71 -9 -53 -9 L58 -9 Q78 -10 92 -18 Q86 -5 61 -5 L-63 -5 Q-80 -5 -88 -15Z', s.coat)
  paint(c, 'M-78 -10 L-61 -9 -66 -5Z M54 -9 L71 -10 65 -5 49 -5Z M78 -12 L89 -16 85 -11 73 -8Z', cream)
  for (const x of [-39, 31]) {
    c.save()
    c.translate(x, -11)
    paint(c, 'M-11 -16 L9 -16 12 -10 Q24 -10 22 1 L-13 1 Q-17 -5 -11 -16Z', blue, 3.4)
    paint(c, 'M-10 -11 L7 -11 11 -6 -11 -6Z', ice)
    paint(c, 'M-3 -13 L5 -13 8 -4 -2 -4Z', s.coat, 2)
    paint(c, 'M-12 -3 L19 -3', '', 2, cream)
    c.restore()
  }
}

function legs(c: Ctx, bend: number, shift: number) {
  c.save()
  c.translate(0, -24)
  c.transform(1, 0, -shift / 28, 1 - bend / 29, 0, 0)
  paint(
    c,
    'M-25 -41 L8 -38 Q21 -36 36 -27 Q45 -22 42 -11 L40 -1 Q32 4 20 -1 L17 -12 -4 -10 -18 -14 -27 0 Q-38 4 -49 -2 L-42 -26Z',
    blue,
    4,
  )
  paint(c, 'M-38 -21 L12 -31 31 -26 18 -23 32 -18 21 -10 -5 -13 -18 -16 -28 -1 -40 0 -29 -15Z', ink)
  paint(c, 'M-43 -16 L-39 -25 -31 -28 -37 -14Z M28 -25 Q42 -23 38 -12Z', '#46749a')
  c.restore()
}

function arms(c: Ctx, s: Suit, spread: number) {
  c.save()
  c.translate(10, -78)
  c.rotate(-spread)
  paint(c, 'M28 0 Q28 -9 36 -10 L40 -8 Q51 -14 54 -4 Q56 6 40 9 L31 10Z', blue, 3.8)
  paint(c, 'M39 -3 Q47 -8 50 -3', '', 3.2, '#6494b6')
  paint(c, 'M-5 -9 Q5 -15 17 -6 L30 -8 Q37 0 33 12 Q10 26 -4 13Z', s.coat, 4)
  paint(c, 'M4 3 Q16 10 33 4 L31 11 Q13 22 0 10Z', s.dark)
  paint(c, 'M17 -5 Q14 -2 17 5', '', 2, s.dark)
  c.restore()
  c.save()
  c.translate(-23, -83)
  c.rotate(spread)
  paint(c, 'M-33 9 Q-44 7 -48 12 C-67 13 -63 33 -46 31 Q-39 32 -32 23Z', blue, 4)
  paint(c, 'M-57 24 Q-52 28 -45 24 L-46 29 Q-54 30 -57 24Z', ink)
  paint(c, 'M-56 19 L-51 16', '', 3.5, '#6494b6')
  paint(c, 'M-39 8 L-31 6 -23 23 -35 27Z', ink, 2)
  paint(c, 'M5 -12 Q-8 -14 -18 -2 L-36 6 Q-30 9 -29 25 Q-10 22 5 13Z', s.coat, 4)
  paint(c, 'M-29 9 L-16 2 -10 -5 0 -9', '', 5, s.light)
  paint(c, 'M-19 -1 Q-13 4 -13 12 L-3 7 0 13 -27 22 -28 15 -16 13Z', s.dark)
  c.restore()
}

function jacket(c: Ctx, s: Suit) {
  paint(
    c,
    'M-23 -92 Q-34 -80 -34 -67 L-39 -56 Q-42 -46 -29 -44 Q3 -37 21 -48 Q27 -52 20 -63 Q22 -78 9 -94Z',
    s.coat,
    4.5,
  )
  paint(c, 'M-28 -82 Q-32 -62 -10 -53 Q-2 -49 20 -55 Q19 -45 -9 -45 Q-41 -44 -36 -56Z', s.dark)
  paint(c, 'M-30 -65 Q-8 -59 17 -67 M-27 -77 Q-9 -72 13 -79', '', 2.6, s.dark)
  paint(c, 'M11 -75 L15 -70 M15 -61 L18 -57', '', 4, s.light)
  paint(c, 'M0 -87 Q7 -71 8 -46', '', 3.8)
  paint(c, 'M4 -75 L5 -69', '', 2, cream)
  paint(c, 'M-21 -61 L-13 -55', '', 3)
}

// The two tails flutter about their knots. Slightly different frequencies prevent
// a mechanical loop when coasting at a steady speed.
function scarf(c: Ctx, s: Suit, phase: number, speed: number) {
  c.save()
  c.translate(-24, -98)
  c.rotate(Math.sin(phase) * 0.085 + speed * 0.24)
  paint(c, 'M0 -2 Q-32 -17 -53 2 Q-68 13 -98 5 L-91 17 -93 23 Q-67 27 -47 16 Q-24 2 -3 11Z', s.fold, 3.5)
  c.rotate(0.12 + Math.cos(phase * 1.38) * 0.08)
  paint(
    c,
    'M4 -8 C-37 -36 -60 3 -94 -11 Q-111 -18 -128 -14 L-116 -4 -126 4 C-97 -1 -92 20 -47 7 Q-22 0 -6 12Z',
    s.scarf,
    4,
  )
  paint(c, 'M-119 -12 C-98 -15 -89 2 -58 -7 Q-95 7 -109 -7Z', '#ffffff64')
  paint(c, 'M-102 -12 L-107 2 M-95 -9 L-100 4', '', 3.5, cream)
  c.restore()
}

/**
 * Draw from the center of the running edge of the board, facing right.
 * Portraits only draw the head, centered at (0, -0.71 * size), with a
 * diameter of ~0.6 * size. The caller supplies any rotation of the slope.
 */
export function drawRider(c: Ctx, options: RiderOptions) {
  const { size, style, face, time, crouch, air, speed, portrait } = options
  const s = suits[style]
  c.save()
  c.scale(size / 200, size / 200)
  c.lineCap = c.lineJoin = 'round'
  if (portrait) {
    c.translate(0, -142)
    helmet(c, s, face)
  } else {
    const bend = 12 * crouch + 5 * air + 1.5 * Math.sin(time * 3)
    const shift = 8 * crouch + 2 * speed - 3 * air
    board(c, s)
    legs(c, bend, shift)
    c.translate(shift, bend)
    scarf(c, s, time * 6.5, speed)
    arms(c, s, 0.44 * air + 0.15 * crouch + 0.06 * Math.sin(time * 3.3))
    jacket(c, s)
    paint(c, 'M-33 -103 L16 -99 Q25 -87 15 -81 Q-8 -74 -33 -84 Q-43 -91 -33 -103Z', s.scarf, 3.6)
    paint(c, 'M-34 -93 Q-19 -85 16 -87 Q-8 -76 -32 -87Z', s.fold)
    c.translate(6 + crouch * 6, -142)
    c.rotate(-0.06 + crouch * 0.13 - 0.09 * air + 0.023 * Math.sin(time * 2.6))
    helmet(c, s, face)
  }
  c.restore()
}
