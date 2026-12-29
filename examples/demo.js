import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inspect } from '../src/index.js'

const sample = readFileSync(new URL('./star.txt', import.meta.url), 'utf8').trim()
for (const [input, expected] of [
  ['![]+[]', 'false'],
  ['+!![]', '1'],
  ['(![]+[])[+!![]]', 'a'],
  [sample, "console.log('星锁🌟')"]
]) {
  const result = inspect(input)
  assert.equal(result.text, expected)
  const label = input === sample ? 'star.txt (' + sample.length + ' chars)' : input
  console.log(label, '→', JSON.stringify(result.text), '(' + result.kind + ', ' + result.nodes + ' nodes)')
}
