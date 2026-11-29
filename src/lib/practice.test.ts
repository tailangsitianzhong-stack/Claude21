import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ExamSet } from '../types.ts'
import type { AnswerInput } from './check.ts'
import { finishSession, formatClock, scoreSet, startSession } from './practice.ts'
import { blankPoints } from './validate.ts'

const load = (id: string) => JSON.parse(readFileSync(join(import.meta.dirname, `../data/sets/${id}.json`), 'utf8')) as ExamSet
const math = load('math-calculus-001')

/** 全問正解の解答を作る */
function perfect(set: ExamSet): Record<string, AnswerInput> {
  const out: Record<string, AnswerInput> = {}
  for (const p of set.parts) {
    if (p.answer.type === 'mark') out[p.id] = Object.fromEntries(p.answer.blanks.map((b) => [b.label, b.value]))
    else if (p.answer.type === 'choice') out[p.id] = p.answer.value
    else if (p.answer.type === 'number') out[p.id] = String(p.answer.value)
    else out[p.id] = p.answer.value
  }
  return out
}

describe('scoreSet', () => {
  it('全問正解なら満点', async () => {
    for (const id of ['math-calculus-001', 'chemistry-titration-001', 'physics-incline-001']) {
      const s = load(id)
      expect((await scoreSet(s, perfect(s))).score).toBe(s.totalPoints)
    }
  })

  it('未回答は0点', async () => {
    expect((await scoreSet(math, {})).score).toBe(0)
  })

  it('穴埋めは空欄ごとに部分点がつく', async () => {
    const answers = perfect(math)
    // (4) の「スセ」(3点)だけ間違える → 6点中3点を失う
    answers.p4 = { ...(answers.p4 as Record<string, string>), スセ: '28' }
    const r = await scoreSet(math, answers)
    expect(r.parts.p4.earned).toBe(3)
    expect(r.parts.p4.blanks).toEqual({ シ: true, スセ: false, ソ: true })
    expect(r.score).toBe(math.totalPoints - 3)
  })

  it('選択式は全か無か', async () => {
    const answers = perfect(math)
    answers.p5 = '$k < -22$ または $k > 10$'
    const r = await scoreSet(math, answers)
    expect(r.parts.p5.earned).toBe(0)
  })
})

describe('blankPoints', () => {
  it('points 指定がなければ均等割り', () => {
    expect(blankPoints({ points: 4, answer: { type: 'mark', blanks: [{ label: 'ア', value: '1' }, { label: 'イ', value: '2' }] } })).toEqual({ ア: 2, イ: 2 })
  })
})

describe('時間切れの強制終了', () => {
  it('締切時刻は制限時間どおり', () => {
    const s = startSession(math, 1_000_000)
    expect(s.deadline - s.startedAt).toBe(math.timeLimitMin * 60_000)
  })

  it('時間切れで終了すると、終了時刻は締切、記録は時間切れになる', async () => {
    const s = startSession(math, 1_000_000)
    s.answers = perfect(math)
    // 締切より1時間あとに処理しても、記録される終了時刻は締切時刻
    const a = await finishSession(math, s, true, s.deadline + 3_600_000)
    expect(a.timedOut).toBe(true)
    expect(a.finishedAt).toBe(s.deadline)
    expect(a.score).toBe(math.totalPoints)
  })

  it('時間内に提出したときは提出時刻、締切を超えない', async () => {
    const s = startSession(math, 5_000_000)
    const early = await finishSession(math, s, false, s.startedAt + 60_000)
    expect(early.timedOut).toBe(false)
    expect(early.finishedAt).toBe(s.startedAt + 60_000)
    const late = await finishSession(math, s, false, s.deadline + 99_000)
    expect(late.finishedAt).toBe(s.deadline)
  })
})

describe('formatClock', () => {
  it('mm:ss、0未満は 00:00', () => {
    expect(formatClock(16 * 60_000)).toBe('16:00')
    expect(formatClock(65_400)).toBe('01:06')
    expect(formatClock(-5)).toBe('00:00')
  })
})
