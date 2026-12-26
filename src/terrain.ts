import * as T from 'three'
import { type Isle, random } from './world.ts'
type P = [number, number, number]
const { sin, cos, PI } = Math,
  tau = PI * 2
// A small triangle writer. Each colored island is one flat-shaded draw.
export class Land {
  pos: number[] = []
  col: number[] = []
  tri(a: P, b: P, c: P, color: string, f = 1) {
    const co = new T.Color(color).multiplyScalar(f)
    this.pos.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) this.col.push(co.r, co.g, co.b)
  }
  quad(a: P, b: P, c: P, d: P, color: string, f = 1) {
    this.tri(a, b, d, color, f)
    this.tri(b, c, d, color, f)
  }
  strip(x: number, z: number, u: number, v: number, y: number, r: number, c: string) {
    const l = Math.hypot(u - x, v - z) || 1,
      a = ((u - x) / l) * r,
      b = ((v - z) / l) * r
    this.quad([x - b, y, z + a], [u - b, y, v + a], [u + b, y, v - a], [x + b, y, z - a], c)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: string, az = 0, top = c) {
    const pt = (a: number, b: number, k: number): P => [
      x + (a * w * cos(az) - b * d * sin(az)) / 2,
      y + k * h,
      z + (b * d * cos(az) + a * w * sin(az)) / 2,
    ]
    const p = [pt(-1, -1, 0), pt(-1, 1, 0), pt(1, 1, 0), pt(1, -1, 0)],
      q = [pt(-1, -1, 1), pt(-1, 1, 1), pt(1, 1, 1), pt(1, -1, 1)]
    this.quad(q[0], q[1], q[2], q[3], top)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(p[i], p[j], q[j], q[i], c)
    }
  }
  cone(x: number, y: number, z: number, r: number, h: number, t: number, c: string, n = 7, skew = 0) {
    const p = (i: number, up: number): P => [
      x + cos((i * tau) / n) * (up ? t : r) + skew * up,
      y + h * up,
      z + sin((i * tau) / n) * (up ? t : r),
    ]
    for (let i = 0; i < n; i++) {
      this.tri(p(i, 0), p(i, 1), p(i + 1, 0), c)
      if (t) {
        this.tri(p(i + 1, 0), p(i, 1), p(i + 1, 1), c)
        this.tri(p(i + 1, 1), p(i, 1), [x + skew, y + h, z], c)
      }
    }
  }
  mesh(mat: T.Material) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    geo.computeVertexNormals()
    geo.computeBoundingSphere()
    const m = new T.Mesh(geo, mat)
    m.castShadow = m.receiveShadow = true
    return m
  }
}
const roof = ['#cf552c', '#99422b', '#ea7738', '#496574', '#b8422f', '#cb613c']
const wall = ['#fff2c7', '#ffdfa0', '#ffe8d3', '#dae6dc']
const grass = ['#bbcb55', '#8cb67b', '#79ae51', '#b8ce60', '#8bac71', '#7eb782', '#c0ca5b', '#d1b55a']
export const level = 0.26
const wood = '#885431',
  cream = '#fff1bf',
  dark = '#273b42'
