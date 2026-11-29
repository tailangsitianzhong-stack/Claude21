import type { Answer, ExamSet, Problem } from '../types.ts'

const SUBJECTS = ['math', 'physics', 'chemistry']
const EXAMS = ['kyotsu', 'national', 'private', 'univ']
const ANSWER_TYPES = ['number', 'expr', 'choice', 'mark']
const SKILL_TYPES = ['knowledge', 'technique']
const METHODS = ['sympy', 'numeric', 'manual']

/** 問題データの形式チェック。エラー文字列の配列を返す（空なら OK） */
export function validateProblem(p: Partial<Problem>): string[] {
  const e: string[] = []
  if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) e.push('id は英小文字・数字・ハイフンのみ')
  if (!SUBJECTS.includes(p.subject as string)) e.push('subject が不正')
  if (!p.title) e.push('title（ミニタイトル）が空')
  else if (p.title.length > 30) e.push('title は30字以内')
  if (!p.goal) e.push('goal（得たい目標）が空')
  if (!SKILL_TYPES.includes(p.skillType as string)) e.push('skillType は knowledge か technique')
  if (!p.unit) e.push('unit が空')
  if (!EXAMS.includes(p.exam as string)) e.push('exam が不正')
  if (![1, 2, 3, 4, 5].includes(p.level as number)) e.push('level は 1〜5')
  if (p.exam === 'univ' && !p.universityProfile) e.push('exam=univ には universityProfile が必要')
  if (!p.statement) e.push('statement が空')
  if (!p.answer || !ANSWER_TYPES.includes(p.answer.type)) e.push('answer.type が不正')
  if (p.answer?.type === 'number' && typeof p.answer.value !== 'number') e.push('number の value は数値')
  if (p.answer) e.push(...validateAnswer(p.answer, p.statement ?? ''))
  if (!p.steps || p.steps.length === 0) e.push('steps が空（途中式つき解説は必須）')
  p.steps?.forEach((s, i) => {
    if (!s.title || !s.text) e.push(`steps[${i}] に title と text が必要`)
  })
  if (p.source !== 'original') e.push('source は original のみ（実際の過去問は収録しない）')
  if (!p.verification || !METHODS.includes(p.verification.method)) e.push('verification.method が不正')
  else if (p.verification.method !== 'manual' && !p.verification.code) e.push('sympy/numeric には verification.code が必要')
  return e
}

/** 答えの形式チェック。statement は空欄 [[ラベル]] が含まれているかの確認用 */
export function validateAnswer(answer: Answer, statement: string): string[] {
  const e: string[] = []
  if (!ANSWER_TYPES.includes(answer.type)) return ['answer.type が不正']
  if (answer.type === 'number' && typeof answer.value !== 'number') e.push('number の value は数値')
  if (answer.type === 'mark') {
    if (answer.blanks.length === 0) e.push('mark には blanks が必要')
    answer.blanks.forEach((b) => {
      if (!/^[0-9]+$/.test(b.value)) e.push(`blank ${b.label} の value は数字のみ`)
      if (b.value.length !== b.label.length) e.push(`blank ${b.label} は字数(${b.label.length})と桁数が一致しない`)
      if (!statement.includes(`[[${b.label}]]`)) e.push(`statement に [[${b.label}]] がない`)
    })
  }
  if (answer.type === 'choice' && !answer.choices.includes(answer.value)) e.push('choice の value が choices にない')
  return e
}

/** 小問の配点。mark は blank.points があればその合計、なければ part.points を均等割り */
export function blankPoints(part: { points: number; answer: Answer }): Record<string, number> {
  if (part.answer.type !== 'mark') return {}
  const blanks = part.answer.blanks
  const out: Record<string, number> = {}
  for (const b of blanks) out[b.label] = b.points ?? part.points / blanks.length
  return out
}

/** 大問セットの形式チェック */
export function validateSet(s: Partial<ExamSet>): string[] {
  const e: string[] = []
  if (!s.id || !/^[a-z0-9-]+$/.test(s.id)) e.push('id は英小文字・数字・ハイフンのみ')
  if (!SUBJECTS.includes(s.subject as string)) e.push('subject が不正')
  if (!s.title) e.push('title が空')
  if (!s.theme) e.push('theme が空')
  if (!s.timeLimitMin || s.timeLimitMin <= 0) e.push('timeLimitMin は正の数')
  if (!s.stem) e.push('stem が空')
  if (s.source !== 'original') e.push('source は original のみ（実際の過去問は収録しない）')
  if (!s.verification || !METHODS.includes(s.verification.method)) e.push('verification.method が不正')
  else if (s.verification.method !== 'manual' && !s.verification.code) e.push('sympy/numeric には verification.code が必要')
  if (!s.parts || s.parts.length === 0) {
    e.push('parts が空')
    return e
  }
  const ids = new Set<string>()
  const labels = new Set<string>()
  let sum = 0
  for (const p of s.parts) {
    const tag = `parts[${p.id}]`
    if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) e.push(`${tag}: id が不正`)
    if (ids.has(p.id)) e.push(`${tag}: id が重複`)
    ids.add(p.id)
    if (!p.label || !p.statement) e.push(`${tag}: label と statement が必要`)
    if (!p.goal) e.push(`${tag}: goal が空`)
    if (!SKILL_TYPES.includes(p.skillType)) e.push(`${tag}: skillType が不正`)
    if (!p.steps || p.steps.length === 0) e.push(`${tag}: steps（解説）が必須`)
    p.steps?.forEach((st, i) => {
      if (!st.title || !st.text) e.push(`${tag}: steps[${i}] に title と text が必要`)
    })
    if (!(p.points > 0)) e.push(`${tag}: points は正の数`)
    e.push(...validateAnswer(p.answer, p.statement ?? '').map((m) => `${tag}: ${m}`))
    if (p.answer.type === 'mark') {
      for (const b of p.answer.blanks) {
        if (labels.has(b.label)) e.push(`${tag}: 空欄ラベル ${b.label} が大問内で重複`)
        labels.add(b.label)
      }
      const total = Object.values(blankPoints(p)).reduce((a, b) => a + b, 0)
      if (Math.abs(total - p.points) > 1e-9) e.push(`${tag}: 空欄の配点合計(${total})が points(${p.points})と不一致`)
    }
    sum += p.points
  }
  if (s.totalPoints !== sum) e.push(`totalPoints(${s.totalPoints}) が小問の配点合計(${sum})と不一致`)
  return e
}
