export type Subject = 'math' | 'physics' | 'chemistry'

/** 試験区分。univ は「特定大学の出題傾向に合わせたオリジナル問題」 */
export type ExamType = 'kyotsu' | 'national' | 'private' | 'univ'

/** 1=基礎 2=標準 3=応用 4=発展 5=難関 */
export type Level = 1 | 2 | 3 | 4 | 5

export type Answer =
  | { type: 'number'; value: number; tolerance?: number; unit?: string }
  | { type: 'expr'; value: string } // LaTeX。判定は Phase 1 で MathLive Compute Engine
  | { type: 'choice'; value: string; choices: string[] }
  | { type: 'mark'; blanks: { label: string; value: string }[] } // 共通テスト風。ラベルの字数 = 桁数（ア=1桁、イウ=2桁）

export interface Step {
  title: string
  /** $...$ でインライン数式、\ce{} で化学式が書ける */
  text: string
  /** 独立行で表示する LaTeX（任意） */
  tex?: string
}

/** この問題で身につくもの。knowledge=知識・公式の理解、technique=解法・計算の技術 */
export type SkillType = 'knowledge' | 'technique'

export interface Problem {
  id: string
  /** 一覧に出すミニタイトル（20字程度。$...$ で数式可） */
  title: string
  /** 得たい目標。同じ文言の問題が一覧で1グループにまとまる（例: 部分積分を使いこなせる） */
  goal: string
  skillType: SkillType
  subject: Subject
  unit: string
  exam: ExamType
  level: Level
  /** exam が 'univ' のとき src/data/universities/<id>.json の id */
  universityProfile?: string
  statement: string
  answer: Answer
  steps: Step[]
  /** 出題の元。実際の過去問は収録しないため、常に original */
  source: 'original'
  /** 検算の方法。CI で検証する対象を決める */
  verification: {
    method: 'sympy' | 'numeric' | 'manual'
    note?: string
    /**
     * 問題文から答えを独立に計算する Python(sympy) のコード。最後に変数 result へ代入する。
     * number は数値、expr は式、mark は {ラベル: 数字} を返す。scripts/verify.py が答えと照合する
     */
    code?: string
  }
}

export interface UniversityProfile {
  id: string
  name: string
  /** 出題形式・頻出分野・難度分布などの傾向メモ（問題生成の指針に使う） */
  tendency: string
}
