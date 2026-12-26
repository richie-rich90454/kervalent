import {
  type World,
  type Isle,
  type Act,
  random,
  clamp,
  dist,
  N,
  name,
  record,
  zeros,
  local,
  pop,
} from './world.ts'
export function cell(w: World, a: Isle) {
  const at = (x: number) => clamp(Math.floor(((x / w.width + 1) * N) / 2), 0, N - 1)
  return at(a.z) * N + at(a.x)
}
export function transport(f: number[], v: number[], diff = 0.075) {
  const g = zeros(N * N)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const p = y * N + x
      g[p] += f[p]
      for (const [q, u] of [
        [y * N + ((x + 1) % N), v[2 * p]],
        [(p + N) % (N * N), v[2 * p + 1]],
      ]) {
        const flux = Math.max(u, 0) * f[p] + Math.min(u, 0) * f[q] + diff * (f[p] - f[q])
        g[p] -= flux
        g[q] += flux
      }
    }
  return g
}
export function climate(w: World) {
  const yr = (w.tick * Math.PI) / 26,
    hard = w.cfg.mode === 'Survival' ? Math.log1p(w.tick / 36) : 0
  w.stress = clamp(w.weather + hard * 0.34 + 0.14 * Math.sin(yr * 1.5), 0, 1.55)
  for (let p = 0; p < N * N; p++) {
    const x = p % N,
      y = Math.floor(p / N)
    w.vel[p * 2] = 0.125 * Math.sin(y * 0.9 + yr * 0.46) + 0.033 * Math.cos(yr)
    w.vel[p * 2 + 1] = 0.124 * Math.cos(x * 0.9 - yr * 0.53)
  }
  const g = transport(w.field, w.vel)
  const front = random(w) < 0.08 + w.stress * 0.12 ? Math.floor(random(w) * g.length) : -1
  w.field = g.map((h, p) =>
    clamp(
      0.905 * h +
        0.095 * (w.stress * 0.77 + 0.1 * Math.cos((p % N) + yr)) +
        0.067 * (random(w) - 0.5) +
        (front >= 0 &&
        Math.abs((p % N) - (front % N)) <= 1 &&
        Math.abs(Math.floor(p / N) - Math.floor(front / N)) <= 1
          ? 0.53
          : 0),
    ),
  )
  const old = w.isles.map((a) => a.risk)
  for (const a of w.isles) {
    const p = cell(w, a),
      h = w.field[p]
    a.wind = clamp(h + 0.5 * Math.hypot(w.vel[2 * p], w.vel[2 * p + 1]))
    a.temp += (21 + 6 * Math.sin(yr) + a.z * 0.64 - h * 5 - (a.kind === 4 ? 5 : 0) - a.temp) * 0.23
    a.rain = clamp(0.21 + h * 0.78 + 0.15 * Math.cos(yr + a.x * 0.28))
    a.wet = clamp(0.83 * a.wet + 0.23 * a.rain - 0.0026 * (a.temp - 8) + 0.043 * a.green)
    a.green = clamp(
      a.green +
        0.099 * a.green * (1 - a.green) * a.wet +
        0.008 * a.wet -
        0.023 * (1 - a.wet) * a.green -
        0.018 * a.smog,
      0.04,
      1,
    )
    const threat = w.edges
      .filter((e) => e.a === a.id || e.b === a.id)
      .reduce((s, e) => s + Math.max(0, old[e.a + e.b - a.id] - 0.41) * (e.bridge ? 0.24 : 0.12), 0)
    a.risk = clamp(
      0.52 * old[a.id] +
        0.48 *
          ((0.68 + 0.08 * hard) * a.wind ** 2 +
            0.29 * a.util ** 2 +
            0.16 * a.smog +
            threat +
            (a.fixed ? -0.09 : 0.06)),
    )
    const was = a.damage
    a.damage = clamp(a.damage + 0.32 * Math.max(0, a.risk - 0.54) - 0.032 * a.harbor, 0, 0.86)
    if (was < 0.38 && a.damage >= 0.38)
      record(
        w,
        name(a.id) +
          ' lost quay capacity after sustained exposure reached ' +
          Math.round(a.risk * 100) +
          '%.',
        'failure',
      )
    if (was > 0.15 && a.damage <= 0.15) record(w, name(a.id) + ' repaired its waterfront.', 'recovery')
  }
}
export const span = (a: Isle, b: Isle) => dist(a, b) - a.r - b.r
export const linked = (w: World, i: number, j: number) => w.bonds.some((b) => b.includes(i) && b.includes(j))
export function neighbors(w: World, i: number, cut = false) {
  const a = w.isles[i]
  return w.isles
    .filter((b) => b.id !== i && (cut ? linked(w, i, b.id) : !linked(w, i, b.id) && span(a, b) <= 1.05))
    .sort((b, c) => span(a, b) - span(a, c))
}
export function resolve(w: World, iterations = 22) {
  let err = 0
  for (let n = 0; n < iterations; n++) {
    err = 0
    for (let i = 0; i < w.isles.length; i++) {
      const a = w.isles[i]
      for (let j = i + 1; j < w.isles.length; j++) {
        const b = w.isles[j],
          dx = b.x - a.x,
          dz = b.z - a.z,
          r = a.r + b.r
        if (dx * dx + dz * dz > (r + 1.06) ** 2 && !linked(w, i, j)) continue
        const len = Math.hypot(dx, dz),
          d = len < r + 0.14 ? len - r - 0.14 : len > r + 1.05 && linked(w, i, j) ? len - r - 1.05 : 0
        if (!d) continue
        err = Math.max(err, Math.abs(d))
        const u = a.fixed ? 0 : 1 / a.mass,
          v = b.fixed ? 0 : 1 / b.mass
        if (!(u + v)) continue
        const x = len ? dx / len : 1,
          z = len ? dz / len : 0
        a.x += (u * d * x) / (u + v)
        a.z += (u * d * z) / (u + v)
        b.x -= (v * d * x) / (u + v)
        b.z -= (v * d * z) / (u + v)
        const rel = (b.vx - a.vx) * x + (b.vz - a.vz) * z
        if (rel * d > 0) {
          const imp = (1.08 * rel) / (u + v)
          a.vx += u * imp * x
          a.vz += u * imp * z
          b.vx -= v * imp * x
          b.vz -= v * imp * z
        }
      }
      const lim = w.width - a.r
      for (const k of ['x', 'z'] as const) {
        const p = clamp(a[k], -lim, lim)
        err = Math.max(err, Math.abs(p - a[k]))
        a[k] = p
      }
    }
    if (err < 0.00004) break
  }
  w.solve = err
  return err
}
export function drift(w: World) {
  const before = w.isles.map((a) => [a.x, a.z])
  for (let step = 0; step < 4; step++) {
    for (const a of w.isles)
      if (!a.fixed) {
        const p = 2 * cell(w, a),
          k = 0.58 * w.current * (0.18 + a.wind * 0.9)
        a.vx = (a.vx + (k * w.vel[p]) / a.mass) * 0.853
        a.vz = (a.vz + (k * w.vel[p + 1]) / a.mass) * 0.853
        a.spin =
          (a.spin + (0.065 * k * (w.vel[p] * Math.cos(a.rot) + w.vel[p + 1] * Math.sin(a.rot))) / a.inertia) *
          0.89
        a.rot += a.spin * 0.25
        a.x += a.vx * 0.25
        a.z += a.vz * 0.25
      }
    if (resolve(w) > 0.0008) {
      w.isles.forEach((a, i) => {
        ;[a.x, a.z] = before[i]
        a.vx = a.vz = 0
      })
      break
    }
  }
}
export function graph(w: World) {
  w.edges = []
  for (const a of w.isles)
    for (let j = a.id + 1; j < w.isles.length; j++) {
      const b = w.isles[j],
        d = dist(a, b),
        gap = span(a, b),
        bridge = linked(w, a.id, j)
      if (!bridge && gap > 1.92 - 0.56 * (a.wind + b.wind)) continue
      const dot = (s: Isle, t: Isle) => ((t.x - s.x) * Math.sin(s.rot) + (t.z - s.z) * Math.cos(s.rot)) / d
      const face = (dot(a, b) + dot(b, a)) / 2
      const calm = 1 - 0.34 * (a.wind + b.wind),
        health = 1 - Math.max(a.damage, b.damage)
      const cap =
        (bridge ? 21 : 8.2 * calm * (1 + 0.44 * face)) *
        (a.fixed ? 0.87 : 1) *
        (b.fixed ? 0.87 : 1) *
        Math.min(a.harbor, b.harbor) *
        health
      const cost =
        ((bridge ? 0.37 : 1 + 0.4 * gap) * (1 + 0.4 * (a.util + b.util) + 0.18 * (a.wait + b.wait))) /
        (0.5 + cap / 12)
      w.edges.push({ a: a.id, b: j, distance: d, cap, used: 0, cost, bridge, face })
    }
}
export function act(w: World, m: Act) {
  const a = w.isles[m.i],
    j = m.x
  if (!a || w.lost) return false
  let msg = ''
  switch (m.op) {
    case 'anchor':
      a.fixed = !a.fixed
      a.vx = a.vz = a.spin = 0
      msg = a.fixed ? 'dropped anchor.' : 'weighed anchor.'
      break
    case 'rotate':
      if (a.fixed) return false
      a.rot += m.x
      a.spin = 0
      w.turns++
      msg = 'turned its harbor.'
      break
    case 'bind':
    case 'sever': {
      const cut = m.op === 'sever'
      if (!neighbors(w, a.id, cut).some((b) => b.id === j)) return false
      if (cut) {
        w.bonds = w.bonds.filter((b) => !(b.includes(a.id) && b.includes(j)))
        w.cuts++
      } else w.bonds.push([a.id, j])
      msg = (cut ? 'cut its span to ' : 'built a bridge to ') + name(j) + '.'
      break
    }
    case 'move': {
      if (a.fixed) return false
      const old = w.isles.map((b) => [b.x, b.z, b.vx, b.vz])
      a.x = m.x
      a.z = m.z
      a.vx = a.vz = 0
      if (resolve(w, 50) > 0.0008 || Math.hypot(old[m.i][0] - a.x, old[m.i][1] - a.z) < 0.003) {
        w.isles.forEach((b, i) => {
          ;[b.x, b.z, b.vx, b.vz] = old[i]
        })
        return false
      }
      msg = 'moved to new waters.'
      break
    }
    default: {
      if (w.cfg.mode !== 'Sandbox') return false
      if (m.op === 'weather' || m.op === 'current') w[m.op] = m.x
      else if (m.op === 'stores') {
        const t = local(w, a)[0]
        t.stock[m.z] += m.x
        w.made[m.z] += m.x
      } else {
        const t = local(w, a)[0]
        t.age[1] += m.x
        w.birth += m.x
        t.homes = Math.max(t.homes, pop(t))
      }
      msg = 'recorded a sandbox adjustment.'
      break
    }
  }
  w.actions++
  graph(w)
  record(w, name(m.i) + ' ' + msg, m.op)
  return true
}
