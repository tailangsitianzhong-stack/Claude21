import { useState } from 'react'
import { checkAnswer } from '../lib/check'
import { EXAM_LABEL, LEVEL_LABEL, SUBJECT_LABEL } from '../lib/labels'
import type { Problem } from '../types'
import { RichText, Tex } from './RichText'

export function ProblemView({ problem, onBack }: { problem: Problem; onBack: () => void }) {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<boolean | null | undefined>(undefined)
  const [showSteps, setShowSteps] = useState(false)

  const unit = problem.answer.type === 'number' ? problem.answer.unit : undefined

  return (
    <main className="screen">
      <button className="back" onClick={onBack}>← 一覧へ</button>
      <h1 className="problem-title"><RichText text={problem.title} /></h1>
      <p className="meta">目標: {problem.goal}</p>
      <p className="meta">
        {SUBJECT_LABEL[problem.subject]} / {problem.unit} / {EXAM_LABEL[problem.exam]} / {LEVEL_LABEL[problem.level]}
      </p>
      <section className="card statement">
        <RichText text={problem.statement} />
      </section>

      <section className="card">
        <label className="field">
          答え{unit ? `（${unit}）` : ''}
          <input
            inputMode="decimal"
            value={input}
            onChange={(e) => { setInput(e.target.value); setResult(undefined) }}
            placeholder="数値を入力"
          />
        </label>
        <button className="primary" onClick={() => setResult(checkAnswer(problem.answer, input))}>答え合わせ</button>
        {result === true && <p className="ok">正解です</p>}
        {result === false && <p className="ng">もう一度考えてみよう</p>}
      </section>

      <button className="secondary" onClick={() => setShowSteps((v) => !v)}>
        {showSteps ? '解説を隠す' : '途中式つき解説を見る'}
      </button>
      {showSteps && (
        <ol className="steps">
          {problem.steps.map((s, i) => (
            <li key={i} className="card">
              <h3>{s.title}</h3>
              <p><RichText text={s.text} /></p>
              {s.tex && <Tex tex={s.tex} />}
            </li>
          ))}
        </ol>
      )}
    </main>
  )
}
