/** ネットワークでデータを移す時間（TransferTimeCalc 用） */

/** 1TB をビットにした数（1TB＝10^12 バイト＝8×10^12 ビットとして計算する） */
export const BITS_PER_TB = 8e12

/**
 * データ量 tb（TB）を、帯域 mbps（Mbps）のうち utilization（0〜1）の割合だけ使って送るのにかかる日数
 */
export function transferDays(tb: number, mbps: number, utilization: number): number {
  if (tb <= 0) return 0
  if (mbps <= 0 || utilization <= 0) return Infinity
  const seconds = (tb * BITS_PER_TB) / (mbps * 1e6 * utilization)
  return seconds / 86400
}
