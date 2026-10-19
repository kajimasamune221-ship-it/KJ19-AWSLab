/**
 * 保存層。localStorage への読み書きはすべてここを通す（将来のサーバ同期に備えて1か所に集約）。
 * プライベートモードや容量超過で例外が出ても画面は動き続けるよう、すべて try/catch で包む。
 */
import type { Level } from './types'

const PREFIX = 'kj19.'

/**
 * localStorage が使えないとき（プライベートモード・容量超過・無効化）の退避先。
 * 画面を閉じるまではここに保存して、模試や復習が続けられるようにする
 */
const memory = new Map<string, string>()

export function readJSON<T>(key: string, fallback: T): T {
  let raw: string | null | undefined
  try {
    raw = localStorage.getItem(PREFIX + key)
  } catch {
    raw = undefined
  }
  if (raw === undefined || raw === null) raw = memory.get(PREFIX + key) ?? null
  if (!raw) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  const text = JSON.stringify(value)
  try {
    localStorage.setItem(PREFIX + key, text)
    memory.delete(PREFIX + key)
    return true
  } catch {
    memory.set(PREFIX + key, text)
    return false
  }
}

export function removeKey(key: string): void {
  memory.delete(PREFIX + key)
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* 消せなくても致命的ではない */
  }
}

// ---- 学習レベル ----

export function getLevel(): Level {
  const v = readJSON<string>('level', 'CLF')
  return v === 'SAA' ? 'SAA' : 'CLF'
}

export function setLevel(level: Level): void {
  writeJSON('level', level)
}

// ---- 解答記録 ----

export interface AnswerRecord {
  attempts: number
  correct: number
  /** 直近の結果 */
  lastCorrect: boolean
  lastAt: number
}

export type AnswerLog = Record<string, AnswerRecord>

export function getAnswerLog(): AnswerLog {
  return readJSON<AnswerLog>('answers', {})
}

// ---- 復習キュー（間隔反復 1日→3日→7日→14日） ----

export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14]

export interface ReviewItem {
  /** REVIEW_INTERVALS_DAYS の何段目か */
  stage: number
  /** 次に出題する日時（ミリ秒） */
  due: number
}

export type ReviewQueue = Record<string, ReviewItem>

export function getReviewQueue(): ReviewQueue {
  return readJSON<ReviewQueue>('review', {})
}

/** n 日後の 0 時（日付で数えるので、夏時間の切り替わりでもずれない）。1日の区切りは 0 時 */
function startOfDayAfter(t: number, days: number): number {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + days)
  return d.getTime()
}

/**
 * 解答を記録し、復習キューを更新する。
 * 誤答 → 翌日に出題（段階リセット）。
 * キューにある問題に、出題日以降に正答 → 次の段階へ。14日の段階で正答したらキューから外す。
 * 出題日より前の正答（同じ日に何度も解いた など）では段階を進めない（間隔をあけて思い出すのが目的のため）
 */
export function recordAnswer(questionId: string, correct: boolean, now = Date.now()): void {
  const log = getAnswerLog()
  const prev = log[questionId]
  log[questionId] = {
    attempts: (prev?.attempts ?? 0) + 1,
    correct: (prev?.correct ?? 0) + (correct ? 1 : 0),
    lastCorrect: correct,
    lastAt: now,
  }
  writeJSON('answers', log)

  const queue = getReviewQueue()
  const item = queue[questionId]
  if (!correct) {
    queue[questionId] = { stage: 0, due: startOfDayAfter(now, REVIEW_INTERVALS_DAYS[0]) }
  } else if (item && now >= item.due) {
    const next = item.stage + 1
    if (next >= REVIEW_INTERVALS_DAYS.length) delete queue[questionId]
    else queue[questionId] = { stage: next, due: startOfDayAfter(now, REVIEW_INTERVALS_DAYS[next]) }
  }
  writeJSON('review', queue)
}

/** 問題データから消えた問題を復習キューから外す（起動時に呼ぶ） */
export function pruneReviewQueue(validIds: Set<string>): void {
  const queue = getReviewQueue()
  const kept = Object.fromEntries(Object.entries(queue).filter(([id]) => validIds.has(id)))
  if (Object.keys(kept).length !== Object.keys(queue).length) writeJSON('review', kept)
}

/** 今日復習すべき問題ID */
export function dueReviewIds(now = Date.now()): string[] {
  const queue = getReviewQueue()
  return Object.entries(queue)
    .filter(([, v]) => v.due <= now)
    .sort((a, b) => a[1].due - b[1].due)
    .map(([id]) => id)
}

// ---- レッスンの既読 ----

export function getCompletedLessons(): string[] {
  return readJSON<string[]>('lessonsDone', [])
}

