import type { Answer } from '../types.ts'

export interface CheckResult {
  correct: boolean
  /** mark のとき、空欄ごとの正誤 */
  blanks?: Record<string, boolean>
}

/** 全角を半角にし、マイナス記号を揃える */
function normalize(s: string): string {
  return s.normalize('NFKC').trim().replace(/[−ー–—]/g, '-').replace(/\s+/g, '')
}

/** 数値入力を数にする。整数・小数・分数（-3/4）に対応。読み取れなければ NaN */
export function parseNumber(input: string): number {
  const s = normalize(input)
  const frac = /^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(s)
  if (frac) return Number(frac[1]) / Number(frac[2])
  return /^-?\d+(?:\.\d+)?$/.test(s) ? Number(s) : Number.NaN
}

export type AnswerInput = string | Record<string, string>

/** 解答を判定する。式の同値判定は重いライブラリを使うので必要になった時に読み込む */
export async function checkAnswer(answer: Answer, input: AnswerInput): Promise<CheckResult> {
  switch (answer.type) {
    case 'number': {
      const n = parseNumber(String(input))
      return { correct: Math.abs(n - answer.value) <= (answer.tolerance ?? 1e-9) }
    }
    case 'expr': {
      const { equivalent } = await import('./equivalent.ts')
      return { correct: equivalent(String(input), answer.value) }
    }
    case 'choice':
      return { correct: input === answer.value }
    case 'mark': {
      const given = input as Record<string, string>
      const blanks: Record<string, boolean> = {}
      for (const b of answer.blanks) blanks[b.label] = normalize(given[b.label] ?? '') === b.value
      return { correct: Object.values(blanks).every(Boolean), blanks }
    }
  }
}
