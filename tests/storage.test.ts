/**
 * 保存層のテスト。Node には localStorage が無いので、「localStorage が使えない環境」でのメモリ退避の確認にもなる
 */
import { describe, expect, it } from 'vitest'
import { dueReviewIds, exportAll, getReviewQueue, importAll, pruneReviewQueue, readJSON, recordAnswer, resetAll, writeJSON } from '../src/lib/storage'

const DAY = 86400000

describe('localStorage が使えないとき', () => {
  it('メモリに退避して読み書きできる', () => {
    resetAll()
    expect(writeJSON('x', { a: 1 })).toBe(false) // localStorage には書けない
    expect(readJSON('x', null)).toEqual({ a: 1 })
  })
})

describe('復習キュー（間隔反復）', () => {
  const t0 = new Date(2026, 9, 15, 10, 0).getTime() // 10月15日 10:00
  it('誤答は翌日0時から出題', () => {
    resetAll()
    recordAnswer('q1', false, t0)
    expect(dueReviewIds(t0)).toEqual([])
    expect(dueReviewIds(new Date(2026, 9, 16, 0, 0).getTime())).toEqual(['q1'])
  })
  it('出題日より前の正答では段階が進まない（同じ日に何度正答しても卒業しない）', () => {
    resetAll()
    recordAnswer('q1', false, t0)
    for (let i = 0; i < 5; i++) recordAnswer('q1', true, t0 + i * 1000)
    expect(getReviewQueue().q1.stage).toBe(0)
  })
  it('出題日以降の正答で 1→3→7→14日 と進み、最後に卒業', () => {
    resetAll()
    recordAnswer('q1', false, t0)
    let now = t0
    const stages: number[] = []
    for (let k = 0; k < 4; k++) {
      now = getReviewQueue().q1.due + 3600000
      recordAnswer('q1', true, now)
      stages.push(getReviewQueue().q1?.stage ?? -1)
    }
    expect(stages).toEqual([1, 2, 3, -1])
  })
  it('次の出題日は日付で数える（3日後の0時）', () => {
    resetAll()
    recordAnswer('q1', false, t0)
    const due1 = getReviewQueue().q1.due
    recordAnswer('q1', true, due1 + 1000)
    const d = new Date(getReviewQueue().q1.due)
    expect([d.getMonth(), d.getDate(), d.getHours()]).toEqual([9, 19, 0])
    expect(getReviewQueue().q1.due - due1).toBeGreaterThanOrEqual(3 * DAY - 3600000)
  })
  it('消えた問題はキューから外す', () => {
    resetAll()
    recordAnswer('q1', false, t0)
    recordAnswer('gone', false, t0)
    pruneReviewQueue(new Set(['q1']))
    expect(Object.keys(getReviewQueue())).toEqual(['q1'])
  })
})

describe('バックアップの読み込み', () => {
  it('書き出したものは読み込める', () => {
    resetAll()
    writeJSON('level', 'SAA')
    recordAnswer('q1', false, Date.now())
    const json = exportAll()
    resetAll()
    expect(importAll(json)).toBe(true)
    expect(readJSON('level', '')).toBe('SAA')
  })
  it('形の違う項目があれば何も書き込まない', () => {
    resetAll()
    const bad = JSON.stringify({ app: 'KJ19-AWSLab', data: { level: 'CLF', answers: { q1: 'x' } } })
    expect(importAll(bad)).toBe(false)
    expect(readJSON('level', 'none')).toBe('none')
  })
  it('ほかのアプリのファイルは読み込まない', () => {
    expect(importAll(JSON.stringify({ app: 'other', data: {} }))).toBe(false)
    expect(importAll('not json')).toBe(false)
  })
})
