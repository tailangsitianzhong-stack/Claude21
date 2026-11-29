import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ExamSet, Problem } from '../types.ts'
import { loadReview, parsePartNavKey, partNavKey, recordParts, recordResult, resolveItems, summarizeGoals, weakByGoal, weakCount } from './review.ts'

function fakeStorage() {
  const m = new Map<string, string>()
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  }
}

const problems = [
  { id: 'p1', title: '導関数', goal: '微分', subject: 'math', skillType: 'technique' },
  { id: 'p2', title: '接線', goal: '接線', subject: 'math', skillType: 'technique' },
] as Problem[]
const sets = [
  { id: 's1', title: '数学 大問', subject: 'math', parts: [{ id: 'a', label: '(1)', goal: '微分', skillType: 'technique' }, { id: 'b', label: '(2)', goal: '極値', skillType: 'knowledge' }] },
] as unknown as ExamSet[]

describe('復習の記録', () => {
  beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()))
  afterEach(() => vi.unstubAllGlobals())

  it('間違えると要復習、あとで正解すると克服', () => {
    recordResult({ kind: 'problem', id: 'p1' }, false, 1000)
    let items = resolveItems(loadReview(), problems, sets)
    expect(items).toHaveLength(1)
    expect(items[0].lastOk).toBe(false)
    expect(weakCount(items)).toBe(1)

    recordResult({ kind: 'problem', id: 'p1' }, true, 2000)
    items = resolveItems(loadReview(), problems, sets)
    expect(items[0].lastOk).toBe(true)
    expect(items[0].tries).toBe(2)
    expect(items[0].correct).toBe(1)
    expect(weakCount(items)).toBe(0)
  })

  it('また間違えたら、克服済みでも要復習に戻る', () => {
    recordResult({ kind: 'problem', id: 'p1' }, true, 1)
    recordResult({ kind: 'problem', id: 'p1' }, false, 2)
    expect(resolveItems(loadReview(), problems, sets)[0].lastOk).toBe(false)
  })

  it('共テ演習は小問ごとに記録し、満点でない小問は要復習（部分点も要復習）', () => {
    recordParts('s1', { a: { earned: 3, possible: 3 }, b: { earned: 2, possible: 6 } }, 5)
    const items = resolveItems(loadReview(), problems, sets)
    const a = items.find((i) => i.key === 's:s1:a')!
    const b = items.find((i) => i.key === 's:s1:b')!
    expect(a.lastOk).toBe(true)
    expect(b.lastOk).toBe(false)
    expect(b.title).toBe('数学 大問 (2)')
    expect(b.source).toBe('共テ演習')
    expect(b.goal).toBe('極値')
  })

  it('削除された問題の記録は無視する', () => {
    recordResult({ kind: 'problem', id: 'deleted' }, false)
    recordResult({ kind: 'part', setId: 'gone', partId: 'x' }, false)
    recordResult({ kind: 'part', setId: 's1', partId: 'nope' }, false)
    expect(resolveItems(loadReview(), problems, sets)).toEqual([])
  })

  it('履歴は直近20回までを残す', () => {
    for (let i = 0; i < 30; i++) recordResult({ kind: 'problem', id: 'p1' }, i % 2 === 0, i)
    expect(resolveItems(loadReview(), problems, sets)[0].tries).toBe(20)
  })

  it('壊れた保存データは空として扱う', () => {
    localStorage.setItem('nyushi.review', '{broken')
    expect(loadReview()).toEqual({})
    localStorage.setItem('nyushi.review', '[1,2]')
    expect(loadReview()).toEqual({})
  })
})

describe('目標ごとの集計', () => {
  beforeEach(() => vi.stubGlobal('localStorage', fakeStorage()))
  afterEach(() => vi.unstubAllGlobals())

  it('要復習が多い目標を先に並べる', () => {
    recordResult({ kind: 'problem', id: 'p1' }, false, 1) // 微分: 要復習
    recordResult({ kind: 'part', setId: 's1', partId: 'a' }, false, 2) // 微分: 要復習
    recordResult({ kind: 'problem', id: 'p2' }, true, 3) // 接線: 克服
    recordResult({ kind: 'part', setId: 's1', partId: 'b' }, false, 4) // 極値: 要復習
    const items = resolveItems(loadReview(), problems, sets)
    const goals = summarizeGoals(items)
    expect(goals.map((g) => g.goal)).toEqual(['微分', '極値', '接線'])
    expect(goals[0]).toMatchObject({ total: 2, weak: 2, mastered: 0 })
    expect(goals[2]).toMatchObject({ total: 1, weak: 0, mastered: 1 })
    const weak = weakByGoal(items)
    expect(weak.map((g) => g.goal)).toEqual(['微分', '極値'])
    expect(weak[0].items.map((i) => i.key)).toEqual(['s:s1:a', 'p:p1']) // 直近に間違えた順
  })
})

describe('小問の画面遷移キー', () => {
  it('組み立てと分解が往復できる', () => {
    expect(parsePartNavKey(partNavKey('math-calculus-001', 'p4'))).toEqual({ setId: 'math-calculus-001', partId: 'p4' })
    expect(parsePartNavKey('nocolon')).toBeNull()
  })
})
