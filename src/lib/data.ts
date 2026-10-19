/**
 * src/data 配下の JSON をまとめて読み込む。
 * 本体の JS から切り離して別ファイル（vite.config.ts の codeSplitting で数個にまとめる）にし、
 * 起動時に loadData() で一度だけ読み込む。どのファイルも PWA でプリキャッシュされ、機内モードでも読める。
 * 画面からは同期的に使えるよう、読み込んだ中身を下の配列・Map に詰める（main.tsx は読み込み後に描画を始める）
 */
import { UNITS } from '../data/units'
import type { Lesson, Level, Question, StageTest } from './types'

const lessonLoaders = import.meta.glob<Lesson>('../data/lessons/*.json', { import: 'default' })
const questionLoaders = import.meta.glob<Question[]>('../data/questions/*.json', { import: 'default' })
const testLoaders = import.meta.glob<StageTest>('../data/tests/*.json', { import: 'default' })

export const LESSONS: Lesson[] = []
export const QUESTIONS: Question[] = []
export const STAGE_TESTS: StageTest[] = []

const questionMap = new Map<string, Question>()
const lessonMap = new Map<string, Lesson>()

let loading: Promise<void> | undefined

function loadAll<T>(loaders: Record<string, () => Promise<T>>): Promise<T[]> {
  return Promise.all(
    Object.keys(loaders)
      .sort()
      .map((k) => loaders[k]()),
  )
}

const unitOrder = new Map(UNITS.map((u, i) => [u.id, i]))

/** すべてのデータを読み込む（2回目以降は同じ Promise を返す） */
export function loadData(): Promise<void> {
  loading ??= Promise.all([loadAll(lessonLoaders), loadAll(questionLoaders), loadAll(testLoaders)]).then(([ls, qs, ts]) => {
    LESSONS.push(...ls.sort((a, b) => (unitOrder.get(a.id) ?? 999) - (unitOrder.get(b.id) ?? 999)))
    QUESTIONS.push(...qs.flat())
    STAGE_TESTS.push(...ts.sort((a, b) => a.stage - b.stage))
    for (const q of QUESTIONS) questionMap.set(q.id, q)
    for (const l of LESSONS) lessonMap.set(l.id, l)
  })
  return loading
}

export function getQuestion(id: string): Question | undefined {
  return questionMap.get(id)
}

export function getQuestions(ids: string[]): Question[] {
  return ids.map((id) => questionMap.get(id)).filter((q): q is Question => !!q)
}

/** 単元のレッスン（レッスンの id は単元の id と同じ） */
export function getLesson(unitId: string): Lesson | undefined {
  return lessonMap.get(unitId)
}

export function stageTestOf(stage: number): StageTest | undefined {
  return STAGE_TESTS.find((t) => t.stage === stage)
}

/** 段階の確認テスト専用の問題（演習には出さない。id が "q-s" で始まる） */
export function isStageTestQuestion(q: Question): boolean {
  return q.id.startsWith('q-s')
}

/** 単元の演習問題（レベルで絞り込み） */
export function practiceQuestions(unitId: string, level?: Level): Question[] {
  return QUESTIONS.filter((q) => q.unit === unitId && !isStageTestQuestion(q) && (!level || q.levels.includes(level)))
}
