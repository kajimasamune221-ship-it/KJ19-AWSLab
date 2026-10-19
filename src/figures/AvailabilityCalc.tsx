import { isValidElement, useState, type ReactNode } from 'react'
import { Box, C, Label, Line, Svg } from './kit'
import { combo, formatRate, normalizeNumber, num, parallel, relation, series } from '../lib/availability'

/**
 * 稼働率の計算ツール（AWS 向け）：
 * 例 「1つの AZ の稼働率 99.5% を 2つの AZ で並列にすると」などの例ボタンで、数字を入れて見せる（最初からマルチ AZ の例が入っている）
 * ① 部品 A・B・C の稼働率を % で入れる（AWS の SLA と同じ書き方。スライダーは 90〜100%）
 * ② 直列（A×B）・並列（1−(1−A)(1−B)）・組合せ（A と B の並列に C を直列／A・B・C を直列）を、つなぎ方の図と式で示す
 * ③ 1年（8,760 時間）に止まる時間の目安を棒で比べる（99.5% と 99.9975% は、稼働率の棒では違いが見えないため）
 * 計算は src/lib/availability.ts（series・parallel・combo）。故障は互いに関係なく起きる（独立）とする
 */

type Part = 'A' | 'B' | 'C'
const PARTS: Part[] = ['A', 'B', 'C']
type Mix = 'parallelThenSeries' | 'series3'
type Example = 'multiAz' | 'webDb' | 'threeTier'

const MIXES: { kind: Mix; label: string }[] = [
  { kind: 'parallelThenSeries', label: 'A と B の並列に、C を直列' },
  { kind: 'series3', label: 'A・B・C の3つを直列' },
]

const EXAMPLES: { id: Example; label: string; rates: Record<Part, string>; mix?: Mix }[] = [
  { id: 'multiAz', label: '1つの AZ の稼働率 99.5% を 2つの AZ で並列にすると', rates: { A: '99.5', B: '99.5', C: '99.9' } },
  { id: 'webDb', label: 'Web 層 2台（各 99%、別々の AZ）＋ DB 1台（99.9%）', rates: { A: '99', B: '99', C: '99.9' }, mix: 'parallelThenSeries' },
  { id: 'threeTier', label: 'Web・アプリ・DB を 1台ずつ直列（各 99.9%）', rates: { A: '99.9', B: '99.9', C: '99.9' }, mix: 'series3' },
]

/** 1年の時間（365日 × 24時間） */
const HOURS_PER_YEAR = 8760

const inputBase = 'rounded-lg border-2 bg-white px-2 py-1.5 font-mono text-base dark:bg-slate-800'
const inputOk = 'border-slate-300 dark:border-slate-600'
const inputNg = 'border-red-500 dark:border-red-400'

/** 稼働率を % で読む（「99.5」「99.5%」「９９．５」）。0〜100 でなければ null。返す値は 0〜1 */
function parsePercent(s: string): number | null {
  const t = normalizeNumber(s).replace(/[%％]$/, '')
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null
  const n = Number(t)
  if (n < 0 || n > 100) return null
  // 99.9 / 100 ＝ 0.9990000000000001 のような誤差を消す
  return Number((n / 100).toPrecision(12))
}

/** 百分率の表示（小数第4位まで。丸めたら approx）。100% 未満を 100% と、0% でないものを 0% と表示しないよう桁を増やす */
function pct(v: number): { text: string; approx: boolean } {
  const p = v * 100
  let d = 4
  let r = roundTo(p, d)
  while (((p < 100 && r >= 100) || (p > 0 && r === 0)) && d < 12) {
    d++
    r = roundTo(p, d)
  }
  const text = r.toFixed(d).replace(/\.?0+$/, '')
  return { text, approx: Math.abs(r - p) > 1e-9 }
}
const roundTo = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d
/** 「99.5%」「≒ 99.7003%」 */
const pctEq = (v: number) => {
  const f = pct(v)
  return `${f.approx ? '≒' : '＝'} ${f.text}%`
}
const pctText = (v: number) => `${pct(v).text}%`
/** 丸めたときだけ「≒」を前に付ける（棒の数字など） */
const pctShort = (v: number) => {
  const f = pct(v)
  return `${f.approx ? '≒ ' : ''}${f.text}%`
}

