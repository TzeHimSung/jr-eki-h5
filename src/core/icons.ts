const paths = {
  touchscreen: 'M9 17H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6 M9 10a3 3 0 1 1 6 0 M12 21l-3-4a1.5 1.5 0 0 1 2-2l1 1V9a1.4 1.4 0 0 1 2.8 0v4l3.8.6A2 2 0 0 1 20 16l-1 5',
  seat: 'M4 12V7a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v5 M6 19v2 M18 19v2 M6 15v-3a2 2 0 1 0-4 0v4a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3v-4a2 2 0 1 0-4 0v3z',
  mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6m0-6-6 6',
  audio: 'M3 9h4l5-4v14l-5-4H3z M16 8q4 4 0 8m3-11q7 7 0 14',
  full: 'M3 9V4h6m6 0h6v5M3 15v5h6m6 0h6v-5',
  moon: 'M20.98 12.93A9 9 0 0 1 11.07 3.02 9 9 0 1 0 20.98 12.93Z',
  settings:
    'M9 4l1-2h4l1 2 2 1 2.5-.2 2 3.6-1.4 2v3.2l1.4 2-2 3.6L17 19l-2 1-1 2h-4l-1-2-2-1-2.5.2-2-3.6 1.4-2v-3.2l-1.4-2 2-3.6L7 5z M15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0',
  map: 'M2 5l6-3 8 3 6-3v17l-6 3-8-3-6 3z M8 2v17m8-14v17',
  menu: 'M4 7h16M4 12h16M4 17h16',
  mouse: 'M5 10a7 7 0 0 1 14 0v5a7 7 0 0 1-14 0z M12 7v4',
  close: 'M5 5l14 14M5 19 19 5',
  southwest: 'M17 7 7 17M17 17H7V7',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',
  locate: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 1v5m0 12v5M1 12h5m12 0h5 M12 11v2',
}
export const element = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as E
export function icon(name: string) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name as keyof typeof paths] +
    '"/></svg>'
  )
}
export function icons() {
  document.querySelectorAll<HTMLElement>('i[data-icon]').forEach((i) => (i.innerHTML = icon(i.dataset.icon!)))
}
