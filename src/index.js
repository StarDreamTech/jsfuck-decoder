import { parse } from 'acorn'
import { createModel } from './model.js'
import { DecodeError, problem } from './limits.js'

export { DecodeError }
export const MAX_INPUT = 1_000_000

function tree(input) {
  if (typeof input !== 'string') throw new TypeError('Expected JSFuck text')
  if (input.length > MAX_INPUT) problem('LIMIT', 'Input exceeds 1,000,000 characters')
  const bad = input.search(/[^!+()[\] \t\r\n]/u)
  if (bad !== -1) problem('ALPHABET', 'Expected only []()!+ and spacing', bad)
  let depth = 0
  for (let i = 0; i < input.length; i++) {
    const c = input[i]
    if (c === '(' || c === '[') depth++
    if (c === ')' || c === ']') depth--
    if (depth > 150) problem('LIMIT', 'Too many nested brackets', i)
  }
  let program
  try {
    program = parse(input, { ecmaVersion: 2022, sourceType: 'script' })
  } catch (err) {
    if (err instanceof RangeError || err.message.startsWith('Not enough stack space')) problem('LIMIT', 'Expression nesting limit')
    problem('SYNTAX', 'Malformed expression', err.pos)
  }
  if (program.body.length !== 1 || program.body[0].type !== 'ExpressionStatement') {
    problem('SYNTAX', 'Expected exactly one expression')
  }
  return program.body[0].expression
}

// Iterate rather than recurse: long runs of + produce very deep left branches.
function children(n) {
  switch (n.type) {
    case 'ArrayExpression':
      if (n.elements.length <= 1) return n.elements
      break
    case 'UnaryExpression':
      if (n.operator === '+' || n.operator === '!') return [n.argument]
      break
    case 'BinaryExpression':
      if (n.operator === '+') return [n.left, n.right]
      break
    case 'MemberExpression':
      if (n.computed) return [n.object, n.property]
      break
    case 'CallExpression':
      if (n.arguments.length <= 1) return [n.callee, ...n.arguments]
      break
  }
  problem('UNSUPPORTED', 'Unsupported AST node ' + n.type, n.start)
}

/** Resolve a single JSFuck expression to text. Recovered code stays text. */
export function inspect(input) {
  const root = tree(input)
  const model = createModel()
  const work = [{node:root}]
  const values = []
  let nodes = 0
  while (work.length) {
    const {node, count} = work.pop()
    if (count === undefined) {
      if (++nodes > 450_000) problem('LIMIT', 'Too many AST nodes', node.start)
      const kids = children(node)
      work.push({node, count:kids.length})
      for (let i = kids.length - 1; i >= 0; i--) work.push({node:kids[i]})
    } else {
      const args = values.splice(values.length - count, count)
      values.push(model.reduce(node, args, node === root))
    }
  }
  return model.result(values[0], nodes)
}

export function decode(input) {
  return inspect(input).text
}
