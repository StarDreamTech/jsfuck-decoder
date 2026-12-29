import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import encoder from 'jsfuck'
import { decode, inspect, DecodeError, MAX_INPUT } from '../src/index.js'

const fixture = path => readFileSync(new URL(path, import.meta.url), 'utf8').trimEnd()
const star = fixture('../examples/star.txt')
const ascii = Array.from({length:95}, (_, i) => String.fromCharCode(i + 32)).join('')
const marker = 'globalThis.__jsfuckSentinel = 42'

test('coercion, indexing, addition and whitespace', () => {
  for (const [expression, expected] of [
    ['[]',''], ['[][[]]', 'undefined'], ['![]','false'], ['!![]','true'],
    ['+[]','0'], ['+!![]','1'], ['+!+[]+!+[]','2'], ['+[![]]','NaN'],
    ['(![]+[])[+[]]','f'], [' \t(![]+[])[+!![]]\n','a'], ['[[]]+[+[]]','0']
  ]) assert.equal(decode(expression), expected)
  assert.deepEqual(inspect('(![]+[])[+!![]]'), {kind:'string', text:'a', wrapper:null, nodes:9})
})

test('0.4 encoder round trips ASCII, Unicode and special spellings', () => {
  for (const s of [ascii, '0', 'false', 'NaN', 'Infinity', 'JSFuck', '中文🌟', 'a\\b\t"']) {
    assert.equal(decode(encoder.JSFuck.encode(s, false)), s)
  }
})
test('0.4 encoder loses line breaks and the word undefined', () => {
  assert.equal(encoder.JSFuck.encode('undefined'), '[[][[]]]+[]')
  assert.equal(decode('[[][[]]]+[]'), '')
  assert.equal(encoder.JSFuck.encode('a\nb'), encoder.JSFuck.encode('ab'))
})
test('0.4 wrapper is source even if the body is a return statement', () => {
  for (const s of [marker, 'return"ok"', "console.log('星锁🌟')", 'return eval']) {
    const r = inspect(encoder.JSFuck.encode(s, true))
    assert.equal(r.text, s)
    assert.equal(r.kind, 'source')
    assert.equal(r.wrapper, 'Function')
  }
  assert.equal(Object.hasOwn(globalThis, '__jsfuckSentinel'), false)
})
test('0.5 fixtures from the upstream encoder', () => {
  assert.equal(decode(fixture('fixtures/printable.txt')), ascii)
  assert.equal(decode(fixture('fixtures/one.txt')), 'JS星')
  assert.equal(decode(fixture('fixtures/escaped.txt')), '星梦🌟\n"\\\t\u0000')
  assert.equal(star.length, 5716)
  assert.match(star, /^[!+()[\]]+$/)
  assert.deepEqual(inspect(star), {text:"console.log('星锁🌟')", nodes:3653, wrapper:'Function', kind:'source'})
})
test('0.5 parent-scope envelope only returns its contents', () => {
  const r = inspect(fixture('fixtures/parent.txt'))
  assert.equal(r.text, marker)
  assert.equal(r.wrapper, 'eval')
  assert.equal(Object.hasOwn(globalThis, '__jsfuckSentinel'), false)
})
test('unapproved AST shapes, syntax and characters are rejected', () => {
  assert.throws(() => decode(null), TypeError)
  for (const [value, code] of [
    ['', 'SYNTAX'], ['[]\n![]','SYNTAX'], [')((', 'SYNTAX'], ['x()', 'ALPHABET'],
    ['[];', 'ALPHABET'], ['++[][+[]]', 'UNSUPPORTED'], ['![]()', 'UNSUPPORTED'],
    ['[][[]][[]]', 'UNSUPPORTED'], ['[][' + encoder.JSFuck.encode('__proto__') + ']', 'UNSUPPORTED'],
    ['(' + encoder.JSFuck.encode(marker,true) + ')+[]', 'UNSUPPORTED']
  ]) assert.throws(() => decode(value), e => e instanceof DecodeError && e.code === code)
  assert.equal(Object.hasOwn(globalThis, '__jsfuckSentinel'), false)
})
test('long additions do not recurse, resource limits fail closed', () => {
  assert.equal(decode('+[]' + '+!+[]'.repeat(1200)), '1200')
  for (const input of [' '.repeat(MAX_INPUT+1), '['.repeat(151)+']'.repeat(151),
    '!'.repeat(30000)+'[]', '[]' + '+![]'.repeat(5000)]) {
    assert.throws(() => decode(input), {code:'LIMIT'})
  }
})
const cli = (input,...args) => spawnSync(process.execPath, ['--disallow-code-generation-from-strings','bin/decode.js',...args], {input,encoding:'utf8'})
test('CLI handles stdin, JSON, file input and nonzero status', () => {
  assert.equal(cli('(![]+[])[+!![]]').stdout, 'a')
  assert.deepEqual(JSON.parse(cli('', '--json', 'examples/star.txt').stdout), inspect(star))
  assert.equal(cli(fixture('fixtures/escaped.txt')).stdout, '星梦🌟\n"\\\t\u0000')
  const bad = cli('not allowed')
  assert.equal(bad.status, 1)
  assert.match(bad.stderr, /^ALPHABET/)
  assert.equal(bad.stdout, '')
  assert.equal(cli('', '--bad').status, 2)
})

test('retain the literal body for ambiguous 0.5 string envelopes', () => {
  const r = inspect(fixture('fixtures/star-char.txt'))
  assert.equal(r.text, '星')
  assert.equal(r.literalBody, 'return"\\u661f"')
  const wrapped = inspect(encoder.JSFuck.encode(r.literalBody, true))
  assert.equal(wrapped.kind, 'source')
  assert.equal(wrapped.text, r.literalBody)
})
