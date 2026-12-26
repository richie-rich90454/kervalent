import { type World, name, sum, total, goods, local, regions, pop, sectors, N, mean } from './world.ts'
import { type View } from './view.ts'
import { target, residual } from './economy.ts'
import { spectra, groups, adjust } from './sim.ts'
import { choice } from './ui.ts'
export const table = (cols: string[], rows: (string | number)[][]) =>
  '<div class="scroll"><table><thead><tr>' +
  cols.map((h) => '<th>' + h + '</th>').join('') +
  '</tr></thead><tbody>' +
  rows.map((r) => '<tr>' + r.map((v) => '<td>' + v + '</td>').join('') + '</tr>').join('') +
  '</tbody></table></div>'
const n = (x: number) => x.toFixed(2)
function trajectory(w: World, col: number, label: string) {
  if (!w.series.length) return '<p>Run a week to begin sampling.</p>'
  const a = w.series.map((row) => row[col]),
    lo = Math.min(...a),
    hi = Math.max(...a)
  const pts = a
    .map((v, j) => [(j * 650) / Math.max(1, a.length - 1), 66 - (60 * (v - lo)) / (hi - lo || 1)].join(','))
    .join(' ')
  return (
    '<h3>' +
    label +
    '</h3><svg role="img" aria-label="' +
    label +
    ' minimum ' +
    n(lo) +
    ' maximum ' +
    n(hi) +
    '" class="chart" viewBox="-2 0 655 74"><path stroke="#d1bb8a" d="M0 69H650"/><polyline stroke="#12695c" points="' +
    pts +
    '"/></svg><small>Min ' +
    n(lo) +
    ' · max ' +
    n(hi) +
    ' · now ' +
    n(a.at(-1)!) +
    '</small>'
  )
}
export function inspect(w: World, i: number) {
  const a = w.isles[i],
    towns = local(w, a)
  return (
    '<p>' +
    regions[a.kind] +
    ' · ' +
    n(a.temp) +
    ' °C · ' +
    n(a.green * 100) +
    '% vegetation · ' +
    n(a.risk * 100) +
    '% exposure</p>' +
    table(
      ['Route', 'Type', 'Reserved', 'Capacity', 'Cost', 'Facing'],
      w.edges
        .filter((e) => e.a === i || e.b === i)
        .map((e) => [
          name(e.a + e.b - i),
          e.bridge ? 'Bridge' : 'Sea',
          n(e.used),
          n(e.cap),
          n(e.cost),
          n(e.face),
        ]),
    ) +
    '<p>Facing approaches 1 as both entrances turn toward the crossing. The quay has ' +
    n(a.wait) +
    ' weeks of cargo at its base service rate.</p>' +
    towns
      .map(
        (t, j) =>
          '<h3>' +
          name(i) +
          ' · Ward ' +
          (j + 1) +
          '</h3><p>' +
          pop(t) +
          ' residents · ' +
          t.homes +
          ' beds · wage ' +
          n(t.wage) +
          ' · treasury ' +
          n(t.balance) +
          ' · net migration ' +
          t.move +
          '. Latest project — ' +
          t.plan +
          '.</p>' +
          table(
            ['Good', 'Store', 'Inbound', 'Price', 'Made', 'Landed'],
            goods.map((g, k) => [
              g,
              n(t.stock[k]),
              n(t.incoming[k]),
              n(t.price[k]),
              n(t.made[k]),
              n(t.bought[k]),
            ]),
          ) +
          table(
            ['Industry', 'Labor', 'Capital'],
            sectors.map((s, k) => [s, n(t.labor[k]), n(t.capital[k])]),
          ),
      )
      .join('')
  )
}
const tabs = ['Trends', 'Trade', 'Networks', 'Climate', 'Ledger', 'Runtime']
export function lab(w: World, view: View, ms: number, index: number) {
  const bar =
    '<div class="tabs">' +
    tabs.map((label, j) => choice('data-lab="' + j + '"', label, j === index ? 'on' : '')).join('') +
    '</div>'
  const names = w.isles.map((a) => name(a.id)),
    size = names.length
  let content = ''
  if (index === 0)
    content =
      '<p>Weeks ' +
      (w.series[0]?.[0] ?? 0) +
      '–' +
      w.tick +
      ' · last 156 observations</p>' +
      trajectory(w, 1, 'Population') +
      trajectory(w, 2, 'Share fed') +
      trajectory(w, 3, 'Cumulative landings') +
      trajectory(w, 4, 'Mean exposure')
  if (index === 1)
    content =
      '<p>Cumulative goods landed by origin (rows) and destination (columns). ' +
      w.ships.length +
      ' consignments outstanding, ' +
      w.ships.filter((s) => !s.time).length +
      ' at quays.</p>' +
      table(
        ['From', ...names],
        names.map((v, i) => [v, ...w.flow.slice(i * size, (i + 1) * size).map(n)]),
      ) +
      '<h3>Active shipments</h3>' +
      table(
        ['From', 'To', 'Good', 'Load', 'Wait', 'Sailed'],
        w.ships.map((s) => [
          name(w.towns[s.from].i),
          name(w.towns[s.to].i),
          goods[s.k],
          n(s.q),
          s.queued,
          s.time + '/' + s.duration,
        ]),
      )
  if (index === 2) {
    const { L, eig, sweeps, eps, cuts, resistance, degree } = spectra(w)
    content =
      '<p>Component sizes ' +
      groups(w).join(' + ') +
      ' · algebraic connectivity λ₂ = ' +
      Math.abs(eig[1]).toFixed(5) +
      ' · ' +
      sweeps +
      ' Jacobi sweeps · off-diagonal peak ' +
      eps.toExponential(2) +
      '.</p><p>Cut edges — ' +
      (cuts.map((e) => name(e.a) + ' to ' + name(e.b)).join(', ') || 'none') +
      '</p>' +
      table(
        ['Link', 'Effective resistance'],
        w.edges.map((e, i) => [name(e.a) + ' – ' + name(e.b), n(resistance[i])]),
      ) +
      '<h3>Graph Laplacian</h3><p>Conductance equals reciprocal cost. Diagonal entries give weighted degree centrality.</p>' +
      table(
        ['Island', ...names],
        L.map((row, i) => [names[i], ...row.map(n)]),
      ) +
      '<p>Maximum weighted degree ' +
      n(Math.max(...degree)) +
      '. Diffusion stability bound per step ≤ ' +
      n(1 / Math.max(0.0001, ...degree)) +
      '.</p>'
  }
  if (index === 3) {
    const cells = w.field
      .map(
        (q, i) =>
          '<rect x="' +
          (i % N) +
          '" y="' +
          Math.floor(i / N) +
          '" width="1" height="1" fill="hsl(' +
          (183 - 161 * q) +
          ' 58% ' +
          (38 + q * 18) +
          '%)"/>',
      )
      .join('')
    content =
      '<p>Weather mass · north at top. Teal indicates calm and ochre indicates storm fronts. After eight weeks mean risk reaches ' +
      n(adjust(w, 0) * 100) +
      '% at present forcing or ' +
      n(adjust(w, 0.15) * 100) +
      '% with +0.15 forcing.</p><svg style="width:190px;height:190px;stroke:none" role="img" aria-label="Periodic weather grid" viewBox="0 0 14 14">' +
      cells +
      '</svg>' +
      table(
        ['Shore', '°C', 'Rain', 'Wet', 'Canopy', 'Risk', 'Damage'],
        w.isles.map((a) => [name(a.id), ...[a.temp, a.rain, a.wet, a.green, a.risk, a.damage].map(n)]),
      )
  }
  if (index === 4)
    content =
      '<p>Population residual ' +
      (total(w) - w.basePop - w.birth + w.death) +
      ' · ' +
      w.migration +
      ' migrations · ' +
      n(w.cost) +
      ' freight cost. Unmet reserve is a positive demand gap after accounting for inbound supply.</p>' +
      table(
        ['Good', 'Created', 'Used', 'Unmet reserve', 'Balance error'],
        residual(w).map((e, k) => [
          goods[k],
          n(w.made[k]),
          n(w.used[k]),
          n(sum(w.towns.map((t) => Math.max(0, target(t, k) - t.stock[k] - t.incoming[k])))),
          e.toExponential(2),
        ]),
      )
  if (index === 5) {
    const r = view.gl.info.render,
      sorted = view.perf.slice().sort((a, b) => a - b)
    content =
      table(
        ['Measure', 'Current'],
        [
          ['Last simulation step', n(ms) + ' ms'],
          ['Mean frame interval', n(mean(sorted)) + ' ms'],
          ['95th percentile', n(sorted[Math.floor(0.95 * sorted.length)] || 0) + ' ms'],
          ['Draw calls', r.calls],
          ['Triangles', r.triangles],
          ['Geometries', view.gl.info.memory.geometries],
          ['Constraint residual', w.solve.toExponential(2)],
          ['Small-market LP bids', w.lp],
          ['Simplex pivots', w.iters],
          ['LP gap', w.lp ? w.gap.toExponential(2) : '—'],
          ['Primal / dual violation', w.lp ? w.violation.toExponential(2) : '—'],
          ['Maximum utilization', n(Math.max(0, ...w.edges.map((e) => e.used / e.cap)))],
          ['Weather transport minimum weight', '≥ 0.418'],
        ],
      ) +
      '<p>Frame measurements include browser scheduling. Use Forecast to estimate uncertainty for a proposed move.</p>'
  }
  return bar + content
}
