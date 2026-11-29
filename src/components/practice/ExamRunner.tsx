import { useCallback, useEffect, useRef, useState } from 'react'
import type { AnswerInput as Value } from '../../lib/check'
import { finishSession, formatClock, loadSession, saveSession, type Session } from '../../lib/practice'
import type { ExamSet } from '../../types'
import type { Go } from '../Crumbs'
import { AnswerInput } from '../AnswerInput'
import { examPadKey } from '../../lib/pad'
import { ScratchPad } from '../pad/ScratchPad'
import { RichText } from '../RichText'

const isAnswered = (v: Value | undefined) => (typeof v === 'string' ? v.trim() !== '' : !!v && Object.values(v).some((x) => x !== ''))

/** 締切までの残り時間(ms)。タブが裏に回っても戻った時点で正しい値に更新する */
function useRemaining(deadline: number | undefined) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, 250)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  return deadline === undefined ? undefined : deadline - now
}

export function ExamRunner({ set, go }: { set: ExamSet; go: Go }) {
  const [session, setSession] = useState<Session | null>(() => {
    const s = loadSession()
    return s && s.setId === set.id ? s : null
  })
  const [confirming, setConfirming] = useState(false)
  const [padOpen, setPadOpen] = useState(false)
  const finishing = useRef(false)
  const remaining = useRemaining(session?.deadline)

  const finish = useCallback(
    async (timedOut: boolean) => {
      if (!session || finishing.current) return
      finishing.current = true
      const a = await finishSession(set, session, timedOut)
      go({ practice: true, subject: set.subject, setId: set.id, screen: 'result', attemptId: a.id }, { replace: true })
    },
    [session, set, go],
  )

  // 時間切れ → 強制的に提出・採点
  useEffect(() => {
    if (remaining !== undefined && remaining <= 0) void finish(true)
  }, [remaining, finish])

  const setAnswer = (partId: string, v: Value) => {
    setSession((prev) => {
      if (!prev) return prev
      const next = { ...prev, answers: { ...prev.answers, [partId]: v } }
      saveSession(next)
      return next
    })
  }

  if (!session) {
    return (
      <main className="screen">
        <p className="empty">この演習は終了しています。</p>
        <button className="primary" onClick={() => go({ practice: true, subject: set.subject, setId: set.id }, { replace: true })}>
          演習のページへ
        </button>
      </main>
    )
  }

  const left = remaining ?? 0
  const tone = left <= 60_000 ? 'danger' : left <= 300_000 ? 'warn' : ''
  const unanswered = set.parts.filter((p) => !isAnswered(session.answers[p.id])).length

  return (
    <main className="screen exam">
      <header className={`exam-bar ${tone}`}>
        <span className="exam-title">{set.title}</span>
        <span className="exam-actions">
          <button className="exam-pad-btn" onClick={() => setPadOpen(true)}>✏️ 計算用紙</button>
          <span className="exam-clock" role="timer" aria-label="残り時間">{formatClock(left)}</span>
        </span>
      </header>

      <section className="card statement"><RichText text={set.stem} /></section>

      {set.parts.map((p) => (
        <section key={p.id} className="card part">
          <h2 className="part-label">{p.label}<span className="meta">　{p.points}点</span></h2>
          <p className="part-statement"><RichText text={p.statement} /></p>
          <AnswerInput
            answer={p.answer}
            value={session.answers[p.id] ?? (p.answer.type === 'mark' ? {} : '')}
            onChange={(v) => setAnswer(p.id, v)}
          />
        </section>
      ))}

      {!confirming ? (
        <button className="primary" data-keep-visible onClick={() => setConfirming(true)}>提出して採点する</button>
      ) : (
        <section className="card confirm">
          <p>{unanswered > 0 ? `未回答の小問が ${unanswered} 問あります。` : 'すべての小問に回答しました。'}提出すると解答は変更できません。</p>
          <button className="primary" onClick={() => void finish(false)}>提出する</button>
          <button className="secondary" onClick={() => setConfirming(false)}>解答に戻る</button>
        </section>
      )}
      {padOpen && (
        <ScratchPad
          storageKey={examPadKey(set.id, session.startedAt)}
          reference={
            <>
              <p><RichText text={set.stem} /></p>
              {set.parts.map((p) => (
                <p key={p.id}><strong>{p.label}</strong> <RichText text={p.statement} /></p>
              ))}
            </>
          }
          topRight={<span className="exam-clock" role="timer" aria-label="残り時間">{formatClock(left)}</span>}
          onClose={() => setPadOpen(false)}
        />
      )}
    </main>
  )
}
