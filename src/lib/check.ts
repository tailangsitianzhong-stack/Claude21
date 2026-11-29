import type { Answer } from '../types.ts'

/** 数値解答の自動判定。数値以外は null（自己採点）を返す */
export function checkAnswer(answer: Answer, input: string): boolean | null {
  if (answer.type !== 'number') return null
  const n = Number(input.trim().replace(/[−ー]/g, '-'))
  if (Number.isNaN(n)) return false
  const tol = answer.tolerance ?? 1e-9
  return Math.abs(n - answer.value) <= tol
}
