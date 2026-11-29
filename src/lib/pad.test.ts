import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { EXAM_CHOICES } from './labels.ts'
import { addPoint, clearPad, examPadKey, loadPad, MAX_PAGES, savePad, type Pages } from './pad.ts'

function fakeStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

describe('計算用紙の保存', () => {
  beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()))
  afterEach(() => vi.unstubAllGlobals())

  const pages: Pages = [
    [{ tool: 'pen', color: 'ink', w: 2, pts: [0.1, 0.2, 0.3, 0.4] }],
    [{ tool: 'eraser', color: 'red', w: 4, pts: [0.5, 0.5] }],
  ]

  it('保存して読み戻せる', () => {
    savePad('a', pages)
    expect(loadPad('a')).toEqual(pages)
  })

  it('未保存は空の1ページ', () => {
    expect(loadPad('none')).toEqual([[]])
  })

  it('壊れたデータは空の1ページにする', () => {
    localStorage.setItem('nyushi.pad.bad', '{not json')
    expect(loadPad('bad')).toEqual([[]])
    localStorage.setItem('nyushi.pad.bad2', JSON.stringify([[{ tool: 'pen', color: 'ink', w: 2, pts: [1] }, { tool: 'x' }]]))
    expect(loadPad('bad2')).toEqual([[]])
  })

  it('すべて消した状態は保存データも消す', () => {
    savePad('b', pages)
    savePad('b', [[], []])
    expect(localStorage.getItem('nyushi.pad.b')).toBeNull()
  })

  it('ページ数の上限を超えたぶんは読み込まない', () => {
    const many = Array.from({ length: MAX_PAGES + 5 }, () => pages[0])
    savePad('c', many)
    expect(loadPad('c')).toHaveLength(MAX_PAGES)
  })

  it('clearPad で消える', () => {
    savePad('d', pages)
    clearPad('d')
    expect(loadPad('d')).toEqual([[]])
  })

  it('演習ごとに別の用紙キーになる', () => {
    expect(examPadKey('s', 1)).not.toBe(examPadKey('s', 2))
  })
})

describe('addPoint', () => {
  it('近すぎる点は追加しない', () => {
    const pts: number[] = []
    expect(addPoint(pts, 0.1, 0.1)).toBe(true)
    expect(addPoint(pts, 0.1001, 0.1001)).toBe(false)
    expect(addPoint(pts, 0.2, 0.2)).toBe(true)
    expect(pts).toEqual([0.1, 0.1, 0.2, 0.2])
  })
})

describe('単元別に出す試験区分', () => {
  it('共通テストは単元別の選択肢に出さない（共通テスト演習に一本化）', () => {
    expect(EXAM_CHOICES).not.toContain('kyotsu' as never)
    expect(EXAM_CHOICES).toEqual(['national', 'private'])
  })

  it('単元別の問題はすべて国公立・私立・大学別のいずれか（共テ形式の単元別問題は持たない）', () => {
    const dir = join(import.meta.dirname, '../data/problems')
    const all = readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as { exam: string })
    expect(all.length).toBeGreaterThan(0)
    expect(all.every((p) => ['national', 'private', 'univ'].includes(p.exam))).toBe(true)
  })
})
