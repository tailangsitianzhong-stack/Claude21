import type { ExamSet, Subject } from '../types.ts'

// src/data/sets/*.json を自動で読み込む（ファイルを足すだけで登録される）
const modules = import.meta.glob<ExamSet>('../data/sets/*.json', { eager: true, import: 'default' })

export const SETS: ExamSet[] = Object.values(modules).sort((a, b) => a.id.localeCompare(b.id))

export const setsOf = (subject: Subject) => SETS.filter((s) => s.subject === subject)
