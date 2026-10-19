import { isValidElement, useState, type ReactNode } from 'react'
import { Box, C, Label, Line, Svg } from './kit'
import {
  availabilityFromMtbf,
  combo,
  eq,
  formatRate,
  hours,
  num,
  parallel,
  parseHours,
  parseRate,
  percent,
  relation,
  series,
  type ComboKind,
} from '../lib/availability'

/**
 * 稼働率の計算ツール：
 * ① MTBF・MTTR から装置1台の稼働率を求める（稼働率＝MTBF÷(MTBF＋MTTR)）
 * ② 装置A・B・Cの稼働率から、直列（A×B）・並列（1−(1−A)(1−B)）・直列と並列の組合せの稼働率を、つなぎ方の図と式で示す
 * ③ 1台のときと、つなぎ方ごとの稼働率を棒で比べる
 */

type Dev = 'A' | 'B' | 'C'
const DEVS: Dev[] = ['A', 'B', 'C']

const COMBOS: { kind: ComboKind; label: string }[] = [
  { kind: 'parallelThenSeries', label: 'AとBの並列に、Cを直列' },
  { kind: 'seriesThenParallel', label: 'AとBの直列に、Cを並列' },
]

const inputBase = 'rounded-lg border-2 bg-white px-2 py-1.5 font-mono text-base dark:bg-slate-800'
const inputOk = 'border-slate-300 dark:border-slate-600'
const inputNg = 'border-red-500 dark:border-red-400'

