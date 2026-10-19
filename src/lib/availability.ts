/** 稼働率の計算（AvailabilityCalc 用）。装置の故障は互いに独立しているものとする */

/** 稼働率 ＝ MTBF ÷ (MTBF ＋ MTTR)。どちらかが負、または合計が0のときは null */
export function availabilityFromMtbf(mtbf: number, mttr: number): number | null {
  if (!Number.isFinite(mtbf) || !Number.isFinite(mttr) || mtbf < 0 || mttr < 0) return null
  if (mtbf + mttr === 0) return null
  return mtbf / (mtbf + mttr)
}

/** 直列：すべての装置が動いているときだけ使える → 稼働率の積 */
export function series(...rates: number[]): number {
  return rates.reduce((p, r) => p * r, 1)
}

/** 並列：どれか1台が動いていれば使える → 1 −（全部が同時に止まる確率） */
export function parallel(...rates: number[]): number {
  return 1 - rates.reduce((p, r) => p * (1 - r), 1)
}

/** 直列と並列の組合せの種類 */
export type ComboKind =
  /** A と B の並列に、C を直列につなぐ */
  | 'parallelThenSeries'
  /** A と B の直列に、C を並列につなぐ */
  | 'seriesThenParallel'

/** 組合せの稼働率。inner は内側のまとまり（A と B の部分）の稼働率 */
export function combo(kind: ComboKind, a: number, b: number, c: number): { inner: number; total: number } {
  if (kind === 'parallelThenSeries') {
    const inner = parallel(a, b)
    return { inner, total: series(inner, c) }
  }
  const inner = series(a, b)
  return { inner, total: parallel(inner, c) }
}

/** 全角の数字・小数点を半角に直し、桁区切りのカンマを除く（日本語入力のまま打っても読めるように） */
export function normalizeNumber(s: string): string {
  return s
    .trim()
    .replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, '.')
    .replace(/[，,]/g, '')
}

/** 0以上の数（MTBF・MTTR の時間）。読めないときは null */
export function parseHours(s: string): number | null {
  const t = normalizeNumber(s)
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null
  return Number(t)
}

/** 0〜1 の稼働率。読めないとき・範囲外のときは null */
export function parseRate(s: string): number | null {
  const t = normalizeNumber(s)
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null
  const n = Number(t)
  return n >= 0 && n <= 1 ? n : null
}

/**
 * 表示用：小数第4位までに丸める（浮動小数点の誤差 0.19999999999999996 なども消える）。
 * 丸めて値が変わったときは approx を true にする（画面では「≒」を付ける）。
 * 1 未満の値が 1 に、0 でない値が 0 に丸まってしまうときは、区別できるまで桁を増やす（最大10桁）
 */
export function formatRate(n: number, digits = 4): { text: string; approx: boolean } {
  if (!Number.isFinite(n)) return { text: '—', approx: false }
  let d = digits
  let r = roundTo(n, d)
  // 1 未満なのに 1 に、0 でないのに 0 に丸まってしまうときは、区別できるまで桁を増やす
  while (((n < 1 && r >= 1) || (n > 0 && r === 0)) && d < 10) {
    d++
    r = roundTo(n, d)
  }
  return { text: plain(r, d), approx: Math.abs(r - n) > 1e-12 }
}

function roundTo(n: number, d: number): number {
  const k = 10 ** d
  return Math.round(n * k) / k
}

/** 指数表記（1e-10 など）を使わずに、小数第 d 位までで書く。末尾の 0 は消す（0.9600 → 0.96） */
function plain(n: number, d: number): string {
  const t = n.toFixed(d)
  return t.includes('.') ? t.replace(/\.?0+$/, '') : t
}

/** 「＝ 0.96」「≒ 0.9877」のように、等号を付けて表示する */
export function eq(n: number, digits = 4): string {
  const f = formatRate(n, digits)
  return `${f.approx ? '≒' : '＝'} ${f.text}`
}

/** 値だけ（等号なし）。式の途中に入れる数に使う */
export function num(n: number, digits = 4): string {
  return formatRate(n, digits).text
}

/**
 * 式の1行の等号。行の中の数を1つでも丸めて出したときは「≒」、どれも丸めていなければ「＝」。
 * 数は [値, 表示の桁数] の組で渡す（例：relation([0.9877, 8], [0.96, 4])）
 */
export function relation(...items: [number, number][]): '＝' | '≒' {
  return items.some(([v, d]) => formatRate(v, d).approx) ? '≒' : '＝'
}

/** 百分率（小数第2位まで）。0.9984 → "99.84%"。100% 未満を 100% と、0% でないものを 0% と表示しないよう桁を増やす */
export function percent(n: number): string {
  if (!Number.isFinite(n)) return '—'
  let d = 2
  let r = roundTo(n * 100, d)
  while (((n < 1 && r >= 100) || (n > 0 && r === 0)) && d < 10) {
    d++
    r = roundTo(n * 100, d)
  }
  return `${plain(r, d)}%`
}

/** 時間の表示（3桁区切り）。990 → "990"、1600 → "1,600"。入力した小数は丸めずに出す（小数第6位まで） */
export function hours(n: number): string {
  return n.toLocaleString('ja-JP', { maximumFractionDigits: 6 })
}
