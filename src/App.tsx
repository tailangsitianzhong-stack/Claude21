import { Crumbs } from './components/Crumbs'
import { Practice } from './components/practice/Practice'
import { ReviewCard } from './components/review/ReviewCard'
import { ReviewScreen } from './components/review/ReviewScreen'
import { PartPractice } from './components/review/PartPractice'
import { ResumeBanner } from './components/practice/ResumeBanner'
import { ProblemView } from './components/ProblemView'
import { RichText } from './components/RichText'
import {
  EXAM_CHOICES, EXAM_HAS_LEVEL, EXAM_LABEL, LEVEL_DESC, LEVEL_LABEL, LEVELS, SKILL_LABEL, SUBJECT_ICON, SUBJECT_LABEL,
} from './lib/labels'
import { PROBLEMS } from './lib/problems'
import { useNav, type Nav } from './lib/useNav'
import type { ExamType, Level, Problem, Subject } from './types'

const SUBJECTS: Subject[] = ['math', 'physics', 'chemistry']

export default function App() {
  const [nav, go] = useNav()

  const open = PROBLEMS.find((p) => p.id === nav.problemId)
  if (open) return <ProblemView problem={open} onBack={() => history.back()} />

  if (nav.review) return nav.partKey ? <PartPractice partKey={nav.partKey} /> : <ReviewScreen go={go} />
  if (nav.practice) return <Practice nav={nav} go={go} />

  const { subject, exam, level } = nav
  const needsLevel = exam !== undefined && EXAM_HAS_LEVEL[exam]

  // 絞り込みが済んだら問題一覧、途中なら次の選択画面
  if (subject && exam && (!needsLevel || level)) {
    const list = PROBLEMS.filter(
      (p) => p.subject === subject && p.exam === exam && (!needsLevel || p.level === level),
    )
    return (
      <main className="screen">
        <Crumbs items={crumbItems(nav)} go={go} />
        <h1>目標を選ぼう</h1>
        {list.length === 0 && <p className="empty">この条件の問題はまだありません。準備中です。</p>}
        {groupByGoal(list).map((g) => (
          <section key={g.goal} className="goal">
            <h2 className="goal-title">{g.goal}</h2>
            <p className="meta">{g.unit}・{g.problems.length}問</p>
            <ul className="list">
              {g.problems.map((p) => (
                <li key={p.id}>
                  <button className="card item" onClick={() => go({ ...nav, problemId: p.id })}>
                    <span className="item-title"><RichText text={p.title} /></span>
                    <span className="badges">
                      <span className={`badge ${p.skillType}`}>{SKILL_LABEL[p.skillType]}</span>
                      {!needsLevel && <span className="badge">{LEVEL_LABEL[p.level]}</span>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    )
  }

  if (subject && exam) {
    return (
      <main className="screen">
        <Crumbs items={crumbItems(nav)} go={go} />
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
        <Crumbs items={crumbItems(nav)} go={go} />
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
      <ResumeBanner go={go} />
      <button className="card choice hero" onClick={() => go({ practice: true })}>
        <span className="choice-icon" aria-hidden>⏱️</span>
        <span className="choice-body">
          <span className="choice-title">共通テスト演習</span>
          <span className="choice-desc">時間を計って大問を解く（時間切れで自動採点）</span>
        </span>
      </button>
      <ReviewCard go={go} />
      <p className="lead">単元別に学ぶ　教科を選ぼう</p>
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

/** 目標（goal）ごとにまとめる。並びは単元 → 最初の問題ID順、グループ内はレベル順 */
function groupByGoal(list: Problem[]) {
  const map = new Map<string, { goal: string; unit: string; problems: Problem[] }>()
  for (const p of list) {
    const g = map.get(p.goal) ?? { goal: p.goal, unit: p.unit, problems: [] }
    g.problems.push(p)
    map.set(p.goal, g)
  }
  const groups = [...map.values()]
  for (const g of groups) g.problems.sort((a, b) => a.level - b.level || a.id.localeCompare(b.id))
  return groups.sort((a, b) => a.unit.localeCompare(b.unit, 'ja') || a.problems[0].id.localeCompare(b.problems[0].id))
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
      <span className="choice-count">{count > 0 ? `${count}問` : '準備中'}</span>
    </button>
  )
}

/** 単元別の画面のパンくず: ホーム › 数学 › 国公立 › 応用 */
function crumbItems(nav: Nav): { label: string; to: Nav }[] {
  const { subject, exam, level } = nav
  const items: { label: string; to: Nav }[] = [{ label: 'ホーム', to: {} }]
  if (subject) items.push({ label: SUBJECT_LABEL[subject], to: { subject } })
  if (subject && exam) items.push({ label: EXAM_LABEL[exam], to: { subject, exam } })
  if (subject && exam && level && EXAM_HAS_LEVEL[exam]) items.push({ label: LEVEL_LABEL[level], to: { subject, exam, level } })
  return items
}
