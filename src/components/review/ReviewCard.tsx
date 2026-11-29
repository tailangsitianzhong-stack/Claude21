import { PROBLEMS } from '../../lib/problems'
import { loadReview, resolveItems, weakCount } from '../../lib/review'
import { SETS } from '../../lib/sets'
import type { Go } from '../Crumbs'

/** ホームの「復習」カード。要復習の数を出す */
export function ReviewCard({ go }: { go: Go }) {
  const items = resolveItems(loadReview(), PROBLEMS, SETS)
  const weak = weakCount(items)
  return (
    <button className="card choice" onClick={() => go({ review: true })}>
      <span className="choice-icon" aria-hidden>🔁</span>
      <span className="choice-body">
        <span className="choice-title">復習</span>
        <span className="choice-desc">
          {items.length === 0 ? '間違えた問題がここに溜まります' : weak > 0 ? '間違えた問題を解き直そう' : '復習する問題はありません。よくできました'}
        </span>
      </span>
      {weak > 0 && <span className="choice-count review-count">{weak}問</span>}
    </button>
  )
}
