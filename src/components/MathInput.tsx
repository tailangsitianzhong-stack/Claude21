import { MathfieldElement } from 'mathlive'
import { useEffect, useRef } from 'react'

// フォントは KaTeX の CSS（読み込み済み）と共通。効果音は使わない
MathfieldElement.fontsDirectory = null
MathfieldElement.soundsDirectory = null

let keyboardPaddingReady = false
function setupKeyboardPadding() {
  if (keyboardPaddingReady) return
  keyboardPaddingReady = true
  const kb = window.mathVirtualKeyboard
  // 仮想キーボードが画面下を覆う分だけ余白を足し、答え合わせボタンが隠れないようスクロールする
  kb.addEventListener('geometrychange', () => {
    const h = kb.boundingRect.height
    document.body.style.paddingBottom = `${h}px`
    if (h <= 0) return
    // 「答え合わせ」ボタンがあればそれを、なければ入力中の欄を、キーボードの上に出す
    const target = document.querySelector('[data-keep-visible]') ?? document.activeElement
    if (!target) return
    const hidden = target.getBoundingClientRect().bottom - (window.innerHeight - h) + 12
    if (hidden > 0) window.scrollBy({ top: hidden, behavior: 'smooth' })
  })
}

/** スマホ向けの数式入力欄（MathLive の仮想キーボード付き） */
export default function MathInput({ onChange, initial = '', disabled = false }: {
  onChange: (latex: string) => void
  initial?: string
  disabled?: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const cb = useRef(onChange)
  useEffect(() => {
    cb.current = onChange
  })

  useEffect(() => {
    const mf = new MathfieldElement()
    mf.mathVirtualKeyboardPolicy = 'auto' // タッチ端末では入力欄にフォーカスすると仮想キーボードが出る
    mf.setAttribute('aria-label', '数式で答えを入力')
    mf.value = initial
    mf.disabled = disabled
    mf.addEventListener('input', () => cb.current(mf.value))
    host.current?.appendChild(mf)
    setupKeyboardPadding()
    return () => mf.remove()
  // eslint-disable-next-line react-hooks/exhaustive-deps -- 入力欄は最初の1回だけ作る（initial/disabled は作成時の値）
  }, [])

  return <div ref={host} className="mathinput" />
}
