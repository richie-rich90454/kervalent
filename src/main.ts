import {
  type Event,
  type Trail,
  type Saved,
  trace,
  snapshot,
  save,
  load,
  parse,
  seek,
  caption,
} from './history.ts'
import { inspect, lab, table } from './analysis.ts'
import { type Channel, volumes } from './sound.ts'
import { VERSION, goods } from './world.ts'
import {
  type Act,
  type Config,
  type Point,
  config,
  missions,
  sum,
  name,
  local,
  eat,
  pop,
  regions,
  clamp,
  total,
  dist,
} from './world.ts'
import { act, neighbors, linked } from './ocean.ts'
import { start, advance, objective, points, fed, forecast } from './sim.ts'
import { View, overlays } from './view.ts'
import { Sound } from './sound.ts'
import { layout, btn, icon, choice, $, actions } from './ui.ts'
layout()
let view: View
try {
  view = new View($<HTMLCanvasElement>('ocean'))
} catch (error) {
  document.body.innerHTML =
    '<main style="background:#fff6dc;padding:6vw"><h1>Kervalent needs WebGL 2</h1><p>Enable hardware acceleration or reopen this file in a current browser with 3D graphics support.</p></main>'
  throw error
}
let w = start(config()),
  speed = 1,
  paused = false,
  tool = 'move',
  preview = false,
  elapsed = 0,
  accepted: Act | null = null
const sound = new Sound(),
  dialog = $<HTMLDialogElement>('dialog'),
  canvas = view.canvas
