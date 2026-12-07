import { describe, expect, it } from 'vitest'
import { evaluateGrid } from './spreadsheetFormula'

const evaluateCell = (grid: string[][], row: number, col: number) =>
  evaluateGrid(grid)[row]![col]!

describe('evaluateGrid', () => {
  it('evaluates arithmetic with precedence', () => {
    expect(evaluateCell([['=1+2*3']], 0, 0)).toBe('7')
    expect(evaluateCell([['=(1+2)*3']], 0, 0)).toBe('9')
    expect(evaluateCell([['=2^3^2']], 0, 0)).toBe('512')
    expect(evaluateCell([['=-4+1']], 0, 0)).toBe('-3')
  })

  it('references other cells and formulas', () => {
    const grid = [
      ['2', '3', '=A1+B1'],
      ['=C1*2', '', '=A2+1'],
    ]

    expect(evaluateCell(grid, 0, 2)).toBe('5')
    expect(evaluateCell(grid, 1, 0)).toBe('10')
    expect(evaluateCell(grid, 1, 2)).toBe('11')
  })

  it('supports ranges and common functions', () => {
    const grid = [
      ['1', '2'],
      ['3', '4'],
      ['=SUM(A1:B2)', '=AVERAGE(A1:B2)'],
      ['=MIN(A1:B2)', '=MAX(A1:B2)'],
      ['=COUNT(A1:B2)', '=COUNTA(A1:B2)'],
    ]

    expect(evaluateCell(grid, 2, 0)).toBe('10')
    expect(evaluateCell(grid, 2, 1)).toBe('2.5')
    expect(evaluateCell(grid, 3, 0)).toBe('1')
    expect(evaluateCell(grid, 3, 1)).toBe('4')
    expect(evaluateCell(grid, 4, 0)).toBe('4')
    expect(evaluateCell(grid, 4, 1)).toBe('4')
  })

  it('supports ROUND and ABS', () => {
    expect(evaluateCell([['=ROUND(3.14159, 2)']], 0, 0)).toBe('3.14')
    expect(evaluateCell([['=ROUND(125, -1)']], 0, 0)).toBe('130')
    expect(evaluateCell([['=ABS(-7)']], 0, 0)).toBe('7')
  })

  it('supports comparisons and IF', () => {
    const grid = [
      ['10', '=IF(A1>5, "big", "small")'],
      ['2', '=IF(A2>5, "big", "small")'],
      ['=IF(A1=10, 1, 0)', '=A1<>2'],
    ]

    expect(evaluateCell(grid, 0, 1)).toBe('big')
    expect(evaluateCell(grid, 1, 1)).toBe('small')
    expect(evaluateCell(grid, 2, 0)).toBe('1')
    expect(evaluateCell(grid, 2, 1)).toBe('1')
  })

  it('treats blank cells as zero in arithmetic', () => {
    expect(evaluateCell([['', '=A1+5']], 0, 1)).toBe('5')
  })

  it('returns text references as text', () => {
    const grid = [['hello', '=A1'], ['#hashtag', '=A2']]

    expect(evaluateCell(grid, 0, 1)).toBe('hello')
    expect(evaluateCell(grid, 1, 1)).toBe('#hashtag')
  })

  it('reports errors', () => {
    expect(evaluateCell([['=1/0']], 0, 0)).toBe('#DIV/0!')
    expect(evaluateCell([['=UNKNOWN(1)']], 0, 0)).toBe('#NAME?')
    expect(evaluateCell([['=1+']], 0, 0)).toBe('#ERROR!')
    expect(evaluateCell([['="text"+1']], 0, 0)).toBe('#VALUE!')
  })

  it('propagates errors through ranges', () => {
    const grid = [['1', '=1/0'], ['=SUM(A1:B1)']]

    expect(evaluateCell(grid, 1, 0)).toBe('#DIV/0!')
  })

  it('detects circular references', () => {
    const grid = [['=B1', '=A1']]

    expect(evaluateCell(grid, 0, 0)).toBe('#CIRC!')
    expect(evaluateCell(grid, 0, 1)).toBe('#CIRC!')
  })

  it('returns blank for references outside the data', () => {
    expect(evaluateCell([['=Z99']], 0, 0)).toBe('')
  })
})
