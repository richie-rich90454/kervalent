import {
  type World,
  type Config,
  type Act,
  create,
  sum,
  mean,
  total,
  missions,
  record,
  hash,
  zeros,
  clamp,
} from './world.ts'
import { climate, resolve, drift, act, graph, linked } from './ocean.ts'
import { economy } from './economy.ts'
export function start(c: Config) {
  const w = create(c)
  resolve(w, 100)
  graph(w)
  return w
}
export function groups(w: World, omit = -1) {
  const p = w.isles.map((a) => a.id)
  for (const [i, { a, b }] of w.edges.entries())
    if (i !== omit) {
      const x = p[a],
        y = p[b]
      p.forEach((v, j) => {
        if (v === x) p[j] = y
      })
    }
  return [...new Set(p)].map((i) => p.filter((j) => i === j).length).sort((a, b) => b - a)
}
export const fed = (w: World) => mean(w.towns.map((t) => t.food))
export const exposure = (w: World) => mean(w.isles.map((a) => a.risk))
export function objective(w: World): [boolean, string] {
  const i = w.cfg.level,
    n = w.isles.length,
    net = groups(w),
    active = new Set(w.edges.flatMap((e) => [e.a, e.b])).size
  const bonds = w.bonds.length,
    fix = w.isles.filter((a) => a.fixed).length,
    load = Math.floor(w.trade),
    land = Math.floor(w.towns[1].bought[0]),
    eat = Math.floor(Math.min(...w.towns.map((t) => t.food)) * 100),
    risk = Math.ceil(exposure(w) * 100),
    iron = Math.floor(w.delivered[8] + w.delivered[9]),
    growth = (total(w) / w.basePop - 1) * 100
  const face = w.edges.some((e) => e.face > 0.81)
  const result: [boolean, string][] = [
    [
      linked(w, 0, 1) && land >= 6,
      (linked(w, 0, 1) ? 'Bound' : 'Unbound') + ' · ' + land + '/6 grain landed',
    ],
    [
      w.isles.filter((a) => a.fixed && w.edges.some((e) => e.a === a.id || e.b === a.id)).length >= 2 &&
        load >= 28,
      fix + ' anchored · ' + load + '/28 delivered',
    ],
    [
      w.turns > 0 && face && load >= 40,
      (face ? 'Aligned' : 'Turn docks inward') + ' · ' + load + '/40 delivered',
    ],
    [net[0] >= 6, net[0] + '/6 connected'],
    [eat >= 92, 'Lowest supply ' + eat + '%'],
    [bonds >= 3 && load >= 90, bonds + '/3 spans · ' + load + '/90 delivered'],
    [
      w.cuts > 0 && !linked(w, 0, 1) && w.bonds.some((b) => b.includes(1)) && sum(w.towns[1].bought) >= 16,
      w.cuts + ' cuts · ' + Math.floor(sum(w.towns[1].bought)) + '/16 landed',
    ],
    [fix >= 4 && risk <= 35, fix + '/4 anchored · ' + risk + '% exposed'],
    [growth >= 3 && active >= 4, growth.toFixed(1) + '% growth · ' + active + ' active'],
    [iron >= 12 && bonds >= 2, iron + '/12 forged goods · ' + bonds + '/2 spans'],
    [net.length === 2 && net[1] >= 3, 'Group sizes ' + net.join(' + ')],
    [
      net[0] === n && eat >= 85 && bonds >= 2,
      net[0] + '/' + n + ' linked · ' + eat + '% fed · ' + bonds + '/2 spans',
    ],
  ]
  const [ok, str] = result[i]
  return [
    ok && w.actions > 0,
    str + (missions[i][5] > 1 ? ' · ' + w.streak + '/' + missions[i][5] + ' wk' : ''),
  ]
}
export const points = (w: World) =>
  Math.max(
    0,
    Math.round(
      10 * total(w) +
        2 * w.trade +
        500 * fed(w) -
        25 * w.actions +
        (w.cfg.mode === 'Survival' ? 25 : -8) * w.tick,
    ),
  )
