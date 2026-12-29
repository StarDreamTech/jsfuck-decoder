import { inspect, DecodeError } from '../src/index.js'

const errors = {
  ALPHABET: '只能输入 []()!+ 以及空格、换行或制表符。',
  SYNTAX: '需要一条完整表达式，请检查括号和换行。',
  LIMIT: '表达式过长、过深或计算量超限。',
  UNSUPPORTED: '这段表达式超出了支持范围，已停止解析。'
}

self.onmessage = ({data}) => {
  try {
    self.postMessage(inspect(data))
  } catch (err) {
    const pos = err.offset === undefined ? '' : '（第 ' + (err.offset + 1) + ' 个字符）'
    const message = err instanceof DecodeError ? errors[err.code] + pos : '无法解析此表达式。'
    self.postMessage({error:message})
  }
}
