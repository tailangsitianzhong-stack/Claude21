import { describe, expect, it } from 'vitest'
import { equivalent } from './equivalent.ts'

describe('equivalent', () => {
  it('展開と因数分解は同値', () => {
    expect(equivalent('3x^2-3', '3(x-1)(x+1)')).toBe(true)
    expect(equivalent('x^2-4x+3', '(x-1)(x-3)')).toBe(true)
  })
  it('分数と小数、項の順序は同値', () => {
    expect(equivalent('\\frac{1}{2}x^2+x', 'x+0.5x^2')).toBe(true)
  })
  it('違う式は不一致', () => {
    expect(equivalent('x^2+1', 'x^2+2')).toBe(false)
    expect(equivalent('6x^2-10x+4', '6x^2-10x')).toBe(false)
    expect(equivalent('-x+3', 'x+3')).toBe(false)
  })
  it('定数・根号', () => {
    expect(equivalent('\\frac{\\sqrt{3}}{2}', '\\frac{3}{2\\sqrt{3}}')).toBe(true)
    expect(equivalent('2', '3')).toBe(false)
  })
  it('空や不正な入力は不正解', () => {
    expect(equivalent('', 'x')).toBe(false)
    expect(equivalent('x+', 'x')).toBe(false)
  })
})
