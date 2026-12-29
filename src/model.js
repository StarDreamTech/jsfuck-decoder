import { tokenizer } from 'acorn'
import { problem } from './limits.js'

// All non-primitives are records in this data model. No lookup of a supplied
// name on a real JS object, no native function becomes a decoded value.
const fn = (name, receiver) => ({tag:'fn', name, receiver})
const opaque = (name, text) => ({tag:'opaque', name, text})
const array = items => ({tag:'array', items})
const source = (text, wrapper) => ({tag:'source', text, wrapper})
const isArray = x => x?.tag === 'array'
const MAX_VALUE = 262144
const MAX_ITEMS = 8192

// The 0.5 encoder wraps escaped Unicode/octal data in return"...". Ask the
// lexer for one string only. Never parse this as a program or execute a body.
function quoted(body) {
  if (!body.startsWith('return"') || !/\\(?:[0-7]|u[0-9a-f]{4})/.test(body)) return
  try {
    const tokens = tokenizer(body.slice(6), {ecmaVersion:2022})
    const first = tokens.getToken()
    if (first.type.label === 'string' && first.end === body.length - 6) return first.value
  } catch {
    // A malformed or different function body is not an encoder literal.
  }
}

function legacyEscape(s) {
  return s.replace(/[^A-Za-z0-9@*_+./-]/g, c => {
    const n = c.charCodeAt(0)
    return (n < 256 ? '%' : '%u') + n.toString(16).toUpperCase().padStart(n < 256 ? 2 : 4, '0')
  })
}

function constructorName(x) {
  if (isArray(x)) return 'Array'
  if (x?.tag === 'fn' || x?.tag === 'body') return 'Function'
  if (x?.tag === 'opaque') return x.name
  if (typeof x === 'number') return 'Number'
  if (typeof x === 'boolean') return 'Boolean'
  if (typeof x === 'string') return 'String'
}

