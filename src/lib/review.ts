import type { ExamSet, Problem, SkillType, Subject } from '../types.ts'

/** 復習の対象: 単元別の1問、または共テ演習の小問 */
export type ReviewRef = { kind: 'problem'; id: string } | { kind: 'part'; setId: string; partId: string }

export interface ReviewEntry {
  t: number
  ok: boolean
}

export interface ReviewRecord {
  ref: ReviewRef
  history: ReviewEntry[]
}

type Store = Record<string, ReviewRecord>

const KEY = 'nyushi.review'
const MAX_HISTORY = 20

export const refKey = (ref: ReviewRef) => (ref.kind === 'problem' ? `p:${ref.id}` : `s:${ref.setId}:${ref.partId}`)

/** 画面遷移（Nav.partKey）に使う、小問を指す文字列 */
export const partNavKey = (setId: string, partId: string) => `${setId}:${partId}`
export function parsePartNavKey(key: string): { setId: string; partId: string } | null {
  const i = key.lastIndexOf(':')
  return i > 0 ? { setId: key.slice(0, i), partId: key.slice(i + 1) } : null
}

export function loadReview(): Store {
  try {
    const raw = localStorage.getItem(KEY)
    const data: unknown = raw ? JSON.parse(raw) : {}
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as Store) : {}
  } catch {
    return {}
  }
}

function saveReview(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {
    /* 保存できない環境でも、解くことはできる */
  }
}

/** 1回の結果を記録する。ok は「満点で正解」 */
export function recordResult(ref: ReviewRef, ok: boolean, now = Date.now()) {
  const store = loadReview()
  const key = refKey(ref)
  const rec = store[key] ?? { ref, history: [] }
  rec.history = [...rec.history, { t: now, ok }].slice(-MAX_HISTORY)
  store[key] = rec
  saveReview(store)
}

/** 共テ演習の採点結果を、小問ごとに記録する（満点の小問だけ ok） */
export function recordParts(setId: string, parts: Record<string, { earned: number; possible: number }>, now = Date.now()) {
  for (const [partId, s] of Object.entries(parts)) {
    recordResult({ kind: 'part', setId, partId }, s.earned >= s.possible, now)
  }
}

export interface ReviewItem {
  key: string
  ref: ReviewRef
  title: string
  goal: string
  subject: Subject
  skillType: SkillType
  /** 画面に出す出どころ（単元別 / 共テ演習） */
  source: string
  /** 直近の結果が正解か（false = 要復習） */
  lastOk: boolean
  tries: number
  correct: number
  lastAt: number
}

/** 記録を、いま存在する問題・大問の情報と結びつける。削除された問題の記録は無視する */
export function resolveItems(store: Store, problems: Problem[], sets: ExamSet[]): ReviewItem[] {
  const items: ReviewItem[] = []
  for (const rec of Object.values(store)) {
    if (!rec.history?.length) continue
    const last = rec.history[rec.history.length - 1]
    const base = {
      key: refKey(rec.ref),
      ref: rec.ref,
      lastOk: last.ok,
      tries: rec.history.length,
      correct: rec.history.filter((h) => h.ok).length,
      lastAt: last.t,
    }
    if (rec.ref.kind === 'problem') {
      const id = rec.ref.id
      const p = problems.find((x) => x.id === id)
      if (p) items.push({ ...base, title: p.title, goal: p.goal, subject: p.subject, skillType: p.skillType, source: '単元別' })
    } else {
      const { setId, partId } = rec.ref
      const set = sets.find((x) => x.id === setId)
      const part = set?.parts.find((x) => x.id === partId)
      if (set && part) {
        items.push({ ...base, title: `${set.title} ${part.label}`, goal: part.goal, subject: set.subject, skillType: part.skillType, source: '共テ演習' })
      }
    }
  }
  return items
}

export interface GoalSummary {
  goal: string
  subject: Subject
  total: number
  /** 直近で正解できている数 */
  mastered: number
  /** 要復習の数 */
  weak: number
}

/** 目標ごとの状況。要復習が多い目標を上に並べる */
export function summarizeGoals(items: ReviewItem[]): GoalSummary[] {
  const map = new Map<string, GoalSummary>()
  for (const it of items) {
    const g = map.get(it.goal) ?? { goal: it.goal, subject: it.subject, total: 0, mastered: 0, weak: 0 }
    g.total++
    if (it.lastOk) g.mastered++
    else g.weak++
    map.set(it.goal, g)
  }
  return [...map.values()].sort((a, b) => b.weak - a.weak || a.mastered / a.total - b.mastered / b.total || a.goal.localeCompare(b.goal, 'ja'))
}

/** 要復習の問題を、目標ごとにまとめる（要復習が多い目標が先、各目標の中は直近に間違えた順） */
export function weakByGoal(items: ReviewItem[]): { goal: string; subject: Subject; items: ReviewItem[] }[] {
  const weak = items.filter((i) => !i.lastOk)
  const order = summarizeGoals(items).map((g) => g.goal)
  const groups = new Map<string, { goal: string; subject: Subject; items: ReviewItem[] }>()
  for (const it of weak) {
    const g = groups.get(it.goal) ?? { goal: it.goal, subject: it.subject, items: [] }
    g.items.push(it)
    groups.set(it.goal, g)
  }
  for (const g of groups.values()) g.items.sort((a, b) => b.lastAt - a.lastAt)
  return [...groups.values()].sort((a, b) => order.indexOf(a.goal) - order.indexOf(b.goal))
}

export const weakCount = (items: ReviewItem[]) => items.filter((i) => !i.lastOk).length
