import type { Question } from './types'

/** 解答。single は選んだ番号、multi は選んだ番号の配列 */
export type Response = number | number[]

/** 番号の配列を昇順・重複なしにそろえる */
export function normalizeSelection(xs: number[]): number[] {
  return [...new Set(xs)].sort((a, b) => a - b)
}

/** 解答の正誤。multi は選んだ組がすべて一致したときだけ正解（部分点なし。本番と同じ） */
export function isCorrect(q: Question, response: Response | undefined): boolean {
  if (response === undefined) return false
  const a = q.answer
  if (Array.isArray(a)) {
    if (!Array.isArray(response)) return false
    const x = normalizeSelection(response)
    const y = normalizeSelection(a)
    return x.length === y.length && x.every((v, i) => v === y[i])
  }
  return response === a
}

/** 解答済みか（multi は決められた数を選んだら解答済み） */
export function isAnswered(q: Question, response: Response | undefined): boolean {
  if (response === undefined) return false
  if (Array.isArray(q.answer)) return Array.isArray(response) && normalizeSelection(response).length === q.answer.length
  return typeof response === 'number'
}

/** 選択肢 i が正答の1つか */
export function isAnswerChoice(q: Question, i: number): boolean {
  return Array.isArray(q.answer) ? q.answer.includes(i) : q.answer === i
}
