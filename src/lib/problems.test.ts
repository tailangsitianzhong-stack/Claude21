import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Problem } from '../types.ts'
import { checkAnswer } from './check.ts'
import { validateProblem } from './validate.ts'

const dir = join(import.meta.dirname, '../data/problems')
const files = readdirSync(dir).filter((f) => f.endsWith('.json'))

describe('問題データ', () => {
  it('問題が1件以上ある', () => expect(files.length).toBeGreaterThan(0))

  const ids = new Set<string>()
  for (const f of files) {
    it(`${f} が形式に合っている`, () => {
      const p = JSON.parse(readFileSync(join(dir, f), 'utf8')) as Problem
      expect(validateProblem(p)).toEqual([])
      expect(f).toBe(`${p.id}.json`)
      expect(ids.has(p.id)).toBe(false)
      ids.add(p.id)
    })
  }
})

describe('checkAnswer', () => {
  it('許容誤差内なら正解', () => {
    const a = { type: 'number', value: 2, tolerance: 0.01 } as const
    expect(checkAnswer(a, '2.0')).toBe(true)
    expect(checkAnswer(a, '2.5')).toBe(false)
    expect(checkAnswer(a, 'abc')).toBe(false)
  })
  it('全角マイナスも受け付ける', () => {
    expect(checkAnswer({ type: 'number', value: -1 }, '−1')).toBe(true)
  })
  it('数値以外は自己採点', () => {
    expect(checkAnswer({ type: 'expr', value: 'x' }, 'x')).toBeNull()
  })
})
