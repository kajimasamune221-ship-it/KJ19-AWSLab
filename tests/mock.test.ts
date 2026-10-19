import { describe, expect, it } from 'vitest'
import { buildMock, domainFor, modeDef, poolOf } from '../src/lib/mock'
import type { Question } from '../src/lib/types'

function q(id: string, levels: Question['levels'], domains: string[]): Question {
  return {
    id,
    levels,
    unit: 'u01',
    domains,
    format: 'single',
    stem: '',
    choices: ['a', 'b', 'c', 'd'],
    answer: 0,
    explanation: '',
    choiceNotes: ['', '', '', ''],
    difficulty: 1,
    source: 'original',
  }
}

// 決まった乱数（再現できるように）
function seeded(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648
    return seed / 2147483648
  }
}

describe('模擬試験の抽選', () => {
  const pool = [
    ...Array.from({ length: 100 }, (_, i) => q(`a${i}`, ['CLF'], ['CLF-1'])),
    ...Array.from({ length: 100 }, (_, i) => q(`b${i}`, ['CLF', 'SAA'], ['CLF-2', 'SAA-1'])),
    ...Array.from({ length: 100 }, (_, i) => q(`c${i}`, ['CLF'], ['CLF-3'])),
    ...Array.from({ length: 100 }, (_, i) => q(`d${i}`, ['CLF'], ['CLF-4'])),
    ...Array.from({ length: 30 }, (_, i) => q(`e${i}`, ['SAA'], ['SAA-2'])),
  ]
  it('CLF は 65 問。分野の割合（24・30・34・12％）に合わせる', () => {
    const r = buildMock('CLF', pool, seeded(1))
    expect(r).toHaveLength(modeDef('CLF').count)
    expect(new Set(r.map((x) => x.id)).size).toBe(65)
    const count = (d: string) => r.filter((x) => domainFor(x, 'CLF') === d).length
    // 65×0.24＝15.6、65×0.30＝19.5、65×0.34＝22.1、65×0.12＝7.8 → 切り捨て 15・19・22・7 に、端数の大きい順（0.8・0.6）で 2 問を足す
    expect([count('CLF-1'), count('CLF-2'), count('CLF-3'), count('CLF-4')]).toEqual([16, 19, 22, 8])
  })
  it('対象のレベルの問題だけを出す', () => {
    expect(poolOf('SAA', pool)).toHaveLength(130)
    expect(buildMock('SAA', pool, seeded(2)).every((x) => x.levels.includes('SAA'))).toBe(true)
  })
  it('ある分野が足りなければ、ほかの分野で埋めて問題数をそろえる', () => {
    const r = buildMock('SAA', pool, seeded(3))
    expect(r).toHaveLength(65)
    expect(new Set(r.map((x) => x.id)).size).toBe(65)
  })
  it('対象が問題数より少なければ、あるだけ出す', () => {
    expect(buildMock('SAA', pool.slice(0, 10).concat(pool.slice(400)), seeded(4)).length).toBeLessThan(65)
  })
})