export default function AvailabilityCalc() {
  const [mtbfText, setMtbfText] = useState('990')
  const [mttrText, setMttrText] = useState('10')
  const [rateText, setRateText] = useState<Record<Dev, string>>({ A: '0.8', B: '0.8', C: '0.95' })
  const [kind, setKind] = useState<ComboKind>('parallelThenSeries')

  const mtbf = parseHours(mtbfText)
  const mttr = parseHours(mttrText)
  const single = mtbf === null || mttr === null ? null : availabilityFromMtbf(mtbf, mttr)

  const r: Record<Dev, number | null> = { A: parseRate(rateText.A), B: parseRate(rateText.B), C: parseRate(rateText.C) }
  const { A: a, B: b, C: c } = r
  const ser = a !== null && b !== null ? series(a, b) : null
  const par = a !== null && b !== null ? parallel(a, b) : null
  const cmb = a !== null && b !== null && c !== null ? combo(kind, a, b, c) : null

  const setRate = (d: Dev, v: string) => setRateText((prev) => ({ ...prev, [d]: v }))

  const bars: { label: string; value: number | null; kind: 'dev' | 'sys' }[] = [
    { label: '装置A 1台', value: a, kind: 'dev' },
    { label: '装置B 1台', value: b, kind: 'dev' },
    { label: '装置C 1台', value: c, kind: 'dev' },
    { label: '直列（AとB）', value: ser, kind: 'sys' },
    { label: '並列（AとB）', value: par, kind: 'sys' },
    { label: '組合せ', value: cmb?.total ?? null, kind: 'sys' },
  ]
  // 数字の列の幅は、いちばん長い数字に合わせる（0.99999 のように桁が増えても棒の右端がそろい、はみ出さない）
  const valueWidth = `${Math.max(6, ...bars.map((o) => (o.value === null ? 1 : num(o.value).length))) + 0.5}ch`

  return (
    <div className="space-y-5 text-[15px] lg:space-y-6 lg:text-base">
      {/* ① MTBF・MTTR から */}
      <section className="space-y-3" aria-labelledby="avail-mtbf">
        <h3 id="avail-mtbf" className="font-bold">
          ① 装置1台の稼働率（MTBF・MTTR から）
        </h3>
        <div className="flex flex-wrap gap-4">
          <HoursInput label="MTBF（平均故障間隔）" value={mtbfText} ok={mtbf !== null} onChange={setMtbfText} />
          <HoursInput label="MTTR（平均修復時間）" value={mttrText} ok={mttr !== null} onChange={setMttrText} />
        </div>
        {(mtbf === null || mttr === null) && <p className="text-sm text-red-600 dark:text-red-400">時間は 0 以上の数で入力してください（例：990）。</p>}
        {mtbf !== null && mttr !== null && single === null && (
          <p className="text-sm text-red-600 dark:text-red-400">MTBF と MTTR が両方 0 だと計算できません。</p>
        )}

        {mtbf !== null && mttr !== null && single !== null && (
          <>
            <Cycle mtbf={mtbf} mttr={mttr} />
            <Steps
              lines={[
                <Head>
                  <b>稼働率</b> ＝ MTBF ÷ (MTBF ＋ MTTR)
                </Head>,
                `＝ ${hours(mtbf)} ÷ (${hours(mtbf)} ＋ ${hours(mttr)})`,
                `＝ ${hours(mtbf)} ÷ ${hours(mtbf + mttr)}`,
                <Result key="r" value={single} />,
              ]}
            />
            <div className="flex flex-wrap items-center gap-2 text-sm lg:text-base">
              <span className="w-full text-slate-600 sm:w-auto dark:text-slate-300">
                この稼働率を ② の装置に入れる{formatRate(single).approx ? `（小数第4位までに丸めて ${num(single)} を入れる）` : ''}：
              </span>
              {DEVS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setRate(d, num(single))}
                  aria-label={`この稼働率を装置${d}に入れる`}
                  className="rounded-lg border-2 border-teal-700 px-3 py-1 font-bold text-teal-800 hover:bg-teal-50 dark:border-teal-400 dark:text-teal-200 dark:hover:bg-teal-950"
                >
                  装置{d}
                </button>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ② 装置をつなぐ */}
      <section className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700" aria-labelledby="avail-connect">
        <h3 id="avail-connect" className="font-bold">
          ② 装置をつないだときの稼働率
        </h3>
        {/* 入力とスライダーの行は、下の直列・並列のカード、③の棒と同じく横幅いっぱいに使う（寄せ方をそろえる。スライダーが長いほど細かく動かせる） */}
        <div className="space-y-2">
          {DEVS.map((d) => (
            <RateInput key={d} dev={d} value={rateText[d]} rate={r[d]} onChange={(v) => setRate(d, v)} />
          ))}
          {DEVS.some((d) => r[d] === null) && (
            <p className="text-sm text-red-600 dark:text-red-400">稼働率は 0〜1 の小数で入力してください（例：0.95）。</p>
          )}
        </div>

        <Card title="直列" note="AとBの両方が動いているときだけ使える">
          <SeriesDiagram a={a} b={b} />
          <Steps
            lines={[
              <Head>
                <b>稼働率</b> ＝ A × B
              </Head>,
              a !== null && b !== null ? `${relation(...ex(a, b))} ${val(a)} × ${val(b)}` : '＝ —',
              <Result key="r" value={ser} />,
            ]}
          />
        </Card>

        <Card title="並列" note="AとBのどちらか1台が動いていれば使える（2台とも止まったときだけ使えない）">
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
                  {relation(...ex((1 - a) * (1 - b)))} 1 − {val((1 - a) * (1 - b))} <span className="text-slate-500 dark:text-slate-400">（2台とも止まる確率を1から引く）</span>
                </>
              ) : null,
              <Result key="r" value={par} />,
            ]}
          />
        </Card>

        <Card title="直列と並列の組合せ" note="内側のまとまり（①）を1台の装置とみなして、順に計算する">
          <div role="group" aria-label="組合せのつなぎ方" className="grid gap-2 sm:grid-cols-2">
            {COMBOS.map((o) => (
              <button
                key={o.kind}
                type="button"
                aria-pressed={kind === o.kind}
                onClick={() => setKind(o.kind)}
                className={`rounded-lg border-2 px-3 py-1.5 text-sm font-bold lg:py-2 lg:text-base ${
                  kind === o.kind
                    ? 'border-teal-700 bg-teal-700 text-white dark:border-teal-400 dark:bg-teal-400 dark:text-slate-900'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                {kind === o.kind ? '● ' : '○ '}
                {o.label}
              </button>
            ))}
          </div>
          {kind === 'parallelThenSeries' ? (
            <ComboPSDiagram a={a} b={b} c={c} inner={cmb?.inner ?? null} />
          ) : (
            <ComboSPDiagram a={a} b={b} c={c} inner={cmb?.inner ?? null} />
          )}
          {kind === 'parallelThenSeries' ? (
            <Steps
              lines={[
                <Head>
                  <b>① 並列部分</b> ＝ 1 − (1 − A) × (1 − B)
                </Head>,
                a !== null && b !== null && cmb ? `${relation(...ex(1 - a, 1 - b))} 1 − ${val(1 - a)} × ${val(1 - b)} ${eq(cmb.inner)}` : '＝ —',
                <Head>
                  <b>② 全体</b> ＝ ① × C
                </Head>,
                cmb && c !== null ? `${relation([cmb.inner, 4], ...ex(c))} ${num(cmb.inner)} × ${val(c)}` : '＝ —',
                <Result key="r" value={cmb?.total ?? null} />,
              ]}
            />
          ) : (
            <Steps
              lines={[
                <Head>
                  <b>① 直列部分</b> ＝ A × B
                </Head>,
                a !== null && b !== null && cmb ? `${relation(...ex(a, b))} ${val(a)} × ${val(b)} ${eq(cmb.inner)}` : '＝ —',
                <Head>
                  <b>② 全体</b> ＝ 1 − (1 − ①) × (1 − C)
                </Head>,
                cmb && c !== null ? `${relation([1 - cmb.inner, 4], ...ex(1 - c))} 1 − ${num(1 - cmb.inner)} × ${val(1 - c)}` : '＝ —',
                <Result key="r" value={cmb?.total ?? null} />,
              ]}
            />
          )}
        </Card>
      </section>

      {/* ③ 比べる */}
      <section className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-700" aria-labelledby="avail-compare">
        <h3 id="avail-compare" className="font-bold">
          ③ 1台のときと比べる
        </h3>
        {/* 棒の行は横幅いっぱい（①の帯・②のスライダーと寄せ方をそろえる）。名前と数字の間は棒がつなぐ */}
        <div className="space-y-1.5 lg:space-y-2">
          {bars.map((o) => (
            <Bar key={o.label} {...o} valueWidth={valueWidth} />
          ))}
        </div>
        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 lg:text-sm dark:text-slate-300">
          <span>
            <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-slate-400 align-middle dark:bg-slate-500" />
            装置1台
          </span>
          <span>
            <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-teal-600 align-middle dark:bg-teal-400" />
            つないだシステム全体
          </span>
          <span>棒の長さは 0〜1</span>
        </p>
      </section>

      <p className="text-xs text-slate-500 lg:text-sm dark:text-slate-400">
        直列にすると、どの装置1台よりも稼働率が下がり、並列にすると、どの装置1台よりも上がる。並列は「止まる確率どうしを掛けてから1から引く」。直列の式（掛け算）と取り違えないこと。装置どうしの故障は互いに関係しない（独立）として計算している。
      </p>
    </div>
  )
}

/**
 * 入力した稼働率と、そこから出す差（1 − A）・積（(1 − A) × (1 − B)）は小数第8位まで出す。
 * 小数第4位までの稼働率どうしなら積も丸めずに出せるので、式の「＝」がうそにならない
 */
const EXACT = 8
const val = (v: number) => num(v, EXACT)
/** relation に渡す [値, 桁数] の組（EXACT 桁で出す数） */
const ex = (...vs: number[]): [number, number][] => vs.map((v) => [v, EXACT])

/** 「(1 − 0.8)」。括弧の中で折り返さないよう、空白は改行しない空白にする */
const oneMinus = (v: number) => `(1\u00a0−\u00a0${val(v)})`

/* ---------------- 入力 ---------------- */

function HoursInput({ label, value, ok, onChange }: { label: string; value: string; ok: boolean; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1 text-sm lg:text-base">
      {label}
      <span className="flex items-center gap-1">
        <input value={value} onChange={(e) => onChange(e.target.value)} inputMode="decimal" className={`w-28 ${inputBase} ${ok ? inputOk : inputNg}`} />
        時間
      </span>
    </label>
  )
}

function RateInput({ dev, value, rate, onChange }: { dev: Dev; value: string; rate: number | null; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={`avail-rate-${dev}`} className="w-14 shrink-0 text-sm font-bold lg:w-16 lg:text-base">
        装置{dev}
      </label>
      <input
        id={`avail-rate-${dev}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        inputMode="decimal"
        className={`w-24 shrink-0 ${inputBase} ${rate === null ? inputNg : inputOk}`}
      />
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={rate ?? 0}
        onChange={(e) => onChange(e.target.value)}
        aria-label={`装置${dev}の稼働率（スライダー）`}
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
            <p key={i} className={head ? (i > 0 ? 'pt-1' : '') : 'pl-4 font-mono'}>
              {l}
            </p>
          )
        })}
    </div>
  )
}

