import { pack } from '../src/dispatch.ts'
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { type World, type Act, VERSION, config, random, total, sum, mean, zeros, N } from '../src/world.ts'
import { start, advance, forward, forecast, spectra, groups } from '../src/sim.ts'
import { act, transport, span, linked, resolve, graph } from '../src/ocean.ts'
import { paths, residual } from '../src/economy.ts'
import { trace, parse, replay, seek, type Event } from '../src/history.ts'
import { solve } from './routes.ts'
const begin = performance.now()
let worst = 0,
  worstGap = 1,
  peaks = 0,
  steps = 0
function close(a: number, b: number, e = 1e-8) {
  assert(Math.abs(a - b) < e, a + ' vs ' + b)
}
function verify(w: World) {
  if (w.lp) {
    assert(w.violation < 1e-7)
    assert(Math.abs(w.gap) < 1e-6)
  }
  assert.equal(total(w), w.basePop + w.birth - w.death)
  const q = w.towns.map(() => zeros())
  for (const s of w.ships) {
    assert(
      s.q > 0 &&
        s.q <= 3.5 &&
        s.remaining >= 0 &&
        s.remaining <= s.q &&
        s.duration > 0 &&
        s.time >= 0 &&
        s.time < s.duration,
    )
    assert.equal(s.path[0], w.towns[s.from].i)
    assert.equal(s.path.at(-1), w.towns[s.to].i)
    q[s.to][s.k] += s.q
  }
  for (const e of w.edges)
    assert(e.cap > 0 && e.used >= 0 && e.used < e.cap + 1e-8 && Number.isFinite(e.cost))
  for (const t of w.towns) {
    assert(t.stock.every((a) => a >= -1e-9 && Number.isFinite(a)) && t.price.every((a) => a > 0 && a < 20))
    assert(t.age.every((a) => Number.isInteger(a) && a >= 0))
    assert(t.balance >= 0 && Number.isFinite(t.balance))
    close(sum(t.policy), 1)
    t.incoming.forEach((v, k) => close(v, q[t.id][k]))
  }
  for (const a of w.isles) {
    assert(Number.isFinite(a.rot + a.x + a.z + a.green + a.risk + a.temp + a.harbor))
    assert(Math.max(Math.abs(a.x), Math.abs(a.z)) + a.r < w.width + 0.001)
    for (const b of w.isles.slice(a.id + 1)) {
      const gap = span(a, b)
      worstGap = Math.min(gap, worstGap)
      assert(gap > 0.1389, 'intersecting coasts ' + gap)
      if (linked(w, a.id, b.id)) assert(gap <= 1.051, 'broken bond ' + gap)
    }
  }
  assert(w.field.every((x) => x >= 0 && x <= 1))
  const error = Math.max(...residual(w).map(Math.abs))
  worst = Math.max(worst, error)
  assert(error < 1e-6)
  peaks = Math.max(peaks, w.ships.length)
}
const scenarios = []
for (let level = 0; level < 12; level++) {
  const { w, moves } = solve(level)
  assert(w.win > 0, 'unreached ' + level)
  verify(w)
  const r = trace(
    w,
    moves.map((m) => ({ ...m, t: 0 })),
    [],
  )
  assert.deepEqual(replay(parse(JSON.stringify(r))), w)
  scenarios.push({ name: config(level).level + 1, week: w.win, moves })
}
const c = start(config()),
  backup = structuredClone(c),
  m: Act = { op: 'move', i: 0, x: -3, z: 0.5 }
const f = forecast(c, m)!
assert.deepEqual(f.values, forecast(c, m)!.values)
assert.deepEqual(c, backup)
act(c, m)
forward(c, 3)
act(c, { i: 0, op: 'anchor', x: 0, z: 0 })
forward(c, 12)
const r = trace(
  c,
  [
    { ...m, t: 0 },
    { i: 0, op: 'anchor', x: 0, z: 0, t: 3 },
  ],
  [],
)
assert.deepEqual(await seek(r, r.end, () => true), c)
const branch = replay(r, 2)
branch.towns[0].stock[0] = 5000
assert.deepEqual(replay(r), c)
for (const bad of [
  null,
  {},
  [0],
  { ...r, end: 1e12 },
  { ...r, version: '0' },
  { ...r, events: [{ ...m, t: 1, op: 'stores' }] },
  { ...r, cfg: { ...r.cfg, count: 70 } },
  { ...r, events: [{ ...m, t: 1, x: 'bad' }] },
  { ...r, events: [{ ...m, t: 0, op: '__proto__' }] },
])
  assert.throws(() => parse(JSON.stringify(bad)))
assert.throws(() => parse('1'.repeat(1500001)))
assert.throws(() => parse('{'))
// One conservative upwind step and discrete Fourier eigenmode of the periodic diffusion stencil.
const vel = zeros(N * N * 2),
  constant = zeros(N * N).fill(0.42)
transport(constant, vel).forEach((x) => close(x, 0.42))
const mode = constant.map((_, j) => Math.sin(((j % N) * 2 * Math.PI) / N)),
  lambda = 4 * Math.sin(Math.PI / N) ** 2
