import { useState } from 'react'
import { ProblemView } from './components/ProblemView'
import { RichText } from './components/RichText'
import { EXAM_LABEL, LEVEL_LABEL, SUBJECT_LABEL } from './lib/labels'
import { PROBLEMS } from './lib/problems'
import type { ExamType, Level, Subject } from './types'

type Filter<T> = T | 'all'

export default function App() {
  const [openId, setOpenId] = useState<string | null>(null)
  const [subject, setSubject] = useState<Filter<Subject>>('all')
  const [exam, setExam] = useState<Filter<ExamType>>('all')
  const [level, setLevel] = useState<Filter<Level>>('all')

  const open = PROBLEMS.find((p) => p.id === openId)
  if (open) return <ProblemView problem={open} onBack={() => setOpenId(null)} />

  const list = PROBLEMS.filter(
    (p) => (subject === 'all' || p.subject === subject) && (exam === 'all' || p.exam === exam) && (level === 'all' || p.level === level),
  )

  return (
    <main className="screen">
      <h1>入試トレーニング</h1>
      <Chips label="教科" value={subject} onChange={setSubject} options={SUBJECT_LABEL} />
      <Chips label="試験" value={exam} onChange={setExam} options={EXAM_LABEL} />
      <Chips label="レベル" value={level} onChange={setLevel} options={LEVEL_LABEL} numeric />
      <ul className="list">
        {list.map((p) => (
          <li key={p.id}>
            <button className="card item" onClick={() => setOpenId(p.id)}>
              <span className="meta">
                {SUBJECT_LABEL[p.subject]} · {EXAM_LABEL[p.exam]} · {LEVEL_LABEL[p.level]}
              </span>
              <RichText text={p.statement} />
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="meta">該当する問題がありません</li>}
      </ul>
    </main>
  )
}

function Chips<T extends string | number>({
  label, value, onChange, options, numeric,
}: {
  label: string
  value: Filter<T>
  onChange: (v: Filter<T>) => void
  options: Record<T, string>
  numeric?: boolean
}) {
  return (
    <div className="chips" role="group" aria-label={label}>
      <button className={value === 'all' ? 'chip on' : 'chip'} onClick={() => onChange('all')}>{label}: すべて</button>
      {(Object.keys(options) as string[]).map((k) => {
        const key = (numeric ? Number(k) : k) as T
        return (
          <button key={k} className={value === key ? 'chip on' : 'chip'} onClick={() => onChange(key)}>
            {options[key]}
          </button>
        )
      })}
    </div>
  )
}
