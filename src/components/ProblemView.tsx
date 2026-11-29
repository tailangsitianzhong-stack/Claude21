import { useState } from 'react'
import { EXAM_LABEL, LEVEL_LABEL, SUBJECT_LABEL } from '../lib/labels'
import type { Problem } from '../types'
import { problemPadKey } from '../lib/pad'
import { AnswerForm } from './AnswerForm'
import { ScratchPad } from './pad/ScratchPad'
import { RichText, Tex } from './RichText'

export function ProblemView({ problem, onBack }: { problem: Problem; onBack: () => void }) {
  const [showSteps, setShowSteps] = useState(false)
  const [padOpen, setPadOpen] = useState(false)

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

      <button className="pad-open" onClick={() => setPadOpen(true)}>✏️ 計算用紙を開く</button>

      <AnswerForm key={problem.id} problem={problem} />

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
      {padOpen && (
        <ScratchPad
          storageKey={problemPadKey(problem.id)}
          reference={<RichText text={problem.statement} />}
          onClose={() => setPadOpen(false)}
        />
      )}
    </main>
  )
}
