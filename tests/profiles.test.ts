import assert from 'node:assert/strict'
import test, { type TestContext } from 'node:test'
import { Profiles } from '../src/game/profiles.ts'

const face = 'data:image/jpeg;base64,/9j/2Q=='
const result = { rider: 'Finn', distance: 525, speed: 157, perfect: 2 }

function installStorage(t: TestContext, available = true) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map<string, string>()
  const storage = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      if (!available) throw new Error('Storage disabled')
      return storage
    },
  })
  t.after(() => {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  })
  return storage
}

test('only the ten longest runs survive a reload, in descending order', (t) => {
  installStorage(t)
  const profiles = new Profiles()
  assert.equal(profiles.best, 0)
  for (const distance of [2, 8, 3, 5, 12, 4, 6, 11, 9, 7, 10, 1]) {
    profiles.save({ ...result, distance })
  }
  const restored = new Profiles()
  assert.deepEqual(
    restored.scores.map((s) => s.distance),
    [12, 11, 10, 9, 8, 7, 6, 5, 4, 3],
  )
  assert.equal(restored.best, 12)
  assert.deepEqual(restored.scores, profiles.scores)
})

test('a photo, its style and the rider selection persist until removal', (t) => {
  installStorage(t)
  const profiles = new Profiles()
  const original = profiles.current
  profiles.add('Ada', face)
  profiles.changeStyle('mint')
  const photo = profiles.current
  assert.equal(photo.face, face)
  assert.equal(photo.style, 'mint')
  assert.deepEqual(new Profiles().current, photo)
  profiles.select(original)
  const restored = new Profiles()
  assert.deepEqual(restored.current, original)
  restored.removeCurrent()
  assert.ok(restored.find(original.id))
  const savedPhoto = restored.find(photo.id)
  assert.ok(savedPhoto)
  restored.select(savedPhoto)
  restored.removeCurrent()
  const final = new Profiles()
  assert.equal(final.find(photo.id), undefined)
  assert.deepEqual(final.current, original)
})

test('both audio preferences persist across reloads', (t) => {
  installStorage(t)
  new Profiles().toggleAudio()
  const muted = new Profiles()
  assert.equal(muted.sound, false)
  muted.toggleAudio()
  assert.equal(new Profiles().sound, true)
})

test('blocked storage reports failures and keeps the current session playable', (t) => {
  installStorage(t, false)
  const profiles = new Profiles()
  let warned = false
  profiles.onStorageError = () => {
    warned = true
  }
  profiles.add('Ada', face)
  profiles.save(result)
  profiles.toggleAudio()
  assert.ok(warned)
  assert.equal(profiles.current.name, 'Ada')
  assert.equal(profiles.best, result.distance)
  assert.equal(profiles.sound, false)
  assert.equal(new Profiles().best, 0)
})

test('a photo that exceeds quota does not prevent saving the next score', (t) => {
  const storage = installStorage(t)
  const save = storage.setItem
  storage.setItem = (key, value) => {
    if (value.includes(face)) throw new Error('Storage quota exceeded')
    return save(key, value)
  }
  const profiles = new Profiles()
  profiles.add('Ada', face)
  profiles.save(result)
  const restored = new Profiles()
  assert.equal(restored.current.face, undefined)
  assert.equal(restored.best, result.distance)
})

test('purchases persist, respect funds and caps, and never charge twice for a skin', (t) => {
  installStorage(t)
  const p = new Profiles()
  p.upgrade('spin')
  p.equip('ice')
  assert.equal(p.gear.levels.spin, 0)
  assert.deepEqual(p.gear.owned, [])
  p.earn(1000)
  for (let i = 0; i < 4; i++) p.upgrade('spin')
  p.equip('aurora')
  p.equip('ice')
  p.equip('ice')
  assert.equal(p.gear.board, null)
  p.equip('ice')
  const restored = new Profiles()
  assert.equal(restored.coins, 1000 - 60 - 150 - 300 - 90 - 125)
  assert.equal(restored.gear.levels.spin, 3)
  assert.equal(restored.gear.board, 'ice')
  assert.equal(restored.gear.suit, 'aurora')
})
test('invalid equipment cannot grant levels or corrupt a score', (t) => {
  const storage = installStorage(t)
  const p = new Profiles()
  p.save(result)
  storage.setItem('hillheads.v1.gear', JSON.stringify({ ...p.gear, levels: { ...p.gear.levels, spin: 100 } }))
  const restored = new Profiles()
  assert.equal(restored.gear.levels.spin, 0)
  assert.equal(restored.best, result.distance)
})

test('existing cosmetic shop saves keep their wallet and items when upgrading', (t) => {
  const storage = installStorage(t)
  const gear = { coins: 145, owned: ['aurora', 'ice'], suit: 'aurora', board: 'ice' }
  storage.setItem('hillheads.v1.gear', JSON.stringify(gear))
  const p = new Profiles()
  assert.equal(p.coins, 145)
  assert.equal(p.gear.levels.spin, 0)
  p.upgrade('spin')
  const restored = new Profiles()
  assert.equal(restored.coins, 85)
  assert.equal(restored.gear.levels.spin, 1)
  assert.deepEqual(restored.gear.owned, gear.owned)
  assert.equal(restored.gear.suit, gear.suit)
  assert.equal(restored.gear.board, gear.board)
})
test('invalid equipment cannot grant items or corrupt a score', (t) => {
  const storage = installStorage(t)
  const p = new Profiles()
  p.save(result)
  storage.setItem('hillheads.v1.gear', JSON.stringify({ ...p.gear, board: 'ice', coins: 90 }))
  const restored = new Profiles()
  assert.equal(restored.best, result.distance)
  assert.equal(restored.coins, 0)
  assert.equal(restored.gear.board, null)
})

test('both modes share purchases and keep separate records, including the original board', (t) => {
  const storage = installStorage(t)
  storage.setItem('hillheads.v1.scores', JSON.stringify([result]))
  const freestyle = new Profiles()
  assert.equal(freestyle.best, 0)
  freestyle.save({ ...result, distance: 1870 })
  freestyle.earn(200)
  freestyle.upgrade('spin')
  const classic = new Profiles('classic')
  assert.equal(classic.best, result.distance)
  assert.equal(classic.coins, 140)
  classic.equip('ice')
  classic.save({ ...result, distance: 950 })
  assert.equal(new Profiles('classic').best, 950)
  const restored = new Profiles()
  assert.equal(restored.best, 1870)
  assert.equal(restored.coins, 15)
  assert.equal(restored.gear.board, 'ice')
  assert.equal(restored.gear.levels.spin, 1)
})
