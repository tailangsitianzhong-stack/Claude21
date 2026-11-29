import { ComputeEngine } from '@cortex-js/compute-engine'

let engine: ComputeEngine | undefined
const ce = () => (engine ??= new ComputeEngine())

// 変数に代入する検算用の値（0 や 1 など特異な値を避ける）
const SAMPLES = [0.5, 1.3, -2.1, 3.7, -0.8, 2.9, 5.3, -4.4]

type Parsed = NonNullable<ReturnType<ComputeEngine['parse']>>

function numeric(expr: Parsed, vars: Record<string, number>): number {
  const v = expr.subs(vars).N()
  const n = v.re
  return typeof n === 'number' ? n : Number.NaN
}

/**
 * 2つの LaTeX 式が数学的に等しいか。
 * 1) 差を簡約して 0 になれば等しい  2) ならなければ複数の値を代入して数値で比べる
 * 解答の形（展開・因数分解・分数/小数）が違っても同値なら正解にするための判定。
 */
export function equivalent(a: string, b: string): boolean {
  if (!a.trim() || !b.trim()) return false
  const e = ce()
  const A = e.parse(a)
  const B = e.parse(b)
  if (!A || !B || !A.isValid || !B.isValid) return false

  if (A.sub(B).simplify().toString() === '0') return true

  const names = [...new Set([...A.unknowns, ...B.unknowns])]
  let valid = 0
  for (let i = 0; i < SAMPLES.length; i++) {
    const vars: Record<string, number> = {}
    names.forEach((n, j) => (vars[n] = SAMPLES[(i + j * 3) % SAMPLES.length]))
    const x = numeric(A, vars)
    const y = numeric(B, vars)
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue
    valid++
    if (Math.abs(x - y) > 1e-9 * Math.max(1, Math.abs(x), Math.abs(y))) return false
  }
  return valid >= 3
}
