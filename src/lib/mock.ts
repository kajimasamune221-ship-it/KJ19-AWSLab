/**
 * 模擬試験の出題。本番と同じ問題数・時間で、試験ガイドの分野（ドメイン）の割合に合わせて抽選する。
 * 本番の 65 問には採点されない 15 問が含まれるが、ここでは全問を採点する
 */
import { EXAM_GUIDES, domainsOf } from '../data/units'
import type { MockMode } from './storage'
import type { Question } from './types'

export interface MockModeDef {
  mode: MockMode
  label: string
  sub: string
  minutes: number
  count: number
  /** 合格の目安（正答率）。本番は 100〜1,000 点の換算点で、CLF は 700 点・SAA は 720 点 */
  passRate: number
}

export const MOCK_MODES: MockModeDef[] = (['CLF', 'SAA'] as const).map((mode) => {
  const g = EXAM_GUIDES[mode]
  return {
    mode,
    label: mode === 'CLF' ? 'クラウドプラクティショナー' : 'ソリューションアーキテクト',
    sub: `${g.code}・${g.count}問・${g.minutes}分`,
    minutes: g.minutes,
    count: g.count,
    passRate: g.passScore / 1000,
  }
})

export function modeDef(mode: MockMode): MockModeDef {
  return MOCK_MODES.find((m) => m.mode === mode)!
}

/** モードごとの出題対象 */
export function poolOf(mode: MockMode, all: Question[]): Question[] {
  return all.filter((q) => q.levels.includes(mode))
}

/** 問題がそのレベルで属する分野（例 SAA の模試なら "SAA-" で始まるもの）。無ければ '' */
export function domainFor(q: Question, mode: MockMode): string {
  return q.domains.find((d) => d.startsWith(`${mode}-`)) ?? ''
}

function shuffle<T>(a: T[], rand: () => number): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[b[i], b[j]] = [b[j], b[i]]
  }
  return b
}

/**
 * 分野の割合（試験ガイドの％）に合わせて抽選する。ある分野の問題が足りなければ、ほかの分野で埋める。
 * 対象が足りなければ、あるだけを出す。並びは本番と同じく混ぜる
 */
export function buildMock(mode: MockMode, all: Question[], rand: () => number = Math.random): Question[] {
  const pool = poolOf(mode, all)
  const count = modeDef(mode).count
  if (pool.length <= count) return shuffle(pool, rand)
  const domains = domainsOf(mode)
  const total = domains.reduce((s, d) => s + d.weight, 0)
  const groups = domains.map((d) => {
    const qs = shuffle(
      pool.filter((q) => domainFor(q, mode) === d.id),
      rand,
    )
    const quota = (d.weight / total) * count
    return { qs, quota, n: Math.min(qs.length, Math.floor(quota)) }
  })
  // 切り捨てで割り当てたあと、余りは端数の大きい順に、それでも余ればまだ問題が残っている分野に配る
  let rest = count - groups.reduce((s, g) => s + g.n, 0)
  const byFraction = [...groups].sort((a, b) => b.quota - Math.floor(b.quota) - (a.quota - Math.floor(a.quota)))
  for (const g of byFraction) {
    if (rest <= 0) break
    if (g.n < g.qs.length) {
      g.n++
      rest--
    }
  }
  const picked = groups.flatMap((g) => g.qs.slice(0, g.n))
  if (rest > 0) {
    const used = new Set(picked.map((q) => q.id))
    picked.push(...shuffle(pool.filter((q) => !used.has(q.id)), rand).slice(0, rest))
  }
  return shuffle(picked, rand)
}