function Result({ value }: { value: number | null }) {
  if (value === null) return <span>＝ —</span>
  return (
    <span>
      <span className="text-lg font-bold text-teal-800 lg:text-xl dark:text-teal-300">{eq(value)}</span>
      <span className="ml-1 font-sans text-slate-600 dark:text-slate-300">（{percent(value)}）</span>
    </span>
  )
}

/** 1回の「動く → 故障 → 修理」の時間を、帯の長さで示す */
function Cycle({ mtbf, mttr }: { mtbf: number; mttr: number }) {
  const total = mtbf + mttr
  // 修理の時間がとても短くても見えるよう、帯の幅は最低 3% にする（数字は文字で示す）
  const repairPct = mttr === 0 ? 0 : Math.min(97, Math.max(3, (mttr / total) * 100))
  return (
    <div className="space-y-1">
      <p className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">1回の「動く → 故障 → 修理が終わる」の流れ（帯の長さは時間の比）</p>
      <div className="flex h-7 overflow-hidden rounded-md border border-slate-300 text-xs font-bold lg:h-9 lg:text-sm dark:border-slate-600" aria-hidden>
        <div className="flex items-center justify-center bg-emerald-200 text-emerald-950 dark:bg-emerald-800 dark:text-emerald-50" style={{ width: `${100 - repairPct}%` }}>
          {100 - repairPct >= 25 ? '動いている' : ''}
        </div>
        {repairPct > 0 && (
          <div className="flex items-center justify-center border-l-2 border-red-600 bg-red-200 text-red-950 dark:border-red-400 dark:bg-red-900 dark:text-red-50" style={{ width: `${repairPct}%` }}>
            {repairPct >= 25 ? '修理中' : ''}
          </div>
        )}
      </div>
      <p className="flex flex-wrap justify-between gap-x-3 text-xs lg:text-sm">
        <span>
          <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-emerald-200 align-middle dark:bg-emerald-800" />
          動いている（MTBF）{hours(mtbf)}時間
        </span>
        <span>
          <span className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-red-200 align-middle dark:bg-red-900" />
          修理中（MTTR）{hours(mttr)}時間
        </span>
      </p>
    </div>
  )
}

