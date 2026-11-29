import { useCallback, useEffect, useState } from 'react'
import type { ExamType, Level, Subject } from '../types.ts'

/** 画面の位置。教科 → 試験 → レベル → 問題 の順に絞り込む */
export interface Nav {
  subject?: Subject
  exam?: ExamType
  level?: Level
  problemId?: string
  /** 共通テスト演習モード */
  practice?: boolean
  setId?: string
  screen?: 'run' | 'result'
  attemptId?: string
  /** 復習モード。partKey は復習中の共テ演習の小問（`大問id:小問id`） */
  review?: boolean
  partKey?: string
}

/**
 * 画面の位置をブラウザ履歴に載せる。
 * スマホの「戻るスワイプ」で1つ前の画面に戻れる（アプリが閉じない）。
 */
export function useNav() {
  const [nav, setNav] = useState<Nav>(() => (history.state?.nav as Nav | undefined) ?? {})

  useEffect(() => {
    const onPop = (e: PopStateEvent) => setNav((e.state?.nav as Nav | undefined) ?? {})
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [nav])

  /** replace: true なら履歴を積まず置き換える（演習終了後に「戻る」で試験画面へ戻らないようにする） */
  const go = useCallback((next: Nav, opts?: { replace?: boolean }) => {
    if (opts?.replace) history.replaceState({ nav: next }, '')
    else history.pushState({ nav: next }, '')
    setNav(next)
  }, [])

  return [nav, go] as const
}
