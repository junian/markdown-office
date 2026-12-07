import { describe, expect, it } from 'vitest'
import {
  cellLabel,
  columnIndex,
  columnLabel,
  countFormulas,
  createEmptyGrid,
  parseMarkdownTable,
  serializeMarkdownTable,
} from './spreadsheetTable'

describe('column labels', () => {
  it('converts indexes to Excel labels', () => {
    expect(columnLabel(0)).toBe('A')
    expect(columnLabel(25)).toBe('Z')
    expect(columnLabel(26)).toBe('AA')
    expect(columnLabel(51)).toBe('AZ')
    expect(columnLabel(52)).toBe('BA')
  })

  it('converts Excel labels back to indexes', () => {
    expect(columnIndex('A')).toBe(0)
    expect(columnIndex('Z')).toBe(25)
    expect(columnIndex('AA')).toBe(26)
    expect(columnIndex('ba')).toBe(52)
  })

  it('formats cell references', () => {
    expect(cellLabel(0, 0)).toBe('A1')
    expect(cellLabel(9, 27)).toBe('AB10')
  })
})

describe('parseMarkdownTable', () => {
  it('parses a table with header and body', () => {
    const table = ['| Name | Qty |', '| --- | --- |', '| Apples | 4 |', '| Pears | 2 |'].join('\n')

    expect(parseMarkdownTable(table)).toEqual([
      ['Name', 'Qty'],
      ['Apples', '4'],
      ['Pears', '2'],
    ])
  })

  it('accepts alignment separators', () => {
    const table = ['| A | B | C |', '| :--- | :---: | ---: |', '| 1 | 2 | 3 |'].join('\n')

    expect(parseMarkdownTable(table)).toEqual([
      ['A', 'B', 'C'],
      ['1', '2', '3'],
    ])
  })

  it('accepts rows without outer pipes', () => {
    const table = ['A | B', '--- | ---', '1 | 2'].join('\n')

    expect(parseMarkdownTable(table)).toEqual([
      ['A', 'B'],
      ['1', '2'],
    ])
  })

  it('ignores surrounding prose', () => {
    const markdown = ['# Budget', '', '| A | B |', '| --- | --- |', '| 1 | 2 |', '', 'Done'].join('\n')

    expect(parseMarkdownTable(markdown)).toEqual([
      ['A', 'B'],
      ['1', '2'],
    ])
  })

  it('returns null when there is no table', () => {
    expect(parseMarkdownTable('# Just a document')).toBeNull()
    expect(parseMarkdownTable('')).toBeNull()
  })
})

describe('serializeMarkdownTable', () => {
  it('round-trips pipes, backslashes, and line breaks', () => {
    const grid = [
      ['Name', 'Note'],
      ['a|b', 'first\\second'],
      ['multi', 'line1\nline2'],
    ]
    const markdown = serializeMarkdownTable(grid)

    expect(markdown).toContain('a\\|b')
    expect(markdown).toContain('first\\\\second')
    expect(parseMarkdownTable(markdown)).toEqual(grid)
  })

  it('serializes empty cells', () => {
    expect(serializeMarkdownTable([['', '']])).toBe('|  |  |\n| --- | --- |')
  })

  it('round-trips a default grid', () => {
    const grid = createEmptyGrid(4, 3)

    expect(parseMarkdownTable(serializeMarkdownTable(grid))).toEqual(grid)
  })

  it('keeps all rows the same width', () => {
    const markdown = serializeMarkdownTable([['A'], ['1', '2']])

    expect(parseMarkdownTable(markdown)?.[1]).toEqual(['1', '2'])
  })
})

describe('grid helpers', () => {
  it('counts formulas', () => {
    expect(countFormulas([['=A1', '2'], ['=SUM(A1:B2)', '']])).toBe(2)
  })
})