const pct = (n: number) => Math.round(n * 100) + '%'
let timer = 0
function notify(s: string) {
  $('notice').hidden = false
  $('notice').textContent = s
  clearTimeout(timer)
  timer = window.setTimeout(() => ($('notice').hidden = true), 3100)
}
function modal(title: string, body: string, wide = false, tag = 'Kervalent') {
  dialog.classList.toggle('wide', wide)
  $('paper').innerHTML =
    btn('close', 'close', '', 'Close') +
    '<div class="kicker">' +
    tag +
    '</div><h2 id="heading">' +
    title +
    '</h2>' +
    body
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
}
function select(i: number) {
  view.selected = i
  view.drag = null
  sound.fx('select', w.isles[i].x / w.width)
  paint()
}
function paint() {
  const { mode, level } = w.cfg,
    journey = mode === 'Journey' || mode === 'Daily World',
    m = missions[level]
  $('chapter').innerHTML =
    icon('flag') + mode + (journey ? ' &nbsp; / &nbsp; ' + String(level + 1).padStart(2, '0') : '')
  $('mission').textContent = journey ? m[0] : mode === 'Sandbox' ? 'Open waters' : 'Against the tide'
  $('task').textContent = journey
    ? m[1]
    : mode === 'Sandbox'
      ? 'Move islands freely. Adjust the world from the menu.'
      : 'Keep 68% of your people. Avoid 8 weeks below 70% supply.'
  $('progress').textContent = w.win
    ? 'Completed in week ' + w.win
    : journey
      ? objective(w)[1]
      : total(w) +
        ' people · ' +
        pct(fed(w)) +
        ' fed · ' +
        (mode === 'Sandbox' ? w.cfg.seed : w.streak + '/8 lean weeks')
  $('date').textContent =
    'Year ' + (Math.floor(w.tick / 52) + 1) + ' · W' + String((w.tick % 52) + 1).padStart(2, '0')
  $('pause').innerHTML = icon(paused ? 'play' : 'pause')
  document
    .querySelectorAll<HTMLButtonElement>('[data-speed]')
    .forEach((b) => b.classList.toggle('on', Number(b.dataset.speed) === speed))
  $('audio').innerHTML = icon(sound.mute ? 'muted' : 'sound')
  for (const id of actions) {
    const on = id === 'forecast' ? preview : id === tool
    $(id).classList.toggle('on', on)
    $(id).setAttribute('aria-pressed', String(on))
  }
  const a = w.isles[view.selected],
    panel = $('inspect')
  const refocus = document.activeElement?.id === 'details'
  panel.hidden = !a
  if (a) {
    const row = local(w, a)
    panel.innerHTML =
      btn('dismiss', 'close', '', 'Clear selection') +
      '<div class="kicker">' +
      regions[a.kind] +
      '</div><h2>' +
      name(a.id) +
      '</h2>' +
      sum(row.map(pop)) +
      ' people · ' +
      pct(eat(w, a)) +
      ' fed<p>' +
      (a.fixed ? 'Anchored' : 'Drifting') +
      ' · ' +
      w.edges.filter((e) => [e.a, e.b].includes(a.id)).length +
      ' routes · ' +
      pct(a.risk) +
      ' risk</p>' +
      choice('id="details"', 'Inspect port ' + icon('arrow'), 'detail')
  }
  if (refocus) $('details')?.focus({ preventScroll: true })
  const hint = preview
    ? 'Forecast on · Try a move or choose another action'
    : tool !== 'move'
      ? 'Select an island to ' + tool
      : !w.win && journey && level === 0 && !linked(w, 0, 1)
        ? neighbors(w, 0).some((b) => b.id === 1)
          ? 'Select Solmere or Cairn and choose Bind'
          : 'Drag Solmere toward Cairn to open a crossing'
        : w.tick < 4 && !a
          ? 'Drag land to move it · Drag water to pan'
          : ''
  $('hint').textContent = hint
}
function bad(s: string) {
  notify(s)
  sound.fx('invalid')
  tool = 'move'
  paint()
}
function commit(m: Act) {
  if (!act(w, m)) return bad('That change is blocked by the coast or an anchor.')
  events.push({ ...m, t: w.tick })
  autosave()
  sound.fx(m.op)
  tool = 'move'
  preview = false
  paint()
}
declare const WORKER: string
let worker: Worker | null = null
function tryAction(m: Act) {
  if (preview && w.isles.length > 8 && typeof Worker !== 'undefined') {
    modal(
      'Forecast',
      '<p>Comparing weather paths over twelve weeks…</p>' + choice('id="cancel"', 'Cancel', 'soft'),
    )
    const url = URL.createObjectURL(new Blob([WORKER], { type: 'text/javascript' }))
    const run = (worker = new Worker(url))
    URL.revokeObjectURL(url)
    run.onmessage = (e) => {
      if (run === worker && dialog.open) finish(m, e.data)
      run.terminate()
    }
    run.onerror = () => {
      if (run === worker && dialog.open) finish(m, forecast(w, m))
      run.terminate()
    }
    run.postMessage({ world: w, move: m })
    return
  }
  finish(m, preview ? forecast(w, m) : null)
}
function finish(m: Act, f: ReturnType<typeof forecast>) {
  tool = 'move'
  if (preview) {
    if (!f) {
      dialog.close()
      return bad('Release the anchor or move closer first.')
    }
    accepted = m
    modal(
      'Forecast · ' + name(m.i),
      '<p>After 12 weeks, how does this change compare with waiting? Seven paired weather paths, including the current seed.</p><table><tr><th>Change</th><th>Mean</th><th>Range</th></tr>' +
        f.summary
          .map(
            ([avg, min, max], j) =>
              '<tr><td>' +
              ['Population', 'Cargo landed', 'Fed (pp)', 'Risk (pp)', 'Routes', 'Win (0 or 1)'][j] +
              '</td><td>' +
              avg.toFixed(2) +
              '</td><td>' +
              min.toFixed(1) +
              ' to ' +
              max.toFixed(1) +
              '</td></tr>',
          )
          .join('') +
        '</table><p>These are sampled differences, not guarantees. Computed in ' +
        f.ms.toFixed() +
        ' ms.</p><div class="row">' +
        choice('id="accept"', 'Commit ' + m.op, 'primary') +
        choice('id="cancel"', 'Discard', 'soft') +
        '</div>',
      false,
      'Forecast / ' + m.op,
    )
  } else commit(m)
}
function action(id: string, i = view.selected) {
  if (id === 'forecast') {
    preview = !preview
    paint()
    return
  }
  if (id === 'move') {
    tool = id
    paint()
    return
  }
  if (i < 0) {
    tool = id
    paint()
    return
  }
  if (id === 'anchor' || id === 'rotate')
    return tryAction({ op: id, i, x: id === 'rotate' ? Math.PI / 6 : 0, z: 0 })
  if (id === 'bind' || id === 'sever') {
    const opts = neighbors(w, i, id === 'sever')
    if (!opts.length)
      return bad(
        id === 'bind'
          ? 'Move nearer another shore until the route turns gold.'
          : 'This island has no bridge to cut.',
      )
    if (opts.length === 1) return tryAction({ op: id, i, x: opts[0].id, z: 0 })
    modal(
      id === 'bind' ? 'Bridge from ' + name(i) : 'Cut a span',
      '<p>Choose the opposite shore.</p>' +
        opts
          .map((b) =>
            choice('data-edge="' + b.id + '" data-op="' + id + '"', name(b.id) + icon('arrow'), 'link'),
          )
          .join(''),
    )
  }
}
function newWorld(c: Config) {
  if (w.tick || events.length) archive()
  events = []
  ancestors = []
  w = start(c)
  protectRecovery = false
  view.selected = -1
  view.reset()
  view.setup(w)
  elapsed = 0
  speed = 1
  paused = false
  tool = 'move'
  preview = false
  dialog.close()
  paint()
}
function result() {
  score()
  autosave()
  sound.fx(w.lost ? 'failure' : 'win')
  modal(
    w.lost ? 'The council dissolved' : 'Passage complete',
    '<p>' +
      w.tick +
      ' weeks · ' +
      total(w) +
      ' people · ' +
      Math.round(w.trade) +
      ' goods delivered</p><h3>' +
      points(w) +
      ' points</h3><div class="row">' +
      (w.cfg.mode === 'Journey' && w.cfg.level < 11 ? choice('id="next"', 'Next journey', 'primary') : '') +
      choice('id="restart"', 'Restart', 'soft') +
      choice('id="menu2"', 'Main menu', 'soft') +
      (!w.lost ? choice('id="cancel"', 'Keep exploring', 'soft') : '') +
      '</div>',
  )
}
const option = (name: string, body: string) => '<label class="opt">' + name + body + '</label>'
function range(id: string, title: string, value: number, min = 0, max = 100, step = 1) {
  return option(
    title + ' <output id="' + id + 'Value">' + value + '</output>',
    '<input type="range" id="' +
      id +
      '" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      value +
      '">',
  )
}
const tickbox = (key: string, txt: string, v: boolean) =>
  option(txt, '<input type="checkbox" id="' + key + '" ' + (v ? 'checked' : '') + '>')
