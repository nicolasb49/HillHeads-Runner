export const skins = {
  aurora: { name: 'Nordlicht', price: 90, slot: 'suit', color: '#53cfff' },
  solar: { name: 'Sonnenwind', price: 160, slot: 'suit', color: '#ffbe36' },
  coral: { name: 'Glut', price: 75, slot: 'board', color: '#ff5045' },
  ice: { name: 'Gletscher', price: 125, slot: 'board', color: '#26e5da' },
} as const
export type Skin = keyof typeof skins
export const skinKeys = Object.keys(skins) as Skin[]
export type Gear = {
  coins: number
  owned: Skin[]
  suit: Skin | null
  board: Skin | null
}
export function appearance(g: Gear, preview?: Skin) {
  const suit = preview && skins[preview].slot === 'suit' ? preview : g.suit
  const board = preview && skins[preview].slot === 'board' ? preview : g.board
  return { skin: suit ?? undefined, boardColor: board ? skins[board].color : undefined }
}
export function validGear(g: Gear) {
  return (
    !!g &&
    Number.isSafeInteger(g.coins) &&
    g.coins >= 0 &&
    Array.isArray(g.owned) &&
    g.owned.every((k) => skinKeys.includes(k)) &&
    (['suit', 'board'] as const).every((slot) => {
      const id = g[slot]
      return id === null || (g.owned.includes(id) && skins[id].slot === slot)
    })
  )
}
