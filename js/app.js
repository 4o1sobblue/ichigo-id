const $ = (s) => document.getElementById(s),
  canvas = $('art'),
  c = canvas.getContext('2d'),
  field = $('uid'),
  say = (t) => ($('msg').textContent = t)
const windowRoot = document.querySelector('main')
function windowMode(mode) {
  windowRoot.className = mode
  $('launch').hidden = mode !== 'closed'
  for (const [id, active, label] of [
    ['minimize', 'folded', '最小化'],
    ['maximize', 'expanded', '最大化'],
  ]) {
    const button = $(id)
    button.title = mode === active ? '元に戻す' : label
    button.setAttribute('aria-label', button.title)
  }
  $('minimize')
    .querySelector('path')
    .setAttribute('d', mode === 'folded' ? 'M2 6h12v3H2z M7 2h2v12H7z' : 'M2 11h12v3H2z')
  $('maximize')
    .querySelector('path')
    .setAttribute(
      'd',
      mode === 'expanded' ? 'M1 5h10v10H1z M3 8h6v5H3z M5 1h10v10h-3V4H5z' : 'M1 1h14v14H1z M3 5h10v8H3z',
    )
}
$('minimize').onclick = () => windowMode(windowRoot.classList.contains('folded') ? '' : 'folded')
$('maximize').onclick = () => windowMode(windowRoot.classList.contains('expanded') ? '' : 'expanded')
$('closeWindow').onclick = () => {
  windowMode('closed')
  $('launch').focus()
}
$('launch').onclick = () => {
  windowMode('')
  $('uid').focus({ preventScroll: true })
}
let current
const sharedId = location.pathname.match(/^\/i\/([\da-f-]{36})$/i)?.[1].toLowerCase()
let custom = null
function setBackground(color) {
  custom = color
  draw(current)
  say('')
}
backgrounds.forEach((color, i) => {
  const button = document.createElement('button')
  button.style.backgroundColor = '#' + color
  button.dataset.color = color
  button.title = ['クリーム', 'ピンク', 'ミント', 'ラベンダー', '白'][i]
  button.setAttribute('aria-label', button.title)
  button.onclick = () => setBackground(color)
  $('backdrop').insertBefore(button, $('bg'))
})
$('bg').oninput = (e) => setBackground(e.target.value.slice(1))
const question = [
  '.111111.',
  '11111111',
  '11....11',
  '.....111',
  '....111.',
  '...111..',
  '...11...',
  '........',
  '...11...',
  '...11...',
]
// まだUUIDがないときの絵。いちごの影に「？」を重ねる
function mystery() {
  const { grid } = model([0, 0, 0, 0, 0]),
    outline = palettes[0][0],
    edge = greens[0][0]
  const art = grid.map((v) =>
    v === null || v === 'dbbfbf' ? v : v === outline || v === edge ? '8d7596' : 'b7a3bd',
  )
  question.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v === '1') art[(14 + j) * 32 + 12 + i] = 'fffdf5'
    }),
  )
  return art
}
function draw(id) {
  const bits = id && bitsOf(id),
    t = id && traits(bits)
  const { grid, cells } = id ? model(t, bits) : { grid: mystery() }
  const background = custom ?? backgrounds[id ? t[1] : 0]
  $('bg').value = '#' + background
  document
    .querySelectorAll('#backdrop [data-color]')
    .forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.color === background)))
  grid.forEach((v, i) => {
    c.fillStyle = '#' + (v ?? background)
    c.fillRect((i % 32) * 20, (i >> 5) * 20, 20, 20)
  })
  canvas.setAttribute('aria-label', id ? 'UUIDをドット絵で表したいちご' : 'まだUUIDが決まっていないいちご')
  if (!id) return
  document.querySelector('details').hidden = false
  $('save').disabled = $('share').disabled = false
  inspect(id, bits, cells)
}
function show(id, message = '') {
  draw(id)
  // 共有URLで開いたあと別のいちごにしたら、URLも元に戻す
  if (sharedId && id !== sharedId) history.replaceState(null, '', '/')
  current = field.value = id
  say(message)
}
$('fresh').onclick = () => show(crypto.randomUUID())
$('grow').onclick = () => {
  let id = field.value.trim().toLowerCase()
  if (/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/.test(id)) show(id, 'いちご化が完了しました。')
  else say('UUIDをハイフン付きの36文字で入力してください。')
}
field.onkeydown = (e) => {
  if (e.key === 'Enter') $('grow').click()
}
$('save').onclick = () => {
  if (field.value !== current) return say('先に「いちごにする」を押してください。')
  let a = document.createElement('a')
  a.href = canvas.toDataURL()
  a.download = current + '.png'
  a.click()
}
// 共有URLのカードには、このいちごの絵が出る（worker.mjs）
$('share').onclick = () => {
  if (field.value !== current) return say('先に「いちごにする」を押してください。')
  const link = 'https://ichigo-id.4o1sobblue.dev/i/' + current + (custom ? '?bg=' + custom : '')
  const text = `UUID ${current} をいちごにしました！🍓\n#ICHIGO_ID\n${link}`
  if (!open('https://x.com/intent/tweet?text=' + encodeURIComponent(text), '_blank'))
    say('Xを開けませんでした。ポップアップを許可してください。')
}
$('read').onclick = () => $('file').click()
$('file').onchange = async (e) => {
  let f = e.target.files[0]
  if (!f) return
  e.target.value = ''
  try {
    let img = await createImageBitmap(f)
    if (img.width !== 640 || img.height !== 640) throw Error()
    let t = document.createElement('canvas')
    t.width = t.height = 640
    let ctx = t.getContext('2d')
    ctx.drawImage(img, 0, 0)
    img.close()
    let pix = ctx.getImageData(0, 0, 640, 640).data
    function rgb(x, y) {
      let k = (Math.floor(y) * 640 + x) * 4
      return pix[k] * 65536 + pix[k + 1] * 256 + pix[k + 2]
    }
    const decoded = decode(rgb)
    if (!decoded) throw Error()
    const color = rgb(10, 10).toString(16).padStart(6, '0')
    custom = color === backgrounds[traits(bitsOf(decoded))[1]] ? null : color
    show(decoded, 'UUIDを復元しました。')
  } catch {
    draw(current)
    say('復元できません。このページで保存した元のPNGを選んでください。')
  }
}
initAnalysis()
if (sharedId) {
  custom = new URLSearchParams(location.search).get('bg')?.match(/^[\da-f]{6}$/)?.[0] ?? null
  show(sharedId)
} else draw()
