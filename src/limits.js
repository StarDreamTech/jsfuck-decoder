export class DecodeError extends Error {
  constructor(code, message, offset) {
    super(message + (offset === undefined ? '' : ' at offset ' + offset))
    this.name = 'DecodeError'
    this.code = code
    this.offset = offset
  }
}

export function problem(code, message, offset) {
  throw new DecodeError(code, message, offset)
}
