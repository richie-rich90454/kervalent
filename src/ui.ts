const paths: Record<string, string> = {
  menu: 'M3 6h18M3 12h18M3 18h18',
  move: 'M12 2v20M2 12h20M8 6l4-4 4 4m0 12-4 4-4-4m-2-2-4-4 4-4m12 0 4 4-4 4',
  rotate: 'M20 7V2m0 5h-5M20 7a9 9 0 1 0 .3 9M10 10l5 3-5 3Z',
  anchor: 'M12 8v13m-5-9h10M3 14l1 4 4-2M21 14l-1 4-4-2M4 18q8 8 16 0M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  bind: 'M2 19V8m20 11V8M5 18V5m14 13V5M2 13h20M5 7q7 9 14 0M9 11v2m6-2v2M2 19h4m12 0h4',
  sever:
    'M10 4 8 2M6 8 3 6m11 14 2 2m2-6 3 2M10 10 6 14a3 3 0 1 0 4 4l2-2m2-2 4-4a3 3 0 1 0-4-4l-2 2M3 21l18-18',
  forecast: 'M2 19h4c5 0 4-14 10-14h5m-4-3 4 3-4 3M7 17c5-5 7 1 13 1m-3-3 3 3-3 3',
  time: 'M3 4v6h5M3 10a9 9 0 1 1 2 8M12 7v6l4 2',
  settings: 'M3 5h7m4 0h7M3 12h12m4 0h2M3 19h2m4 0h12M10 3v4h4V3zM15 10v4h4v-4ZM5 17v4h4v-4Z',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  save: 'M4 3h12l5 5v13H4ZM8 3v6h8V3M8 21v-8h9v8',
  layers: 'M2 8l10-5 10 5-10 5ZM2 12l10 5 10-5M2 16l10 5 10-5',
  lab: 'M8 3h8m-6 0v7L4 20q0 1 1 1h14q1 0 1-1l-6-10V3M8 14h8M10 17h1',
  muted: 'M3 9v6h4l6 5V4L7 9ZM17 10l5 5m-5 0 5-5',
  sound: 'M3 9v6h4l6 5V4L7 9ZM16 8q4 4 0 8m3-11q7 7 0 14',
  play: 'M6 4v16l13-8Z',
  pause: 'M7 5v14M16 5v14',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  close: 'M5 5l14 14M19 5 5 19',
  back: 'M10 5l-7 7 7 7M3 12h10q7 0 7 7',
  flag: 'M5 22V3m0 1q4-3 8 0t7 0v10q-4 3-7 0t-8 0',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v6m0-10v.4',
  people: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
}
export function icon(s: string) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[s] + '"/></svg>'
}
export const rose =
  '<svg class="rose" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="16"/><circle cx="24" cy="24" r="19" stroke-dasharray="1 4"/><path fill="currentColor" stroke="none" d="M24 0 28 19 44 24 28 28 24 48 20 28 4 24 20 19ZM24 12 23 23 12 24 24 25 24 37 25 24 37 24 24 23Z" fill-rule="evenodd"/><path d="M12 12l7 7m10 10 7 7m0-24-7 7M19 29l-7 7"/></svg>'
export const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.getElementById(s)! as T
export const btn = (id: string, s: string, txt = '', hint = txt || s) =>
  '<button id="' +
  id +
  '" title="' +
  hint +
  '" aria-label="' +
  hint +
  '">' +
  (s ? icon(s) : '') +
  (txt ? '<span>' + txt + '</span>' : '') +
  '</button>'
export const choice = (data: string, txt: string, cls = '') =>
  '<button class="' + cls + '" ' + data + '>' + txt + '</button>'
export const actions = ['move', 'rotate', 'anchor', 'bind', 'sever', 'forecast']
export function layout() {
  document.body.innerHTML = `
 <canvas id="ocean" tabindex="0" aria-label="Kervalent island world. Tab to island names or press I for controls."></canvas>
 <div id="placenames"></div>
 <header>
 <div class="brand">${btn('menu', 'menu', '', 'Main menu')}<button id="title">${rose}Kervalent</button></div>
 <div class="clock">${btn('pause', 'pause', '', 'Pause or play · Space')}<div id="speed">${[1, 2, 4].map((n) => choice('data-speed="' + n + '"', n + '×')).join('')}</div><span class="date">${icon('sun')}<span id="date"></span></span></div>
 <div class="util">${btn('history', 'time', '', 'History and branches')}${btn('files', 'save', '', 'Saved worlds')}${btn('audio', 'sound', '', 'Mute audio')}${btn('settings', 'settings', '', 'Settings')}${btn('help', 'book', '', 'Field guide · I')}</div>
 </header>
 <section id="goal"><div class="kicker" id="chapter"></div>${btn('fold', 'up', '', 'Collapse objective')}<h1 id="mission"></h1><div id="brief"><p id="task"></p><div id="progress"></div></div></section>
 <section id="inspect" hidden></section>
 <div id="notice" role="status" hidden></div>
 <div id="bar">
 <div id="left" class="navy">${btn('layers', 'layers', 'Atlas', 'Map layers')}${btn('lab', 'lab', '', 'Science')}</div>
 <nav class="navy" aria-label="Island actions">${actions.map((s, i) => btn(s, s, s[0].toUpperCase() + s.slice(1), ['Drag an island · M', 'Rotate 30 degrees · R', 'Toggle anchor · A', 'Bridge a near shore · B', 'Cut a bridge · X', 'Preview next action · F'][i])).join('')}</nav>
 <div id="right" class="navy">${btn('out', 'minus', '', 'Zoom out')}<button id="north" aria-label="Reset camera" title="Reset camera · Home">${rose}</button>${btn('in', 'plus', '', 'Zoom in')}</div>
 </div>
 <div id="hint"></div>
 <dialog id="dialog" aria-labelledby="heading"><div id="paper"></div></dialog>
 `
}
