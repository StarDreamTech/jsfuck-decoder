import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

// Only execute checked-in tutorial listings, never decoder input or output.
function listing(file, language) {
  const doc = readFileSync('docs/' + file + '.md', 'utf8')
  const blocks = [...doc.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)]
    .filter(match => match[1] === language)
  assert.ok(blocks.length > 0)
  return blocks.map(match => match[2]).join('\n')
}

for (const [file, expected] of [
  ['01-obfuscation', '5\n5\n-5'],
  ['02-jsfuck', "a\n5716 3653 source\nconsole.log('星锁🌟')"],
  ['03-jsvmp', '5\n-5'],
  ['04-llvm', '-5\n251']
]) {
  test('guide example: ' + file, () => {
    const output = execFileSync(process.execPath, ['--disallow-code-generation-from-strings', '--input-type=module'],
      {input:listing(file, 'js'), encoding:'utf8'})
    assert.equal(output.trim(), expected)
  })
}

test('compile the C tutorial and compare function results and IR', t => {
  if (spawnSync('clang', ['--version']).status !== 0) return t.skip('clang unavailable')
  const cwd = mkdtempSync(join(tmpdir(), 'jsfuck-guide-'))
  t.after(() => rmSync(cwd, {recursive:true, force:true}))
  const src = listing('04-llvm', 'c')
  for (const [code, expected] of [[src,'5 251'], [src.replace('unsigned char left(', 'int left('),'5 -5']]) {
    writeFileSync(join(cwd,'card.c'), code)
    execFileSync('clang', ['-std=c11','-Wall','-Wextra','card.c','-o','card'], {cwd})
    const result = execFileSync(join(cwd,'card'), {cwd,encoding:'utf8'})
    assert.equal(result.trim(), expected)
  }
  const ir = execFileSync('clang', ['-S','-emit-llvm','-O1','-x','c','-','-o','-'], {cwd, input:src, encoding:'utf8'})
  assert.match(ir,/define .*i8 @left\(/)
  assert.match(ir,/sub .*i(8|32) /)
})
