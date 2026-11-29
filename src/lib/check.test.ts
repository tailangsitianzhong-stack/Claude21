import { describe, expect, it } from 'vitest'
import type { Answer } from '../types.ts'
import { checkAnswer, parseNumber } from './check.ts'

describe('parseNumber', () => {
  it('整数・小数・分数・全角・マイナス', () => {
    expect(parseNumber('12')).toBe(12)
    expect(parseNumber('-1.5')).toBe(-1.5)
    expect(parseNumber('−3/4')).toBe(-0.75)
    expect(parseNumber('１２')).toBe(12)
    expect(parseNumber(' 2 ')).toBe(2)
  })
  it('読めない入力は NaN', () => {
    expect(parseNumber('')).toBeNaN()
    expect(parseNumber('abc')).toBeNaN()
    expect(parseNumber('1/')).toBeNaN()
  })
})

describe('checkAnswer', () => {
  it('number: 許容誤差内なら正解', async () => {
    const a: Answer = { type: 'number', value: 2, tolerance: 0.01 }
    expect((await checkAnswer(a, '2.0')).correct).toBe(true)
    expect((await checkAnswer(a, '2.5')).correct).toBe(false)
    expect((await checkAnswer(a, 'abc')).correct).toBe(false)
  })
  it('number: 分数で答えられる', async () => {
    expect((await checkAnswer({ type: 'number', value: 0.5 }, '1/2')).correct).toBe(true)
  })
  it('expr: 同値なら形が違っても正解', async () => {
    const a: Answer = { type: 'expr', value: '3x^2-3' }
    expect((await checkAnswer(a, '3(x-1)(x+1)')).correct).toBe(true)
    expect((await checkAnswer(a, '3x^2+3')).correct).toBe(false)
  })
  it('choice', async () => {
    const a: Answer = { type: 'choice', value: 'B', choices: ['A', 'B'] }
    expect((await checkAnswer(a, 'B')).correct).toBe(true)
    expect((await checkAnswer(a, 'A')).correct).toBe(false)
  })
  it('mark: 空欄ごとに判定する', async () => {
    const a: Answer = { type: 'mark', blanks: [{ label: 'ア', value: '3' }, { label: 'イウ', value: '12' }] }
    const r = await checkAnswer(a, { ア: '3', イウ: '13' })
    expect(r.correct).toBe(false)
    expect(r.blanks).toEqual({ ア: true, イウ: false })
    expect((await checkAnswer(a, { ア: '３', イウ: '12' })).correct).toBe(true)
  })
})