function Bar({ label, value, kind, valueWidth }: { label: string; value: number | null; kind: 'dev' | 'sys'; valueWidth: string }) {
  const fill = kind === 'dev' ? 'bg-slate-400 dark:bg-slate-500' : 'bg-teal-600 dark:bg-teal-400'
  return (
    <div className="flex items-center gap-2 text-sm lg:gap-3">
      <span className={`w-24 shrink-0 text-xs sm:w-28 sm:text-sm lg:w-32 lg:text-base ${kind === 'sys' ? 'font-bold' : ''}`}>{label}</span>
      <span className="relative h-4 min-w-0 flex-1 rounded-sm bg-slate-100 lg:h-5 dark:bg-slate-800" aria-hidden>
        <span className={`absolute inset-y-0 left-0 rounded-sm ${fill}`} style={{ width: `${(value ?? 0) * 100}%` }} />
      </span>
      <span className="shrink-0 text-right font-mono text-xs sm:text-sm lg:text-base" style={{ width: valueWidth }}>
        {value === null ? '—' : num(value)}
      </span>
    </div>
  )
}

/* ---------------- つなぎ方の図（SVG） ---------------- */

/** 箱の中の稼働率（入力したとおりの桁）。桁がとても多いときは箱に収まるよう「稼働率」を省く */
const show = (v: number | null) => {
  if (v === null) return '？'
  const t = val(v)
  return t.length > 8 ? t : `稼働率 ${t}`
}

