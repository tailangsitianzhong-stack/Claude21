import type { ExamSet } from '../types.ts'
import { clearPad, examPadKey } from './pad.ts'
import { recordParts } from './review.ts'
import { blankPoints } from './validate.ts'
import { checkAnswer, type AnswerInput } from './check.ts'

/** 演習中のセッション。画面を閉じても/ロックしても、締切時刻は変わらない */
export interface Session {
  setId: string
  startedAt: number
  deadline: number
  answers: Record<string, AnswerInput>
}

export interface PartScore {
  earned: number
  possible: number
  /** mark のとき空欄ごとの正誤 */
  blanks?: Record<string, boolean>
}

export interface Attempt {
  id: string
  setId: string
  startedAt: number
  finishedAt: number
  /** 時間切れで強制終了したか */
  timedOut: boolean
  answers: Record<string, AnswerInput>
  score: number
  total: number
  parts: Record<string, PartScore>
}

const SESSION_KEY = 'nyushi.session'
const ATTEMPTS_KEY = 'nyushi.attempts'
const MAX_ATTEMPTS = 100

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 保存できない環境（プライベートモード等）でも演習は続けられる */
  }
}

export const loadSession = (): Session | null => read<Session | null>(SESSION_KEY, null)
export const saveSession = (s: Session) => write(SESSION_KEY, s)
export const clearSession = () => {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
    /* noop */
  }
}

export const loadAttempts = (): Attempt[] => read<Attempt[]>(ATTEMPTS_KEY, [])
export const attemptsOf = (setId: string) => loadAttempts().filter((a) => a.setId === setId)

export function saveAttempt(a: Attempt) {
  const all = [a, ...loadAttempts().filter((x) => x.id !== a.id)].slice(0, MAX_ATTEMPTS)
  write(ATTEMPTS_KEY, all)
}

export function startSession(set: ExamSet, now = Date.now()): Session {
  const s: Session = { setId: set.id, startedAt: now, deadline: now + set.timeLimitMin * 60_000, answers: {} }
  saveSession(s)
  return s
}

/** 小問ごとの採点。mark は空欄ごとに部分点、それ以外は全か無か */
export async function scoreSet(set: ExamSet, answers: Record<string, AnswerInput>) {
  const parts: Record<string, PartScore> = {}
  let score = 0
  for (const p of set.parts) {
    const given = answers[p.id] ?? (p.answer.type === 'mark' ? {} : '')
    const r = await checkAnswer(p.answer, given)
    let earned = 0
    if (p.answer.type === 'mark' && r.blanks) {
      const pts = blankPoints(p)
      for (const [label, ok] of Object.entries(r.blanks)) if (ok) earned += pts[label]
    } else if (r.correct) {
      earned = p.points
    }
    parts[p.id] = { earned, possible: p.points, blanks: r.blanks }
    score += earned
  }
  return { score, parts }
}

/** セッションを採点して記録し、セッションを消す */
export async function finishSession(set: ExamSet, s: Session, timedOut: boolean, now = Date.now()): Promise<Attempt> {
  const { score, parts } = await scoreSet(set, s.answers)
  const attempt: Attempt = {
    id: `${s.setId}-${s.startedAt}`,
    setId: s.setId,
    startedAt: s.startedAt,
    finishedAt: timedOut ? s.deadline : Math.min(now, s.deadline),
    timedOut,
    answers: s.answers,
    score,
    total: set.totalPoints,
    parts,
  }
  saveAttempt(attempt)
  recordParts(set.id, parts, attempt.finishedAt) // 小問ごとに復習の記録へ
  clearSession()
  clearPad(examPadKey(s.setId, s.startedAt)) // その回の計算用紙は、採点後は不要
  return attempt
}

/** 残り時間(ms)を mm:ss にする */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
