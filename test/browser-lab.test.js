import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { buildLab } from '../scripts/build-lab.js'

test('package the six checked-in browser experiments', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'browser-guides-'))
  t.after(() => rm(dir, {recursive:true, force:true}))
  await buildLab(dir)
  await writeFile(join(dir,'package.json'), '{"type":"module"}')
  for (const file of ['05','06','07','08','09','10','app','sum-worker','card']) {
    execFileSync(process.execPath, ['--check', join(dir, file + '.js')])
  }
  await t.test('compiled WAT returns the documented signed results', async () => {
    const binary = await readFile(join(dir,'card.wasm'))
    const { instance } = await WebAssembly.instantiate(binary)
    assert.equal(instance.exports.left(9, 4), 5)
    assert.equal(instance.exports.left(4, 9), -5)
    assert.equal(instance.exports.left(0, 0), 0)
  })
  const run = async id => {
    const module = await import(pathToFileURL(join(dir,id + '.js')).href)
    const output = []
    await module.run({log:(...values)=>output.push(values.join(' '))})
    return output
  }
  await t.test('byte order and shared offsets', async () => {
    assert.deepEqual(await run('06'), ['258','513','3 1','770'])
    const packet = Uint8Array.of(0x7e, 1, 2, 0)
    assert.equal(new DataView(packet.subarray(1,3).buffer).getUint16(0), 32257)
  })
  await t.test('passing a view transfers its backing storage', async () => {
    assert.deepEqual(await run('08'), ['0 0', '2 4', '126 1 2 0'])
    const packet = Uint8Array.of(0x7e, 1, 2, 0)
    const onlyId = packet.slice(1,3)
    const sent = structuredClone(onlyId, {transfer:[onlyId.buffer]})
    assert.equal(packet.byteLength, 4)
    assert.deepEqual([...new Uint8Array(sent.buffer)], [1,2])
  })
  await t.test('Deflate round-trips both sizes without pinning encoder output', async () => {
    const lines = await run('10')
    assert.equal(lines.length,2)
    assert.match(lines[0], /^5 \d+ true$/)
    assert.match(lines[1], /^500 \d+ true$/)
    assert.equal(new TextEncoder().encode('星锁').byteLength,6)
  })
})
