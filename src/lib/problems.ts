import type { Problem } from '../types'

// src/data/problems/*.json を自動で読み込む（ファイルを足すだけで登録される）
const modules = import.meta.glob<Problem>('../data/problems/*.json', { eager: true, import: 'default' })

export const PROBLEMS: Problem[] = Object.values(modules).sort((a, b) => a.id.localeCompare(b.id))
