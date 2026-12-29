#!/usr/bin/env node
import { createReadStream } from 'node:fs'
import { inspect, DecodeError, MAX_INPUT } from '../src/index.js'

const usage = 'Usage: jsfuck-decode [--json] [file|-]  (default: stdin)'
const args = process.argv.slice(2)
const json = args[0] === '--json'
if (json) args.shift()
async function read(stream) {
  let input = ''
  stream.setEncoding('utf8')
  for await (const chunk of stream) {
    if (input.length + chunk.length > MAX_INPUT) throw new DecodeError('LIMIT', 'Input too large')
    input += chunk
  }
  return input
}
if (args[0] === '--help' || args[0] === '-h') {
  console.log(usage)
} else if (args.length > 1 || (args[0]?.startsWith('-') && args[0] !== '-')) {
  console.error(usage)
  process.exitCode = 2
} else {
  try {
    const file = args[0]
    const value = inspect(await read(!file || file === '-' ? process.stdin : createReadStream(file)))
    if (json) console.log(JSON.stringify(value))
    else if (process.stdout.isTTY) console.log(JSON.stringify(value.text))
    else process.stdout.write(value.text)
  } catch (err) {
    console.error(err instanceof DecodeError ? err.code + ': ' + err.message : 'Could not read input')
    process.exitCode = 1
  }
}
