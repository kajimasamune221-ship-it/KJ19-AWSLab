/**
 * KJ19-AWSLab のデータ型（CLAUDE.md 3章）。
 * コンテンツはすべて src/data 配下の JSON で持ち、この型に合わせる。
 */

/** 試験レベル。CLF＝クラウドプラクティショナー（基礎）、SAA＝ソリューションアーキテクト – アソシエイト */
export type Level = 'CLF' | 'SAA'

export const LEVELS: Level[] = ['CLF', 'SAA']

export const LEVEL_LABEL: Record<Level, string> = {
  CLF: 'クラウドプラクティショナー',
  SAA: 'ソリューションアーキテクト',
}

/** 短い呼び名（バッジ・ボタン用） */
export const LEVEL_SHORT: Record<Level, string> = {
  CLF: 'CLF',
  SAA: 'SAA',
}

/** ロードマップの段階 */
export interface Stage {
  no: number
  title: string
  /** 段階の説明（1〜2文） */
  desc: string
}

/** 単元（ロードマップの1マス）。1単元に1つのレッスンと、その単元の練習問題がある */
export interface Unit {
  id: string // "u05"
  title: string
  stage: number
  levels: Level[]
  /** 対応する試験のドメイン（例 "CLF-3"・"SAA-2"） */
  domains: string[]
  /** 先に学んでおく単元 */
  prerequisites: string[]
  /** ロードマップに出す一言（何を学ぶか） */
  summary: string
}

/** レッスン（単元ごとに1つ。id は単元の id と同じ） */
export interface Lesson {
  id: string // "u05"
  title: string
  levels: Level[]
  blocks: Block[]
  quizIds: string[] // 小テストの問題ID（5問）
}

export type Block =
  | { type: 'text'; md: string }
  | { type: 'figure'; component: string; caption: string }
  | { type: 'animation'; component: string; caption: string; steps: string[] }
  /** 用語カード。service はサービス名（用語辞典で「サービス」に分類する） */
  | { type: 'term'; term: string; reading?: string; en?: string; desc: string; service?: boolean }
  | { type: 'check'; questionId: string }

/** single＝1つ選ぶ（4択）／multi＝複数選ぶ（5択以上から2〜3つ。問題文に「2つ選択」などと書く） */
export type QuestionFormat = 'single' | 'multi'

/** 問題 */
export interface Question {
  id: string // "q-u05-001"
  levels: Level[]
  /** 単元の id */
  unit: string
  /** 対応する試験のドメイン（例 "CLF-3"・"SAA-2"） */
  domains: string[]
  format: QuestionFormat
  stem: string // 問題文（Markdown 可）
  figure?: string // 図のコンポーネント名
  choices: string[] // A〜（single は4つ、multi は5つ以上）
  /** single は正答の番号、multi は正答の番号の配列（昇順） */
  answer: number | number[]
  explanation: string
  /** 各選択肢がなぜ正しい／誤りか（全選択肢に必須） */
  choiceNotes: string[]
  difficulty: 1 | 2 | 3
  source: 'original'
}

/** 段階ごとの確認テスト */
export interface StageTest {
  id: string // "s1-test"
  stage: number
  title: string
  questionIds: string[]
}

export const CHOICE_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'] as const

/** multi のとき、いくつ選ぶか */
export function selectCount(q: Question): number {
  return Array.isArray(q.answer) ? q.answer.length : 1
}
