import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamSet, Problem } from '../types.ts'
import { validateProblem, validateSet } from './validate.ts'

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

const setDir = join(import.meta.dirname, '../data/sets')
const setFiles = readdirSync(setDir).filter((f) => f.endsWith('.json'))

describe('大問セットのデータ', () => {
  it('セットが1件以上ある', () => expect(setFiles.length).toBeGreaterThan(0))
  for (const f of setFiles) {
    it(`${f} が形式に合っている`, () => {
      const s = JSON.parse(readFileSync(join(setDir, f), 'utf8')) as ExamSet
      expect(validateSet(s)).toEqual([])
      expect(f).toBe(`${s.id}.json`)
    })
  }
  it('配点の不一致・空欄ラベルの重複を検出できる', () => {
    const s = JSON.parse(readFileSync(join(setDir, setFiles[0]), 'utf8')) as ExamSet
    expect(validateSet({ ...s, totalPoints: s.totalPoints + 1 }).join()).toContain('totalPoints')
    const dup = structuredClone(s)
    const marks = dup.parts.filter((p) => p.answer.type === 'mark')
    if (marks.length >= 2 && marks[0].answer.type === 'mark' && marks[1].answer.type === 'mark') {
      marks[1].answer.blanks[0].label = marks[0].answer.blanks[0].label
      expect(validateSet(dup).join()).toContain('重複')
    }
  })
})
