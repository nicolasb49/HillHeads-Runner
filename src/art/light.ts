// The sky, exposed rock, forests and snow share the same light cycle.
// Colours are in sRGB, ordered from the zenith to the closest snow shadows.
const day = {
  zenith: '#52649a',
  sky: '#f39489',
  horizon: '#ffe6ad',
  glow: '#ffb162',
  distant: '#e69d8c',
  ridge: '#ba7d92',
  rock: '#74638c',
  sunlit: '#ffdbaf',
  foothill: '#554878',
  forest: '#37395e',
  tree: '#252840',
  rim: '#fff3d4',
  snow: '#e8cad4',
  shade: '#a494c1',
  deep: '#514d81',
}
const glacier = {
  zenith: '#1d5778',
  sky: '#4bacba',
  horizon: '#e3fcdf',
  glow: '#b4f1cc',
  distant: '#92cdd0',
  ridge: '#579aac',
  rock: '#326786',
  sunlit: '#e5fff9',
  foothill: '#345e7b',
  forest: '#214462',
  tree: '#17344b',
  rim: '#f3ffff',
  snow: '#bfebe9',
  shade: '#71adc7',
  deep: '#3c598b',
}
const night = {
  zenith: '#0d192f',
  sky: '#263d61',
  horizon: '#8198ae',
  glow: '#b5dbef',
  distant: '#435875',
  ridge: '#344563',
  rock: '#1f304e',
  sunlit: '#95b3cb',
  foothill: '#1c3045',
  forest: '#14283e',
  tree: '#0c182b',
  rim: '#dbedf2',
  snow: '#8daac5',
  shade: '#526b90',
  deep: '#2f4161',
}
const gold = {
  zenith: '#775584',
  sky: '#eb8b59',
  horizon: '#fff2b0',
  glow: '#ffbd46',
  distant: '#e6ab74',
  ridge: '#bf7665',
  rock: '#91535a',
  sunlit: '#fff2be',
  foothill: '#924d51',
  forest: '#643e4e',
  tree: '#372940',
  rim: '#fff9e6',
  snow: '#fce2c1',
  shade: '#da9c82',
  deep: '#955c74',
}
export const titleLight = {
  ...day,
  zenith: '#343b70',
  sky: '#ec8386',
  horizon: '#ffda96',
  snow: '#a69bc4',
  shade: '#57558b',
  deep: '#202445',
  tree: '#191d39',
  night: 0,
  warmth: 0.84,
  ice: 0,
  balloons: 0,
}

export type Light = typeof titleLight

export function mix(a: string, b: string, t: number) {
  const x = parseInt(a.slice(1), 16)
  const y = parseInt(b.slice(1), 16)
  const channel = (i: number) => Math.round(((x >> i) & 255) * (1 - t) + ((y >> i) & 255) * t)
  return '#' + ((1 << 24) | (channel(16) << 16) | (channel(8) << 8) | channel(0)).toString(16).slice(1)
}

export const regions = ['Alpenglühen', 'Eisfjord', 'Polarlicht', 'Goldgrat']
export const regionLength = 200
const cycle = [day, glacier, night, gold]
const keys = Object.keys(day) as (keyof typeof day)[]

export function regionIndex(meters: number) {
  return Math.floor(Math.max(0, meters) / regionLength) % regions.length
}

export function daylight(meters: number): Light {
  const phase = Math.max(0, meters) / regionLength
  const i = regionIndex(meters)
  const j = (i + 1) % regions.length
  // Hold a distinct palette, then crossfade over the last 50 metres.
  const t = Math.max(0, (phase - Math.floor(phase)) * 4 - 3)
  const blend = t * t * (3 - 2 * t)
  const weight = (k: number) => (i === k ? 1 - blend : j === k ? blend : 0)
  const light = {
    night: weight(2),
    ice: weight(1),
    balloons: weight(3),
    warmth: weight(0) * 0.65 + weight(3),
  } as Light
  for (const key of keys) light[key] = mix(cycle[i][key], cycle[j][key], blend)
  return light
}
