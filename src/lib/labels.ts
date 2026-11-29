import type { ExamType, Level, Subject } from '../types.ts'

export const SUBJECT_LABEL: Record<Subject, string> = {
  math: '数学',
  physics: '物理',
  chemistry: '化学',
}

export const SUBJECT_ICON: Record<Subject, string> = {
  math: '📐',
  physics: '⚛️',
  chemistry: '🧪',
}

export const EXAM_LABEL: Record<ExamType, string> = {
  kyotsu: '共通テスト',
  national: '国公立',
  private: '私立',
  univ: '大学別',
}

/**
 * 単元別の試験選択に出す区分（大学別は後日追加）。
 * 共通テストは「共通テスト演習」（時間を計って大問を解く）に一本化したため、ここには出さない
 */
export const EXAM_CHOICES: ExamType[] = ['national', 'private']

/** 国公立・私立はレベルを選ぶ。共通テストは選ばない */
export const EXAM_HAS_LEVEL: Record<ExamType, boolean> = {
  kyotsu: false,
  national: true,
  private: true,
  univ: true,
}

export const LEVEL_LABEL: Record<Level, string> = {
  1: '基礎',
  2: '標準',
  3: '応用',
  4: '発展',
  5: '難関',
}

export const LEVEL_DESC: Record<Level, string> = {
  1: '教科書の例題レベル',
  2: '入試の標準問題',
  3: '典型パターンの応用',
  4: '思考力が問われる問題',
  5: '難関大の記述レベル',
}

export const LEVELS: Level[] = [1, 2, 3, 4, 5]

export const SKILL_LABEL = {
  knowledge: '知識',
  technique: '技術',
} as const
