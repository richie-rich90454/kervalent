import { type Act, type World, type Config, VERSION, config, missions, total } from './world.ts'
import { start, advance } from './sim.ts'
import { act } from './ocean.ts'
export type Event = Act & { t: number }
export type Trail = { version: string; cfg: Config; end: number; events: Event[]; ancestors: number[] }
export type Saved = { trail: Trail; at: number; pop: number; trade: number; win: number }
export function trace(w: World, events: Event[], ancestors: number[]): Trail {
  return {
    version: VERSION,
    cfg: { ...w.cfg },
    end: w.tick,
    events: events.slice(),
    ancestors: ancestors.slice(),
  }
}
export function snapshot(w: World, trail: Trail): Saved {
  return { trail, at: Date.now(), pop: total(w), trade: w.trade, win: w.win }
}
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error('This replay has incompatible or invalid data.')
}
function shape(o: object, keys: string) {
  check(o && typeof o === 'object' && Object.keys(o).sort().join(' ') === keys)
}
const real = (x: number, lo: number, hi: number) => Number.isFinite(x) && x >= lo && x <= hi
const int = (x: number, lo: number, hi: number) => Number.isInteger(x) && real(x, lo, hi)
export function parse(text: string): Trail {
  check(text.length <= 1500000)
  const r: Trail = JSON.parse(text)
  shape(r, 'ancestors cfg end events version')
  const c = r.cfg
  shape(c, 'count current level mode people seed stores towns weather')
  check(
    r.version === VERSION &&
      int(c.level, 0, 11) &&
      ['Journey', 'Daily World', 'Survival', 'Sandbox'].includes(c.mode),
  )
  check(
    int(c.count, 3, 48) &&
      int(c.towns, c.count, 120) &&
      int(c.seed, 0, 4294967295) &&
      real(c.stores, 0, 4) &&
      real(c.weather, 0, 1.5) &&
      real(c.people, 0.25, 3) &&
      real(c.current, 0, 3),
  )
  if (c.mode !== 'Sandbox') {
    const base = config(c.level, c.mode === 'Survival' ? 'Survival' : 'Journey', c.seed)
    check(
      c.count === base.count &&
        c.towns === base.towns &&
        c.weather === base.weather &&
        c.people === 1 &&
        c.current === 1 &&
        c.stores === 1,
    )
  }
  check(
    int(r.end, 0, 1000000) &&
      Array.isArray(r.events) &&
      r.events.length <= 12000 &&
      Array.isArray(r.ancestors) &&
      r.ancestors.length <= 512,
  )
  for (const t of r.ancestors) check(int(t, 0, 1000000))
  let last = 0
  for (const m of r.events) {
    shape(m, 'i op t x z')
    check(int(m.i, 0, c.count - 1) && int(m.t, last, r.end) && real(m.x, -1000, 1000) && real(m.z, -100, 100))
    last = m.t
    switch (m.op) {
      case 'move':
        check(Math.abs(m.x) <= 40 && Math.abs(m.z) <= 40)
        break
      case 'anchor':
        check(m.x === 0 && m.z === 0)
        break
      case 'rotate':
        check(m.x === Math.PI / 6 && m.z === 0)
        break
      case 'bind':
      case 'sever':
        check(int(m.x, 0, c.count - 1) && m.x !== m.i && m.z === 0)
        break
      case 'weather':
      case 'current':
        check(c.mode === 'Sandbox' && real(m.x, 0, m.op === 'weather' ? 1.5 : 3) && m.z === 0)
        break
      case 'stores':
      case 'people':
        check(c.mode === 'Sandbox' && int(m.x, 1, 1000) && int(m.z, 0, 15))
        break
      default:
        check(false)
    }
  }
  return r
}
export function replay(r: Trail, end = r.end, until = r.events.length) {
  let k = 0
  const w = start(r.cfg)
  for (;;) {
    while (k < until && r.events[k].t === w.tick) {
      check(act(w, r.events[k]))
      k++
    }
    if (w.tick >= end) break
    check(!w.lost)
    advance(w)
  }
  return w
}
// Time-slice large imports. Stop allocating work when the caller cancels.
export async function seek(r: Trail, end: number, progress: (v: number) => boolean) {
  let k = 0,
    last = performance.now()
  const w = start(r.cfg)
  for (;;) {
    while (k < r.events.length && r.events[k].t === w.tick) {
      check(act(w, r.events[k]))
      k++
    }
    if (w.tick === end) break
    check(!w.lost)
    advance(w)
    if (performance.now() - last > 48) {
      if (!progress(w.tick)) throw new Error('Replay cancelled.')
      await new Promise<void>((resolve) => setTimeout(resolve, 0))
      last = performance.now()
    }
  }
  return w
}
export const caption = (c: Config) => (c.mode === 'Journey' ? missions[c.level][0] : c.mode)
const prefix = 'kervalent/v1/'
export function load<T>(key: string, def: T): T {
  try {
    const str = localStorage.getItem(prefix + key)
    return str ? JSON.parse(str) : def
  } catch {
    return def
  }
}
export function save(key: string, value: unknown) {
  try {
    localStorage.setItem(prefix + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