const convergence: number[] = []
for (const sub of [1, 2, 4, 8, 16, 32]) {
  let u = mode
  for (let j = 0; j < sub; j++) u = transport(u, vel, 0.12 / sub)
  const err = Math.max(...u.map((x, j) => Math.abs(x - mode[j] * Math.exp(-0.12 * lambda))))
  convergence.push(err)
  close(sum(u), 0)
}
assert(convergence.every((e, i) => !i || e < convergence[i - 1] * 0.52))
const g = start({ ...config(0, 'Sandbox'), count: 3, towns: 3 })
g.edges = [0, 1].map((a) => ({ a, b: a + 1, cap: 5, distance: 4, cost: 1, face: 0, bridge: false, used: 0 }))
const spec = spectra(g)
spec.eig.forEach((v, i) => close(v, [0, 1, 3][i]))
spec.resistance.forEach((v) => close(v, 1))
assert.equal(spec.cuts.length, 2)
assert.equal(groups(g).length, 1)
g.edges.push({ ...g.edges[0], b: 2, cost: 4 })
close(paths(g, 0)[2].cost, 2)
assert.deepEqual(paths(g, 0)[2].path, [0, 1, 2])
const h = start(config())
const [left, right] = h.isles
left.x = -0.6
left.z = right.z
left.vx = 0.6
right.vx = -0.9
const impulse = left.mass * left.vx + right.mass * right.vx
resolve(h)
close(left.mass * left.vx + right.mass * right.vx, impulse)
// Two shared lanes. Taking the highest-valued long bid first would earn only 7.
const optimal = pack(
  [7, 5, 4],
  [
    [1, 1, 0, 1],
    [1, 0, 1, 1],
  ],
)
close(optimal.value, 9)
close(optimal.gap, 0)
close(optimal.violation, 0)
for (let i = 0; i < 120; i++) {
  const c = [((i * 7) % 11) + 1, ((i * 17) % 13) + 1],
    a = 1 + (i % 5),
    b = 1 + ((i * 3) % 7),
    h = 1 + ((i * 19) % 9)
  const p = pack(c, [
    [1, 0, a],
    [0, 1, b],
    [1, 1, h],
  ])
  let exact = 0
  for (let x = 0; x <= a; x++)
    for (let y = 0; y <= b; y++) if (x + y <= h) exact = Math.max(exact, x * c[0] + y * c[1])
  close(p.value, exact)
  close(p.gap, 0)
  close(p.violation, 0)
}
const tests = 1000
for (let seed = 0; seed < tests; seed++) {
  const rnd = { rng: seed + 1363 },
    u = () => random(rnd),
    count = 3 + (seed % 8)
  const w = start({
    ...config(0, 'Sandbox', seed),
    count,
    towns: count + (seed % 4),
    weather: (seed % 4) * 0.5,
    stores: seed % 5,
    people: 0.25 + (seed % 6) * 0.55,
    current: seed % 4,
  })
  const events: Event[] = []
  const duration = seed % 200 === 0 ? 1250 : seed % 40 === 0 ? 202 : 24
  for (let j = 0; j < duration; j++) {
    if (j % 6 === 0) {
      const i = Math.floor(u() * count),
        op = (['move', 'rotate', 'move', 'anchor', 'bind', 'sever'] as const)[Math.floor(u() * 6)]
      const m = {
        i,
        op,
        x:
          op === 'rotate'
            ? Math.PI / 6
            : op === 'move'
              ? u() * 17 - 8.5
              : op === 'anchor'
                ? 0
                : Math.floor(u() * count),
        z: op === 'move' ? u() * 17 - 8.5 : 0,
        t: j,
      }
      if (act(w, m)) events.push(m)
    }
    advance(w)
    steps++
    if (j % 7 === 0 || j === duration - 1) verify(w)
  }
  if (seed % 19 === 0) assert.deepEqual(replay(parse(JSON.stringify(trace(w, events, [])))), w)
}
const stress = start({ ...config(0, 'Sandbox', 721), count: 48, towns: 120, weather: 0.62 })
for (const a of stress.isles) {
  a.x = ((a.id % 8) - 3.5) * 4.13
  a.z = (Math.floor(a.id / 8) - 2.5) * 4.13
}
graph(stress)
forward(stress, 10)
const count = stress.ships.length,
  parts = Math.ceil(2000 / count)
// Disaggregate outstanding orders into equal waybills without increasing mass.
stress.ships = stress.ships.flatMap((s) =>
  Array.from({ length: parts }, () => ({ ...s, q: s.q / parts, remaining: s.remaining / parts })),
)
const concurrent = stress.ships.length
assert(concurrent >= 2000)
verify(stress)
const times = []
for (let i = 0; i < 64; i++) {
  const t = performance.now()
  advance(stress)
  times.push(performance.now() - t)
  verify(stress)
}
const stats = {
  version: VERSION,
  tests,
  steps,
  scenarios,
  fixtures: {
    packingOptimum: optimal.value,
    exactComparisons: 120,
    replay: true,
    mass: true,
    contact: true,
    orderConvergence: convergence,
    laplacian: spec.eig,
    resistance: spec.resistance,
    offDiagonal: spec.eps,
  },
  worst,
  worstGap,
  peaks,
  forecastMs: f.ms,
  stress: {
    islands: 48,
    towns: 120,
    orders: count,
    waybills: concurrent,
    stepMeanMs: mean(times),
    p95Ms: times.sort((a, b) => a - b)[60],
    rssBytes: process.memoryUsage().rss,
  },
  elapsedSeconds: (performance.now() - begin) / 1000,
}
console.log({ ...stats, scenarios: scenarios.map((s) => s.week) })
mkdirSync('tmp', { recursive: true })
writeFileSync('tmp/numerics.json', JSON.stringify(stats, null, 2))
