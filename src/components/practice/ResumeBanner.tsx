import { useEffect, useState } from 'react'
import { finishSession, formatClock, loadSession } from '../../lib/practice'
import { SETS } from '../../lib/sets'
import type { Go } from '../Crumbs'

/** 演習の途中があるときにホームへ出す。時間切れなら、ここで強制終了して採点する */
export function ResumeBanner({ go }: { go: Go }) {
  const [session] = useState(() => loadSession())
  const [now, setNow] = useState(() => Date.now())
  const set = session ? SETS.find((s) => s.id === session.setId) : undefined

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const expired = !!session && now >= session.deadline
  useEffect(() => {
    if (!session || !set || !expired) return
    void finishSession(set, session, true).then((a) =>
      go({ practice: true, subject: set.subject, setId: set.id, screen: 'result', attemptId: a.id }),
    )
  }, [expired, session, set, go])

  if (!session || !set || expired) return null
  return (
    <button
      className="card resume"
      onClick={() => go({ practice: true, subject: set.subject, setId: set.id, screen: 'run' })}
    >
      <span className="meta">演習の途中です</span>
      <span className="resume-row">
        <strong>{set.title}</strong>
        <span className="resume-clock">残り {formatClock(session.deadline - now)}</span>
      </span>
      <span className="resume-go">再開する →</span>
    </button>
  )
}
