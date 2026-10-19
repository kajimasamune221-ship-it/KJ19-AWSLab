import { describe, expect, it } from 'vitest'
import { stemSummary } from '../src/lib/text'

describe('stemSummary', () => {
  it('表の前までを1行にまとめ、Markdown の記号を外す', () => {
    const md = '次の表の**組合せ**として、正しいものはどれか。\n\n| | A | B |\n|---|---|---|\n| ア | 1 | 2 |'
    expect(stemSummary(md)).toBe('次の表の組合せとして、正しいものはどれか。')
  })
  it('改行を空白にし、コードの前で切る', () => {
    expect(stemSummary('1行目\n2行目の `x`\n```\ncode\n```')).toBe('1行目 2行目の x')
  })
  it('表で始まるときは表の記号を外して並べる', () => {
    expect(stemSummary('| 項目 | 値 |\n|---|---|\n| 売上 | 100 |')).toBe('項目 値 売上 100')
  })
})
