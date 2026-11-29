import type { Problem } from '../types'
import { EXAM_CHOICES } from './labels'

// src/data/problems/*.json を自動で読み込む（ファイルを足すだけで登録される）
const modules = import.meta.glob<Problem>('../data/problems/*.json', { eager: true, import: 'default' })

export const PROBLEMS: Problem[] = Object.values(modules).sort((a, b) => a.id.localeCompare(b.id))

/** 単元別の画面に出す問題。共通テスト形式（exam: kyotsu）の単元別問題は、今は一覧に出さない（データは残す） */
export const UNIT_PROBLEMS: Problem[] = PROBLEMS.filter((p) => EXAM_CHOICES.includes(p.exam))
