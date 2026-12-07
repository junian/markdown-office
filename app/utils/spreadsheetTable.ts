export type SpreadsheetGrid = string[][]

export const DEFAULT_SPREADSHEET_ROWS = 8
export const DEFAULT_SPREADSHEET_COLS = 6

export const createEmptyGrid = (
  rows = DEFAULT_SPREADSHEET_ROWS,
  cols = DEFAULT_SPREADSHEET_COLS,
): SpreadsheetGrid =>
  Array.from(
    { length: Math.max(1, rows) },
    () => Array.from({ length: Math.max(1, cols) }, () => ''),
  )

export const columnLabel = (index: number): string => {
  let value = index + 1
  let label = ''

  while (value > 0) {
    const remainder = (value - 1) % 26
    label = String.fromCharCode(65 + remainder) + label
    value = Math.floor((value - 1) / 26)
  }

  return label
}

export const columnIndex = (label: string): number => {
  let value = 0

  for (const char of label.toUpperCase()) {
    value = value * 26 + (char.charCodeAt(0) - 64)
  }

  return value - 1
}

export const cellLabel = (row: number, col: number): string =>
  `${columnLabel(col)}${row + 1}`

const decodeCell = (value: string) => {
  let result = ''
  let index = 0

  while (index < value.length) {
    const char = value[index]!

    if (char === '\\' && (value[index + 1] === '|' || value[index + 1] === '\\')) {
      result += value[index + 1]
      index += 2
      continue
    }

    result += char
    index += 1
  }

  return result
    .trim()
    .replace(/<br\s*\/?>/gi, '\n')
}

const encodeCell = (value: string) =>
  value
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, '<br>')
    .replace(/\r/g, '')

const splitRow = (line: string): string[] => {
  let content = line.trim()

  if (content.startsWith('|')) content = content.slice(1)
  if (content.endsWith('|')) {
    const before = content.slice(0, -1)
    let slashes = 0

    for (let i = before.length - 1; i >= 0 && before[i] === '\\'; i -= 1) slashes += 1

    if (slashes % 2 === 0) content = before
  }

  const cells: string[] = []
  let current = ''
  let escaped = false

  for (const char of content) {
    if (escaped) {
      current += char
      escaped = false
      continue
    }

    if (char === '\\') {
      current += char
      escaped = true
      continue
    }

    if (char === '|') {
      cells.push(current)
      current = ''
      continue
    }

    current += char
  }

  cells.push(current)

  return cells.map(decodeCell)
}

const looksLikeTableLine = (line: string) => line.trim().includes('|')

const isSeparatorRow = (cells: string[]) =>
  cells.length > 0 && cells.every(cell => /^:?-{3,}:?$/.test(cell.trim()))

export const parseMarkdownTable = (markdown: string): SpreadsheetGrid | null => {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')

  for (let start = 0; start < lines.length - 1; start += 1) {
    const headerLine = lines[start]!
    const separatorLine = lines[start + 1]!

    if (!looksLikeTableLine(headerLine) || !looksLikeTableLine(separatorLine)) continue

    const header = splitRow(headerLine)
    const separator = splitRow(separatorLine)

    if (!isSeparatorRow(separator)) continue

    const rows: SpreadsheetGrid = [header]

    for (let index = start + 2; index < lines.length; index += 1) {
      const line = lines[index]!

      if (line.trim() === '' || !looksLikeTableLine(line)) break

      rows.push(splitRow(line))
    }

    const columns = Math.max(1, ...rows.map(row => row.length))

    return rows.map((row) => {
      const next = row.slice(0, columns)
      while (next.length < columns) next.push('')
      return next
    })
  }

  return null
}

/**
 * Serialize a grid to a GitHub-flavored Markdown table. The first row is the
 * table header, matching how markdown tables are defined.
 */
export const serializeMarkdownTable = (grid: SpreadsheetGrid): string => {
  const rows = grid.length > 0 ? grid : [['']]
  const columns = Math.max(1, ...rows.map(row => row.length))
  const cell = (row: string[], index: number) => encodeCell(row[index] ?? '')

  const lines = [
    `| ${Array.from({ length: columns }, (_, index) => cell(rows[0]!, index)).join(' | ')} |`,
    `| ${Array.from({ length: columns }, () => '---').join(' | ')} |`,
  ]

  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index]!
    lines.push(`| ${Array.from({ length: columns }, (_, column) => cell(row, column)).join(' | ')} |`)
  }

  return lines.join('\n')
}

export const countFormulas = (grid: SpreadsheetGrid) =>
  grid.reduce(
    (total, row) => total + row.filter(cell => cell.startsWith('=')).length,
    0,
  )
