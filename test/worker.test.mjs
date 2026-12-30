import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { inflateSync } from 'node:zlib'
import worker, { sharePage } from '../worker.mjs'
const id = '02fecbc2-c6dd-4155-a7b9-e7008361ecb8'
const html = await readFile(new URL('../ichigo.html', import.meta.url), 'utf8')
const env = { ASSETS: { fetch: async () => new Response(html) } }
const get = (path) => worker.fetch(new Request('https://example.com' + path), env)
test('共有URLのカードがそのいちごの画像を指す', async () => {
  const page = await (await get('/i/' + id.toUpperCase() + '?bg=ffffff')).text()
  assert.ok(page.includes(`property="og:image" content="https://ichigo-id.4o1sobblue.dev/og/${id}.png?bg=ffffff"`))
  assert.ok(page.includes(`property="og:url" content="https://ichigo-id.4o1sobblue.dev/i/${id}?bg=ffffff"`))
  assert.ok(page.includes('<base href="/" />'))
  assert.ok(!page.includes('/ogp.png'))
  assert.ok(page.includes('og:image:width" content="800"'))
  assert.ok(!sharePage(html, id, null).includes('?bg='))
})
test('カード画像が800×420のPNGになる', async () => {
  const response = await get(`/og/${id}.png`)
  assert.equal(response.headers.get('content-type'), 'image/png')
  const data = Buffer.from(await response.arrayBuffer())
  assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [800, 420])
  const at = data.indexOf('IDAT')
  const raw = inflateSync(data.subarray(at + 4, at + 4 + data.readUInt32BE(at - 4)))
  assert.equal(raw.length, 801 * 420)
})
test('UUIDではないURLと不正な背景色を受け付けない', async () => {
  assert.equal((await get('/i/abc')).status, 404)
  assert.equal((await get('/favicon.ico')).status, 404)
  assert.ok(!(await (await get(`/i/${id}?bg="><script>`)).text()).includes('"><script>"'))
})
