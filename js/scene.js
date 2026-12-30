// 四角を塗る関数を受け取って描く。画面とカード画像（worker.mjs）の両方で使う
function drawLogo(L) {
  const ink = '#432e51'
  const letters = {
    I: [31, 4, 4, 4, 31],
    C: [15, 16, 16, 16, 15],
    H: [17, 17, 31, 17, 17],
    G: [15, 16, 23, 17, 15],
    O: [14, 17, 17, 17, 14],
    D: [30, 17, 17, 17, 30],
  }
  for (const layer of [0, 1, 2, 3]) {
    let x = 1
    for (const k of 'ICHIGO ID') {
      if (k === ' ') {
        x += 7
        continue
      }
      letters[k].forEach((r, y) => {
        for (let i = 0; i < 5; i++)
          if (r & (16 >> i)) {
            const a = x + i * 2,
              b = 1 + y * 2
            if (!layer) L(a - 1, b - 1, 4, 7, ink)
            if (layer === 1) L(a, b + 2, 2, 2, '#af375c')
            if (layer === 2) L(a, b, 2, 2, k && x > 80 ? '#ffe483' : '#ff8ea3')
            if (layer === 3 && y === 4) L(a, b + 1, 2, 1, x > 80 ? '#ffae52' : '#fc537d')
          }
      })
      x += 13
    }
  }
}
function drawScene(r, w, h) {
  let state = 38
  function rand(n) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * n)
  }
  r(0, 0, w, h, '#a3e4ef')
  for (let j = 0; j < 5; j++)
    r(
      0,
      Math.floor(h * (0.19 + j * 0.09)),
      w,
      h,
      ['#b0ebef', '#bff1ef', '#cef4e8', '#def8de', '#ffffcc'][j],
    )
  for (let i = 0; i < w / 26; i++) {
    let x = rand(w),
      y = rand(Math.floor(h * 0.48))
    for (let [a, b, d] of [
      [-23, 0, 49],
      [-16, -4, 34],
      [-12, -8, 16],
      [-8, -11, 10],
      [8, -6, 6],
    ])
      r(x + a, y + b, d, 4 - b, '#fffef5')
    r(x - 19, y + 4, 42, 2, '#dff7ff')
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < w; i += 2) {
      const y = Math.floor(
        h * (0.53 + j * 0.115) + Math.cos(i / (41 - j * 6) + j * 4) * 13 + 6 * Math.sin(i / 17),
      )
      r(i, y, 2, h, ['#70bfa3', '#76c77e', '#a7db70'][j])
      r(i, y, 2, 3, ['#90d9af', '#95dd85', '#cdee80'][j])
    }
  const fence = h - 43
  for (let y of [fence, fence + 8]) {
    r(0, y, w, 5, '#ac6756')
    r(0, y, w, 3, '#ffcc85')
  }
  for (let x = 6; x < w; x += 21) {
    r(x, fence - 4, 7, 23, '#99565b')
    r(x + 1, fence - 6, 5, 24, '#ffdb97')
    r(x + 1, fence - 4, 2, 22, '#fff0bc')
    for (let y of [fence, fence + 8]) r(x + 3, y + 1, 1, 1, '#99565b')
  }
  for (let x = 0; x < w; x += 3) {
    let y = h - 30 + rand(4)
    r(x, y, 3, 32, '#73bc5c')
    r(x, y, 3, 2, '#c3ed6d')
    r(x, h - 9 + rand(4), 3, 10, '#449867')
  }
  function sprite(x, y, rows, colors) {
    rows.forEach((row, j) =>
      [...row].forEach((v, i) => {
        if (v !== '.') r(x + i, y + j, 1, 1, colors[v])
      }),
    )
  }
  const foliage = ['#23694c', '#379655', '#76cb57', '#b3e966']
  const leaves = [
    '.......0000.......',
    '......023220......',
    '......022110......',
    '.0000.012110.0000.',
    '032220.0110.022230',
    '0221120.00.0211220',
    '.0121100000011210.',
    '..00111000111000..',
    '....00000000......',
  ]
  const berry = [
    '.....1.....',
    '..11.1.11..',
    '.001111100.',
    '04433133320',
    '04353335320',
    '03333533320',
    '.035333520.',
    '.033332220.',
    '..0222220..',
    '...00000...',
  ]
  const smallBerry = ['...1....', '.111111.', '04411320', '04335320', '03533320', '.033220.', '..0000..']
  const fruit = ['#913349', '#23694c', '#d93448', '#ff5860', '#ffabb0', '#ffe696']
  const flower = ['..00..', '.0000.', '001100', '001100', '.0000.', '..00..']
  for (let x = 2; x < w; x += 5 + rand(7)) {
    sprite(x, h - 7 - rand(17), ['..1.', '1.1.', '.11.'], foliage)
  }
  const blush = ['#aa5146', '#23694c', '#ef7360', '#ff9980', '#ffdcc1', '#fff4be']
  for (let x = 1; x < w - 35; x += 49 + rand(19)) {
    const y = h - 22 + rand(3),
      side = rand(2) ? 1 : -1
    const center = x + 20
    r(x + 3, y + 13, 34, 2, '#398958')
    for (const [dx, dy] of [
      [-12, 2],
      [11, 1],
      [-6, -4],
      [5, -3],
      [0, 3],
    ]) {
      sprite(center + dx - 9, y + dy, leaves, foliage)
    }
    sprite(center - side * 13 - 3, y, flower, ['#fffef7', '#ffbc33'])
    function hang(offset, drop, shape, palette) {
      const end = center + side * offset
      const fork = center + side * 3
      r(Math.min(fork, end), y + 3, Math.abs(end - fork) + 1, 1, '#285c37')
      r(end, y + 3, 1, drop - 2, '#285c37')
      sprite(end - Math.floor((shape[0].length - 1) / 2), y + drop, shape, palette)
    }
    if (rand(3)) hang(-12, 6, smallBerry, blush)
    hang(12, 5 + rand(3), smallBerry, rand(2) ? blush : fruit)
    hang(-3, 8 + rand(2), berry, fruit)
  }
}
if (typeof document !== 'undefined') {
  const pen = (id) => {
    const ctx = document.getElementById(id).getContext('2d')
    return (x, y, w, h, v) => {
      ctx.fillStyle = v
      ctx.fillRect(x, y, w, h)
    }
  }
  const scene = () => {
    const sky = document.getElementById('sky')
    sky.width = Math.ceil(innerWidth / 3)
    sky.height = Math.ceil(innerHeight / 3)
    drawScene(pen('sky'), sky.width, sky.height)
  }
  drawLogo(pen('logo'))
  scene()
  addEventListener('resize', scene)
}

if (typeof module !== 'undefined') module.exports = { drawLogo, drawScene }