export function markLessonDone(lessonId: string): void {
  const done = new Set(getCompletedLessons())
  done.add(lessonId)
  writeJSON('lessonsDone', [...done])
}

// ---- 模擬試験 ----

export type MockMode = 'CLF' | 'SAA'

/** 解答途中の模擬試験（再読み込み・画面を離れても続きから再開できる） */
export interface MockSession {
  id: string
  mode: MockMode
  questionIds: string[]
  /** 問題ID → 解答（single は選択肢の番号、multi は番号の配列） */
  answers: Record<string, number | number[]>
  flags: string[]
  current: number
  startedAt: number
  deadline: number
}

export interface MockResult {
  id: string
  mode: MockMode
  startedAt: number
  finishedAt: number
  questionIds: string[]
  answers: Record<string, number | number[]>
  correctIds: string[]
  /** 時間切れで終わったか */
  timeUp: boolean
}

export function getMockSession(): MockSession | null {
  return readJSON<MockSession | null>('mockSession', null)
}

export function saveMockSession(s: MockSession): void {
  writeJSON('mockSession', s)
}

export function clearMockSession(): void {
  removeKey('mockSession')
}

const MOCK_HISTORY_MAX = 30

export function getMockHistory(): MockResult[] {
  return readJSON<MockResult[]>('mockHistory', [])
}

export function addMockResult(r: MockResult): void {
  const list = [r, ...getMockHistory().filter((x) => x.id !== r.id)].slice(0, MOCK_HISTORY_MAX)
  writeJSON('mockHistory', list)
}

// ---- 学習時間（日ごとの秒数） ----

export function dayKey(t: number): string {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function getStudyLog(): Record<string, number> {
  return readJSON<Record<string, number>>('studyTime', {})
}

export function addStudySeconds(sec: number, now = Date.now()): void {
  const log = getStudyLog()
  const k = dayKey(now)
  log[k] = (log[k] ?? 0) + sec
  writeJSON('studyTime', log)
}

// ---- バックアップ（端末の移行用） ----

/** kj19. で始まる保存データをすべて JSON にする */
export function exportAll(): string {
  const data: Record<string, unknown> = {}
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIX)) data[k.slice(PREFIX.length)] = JSON.parse(localStorage.getItem(k) ?? 'null')
    }
  } catch {
    /* 読めない環境では、メモリに退避した分だけ書き出す */
  }
  for (const [k, v] of memory) {
    try {
      data[k.slice(PREFIX.length)] = JSON.parse(v)
    } catch {
      /* 壊れた値は書き出さない */
    }
  }
  return JSON.stringify({ app: 'KJ19-AWSLab', version: 1, exportedAt: new Date().toISOString(), data }, null, 1)
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

/** 読み込める項目と、その形の検査 */
const IMPORT_SHAPES: Record<string, (v: unknown) => boolean> = {
  level: (v) => v === 'CLF' || v === 'SAA',
  answers: (v) => isObj(v) && Object.values(v).every((r) => isObj(r) && typeof r.attempts === 'number' && typeof r.correct === 'number' && typeof r.lastCorrect === 'boolean'),
  review: (v) => isObj(v) && Object.values(v).every((r) => isObj(r) && typeof r.stage === 'number' && typeof r.due === 'number'),
  lessonsDone: (v) => Array.isArray(v) && v.every((x) => typeof x === 'string'),
  mockHistory: (v) => Array.isArray(v) && v.every((r) => isObj(r) && typeof r.id === 'string' && Array.isArray(r.questionIds) && Array.isArray(r.correctIds)),
  mockSession: (v) => v === null || (isObj(v) && typeof v.id === 'string' && Array.isArray(v.questionIds) && typeof v.deadline === 'number'),
  studyTime: (v) => isObj(v) && Object.values(v).every((x) => typeof x === 'number'),
}

/**
 * exportAll の JSON を読み込む。形が正しければ書き込んで true（不正な項目が1つでもあれば何も書き込まない）。
 * localStorage が使えない環境ではメモリに入る（画面を閉じるまで有効）
 */
export function importAll(json: string): boolean {
  let parsed: { app?: string; data?: unknown }
  try {
    parsed = JSON.parse(json)
  } catch {
    return false
  }
  if (parsed.app !== 'KJ19-AWSLab' || !isObj(parsed.data)) return false
  const entries = Object.entries(parsed.data).filter(([k]) => k in IMPORT_SHAPES)
  if (entries.length === 0 || entries.some(([k, v]) => !IMPORT_SHAPES[k](v))) return false
  entries.forEach(([k, v]) => writeJSON(k, v))
  return true
}

/** 学習記録をすべて消す */
export function resetAll(): void {
  memory.clear()
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(PREFIX)) keys.push(k)
    }
    keys.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* 消せなくても致命的ではない */
  }
}
