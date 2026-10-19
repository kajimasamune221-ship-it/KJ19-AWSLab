import { describe, expect, it } from 'vitest'
import { availabilityFromMtbf, combo, eq, formatRate, hours, normalizeNumber, num, parallel, parseHours, parseRate, percent, relation, series } from '../src/lib/availability'

describe('稼働率（MTBF・MTTR）', () => {
  it('MTBF 990時間・MTTR 10時間 → 0.99（レッスン c14-s2 の例）', () => {
    expect(availabilityFromMtbf(990, 10)).toBeCloseTo(0.99)
  })
  it('MTBF 480時間・MTTR 20時間 → 0.96', () => {
    expect(availabilityFromMtbf(480, 20)).toBeCloseTo(0.96)
  })
  it('MTBF を2倍にしても、MTTR を半分にしても同じ稼働率になる', () => {
    expect(availabilityFromMtbf(2 * 300, 12)).toBeCloseTo(availabilityFromMtbf(300, 6)!)
  })
  it('計算できない値は null', () => {
    expect(availabilityFromMtbf(0, 0)).toBeNull()
    expect(availabilityFromMtbf(-1, 10)).toBeNull()
    expect(availabilityFromMtbf(Number.NaN, 10)).toBeNull()
  })
})

describe('直列・並列', () => {
  it('稼働率0.8の装置2台：直列 0.64、並列 0.96（レッスンの表）', () => {
    expect(series(0.8, 0.8)).toBeCloseTo(0.64)
    expect(parallel(0.8, 0.8)).toBeCloseTo(0.96)
  })
  it('稼働率0.9の装置2台：直列 0.81、並列 0.99', () => {
    expect(series(0.9, 0.9)).toBeCloseTo(0.81)
    expect(parallel(0.9, 0.9)).toBeCloseTo(0.99)
  })
  it('直列はどの1台よりも低く、並列はどの1台よりも高い', () => {
    expect(series(0.7, 0.95)).toBeLessThan(0.7)
    expect(parallel(0.7, 0.95)).toBeGreaterThan(0.95)
  })
  it('3台以上もつなげる', () => {
    expect(series(0.9, 0.9, 0.9)).toBeCloseTo(0.729)
    expect(parallel(0.5, 0.5, 0.5)).toBeCloseTo(0.875)
  })
  it('MTBF 480・MTTR 20 の装置2台の並列 → 0.9984（問題 c14-s2 の数値入力）', () => {
    expect(parallel(availabilityFromMtbf(480, 20)!, availabilityFromMtbf(480, 20)!)).toBeCloseTo(0.9984, 10)
  })
})

describe('直列と並列の組合せ', () => {
  it('0.8 の2台の並列に 0.95 を直列 → 並列部分 0.96、全体 0.912（レッスンの例）', () => {
    const r = combo('parallelThenSeries', 0.8, 0.8, 0.95)
    expect(r.inner).toBeCloseTo(0.96)
    expect(r.total).toBeCloseTo(0.912)
  })
  it('0.8 の2台の並列に 0.9 を直列 → 0.864', () => {
    expect(combo('parallelThenSeries', 0.8, 0.8, 0.9).total).toBeCloseTo(0.864)
  })
  it('0.8 の2台の直列に 0.95 を並列 → 直列部分 0.64、全体 1−0.36×0.05＝0.982', () => {
    const r = combo('seriesThenParallel', 0.8, 0.8, 0.95)
    expect(r.inner).toBeCloseTo(0.64)
    expect(r.total).toBeCloseTo(0.982)
  })
})

describe('入力の読み取り', () => {
  it('全角の数字・小数点も読める', () => {
    expect(normalizeNumber('０．９５')).toBe('0.95')
    expect(parseRate('０．９５')).toBe(0.95)
    expect(parseHours('1,600')).toBe(1600)
  })
  it('稼働率は 0〜1 だけ', () => {
    expect(parseRate('0.9')).toBe(0.9)
    expect(parseRate('.5')).toBe(0.5)
    expect(parseRate('1')).toBe(1)
    expect(parseRate('1.2')).toBeNull()
    expect(parseRate('-0.1')).toBeNull()
    expect(parseRate('')).toBeNull()
    expect(parseRate('abc')).toBeNull()
  })
  it('時間は 0 以上の数', () => {
    expect(parseHours('990')).toBe(990)
    expect(parseHours('0')).toBe(0)
    expect(parseHours('-5')).toBeNull()
    expect(parseHours('')).toBeNull()
  })
})

describe('表示', () => {
  it('浮動小数点の誤差を消し、丸めたときだけ ≒ を付ける', () => {
    expect(formatRate(1 - 0.8)).toEqual({ text: '0.2', approx: false })
    expect(eq(0.8 * 0.8)).toBe('＝ 0.64')
    expect(eq(1600 / 1620)).toBe('≒ 0.9877')
  })
  it('1 未満の値を 1 と、0 でない値を 0 と表示しない', () => {
    expect(formatRate(0.999996).text).toBe('0.999996')
    expect(formatRate(0.00001).text).toBe('0.00001')
  })
  it('百分率', () => {
    expect(percent(0.9984)).toBe('99.84%')
    expect(percent(0.912)).toBe('91.2%')
    expect(percent(0.999998)).toBe('99.9998%')
    expect(percent(1)).toBe('100%')
  })
  it('小数第4位までの稼働率どうしの積は、8桁で出せば丸めずに済む（0.0123 × 0.0123 ＝ 0.00015129）', () => {
    const p = (1 - 0.9877) * (1 - 0.9877)
    expect(num(p, 8)).toBe('0.00015129')
    expect(relation([p, 8])).toBe('＝')
    expect(relation([1 - 0.1234, 8], [1 - 0.5678, 8])).toBe('＝')
    expect(num((1 - 0.1234) * (1 - 0.5678), 8)).toBe('0.37886652')
  })
  it('式の行の数を1つでも丸めたら ≒', () => {
    expect(relation([0.123456789, 8], [0.8, 8])).toBe('≒')
    expect(relation([1600 / 1620, 4])).toBe('≒')
    expect(relation([0.96, 4], [0.95, 8])).toBe('＝')
  })
  it('とても小さい数も指数表記（1e-10）にしない', () => {
    expect(num(0.00001 * 0.00001, 8)).toBe('0.0000000001')
    expect(formatRate(1e-7).text).toBe('0.0000001')
    expect(num(0.96)).toBe('0.96')
    expect(num(1)).toBe('1')
    expect(num(0)).toBe('0')
    expect(percent(1e-9)).toBe('0.0000001%')
  })
  it('時間は入力した小数を丸めずに出す', () => {
    expect(hours(1600)).toBe('1,600')
    expect(hours(0.125)).toBe('0.125')
  })
})
