import type { Answer } from '../../types'

export const formatDate = (ts: number) =>
  new Date(ts).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })

/** 経過時間を「12分05秒」にする */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(total / 60)}分${String(total % 60).padStart(2, '0')}秒`
}

/** 正解を表示用の文字列にする（$...$ は RichText で数式になる） */
export function correctText(a: Answer): string {
  switch (a.type) {
    case 'number':
      return `${a.value}${a.unit ? ` ${a.unit}` : ''}`
    case 'expr':
      return `$${a.value}$`
    case 'choice':
      return a.value
    case 'mark':
      return a.blanks.map((b) => `${b.label}=${b.value}`).join('、')
  }
}