const options = (values: string[], now: string) =>
  values.map((v) => '<option ' + (v === now ? 'selected' : '') + '>' + v + '</option>').join('')
let events: Event[] = [],
  ancestors: number[] = [],
  saves = load<Saved[]>('saves', []),
  records = load<Record<string, number>>('records', {})
let wanted: Trail | null = null,
  loading = 0,
  saveError = false
const data = () => trace(w, events, ancestors)
const current = () => snapshot(w, data())
const recordKey = () => w.cfg.mode + '-' + w.cfg.seed
function storeData(key: string, obj: unknown) {
  if (save(key, obj)) return true
  if (!saveError) {
    saveError = true
    notify('Local storage full or unavailable. Use Export to keep your world.')
  }
  return false
}
let protectRecovery = !!load<Saved | null>('recovery', null)
function autosave() {
  if (protectRecovery && !events.length) return
  if (w.tick || events.length) storeData('recovery', current())
}
function archive() {
  const candidate = [current(), ...saves]
  if (!storeData('saves', candidate)) return false
  saves = candidate
  return true
}
function savePrefs() {
  storeData('settings', {
    volumes,
    mute: sound.mute,
    quality: view.quality,
    labels: view.labels,
    motion: view.motion,
    contrast: document.body.classList.contains('high'),
    day: view.day,
  })
}
const prefs = load('settings', {
  volumes,
  mute: false,
  quality: 'Auto',
  labels: true,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  contrast: false,
  day: true,
})
Object.assign(volumes, prefs.volumes)
sound.mute = prefs.mute
view.labels = prefs.labels
view.motion = prefs.motion
view.day = prefs.day
view.quality = prefs.quality
view.resize()
document.body.classList.toggle('high', prefs.contrast)
function score() {
  records[recordKey()] = Math.max(records[recordKey()] || 0, points(w))
  storeData('records', records)
}
function settings() {
  modal(
    'Settings',
    option(
      'Graphics',
      '<select id="quality">' + options(['Auto', 'High', 'Low'], view.quality) + '</select>',
    ) +
      tickbox('motion', 'Reduce motion', !view.motion) +
      tickbox('labels', 'Island names', view.labels) +
      tickbox('contrast', 'High contrast', document.body.classList.contains('high')) +
      tickbox('day', 'Day and night', view.day) +
      '<h3>Sound</h3>' +
      tickbox('silent', 'Mute', sound.mute) +
      (['master', 'music', 'sea', 'effects'] as Channel[])
        .map((k, i) => range(k, ['Master', 'Music', 'Environment', 'Effects'][i], volumes[k]))
        .join(''),
  )
}
function guide() {
  modal(
    'Field guide',
    `<p>${missions[w.cfg.level][2]}</p>
      <h3>Your first crossing</h3>
      <p>Pause the clock. Select Solmere and drag it toward Cairn until a dashed route appears. Select Bind and choose Cairn. Resume at 1×, then inspect Cairn: inbound grain is promised cargo; landed grain is already available.</p>
      <h3>Change the map</h3>
      <p>Move (M) drags a shore. Rotate (R) turns its quay 30°. Anchor (A) stops drift; choose it again to release. Bind (B) builds a bridge to a nearby island. Sever (X) cuts one. A bridge holds a crossing open, but it does not guarantee a shipment. An anchored endpoint loses 13% of route capacity to moorings.</p>
      <h3>Follow trade</h3>
      <p>Production, local reserves, prices, travel cost and quay queues all affect deliveries. Open Atlas to compare Trade, Provisions, Weather and People. Select an island and choose Inspect port to compare each good’s store, inbound, price, production and landed amount. Cargo already booked finishes its trip after a bridge is cut.</p>
      <h3>Plan and investigate</h3>
      <p>Forecast (F) compares your next action with waiting across sampled weather paths. A range that crosses zero is uncertain, not a promise. History lets you seek, inspect, branch or undo. Saved worlds can export a seed or the full decision history. The flask opens six Observatory views.</p>
      <h3>Choose a mode</h3>
      <p>Journey has twelve objectives. Survival tests supply and population as storms grow. Sandbox lets you choose the world and change supplies, population and conditions. Daily World is a date-based challenge with a local best score.</p>
      <h3>Navigate and adjust</h3>
      <p>Drag open water to pan; scroll or pinch to zoom. Right-drag or Shift-drag to orbit, or press Q and E. Home resets the view. Arrow keys move a selected island; Shift with arrows pans. Space pauses when the sea has focus. Settings include reduced motion, high contrast, labels, graphics quality and separate sound levels. Press I to reopen this guide.</p>`,
  )
}
function sandbox(live = false) {
  const c = live ? w.cfg : config(0, 'Sandbox', Math.floor(Math.random() * 4294967296))
  const i = Math.max(0, view.selected)
  const bounds =
    range('weather', 'Storm forcing', live ? w.weather : c.weather, 0, 1.5, 0.05) +
    range('current', 'Drift', live ? w.current : c.current, 0, 3, 0.1)
  const setup =
    option('World seed', '<input type="number" id="seed" value="' + c.seed + '" min="0" max="4294967295">') +
    range('count', 'Islands', c.count, 3, 48) +
    range('towns', 'Settlements', c.towns, 3, 120) +
    range('people', 'Population scale', c.people, 0.25, 3, 0.25) +
    range('stores', 'Starting stores', c.stores, 0, 4, 0.25)
  const edits =
    '<h3>' +
    name(i) +
    '</h3>' +
    option('Cargo', '<select id="resource">' + options(goods, goods[0]) + '</select>') +
    '<div class="row">' +
    choice('id="addGoods"', 'Add 25 units', 'soft') +
    choice('id="addPeople"', 'Settle 10 people', 'soft') +
    '</div>'
  modal(
    live ? 'Change conditions' : 'Sandbox',
    (live ? '' : setup) +
      bounds +
      (live ? edits : '') +
      '<div class="row">' +
      choice(
        'id="' + (live ? 'setConditions' : 'begin') + '"',
        live ? 'Apply conditions' : 'Explore',
        'primary',
      ) +
      '</div>',
  )
}
function exportWorld(trail: Trail) {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([JSON.stringify(trail)], { type: 'application/json' }))
  a.href = url
  a.download = 'Kervalent-' + trail.cfg.seed + '-week-' + trail.end + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
