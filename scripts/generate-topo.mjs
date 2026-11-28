/**
 * Generates a seamlessly tiling topographic contour SVG (src/assets/topo.svg).
 * Periodic fractal value noise → marching squares → chained polylines.
 *
 *   node scripts/generate-topo.mjs [seed]
 */
import { writeFileSync } from 'node:fs'

const SIZE = 960 // SVG units per tile
const GRID = 160 // samples per axis
const LEVELS = 16
const seed = Number(process.argv[2] ?? 7)

function rng(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Periodic value noise: `cells` lattice cells per tile, wrapping at the edges. */
function periodicNoise(cells, rand) {
  const lattice = Array.from({ length: cells * cells }, rand)
  const at = (x, y) => lattice[((y % cells) + cells) % cells * cells + (((x % cells) + cells) % cells)]
  const smooth = (t) => t * t * t * (t * (t * 6 - 15) + 10)
  return (u, v) => {
    const x = u * cells
    const y = v * cells
    const x0 = Math.floor(x)
    const y0 = Math.floor(y)
    const sx = smooth(x - x0)
    const sy = smooth(y - y0)
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx
    return a + (b - a) * sy
  }
}

const rand = rng(seed)
const octaves = [
  [periodicNoise(4, rand), 1],
  [periodicNoise(8, rand), 0.42],
  [periodicNoise(16, rand), 0.14],
]
const field = (u, v) => octaves.reduce((sum, [fn, amp]) => sum + fn(u, v) * amp, 0)

// Sample GRID+1 points so the last row/column equals the first (seamless tile).
const values = []
let min = Infinity
let max = -Infinity
for (let j = 0; j <= GRID; j++) {
  for (let i = 0; i <= GRID; i++) {
    const val = field((i % GRID) / GRID, (j % GRID) / GRID)
    values.push(val)
    min = Math.min(min, val)
    max = Math.max(max, val)
  }
}
const V = (i, j) => values[j * (GRID + 1) + i]
const cell = SIZE / GRID

const paths = []
for (let l = 1; l <= LEVELS; l++) {
  const level = min + ((max - min) * l) / (LEVELS + 1)
  const segs = []
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const c = [V(i, j), V(i + 1, j), V(i + 1, j + 1), V(i, j + 1)]
      const p = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ]
      const pts = []
      for (let e = 0; e < 4; e++) {
        const a = c[e]
        const b = c[(e + 1) % 4]
        if ((a < level) !== (b < level)) {
          const t = (level - a) / (b - a)
          const [x0, y0] = p[e]
          const [x1, y1] = p[(e + 1) % 4]
          pts.push([(x0 + (x1 - x0) * t) * cell, (y0 + (y1 - y0) * t) * cell])
        }
      }
      if (pts.length === 2) segs.push(pts)
      else if (pts.length === 4) segs.push([pts[0], pts[1]], [pts[2], pts[3]])
    }
  }

  // Chain segments into polylines via shared endpoints.
  const key = ([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`
  const ends = new Map()
  segs.forEach((s, idx) => {
    for (const pt of s) {
      const k = key(pt)
      if (!ends.has(k)) ends.set(k, [])
      ends.get(k).push(idx)
    }
  })
  const used = new Uint8Array(segs.length)
  const extend = (line, fromEnd) => {
    for (;;) {
      const tip = fromEnd ? line[line.length - 1] : line[0]
      const next = (ends.get(key(tip)) ?? []).find((idx) => !used[idx])
      if (next === undefined) return
      used[next] = 1
      const [a, b] = segs[next]
      const other = key(a) === key(tip) ? b : a
      fromEnd ? line.push(other) : line.unshift(other)
    }
  }
  segs.forEach((s, idx) => {
    if (used[idx]) return
    used[idx] = 1
    const line = [...s]
    extend(line, true)
    extend(line, false)
    if (line.length < 6) return // drop specks
    const step = Math.max(1, Math.floor(line.length / 400))
    const simplified = line.filter((_, n) => n % step === 0 || n === line.length - 1)
    paths.push(
      'M' + simplified.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
    )
  })
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}"><path fill="none" stroke="#000" stroke-width="1" stroke-linejoin="round" stroke-linecap="round" d="${paths.join('')}"/></svg>\n`
writeFileSync(new URL('../src/assets/topo.svg', import.meta.url), svg)
console.log(`topo.svg: ${paths.length} contours, ${(svg.length / 1024).toFixed(1)} KB`)
