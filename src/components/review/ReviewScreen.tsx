import { PROBLEMS } from '../../lib/problems'
import { loadReview, partNavKey, resolveItems, summarizeGoals, weakByGoal, weakCount, type ReviewItem } from '../../lib/review'
import { SETS } from '../../lib/sets'
import { SKILL_LABEL, SUBJECT_LABEL } from '../../lib/labels'
import { Crumbs, type Go } from '../Crumbs'
import { RichText } from '../RichText'
import { formatDate } from '../practice/format'

/** 復習: 間違えた問題を目標ごとにまとめ、解き直す。正解できたら克服になる */
export function ReviewScreen({ go }: { go: Go }) {
  const items = resolveItems(loadReview(), PROBLEMS, SETS)
  const weak = weakCount(items)
  const mastered = items.length - weak
  const goals = summarizeGoals(items)
  const groups = weakByGoal(items)
  const done = items.filter((i) => i.lastOk).sort((a, b) => b.lastAt - a.lastAt)

  const open = (it: ReviewItem) =>
    go(it.ref.kind === 'problem' ? { review: true, problemId: it.ref.id } : { review: true, partKey: partNavKey(it.ref.setId, it.ref.partId) })

  const row = (it: ReviewItem) => (
    <li key={it.key}>
      <button className="card item review-item" onClick={() => open(it)}>
        <span className="item-title"><RichText text={it.title} /></span>
        <span className="badges">
          <span className="badge">{it.source}</span>
          <span className={`badge ${it.skillType}`}>{SKILL_LABEL[it.skillType]}</span>
        </span>
        <span className="meta review-meta">
          {SUBJECT_LABEL[it.subject]}・{it.correct}/{it.tries}回正解・{formatDate(it.lastAt)}
        </span>
      </button>
    </li>
  )

  return (
    <main className="screen">
      <Crumbs items={[{ label: 'ホーム', to: {} }, { label: '復習', to: { review: true } }]} go={go} />
      <h1>復習</h1>

      <section className="card review-summary">
        <div><span className="review-num ng">{weak}</span><span className="meta">要復習</span></div>
        <div><span className="review-num ok">{mastered}</span><span className="meta">克服済み</span></div>
      </section>

      {items.length === 0 && (
        <p className="empty">
          まだ記録がありません。問題を解いて間違えると、ここに溜まります。解き直して正解すると「克服」になります。
        </p>
      )}

      {goals.length > 0 && (
        <section className="card">
          <h3>目標ごとの状況</h3>
          <ul className="goals">
            {goals.map((g) => (
              <li key={g.goal} className="goal-stat">
                <span className="goal-name">{g.goal}<span className="meta">　{SUBJECT_LABEL[g.subject]}</span></span>
                <span className={g.weak > 0 ? 'ng' : 'ok'}>{g.mastered} / {g.total}問できた{g.weak > 0 ? `（要復習 ${g.weak}）` : ''}</span>
                <span className="bar" aria-hidden><span style={{ width: `${Math.round((g.mastered / g.total) * 100)}%` }} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.map((g) => (
        <section key={g.goal} className="goal">
          <h2 className="goal-title">{g.goal}</h2>
          <p className="meta">{SUBJECT_LABEL[g.subject]}・要復習 {g.items.length}問</p>
          <ul className="list">{g.items.map(row)}</ul>
        </section>
      ))}

      {done.length > 0 && (
        <details className="card done">
          <summary>克服した問題（{done.length}問）</summary>
          <ul className="list">{done.map(row)}</ul>
        </details>
      )}
    </main>
  )
}
