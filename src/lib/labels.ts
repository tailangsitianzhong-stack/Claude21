import type { ExamType, Level, Subject } from '../types'

export const SUBJECT_LABEL: Record<Subject, string> = {
  math: '数学',
  physics: '物理',
  chemistry: '化学',
}

export const EXAM_LABEL: Record<ExamType, string> = {
  kyotsu: '共通テスト',
  national: '国公立',
  private: '私立',
  univ: '大学別',
}

export const LEVEL_LABEL: Record<Level, string> = {
  1: '基礎',
  2: '標準',
  3: '応用',
  4: '発展',
  5: '難関',
}
