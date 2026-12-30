const parts = [
  ['実の色', 0, 3, ['紅色', '桃色', 'オレンジ', '木いちご色', '紫', '白桃色', '赤', '桜色']],
  ['形', 3, 2, ['丸型', '細長', '横広', 'たまご型']],
  ['ヘタの色', 5, 2, ['深緑', '黄緑', '青緑', '若草色']],
  ['ヘタの向き', 7, 1, ['右向き', '左向き']],
  ['種', 8, 2, ['4粒', '5粒', '6粒', '7粒']],
  ['ヘタの濃淡', 10, 2, ['濃い', 'やや濃い', 'やや淡い', '淡い'], 10],
  ['実の濃淡', 30, 2, ['濃い', 'やや濃い', 'やや淡い', '淡い'], 49],
]
let selected = 0,
  point = [0, 0, 0, 0, 0, 0, 0],
  dots = []
const startOf = (i) => parts[i][1] + point[i] * 2
function initAnalysis() {
  parts.forEach(([name], i) => {
    const row = document.createElement('button')
    row.className = 'part'
    row.innerHTML = '<span class="name">' + name + '</span><code></code><strong></strong>'
    row.onclick = () => {
      selected = i
      refreshAnalysis()
    }
    $('parts').append(row)
  })
  initDotSelection()
}
function refreshAnalysis() {
  const bits = bitsOf(current)
  inspect(current, bits, model(traits(bits), bits).cells)
}
function inspect(id, b, cells) {
  dots = cells
  const v4 = id[14] === '4' && '89ab'.includes(id[19])
  $('format').hidden = v4
  $('format').textContent = 'この値はUUID v4の形式外です。画像への保存と復元はできます。'
  const start = startOf(selected),
    len = parts[selected][2],
    end = start + len
  let digit = 0
  $('hex').innerHTML = [...id]
    .map((ch) => {
      if (ch === '-') return ch
      let pos = digit++ * 4
      return pos < end && pos + 4 > start ? '<mark>' + ch + '</mark>' : ch
    })
    .join('')
  const left = start - (start % 4),
    right = Math.ceil(end / 4) * 4
  const raw = id.replaceAll('-', '')
  $('slice').innerHTML =
    raw.slice(left / 4, right / 4) +
    ' → ' +
    b.slice(left, start) +
    '<mark>' +
    b.slice(start, end) +
    '</mark>' +
    b.slice(end, right)
  Array.from($('parts').children).forEach((row, i) => {
    const v = b.slice(startOf(i), startOf(i) + parts[i][2])
    row.classList.toggle('chosen', selected === i)
    row.setAttribute('aria-pressed', selected === i)
    row.querySelector('code').textContent = v
    row.querySelector('strong').textContent = parts[i][3][parseInt(v, 2)]
  })
  const ctx = $('mini').getContext('2d')
  ctx.drawImage(canvas, 0, 0)
  const count = parts[selected][4]
  $('pager').hidden = !count
  if (!count) {
    const hits = partHits(b)
    hits.forEach((flags, i) => {
      const x = (i % 32) * 20,
        y = (i >> 5) * 20
      const hit = flags[selected]
      if (!hit) {
        ctx.fillStyle = '#33204399'
        ctx.fillRect(x, y, 20, 20)
      } else if (selected === 4) {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 4
        ctx.strokeRect(x - 3, y - 3, 26, 26)
      }
    })
  } else {
    $('number').textContent = point[selected] + 1 + ' / ' + count
    // 濃淡を持つマスだけ残して、ほかを暗くする
    const shaded = new Set((selected === 5 ? cells.slice(0, 10) : cells.slice(10)).map(([i]) => i))
    ctx.fillStyle = '#33204399'
    for (let i = 0; i < 1024; i++) if (!shaded.has(i)) ctx.fillRect((i % 32) * 20, (i >> 5) * 20, 20, 20)
    const cell = cells[(start - 10) / 2][0],
      x = (cell % 32) * 20,
      y = (cell >> 5) * 20
    ctx.lineWidth = 6
    ctx.strokeStyle = '#30203b'
    ctx.strokeRect(x - 6, y - 6, 32, 32)
    ctx.strokeStyle = '#fff'
    ctx.strokeRect(x - 2, y - 2, 24, 24)
  }
}
function initDotSelection() {
  for (const [key, d] of [
    ['before', -1],
    ['after', 1],
  ])
    $(key).onclick = () => {
      const n = parts[selected][4]
      point[selected] = (point[selected] + d + n) % n
      refreshAnalysis()
    }
  // 絵の上の位置から [項目, ドット番号] を返す。何もないマスはundefined
  function partAt(e) {
    const box = $('mini').getBoundingClientRect()
    const x = Math.floor(((e.clientX - box.left) * 32) / box.width),
      y = Math.floor(((e.clientY - box.top) * 32) / box.height)
    if (!current || x < 0 || y < 0 || x > 31 || y > 31) return
    const cell = y * 32 + x,
      dot = dots.findIndex(([i]) => i === cell)
    if (dot >= 0) return dot < 10 ? [5, dot] : [6, dot - 10]
    const flags = partHits(bitsOf(current))[cell],
      part = [4, 1, 3, 2, 0].find((i) => flags[i])
    return part === undefined ? undefined : [part, 0]
  }
  $('mini').onclick = (e) => {
    const target = partAt(e)
    if (!target) return
    ;[selected, point[selected]] = target
    refreshAnalysis()
  }
  $('mini').onmousemove = (e) => {
    $('mini').style.cursor = partAt(e) ? 'pointer' : 'default'
  }
}
