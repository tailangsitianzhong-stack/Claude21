import { useState } from 'react'
import { checkAnswer, type AnswerInput as Value, type CheckResult } from '../lib/check'
import type { Problem } from '../types'
import { AnswerInput } from './AnswerInput'

/** 単元別の1問用。入力して「答え合わせ」で即判定する */
export function AnswerForm({ problem }: { problem: Problem }) {
  const answer = problem.answer
  const [value, setValue] = useState<Value>(answer.type === 'mark' ? {} : '')
  const [result, setResult] = useState<CheckResult | undefined>()
  const [busy, setBusy] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      setResult(await checkAnswer(answer, value))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      <AnswerInput
        answer={answer}
        value={value}
        result={result}
        onChange={(v) => {
          setValue(v)
          setResult(undefined)
        }}
      />
      <button className="primary" data-keep-visible disabled={busy} onClick={submit}>答え合わせ</button>
      {result?.correct === true && <p className="ok">正解です</p>}
      {result?.correct === false && <p className="ng">もう一度考えてみよう</p>}
    </section>
  )
}
