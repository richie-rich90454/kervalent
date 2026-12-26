export const VERSION = '1.0.0-pre.1'
export const goods = [
  'Grain',
  'Fish',
  'Water',
  'Timber',
  'Stone',
  'Ore',
  'Coal',
  'Clay',
  'Iron',
  'Tools',
  'Bricks',
  'Cloth',
  'Wool',
  'Flour',
  'Remedies',
  'Salt',
]
export const sectors = [
  'Fields',
  'Fishery',
  'Wells',
  'Forestry',
  'Quarry',
  'Mine',
  'Furnace',
  'Smithy',
  'Kiln',
  'Weaving',
  'Mill',
  'Apothecary',
]
export const regions = [
  'Breadbasket',
  'Iron coast',
  'Woodland',
  'Reef',
  'Highland',
  'Marsh',
  'Orchard',
  'Steppe',
]
export const names = [
  'Solmere',
  'Cairn',
  'Briar',
  'Tern',
  'Highfell',
  'Aster',
  'Honeywick',
  'Larch',
  'Rime',
  'Eyrie',
  'Bell',
  'Valewood',
  'Greyhaven',
  'Cormorant',
  'Orra',
  'Lorn',
  'Limewash',
  'Alder',
  'Linnet',
  'Dunwallis',
  'Tarn',
  'Oriel',
  'Greycap',
  'Rosebay',
  'Shingle',
  'Acre',
  'Shoal',
  'Holt',
  'Bower',
  'Elm',
  'Sunreach',
  'Agate',
  'Ferndale',
  'Russet',
  'Saltcote',
  'Crown',
  'Hearth',
  'Grebe',
  'Islet',
  'Haven',
  'Vole',
  'Nettle',
  'Peregrine',
  'Gorse',
  'Amber',
  'Oatmere',
  'Topaz',
  'Wing',
]
export const missions = [
  [
    'The grain crossing',
    'Bind Solmere to Cairn and land 6 grain there.',
    'Drag Solmere east until the crossing turns gold. Bind the islands, then let the grain ships sail.',
    5,
    0.18,
    1,
  ],
  [
    'A steady harbor',
    'Anchor two trading islands and deliver 28 units.',
    'A fixed pair stays in range as the tide turns. More harbors move cargo sooner.',
    6,
    0.48,
    1,
  ],
  [
    'Facing the wind',
    'Face two harbors toward each other and deliver 40 units.',
    'Rotate both islands. Docks point along the dashed routes when aligned.',
    5,
    0.54,
    2,
  ],
  [
    'The long road',
    'Connect six islands in one trade network for 6 weeks.',
    'Close gaps between clusters. A bridge holds in rough water.',
    6,
    0.6,
    6,
  ],
  [
    'The bread line',
    'Feed every island at 92% or better for 8 weeks.',
    'Keep farms within reach of industrial shores. Watch the provisions layer.',
    7,
    0.33,
    8,
  ],
  [
    'Three spans',
    'Maintain three bridges and deliver 90 units.',
    'Drag neighbors close. Avoid tying up a port needed by a remote island.',
    7,
    0.38,
    1,
  ],
  [
    'Cut the cord',
    'Sever the old span. Give Cairn a new bridge and land 16 units there.',
    'The old span runs to Solmere. Free Cairn to reach a different supplier.',
    6,
    0.47,
    1,
  ],
  [
    'Shelter belt',
    'Keep four islands anchored with average exposure below 35% for 6 weeks.',
    'Open Weather and steer toward calmer water. Bridges spread damage.',
    8,
    0.68,
    6,
  ],
  [
    'New roofs',
    'Grow the population by 3% with four active trading islands.',
    'Bring food, tools and building materials into the same network.',
    7,
    0.25,
    1,
  ],
  [
    'The iron road',
    'Ship 12 iron or tools and sustain two bridges.',
    'Put a mine near a smithy. Inland demand follows industrial growth.',
    8,
    0.5,
    2,
  ],
  [
    'Two horizons',
    'Keep exactly two trade networks, each with at least three islands, for 10 weeks.',
    'Separate the two groups, then fix the most exposed ends.',
    8,
    0.73,
    10,
  ],
  [
    'The common sea',
    'Connect all nine islands, feed them at 85% and hold two bridges for 12 weeks.',
    'Balance access with redundancy. Use the forecast before changing a busy crossing.',
    9,
    0.62,
    12,
  ],
] as const
export type Mode = 'Journey' | 'Survival' | 'Sandbox' | 'Daily World'
export type Config = {
  mode: Mode
  seed: number
  level: number
  count: number
  towns: number
  weather: number
  stores: number
  people: number
  current: number
}
export type Point = { x: number; z: number }
export type Isle = Point & {
  id: number
  r: number
  kind: number
  vx: number
  vz: number
  rot: number
  spin: number
  fixed: boolean
  mass: number
  inertia: number
  temp: number
  rain: number
  wet: number
  green: number
  wind: number
  risk: number
  smog: number
  harbor: number
  damage: number
  wait: number
  util: number
  ids: number[]
}
export type Town = {
  id: number
  i: number
  age: number[]
  homes: number
  stock: number[]
  incoming: number[]
  price: number[]
  capital: number[]
  policy: number[]
  labor: number[]
  wage: number
  employment: number
  food: number
  amenity: number
  balance: number
  needs: number[]
  made: number[]
  bought: number[]
  builds: number
  move: number
  short: number
  plan: string
}
export type Edge = {
  a: number
  b: number
  distance: number
  cost: number
  cap: number
  used: number
  bridge: boolean
  face: number
}
export type Ship = {
  from: number
  to: number
  k: number
  q: number
  path: number[]
  time: number
  duration: number
  cost: number
  queued: number
  remaining: number
}
export type Act = {
  op: 'move' | 'rotate' | 'anchor' | 'bind' | 'sever' | 'weather' | 'current' | 'stores' | 'people'
  i: number
  x: number
  z: number
}
export type World = {
  cfg: Config
  tick: number
  rng: number
  isles: Isle[]
  towns: Town[]
  bonds: number[][]
  edges: Edge[]
  ships: Ship[]
  log: { t: number; msg: string; type: string }[]
  field: number[]
  vel: number[]
  width: number
  made: number[]
  used: number[]
  init: number[]
  delivered: number[]
  flow: number[]
  basePop: number
  birth: number
  death: number
  streak: number
  win: number
  lost: boolean
  actions: number
  cuts: number
  turns: number
  order: number
  stress: number
  solve: number
  iters: number
  lp: number
  gap: number
  violation: number
  trade: number
  series: number[][]
  migration: number
  weather: number
  current: number
  cost: number
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const zeros = (n = 16) => Array<number>(n).fill(0)
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const pop = (t: Town) => sum(t.age)
export const total = (w: World) => sum(w.towns.map(pop))
export const mean = (a: number[]) => sum(a) / Math.max(1, a.length)
export const name = (i: number) => names[i]
export const local = (w: World, i: Isle) => i.ids.map((id) => w.towns[id])
export const eat = (w: World, i: Isle) => mean(local(w, i).map((t) => t.food))
export function random(w: { rng: number }) {
  w.rng = (Math.imul(1664525, w.rng) + 1013904223) >>> 0
  return w.rng / 4294967296
}
export function hash(s: string) {
  let n = 327
  for (const c of s) n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0
  return n
}
export function record(w: World, msg: string, type = 'news') {
  w.log.unshift({ t: w.tick, msg, type })
  if (w.log.length > 160) w.log.pop()
}
export function config(level = 0, mode: Mode = 'Journey', seed = hash('Kervalent/' + level)): Config {
  let [, , , count, weather] = missions[level]
  if (mode === 'Daily World') {
    seed = hash(VERSION + '/' + new Date().toISOString().slice(0, 10))
    level = seed % 12
    count = missions[level][3]
    weather = missions[level][4]
  }
  return {
    mode,
    seed,
    level,
    count: mode === 'Survival' ? 8 : count,
    towns: mode === 'Survival' ? 8 : count,
    weather,
    stores: 1,
    people: 1,
    current: 1,
  }
}
export const N = 14
export function create(cfg: Config): World {
  const w: World = {
    cfg: { ...cfg },
    tick: 0,
    rng: cfg.seed,
    isles: [],
    towns: [],
    bonds: [],
    edges: [],
    ships: [],
    log: [],
    field: zeros(N * N),
    vel: zeros(N * N * 2),
    width: Math.max(10, Math.ceil(Math.sqrt(cfg.count)) * 2.9),
    made: zeros(),
    used: zeros(),
    init: zeros(),
    delivered: zeros(),
    flow: zeros(cfg.count ** 2),
    basePop: 0,
    birth: 0,
    death: 0,
    streak: 0,
    win: 0,
    lost: false,
    actions: 0,
    cuts: 0,
    turns: 0,
    order: 0,
    stress: 0,
    solve: 0,
    iters: 0,
    lp: 0,
    gap: 0,
    violation: 0,
    trade: 0,
    series: [],
    migration: 0,
    weather: cfg.weather,
    current: cfg.current,
    cost: 0,
  }
  const rand = () => random(w),
    n = cfg.count,
    cols = Math.ceil(Math.sqrt(n)),
    story = cfg.mode === 'Journey' || cfg.mode === 'Daily World'
  const ports = [
    [-4.85, 0.45, 2.02, -0.92],
    [1.2, 0.48, 1.85, 0.35],
    [-1.55, -4.05, 1.64, 0.33],
    [5.75, -2.13, 1.65, 1.87],
    [4.38, 4.18, 1.62, -1.12],
    [-2.24, 4.58, 1.56, 1.4],
    [-5.99, -4.15, 1.53, 0.17],
    [3.1, -5.94, 1.38, 0.46],
    [-6.8, 4.65, 1.45, 1.3],
  ]
  for (let id = 0; id < n; id++) {
    const kind = story && id < 5 ? id : Math.floor(rand() * 8)
    let [x, z, r, rot] = ports[id] ?? [0, 0, 0, 0]
    if (n > 9 || !story) {
      x = ((id % cols) - (cols - 1) / 2) * 5.25 + (rand() - 0.5) * 0.75
      z = (Math.floor(id / cols) - (Math.ceil(n / cols) - 1) / 2) * 4.65 + (rand() - 0.5) * 0.65
      r = 1.55 + rand() * 0.33
      rot = rand() * 6
    } else if (cfg.level || cfg.mode === 'Daily World') {
      x += (rand() - 0.5) * 0.44
      z += (rand() - 0.5) * 0.48
      rot += rand() * 3
    }
    if (story && cfg.level === 6 && id === 0) x = -3.2
    const mass = r * r * (1 + kind * 0.06)
    w.isles.push({
      id,
      kind,
      r,
      x,
      z,
      rot,
      vx: 0,
      vz: 0,
      spin: 0,
      mass,
      inertia: 0.5 * r * r * mass,
      fixed: false,
      temp: 18,
      rain: 0.4,
      wet: 0.46 + rand() * 0.32,
      green: 0.48 + rand() * 0.28,
      wind: 0.1,
      risk: 0.1,
      smog: 0,
      harbor: 1,
      damage: 0,
      wait: 0,
      util: 0,
      ids: [],
    })
  }
  if (story && cfg.level === 6) w.bonds.push([0, 1])
  for (let id = 0; id < cfg.towns; id++) {
    const i = id % n,
      u = w.isles[i],
      kind = u.kind,
      b = Math.floor((88 + rand() * 35) * cfg.people),
      f = kind === 0
    const stock = [
      f ? 56 : kind === 1 ? 1 : 13,
      kind === 3 ? 30 : 6,
      22,
      9,
      8,
      kind === 1 ? 30 : 3,
      7,
      5,
      2,
      3,
      4,
      4,
      f ? 22 : 3,
      4,
      3,
      3,
    ].map((q) => q * cfg.stores)
    const capital = [0.72, 0.44, 1, 0.42, 0.34, 0.31, 0.25, 0.18, 0.24, 0.28, 0.4, 0.23]
    for (const k of [
      [0, 10],
      [5, 6, 7],
      [3, 11],
      [1, 2],
      [4, 8],
      [2, 11],
      [0, 9],
      [0, 3],
    ][kind])
      capital[k] += 1.32
    u.ids.push(id)
    const a = Math.floor(b * 0.21),
      c = Math.floor(b * 0.15)
    w.towns.push({
      id,
      i,
      age: [a, b - a - c, c],
      homes: Math.round(b * 1.11),
      stock,
      incoming: zeros(),
      price: zeros().fill(1),
      capital,
      policy: [0.34, 0.33, 0.33],
      labor: zeros(12),
      wage: 1,
      employment: 0.8,
      food: 1,
      amenity: 0.7,
      balance: 95,
      needs: zeros(),
      made: zeros(),
      bought: zeros(),
      builds: 0,
      move: 0,
      short: 0,
      plan: 'Surveying',
    })
    stock.forEach((q, k) => (w.init[k] += q))
  }
  w.basePop = total(w)
  w.field = w.field.map(() => 0.16 + 0.5 * rand())
  record(w, 'The first survey counts ' + w.basePop + ' residents across ' + n + ' islands.', 'start')
  return w
}
