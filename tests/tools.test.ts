import { describe, expect, it } from 'vitest'
import { awsUsableHosts, formatIPv4, maskOf, parseIPv4, subnetInfo, toBits } from '../src/lib/subnet'
import { transferDays } from '../src/lib/transfertime'

describe('サブネット計算', () => {
  it('IPv4 の読み書き', () => {
    expect(formatIPv4(parseIPv4('10.0.1.37')!)).toBe('10.0.1.37')
    expect(parseIPv4('256.1.1.1')).toBeNull()
    expect(parseIPv4('1.2.3')).toBeNull()
    expect(toBits(parseIPv4('255.0.0.1')!)).toBe('11111111000000000000000000000001')
  })
  it('マスク', () => {
    expect(formatIPv4(maskOf(16))).toBe('255.255.0.0')
    expect(formatIPv4(maskOf(24))).toBe('255.255.255.0')
    expect(formatIPv4(maskOf(28))).toBe('255.255.255.240')
  })
  it('ネットワークアドレスとブロードキャスト', () => {
    const s = subnetInfo(parseIPv4('10.0.1.77')!, 24)
    expect(formatIPv4(s.network)).toBe('10.0.1.0')
    expect(formatIPv4(s.broadcast)).toBe('10.0.1.255')
  })
  it('AWS のサブネットは5つ予約される（/24 は 251、/28 は 11）', () => {
    expect(awsUsableHosts(24)).toBe(251)
    expect(awsUsableHosts(28)).toBe(11)
    expect(awsUsableHosts(16)).toBe(65531)
  })
})

describe('データ移行の時間', () => {
  it('100TB を 1Gbps・使える割合 80% で送ると約 11.6 日', () => {
    expect(transferDays(100, 1000, 0.8)).toBeCloseTo(11.574, 2)
  })
  it('帯域が 0 なら終わらない', () => {
    expect(transferDays(1, 0, 1)).toBe(Infinity)
    expect(transferDays(0, 100, 1)).toBe(0)
  })
})