export function advance(w: World) {
  if (w.lost) return
  w.tick++
  climate(w)
  drift(w)
  graph(w)
  economy(w)
  const f = fed(w)
  w.series.push([w.tick, total(w), f, w.trade, exposure(w)])
  if (w.series.length > 156) w.series.shift()
  if (w.cfg.mode === 'Survival') {
    w.streak = f < 0.7 ? w.streak + 1 : 0
    if (w.streak >= 8 || total(w) < 0.68 * w.basePop) {
      w.lost = true
      record(w, 'The council dissolved after a prolonged decline.', 'failure')
    }
  } else if (w.cfg.mode !== 'Sandbox' && !w.win) {
    w.streak = objective(w)[0] ? w.streak + 1 : 0
    if (w.streak >= missions[w.cfg.level][5]) {
      w.win = w.tick
      record(w, missions[w.cfg.level][0] + ' completed.', 'win')
    }
  }
}
export function forward(w: World, n: number) {
  for (let j = 0; j < n && !w.lost; j++) advance(w)
  return w
}
export function forecast(w: World, m: Act, n = 12, samples = 7) {
  const values: number[][] = []
  const t0 = performance.now()
  for (let j = 0; j < samples; j++) {
    const a = structuredClone(w),
      b = structuredClone(w)
    if (j) a.rng = b.rng = hash(w.rng + '/' + j)
    if (!act(b, m)) return null
    forward(a, n)
    forward(b, n)
    values.push([
      total(b) - total(a),
      b.trade - a.trade,
      (fed(b) - fed(a)) * 100,
      (exposure(b) - exposure(a)) * 100,
      b.edges.length - a.edges.length,
      Number(!!b.win) - Number(!!a.win),
    ])
  }
  return {
    ms: performance.now() - t0,
    values,
    summary: values[0].map((_, i) => {
      const v = values.map((row) => row[i])
      return [mean(v), Math.min(...v), Math.max(...v)]
    }),
  }
}
export function spectra(w: World) {
  const n = w.isles.length,
    L = w.isles.map(() => zeros(n))
  for (const { a, b, cost } of w.edges) {
    const c = 1 / cost
    L[a][b] = L[b][a] = -c
    L[a][a] += c
    L[b][b] += c
  }
  const A = L.map((r) => r.slice()),
    V = L.map((_, i) => zeros(n).map((_, j) => Number(j === i)))
  let eps = 0,
    sweeps = 0
  for (; sweeps < 24; sweeps++) {
    eps = 0
    for (let p = 0; p < n; p++)
      for (let q = p + 1; q < n; q++) {
        const h = A[p][q]
        eps = Math.max(eps, Math.abs(h))
        if (Math.abs(h) < 1e-11) continue
        const a = 0.5 * Math.atan2(2 * h, A[q][q] - A[p][p]),
          c = Math.cos(a),
          s = Math.sin(a)
        for (const M of [A, V])
          for (let j = 0; j < n; j++) {
            const x = M[j][p],
              y = M[j][q]
            M[j][p] = c * x - s * y
            M[j][q] = s * x + c * y
          }
        for (let j = 0; j < n; j++) {
          const x = A[p][j],
            y = A[q][j]
          A[p][j] = c * x - s * y
          A[q][j] = s * x + c * y
        }
      }
    if (eps < 1e-10) break
  }
  const d = A.map((r, i) => r[i]),
    eig = d.slice().sort((a, b) => a - b)
  const resistance = w.edges.map(({ a, b }) =>
    sum(d.map((v, j) => (v > 1e-9 ? (V[a][j] - V[b][j]) ** 2 / v : 0))),
  )
  const parts = groups(w).length
  return {
    L,
    eig,
    eps,
    sweeps,
    resistance,
    cuts: w.edges.filter((_, i) => groups(w, i).length > parts),
    degree: L.map((r, i) => r[i]),
  }
}
export function adjust(w: World, turn: number) {
  const q = structuredClone(w)
  q.weather = clamp(q.weather + turn, 0, 1.5)
  forward(q, 8)
  return exposure(q)
}
