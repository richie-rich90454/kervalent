import { pack } from './dispatch.ts'
import {
  type World,
  type Town,
  type Isle,
  type Edge,
  mean,
  clamp,
  zeros,
  random,
  sum,
  pop,
  record,
  name,
  sectors,
  goods,
  local,
} from './world.ts'
type Recipe = [number, number][]
const outputs: Recipe[] = [
  [
    [0, 4.8],
    [12, 1.2],
  ],
  [
    [1, 3.7],
    [15, 1.35],
  ],
  [[2, 5.8]],
  [[3, 2.8]],
  [
    [4, 2.6],
    [7, 1.3],
  ],
  [
    [5, 3.6],
    [6, 2.1],
  ],
  [[8, 2.6]],
  [[9, 2.6]],
  [[10, 3.3]],
  [[11, 2.2]],
  [[13, 2.4]],
  [[14, 1.45]],
]
const inputs: Recipe[] = [
  [[2, 0.42]],
  [],
  [],
  [],
  [],
  [],
  [
    [5, 1.3],
    [6, 0.66],
  ],
  [
    [8, 0.68],
    [3, 0.32],
  ],
  [
    [7, 0.94],
    [6, 0.29],
  ],
  [[12, 0.83]],
  [[0, 1.25]],
  [
    [2, 0.26],
    [15, 0.48],
  ],
]
export const reserve = [10, 5, 12, 7, 6, 5, 4, 4, 4, 4, 5, 4, 4, 4, 3, 3]
const base = [1, 1.2, 0.8, 1.3, 1.1, 1.3, 1.2, 0.9, 2, 2.6, 1.65, 2, 1, 1.55, 2.1, 0.82]
const favor = [
  [0, 10],
  [5, 6, 7],
  [3, 11],
  [1, 2],
  [4, 8],
  [2, 11],
  [0, 9],
  [0, 3],
]
export function target(t: Town, k: number) {
  return reserve[k] * (0.38 + 0.006 * pop(t)) + (k === 0 && t.capital[5] > 1 ? 7 : 0)
}
function take(w: World, t: Town, k: number, q: number) {
  const n = Math.min(q, t.stock[k])
  t.stock[k] -= n
  w.used[k] += n
  t.needs[k] += q
  return n
}
function yieldFactor(a: Isle, s: number) {
  return (
    (favor[a.kind].includes(s) ? 1.55 : 0.77) *
    (s === 0
      ? (a.kind === 1 ? 0.14 : a.kind === 0 ? 1 : 0.44) *
        (0.28 + 1.08 * a.wet * clamp(1 - Math.abs(20 - a.temp) * 0.044))
      : s === 1
        ? (a.kind === 3 ? 1 : 0.66) * (1.2 - 0.7 * a.wind)
        : s === 2
          ? 0.63 + a.rain
          : s === 3 || s === 11
            ? 0.32 + a.green
            : 1)
  )
}
function margin(t: Town, a: Isle, s: number) {
  const value = sum(
    outputs[s].map(([k, q]) => q * t.price[k] * clamp(1 - t.stock[k] / (target(t, k) * 3), 0.04, 1)),
  )
  return value * yieldFactor(a, s) - sum(inputs[s].map(([k, q]) => q * t.price[k]))
}
function invest(w: World, t: Town, a: Isle) {
  // Compare a no-project baseline with constant-price five-week return estimates.
  const gain = sectors.map(
    (_, s) => ((5 * Math.max(0, margin(t, a, s)) * 0.21) / (1 + t.capital[s])) * t.policy[0] * 2 - 0.4,
  )
  gain.push(
    8 * Math.max(0, pop(t) / t.homes - 0.82) + t.policy[1] * 0.7 - 0.41,
    ((a.wait + a.util + a.risk) * t.policy[2] * 5) / a.harbor - 0.56,
  )
  const best = gain.indexOf(Math.max(...gain))
  if (gain[best] <= 0 || t.balance < 5 || t.stock[3] < 1.6 || t.stock[9] < 0.46 || t.stock[10] < 0.7) return
  take(w, t, 3, 1.6)
  take(w, t, 9, 0.46)
  take(w, t, 10, 0.7)
  t.balance -= 5
  t.builds++
  t.plan = best === 12 ? 'Housing' : best === 13 ? 'Harbor' : sectors[best]
  if (best === 12) t.homes += 9
  else if (best === 13) a.harbor += 0.115 / a.harbor ** 1.5
  else t.capital[best] += 0.21
  record(
    w,
    name(a.id) + ' invested in ' + t.plan.toLowerCase() + ' after reserving timber, tools and bricks.',
    'build',
  )
}
function produce(w: World, t: Town, a: Isle) {
  t.needs.fill(0)
  t.made.fill(0)
  const people = pop(t)
  const weights = sectors.map(
    (_, s) =>
      t.capital[s] ** 0.62 * (0.49 + Math.max(0, margin(t, a, s)) * 0.27 + (s < 3 ? 0.96 * t.policy[1] : 0)),
  )
  const supply = t.age[1] / 64,
    denom = sum(weights)
  const kit = 0.84 + 0.21 * clamp(t.stock[9] / 3)
  for (let s = 0; s < 12; s++) {
    const labor = (t.labor[s] = Math.min(t.capital[s] * 0.58, (weights[s] / denom) * supply))
    let runs =
      4 *
      labor ** 0.68 *
      t.capital[s] ** 0.32 *
      yieldFactor(a, s) *
      kit *
      (1 - 0.65 * a.damage) *
      (s < 2 ? 1 - 0.53 * a.wind ** 3 : 1)
    runs = Math.min(
      runs,
      Math.max(...outputs[s].map(([k, q]) => Math.max(0, target(t, k) * 3.5 - t.stock[k]) / q)),
    )
    for (const [k, q] of inputs[s]) runs = Math.min(runs, t.stock[k] / q)
    for (const [k, q] of inputs[s]) take(w, t, k, q * runs)
    for (const [k, q] of outputs[s]) {
      const amt = Math.min(q * runs, Math.max(0, target(t, k) * 3.5 - t.stock[k]))
      t.made[k] += amt
      t.stock[k] += amt
      w.made[k] += amt
    }
  }
  t.employment = clamp(sum(t.labor) / Math.max(0.01, supply))
  t.wage +=
    (clamp(0.45 + t.employment * 0.62 + sum(t.made.map((q, k) => q * t.price[k])) / (people + 5), 0.3, 3) -
      t.wage) *
    0.17
  a.smog = clamp(0.915 * a.smog + 0.017 * (t.made[8] + t.made[10] + t.made[5]) - 0.009 * a.green)
  const demand = 0.039 * people,
    water = 0.024 * people
  let left = demand
  for (const k of [13, 0, 1]) left -= take(w, t, k, left)
  const prev = t.food
  t.food = clamp(Math.min(1 - left / Math.max(0.01, demand), take(w, t, 2, water) / Math.max(0.01, water)))
  t.short = t.food < 0.84 ? t.short + 1 : 0
  if (t.short === 1)
    record(
      w,
      name(t.i) +
        ' met only ' +
        Math.round(100 * t.food) +
        '% of needs. ' +
        (left > 0.1 ? 'Food stores ran short.' : 'Wells ran low.'),
      'hunger',
    )
  if (prev < 0.84 && t.food >= 0.92)
    record(w, 'Replenished stores restored meals at ' + name(t.i) + '.', 'recovery')
  const h = people / 100
  t.amenity = mean([
    t.food,
    clamp(t.homes / Math.max(1, people)),
    ...[
      [9, 0.35],
      [11, 0.32],
      [14, 0.24],
      [15, 0.16],
      [4, 0.25],
      [3, 0.55],
      [10, 0.28],
      [8, 0.25],
    ].map(([k, q]) => take(w, t, k, q * h) / Math.max(0.01, q * h)),
  ])
  const payoff = [
    0.22 * t.wage + 0.018 * sum(t.made),
    0.67 * t.food + 0.22 * t.amenity,
    0.47 * a.util + 0.67 * (1 - a.risk),
  ]
  const prob = t.policy.map((p, k) => p * Math.exp(0.085 * payoff[k]))
  t.policy = prob.map((p) => 0.009 + (0.973 * p) / sum(prob))
  t.balance = clamp(t.balance + people * 0.016 * t.wage * t.employment - 0.7, 0, 600)
  if ((w.tick + t.id) % 5 === 0) invest(w, t, a)
  for (let k = 0; k < 16; k++) {
    const goal = target(t, k)
    const err = clamp((goal - t.stock[k] - 0.5 * t.incoming[k]) / goal, -1, 1)
    t.price[k] += 0.26 * (base[k] * Math.exp(1.24 * err) - t.price[k])
  }
}
export function demographic(w: World) {
  const score = (t: Town) =>
    0.31 * t.food +
    0.21 * t.wage +
    0.15 * t.employment +
    0.18 * t.amenity +
    0.24 * clamp(t.homes / (pop(t) + 1)) -
    0.48 * w.isles[t.i].risk
  for (const t of w.towns) {
    const a = w.isles[t.i],
      p = pop(t)
    if (!p) continue
    if (random(w) < Math.min(0.92, t.age[1] * 0.009 * t.food * t.amenity) && p < t.homes) {
      t.age[0]++
      w.birth++
    }
    if (random(w) < 0.006 * t.age[0] && t.age[0]) {
      t.age[0]--
      t.age[1]++
    }
    if (random(w) < 0.0019 * t.age[1] && t.age[1]) {
      t.age[1]--
      t.age[2]++
    }
    if (random(w) < 0.009 * t.age[2] + 0.57 * (1 - t.food) + Math.max(0, a.risk - 0.65) && p > 2) {
      t.age[t.age[2] ? 2 : t.age[1] ? 1 : 0]--
      w.death++
    }
    if (w.tick % 3 || t.age[1] < 8) continue
    const choices = w.edges
      .filter((e) => e.a === t.i || e.b === t.i)
      .map((e) => ({ b: w.towns[w.isles[e.a + e.b - t.i].ids[0]], e }))
    const weights = choices.map(({ b, e }) =>
      b.homes > pop(b) ? Math.exp(5 * (score(b) - score(t)) - 0.38 * e.cost) : 0,
    )
    let pMove = random(w) * (sum(weights) + 4.2)
    for (let i = 0; i < choices.length; i++)
      if ((pMove -= weights[i]) < 0) {
        const b = choices[i].b
        b.age[1]++
        t.age[1]--
        b.move++
        t.move--
        w.migration++
        break
      }
  }
}
export type Path = { path: number[]; edges: Edge[]; cost: number }
export function paths(w: World, source: number): Path[] {
  const n = w.isles.length,
    done = zeros(n)
  const routes: Path[] = Array.from({ length: n }, (_, i) => ({
    path: [source],
    cost: i === source ? 0 : Infinity,
    edges: [],
  }))
  for (let k = 0; k < n; k++) {
    let u = -1,
      d = Infinity
    for (let i = 0; i < n; i++)
      if (!done[i] && routes[i].cost < d) {
        u = i
        d = routes[i].cost
      }
    if (u < 0) break
    done[u] = 1
    for (const e of w.edges) {
      if (e.a !== u && e.b !== u) continue
      const j = e.a + e.b - u
      if (routes[j].cost > d + e.cost)
        routes[j] = { path: [...routes[u].path, j], edges: [...routes[u].edges, e], cost: d + e.cost }
    }
  }
  return routes
}
function arrivals(w: World) {
  const budget = w.isles.map((a) => 6.8 * a.harbor * (1 - a.damage) * a.ids.length)
  for (const a of w.isles) {
    a.wait = 0
    a.util = 0
  }
  w.ships = w.ships.filter((s) => {
    const a = w.towns[s.from].i,
      b = w.towns[s.to]
    if (s.time === 0) {
      const served = Math.min(budget[a], s.remaining)
      budget[a] -= served
      s.remaining -= served
      w.isles[a].util += served / (6.8 * w.isles[a].harbor * w.isles[a].ids.length)
      if (s.remaining > 1e-9) {
        s.queued++
        w.isles[a].wait += s.q / 7
        return true
      }
    }
    if (++s.time < s.duration) return true
    b.stock[s.k] += s.q
    b.incoming[s.k] = Math.max(0, b.incoming[s.k] - s.q)
    b.bought[s.k] += s.q
    w.delivered[s.k] += s.q
    w.flow[a * w.isles.length + b.i] += s.q
    w.trade += s.q
    if (w.trade === s.q || (s.k === 0 && b.bought[0] === s.q))
      record(
        w,
        name(b.i) +
          ' received ' +
          s.q.toFixed(1) +
          ' ' +
          goods[s.k].toLowerCase() +
          ' from ' +
          name(a) +
          ' after ' +
          (s.time + s.queued) +
          ' weeks.',
        'land',
      )
    return false
  })
}
function market(w: World) {
  const routes = w.isles.map((a) => paths(w, a.id))
  type Bid = { s: Town; t: Town; k: number; path: Path; gain: number }
  const bids: Bid[] = []
  for (let k = 0; k < 16; k++) {
    const sell = w.towns.filter((t) => t.stock[k] - target(t, k) > 0.28)
    for (const t of w.towns) {
      if (t.stock[k] + t.incoming[k] >= target(t, k) - 0.25) continue
      for (const s of sell) {
        const path = routes[s.i][t.i]
        const gain = t.price[k] - s.price[k] - 0.055 * path.cost
        if (gain > 0.035) bids.push({ s, t, k, path, gain: gain * (k < 3 ? 1.8 : 1) })
      }
    }
  }
  // Rank bids by net gain. Allocate residual shared capacity, then escrow the load.
  bids.sort((a, b) => b.gain - a.gain)
  let allocation: number[] | null = null
  w.lp = 0
  w.gap = 0
  w.iters = 0
  w.violation = 0
  if (bids.length > 0 && bids.length <= 48) {
    const constraints = new Map<string, number[]>()
    const n = bids.length
    bids.forEach(({ s, t, k, path }, j) => {
      function add(key: string, cap: number, rate = 1) {
        if (!constraints.has(key)) {
          const row = zeros(n + 1)
          row[n] = Math.max(0, cap)
          constraints.set(key, row)
        }
        constraints.get(key)![j] = rate
      }
      add('q' + j, 3.5)
      add('s' + s.id + '/' + k, s.stock[k] - target(s, k))
      add('d' + t.id + '/' + k, target(t, k) - t.stock[k] - t.incoming[k])
      add('b' + t.id, t.balance, s.price[k] + 0.055 * path.cost)
      for (const e of path.edges) add('e' + e.a + '/' + e.b, e.cap)
    })
    const r = pack(
      bids.map((b) => b.gain),
      Array.from(constraints.values()),
    )
    w.lp = n
    w.gap = r.gap
    w.iters = r.pivots
    w.violation = r.violation
    if (r.violation < 1e-7 && Math.abs(r.gap) < 1e-6) allocation = r.x
  }
  for (const [index, { s, t, k, path }] of bids.entries()) {
    const price = s.price[k] + 0.055 * path.cost
    const q = Math.min(
      allocation?.[index] ?? 3.5,
      3.5,
      s.stock[k] - target(s, k),
      target(t, k) - t.stock[k] - t.incoming[k],
      t.balance / price,
      ...path.edges.map((e) => e.cap - e.used),
    )
    if (q < (allocation ? 1e-8 : 0.18)) continue
    path.edges.forEach((e) => (e.used += q))
    t.balance = Math.max(0, t.balance - q * price)
    s.balance += q * s.price[k]
    w.cost += q * path.cost * 0.055
    s.stock[k] -= q
    t.incoming[k] += q
    w.ships.push({
      from: s.id,
      to: t.id,
      k,
      q,
      remaining: q,
      path: path.path,
      time: 0,
      duration: 1 + Math.ceil(Math.min(15, path.cost)),
      cost: path.cost,
      queued: 0,
    })
    w.order++
  }
}
export function economy(w: World) {
  arrivals(w)
  for (const a of w.isles) for (const t of local(w, a)) produce(w, t, a)
  market(w)
  demographic(w)
}
export function residual(w: World) {
  const net = w.init.map((x, k) => x + w.made[k] - w.used[k])
  for (const t of w.towns) t.stock.forEach((q, k) => (net[k] -= q))
  for (const s of w.ships) net[s.k] -= s.q
  return net
}
