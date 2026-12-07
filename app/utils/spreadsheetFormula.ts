import { columnIndex, type SpreadsheetGrid } from './spreadsheetTable'

export type SpreadsheetValue = number | string

type Argument = SpreadsheetValue | SpreadsheetValue[]

type Token = { type: 'number', value: number }
  | { type: 'string', value: string }
  | { type: 'ref', value: string }
  | { type: 'ident', value: string }
  | { type: 'op', value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' }
  | { type: 'colon' }
  | { type: 'eof' }

const ERROR = {
  parse: '#ERROR!',
  value: '#VALUE!',
  div0: '#DIV/0!',
  ref: '#REF!',
  cycle: '#CIRC!',
  name: '#NAME?',
  num: '#NUM!',
} as const

class FormulaError extends Error {
  constructor(public readonly code: string) {
    super(code)
  }
}

const fail = (code: string): never => {
  throw new FormulaError(code)
}

const ERROR_VALUES = new Set<string>(Object.values(ERROR))

const isError = (value: unknown): value is string =>
  typeof value === 'string' && ERROR_VALUES.has(value)

const tokenize = (input: string): Token[] => {
  const tokens: Token[] = []
  let index = 0

  while (index < input.length) {
    const char = input[index]!

    if (/\s/.test(char)) {
      index += 1
      continue
    }

    if (/[0-9]/.test(char) || (char === '.' && /[0-9]/.test(input[index + 1] ?? ''))) {
      const match = /^\d*\.?\d+(?:[eE][+-]?\d+)?/.exec(input.slice(index))
      if (!match) throw new FormulaError(ERROR.parse)

      tokens.push({ type: 'number', value: Number(match[0]) })
      index += match[0].length
      continue
    }

    if (char === '"') {
      let value = ''
      index += 1

      while (index < input.length) {
        if (input[index] === '\\' && input[index + 1] !== undefined) {
          value += input[index + 1]
          index += 2
          continue
        }

        if (input[index] === '"') {
          index += 1
          break
        }

        value += input[index]
        index += 1
      }

      tokens.push({ type: 'string', value })
      continue
    }

    if (/[A-Za-z_]/.test(char)) {
      const match = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(input.slice(index))
      if (!match) throw new FormulaError(ERROR.parse)

      const word = match[0]
      index += word.length

      if (/^[A-Za-z]+[0-9]+$/.test(word)) {
        tokens.push({ type: 'ref', value: word.toUpperCase() })
      }
      else {
        tokens.push({ type: 'ident', value: word.toUpperCase() })
      }
      continue
    }

    if (char === '(') {
      tokens.push({ type: 'lparen' })
      index += 1
      continue
    }

    if (char === ')') {
      tokens.push({ type: 'rparen' })
      index += 1
      continue
    }

    if (char === ',') {
      tokens.push({ type: 'comma' })
      index += 1
      continue
    }

    if (char === ':') {
      tokens.push({ type: 'colon' })
      index += 1
      continue
    }

    if ('+-*/^'.includes(char)) {
      tokens.push({ type: 'op', value: char })
      index += 1
      continue
    }

    if (char === '<' || char === '>' || char === '=') {
      const next = input[index + 1]

      if (next === '=' || (char === '<' && next === '>')) {
        tokens.push({ type: 'op', value: char + next })
        index += 2
        continue
      }

      tokens.push({ type: 'op', value: char })
      index += 1
      continue
    }

    fail(ERROR.parse)
  }

  tokens.push({ type: 'eof' })
  return tokens
}

const parseReference = (reference: string) => {
  const match = /^([A-Z]+)(\d+)$/.exec(reference)
  if (!match) throw new FormulaError(ERROR.parse)

  return {
    row: Number(match[2]) - 1,
    col: columnIndex(match[1]!),
  }
}

const toNumber = (value: SpreadsheetValue): number => {
  if (typeof value === 'number') return value
  if (isError(value)) fail(value)

  const trimmed = value.trim()
  if (trimmed === '') return 0

  const parsed = Number(trimmed)
  if (Number.isNaN(parsed)) fail(ERROR.value)

  return parsed
}

const scalar = (value: Argument): SpreadsheetValue => {
  if (Array.isArray(value)) throw new FormulaError(ERROR.value)
  return value
}

const parseNumber = (value: Argument) => toNumber(scalar(value))

const asNumber = (value: SpreadsheetValue): number | null => {
  if (typeof value === 'number') return value

  const trimmed = value.trim()
  if (trimmed === '') return null

  const parsed = Number(trimmed)
  return Number.isNaN(parsed) ? null : parsed
}

const compareValues = (operator: string, left: SpreadsheetValue, right: SpreadsheetValue) => {
  if (isError(left)) fail(left)
  if (isError(right)) fail(right)

  const numeric = typeof left === 'number' || typeof right === 'number'
  const leftNumber = numeric ? asNumber(left) : null
  const rightNumber = numeric ? asNumber(right) : null
  const numericComparison = leftNumber !== null && rightNumber !== null

  if (operator === '=' || operator === '<>') {
    const equal = numericComparison
      ? leftNumber === rightNumber
      : String(left) === String(right)

    return (operator === '=' ? equal : !equal) ? 1 : 0
  }

  const order = numericComparison
    ? leftNumber! < rightNumber! ? -1 : leftNumber! > rightNumber! ? 1 : 0
    : String(left).localeCompare(String(right))

  switch (operator) {
    case '<':
      return order < 0 ? 1 : 0
    case '>':
      return order > 0 ? 1 : 0
    case '<=':
      return order <= 0 ? 1 : 0
    case '>=':
      return order >= 0 ? 1 : 0
    default:
      return fail(ERROR.parse)
  }
}

const flattenNumbers = (args: Argument[]) => {
  const numbers: number[] = []

  const add = (value: SpreadsheetValue) => {
    if (isError(value)) fail(value)

    if (typeof value === 'number') {
      numbers.push(value)
      return
    }

    if (value.trim() !== '') {
      const parsed = Number(value)
      if (!Number.isNaN(parsed)) numbers.push(parsed)
    }
  }

  for (const argument of args) {
    if (Array.isArray(argument)) argument.forEach(add)
    else add(argument)
  }

  return numbers
}

const countNonEmpty = (args: Argument[]) => {
  let count = 0

  const add = (value: SpreadsheetValue) => {
    if (typeof value === 'number') {
      count += 1
      return
    }

    if (value.trim() !== '') count += 1
  }

  for (const argument of args) {
    if (Array.isArray(argument)) argument.forEach(add)
    else add(argument)
  }

  return count
}

const callFunction = (name: string, args: Argument[]): SpreadsheetValue => {
  switch (name) {
    case 'SUM':
      return flattenNumbers(args).reduce((total, value) => total + value, 0)

    case 'AVERAGE': {
      const numbers = flattenNumbers(args)
      if (numbers.length === 0) return fail(ERROR.div0)

      return numbers.reduce((total, value) => total + value, 0) / numbers.length
    }

    case 'MIN': {
      const numbers = flattenNumbers(args)
      return numbers.length > 0 ? Math.min(...numbers) : 0
    }

    case 'MAX': {
      const numbers = flattenNumbers(args)
      return numbers.length > 0 ? Math.max(...numbers) : 0
    }

    case 'COUNT':
      return flattenNumbers(args).length

    case 'COUNTA':
      return countNonEmpty(args)

    case 'ABS':
      if (args.length < 1) fail(ERROR.value)
      return Math.abs(parseNumber(args[0]!))

    case 'ROUND': {
      if (args.length < 1) fail(ERROR.value)

      const value = parseNumber(args[0]!)
      const digits = args.length > 1 ? Math.trunc(parseNumber(args[1]!)) : 0
      const factor = 10 ** digits

      if (!Number.isFinite(factor) || factor === 0) fail(ERROR.num)

      return Math.round(value * factor) / factor
    }

    case 'IF': {
      if (args.length < 2) fail(ERROR.value)

      const condition = parseNumber(args[0]!)
      if (condition !== 0) return scalar(args[1]!)
      if (args.length > 2) return scalar(args[2]!)

      return 0
    }

    default:
      return fail(ERROR.name)
  }
}

type CellReader = (row: number, col: number) => SpreadsheetValue

class FormulaParser {
  private index = 0

  constructor(private tokens: Token[], private read: CellReader) {}

  parse(): Argument {
    const value = this.parseComparison()
    if (this.peek().type !== 'eof') fail(ERROR.parse)

    return value
  }

  private peek(): Token {
    return this.tokens[this.index]!
  }

  private next(): Token {
    const token = this.tokens[this.index]!
    this.index += 1
    return token
  }

  private matchOperator(...operators: string[]) {
    const token = this.peek()
    if (token.type !== 'op' || !operators.includes(token.value)) return null

    this.index += 1
    return token.value
  }

  private expectRef(): Extract<Token, { type: 'ref' }> {
    const token = this.next()
    if (token.type !== 'ref') throw new FormulaError(ERROR.parse)

    return token
  }

  private parseComparison(): Argument {
    let left = this.parseAdditive()
    const operator = this.matchOperator('=', '<>', '<', '>', '<=', '>=')

    if (operator) {
      const right = this.parseAdditive()
      left = compareValues(operator, scalar(left), scalar(right))
    }

    return left
  }

  private parseAdditive(): Argument {
    let left = this.parseTerm()

    for (let operator = this.matchOperator('+', '-'); operator; operator = this.matchOperator('+', '-')) {
      const right = this.parseTerm()
      left = operator === '+'
        ? parseNumber(left) + parseNumber(right)
        : parseNumber(left) - parseNumber(right)
    }

    return left
  }

  private parseTerm(): Argument {
    let left = this.parsePower()

    for (let operator = this.matchOperator('*', '/'); operator; operator = this.matchOperator('*', '/')) {
      const right = this.parsePower()

      if (operator === '*') left = parseNumber(left) * parseNumber(right)
      else {
        const divisor = parseNumber(right)
        if (divisor === 0) fail(ERROR.div0)
        left = parseNumber(left) / divisor
      }
    }

    return left
  }

  private parsePower(): Argument {
    const base = this.parseUnary()
    const operator = this.matchOperator('^')

    if (operator) {
      const exponent = this.parsePower()
      return parseNumber(base) ** parseNumber(exponent)
    }

    return base
  }

  private parseUnary(): Argument {
    const operator = this.matchOperator('+', '-')

    if (operator === '-') return -parseNumber(this.parseUnary())
    if (operator === '+') return parseNumber(this.parseUnary())

    return this.parsePrimary()
  }

  private parsePrimary(): Argument {
    const token = this.peek()

    switch (token.type) {
      case 'number':
      case 'string':
        this.next()
        return token.value

      case 'ref': {
        this.next()
        const start = parseReference(token.value)

        if (this.peek().type !== 'colon') {
          return this.read(start.row, start.col)
        }

        this.next()
        const end = parseReference(this.expectRef().value)

        return this.readRange(start, end)
      }

      case 'ident': {
        this.next()
        if (this.peek().type !== 'lparen') fail(ERROR.parse)
        this.next()

        return callFunction(token.value, this.parseArguments())
      }

      case 'lparen': {
        this.next()
        const value = this.parseComparison()
        if (this.peek().type !== 'rparen') fail(ERROR.parse)
        this.next()
        return value
      }

      default:
        return fail(ERROR.parse)
    }
  }

  private parseArguments(): Argument[] {
    const args: Argument[] = []

    if (this.peek().type === 'rparen') {
      this.next()
      return args
    }

    while (true) {
      args.push(this.parseComparison())
      if (this.peek().type === 'comma') {
        this.next()
        continue
      }

      if (this.peek().type === 'rparen') {
        this.next()
        return args
      }

      fail(ERROR.parse)
    }
  }

  private readRange(start: { row: number, col: number }, end: { row: number, col: number }) {
    const rows = [Math.min(start.row, end.row), Math.max(start.row, end.row)]
    const cols = [Math.min(start.col, end.col), Math.max(start.col, end.col)]
    const count = (rows[1]! - rows[0]! + 1) * (cols[1]! - cols[0]! + 1)

    if (count > 10000) fail(ERROR.ref)

    const values: SpreadsheetValue[] = []

    for (let row = rows[0]!; row <= rows[1]!; row += 1) {
      for (let col = cols[0]!; col <= cols[1]!; col += 1) {
        values.push(this.read(row, col))
      }
    }

    return values
  }
}

const formatNumber = (value: number) => {
  if (!Number.isFinite(value)) return ERROR.num
  if (Number.isInteger(value)) return String(value)

  return String(Number(value.toFixed(10)))
}

const formatValue = (value: SpreadsheetValue) =>
  typeof value === 'number' ? formatNumber(value) : value

/**
 * Evaluate every formula in a grid, returning the values shown in cells.
 * Formula results are cached, and circular references resolve to #CIRC!.
 */
export const evaluateGrid = (grid: SpreadsheetGrid): SpreadsheetGrid => {
  const cache = new Map<string, SpreadsheetValue>()
  const visiting = new Set<string>()

  const read = (row: number, col: number): SpreadsheetValue => {
    if (row < 0 || col < 0) fail(ERROR.ref)

    const raw = grid[row]?.[col] ?? ''
    if (!raw.startsWith('=')) return raw

    const key = `${row}:${col}`
    if (cache.has(key)) return cache.get(key)!

    if (visiting.has(key)) fail(ERROR.cycle)

    visiting.add(key)

    try {
      const parser = new FormulaParser(tokenize(raw.slice(1)), read)
      const value = parser.parse()
      const result = Array.isArray(value) ? fail(ERROR.value) : value

      cache.set(key, result)
      return result
    }
    catch (error) {
      const code = error instanceof FormulaError ? error.code : ERROR.parse
      cache.set(key, code)
      return code
    }
    finally {
      visiting.delete(key)
    }
  }

  return grid.map((row, rowIndex) =>
    row.map((raw, colIndex) =>
      raw.startsWith('=') ? formatValue(read(rowIndex, colIndex)) : raw,
    ),
  )
}
