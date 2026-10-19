import { describe, expect, it } from 'vitest'
import { isAnswerChoice, isAnswered, isCorrect } from '../src/lib/grading'
import type { Question } from '../src/lib/types'

const base: Question = {
  id: 'q-u01-001',
  levels: ['CLF'],
  unit: 'u01',
  domains: ['CLF-1'],
  format: 'single',
  stem: '',
  choices: ['a', 'b', 'c', 'd'],
  answer: 2,
  explanation: '',
  choiceNotes: ['', '', '', ''],
  difficulty: 1,
  source: 'original',
}

describe('採点', () => {
  it('1つ選ぶ問題', () => {
    expect(isCorrect(base, 2)).toBe(true)
    expect(isCorrect(base, 1)).toBe(false)
    expect(isCorrect(base, [2])).toBe(false)
    expect(isCorrect(base, undefined)).toBe(false)
  })
  it('複数選ぶ問題：選んだ順は問わず、組がすべて一致したときだけ正解', () => {
    const q: Question = { ...base, format: 'multi', choices: ['a', 'b', 'c', 'd', 'e'], answer: [1, 3], choiceNotes: ['', '', '', '', ''] }
    expect(isCorrect(q, [1, 3])).toBe(true)
    expect(isCorrect(q, [3, 1])).toBe(true)
    expect(isCorrect(q, [1])).toBe(false)
    expect(isCorrect(q, [1, 2])).toBe(false)
    expect(isCorrect(q, [1, 3, 4])).toBe(false)
    expect(isCorrect(q, 1)).toBe(false)
  })
  it('解答済みか・正答の選択肢か', () => {
    const q: Question = { ...base, format: 'multi', choices: ['a', 'b', 'c', 'd', 'e'], answer: [0, 4], choiceNotes: ['', '', '', '', ''] }
    expect(isAnswered(q, [0])).toBe(false)
    expect(isAnswered(q, [0, 2])).toBe(true)
    expect(isAnswerChoice(q, 4)).toBe(true)
    expect(isAnswerChoice(q, 2)).toBe(false)
    expect(isAnswered(base, 0)).toBe(true)
  })
})
