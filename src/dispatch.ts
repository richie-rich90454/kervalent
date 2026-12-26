// A small packing LP. The slack basis is feasible because every bound is nonnegative.
// Zero-based Bland selection is deterministic, including for coincident bounds.
export function pack(profit: number[], limits: number[][]) {
  const n = profit.length,
    m = limits.length,
    width = n + m + 1
  const T = Array.from({ length: m + 1 }, () => new Float64Array(width))
  const basic = Array.from({ length: m }, (_, j) => n + j)
  limits.forEach((row, i) => {
    for (let j = 0; j < n; j++) T[i][j] = row[j]
    T[i][n + i] = 1
    T[i][width - 1] = row[n]
  })
  profit.forEach((c, j) => (T[m][j] = -c))
  let pivots = 0
  for (; pivots < 256; pivots++) {
    let col = 0
    while (col < width - 1 && T[m][col] >= -1e-9) col++
    if (col === width - 1) break
    let best = Infinity,
      row = -1
    for (let i = 0; i < m; i++)
      if (T[i][col] > 1e-10) {
        const ratio = T[i][width - 1] / T[i][col]
        if (ratio < best - 1e-11 || (Math.abs(ratio - best) <= 1e-11 && basic[i] < basic[row])) {
          row = i
          best = ratio
        }
      }
    if (row < 0) throw Error('Dispatch requires bounded quantities')
    const pivot = T[row],
      p = pivot[col]
    for (let j = 0; j < width; j++) pivot[j] /= p
    for (let i = 0; i <= m; i++)
      if (i !== row) {
        const r = T[i],
          k = r[col]
        if (Math.abs(k) > 1e-14) for (let j = 0; j < width; j++) r[j] -= k * pivot[j]
      }
    basic[row] = col
  }
  const x = profit.map(() => 0)
  basic.forEach((v, i) => {
    if (v < n) x[v] = Math.max(0, T[i][width - 1])
  })
  const y = Array.from(T[m].slice(n, n + m))
  const value = profit.reduce((s, c, j) => s + c * x[j], 0)
  const gap = limits.reduce((s, row, i) => s + row[n] * y[i], 0) - value
  const violation = Math.max(
    0,
    ...y.map((v) => -v),
    ...profit.map((c, j) => c - limits.reduce((s, row, i) => s + row[j] * y[i], 0)),
    ...limits.map((row) => x.reduce((s, z, j) => s + z * row[j], 0) - row[n]),
  )
  return { x, y, pivots, value, gap, violation }
}
