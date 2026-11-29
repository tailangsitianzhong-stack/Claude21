import { lazy, Suspense, useState } from 'react'
import { checkAnswer, type CheckResult } from '../lib/check'
import type { Problem } from '../types'
import { RichText } from './RichText'

// MathLive と式の判定は重いので、式で答える問題を開いた時だけ読み込む
const MathInput = lazy(() => import('./MathInput'))

export function AnswerForm({ problem }: { problem: Problem }) {
  const answer = problem.answer
  const [text, setText] = useState('')
  const [digits, setDigits] = useState<Record<string, string>>({})
  const [result, setResult] = useState<CheckResult | undefined>()
  const [busy, setBusy] = useState(false)

  const edit = (fn: () => void) => {
    fn()
    setResult(undefined)
  }

  const submit = async () => {
    setBusy(true)
    try {
      setResult(await checkAnswer(answer, answer.type === 'mark' ? digits : text))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="card">
      {answer.type === 'number' && (
        <label className="field">
          答え{answer.unit ? `（${answer.unit}）` : ''}
          <input
            inputMode="decimal"
            value={text}
            onChange={(e) => edit(() => setText(e.target.value))}
            placeholder="数値（分数は 3/4）"
          />
        </label>
      )}

      {answer.type === 'expr' && (
        <div className="field">
          <span>答え（式で入力）</span>
          <Suspense fallback={<div className="mathinput-loading">入力欄を読み込み中…</div>}>
            <MathInput onChange={(v) => edit(() => setText(v))} />
          </Suspense>
        </div>
      )}

      {answer.type === 'choice' && (
        <div className="options" role="radiogroup" aria-label="選択肢">
          {answer.choices.map((c) => (
            <button
              key={c}
              role="radio"
              aria-checked={text === c}
              className={text === c ? 'option on' : 'option'}
              onClick={() => edit(() => setText(c))}
            >
              <RichText text={c} />
            </button>
          ))}
        </div>
      )}

      {answer.type === 'mark' && (
        <div className="blanks">
          {answer.blanks.map((b) => {
            const state = result?.blanks ? (result.blanks[b.label] ? 'right' : 'wrong') : ''
            return (
              <label key={b.label} className="blank-row">
                <span className="blank-label">{b.label}</span>
                <input
                  className={`blank-input ${state}`}
                  inputMode="numeric"
                  maxLength={b.label.length}
                  style={{ width: `${b.label.length * 2.4 + 1.2}rem` }}
                  value={digits[b.label] ?? ''}
                  onChange={(e) =>
                    edit(() => setDigits({ ...digits, [b.label]: e.target.value.normalize('NFKC').replace(/\D/g, '') }))
                  }
                />
                {state && <span className={state}>{state === 'right' ? '○' : '×'}</span>}
              </label>
            )
          })}
        </div>
      )}

      <button className="primary" disabled={busy} onClick={submit}>答え合わせ</button>
      {result?.correct === true && <p className="ok">正解です</p>}
      {result?.correct === false && <p className="ng">もう一度考えてみよう</p>}
    </section>
  )
}
