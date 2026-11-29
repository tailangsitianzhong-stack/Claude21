import { useMemo } from 'react'
import { loadAttempts, startSession } from '../../lib/practice'
import type { ExamPart, ExamSet } from '../../types'
import { Crumbs, type Go } from '../Crumbs'
import type { Nav } from '../../lib/useNav'
import { RichText, Tex } from '../RichText'
import { correctText, formatDuration } from './format'

function givenText(part: ExamPart, v: unknown): string {
  if (part.answer.type === 'mark') {
    const m = (v ?? {}) as Record<string, string>
    return part.answer.blanks.map((b) => `${b.label}=${m[b.label] || '—'}`).join('、')
  }
  const s = typeof v === 'string' ? v : ''
  if (!s) return '（未回答）'
  return part.answer.type === 'expr' ? `$${s}$` : s
}

export function ResultView({ set, attemptId, go, crumbs }: {
  set: ExamSet
  attemptId?: string
  go: Go
  crumbs: { label: string; to: Nav }[]
}) {
  const attempt = useMemo(() => loadAttempts().find((a) => a.id === attemptId), [attemptId])
  if (!attempt) {
    return (
      <main className="screen">
        <Crumbs items={crumbs} go={go} />
        <p className="empty">記録が見つかりません。</p>
      </main>
    )
  }

  // 目標ごとの得点（どの目標で落としたかを見る）
  const byGoal = new Map<string, { earned: number; possible: number }>()
  for (const p of set.parts) {
    const s = attempt.parts[p.id]
    const g = byGoal.get(p.goal) ?? { earned: 0, possible: 0 }
    g.earned += s.earned
    g.possible += s.possible
    byGoal.set(p.goal, g)
  }
  const ratio = attempt.score / attempt.total
  const limitMs = set.timeLimitMin * 60_000

  return (
    <main className="screen">
      <Crumbs items={crumbs} go={go} />
      <section className="card score-card">
        {attempt.timedOut && <p className="ng">時間切れで終了しました</p>}
        <p className="score"><strong>{attempt.score}</strong><span> / {attempt.total}点</span></p>
        <p className="meta">
          所要時間 {formatDuration(attempt.finishedAt - attempt.startedAt)}（制限 {set.timeLimitMin}分）
          {ratio >= 0.8 ? '　よくできました' : ''}
        </p>
        <div className="bar" aria-hidden><span style={{ width: `${Math.round(ratio * 100)}%` }} /></div>
        {attempt.finishedAt - attempt.startedAt > limitMs && <p className="meta">制限時間を超えています</p>}
      </section>

      <section className="card">
        <h3>目標ごとの得点</h3>
        <ul className="goals">
          {[...byGoal.entries()].map(([goal, g]) => {
            const r = g.earned / g.possible
            return (
              <li key={goal}>
                <span className="goal-name">{goal}</span>
                <span className={r < 0.6 ? 'ng' : 'ok'}>{g.earned} / {g.possible}点{r < 0.6 ? '　要復習' : ''}</span>
              </li>
            )
          })}
        </ul>
      </section>

      <h2 className="section-h">小問ごとの結果と解説</h2>
      {set.parts.map((p) => {
        const s = attempt.parts[p.id]
        const full = s.earned >= s.possible
        const none = s.earned === 0
        return (
          <section key={p.id} className="card part">
            <h2 className="part-label">
              {p.label}
              <span className={full ? 'ok' : none ? 'ng' : 'half'}>　{full ? '○' : none ? '×' : '△'} {s.earned} / {s.possible}点</span>
            </h2>
            <p className="part-statement"><RichText text={p.statement} /></p>
            <p className="answer-line"><span className="meta">あなたの答え</span> <RichText text={givenText(p, attempt.answers[p.id])} /></p>
            <p className="answer-line"><span className="meta">正解</span> <RichText text={correctText(p.answer)} /></p>
            <details open={!full}>
              <summary>途中式つき解説</summary>
              <ol className="steps">
                {p.steps.map((st, i) => (
                  <li key={i}>
                    <h3>{st.title}</h3>
                    <p><RichText text={st.text} /></p>
                    {st.tex && <Tex tex={st.tex} />}
                  </li>
                ))}
              </ol>
            </details>
          </section>
        )
      })}

      {Object.values(attempt.parts).some((s) => s.earned < s.possible) && (
        <button className="secondary" onClick={() => go({ review: true })}>間違えた小問を復習する</button>
      )}
      <button
        className="primary"
        onClick={() => {
          startSession(set)
          go({ practice: true, subject: set.subject, setId: set.id, screen: 'run' })
        }}
      >
        もう一度挑戦する
      </button>
      <button className="secondary" onClick={() => go({ practice: true, subject: set.subject })}>大問の一覧へ</button>
    </main>
  )
}