/** 1年に止まる時間の目安（時間・分・秒） */
function downtime(v: number): string {
  const h = (1 - v) * HOURS_PER_YEAR
  if (h <= 1e-12) return '0（止まらない）'
  const f = (n: number) => n.toLocaleString('ja-JP', { maximumFractionDigits: 1 })
  if (h >= 1) return `約 ${f(h)} 時間`
  const m = h * 60
  if (m >= 1) return `約 ${f(m)} 分`
  return `約 ${f(m * 60)} 秒`
}

export default function AvailabilityCalc() {
  const [rateText, setRateText] = useState<Record<Part, string>>(EXAMPLES[0].rates)
  const [mix, setMix] = useState<Mix>('parallelThenSeries')
  const [example, setExample] = useState<Example | null>('multiAz')

  const r: Record<Part, number | null> = { A: parsePercent(rateText.A), B: parsePercent(rateText.B), C: parsePercent(rateText.C) }
  const { A: a, B: b, C: c } = r
  const ser = a !== null && b !== null ? series(a, b) : null
  const par = a !== null && b !== null ? parallel(a, b) : null
  const pts = a !== null && b !== null && c !== null ? combo('parallelThenSeries', a, b, c) : null
  const s3 = a !== null && b !== null && c !== null ? series(a, b, c) : null
  const mixTotal = mix === 'parallelThenSeries' ? (pts?.total ?? null) : s3

  const setRate = (p: Part, v: string) => {
    setRateText((prev) => ({ ...prev, [p]: v }))
    setExample(null)
  }
  const applyExample = (id: Example) => {
    const ex = EXAMPLES.find((e) => e.id === id)!
    setRateText(ex.rates)
    if (ex.mix) setMix(ex.mix)
    setExample(id)
  }

  const bars: { label: string; value: number | null; kind: 'part' | 'sys' }[] = [
    { label: 'A 1つ', value: a, kind: 'part' },
    { label: 'B 1つ', value: b, kind: 'part' },
    { label: 'C 1つ', value: c, kind: 'part' },
    { label: '直列（A と B）', value: ser, kind: 'sys' },
    { label: '並列（A と B）', value: par, kind: 'sys' },
    { label: mix === 'parallelThenSeries' ? '組合せ（並列＋C）' : '組合せ（3つの直列）', value: mixTotal, kind: 'sys' },
  ]
  const maxDown = Math.max(1e-12, ...bars.map((o) => (o.value === null ? 0 : 1 - o.value)))
  // 0.995 のような小数を、% のつもりで入れていないか（99.5% のつもりなら 99.5 と入れる）
  const tiny = PARTS.filter((p) => r[p] !== null && r[p]! > 0 && r[p]! < 0.01)

  return (
    <div className="space-y-5 text-[15px] lg:space-y-6 lg:text-base">
      {/* 例 */}
      <section className="space-y-2" aria-labelledby="avail-examples">
        <h3 id="avail-examples" className="font-bold">
          例を入れる
        </h3>
        <div className="flex flex-col gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex.id}
              type="button"
              aria-pressed={example === ex.id}
              onClick={() => applyExample(ex.id)}
              className={`rounded-lg border-2 px-3 py-2 text-left text-sm font-bold lg:text-base ${
                example === ex.id
                  ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-900'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {example === ex.id ? '● ' : '○ '}
              {ex.label}
            </button>
          ))}
        </div>
        {example === 'multiAz' && a !== null && b !== null && par !== null && <MultiAzPanel a={a} b={b} par={par} />}
      </section>

      {/* ① 入力 */}
      <section className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-700" aria-labelledby="avail-input">
        <h3 id="avail-input" className="font-bold">
          ① 部品の稼働率（%）
        </h3>
        <p className="text-sm text-slate-600 lg:text-base dark:text-slate-300">部品は、1台の EC2・1つの AZ・1台のデータベースなど。99.9% のように % の数で入れる。</p>
        {PARTS.map((p) => (
          <RateInput key={p} part={p} value={rateText[p]} rate={r[p]} onChange={(v) => setRate(p, v)} />
        ))}
        {PARTS.some((p) => r[p] === null) && <p className="text-sm text-red-600 dark:text-red-400">稼働率は 0〜100 の数（%）で入力してください（例：99.5）。</p>}
        {tiny.length > 0 && (
          <p className="text-sm text-amber-700 dark:text-amber-300">
            {tiny.join('・')} は {tiny.map((p) => pctText(r[p]!)).join('・')} として計算しています。99.5% のつもりなら「0.995」ではなく「99.5」と入れてください。
          </p>
        )}
      </section>

      {/* ② つなぎ方 */}
      <section className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700" aria-labelledby="avail-connect">
        <h3 id="avail-connect" className="font-bold">
          ② つないだときの稼働率
        </h3>

        <Card title="直列" note="A と B の両方が動いているときだけ使える（例：Web サーバーの後ろにデータベース）">
          <SeriesDiagram parts={[{ name: 'A', v: a }, { name: 'B', v: b }]} />
          <Steps
            lines={[
              <Head>
                <b>稼働率</b> ＝ A × B
              </Head>,
              a !== null && b !== null ? `${relation(...ex(a, b))} ${val(a)} × ${val(b)}` : '＝ —',
              ser !== null ? `${relation(...ex(ser))} ${val(ser)}` : null,
              <Result key="r" value={ser} />,
            ]}
          />
        </Card>

        <Card title="並列" note="A と B のどちらか1つが動いていれば使える（例：別々の AZ に置いた EC2。2つとも止まったときだけ使えない）">
          <ParallelDiagram a={a} b={b} />
          <Steps
            lines={[
              <Head>
                <b>稼働率</b> ＝ 1 − (1 − A) × (1 − B)
              </Head>,
              a !== null && b !== null ? `${relation(...ex(a, b))} 1 − ${oneMinus(a)} × ${oneMinus(b)}` : '＝ —',
              a !== null && b !== null ? `${relation(...ex(1 - a, 1 - b))} 1 − ${val(1 - a)} × ${val(1 - b)}` : null,
              a !== null && b !== null ? (
                <>
                  {relation(...ex((1 - a) * (1 - b)))} 1 − {val((1 - a) * (1 - b))} <span className="font-sans text-slate-500 dark:text-slate-400">（2つとも止まる確率を1から引く）</span>
                </>
              ) : null,
              par !== null ? `${relation(...ex(par))} ${val(par)}` : null,
              <Result key="r" value={par} />,
            ]}
          />
        </Card>

        <Card title="直列と並列の組合せ" note="並列の部分（①）を先に1つの部品とみなしてから、順に計算する">
          <div role="group" aria-label="組合せのつなぎ方" className="flex flex-col gap-2 sm:flex-row">
            {MIXES.map((o) => (
              <button
                key={o.kind}
                type="button"
                aria-pressed={mix === o.kind}
                onClick={() => {
                  setMix(o.kind)
                  setExample(null)
                }}
                className={`rounded-lg border-2 px-3 py-1.5 text-left text-sm font-bold lg:py-2 lg:text-base ${
                  mix === o.kind
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-900'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {mix === o.kind ? '● ' : '○ '}
                {o.label}
              </button>
            ))}
          </div>
          {mix === 'parallelThenSeries' ? (
            <>
              <ComboDiagram a={a} b={b} c={c} inner={pts?.inner ?? null} />
              <Steps
                lines={[
                  <Head>
                    <b>① 並列の部分</b> ＝ 1 − (1 − A) × (1 − B)
                  </Head>,
                  a !== null && b !== null && pts ? `${relation(...ex(1 - a, 1 - b))} 1 − ${val(1 - a)} × ${val(1 - b)}` : '＝ —',
                  pts ? `${relation(...ex(pts.inner))} ${val(pts.inner)}` : null,
                  <Head>
                    <b>② 全体</b> ＝ ① × C
                  </Head>,
                  pts && c !== null ? `${relation(...ex(pts.inner, c))} ${val(pts.inner)} × ${val(c)}` : '＝ —',
                  pts ? `${relation(...ex(pts.total))} ${val(pts.total)}` : null,
                  <Result key="r" value={pts?.total ?? null} />,
                ]}
              />
            </>
          ) : (
            <>
              <SeriesDiagram parts={[{ name: 'A', v: a }, { name: 'B', v: b }, { name: 'C', v: c }]} />
              <Steps
                lines={[
                  <Head>
                    <b>稼働率</b> ＝ A × B × C
                  </Head>,
                  a !== null && b !== null && c !== null ? `${relation(...ex(a, b, c))} ${val(a)} × ${val(b)} × ${val(c)}` : '＝ —',
                  s3 !== null ? `${relation(...ex(s3))} ${val(s3)}` : null,
                  <Result key="r" value={s3} />,
                ]}
              />
            </>
          )}
        </Card>
      </section>

      {/* ③ 比べる */}
      <section className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-700" aria-labelledby="avail-compare">
        <h3 id="avail-compare" className="font-bold">
          ③ 1年に止まる時間で比べる
        </h3>
        <p className="text-sm text-slate-600 lg:text-base dark:text-slate-300">
          99.5% と 99.99% は数字では近く見えるが、1年（8,760 時間）に止まる時間は大きく違う。棒の長さは、いちばん長く止まるものを最大にした止まる時間。
        </p>
        <div className="space-y-2 lg:space-y-3">
          {bars.map((o) => (
            <DownBar key={o.label} {...o} max={maxDown} />
          ))}
        </div>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 lg:text-sm dark:text-slate-300">
          <span>
            <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-slate-400 align-middle dark:bg-slate-500" />
            部品1つ
          </span>
          <span>
            <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-teal-600 align-middle dark:bg-teal-400" />
            つないだシステム全体
          </span>
        </p>
      </section>

      <p className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">
        直列にすると、どの部品1つよりも稼働率が下がり、並列にすると、どの部品1つよりも上がる。全体の稼働率は、直列の中でいちばん弱い部品（単一障害点）で決まる。部品どうしの故障は互いに関係しない（独立）として計算している。実際の AZ の障害は、同じリージョンの中で同時に起きることもある。
      </p>
    </div>
  )
}

