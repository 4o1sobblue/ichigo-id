const palettes = [
  ['692036', 'b92748', 'f44856', 'ff8880'],
  ['772744', 'd34875', 'ff88a2', 'ffc3bf'],
  ['79382d', 'd94b32', 'ff7745', 'ffb468'],
  ['532149', '952554', 'ce386c', 'f97c97'],
  ['63305f', '97499b', 'd778c3', 'ffa4d9'],
  ['8e4945', 'ed8f80', 'ffccae', 'fff2d9'],
  ['603344', 'ca243d', 'ee3144', 'ff7070'],
  ['6a2943', 'b24165', 'fa6b83', 'ffad98'],
]
const shapes = [
  [5, 8, 9, 10, 10, 10, 10, 9, 9, 8, 7, 6, 5, 4, 2],
  [6, 8, 9, 9, 9, 9, 8, 8, 7, 7, 6, 6, 5, 4, 4, 3, 2, 1],
  [7, 10, 11, 12, 12, 12, 12, 11, 10, 9, 8, 6, 4, 2],
  [4, 7, 8, 9, 9, 9, 9, 9, 9, 9, 8, 8, 7, 6, 5, 3],
]
const backgrounds = ['fff1d9', 'fce1e4', 'e0f1ea', 'ebe5fc', 'ffffff']
const greens = [
  ['214c42', '388453', '84c956'],
  ['314e32', '609637', 'b4db52'],
  ['164945', '29946b', '78d389'],
  ['365036', '799339', 'c1d967'],
]
const leaf = [
  '.........00.....',
  '........0210....',
  '.......0210.....',
  '..000..010.000..',
  '.02220011002210.',
  '..012211112110..',
  '...0012221100...',
  '..012221112210..',
  '.01110011001110.',
  '.0000.0110.0000.',
  '.......00.......',
]
const seeds = [
  [14, 4],
  [20, 5],
  [10, 8],
  [16, 10],
  [15, 7],
  [21, 8],
  [18, 4],
]
const bin = (n, w) => n.toString(2).padStart(w, '0')
const bitsOf = (id) => bin(BigInt('0x' + id.replaceAll('-', '')), 128)
function uuid(bits) {
  const h = BigInt('0b' + bits)
    .toString(16)
    .padStart(32, '0')
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-')
}
function traits(b) {
  const read = (i, n) => parseInt(b.slice(i, i + n), 2)
  return [read(0, 3), read(3, 2), read(5, 2), read(7, 1), 4 + read(8, 2)]
}
function tint(color) {
  return [-19, -7, 6, 19].map((delta) =>
    color
      .match(/../g)
      .map((v) =>
        Math.min(255, Math.max(0, parseInt(v, 16) + delta))
          .toString(16)
          .padStart(2, '0'),
      )
      .join(''),
  )
}
// Both directions share the same sprite geometry and ordered list of shade cells.
function model([p, s, g, f, n], bits = '') {
  const palette = palettes[p],
    widths = shapes[s],
    green = greens[g],
    top = 17 - Math.floor(widths.length / 2)
  const grid = Array(1024).fill(null)
  function rect(x, y, w, t, color) {
    for (let j = y; j < y + t; j++) grid.fill(color, j * 32 + x, j * 32 + x + w)
  }
  rect(10, 28, 12, 1, 'dbbfbf')
  rect(12, 29, 8, 1, 'dbbfbf')
  function sprite(rows, x, y, pal, flip = false) {
    rows.forEach((r, j) =>
      [...r].forEach((v, i) => {
        if (v !== '.') rect(x + (flip ? r.length - i - 1 : i), y + j, 1, 1, pal[+v])
      }),
    )
  }
  widths.forEach((w, j) => rect(15 - w, top + j - 1, 2 * w + 2, 3, palette[0]))
  widths.forEach((w, j) => {
    rect(16 - w, top + j, 2 * w, 1, palette[1])
    let left = 16 - w + (j > widths.length * 0.62 ? 1 : 0),
      right = 16 + w - (j < 3 ? 1 : j < widths.length * 0.6 ? 2 : 3)
    if (right > left) rect(left, top + j, right - left, 1, palette[2])
    if (j > 0 && j < widths.length * 0.55) rect(16 - w, top + j, 2, 1, palette[3])
  })
  sprite(['..11', '.11.', '11..', '1...'], 17 - widths[3], top + 2, ['', 'fff0d3'])

  for (let [x, y] of seeds.slice(0, n)) {
    rect(x, top + y + 1, 1, 1, palette[1])
    rect(x, top + y, 1, 1, 'ffe593')
  }
  sprite(leaf, 8, top - 7, green, f)
  const cells = []
  for (const [color, count] of [
    [green[1], 10],
    [palette[2], 49],
  ]) {
    const available = grid.flatMap((v, i) => (v === color ? [i] : []))
    if (available.length < count) throw Error('insufficient cells')
    const shades = tint(color)
    for (let j = 0; j < count; j++) {
      const i = available[Math.floor(((j + 0.5) * available.length) / count)]
      const k = 10 + cells.length * 2
      cells.push([i, shades])
      grid[i] = shades[parseInt(bits.slice(k, k + 2) || '00', 2)]
    }
  }
  return { grid, cells }
}
function decode(rgb) {
  const grid = Array.from({ length: 1024 }, (_, i) =>
    rgb((i % 32) * 20 + 10, (i >> 5) * 20 + 10)
      .toString(16)
      .padStart(6, '0'),
  )
  const at = (x, y) => grid[y * 32 + x]
  for (let s = 0; s < 4; s++) {
    const widths = shapes[s],
      top = 17 - Math.floor(widths.length / 2),
      bottom = top + widths.length
    const p = palettes.findIndex((a) => a[0] === at(16, bottom))
    if (p < 0 || at(15 - widths.at(-1), bottom) !== palettes[p][0]) continue
    for (const f of [0, 1]) {
      const g = greens.findIndex((a) => a[0] === at(f ? 13 : 17, top - 7))
      if (g < 0) continue
      const n = seeds.filter(([x, y]) => at(x, top + y) === 'ffe593').length
      if (n < 4) continue
      const t = [p, s, g, f, n],
        { cells, grid: expected } = model(t)
      let bits = bin(p, 3) + bin(s, 2) + bin(g, 2) + f + bin(n - 4, 2)
      for (const [i, shades] of cells) {
        const v = shades.indexOf(grid[i])
        if (v < 0) break
        bits += bin(v, 2)
        expected[i] = grid[i]
      }
      if (bits.length === 128 && expected.every((v, i) => v === null || v === grid[i])) return uuid(bits)
    }
  }
}
// マスごとに、実の色・形・ヘタの色・ヘタの向き・種のどれにあたるかを調べる
function partHits(b) {
  const [p, s, g] = traits(b),
    { grid } = model(traits(b), b)
  const fruit = palettes[p],
    green = greens[g],
    top = 17 - Math.floor(shapes[s].length / 2)
  const leaves = new Set([...green, ...tint(green[1])])
  const flesh = new Set([...fruit.slice(1), ...tint(fruit[2]), 'fff0d3'])
  return grid.map((v, i) => [
    flesh.has(v),
    v === fruit[0],
    leaves.has(v),
    leaves.has(v) && i >> 5 < top - 4,
    v === 'ffe593',
  ])
}

if (typeof module !== 'undefined') module.exports = { bitsOf, uuid, traits, model, decode, backgrounds }
