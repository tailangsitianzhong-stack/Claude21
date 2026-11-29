import { useState } from 'react'
import { checkAnswer, type AnswerInput as Value, type CheckResult } from '../../lib/check'
import { problemPadKey } from '../../lib/pad'
import { parsePartNavKey, recordResult } from '../../lib/review'
import { SETS } from '../../lib/sets'
import { AnswerInput } from '../AnswerInput'
import { ScratchPad } from '../pad/ScratchPad'
import { RichText, Tex } from '../RichText'

/** 共テ演習の小問を、時間なしで解き直す（共通の問題文つき）。結果は復習の記録に反映される */
export function PartPractice({ partKey }: { partKey: string }) {
  const ids = parsePartNavKey(partKey)
  const set = SETS.find((s) => s.id === ids?.setId)
  const part = set?.parts.find((p) => p.id === ids?.partId)
  const [value, setValue] = useState<Value>(part?.answer.type === 'mark' ? {} : '')
  const [result, setResult] = useState<CheckResult | undefined>()
  const [busy, setBusy] = useState(false)
  const [steps, setSteps] = useState(false)
  const [padOpen, setPadOpen] = useState(false)

  if (!set || !part) {
    return (
      <main className="screen">
        <button className="back" onClick={() => history.back()}>← 戻る</button>
        <p className="empty">この小問は見つかりません。</p>
      </main>
    )
  }

  const submit = async () => {
    setBusy(true)
    try {
      const r = await checkAnswer(part.answer, value)
      setResult(r)
      recordResult({ kind: 'part', setId: set.id, partId: part.id }, r.correct)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="screen">
      <button className="back" onClick={() => history.back()}>← 戻る</button>
      <h1 className="problem-title">{set.title} {part.label}</h1>
      <p className="meta">目標: {part.goal}</p>
      <section className="card statement"><RichText text={set.stem} /></section>
      <section className="card part">
        <p className="part-statement"><RichText text={part.statement} /></p>
        <p className="meta">{part.points}点</p>
      </section>

      <button className="pad-open" onClick={() => setPadOpen(true)}>✏️ 計算用紙を開く</button>

      <section className="card">
        <AnswerInput
          answer={part.answer}
          value={value}
          result={result}
          onChange={(v) => {
            setValue(v)
            setResult(undefined)
          }}
        />
        <button className="primary" data-keep-visible disabled={busy} onClick={submit}>答え合わせ</button>
        {result?.correct === true && <p className="ok">正解です。この小問は克服になりました</p>}
        {result?.correct === false && <p className="ng">もう一度考えてみよう</p>}
      </section>

      <button className="secondary" onClick={() => setSteps((v) => !v)}>
        {steps ? '解説を隠す' : '途中式つき解説を見る'}
      </button>
      {steps && (
        <ol className="steps">
          {part.steps.map((s, i) => (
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
          storageKey={problemPadKey(`${set.id}-${part.id}`)}
          reference={<><p><RichText text={set.stem} /></p><p><RichText text={part.statement} /></p></>}
          onClose={() => setPadOpen(false)}
        />
      )}
    </main>
  )
}