/**
 * 稼働率（0〜1 の小数）と、そこから出す差・積は小数第8位まで出す。
 * % で小数第2位までの稼働率（小数で第4位まで）どうしなら、積も丸めずに出せるので、式の「＝」がうそにならない
 */
const EXACT = 8
const val = (v: number) => num(v, EXACT)
/** relation に渡す [値, 桁数] の組（EXACT 桁で出す数） */
const ex = (...vs: number[]): [number, number][] => vs.map((v) => [v, EXACT])

/** 「(1 − 0.995)」。括弧の中で折り返さないよう、空白は改行しない空白にする */
const oneMinus = (v: number) => `(1 − ${val(v)})`

/* ---------------- マルチ AZ の例 ---------------- */

function MultiAzPanel({ a, b, par }: { a: number; b: number; par: number }) {
  const down1 = 1 - a
  const down2 = (1 - a) * (1 - b)
  const ratio = down2 > 0 ? down1 / down2 : null
  return (
    <div className="space-y-2 rounded-xl border-2 border-teal-700 p-3 lg:p-4 dark:border-teal-400" aria-live="polite">
      <p className="font-bold">マルチ AZ にすると、止まる時間はこれだけ減る</p>
      <div className="space-y-1.5">
        <Tile label="1つの AZ だけ" value={pctText(a)} sub={`1年に止まる時間 ${downtime(a)}`} />
        <Tile label="2つの AZ で並列" value={pctEq(par).replace(/^＝ /, '')} sub={`1年に止まる時間 ${downtime(par)}`} strong />
      </div>
      <p className="text-sm lg:text-base">
        止まる確率は {val(down1)} から {val(down1)} × {val(1 - b)} ＝ {val(down2)} に下がる
        {ratio !== null && Number.isFinite(ratio) ? `（${formatRate(ratio, 1).text} 分の1）` : ''}。2つの AZ が同時に止まったときだけ使えないから。
      </p>
    </div>
  )
}

