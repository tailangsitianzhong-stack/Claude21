import { lazy, Suspense } from 'react'
import type { AnswerInput as Value, CheckResult } from '../lib/check'
import type { Answer } from '../types'
import { RichText } from './RichText'

// MathLive は重いので、式で答える問題を開いた時だけ読み込む
const MathInput = lazy(() => import('./MathInput'))

/** 答えの入力欄（種類ごと）。判定はしない。問題画面と演習画面で共通に使う */
export function AnswerInput({ answer, value, onChange, result, disabled }: {
  answer: Answer
  value: Value
  onChange: (v: Value) => void
  /** 答え合わせ後の表示用（mark の空欄ごとの○×） */
  result?: CheckResult
  disabled?: boolean
}) {
  const text = typeof value === 'string' ? value : ''
  const digits = typeof value === 'string' ? {} : value

  if (answer.type === 'number') {
    return (
      <label className="field">
        答え{answer.unit ? `（${answer.unit}）` : ''}
        <input
          inputMode="decimal"
          disabled={disabled}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder="数値（分数は 3/4）"
        />
      </label>
    )
  }

  if (answer.type === 'expr') {
    return (
      <div className="field">
        <span>答え（式で入力）</span>
        <Suspense fallback={<div className="mathinput-loading">入力欄を読み込み中…</div>}>
          <MathInput onChange={(v) => onChange(v)} initial={text} disabled={disabled} />
        </Suspense>
      </div>
    )
  }

  if (answer.type === 'choice') {
    return (
      <div className="options" role="radiogroup" aria-label="選択肢">
        {answer.choices.map((c, i) => (
          <button
            key={c}
            role="radio"
            aria-checked={text === c}
            disabled={disabled}
            className={text === c ? 'option on' : 'option'}
            onClick={() => onChange(c)}
          >
            <span className="option-no">{'①②③④⑤⑥⑦⑧'[i] ?? i + 1}</span>
            <RichText text={c} />
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="blanks">
      {answer.blanks.map((b) => {
        const state = result?.blanks ? (result.blanks[b.label] ? 'right' : 'wrong') : ''
        return (
          <label key={b.label} className="blank-row">
            <span className="blank-label">{b.label}</span>
            <input
              className={`blank-input ${state}`}
              inputMode="numeric"
              disabled={disabled}
              maxLength={b.label.length}
              style={{ width: `${b.label.length * 2.4 + 1.2}rem` }}
              value={digits[b.label] ?? ''}
              onChange={(e) => onChange({ ...digits, [b.label]: e.target.value.normalize('NFKC').replace(/\D/g, '') })}
            />
            {state && <span className={state}>{state === 'right' ? '○' : '×'}</span>}
          </label>
        )
      })}
    </div>
  )
}