function files() {
  const recovery = load<Saved | null>('recovery', null)
  const row = (v: Saved, i: number) =>
    '<div class="opt"><div><b>' +
    (i === -1 ? 'Autosave · ' : '') +
    caption(v.trail.cfg) +
    '</b><br><small>W' +
    v.trail.end +
    ' · ' +
    v.pop +
    ' people · ' +
    Math.round(v.trade) +
    ' landed<br>' +
    new Date(v.at).toLocaleString() +
    '</small></div><div class="row">' +
    choice('data-load="' + i + '"', 'Load', 'soft') +
    choice('data-export="' + i + '"', 'Export', 'soft') +
    choice('data-delete="' + i + '"', 'Delete', 'soft') +
    '</div></div>'
  modal(
    'Saved worlds',
    '<p>Seed ' +
      w.cfg.seed +
      ' · ' +
      caption(w.cfg) +
      ' · week ' +
      w.tick +
      '. Exports include the starting conditions and replay.</p><div class="row">' +
      choice('id="saveNow"', 'Save checkpoint', 'primary') +
      choice('id="export"', 'Export world', 'soft') +
      choice('id="shareSeed"', 'Export seed', 'soft') +
      choice('id="upload"', 'Import', 'soft') +
      '</div><input type="file" accept=".json,application/json" id="read" hidden>' +
      (recovery ? row(recovery, -1) : '') +
      saves.map(row).join(''),
    true,
  )
}
async function restore(trail: Trail, week: number, branch = false) {
  const ticket = ++loading
  try {
    const r = parse(JSON.stringify(trail))
    const q = await seek(r, week, (tick) => {
      if (ticket !== loading || !dialog.open) return false
      modal('Replaying', '<p>Week ' + tick + ' of ' + week + '</p>' + choice('id="cancel"', 'Cancel', 'soft'))
      return true
    })
    if (ticket !== loading || !dialog.open) return
    if (branch && !archive())
      return modal('Storage unavailable', '<p>Export the current timeline before trying to branch again.</p>')
    protectRecovery = false
    w = q
    events = r.events.filter((m) => m.t <= week)
    ancestors = branch ? [...r.ancestors, r.end].slice(-512) : r.ancestors
    elapsed = 0
    paused = true
    tool = 'move'
    preview = false
    view.selected = -1
    view.reset()
    view.setup(w)
    dialog.close()
    paint()
    if (branch) sound.fx('branch')
    notify((branch ? 'Branch created' : 'Restored') + ' at week ' + week + ' · Press Play to continue.')
  } catch (error) {
    if (ticket === loading && dialog.open)
      modal(
        'Cannot restore',
        '<p>Invalid, incompatible or damaged replay. The active world is unchanged.</p>',
      )
  }
}
function history() {
  const last = events.at(-1)
  const forks = saves.map((s, j) => ({ s, j })).filter(({ s }) => s.trail.cfg.seed === w.cfg.seed)
  modal(
    'History & branches',
    '<p>Seed ' +
      w.cfg.seed +
      ' · ' +
      w.tick +
      ' weeks · ' +
      events.length +
      ' decisions · ' +
      total(w) +
      ' people · ' +
      nTrade(w.trade) +
      ' delivered.</p>' +
      (ancestors.length ? '<p>Parent timelines closed at weeks ' + ancestors.join(' → ') + '.</p>' : '') +
      range('seek', 'Seek to week', w.tick, 0, w.tick) +
      '<div class="row">' +
      choice('id="branch"', 'Branch here', 'primary') +
      choice('id="replay"', 'Inspect replay', 'soft') +
      (last ? choice('id="undo"', 'Undo last decision', 'soft') : '') +
      '</div><p>Branching or undoing saves the current timeline first. Seeking includes actions taken during the selected week.</p>' +
      (forks.length
        ? '<h3>Compare timelines</h3>' +
          table(
            ['Checkpoint', 'Residents', 'Cargo', 'Decisions', ''],
            forks.map(({ s, j }) => [
              'Week ' + s.trail.end,
              s.pop,
              nTrade(s.trade),
              s.trail.events.length,
              choice('data-load="' + j + '"', 'Restore', 'soft'),
            ]),
          )
        : '') +
      '<h3>Chronicle</h3>' +
      w.log
        .map((l) => '<div class="opt"><strong>W' + l.t + '</strong><span>' + l.msg + '</span></div>')
        .join(''),
    true,
  )
}
const nTrade = (x: number) => x.toFixed(1)
const val = (id: string) => Number($<HTMLInputElement>(id).value)
async function scrubbing(r: Trail, k: number) {
  wanted = r
  const ticket = ++loading
  try {
    const q = await seek(r, k, (t) => {
      if (ticket !== loading || !dialog.open) return false
      modal('Seeking', '<p>Week ' + t + ' / ' + k + '</p>')
      return true
    })
    if (ticket !== loading || !dialog.open) return
    modal(
      'Replay · week ' + k,
      '<p>' +
        total(q) +
        ' people · ' +
        pct(fed(q)) +
        ' fed · ' +
        q.trade.toFixed(1) +
        ' landed · ' +
        q.bonds.length +
        ' bridges</p>' +
        range('scrub', 'Week', k, 0, r.end) +
        '<div class="row">' +
        choice('id="seekNow"', 'Seek', 'soft') +
        choice('id="forkReplay"', 'Branch here', 'primary') +
        choice('id="history2"', 'Back', 'soft') +
        '</div>' +
        q.log
          .slice(0, 12)
          .map((l) => '<div class="opt">W' + l.t + ' &nbsp; ' + l.msg + '</div>')
          .join(''),
    )
  } catch {
    if (dialog.open && loading === ticket)
      modal('Replay unavailable', '<p>The active world is unchanged.</p>')
  }
}
function menu() {
  const daily = config(0, 'Daily World')
  const entry = (id: string, title: string, note: string) =>
    choice('id="' + id + '"', '<span>' + title + '<small>' + note + '</small></span>' + icon('arrow'), 'link')
  modal(
    'Kervalent',
    '<p>Shape geography. Alter civilization. Rewrite history.</p>' +
      entry('cancel', 'Resume', caption(w.cfg) + ' · week ' + w.tick) +
      (w.cfg.mode === 'Sandbox'
        ? entry('editWorld', 'Change conditions', 'Weather, residents and supplies')
        : '') +
      entry('journey', 'Journey', 'Twelve crossings, from a single port to a common sea') +
      entry('survival', 'Survival', 'Hold the islands together through worsening storms') +
      entry('sandbox', 'Sandbox', 'Choose a seed, climate and starting economy') +
      entry(
        'daily',
        'Daily World',
        new Date().toISOString().slice(0, 10) +
          ' UTC · ' +
          missions[daily.level][0] +
          ' · local best ' +
          (records['Daily World-' + daily.seed] ?? '—'),
      ) +
      '<div class="row">' +
      ['Restart', 'Saves', 'Settings', 'Guide']
        .map((t, i) => choice('id="' + ['restart', 'saves2', 'prefs', 'guide'][i] + '"', t, 'soft'))
        .join('') +
      '</div>',
    false,
    'Field atlas / ' + VERSION,
  )
}
function show(id: string) {
  switch (id) {
    case 'menu':
    case 'title':
    case 'menu2':
      menu()
      break
    case 'journey':
      modal(
        'Journey',
        missions
          .map(([title, task], i) =>
            choice(
              'data-level="' + i + '"',
              '<span>' +
                String(i + 1).padStart(2, '0') +
                ' &nbsp; ' +
                title +
                '<small>' +
                task +
                (records['Journey-' + config(i).seed]
                  ? ' · best ' + records['Journey-' + config(i).seed]
                  : '') +
                '</small></span>' +
                icon('arrow'),
              'link',
            ),
          )
          .join(''),
      )
      break
    case 'layers':
      modal(
        'Map layers',
        overlays.map((x, i) => choice('data-layer="' + i + '"', x + icon('arrow'), 'link')).join(''),
      )
      break
    case 'settings':
    case 'prefs':
      settings()
      break
    case 'help':
    case 'guide':
      guide()
      break
    case 'files':
    case 'saves2':
      files()
      break
    case 'history':
    case 'history2':
      history()
      break
    case 'branch':
      void restore(data(), val('seek'), true)
      break
    case 'replay':
      void scrubbing(data(), val('seek'))
      break
    case 'seekNow':
      if (wanted) void scrubbing(wanted, val('scrub'))
      break
    case 'forkReplay':
      if (wanted) void restore(wanted, val('scrub'), true)
      break
    case 'undo': {
      const r = data()
      r.end = r.events.pop()!.t
      void restore(r, r.end, true)
      break
    }
    case 'saveNow':
      if (archive()) files()
      else modal('Save failed', '<p>Storage unavailable. Use Export world to keep a file.</p>')
      break
    case 'export':
      exportWorld(data())
      break
    case 'shareSeed':
      exportWorld({ ...data(), events: [], ancestors: [], end: 0 })
      break
    case 'upload':
      $('read').click()
      break
    case 'survival':
      newWorld(config(0, 'Survival', Date.now() >>> 0))
      break
    case 'daily':
      newWorld(config(0, 'Daily World'))
      break
    case 'sandbox':
      sandbox()
      break
    case 'editWorld':
      sandbox(true)
      break
    case 'begin': {
      if (!$<HTMLInputElement>('seed').reportValidity() || !$<HTMLInputElement>('seed').value) return
      const c = config(0, 'Sandbox', val('seed'))
      newWorld({
        ...c,
        count: val('count'),
        towns: Math.max(val('count'), val('towns')),
        people: val('people'),
        current: val('current'),
        weather: val('weather'),
        stores: val('stores'),
      })
      break
    }
    case 'setConditions':
      for (const op of ['weather', 'current'] as const)
        if (w[op] !== val(op)) commit({ op, i: 0, x: val(op), z: 0 })
      dialog.close()
      break
    case 'addGoods':
    case 'addPeople': {
      const g = id === 'addGoods'
      commit({
        op: g ? 'stores' : 'people',
        i: Math.max(0, view.selected),
        x: g ? 25 : 10,
        z: g ? $<HTMLSelectElement>('resource').selectedIndex : 0,
      })
      dialog.close()
      break
    }
    case 'details':
      if (view.selected >= 0) modal(name(view.selected), inspect(w, view.selected), true, 'Port register')
      break
    case 'lab':
      modal('Observatory', lab(w, view, ms, 0), true)
      break
  }
}
document.addEventListener('input', (e) => {
  const input = e.target as HTMLInputElement,
    id = input.id
  const out = $(id + 'Value')
  if (out) out.innerText = input.value
  if (id === 'count' || id === 'towns') {
    const towns = $<HTMLInputElement>('towns')
    towns.min = String(val('count'))
    towns.value = String(Math.max(val('towns'), val('count')))
    $('townsValue').innerText = towns.value
  }
  if (id in volumes) {
    volumes[id as Channel] = Number(input.value)
    sound.mix()
  }
  if (id === 'silent') {
    sound.mute = input.checked
    sound.mix()
    paint()
  }
  if (id === 'contrast') document.body.classList.toggle('high', input.checked)
  if (id === 'labels') view.labels = input.checked
  if (id === 'motion') view.motion = !input.checked
  if (id === 'day') view.day = input.checked
  if (id === 'quality') {
    view.quality = input.value
    view.dim = 1
    view.resize()
  }
  savePrefs()
})
document.addEventListener('change', async (e) => {
  const input = e.target as HTMLInputElement
  if (input.id === 'read' && input.files?.length) {
    const file = input.files[0]
    try {
      if (file.size > 1500000) throw new Error()
      const r = parse(await file.text())
      if (dialog.open) await restore(r, r.end)
    } catch {
      modal(
        'Import rejected',
        '<p>Choose a valid ' + VERSION + ' replay up to 1.5 MB. No changes were made.</p>',
      )
    }
  }
})
dialog.addEventListener('close', () => {
  loading++
  worker?.terminate()
  worker = null
  accepted = null
  preview = false
  paint()
})
window.addEventListener('pagehide', autosave)
window.addEventListener('blur', () => {
  pointers.clear()
  drag = null
  view.drag = null
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) autosave()
})
document.addEventListener('pointerdown', () => sound.start(), true)
document.addEventListener('click', (ev) => {
  const b = (ev.target as Element).closest('button')
  if (!b) return
  const id = b.id,
    d = b.dataset
  if (!actions.includes(id)) sound.fx('ui')
  if (d.lab) {
    modal('Observatory', lab(w, view, ms, +d.lab), true)
    return
  }
  if (d.load || d.export || d.delete || d.erase) {
    const idx = Number(d.load ?? d.export ?? d.delete ?? d.erase)
    const v = idx < 0 ? load<Saved | null>('recovery', null) : saves[idx]
    if (!v) return
    if (d.load) void restore(v.trail, v.trail.end)
    if (d.export) exportWorld(v.trail)
    if (d.delete)
      modal(
        'Delete checkpoint?',
        '<p>' +
          caption(v.trail.cfg) +
          ' · week ' +
          v.trail.end +
          '</p><div class="row">' +
          choice('data-erase="' + idx + '"', 'Delete', 'primary') +
          choice('id="saves2"', 'Cancel', 'soft') +
          '</div>',
      )
    if (d.erase) {
      if (idx < 0) storeData('recovery', null)
      else {
        saves.splice(idx, 1)
        storeData('saves', saves)
      }
      files()
    }
    return
  }
  if (d.select) {
    select(+d.select)
    if (tool !== 'move') action(tool)
    return
  }
  if (d.edge) {
    if (!preview) dialog.close()
    tryAction({ op: d.op as Act['op'], i: view.selected, x: +d.edge, z: 0 })
    return
  }
  if (d.speed) {
    speed = +d.speed
    paused = false
  } else if (d.level) newWorld(config(+d.level))
  else if (d.layer) {
    view.layer = +d.layer
    if (view.layer === 3) notify('Weather · Teal is calm, orange marks storms. Labels show risk.')
    $('layers').querySelector('span')!.textContent = overlays[view.layer]
    dialog.close()
  } else if (actions.includes(id)) action(id)
  else
    switch (id) {
      case 'pause':
        paused = !paused
        break
      case 'in':
        view.zoomBy(1.26)
        break
      case 'out':
        view.zoomBy(1 / 1.26)
        break
      case 'north':
        view.reset()
        break
      case 'audio':
        sound.mute = !sound.mute
        sound.mix()
        savePrefs()
        break
      case 'close':
      case 'cancel':
        dialog.close()
        accepted = null
        preview = false
        break
      case 'accept':
        dialog.close()
        if (accepted) commit(accepted)
        accepted = null
        break
      case 'dismiss':
        view.selected = -1
        tool = 'move'
        break
      case 'fold':
        $('brief').hidden = !$('brief').hidden
        $('fold').innerHTML = icon($('brief').hidden ? 'down' : 'up')
        break
      case 'next':
        newWorld(config(w.cfg.level + 1))
        break
      case 'restart':
        newWorld(w.cfg)
        break
      default:
        show(id)
    }
  paint()
})
let drag: {
  x: number
  y: number
  id: number
  p: Point
  az: number
  tilt: number
  rotate: boolean
  start: Point
  moved: boolean
} | null = null
const pointers = new Map<number, Point>()
let pinch = 0
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, { x: e.clientX, z: e.clientY })
  if (pointers.size > 1) {
    drag = null
    view.drag = null
    const [a, b] = [...pointers.values()]
    pinch = dist(a, b)
    return
  }
  const x = e.clientX,
    y = e.clientY,
    id = view.hit(w, x, y)
  drag = {
    x,
    y,
    id,
    p: view.plane(x, y),
    az: view.az,
    tilt: view.tilt,
    rotate: e.button === 2 || e.shiftKey,
    start: w.isles[id] ? { x: w.isles[id].x, z: w.isles[id].z } : { x: 0, z: 0 },
    moved: false,
  }
  if (id >= 0 && !drag.rotate) select(id)
}
canvas.onpointermove = (e) => {
  if (!pointers.has(e.pointerId)) return
  pointers.set(e.pointerId, { x: e.clientX, z: e.clientY })
  if (pointers.size >= 2) {
    const [a, b] = [...pointers.values()],
      d = dist(a, b)
    if (pinch) view.zoomBy(d / pinch)
    pinch = d
    return
  }
  if (!drag) return
  const a = drag,
    dx = e.clientX - a.x,
    dy = e.clientY - a.y
  if (!a.moved && Math.hypot(dx, dy) < 4) return
  if (!a.moved && a.id >= 0 && !a.rotate) sound.fx('drag')
  a.moved = true
  const q = view.plane(e.clientX, e.clientY)
  if (a.rotate) {
    view.az = a.az - dx * 0.008
    view.tilt = clamp(a.tilt + dy * 0.005, 0.38, 1.46)
  } else if (a.id === -1) view.pan(a.p.x - q.x, a.p.z - q.z)
  else if (!w.isles[a.id].fixed) {
    const l = w.width - w.isles[a.id].r
    view.drag = { x: clamp(a.start.x + q.x - a.p.x, -l, l), z: clamp(a.start.z + q.z - a.p.z, -l, l) }
  }
}
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId)
  const a = drag
  drag = null
  if (!a || a.rotate) return
  if (a.id < 0) {
    if (!a.moved) {
      view.selected = -1
      tool = 'move'
      paint()
    }
    return
  }
  if (a.moved && w.isles[a.id].fixed) return bad('Weigh anchor before moving this island.')
  if (view.drag) {
    const m = view.drag
    view.drag = null
    tryAction({ op: 'move', i: a.id, ...m })
  } else if (tool !== 'move') action(tool, a.id)
}
canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId)
  view.drag = null
  drag = null
}
canvas.oncontextmenu = (e) => e.preventDefault()
canvas.onwheel = (e) => {
  e.preventDefault()
  view.zoomBy(Math.exp(-e.deltaY * 0.0012))
}
window.onkeydown = (e) => {
  sound.start()
  if (dialog.open || e.ctrlKey || e.metaKey || e.altKey) return
  const key = e.key.toLowerCase(),
    i = view.selected
  if (e.key === ' ' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible')) return
  const k: Record<string, string> = {
    ' ': 'pause',
    r: 'rotate',
    a: 'anchor',
    x: 'sever',
    b: 'bind',
    m: 'move',
    f: 'forecast',
    i: 'help',
    home: 'north',
    '+': 'in',
    '-': 'out',
    escape: 'dismiss',
  }
  if (k[key]) {
    e.preventDefault()
    $(k[key]).click()
  }
  if (key === 'q' || key === 'e') view.az += (key === 'q' ? 1 : -1) * 0.24
  if (key.startsWith('arrow')) {
    const dx = key === 'arrowright' ? 0.35 : key === 'arrowleft' ? -0.35 : 0,
      dz = key === 'arrowup' ? -0.35 : key === 'arrowdown' ? 0.35 : 0
    if (i < 0 || e.shiftKey) view.pan(dx, dz)
    else tryAction({ op: 'move', i, x: w.isles[i].x + dx, z: w.isles[i].z + dz })
  }
}
let prev = performance.now(),
  ms = 0
function frame(now: number) {
  const dt = Math.max(0, now - prev)
  prev = now
  const run = !paused && !dialog.open && !drag && !w.lost && !document.hidden
  if (run) {
    elapsed += Math.min(dt, 400) * speed
    while (elapsed >= 1800) {
      const t = performance.now(),
        won = w.win
      advance(w)
      ms = performance.now() - t
      elapsed -= 1800
      paint()
      if (w.tick % 5 === 0) autosave()
      const event = w.log.find(
        (l) => l.t === w.tick && ['failure', 'hunger', 'recovery', 'build', 'land'].includes(l.type),
      )
      if (event) {
        sound.fx(event.type)
        if (['failure', 'hunger', 'recovery'].includes(event.type)) notify(event.msg)
      }
      if ((!won && w.win) || w.lost) {
        result()
        break
      }
    }
  }
  sound.update(w)
  if (!dialog.open || now - view.last > 275) {
    view.draw(w, dt, elapsed / 1800)
    view.last = now
  }
  requestAnimationFrame(frame)
}
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  paused = true
  notify('Graphics interrupted. World paused.')
})
canvas.addEventListener('webglcontextrestored', () => {
  view.setup(w)
  notify('Graphics restored. Press Play to resume.')
})
paint()
view.setup(w)
requestAnimationFrame(frame)
