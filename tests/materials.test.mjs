import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { parse } from 'csv-parse/sync'

const read = (file) => readFileSync(new URL('../' + file, import.meta.url))
const order = JSON.parse(read('materials/order.json'))
const rows = parse(read('materials/positions.csv'), { columns: true, bom: true })

test('Учебные материалы совпадают с оригиналами архива', () => {
  const sources = {
    'materials/brief.md': 'fa042c26a1570ab616d8cea33a4a576e092fe1fc9adaf51109e99094af662684',
    'materials/order.json': '27a308b4da25dedc0afa65cfea34a045e366370de5eaec74de57817d4b38862a',
    'materials/positions.csv': '678e08e68bf49e31f459246e72a8bb7e50827c7d996dffcf0edbd14e112fee85',
    'public/materials/invoice-demo.pdf': '2ef1a0789df8505bd1e3615409a79b0af3f1978f07ba7931021730a383d8c7fd',
  }
  for (const [file, hash] of Object.entries(sources)) {
    assert.equal(createHash('sha256').update(read(file)).digest('hex'), hash, file)
  }
})

test('Все поля десяти позиций согласованы между CSV и JSON', () => {
  assert.equal(order.items.length, 10)
  assert.equal(order.totalCount, 10)
  assert.equal(rows.length, 10)
  for (const [index, item] of order.items.entries()) {
    const expected = Object.fromEntries(
      Object.entries(item).map(([field, value]) => [field, value === null ? '' : String(value)]),
    )
    assert.deepEqual({ ...rows[index] }, expected, 'Позиция ' + item.id)
  }
})

test('Арифметика всех подобранных позиций и итог в копейках', () => {
  const matched = order.items.filter((item) => item.status === 'matched')
  assert.equal(matched.length, 9)
  assert.equal(matched.length, order.processedCount)

  let total = 0
  for (const item of matched) {
    assert.ok(Number.isInteger(item.unitPriceKopecks) && item.unitPriceKopecks > 0)
    assert.equal(item.quantity * item.unitPriceKopecks, item.lineTotalKopecks, 'Позиция ' + item.id)
    total += item.lineTotalKopecks
  }
  assert.equal(total, 13_178_600)
  assert.equal(total, order.totalKopecks)

  const [pending] = order.items.filter((item) => item.status === 'pending')
  assert.equal(pending.id, 10)
  assert.equal(pending.unitPriceKopecks, null)
  assert.equal(pending.lineTotalKopecks, null)
  assert.equal(pending.supplierName, null)
  assert.equal(pending.supplierSku, null)
  assert.equal(pending.shippingEta, null)
})
