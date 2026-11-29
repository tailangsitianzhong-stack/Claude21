import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  loadFinger, loadPad, MAX_PAGES, saveFinger, savePad, type PadColor, type PadTool, type Pages, type Stroke,
} from '../../lib/pad'
import { PadCanvas } from './PadCanvas'

const WIDTHS = { thin: 2, thick: 4 } as const
const COLORS: { id: PadColor; label: string }[] = [
  { id: 'ink', label: '黒' },
  { id: 'red', label: '赤' },
  { id: 'blue', label: '青' },
]

/**
 * 計算用紙。画面いっぱいに開き、指・ペンで書ける。書いた内容は端末に自動保存される。
 * reference: 問題文（「問題を見る」で開く）  topRight: 上部右側（演習中は残り時間）
 */
export function ScratchPad({ storageKey, title = '計算用紙', reference, topRight, onClose }: {
  storageKey: string
  title?: string
  reference?: ReactNode
  topRight?: ReactNode
  onClose: () => void
}) {
  const [pages, setPages] = useState<Pages>(() => loadPad(storageKey))
  const [page, setPage] = useState(0)
  const [redo, setRedo] = useState<Stroke[]>([])
  const [tool, setTool] = useState<PadTool>('pen')
  const [color, setColor] = useState<PadColor>('ink')
  const [width, setWidth] = useState<keyof typeof WIDTHS>('thin')
  const [finger, setFinger] = useState(loadFinger)
  const [showRef, setShowRef] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const pagesRef = useRef(pages)
  const pageRef = useRef(page)

  useEffect(() => {
    pagesRef.current = pages
    pageRef.current = page
  })

  // 開いている間はうしろの画面をスクロールさせない
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  const update = (next: Pages) => {
    setPages(next)
    savePad(storageKey, next)
  }

  const commit = (s: Stroke) => {
    const next = pagesRef.current.map((p, i) => (i === pageRef.current ? [...p, s] : p))
    setRedo([])
    update(next)
  }

  const strokes = pages[page] ?? []

  const undo = () => {
    if (strokes.length === 0) return
    setRedo((r) => [...r, strokes[strokes.length - 1]])
    update(pages.map((p, i) => (i === page ? p.slice(0, -1) : p)))
  }

  const redoStroke = () => {
    const s = redo[redo.length - 1]
    if (!s) return
    setRedo((r) => r.slice(0, -1))
    update(pages.map((p, i) => (i === page ? [...p, s] : p)))
  }

  const clearPage = () => {
    if (!confirmClear) {
      setConfirmClear(true)
      window.setTimeout(() => setConfirmClear(false), 3000)
      return
    }
    setConfirmClear(false)
    setRedo([])
    update(pages.map((p, i) => (i === page ? [] : p)))
  }

  const goPage = (i: number) => {
    setPage(i)
    setRedo([])
  }

  const addPage = () => {
    if (pages.length >= MAX_PAGES) return
    update([...pages, []])
    goPage(pages.length)
  }

  const toggleFinger = () => {
    setFinger((f) => {
      saveFinger(!f)
      return !f
    })
  }

  return (
    <div className="pad" role="dialog" aria-label={title}>
      <div className="pad-top">
        <strong>{title}</strong>
        <span className="pad-top-right">{topRight}</span>
        <button className="pad-btn" onClick={onClose}>閉じる</button>
      </div>

      {reference && (
        <div className="pad-ref">
          <button className="pad-ref-toggle" aria-expanded={showRef} onClick={() => setShowRef((v) => !v)}>
            {showRef ? '問題を隠す ▴' : '問題を見る ▾'}
          </button>
          {showRef && <div className="pad-ref-body">{reference}</div>}
        </div>
      )}

      <PadCanvas
        strokes={strokes}
        tool={tool}
        color={color}
        width={WIDTHS[width]}
        finger={finger}
        onCommit={commit}
      />

      <div className="pad-tools">
        <div className="pad-row">
          <button className="pad-btn" aria-pressed={tool === 'pen'} onClick={() => setTool('pen')}>ペン</button>
          <button className="pad-btn" aria-pressed={tool === 'eraser'} onClick={() => setTool('eraser')}>消しゴム</button>
          <span className="pad-sep" />
          {COLORS.map((c) => (
            <button
              key={c.id}
              className={`pad-color ${c.id}`}
              aria-label={`${c.label}色`}
              aria-pressed={tool === 'pen' && color === c.id}
              onClick={() => {
                setColor(c.id)
                setTool('pen')
              }}
            />
          ))}
          <span className="pad-sep" />
          <button className="pad-btn" aria-pressed={width === 'thick'} onClick={() => setWidth(width === 'thin' ? 'thick' : 'thin')}>
            {width === 'thin' ? '細' : '太'}
          </button>
        </div>
        <div className="pad-row">
          <button className="pad-btn" onClick={undo} disabled={strokes.length === 0} aria-label="1つ戻す">↶</button>
          <button className="pad-btn" onClick={redoStroke} disabled={redo.length === 0} aria-label="やり直し">↷</button>
          <button className={`pad-btn ${confirmClear ? 'danger' : ''}`} onClick={clearPage} disabled={strokes.length === 0}>
            {confirmClear ? 'もう一度押すと全消去' : '全消去'}
          </button>
          <span className="pad-sep" />
          <button className="pad-btn" onClick={() => goPage(page - 1)} disabled={page === 0} aria-label="前のページ">◀</button>
          <span className="pad-page" aria-live="polite">{page + 1} / {pages.length}</span>
          <button className="pad-btn" onClick={() => goPage(page + 1)} disabled={page >= pages.length - 1} aria-label="次のページ">▶</button>
          <button className="pad-btn" onClick={addPage} disabled={pages.length >= MAX_PAGES} aria-label="ページを追加">＋</button>
        </div>
        <div className="pad-row pad-note">
          <button className="pad-btn" aria-pressed={!finger} onClick={toggleFinger}>
            {finger ? '指でも書く' : 'ペンのみ'}
          </button>
          <span className="meta">書いた内容は自動で保存されます</span>
        </div>
      </div>
    </div>
  )
}
