import { ProblemView } from './components/ProblemView'
import { RichText } from './components/RichText'
import {
  EXAM_CHOICES, EXAM_HAS_LEVEL, EXAM_LABEL, LEVEL_DESC, LEVEL_LABEL, LEVELS, SUBJECT_ICON, SUBJECT_LABEL,
} from './lib/labels'
import { PROBLEMS } from './lib/problems'
import { useNav, type Nav } from './lib/useNav'
import type { ExamType, Level, Subject } from './types'

const SUBJECTS: Subject[] = ['math', 'physics', 'chemistry']

export default function App() {
  const [nav, go] = useNav()

  const open = PROBLEMS.find((p) => p.id === nav.problemId)
  if (open) return <ProblemView problem={open} onBack={() => history.back()} />

  const { subject, exam, level } = nav
  const needsLevel = exam !== undefined && EXAM_HAS_LEVEL[exam]

  // 絞り込みが済んだら問題一覧、途中なら次の選択画面
  if (subject && exam && (!needsLevel || level)) {
    const list = PROBLEMS.filter(
      (p) => p.subject === subject && p.exam === exam && (!needsLevel || p.level === level),
    )
    return (
      <main className="screen">
        <Crumbs nav={nav} go={go} />
        <h1>問題を選ぼう</h1>
        <ul className="list">
          {list.map((p) => (
            <li key={p.id}>
              <button className="card item" onClick={() => go({ ...nav, problemId: p.id })}>
                <span className="meta">{p.unit}</span>
                <RichText text={p.statement} />
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="empty">この条件の問題はまだありません。準備中です。</li>}
        </ul>
      </main>
    )
  }

  if (subject && exam) {
    return (
      <main className="screen">
        <Crumbs nav={nav} go={go} />
        <h1>レベルを選ぼう</h1>
        <div className="choices">
          {LEVELS.map((lv) => (
            <Choice
              key={lv}
              title={LEVEL_LABEL[lv]}
              desc={LEVEL_DESC[lv]}
              count={count(subject, exam, lv)}
              onClick={() => go({ subject, exam, level: lv })}
            />
          ))}
        </div>
      </main>
    )
  }

  if (subject) {
    return (
      <main className="screen">
        <Crumbs nav={nav} go={go} />
        <h1>試験を選ぼう</h1>
        <div className="choices">
          {EXAM_CHOICES.map((ex) => (
            <Choice
              key={ex}
              title={EXAM_LABEL[ex]}
              desc={EXAM_HAS_LEVEL[ex] ? 'このあとレベルを選びます' : undefined}
              count={count(subject, ex)}
              onClick={() => go({ subject, exam: ex })}
            />
          ))}
        </div>
      </main>
    )
  }

  return (
    <main className="screen">
      <h1>入試トレーニング</h1>
      <p className="lead">教科を選ぼう</p>
      <div className="choices">
        {SUBJECTS.map((s) => (
          <Choice
            key={s}
            icon={SUBJECT_ICON[s]}
            title={SUBJECT_LABEL[s]}
            count={PROBLEMS.filter((p) => p.subject === s).length}
            onClick={() => go({ subject: s })}
          />
        ))}
      </div>
    </main>
  )
}

function count(subject: Subject, exam: ExamType, level?: Level) {
  return PROBLEMS.filter((p) => p.subject === subject && p.exam === exam && (level === undefined || p.level === level)).length
}

function Choice({ icon, title, desc, count, onClick }: {
  icon?: string
  title: string
  desc?: string
  count: number
  onClick: () => void
}) {
  return (
    <button className="card choice" onClick={onClick}>
      {icon && <span className="choice-icon" aria-hidden>{icon}</span>}
      <span className="choice-body">
        <span className="choice-title">{title}</span>
        {desc && <span className="choice-desc">{desc}</span>}
      </span>
      <span className="choice-count">{count}問</span>
    </button>
  )
}

/** ホーム › 数学 › 国公立 › 応用 のパンくず。各項目をタップするとその階層に戻れる */
function Crumbs({ nav, go }: { nav: Nav; go: (n: Nav) => void }) {
  const { subject, exam, level } = nav
  const items: { label: string; to: Nav }[] = [{ label: 'ホーム', to: {} }]
  if (subject) items.push({ label: SUBJECT_LABEL[subject], to: { subject } })
  if (subject && exam) items.push({ label: EXAM_LABEL[exam], to: { subject, exam } })
  if (subject && exam && level && EXAM_HAS_LEVEL[exam]) items.push({ label: LEVEL_LABEL[level], to: { subject, exam, level } })
  return (
    <nav className="crumbs" aria-label="現在の位置">
      {items.map((it, i) => (
        <span key={it.label} className="crumb-wrap">
          {i > 0 && <span className="sep">›</span>}
          {i === items.length - 1 ? (
            <span className="crumb now">{it.label}</span>
          ) : (
            <button className="crumb" onClick={() => go(it.to)}>{it.label}</button>
          )}
        </span>
      ))}
    </nav>
  )
}
