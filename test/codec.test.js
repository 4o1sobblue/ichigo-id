const test = require('node:test')
const assert = require('node:assert/strict')
const { bitsOf, uuid, traits, model, decode } = require('../js/codec.js')
test('全1024種類の基本形でUUIDを復元できる', () => {
  for (let i = 0; i < 1024; i++) {
    const bits = i.toString(2).padStart(10, '0') + '00101101'.repeat(15).slice(0, 118)
    const id = uuid(bits)
    assert.equal(bitsOf(id), bits)
    const { grid, cells } = model(traits(bits), bits)
    assert.equal(cells.length, 59)
    assert.equal(
      decode((x, y) => parseInt(grid[Math.floor(y / 20) * 32 + Math.floor(x / 20)] ?? '123456', 16)),
      id,
    )
  }
})
test('無地の画像をいちごと判定しない', () => {
  assert.equal(
    decode(() => 0xffffff),
    undefined,
  )
})
