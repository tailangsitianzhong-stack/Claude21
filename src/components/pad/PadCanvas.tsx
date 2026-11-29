import { memo, useCallback, useEffect, useRef } from 'react'
import { addPoint, drawSegment, padColors, redraw, type PadColor, type PadTool, type Stroke } from '../../lib/pad'

interface Props {
  strokes: Stroke[]
  tool: PadTool
  color: PadColor
  /** 太さ（幅390pxの画面での px） */
  width: number
  /** false のとき、指では書けない（ペンやマウスだけ）。手のひらが触れても書かれない */
  finger: boolean
  onCommit: (s: Stroke) => void
}

const isDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches

/** 手書きのキャンバス。Pointer Events で指・ペン・マウスに対応する */
export const PadCanvas = memo(function PadCanvas({ strokes, tool, color, width, finger, onCommit }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const size = useRef({ w: 0, h: 0 })
  const live = useRef<{ id: number; stroke: Stroke; drawn: number } | null>(null)
  const latest = useRef({ strokes, tool, color, width, finger, onCommit })

  useEffect(() => {
    latest.current = { strokes, tool, color, width, finger, onCommit }
  })

  const paint = useCallback(() => {
    const c = cv.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const dpr = window.devicePixelRatio || 1
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    redraw(ctx, latest.current.strokes, size.current.w, size.current.h, padColors(isDark()))
  }, [])

  // 大きさに合わせてキャンバスを作り直し、描き直す
  useEffect(() => {
    const el = wrap.current
    const c = cv.current
    if (!el || !c) return
    const fit = () => {
      const dpr = window.devicePixelRatio || 1
      const w = el.clientWidth
      const h = el.clientHeight
      size.current = { w, h }
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      c.style.width = `${w}px`
      c.style.height = `${h}px`
      paint()
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [paint])

  // 取り消し・ページ切替などで strokes が変わったら描き直す
  useEffect(() => {
    paint()
  }, [strokes, paint])

  const point = (e: { clientX: number; clientY: number }) => {
    const r = cv.current!.getBoundingClientRect()
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width] as const
  }

  const extend = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const l = live.current
    const ctx = cv.current?.getContext('2d')
    if (!l || !ctx) return
    const events = (e.nativeEvent.getCoalescedEvents?.() ?? []).length > 0 ? e.nativeEvent.getCoalescedEvents() : [e.nativeEvent]
    for (const ev of events) {
      const [x, y] = point(ev)
      addPoint(l.stroke.pts, x, y)
    }
    const n = l.stroke.pts.length / 2
    if (n > l.drawn) {
      const dpr = window.devicePixelRatio || 1
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      drawSegment(ctx, l.stroke, size.current.w, padColors(isDark()), l.drawn)
      l.drawn = n
    }
  }

  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = latest.current
    if (live.current) return // 書いている途中の別の指（手のひら・2本目）は無視する
    if (e.pointerType === 'touch' && !s.finger) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const [x, y] = point(e)
    const stroke: Stroke = { tool: s.tool, color: s.color, w: s.width, pts: [] }
    addPoint(stroke.pts, x, y)
    live.current = { id: e.pointerId, stroke, drawn: 0 }
    extend(e)
  }

  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (live.current?.id === e.pointerId) extend(e)
  }

  const finish = (e: React.PointerEvent<HTMLCanvasElement>, cancel: boolean) => {
    const l = live.current
    if (!l || l.id !== e.pointerId) return
    live.current = null
    if (cancel) {
      paint() // 途中の線を捨てる
      return
    }
    latest.current.onCommit(l.stroke)
  }

  return (
    <div ref={wrap} className="pad-canvas-wrap">
      <canvas
        ref={cv}
        className="pad-canvas"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={(e) => finish(e, false)}
        onPointerCancel={(e) => finish(e, true)}
      />
    </div>
  )
})
