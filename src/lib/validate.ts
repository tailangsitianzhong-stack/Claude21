import type { Problem } from '../types.ts'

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
  if (p.answer?.type === 'mark') {
    if (p.answer.blanks.length === 0) e.push('mark には blanks が必要')
    p.answer.blanks.forEach((b) => {
      if (!/^[0-9]+$/.test(b.value)) e.push(`blank ${b.label} の value は数字のみ`)
      if (b.value.length !== b.label.length) e.push(`blank ${b.label} は字数(${b.label.length})と桁数が一致しない`)
      if (!(p.statement ?? '').includes(`[[${b.label}]]`)) e.push(`statement に [[${b.label}]] がない`)
    })
  }
  if (p.answer?.type === 'choice' && !p.answer.choices.includes(p.answer.value)) e.push('choice の value が choices にない')
  if (!p.steps || p.steps.length === 0) e.push('steps が空（途中式つき解説は必須）')
  p.steps?.forEach((s, i) => {
    if (!s.title || !s.text) e.push(`steps[${i}] に title と text が必要`)
  })
  if (p.source !== 'original') e.push('source は original のみ（実際の過去問は収録しない）')
  if (!p.verification || !METHODS.includes(p.verification.method)) e.push('verification.method が不正')
  else if (p.verification.method !== 'manual' && !p.verification.code) e.push('sympy/numeric には verification.code が必要')
  return e
}
