// The sky, exposed rock, forests and snow share the same light cycle.
// Colours are in sRGB, ordered from the zenith to the closest snow shadows.
const day = {
  zenith: '#486981', sky: '#aac6cf', horizon: '#fff1d6', glow: '#ffdfa8',
  distant: '#adbbc3', ridge: '#7792a5', rock: '#506d85', sunlit: '#f5f2e6',
  foothill: '#506f82', forest: '#354f66', tree: '#243d50',
  rim: '#fff9e9', snow: '#dae7ed', shade: '#9ab3c9', deep: '#637e9e',
}
const sunset = {
  zenith: '#454663', sky: '#df8c7c', horizon: '#ffd4a0', glow: '#ff9e50',
  distant: '#de9e8c', ridge: '#ae777d', rock: '#73536b', sunlit: '#ffdbac',
  foothill: '#63485e', forest: '#473953', tree: '#2b293e',
  rim: '#fff1cb', snow: '#efb9a2', shade: '#ad8294', deep: '#675977',
}
const night = {
  zenith: '#0d192f', sky: '#263d61', horizon: '#8198ae', glow: '#b5dbef',
  distant: '#435875', ridge: '#344563', rock: '#1f304e', sunlit: '#95b3cb',
  foothill: '#1c3045', forest: '#14283e', tree: '#0c182b',
  rim: '#dbedf2', snow: '#8daac5', shade: '#526b90', deep: '#2f4161',
}
const dawn = {
  zenith: '#364761', sky: '#c097a3', horizon: '#ffdfbe', glow: '#ffc083',
  distant: '#d8b1aa', ridge: '#918194', rock: '#565672', sunlit: '#ffe2c6',
  foothill: '#51506b', forest: '#333a51', tree: '#1e293c',
  rim: '#fff3d4', snow: '#d5b9b8', shade: '#9288a7', deep: '#5e5b7c',
}

export const titleLight = {
  zenith: '#304866', sky: '#b8989d', horizon: '#ffdfbc', glow: '#ffb46c',
  distant: '#cea9a2', ridge: '#8b8295', rock: '#525a74', sunlit: '#ffe1c1',
  foothill: '#43546b', forest: '#293f54', tree: '#14283a',
  rim: '#fff0d4', snow: '#b3b4c6', shade: '#697d9a', deep: '#2c405b',
  night: 0, warmth: 1,
}

export type Light = typeof titleLight

export function mix(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1), 16)
  const y = parseInt(b.slice(1), 16)
  const channel = (i: number) => Math.round(((x >> i) & 255) * (1 - t) + ((y >> i) & 255) * t)
  return '#' + ((1 << 24) | (channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).slice(1)
}

const cycle = [day, sunset, night, dawn, day]
const keys = Object.keys(day) as (keyof typeof day)[]

export function daylight(x: number): Light {
  const phase = ((x + 112_000) % 112_000) / 28_000
  const i = Math.floor(phase)
  const t = phase - i
  const blend = t * t * (3 - 2 * t)
  const light = {
    night: i === 1 ? blend : i === 2 ? 1 - blend : 0,
    warmth: i % 2 === 0 ? blend : 1 - blend,
  } as Light
  for (const key of keys) light[key] = mix(cycle[i][key], cycle[i + 1][key], blend)
  return light
}
