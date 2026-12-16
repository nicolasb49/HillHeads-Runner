const icons = {
  arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
  bag:'<path d="M4.6 7.5h14.8l1 11.6a2 2 0 0 1-2 2.2H5.6a2 2 0 0 1-2-2.2zM8 9V6a4 4 0 0 1 8 0v3"/>',
  sound: '<path d="M3 9h4l5-4v14l-5-4H3Z M16 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3Z M16 9l5.5 6m0-6L16 15"/>',
  help: '<path d="M8.2 8a3.84 3.84 0 1 1 6.1 3.1c-1.6 1-2.3 1.5-2.3 3.4"/><circle fill="currentColor" stroke="none" cx="12" cy="19" r="1.1"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4.5a1.4 1.4 0 0 1 2.12-1.2l12.2 7.5a1.4 1.4 0 0 1 0 2.4l-12.2 7.5A1.4 1.4 0 0 1 6 19.5Z"/>',
  cup: '<path d="M6 4h12v4c0 3-2.3 7-6 7s-6-4-6-7ZM6 6H2c0 4 2.4 6 5 6m11-6h4c0 4-2.4 6-5 6M12 15v5m-4 0h8"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  pause: '<path stroke-width="2.6" d="M8 5v14M16 5v14"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  trash: '<path d="M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7"/>',
  again: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  home: '<path d="m2 11 10-9 10 9M5 9v12h5v-6h4v6h5V9"/>',
  flag: '<path d="M5 22V3l14 5-14 5"/>',
  downhill: '<path d="M2 14q5-1 11 4t9 3M5 3l14 10m-1-8 1 8-8 1"/>',
  uphill: '<path d="M2 21q4 0 10-4t10-3M5 13 19 3m-8-1 8 1-1 8"/>',
  star: '<path d="m12 2 3.2 6.2 6.8 1-5 5 .9 7-5.9-3.1L6 21.2l.9-7L2 9.2l6.8-1Z"/>',
  mouse: '<rect x="5" y="1.5" width="14" height="21" rx="7"/><path d="M12 6v4"/>',
  touch: '<path d="M9 13V5c0-3 4-3 4 0v5c5 0 8 2 8 5 0 2-1 4-2 6H9l-6-7c-1-2 1-4 3-3l3 2Z"/>',
  mountain: '<path d="M2 19 9 6l8 13m-7 0 6-10 6 10"/>',
  podium: '<path d="M3 20v-9h6v9M9 20V4h6v16M15 20v-6h6v6M1.5 20h21"/>',
}
export function icon(name: keyof typeof icons) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`
}
