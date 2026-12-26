import { type Act, config, missions } from '../src/world.ts'
import { start, advance, objective, groups } from '../src/sim.ts'
import { act, neighbors, span } from '../src/ocean.ts'
export function solve(level: number) {
  const w = start(config(level)),
    moves: Act[] = []
  function issue(op: Act['op'], i: number, x = 0, z = 0) {
    const m = { op, i, x, z }
    if (act(w, m)) {
      moves.push(m)
      return true
    }
    return false
  }
  function join(i: number, j: number) {
    const a = w.isles[i],
      b = w.isles[j]
    if (span(a, b) > 1.08) {
      const d = Math.atan2(a.z - b.z, a.x - b.x),
        r = a.r + b.r + 0.48
      issue('move', i, b.x + Math.cos(d) * r, b.z + Math.sin(d) * r)
    }
    issue('bind', i, j)
  }
  function anchor() {
    for (const a of w.isles) issue('anchor', a.id)
  }
  switch (level) {
    case 0:
      join(0, 1)
      break
    case 1:
      join(0, 1)
      anchor()
      break
    case 2: {
      join(0, 1)
      for (let j = 0; j < 2; j++) {
        const a = w.isles[j],
          b = w.isles[1 - j]
        for (let k = 0; k < 12 && Math.cos(Math.atan2(b.x - a.x, b.z - a.z) - a.rot) < 0.964; k++)
          issue('rotate', j, Math.PI / 6)
      }
      anchor()
      break
    }
    case 3:
    case 11:
      for (const [i, j] of [
        [0, 1],
        [2, 1],
        [3, 1],
        [4, 1],
        [5, 0],
        [6, 2],
        [7, 3],
        [8, 0],
      ])
        if (i < w.isles.length) join(i, j)
      anchor()
      break
    case 4:
      join(0, 1)
      join(2, 0)
      anchor()
      break
    case 5:
    case 9:
      join(0, 1)
      join(3, 1)
      join(5, 4)
      join(6, 2)
      anchor()
      break
    case 6:
      issue('sever', 0, 1)
      join(3, 1)
      anchor()
      break
    case 7:
      anchor()
      break
    case 8:
      join(0, 1)
      join(6, 2)
      anchor()
      break
    case 10:
      for (const [i, x, z] of [
        [0, -6, 0],
        [6, -6, -4],
        [5, -6, 4],
        [2, -2.1, -3.6],
        [1, 3, 1],
        [4, 5, 4.7],
        [3, 6, -2.2],
        [7, 4, -5.7],
      ])
        issue('move', i, x, z)
      for (const a of w.isles)
        for (const b of neighbors(w, a.id)) if (a.x < 0 === b.x < 0) issue('bind', a.id, b.id)
      anchor()
  }
  for (let i = 0; i < 260 && !w.win; i++) advance(w)
  return { w, moves, info: [level + 1, missions[level][0], w.win, objective(w)[1], groups(w)] }
}
if (import.meta.main) for (let i = 0; i < 12; i++) console.log(solve(i).info)