/**
 * SVG の図。スマホでも横スクロールせずに読める大きさにするので、kit の「横にスクロール」の案内は隠す。
 * 広い画面では一回り大きく描く（lg 以上は 34rem ≒ 580px。箱の文字が 24px 前後になり、式の文字より目立つ）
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
function End({ x, y, label }: { x: number; y: number; label: string }) {
  return (
    <g>
      <circle cx={x} cy={y} r={4} fill={C.line} />
      <Label x={x} y={y + 21} size={12} color={C.muted}>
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

const BW = 104
const BH = 48

/** 装置の箱（名前と稼働率） */
function Unit({ cx, cy, name, v }: { cx: number; cy: number; name: string; v: number | null }) {
  return <Box x={cx - BW / 2} y={cy - BH / 2} w={BW} h={BH} label={`装置${name}`} sub={show(v)} fontSize={15} />
}

/** 内側のまとまりを点線で囲み、上に名前と稼働率を書く */
function Group({ x, y, w, h, label, v }: { x: number; y: number; w: number; h: number; label: string; v: number | null }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={C.accent} strokeWidth={2} strokeDasharray="6 4" />
      <Label x={x + w / 2} y={y - 9} size={13} weight={700} color={C.accent}>
        {label} {v === null ? '' : eq(v)}
      </Label>
    </g>
  )
}

function SeriesDiagram({ a, b }: { a: number | null; b: number | null }) {
  const y = 36
  return (
    <Diagram h={68} title="直列：入口から装置A、装置Bを一列につないで出口へ">
      <Wire pts={[[IN, y], [OUT, y]]} />
      <Unit cx={110} cy={y} name="A" v={a} />
      <Unit cx={230} cy={y} name="B" v={b} />
      <End x={IN} y={y} label="入口" />
      <End x={OUT} y={y} label="出口" />
    </Diagram>
  )
}

function ParallelDiagram({ a, b }: { a: number | null; b: number | null }) {
  const top = 32
  const bottom = 96
  const y = (top + bottom) / 2
  return (
    <Diagram h={128} title="並列：入口で2つに分かれ、装置Aと装置Bを並べてつなぎ、出口で1つに戻る">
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

/** AとBの並列に、Cを直列 */
function ComboPSDiagram({ a, b, c, inner }: { a: number | null; b: number | null; c: number | null; inner: number | null }) {
  const top = 62
  const bottom = 130
  const y = (top + bottom) / 2
  return (
    <Diagram h={170} title="組合せ：装置Aと装置Bを並列につないだまとまりに、装置Cを直列につなぐ">
      <Group x={34} y={30} w={140} h={132} label="① 並列部分" v={inner} />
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

/** AとBの直列に、Cを並列 */
function ComboSPDiagram({ a, b, c, inner }: { a: number | null; b: number | null; c: number | null; inner: number | null }) {
  const top = 62
  const bottom = 136
  const y = (top + bottom) / 2
  return (
    <Diagram h={170} title="組合せ：装置Aと装置Bを直列につないだまとまりと、装置Cを並列につなぐ">
      <Group x={42} y={30} w={242} h={64} label="① 直列部分" v={inner} />
      <Wire pts={[[IN, y], [32, y]]} />
      <Wire pts={[[32, top], [32, bottom]]} />
      <Wire pts={[[32, top], [296, top]]} />
      <Wire pts={[[32, bottom], [296, bottom]]} />
      <Wire pts={[[296, top], [296, bottom]]} />
      <Wire pts={[[296, y], [OUT, y]]} />
      <Unit cx={104} cy={top} name="A" v={a} />
      <Unit cx={222} cy={top} name="B" v={b} />
      <Unit cx={164} cy={bottom} name="C" v={c} />
      <End x={IN} y={y} label="入口" />
      <End x={OUT} y={y} label="出口" />
    </Diagram>
  )
}
