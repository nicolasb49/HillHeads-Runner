import { baseLevels, prices, skins, validGear, type Skill, type Gear, type Skin } from './gear.ts'
import type { RiderStyle } from '../art/rider'

export type Profile = { id: string; name: string; style: RiderStyle; face?: string }
export type Score = { rider: string; distance: number; speed: number; perfect: number }
const defaults: Profile[] = [
  { id: 'sunset', name: 'Finn', style: 'sunset' },
  { id: 'mint', name: 'Mika', style: 'mint' },
  { id: 'berry', name: 'Luna', style: 'berry' },
]
const key = 'hillheads.v1'

function read<T>(name: string, fallback: T, isValid: (value: T) => boolean): T {
  try {
    const value = JSON.parse(localStorage.getItem(key + name) ?? 'null')
    return isValid(value) ? value : fallback
  } catch {
    return fallback
  }
}

function readGear(): Gear {
  const fresh = { coins: 0, levels: { ...baseLevels }, owned: [], suit: null, board: null }
  // The cosmetic shop stored the same wallet without a levels field.
  // Supply only that missing field and still validate every purchase.
  const stored = read<Gear>('.gear', fresh, (g) =>
    validGear(g && g.levels === undefined ? { ...g, levels: fresh.levels } : g),
  )
  return { ...stored, levels: stored.levels ?? fresh.levels }
}

// Keep runs separate from pictures. A full photo store must not prevent a new record.
export class Profiles {
  readonly gear = readGear()
  get coins() {
    return this.gear.coins
  }
  earn(amount: number) {
    if (!Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(this.coins + amount)) return
    this.gear.coins += amount
    this.write('.gear', this.gear)
  }
  upgrade(skill: Skill) {
    const price = prices[this.gear.levels[skill]]
    if (price === undefined || this.coins < price) return
    this.gear.coins -= price
    this.gear.levels[skill]++
    this.write('.gear', this.gear)
  }
  equip(id: Skin) {
    const { slot, price } = skins[id]
    const g = this.gear
    if (!g.owned.includes(id)) {
      if (g.coins < price) return
      g.coins -= price
      g.owned.push(id)
    }
    g[slot] = g[slot] === id ? null : id
    this.write('.gear', g)
  }
  private custom = read<Profile[]>(
    '.photos',
    [],
    (list) =>
      Array.isArray(list) &&
      list.every(
        (p) =>
          typeof p.id === 'string' &&
          typeof p.name === 'string' &&
          p.face?.startsWith('data:image/jpeg;base64,') &&
          defaults.some((d) => d.style === p.style),
      ),
  )
  current = this.find(read('.selected', 'sunset', (id) => typeof id === 'string')) ?? defaults[0]
  scores: Score[]
  private readonly scoresKey: string
  readonly mode: 'classic' | 'freestyle'
  constructor(mode: Profiles['mode'] = 'freestyle') {
    this.mode = mode
    // Records from the live one-finger game remain with its physics and scoring.
    this.scoresKey = mode === 'classic' ? '.scores' : '.freestyle.scores'
    this.scores = read<Score[]>(
      this.scoresKey,
      [],
      (list) =>
        Array.isArray(list) &&
        list.every(
          (s) => typeof s.rider === 'string' && [s.distance, s.speed, s.perfect].every(Number.isFinite),
        ),
    )
  }
  sound = read('.sound', true, (state) => typeof state === 'boolean')
  onStorageError: () => void = () => {}

  get all() {
    return [...defaults, ...this.custom]
  }
  get best() {
    return this.scores[0]?.distance ?? 0
  }
  find(id: string) {
    return this.all.find((p) => p.id === id)
  }

  private write(suffix: string, data: unknown) {
    try {
      localStorage.setItem(key + suffix, JSON.stringify(data))
    } catch {
      this.onStorageError()
    }
  }

  select(profile: Profile) {
    this.current = profile
    this.write('.selected', profile.id)
  }

  add(name: string, face: string) {
    const profile = {
      id: 'photo-' + Date.now() + '-' + Math.random().toString(36).slice(2),
      name,
      face,
      style: this.current.style,
    }
    this.custom.push(profile)
    this.write('.photos', this.custom)
    this.select(profile)
  }

  changeStyle(style: RiderStyle) {
    if (!this.current.face) return
    this.current.style = style
    this.write('.photos', this.custom)
  }

  removeCurrent() {
    if (!this.current.face) return
    this.custom = this.custom.filter((p) => p !== this.current)
    this.write('.photos', this.custom)
    this.select(defaults[0])
  }

  toggleAudio() {
    this.sound = !this.sound
    this.write('.sound', this.sound)
  }

  save(score: Score) {
    this.scores = [...this.scores, score].sort((a, b) => b.distance - a.distance).slice(0, 10)
    this.write(this.scoresKey, this.scores)
  }
}