function Tile({ label, value, sub, strong = false }: { label: string; value: string; sub: string; strong?: boolean }) {
  return (
    <div className={`rounded-lg px-3 py-2 ${strong ? 'bg-teal-50 dark:bg-teal-950' : 'bg-slate-100 dark:bg-slate-800'}`}>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="text-sm font-bold lg:text-base">{label}</span>
        <span className={`font-mono text-lg font-bold lg:text-xl ${strong ? 'text-teal-800 dark:text-teal-300' : ''}`}>{value}</span>
      </p>
      <p className="text-sm text-slate-600 dark:text-slate-300">{sub}</p>
    </div>
  )
}

/* ---------------- 入力 ---------------- */

function RateInput({ part, value, rate, onChange }: { part: Part; value: string; rate: number | null; onChange: (v: string) => void }) {
  const slider = rate === null ? 90 : Math.max(90, Math.min(100, rate * 100))
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={`avail-rate-${part}`} className="w-12 shrink-0 text-sm font-bold lg:w-14 lg:text-base">
        部品{part}
      </label>
      <span className="flex shrink-0 items-center gap-1">
        <input
          id={`avail-rate-${part}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          inputMode="decimal"
          aria-invalid={rate === null}
          className={`w-24 ${inputBase} ${rate === null ? inputNg : inputOk}`}
        />
        %
      </span>
      <input
        type="range"
        min={90}
        max={100}
        step={0.1}
        value={slider}
        onChange={(e) => onChange(String(Number(e.target.value)))}
        aria-label={`部品${part}の稼働率（スライダー、90〜100%）`}
        className="min-w-0 flex-1 accent-teal-700"
      />
    </div>
  )
}

/* ---------------- 表示の部品 ---------------- */

function Card({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-3 lg:space-y-3 lg:p-4 dark:border-slate-700">
      <p>
        <span className="font-bold">{title}</span>
        <span className="ml-2 text-sm text-slate-600 lg:text-base dark:text-slate-300">{note}</span>
      </p>
      {children}
    </div>
  )
}

/** 式の見出しの行（「稼働率 ＝ A × B」など）。続く計算の行は字下げして等幅で書く */
function Head({ children }: { children: ReactNode }) {
  return <>{children}</>
}

/** 式を1行ずつ並べる（スマホでも横にはみ出さないよう、1行を短くする） */
function Steps({ lines }: { lines: (ReactNode | null)[] }) {
  return (
    <div className="space-y-0.5 rounded-lg bg-slate-100 px-3 py-2 text-sm sm:text-[15px] lg:space-y-1 lg:px-4 lg:py-3 lg:text-base dark:bg-slate-800">
      {lines
        .filter((l) => l !== null)
        .map((l, i) => {
          const head = isValidElement(l) && l.type === Head
          return (
            <p key={i} className={head ? (i > 0 ? 'pt-1' : '') : 'break-words pl-4 font-mono'}>
              {l}
            </p>
          )
        })}
    </div>
  )
}

/** 結果の行：百分率（大きく）と、1年に止まる時間 */
function Result({ value }: { value: number | null }) {
  if (value === null) return <span>＝ —</span>
  return (
    <span className="font-sans">
      <span className="text-lg font-bold text-teal-800 lg:text-xl dark:text-teal-300">{pctEq(value)}</span>
      <span className="ml-1 text-slate-600 dark:text-slate-300">（1年に止まる時間 {downtime(value)}）</span>
    </span>
  )
}

function DownBar({ label, value, kind, max }: { label: string; value: number | null; kind: 'part' | 'sys'; max: number }) {
  const fill = kind === 'part' ? 'bg-slate-400 dark:bg-slate-500' : 'bg-teal-600 dark:bg-teal-400'
  const down = value === null ? null : 1 - value
  // とても短くても「ある」ことが見えるよう、0 でなければ最低 0.5% の幅にする（数字は文字で示す）
  const width = down === null || down <= 0 ? 0 : Math.max(0.5, (down / max) * 100)
  return (
    <div className="space-y-0.5">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm lg:text-base">
        <span className={kind === 'sys' ? 'font-bold' : ''}>{label}</span>
        <span className="text-xs tabular-nums sm:text-sm lg:text-base">{value === null ? '—' : `${pctShort(value)}・${downtime(value)}`}</span>
      </p>
      <span className="relative block h-3 rounded-sm bg-slate-100 lg:h-4 dark:bg-slate-800" aria-hidden>
        <span className={`absolute inset-y-0 left-0 rounded-sm ${fill}`} style={{ width: `${width}%` }} />
      </span>
    </div>
  )
}

/* ---------------- つなぎ方の図（SVG） ---------------- */

/** 箱の中の稼働率（入力どおりの桁の %） */
const show = (v: number | null) => (v === null ? '？' : pctText(v))

/**
 * SVG の図。スマホでも横スクロールせずに読める大きさにするので、kit の「横にスクロール」の案内は隠す。
 * 広い画面では一回り大きく描く（lg 以上は 34rem ≒ 580px）
 */
function Diagram({ h, title, children }: { h: number; title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-[420px] sm:max-w-[460px] lg:max-w-[34rem] [&_p]:hidden">
      <Svg w={W} h={h} title={title} minWidth={0}>
        {children}
      </Svg>
    </div>
  )
}

/** 図の幅（viewBox）。スマホ（図の幅 300px 前後）でほぼ等倍になる */
const W = 340
/** 入口・出口の x */
const IN = 16
const OUT = 324

/** 入口・出口の点と文字 */
function End({ x, y, label, dy = 21 }: { x: number; y: number; label: string; dy?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={4} fill={C.line} />
      <Label x={x} y={y + dy} size={12} color={C.muted}>
        {label}
      </Label>
    </g>
  )
}

/** 線をつなげて描く（折れ線） */
function Wire({ pts }: { pts: [number, number][] }) {
  return (
    <>
      {pts.slice(1).map(([x2, y2], i) => (
        <Line key={i} x1={pts[i][0]} y1={pts[i][1]} x2={x2} y2={y2} />
      ))}
    </>
  )
}

const BH = 48

/** 部品の箱（名前と稼働率） */
function Unit({ cx, cy, name, v, w = 104 }: { cx: number; cy: number; name: string; v: number | null; w?: number }) {
  return <Box x={cx - w / 2} y={cy - BH / 2} w={w} h={BH} label={`部品${name}`} sub={show(v)} fontSize={16} />
}

/** 内側のまとまりを点線で囲み、上に名前と稼働率を書く */
function Group({ x, y, w, h, label, v }: { x: number; y: number; w: number; h: number; label: string; v: number | null }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={C.accent} strokeWidth={2} strokeDasharray="6 4" />
      <Label x={x + w / 2} y={y - 9} size={13} weight={700} color={C.accent}>
        {label} {v === null ? '' : pctEq(v)}
      </Label>
    </g>
  )
}

/** 直列（2つか3つを一列に） */
function SeriesDiagram({ parts }: { parts: { name: string; v: number | null }[] }) {
  const y = 36
  const n = parts.length
  const w = n === 2 ? 104 : 86
  const gap = (OUT - IN - n * w) / (n + 1)
  // 3つのときは箱が入口・出口の近くまで来るので、「入口」「出口」の文字を箱の下に出す
  const dy = n === 2 ? 21 : 42
  return (
    <Diagram h={n === 2 ? 68 : 86} title={`直列：入口から${parts.map((p) => `部品${p.name}`).join('、')}を一列につないで出口へ`}>
      <Wire pts={[[IN, y], [OUT, y]]} />
      {parts.map((p, i) => (
        <Unit key={p.name} cx={IN + gap * (i + 1) + w * i + w / 2} cy={y} name={p.name} v={p.v} w={w} />
      ))}
      <End x={IN} y={y} label="入口" dy={dy} />
      <End x={OUT} y={y} label="出口" dy={dy} />
    </Diagram>
  )
}

function ParallelDiagram({ a, b }: { a: number | null; b: number | null }) {
  const top = 32
  const bottom = 96
  const y = (top + bottom) / 2
  return (
    <Diagram h={128} title="並列：入口で2つに分かれ、部品Aと部品Bを並べてつなぎ、出口で1つに戻る">
      <Wire pts={[[IN, y], [50, y]]} />
      <Wire pts={[[50, top], [50, bottom]]} />
      <Wire pts={[[50, top], [290, top]]} />
      <Wire pts={[[50, bottom], [290, bottom]]} />
      <Wire pts={[[290, top], [290, bottom]]} />
      <Wire pts={[[290, y], [OUT, y]]} />
      <Unit cx={170} cy={top} name="A" v={a} />
      <Unit cx={170} cy={bottom} name="B" v={b} />
      <End x={IN} y={y} label="入口" />
      <End x={OUT} y={y} label="出口" />
    </Diagram>
  )
}

/** A と B の並列に、C を直列 */
function ComboDiagram({ a, b, c, inner }: { a: number | null; b: number | null; c: number | null; inner: number | null }) {
  const top = 62
  const bottom = 130
  const y = (top + bottom) / 2
  return (
    <Diagram h={170} title="組合せ：部品Aと部品Bを並列につないだまとまりに、部品Cを直列につなぐ">
      <Group x={34} y={30} w={140} h={132} label="① 並列" v={inner} />
      <Wire pts={[[IN, y], [44, y]]} />
      <Wire pts={[[44, top], [44, bottom]]} />
      <Wire pts={[[44, top], [164, top]]} />
      <Wire pts={[[44, bottom], [164, bottom]]} />
      <Wire pts={[[164, top], [164, bottom]]} />
      <Wire pts={[[164, y], [OUT, y]]} />
      <Unit cx={104} cy={top} name="A" v={a} />
      <Unit cx={104} cy={bottom} name="B" v={b} />
      <Unit cx={250} cy={y} name="C" v={c} />
      <End x={IN} y={y} label="入口" />
      <End x={OUT} y={y} label="出口" />
    </Diagram>
  )
}
