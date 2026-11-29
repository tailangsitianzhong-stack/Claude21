import { SUBJECT_ICON, SUBJECT_LABEL } from '../../lib/labels'
import { attemptsOf, startSession } from '../../lib/practice'
import { SETS, setsOf } from '../../lib/sets'
import type { Nav } from '../../lib/useNav'
import type { Subject } from '../../types'
import { Crumbs, type Go } from '../Crumbs'
import { ExamRunner } from './ExamRunner'
import { formatDate, formatDuration } from './format'
import { ResultView } from './ResultView'

const SUBJECTS: Subject[] = ['math', 'physics', 'chemistry']

/** 共通テスト演習: 科目 → 大問セット → 開始前の説明 → 試験中 → 結果 */
export function Practice({ nav, go }: { nav: Nav; go: Go }) {
  const { subject, setId, screen } = nav
  const home = { label: 'ホーム', to: {} }
  const top = { label: '共テ演習', to: { practice: true } }

  if (!subject) {
    return (
      <main className="screen">
        <Crumbs items={[home, { ...top, to: top.to }]} go={go} />
        <h1>共通テスト演習</h1>
        <p className="lead">時間を計って、大問を解こう。時間切れで自動的に終了・採点されます。</p>
        <div className="choices">
          {SUBJECTS.map((s) => (
            <button key={s} className="card choice" onClick={() => go({ practice: true, subject: s })}>
              <span className="choice-icon" aria-hidden>{SUBJECT_ICON[s]}</span>
              <span className="choice-body"><span className="choice-title">{SUBJECT_LABEL[s]}</span></span>
              <span className="choice-count">{setsOf(s).length}セット</span>
            </button>
          ))}
        </div>
      </main>
    )
  }

  const subjectCrumb = { label: SUBJECT_LABEL[subject], to: { practice: true, subject } }

  if (!setId) {
    const list = setsOf(subject)
    return (
      <main className="screen">
        <Crumbs items={[home, top, subjectCrumb]} go={go} />
        <h1>大問を選ぼう</h1>
        {list.length === 0 && <p className="empty">この科目の演習はまだありません。準備中です。</p>}
        <ul className="list">
          {list.map((s) => {
            const best = Math.max(-1, ...attemptsOf(s.id).map((a) => a.score))
            return (
              <li key={s.id}>
                <button className="card item set-item" onClick={() => go({ practice: true, subject, setId: s.id })}>
                  <span className="item-title">{s.title}</span>
                  <span className="meta">{s.theme}</span>
                  <span className="badges">
                    <span className="badge">{s.timeLimitMin}分</span>
                    <span className="badge">{s.totalPoints}点</span>
                    {best >= 0 && <span className="badge technique">最高 {best}点</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </main>
    )
  }

  const set = SETS.find((s) => s.id === setId)
  if (!set) return <main className="screen"><p className="empty">この演習は見つかりません。</p></main>
  const setCrumb = { label: set.title, to: { practice: true, subject, setId } }

  if (screen === 'run') return <ExamRunner set={set} go={go} />
  if (screen === 'result') return <ResultView set={set} attemptId={nav.attemptId} go={go} crumbs={[home, top, subjectCrumb, setCrumb]} />

  const past = attemptsOf(set.id).slice(0, 5)
  return (
    <main className="screen">
      <Crumbs items={[home, top, subjectCrumb, setCrumb]} go={go} />
      <h1>{set.title}</h1>
      <section className="card">
        <p className="meta">{set.theme}</p>
        <dl className="facts">
          <div><dt>制限時間</dt><dd>{set.timeLimitMin}分</dd></div>
          <div><dt>配点</dt><dd>{set.totalPoints}点</dd></div>
          <div><dt>小問</dt><dd>{set.parts.length}問</dd></div>
        </dl>
        <ul className="notes">
          <li>「開始」を押すとタイマーが動き出します。</li>
          <li><strong>時間切れになると自動で提出・採点されます。</strong>終わったら、時間内でも提出できます。</li>
          <li>途中で画面を閉じても、時間は進み続けます。</li>
          <li>解説は提出後に見られます。計算は手元の紙で行ってください。</li>
        </ul>
        <button
          className="primary"
          onClick={() => {
            startSession(set)
            go({ practice: true, subject, setId: set.id, screen: 'run' })
          }}
        >
          開始する（{set.timeLimitMin}分）
        </button>
      </section>
      {past.length > 0 && (
        <section className="card">
          <h3>これまでの記録</h3>
          <ul className="history">
            {past.map((a) => (
              <li key={a.id}>
                <button onClick={() => go({ practice: true, subject, setId: set.id, screen: 'result', attemptId: a.id })}>
                  <span>{formatDate(a.startedAt)}</span>
                  <strong>{a.score} / {a.total}点</strong>
                  <span className="meta">{formatDuration(a.finishedAt - a.startedAt)}{a.timedOut ? '・時間切れ' : ''}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