export function createModel() {
  let offset = 0
  let literalBody
  let fuel = 32000000
  const unsupported = detail => problem('UNSUPPORTED', detail, offset)
  const limit = () => problem('LIMIT', 'Intermediate value or work limit exceeded', offset)
  function spend(size) {
    fuel -= size
    if (size > MAX_VALUE || fuel < 0) limit()
  }
  function join(items, sep) {
    if (items.length > MAX_ITEMS) limit()
    let size = Math.max(0, items.length - 1) * sep.length
    if (size > MAX_VALUE) limit()
    const strings = items.map(item => {
      const value = item === undefined ? '' : text(item)
      size += value.length
      if (size > MAX_VALUE) limit()
      return value
    })
    spend(size)
    return strings.join(sep)
  }
  function primitive(value) {
    if (isArray(value)) return join(value.items, ',')
    if (value?.tag === 'fn') return 'function ' + value.name + '() { [native code] }'
    if (value?.tag === 'opaque') return value.text
    if (value?.tag) unsupported('Unexpected nested code')
    return value
  }
  function text(x) {
    return String(primitive(x))
  }
  function read(receiver, key) {
    if (receiver === undefined) unsupported('Cannot read properties of undefined')
    if (key === 'constructor') {
      const name = constructorName(receiver)
      if (name) return fn(name, receiver)
    }
    const str = typeof receiver === 'string'
    if (str || isArray(receiver)) {
      const items = str ? receiver : receiver.items
      if (key === 'length') return items.length
      if (/^(0|[1-9]\d*)$/.test(key)) return +key < items.length ? items[+key] : undefined
      if (key === '') return undefined
      if (key === 'at') return fn('at', receiver)
    }
    if (isArray(receiver) && ['filter','flat','fill','entries','concat','join','find','map','sort'].includes(key)) {
      return fn(key, receiver)
    }
    if (str && ['fontcolor','italics','split'].includes(key)) return fn(key, receiver)
    if (typeof receiver === 'number' && key === 'toString') return fn(key, receiver)
    if (receiver?.tag === 'fn') {
      if (key === 'name') return receiver.name
      if (receiver.name === 'String' && key === 'fromCharCode') return fn('fromCharCode')
    }
    unsupported('Unmodelled property')
  }

  function bodyValue({body, fromAt}, root) {
    const literal = fromAt ? quoted(body) : undefined
    if (literal !== undefined) {
      // A 0.5 literal and a wrapped return statement can be byte-for-byte identical.
      if (root) literalBody = body
      return literal
    }
    // The outer invocation is a boundary: return its body verbatim.
    if (root) return source(body, 'Function')
    switch (body) {
      case 'return escape': return fn('escape')
      case 'return unescape': return fn('unescape')
      case 'return eval': return fn('eval')
      case 'return Date': return fn('Date')
      case 'return this': return opaque('Window','[object Window]')
      case 'return/0/': return opaque('RegExp','/0/')
      case 'return/false/': return opaque('RegExp','/false/')
      case 'return new Date(200000000)': return opaque('Date','Sat Jan 03 1970 07:33:20 GMT+0000')
      case 'return new Date(24000000000)': return opaque('Date','Mon Oct 05 1970 18:40:00 GMT+0000')
      default: unsupported('Unknown nested function body')
    }
  }

  function call(callee, args, root) {
    if (callee?.tag === 'body' && !args.length) return bodyValue(callee, root)
    if (callee?.tag !== 'fn') unsupported('Unknown call target')
    const {name, receiver} = callee
    const [x] = args
    switch (name) {
      case 'Function': return {tag:'body', body:args.length ? text(x) : '', fromAt:receiver?.name === 'at'}
      case 'eval':
        if (root && typeof x === 'string') return source(x, 'eval')
        break
      case 'entries': return opaque('Iterator','[object Array Iterator]')
      case 'Date':
        // Only the stable "GMT" positions are needed by classic encoders.
        return opaque('Date','Thu Jan 01 1970 00:00:00 GMT+0000')
      case 'RegExp':
        if (!args.length || x === undefined || x === '') return opaque('RegExp','/(?:)/')
        if (x === '/') return opaque('RegExp','/\\//')
        break
      case 'escape': return legacyEscape(text(x))
      case 'unescape': return text(x).replace(/%(?:u[\da-fA-F]{4}|[\da-fA-F]{2})/g,
        code => String.fromCharCode(parseInt(code.slice(code[1] === 'u' ? 2 : 1), 16)))
      case 'fromCharCode': return args.length ? String.fromCharCode(+primitive(x)) : ''
      case 'italics': return '<i>' + receiver + '</i>'
      case 'fontcolor': return '<font color="' + text(x).replace(/"/g,'&quot;') + '">' + receiver + '</font>'
      case 'concat': {
        const items = isArray(x) ? x.items : args
        if (receiver.items.length + items.length > MAX_ITEMS) limit()
        return array(receiver.items.concat(items))
      }
      case 'at': {
        const index = Math.trunc(+primitive(x)) || 0
        return isArray(receiver) ? receiver.items.at(index) : receiver.at(index)
      }
      case 'split': {
        const items = receiver.split(x === undefined ? undefined : text(x), MAX_ITEMS + 1)
        if (items.length > MAX_ITEMS) limit()
        return array(items)
      }
      case 'join': return join(receiver.items, x === undefined ? ',' : text(x))
      case 'toString': {
        const base = x === undefined ? 10 : Math.trunc(+primitive(x))
        if (base >= 2 && base <= 36) return receiver.toString(base)
        break
      }
    }
    unsupported('Unsupported call or arguments')
  }

  function reduce(node, args, root) {
    offset = node.start
    const [x,y] = args
    let value
    switch (node.type) {
      case 'ArrayExpression': value = array(args); break
      case 'MemberExpression': value = read(x, text(y)); break
      case 'UnaryExpression': value = node.operator === '!' ? !x : +primitive(x); break
      case 'BinaryExpression': value = primitive(x) + primitive(y); break
      case 'CallExpression': value = call(x, args.slice(1), root); break
      default: unsupported('Unsupported expression')
    }
    if (typeof value === 'string') spend(value.length)
    return value
  }
  function result(value, nodes) {
    if (literalBody !== undefined) return {kind:'string', text:value, wrapper:null, nodes, literalBody}
    if (value?.tag === 'source') return {kind:'source', text:value.text, wrapper:value.wrapper, nodes}
    if (value?.tag === 'body') return {kind:'source', text:value.body, wrapper:'Function', nodes}
    if (value?.tag && !isArray(value)) unsupported('Expression did not produce a supported value')
    return {kind:isArray(value) ? 'array' : typeof value, text:text(value), wrapper:null, nodes}
  }
  return {reduce, result}
}
