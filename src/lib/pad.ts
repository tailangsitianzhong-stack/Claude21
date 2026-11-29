/** 計算用紙（手書き）のデータと描画。座標は用紙の幅を 1 とした相対値で保存し、画面サイズが変わっても形が崩れない */

export type PadColor = 'ink' | 'red' | 'blue'
export type PadTool = 'pen' | 'eraser'

export interface Stroke {
  tool: PadTool
  color: PadColor
  /** 太さ。幅390pxの画面での px 値（描画時に用紙の幅に合わせて拡縮する） */
  w: number
  /** x, y, x, y, ... （用紙の幅を 1 とした相対座標） */
  pts: number[]
}

export type Pages = Stroke[][]

export const MAX_PAGES = 10
export const REF_WIDTH = 390
export const ERASER_SCALE = 6

const KEY_PREFIX = 'nyushi.pad.'
const FINGER_KEY = 'nyushi.pad-finger'

export const problemPadKey = (problemId: string) => `problem-${problemId}`
export const examPadKey = (setId: string, startedAt: number) => `set-${setId}-${startedAt}`

function isStroke(v: unknown): v is Stroke {
  if (!v || typeof v !== 'object') return false
  const s = v as Stroke
  return (
    (s.tool === 'pen' || s.tool === 'eraser') &&
    (s.color === 'ink' || s.color === 'red' || s.color === 'blue') &&
    typeof s.w === 'number' &&
    Array.isArray(s.pts) &&
    s.pts.length >= 2 &&
    s.pts.length % 2 === 0 &&
    s.pts.every((n) => typeof n === 'number' && Number.isFinite(n))
  )
}

/** 保存済みの用紙を読む。壊れたデータ・未保存は空の1ページにする */
export function loadPad(key: string): Pages {
  try {
    const raw = localStorage.getItem(KEY_PREFIX + key)
    if (!raw) return [[]]
    const data: unknown = JSON.parse(raw)
    if (!Array.isArray(data) || data.length === 0) return [[]]
    const pages = data.slice(0, MAX_PAGES).map((p) => (Array.isArray(p) ? p.filter(isStroke) : []))
    return pages.length > 0 ? pages : [[]]
  } catch {
    return [[]]
  }
}

export function savePad(key: string, pages: Pages) {
  try {
    const empty = pages.every((p) => p.length === 0)
    if (empty) localStorage.removeItem(KEY_PREFIX + key)
    else localStorage.setItem(KEY_PREFIX + key, JSON.stringify(pages))
  } catch {
    /* 保存できない環境でも、書くことはできる */
  }
}

export function clearPad(key: string) {
  try {
    localStorage.removeItem(KEY_PREFIX + key)
  } catch {
    /* noop */
  }
}

export const loadFinger = (): boolean => {
  try {
    return localStorage.getItem(FINGER_KEY) !== 'off'
  } catch {
    return true
  }
}

export function saveFinger(on: boolean) {
  try {
    localStorage.setItem(FINGER_KEY, on ? 'on' : 'off')
  } catch {
    /* noop */
  }
}

/** 近すぎる点は捨てる（データ量を抑える）。追加したら true */
export function addPoint(pts: number[], x: number, y: number, minDist = 0.0015): boolean {
  const n = pts.length
  if (n >= 2) {
    const dx = x - pts[n - 2]
    const dy = y - pts[n - 1]
    if (dx * dx + dy * dy < minDist * minDist) return false
  }
  pts.push(round(x), round(y))
  return true
}

const round = (v: number) => Math.round(v * 10000) / 10000

/** 画面の配色。ライト/ダークで見やすい色に変える */
export function padColors(dark: boolean): Record<PadColor, string> {
  return dark
    ? { ink: '#e8ebf2', red: '#ff8787', blue: '#74c0fc' }
    : { ink: '#1d2433', red: '#e03131', blue: '#1c7ed6' }
}

type Ctx = CanvasRenderingContext2D

/** 線の一部（from の次の点から to まで）を描く。描画中の追記にも、全体の再描画にも使う */
export function drawSegment(ctx: Ctx, s: Stroke, width: number, colors: Record<PadColor, string>, from = 0) {
  const lw = Math.max(1, s.w * (width / REF_WIDTH)) * (s.tool === 'eraser' ? ERASER_SCALE : 1)
  ctx.save()
  ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over'
  ctx.strokeStyle = colors[s.color]
  ctx.lineWidth = lw
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  const n = s.pts.length / 2
  const start = Math.max(0, from - 1)
  ctx.moveTo(s.pts[start * 2] * width, s.pts[start * 2 + 1] * width)
  if (n === 1) ctx.lineTo(s.pts[0] * width + 0.01, s.pts[1] * width) // 点
  for (let i = start + 1; i < n; i++) ctx.lineTo(s.pts[i * 2] * width, s.pts[i * 2 + 1] * width)
  ctx.stroke()
  ctx.restore()
}

export function redraw(ctx: Ctx, strokes: Stroke[], width: number, height: number, colors: Record<PadColor, string>) {
  ctx.clearRect(0, 0, width, height)
  for (const s of strokes) drawSegment(ctx, s, width, colors)
}