function house(
  g: Land,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: string,
  b: string,
  detail: boolean,
) {
  g.box(x, y, z, w, h, d, b)
  const e = w * 0.58,
    f = d * 0.6,
    Y = y + h - 0.004,
    r = Y + w * 0.43
  g.tri([x - e, Y, z + f], [x + e, Y, z + f], [x, r, z + f], b)
  g.tri([x + e, Y, z - f], [x - e, Y, z - f], [x, r, z - f], b)
  g.quad([x - e, Y, z - f], [x - e, Y, z + f], [x, r, z + f], [x, r, z - f], c)
  g.quad([x, r, z - f], [x, r, z + f], [x + e, Y, z + f], [x + e, Y, z - f], c)
  if (detail) {
    g.box(x + w * 0.18, Y, z - d * 0.23, 0.033, w * 0.45, 0.04, '#c49a6c')
    g.box(x, y, z + d * 0.5, 0.039, 0.08, 0.007, wood)
    for (let k = -1; k <= 1; k += 2)
      g.box(x + w * k * 0.28, y + h * 0.55, z + d * 0.503, w * 0.13, 0.036, 0.006, dark)
    for (let k = -1; k <= 1; k += 2)
      g.box(x + w * 0.502, y + h * 0.55, z + d * k * 0.24, 0.007, 0.04, 0.028, dark)
  }
}
export function island(a: Isle, seed: number, detail: boolean, mat: T.Material) {
  const g = new Land(),
    s = { rng: (seed + a.id * 473793) >>> 0 },
    R = () => random(s),
    pick = (c: string[]) => c[Math.floor(R() * c.length)]
  const kind = a.kind,
    phase = R() * tau,
    coast = (t: number) =>
      0.925 +
      0.063 * sin(t * 3 + phase) +
      0.044 * cos(5 * t + phase * 3) +
      0.025 * sin(9 * t + phase) +
      0.015 * cos(t * 17)
  const rings = [
    [-0.09, 1.04],
    [0.065, 1],
    [0.096, 0.975],
    [0.145, 0.92],
    [0.239, 0.874],
    [level, 0.825],
    [level, 0.72],
    [level, 0.5],
    [level, 0.28],
    [level, 0.1],
    [level, 0],
  ]
  const n = detail ? 72 : 36
  const ring = (i: number, k: number): P => {
    const t = (tau * k) / n,
      [y, r] = rings[i],
      l = r * coast(t)
    return [l * cos(t), y + (i > 0 && i < 5 ? 0.023 * Math.sin(t * 11 + phase + i) : 0), l * sin(t)]
  }
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const c =
        i <= 1
          ? '#f5d592'
          : i === 2
            ? '#ceaa73'
            : i === 3
              ? pick(['#ac8363', '#b3946e', '#987651', '#a48162'])
              : i === 4
                ? '#95ae47'
                : grass[kind]
      g.quad(ring(i, j), ring(i + 1, j), ring(i + 1, j + 1), ring(i, j + 1), c, 0.94 + 0.095 * R())
    }
  // Folded ridges on the far shore, strata and snow share ring vertices.
  function peak(x: number, z: number, w: number, h: number) {
    const b = R() * tau
    const pt = (i: number, k: number): P => {
      const t = b + (i * tau) / 9,
        f = [0, 0.36, 0.68, 1][k],
        p = w * (1 - f) * (1 + 0.16 * cos(3 * t + k))
      return [
        x + p * cos(t) + f * w * 0.2,
        0.216 + h * (f + 0.09 * sin(t * 4 - 2 * k) * (k === 0 || k === 3 ? 0 : 1)),
        z + p * sin(t),
      ]
    }
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 9; k++)
        g.quad(
          pt(k, j),
          pt(k, j + 1),
          pt(k + 1, j + 1),
          pt(k + 1, j),
          j === 2 && h > 0.49
            ? '#fffcf1'
            : j === 0
              ? '#76865d'
              : pick(['#a99881', '#908778', '#7b7872', '#b5ab96']),
          0.86 + R() * 0.24,
        )
  }
  const high = kind === 4 || kind === 1
  peak(0.02, -0.444, 0.32, high ? 0.86 : kind === 0 ? 0.39 : kind === 3 ? 0.24 : 0.56)
  peak(0.315, -0.38, 0.24, high ? 0.54 : kind === 3 ? 0.18 : 0.38)
  peak(-0.251, -0.423, 0.22, high ? 0.63 : 0.31)
  const river = (z: number) => -0.32 + 0.072 * Math.sin(7 * z + 1) + 0.046 * Math.cos(z * 4 + phase)
  for (let i = 0; i < 27; i++) {
    const z = -0.37 + i * 0.039,
      q = z + 0.04
    for (const [h, r, c] of [
      [0.003, 0.057, '#ebd299'],
      [0.006, 0.036, '#50bed0'],
      [0.008, 0.005, '#c6efdc'],
    ] as const)
      g.strip(river(z), z, river(q), q, level + h, r * (1 + z * 0.55), c)
  }
  const rz = river(0.68)
  g.quad(
    [rz - 0.052, 0.27, 0.645],
    [rz + 0.052, 0.27, 0.645],
    [rz + 0.06, 0.01, 0.845],
    [rz - 0.06, 0.01, 0.845],
    '#98e5e4',
  )
  // Furrowed cropland.
  if (kind === 1 || kind === 4) {
    for (let k = 0; k < 4; k++) {
      const x = 0.327 + (k % 2) * 0.18,
        z = -0.105 + Math.floor(k / 2) * 0.215
      g.box(x, level, z, 0.17, 0.018, 0.194, '#a98e6a')
      for (let l = 0; l < 6; l++)
        g.cone(
          x + (R() - 0.5) * 0.13,
          level + 0.016,
          z + (R() - 0.5) * 0.139,
          0.038 + R() * 0.024,
          0.05 + R() * 0.059,
          0.017,
          k === 1 ? '#604e3e' : '#b39b77',
          5,
        )
    }
  } else if (kind === 2 || kind === 3) {
    for (let k = 0; k < 3; k++)
      house(
        g,
        0.395,
        level,
        -0.128 + k * 0.14,
        0.224,
        0.066,
        0.106,
        kind === 3 ? '#437d88' : '#8d4a2e',
        cream,
        detail,
      )
  } else
    for (let j = 0; j < 4; j++) {
      const x = 0.335 + (j % 2) * 0.184,
        z = -0.11 + Math.floor(j / 2) * 0.212
      g.box(x, level + 0.001, z, 0.168, 0.006, 0.191, ['#eeb646', '#df922f', '#abc444', '#fbcb52'][j], 0.075)
      if (detail)
        for (let k = -3; k <= 3; k++)
          g.box(x + k * 0.021, level + 0.007, z, 0.008, 0.009, 0.175, j === 2 ? '#d9e465' : '#ffdf7b', 0.075)
    }
  g.strip(-0.59, 0.09, 0.58, 0.05, 0.269, 0.033, '#edd092')
  g.strip(0.01, -0.19, 0.003, 0.73, 0.27, 0.044, '#efd39a')
  g.strip(-0.18, 0.4, 0.38, 0.31, 0.271, 0.024, '#efce8c')
  g.box(river(0.08), 0.273, 0.078, 0.175, 0.031, 0.088, wood)
  for (let i = 0; i < 9; i++)
    g.box(river(0.08) - 0.082 + i * 0.02, 0.304, 0.078, 0.015, 0.008, 0.095, '#c98e52')
  for (let j = 0; j < 56; j++) {
    const t = R() * tau,
      l = coast(t) * (0.99 + R() * 0.15),
      w = 0.021 + R() ** 3 * 0.078
    if (detail || j % 3 === 0)
      g.cone(
        l * cos(t),
        -0.02,
        l * sin(t),
        w,
        w * (1 + R()),
        w * 0.49,
        pick(['#968878', '#e2c291', '#78736c']),
        5,
        w * 0.15,
      )
  }
  for (let j = 0; j < (kind === 2 ? 220 : 150); j++) {
    const x = R() * 1.5 - 0.75,
      z = R() * 1.5 - 0.75
    if (
      Math.hypot(x, z) > 0.76 * coast(Math.atan2(z, x)) ||
      Math.abs(x - river(z)) < 0.07 ||
      (z > -0.23 && x > -0.235 && x < 0.535 && z < 0.38) ||
      (Math.abs(x) < 0.22 && z > 0.15) ||
      Math.abs(z - 0.08) < 0.06 ||
      Math.hypot(x - 0.37, z - 0.42) < 0.135
    )
      continue
    const r = 0.041 + R() * 0.048,
      h = r * (2.15 + R() * 1.52)
    if (kind === 3) {
      g.cone(x, level, z, 0.016, h, 0.011, wood, 5, 0.032)
      for (let l = 0; l < 6; l++) {
        const c = l * 1.0472,
          p = x + 0.032,
          q = level + h
        g.tri(
          [p, q, z],
          [p + r * 0.34 * cos(c + 0.46), q + 0.054, z + r * 0.34 * sin(c + 0.46)],
          [p + r * 1.6 * cos(c), q - 0.024, z + r * 1.6 * sin(c)],
          l % 2 ? '#37813e' : '#7dba31',
        )
      }
      continue
    }
    const col = pick(
      kind === 7
        ? ['#b75620', '#e48828', '#b28b29']
        : ['#185f45', '#22714a', '#2a7950', '#4b974a', '#7ba838'],
    )
    if (detail || j % 2 === 0) {
      g.cone(x, level + 0.001, z, r * 1.11, 0.005, r * 0.53, '#698345', 6)
      g.cone(x, level, z, 0.014, h * 0.42, 0.014, wood, 5)
      if ((kind === 3 || kind === 6 || j % 6 === 0) && detail) {
        g.cone(x, 0.26 + h * 0.21, z, r * 0.42, h * 0.28, r, col)
        g.cone(x, 0.26 + h * 0.49, z, r, h * 0.34, 0.022, col)
      } else {
        g.cone(x, 0.26 + h * 0.21, z, r, h * 0.61, 0, col, 6)
        g.cone(x, 0.26 + h * 0.45, z, r * 0.76, h * 0.58, 0, col, 6)
      }
    }
  }
  // Civic square, quay and port light.
  for (let j = 0; j < 6; j++)
    house(
      g,
      j % 2 ? 0.134 : -0.124,
      0.273,
      -0.103 + Math.floor(j / 2) * 0.213,
      0.129,
      0.085 + R() * 0.074,
      0.143,
      pick(roof),
      pick(wall),
      detail,
    )
  const x = -0.115,
    z = -0.113
  if (kind !== 3 && kind !== 4) {
    g.box(x, 0.304, z, 0.122, 0.324, 0.12, cream)
    g.cone(x, 0.628, z, 0.123, 0.186, 0, '#37545c', 4)
    g.box(x, 0.525, z + 0.06, 0.038, 0.07, 0.008, dark)
    g.box(x, 0.77, z, 0.009, 0.136, 0.01, wood)
    g.box(x + 0.046, 0.862, z, 0.094, 0.054, 0.013, '#d3461e')
  }
  if (kind === 1 || kind === 4 || kind === 5) {
    house(g, -0.51, 0.262, 0.224, 0.18, 0.145, 0.18, '#46535b', '#c58156', detail)
    for (let k = 0; k < 2; k++) {
      g.cone(-0.53 + 0.074 * k, 0.355, 0.194, 0.04, 0.24 + 0.08 * k, 0.026, '#a54527', 8)
      g.cone(-0.53 + 0.074 * k, 0.57 + 0.08 * k, 0.194, 0.033, 0.026, 0.033, cream)
    }
  }
  for (let j = 0; j < 13; j++)
    g.box(0, 0.105, 0.731 + j * 0.027, 0.196, 0.026, 0.024, j % 3 ? wood : '#be8641')
  for (let j = 0; j < 4; j++)
    for (const side of [-1, 1]) g.box(0.09 * side, 0, 0.736 + j * 0.104, 0.027, 0.164, 0.027, dark)
  g.box(0, 0.113, 0.746, 0.142, 0.148, 0.042, wood)
  for (let j = 0; j < 6; j++) g.box(0, 0.248 - j * 0.021, 0.704 + j * 0.018, 0.133, 0.018, 0.023, '#c5945f')
  const lighthouse = kind === 1 || kind === 3 || kind === 5
  const X = 0.353,
    Z = 0.425
  g.cone(X, 0.26, Z, 0.094, 0.325, 0.06, cream, 9)
  g.cone(X, 0.585, Z, 0.085, 0.109, 0, lighthouse ? '#ca3421' : '#7c3d2b', 9)
  if (lighthouse) {
    g.cone(X, 0.406, Z, 0.082, 0.066, 0.077, '#dd4523', 9)
    g.cone(X, 0.552, Z, 0.067, 0.04, 0.067, '#ffbb37')
  }
  const m = g.mesh(mat)
  if (!lighthouse) {
    const blades = new Land()
    for (let j = 0; j < 4; j++) {
      const t = j * PI * 0.5
      blades.strip(0.02 * cos(t), 0.02 * sin(t), 0.18 * cos(t), 0.18 * sin(t), 0, 0.009, wood)
      blades.strip(0.07 * cos(t), 0.07 * sin(t), 0.18 * cos(t), 0.18 * sin(t), 0.006, 0.021, cream)
    }
    blades.cone(0, 0, 0, 0.022, 0.018, 0.018, wood)
    const fan = blades.mesh(mat)
    fan.name = 'mill'
    fan.position.set(X, 0.541, Z + 0.094)
    fan.rotation.x = PI / 2
    m.add(fan)
  }
  return m
}
export function growth(n: number, mat: T.Material) {
  const g = new Land()
  for (let j = 0; j < n; j++) {
    const x = [0.235, 0.39, 0.536, 0.114, -0.127, -0.527, -0.559, -0.425][j],
      z = [0.244, 0.242, 0.235, 0.493, 0.51, -0.105, -0.245, 0.407][j]
    house(g, x, 0.27, z, 0.107, 0.083 + (j % 3) * 0.03, 0.114, roof[j % 6], wall[j % 4], true)
  }
  return g.mesh(mat)
}
export function cutter(mat: T.Material) {
  const g = new Land()
  g.box(0, 0.014, 0, 0.131, 0.072, 0.268, '#743b26', 0, '#e8a75d')
  g.tri([-0.064, 0.084, 0.134], [0, 0.075, 0.237], [0.064, 0.084, 0.134], wood)
  g.box(0, 0.085, 0, 0.016, 0.324, 0.016, wood)
  g.tri([0, 0.38, 0], [0, 0.114, 0.19], [0.055, 0.127, 0.04], '#ffefbe')
  g.tri([0, 0.36, 0], [0.05, 0.155, -0.139], [0.013, 0.12, -0.008], '#fff4d6')
  g.tri([0, 0.41, 0], [0, 0.39, -0.103], [0, 0.361, 0], '#e7441b')
  for (const k of [-1, 1]) g.strip(0.06 * k, 0, 0.11 * k, -0.26, 0.01, 0.012, '#e8fff6')
  return g.mesh(mat)
}

export function cart(mat: T.Material) {
  const g = new Land()
  g.box(0, 0.012, 0, 0.114, 0.071, 0.171, '#aa502a', 0, '#dd9b4d')
  g.box(0, 0.083, 0, 0.118, 0.052, 0.15, '#eac279')
  for (const side of [-0.067, 0.067])
    for (const end of [-0.052, 0.052]) g.box(side, 0, end, 0.019, 0.049, 0.055, '#2c3634')
  return g.mesh(mat)
}
