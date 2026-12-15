// SVG symbols keep the menus legible at both phone and desktop sizes.
const icons = {
  sound: '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3Z"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  muted: '<path fill="currentColor" d="M3 9h4l5-4v14l-5-4H3Z"/><path d="m16 9 6 6m0-6-6 6"/>',
  help: '<path stroke-width="3.3" d="M7.3 7.7C7.2 1.5 18 2 17 8c-.5 3.3-5 2.6-5 6"/><circle fill="currentColor" stroke="none" cx="12" cy="19.5" r="2"/>',
  play: '<path fill="currentColor" d="M5 4C5 2 7 1.7 8.5 2.6L21 10.5q1.6 1.5 0 3L8.5 21.3C7 22.2 5 22 5 20Z"/>',
  cup: '<g stroke-width="1.65" stroke="#132e4a"><path fill="#fdaa1a" d="M7 5H1.5q-.2 7.8 7 8m8-8h5.5q.2 7.8-7 8M10 13v5l-3 2v1h10v-1l-3-2v-5Z"/><path fill="#ffcd38" d="M5.2 3H19c0 7-.6 12.5-7 12.5S5.2 10 5.2 3Z"/><path stroke="#fff9bd" stroke-width="1.6" d="M8 5.5q0 4 1.4 5.4"/><path d="M7 21h10" stroke-width="2.6"/></g>',
  close: '<path stroke-width="3.1" d="m5 5 14 14M19 5 5 19"/>',
  pause: '<path stroke-width="5.8" d="M7 5v14M17 5v14"/>',
  clock: '<circle cx="12" cy="13" r="8.5"/><path d="M12 9v4l3 2M10 1h4m4 5 2-2"/>',
  plus: '<path stroke-width="3" d="M12 4v16M4 12h16"/>',
  check: '<path stroke-width="3" d="m4 12 5 5L20 6"/>',
  trash: '<path d="M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7"/>',
  again: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v12h5v-6h4v6h5V9"/>',
  flag: '<path d="M5 22V3l14 5-14 5" fill="#ff7137"/>',
  downhill: '<path d="M2 14q5-1 11 4t9 3M5 3l14 10m-1-8 1 8-8 1"/>',
  uphill: '<path d="M2 21q4 0 10-4t10-3M5 13 19 3m-8-1 8 1-1 8"/>',
  star: '<path fill="#ffca2a" d="m12 2 3.3 6.2 6.7 1-4.9 5 .9 7-6-3.1L6 21.2l.9-7L2 9.2l6.7-1Z"/>',
  mouse: '<rect x="5" y="1.5" width="14" height="21" rx="7"/><path d="M12 6v4"/>',
  touch: '<path d="M9 13V5c0-3 4-3 4 0v5c5 0 8 2 8 5 0 2-1 4-2 6H9l-6-7c-1-2 1-4 3-3l3 2Z"/>',
  mountain: '<path d="m1 19 8-14 4 7 3-5 7 12Zm5-9 3 2 2-2"/>',
}
export function icon(name: keyof typeof icons) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
}
