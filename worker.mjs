import codec from './js/codec.js'
import scene from './js/scene.js'

// 共有URL（/i/UUID）と、そのカード画像（/og/UUID.png）だけを担当する。ほかは静的ファイルが返る
const SITE = 'https://ichigo-id.4o1sobblue.dev'
const W = 400,
  H = 210,
  SCALE = 2
const palette = []
const colorIndex = (color) => {
  const i = palette.indexOf(color)
  return i < 0 ? palette.push(color) - 1 : i
}
const painter = (pixels) => (x, y, w, h, color) => {
  const v = colorIndex(color)
  const left = Math.max(0, x),
    right = Math.min(W, x + w)
  if (right <= left) return
  for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) pixels.fill(v, j * W + left, j * W + right)
}

// 畑とロゴはどのカードも同じなので、起動時に1回だけ描く
const base = new Uint8Array(W * H)
{
  const paint = painter(base)
  scene.drawScene(paint, W, H)
  scene.drawLogo((x, y, w, h, color) => {
    // 「ICHIGO」と「ID」を2段に分ける
    const second = x > 80
    paint(210 + (x - (second ? 85 : 0)) * 2, (second ? 84 : 44) + y * 2, w * 2, h * 2, color)
  })
}
const baseColors = palette.length

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
  return n >>> 0
})
function chunk(type, data) {
  const out = new Uint8Array(data.length + 12),
    view = new DataView(out.buffer)
  view.setUint32(0, data.length)
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i)
  out.set(data, 8)
  let crc = 0xffffffff
  for (let i = 4; i < data.length + 8; i++) crc = crcTable[(crc ^ out[i]) & 255] ^ (crc >>> 8)
  view.setUint32(data.length + 8, (crc ^ 0xffffffff) >>> 0)
  return out
}
const stride = W * SCALE + 1
function enlarge(raw, pixels, x0, y0, x1, y1) {
  for (let y = y0; y < y1; y++) {
    let at = y * SCALE * stride + 1 + x0 * SCALE
    for (let x = x0; x < x1; x++) {
      const v = pixels[y * W + x]
      for (let k = 0; k < SCALE; k++) raw[at++] = v
    }
  }
}
// 縦に繰り返す行は「上の行と同じ」（フィルター2）とだけ書く
const baseRaw = new Uint8Array(stride * H * SCALE)
for (let y = 0; y < H * SCALE; y++) if (y % SCALE) baseRaw[y * stride] = 2
enlarge(baseRaw, base, 0, 0, W, H)

async function png(pixels) {
  const raw = baseRaw.slice()
  // カードごとに変わるのは、いちごの枠の中だけ
  enlarge(raw, pixels, 23, 19, 189, 185)
  const zipped = new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate')))
  const head = new Uint8Array(13),
    view = new DataView(head.buffer)
  view.setUint32(0, W * SCALE)
  view.setUint32(4, H * SCALE)
  head.set([8, 3], 8)
  const colors = Uint8Array.from(
    palette.flatMap((v) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16))),
  )
  return new Blob([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('PLTE', colors),
    chunk('IDAT', new Uint8Array(await zipped.arrayBuffer())),
    chunk('IEND', new Uint8Array(0)),
  ])
}
export function card(id, color) {
  const bits = codec.bitsOf(id),
    t = codec.traits(bits)
  const background = '#' + (color ?? codec.backgrounds[t[1]])
  palette.length = baseColors
  const pixels = base.slice(),
    paint = painter(pixels)
  paint(23, 19, 166, 166, '#432e51')
  paint(26, 22, 160, 160, background)
  codec.model(t, bits).grid.forEach((v, i) => {
    if (v) paint(26 + (i % 32) * 5, 22 + (i >> 5) * 5, 5, 5, '#' + v)
  })
  return png(pixels)
}
export function sharePage(html, id, color) {
  const query = color ? '?bg=' + color : ''
  return html
    .replace('<meta charset="utf-8" />', '$&\n  <base href="/" />')
    .replace(`content="${SITE}/"`, `content="${SITE}/i/${id}${query}"`)
    .replace(`content="${SITE}/ogp.png"`, `content="${SITE}/og/${id}.png${query}"`)
    .replace('content="1200"', `content="${W * SCALE}"`)
    .replace('content="630"', `content="${H * SCALE}"`)
    .replace(/(og:image:alt" content=")[^"]*/, `$1UUID ${id} から作ったいちごのドット絵`)
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const [, kind, raw] =
      url.pathname.match(/^\/(i|og)\/([\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12})(?:\.png)?$/i) ?? []
    if (!kind) return new Response('Not found', { status: 404 })
    const id = raw.toLowerCase(),
      bg = url.searchParams.get('bg')
    const color = /^[\da-f]{6}$/.test(bg) ? bg : null
    if (kind === 'og')
      return new Response(await card(id, color), {
        headers: { 'content-type': 'image/png', 'cache-control': 'public, max-age=86400' },
      })
    const page = await env.ASSETS.fetch(new URL('/', url))
    return new Response(sharePage(await page.text(), id, color), {
      headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0' },
    })
  },
}
