import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Download, Upload } from 'lucide-react'
import { QUESTIONS } from '../lib/data'
import { UNITS, domainsOf } from '../data/units'
import { useLevel } from '../lib/useLevel'
import { LEVELS, LEVEL_LABEL, LEVEL_SHORT } from '../lib/types'
import { dayKey, exportAll, getAnswerLog, getMockHistory, getStudyLog, importAll, resetAll } from '../lib/storage'
import { domainFor, modeDef } from '../lib/mock'

interface Stat {
  key: string
  label: string
  answered: number
  correct: number
}

/** 学習記録：試験の分野別正答率（レーダー）、単元別、学習時間、模試の履歴、バックアップ */
export default function RecordsPage() {
  const log = getAnswerLog()
  const studied = getStudyLog()
  const mocks = getMockHistory()
  const [message, setMessage] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [level, setLevel] = useLevel()

  const answeredQs = QUESTIONS.filter((q) => log[q.id])
  const levelQs = answeredQs.filter((q) => q.levels.includes(level))

  // 選んだ試験の分野（ドメイン）ごと。問題がその試験で属する分野で数える
  const domains = domainsOf(level)
  const byDomain: Stat[] = domains.map((d) => {
    const qs = levelQs.filter((q) => domainFor(q, level) === d.id)
    return { key: d.id, label: d.short, answered: qs.length, correct: qs.filter((q) => log[q.id].lastCorrect).length }
  })

  const byUnit: Stat[] = UNITS.map((u) => {
    const qs = answeredQs.filter((q) => q.unit === u.id)
    return { key: u.id, label: `${u.id.slice(1)} ${u.title}`, answered: qs.length, correct: qs.filter((q) => log[q.id].lastCorrect).length }
  }).filter((s) => s.answered > 0)

  // 学習時間（直近14日）
  const today = Date.now()
  const days = Array.from({ length: 14 }, (_, i) => {
    const t = today - (13 - i) * 86400000
    const k = dayKey(t)
    const d = new Date(t)
    return { k, label: `${d.getMonth() + 1}/${d.getDate()}`, sec: studied[k] ?? 0 }
  })
  const totalSec = Object.values(studied).reduce((a, b) => a + b, 0)
  const weekSec = days.slice(7).reduce((a, b) => a + b.sec, 0)

  const download = () => {
    const blob = new Blob([exportAll()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `kj19-awslab-記録-${dayKey(Date.now())}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold">学習記録</h1>

      {/* 数字のタイル（1行に収まる小さな部品なので横に並べる） */}
      <section className="grid grid-cols-3 gap-2 text-center sm:gap-3">
        <Tile label="解いた問題" value={`${answeredQs.length}`} />
        <Tile label="今週の学習" value={formatMin(weekSec)} />
        <Tile label="累計の学習" value={formatMin(totalSec)} />
      </section>

      <section aria-labelledby="radar-h" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <h2 id="radar-h" className="font-bold">分野別の正答率</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">試験ガイドの分野（ドメイン）ごと。各問題の直近の解答で数えます。</p>
        <div role="group" aria-label="試験" className="mt-2 flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              title={LEVEL_LABEL[l]}
              className={`rounded-full border-2 px-3 py-0.5 text-sm font-bold ${
                level === l ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200' : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              {LEVEL_SHORT[l]}
            </button>
          ))}
        </div>
        <Radar stats={byDomain} />
        {/* 広い画面では分野名と値のあいだに棒を置き、値が分野名から遠く離れて見えないようにする */}
        <table className="mt-2 w-full text-sm">
          <caption className="sr-only">{LEVEL_LABEL[level]}の分野ごとの正答率</caption>
          <tbody>
            {byDomain.map((s, i) => (
              <tr key={s.key} className="border-t border-slate-100 dark:border-slate-800">
                <th className="py-1.5 pr-3 text-left font-normal sm:w-80">
                  <span className="mr-1 text-xs text-slate-500 dark:text-slate-400">第{i + 1}分野</span>
                  {domains[i].title}
                  <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">（{domains[i].weight}%）</span>
                </th>
                <td className="hidden py-1.5 pr-4 sm:table-cell" aria-hidden>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    {s.answered > 0 && <div className="h-full rounded-full bg-teal-600" style={{ width: `${(s.correct / s.answered) * 100}%` }} />}
                  </div>
                </td>
                <td className="py-1.5 text-right tabular-nums sm:w-16">{s.answered ? `${Math.round((s.correct / s.answered) * 100)}%` : '—'}</td>
                <td className="w-20 py-1.5 text-right text-xs text-slate-500 dark:text-slate-400 tabular-nums">{s.answered}問</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {byUnit.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-500 dark:text-slate-400">単元別</h2>
          {byUnit.map((s) => (
            <RateBar key={s.key} label={s.label} rate={s.correct / s.answered} value={`${Math.round((s.correct / s.answered) * 100)}%（${s.correct}/${s.answered}）`} />
          ))}
        </section>
      )}

      <section aria-labelledby="time-h" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <h2 id="time-h" className="font-bold">学習時間（直近14日・分）</h2>
        <StudyBars days={days} />
      </section>

      {mocks.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-500 dark:text-slate-400">模擬試験の履歴</h2>
          <ul className="space-y-2">
            {mocks.slice(0, 10).map((r) => (
              <li key={r.id}>
                <Link to={`/mock/result/${r.id}`} className="flex items-center gap-3 rounded-xl bg-white px-4 py-3 dark:bg-slate-900">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{modeDef(r.mode).label}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(r.finishedAt).toLocaleDateString('ja-JP')}</span>
                  </span>
                  <span className="tabular-nums">{Math.round((r.correctIds.length / Math.max(1, r.questionIds.length)) * 100)}%</span>
                  <ChevronRight className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <h2 className="font-bold">記録のバックアップ</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">学習記録はこの端末のブラウザにだけ保存されています。機種変更のときは書き出して、新しい端末で読み込んでください。</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={download} className="flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-600">
            <Download className="h-4 w-4" />
            書き出す
          </button>
          <button type="button" onClick={() => fileRef.current?.click()} className="flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-600">
            <Upload className="h-4 w-4" />
            読み込む
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="記録ファイルを選ぶ"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              const ok = importAll(await f.text())
              setMessage(ok ? '読み込みました。' : 'このファイルは読み込めませんでした。')
              e.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => {
              if (window.confirm('学習記録をすべて消します。よろしいですか？')) {
                resetAll()
                setMessage('記録を消しました。')
              }
            }}
            className="ml-auto rounded-xl px-3 py-2 text-sm text-red-700 dark:text-red-300"
          >
            記録を消す
          </button>
        </div>
        {message && <p className="text-sm text-teal-800 dark:text-teal-300">{message}</p>}
      </section>
    </div>
  )
}

function formatMin(sec: number): string {
  const m = Math.round(sec / 60)
  if (m < 60) return `${m}分`
  return `${Math.floor(m / 60)}時間${m % 60 ? `${m % 60}分` : ''}`
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900 sm:p-4">
      <div className="text-lg font-bold tabular-nums sm:text-2xl">{value}</div>
      <div className="text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">{label}</div>
    </div>
  )
}

/**
 * 正答率の横長のバー。スマホでは「名前・値」の行の下に棒、
 * 広い画面では「名前｜棒｜値」の1行にして、値が名前から遠く離れないようにする
 */
function RateBar({ label, rate, value }: { label: string; rate: number; value: string }) {
  return (
    <div className="rounded-xl bg-white p-3 text-sm dark:bg-slate-900 sm:flex sm:items-center sm:gap-4 sm:px-4">
      <div className="flex justify-between gap-2 sm:contents">
        <span className="min-w-0 truncate sm:w-72 sm:shrink-0">{label}</span>
        <span className="shrink-0 tabular-nums sm:order-last sm:w-32 sm:text-right">{value}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:mt-0 sm:flex-1" aria-hidden>
        <div className="h-full rounded-full bg-teal-600" style={{ width: `${rate * 100}%` }} />
      </div>
    </div>
  )
}

/** 長い分野名は「・」で2行に分ける（左右で切れないように） */
function radarLines(label: string): string[] {
  const k = label.indexOf('・')
  return label.length > 6 && k >= 0 ? [label.slice(0, k + 1), label.slice(k + 1)] : [label]
}

let measureCtx: CanvasRenderingContext2D | null | undefined

/**
 * 文字列の幅（px）。画面と同じフォントで測る（図の左右の余りを正しく見積もって、図を中央に置くため）。
 * 測れない環境では見積もる（全角は 1 字 = fs、半角は 0.62 字ぶん）
 */
function textWidth(s: string, fs: number): number {
  if (measureCtx === undefined) {
    try {
      measureCtx = document.createElement('canvas').getContext('2d')
    } catch {
      measureCtx = null
    }
  }
  if (measureCtx) {
    measureCtx.font = `${fs}px ${getComputedStyle(document.body).fontFamily}`
    const w = measureCtx.measureText(s).width
    if (w > 0) return w
  }
  let w = 0
  for (const ch of s) w += ch.charCodeAt(0) < 0x2e80 ? 0.62 : 1
  return w * fs
}

interface RadarGeom {
  W: number
  H: number
  cx: number
  cy: number
  R: number
  /** 頂点から分野名までの距離 */
  gap: number
  /** 分野名・値・目盛りの文字の大きさ、分野名の行の高さ */
  fsLabel: number
  fsValue: number
  fsScale: number
  lh: number
  /** 実寸で描くか（スマホ）。false なら viewBox を枠の幅に合わせて拡大・縮小する（広い画面） */
  actual: boolean
}

/** 上側の軸で分野名と値を持ち上げる量。値のベースラインが頂点より 6 上（100% の点の縁より上）に来るようにする */
function radarLift(lh: number, gap: number): number {
  return Math.max(0, lh + 6 - gap)
}

/** 広い画面の配置（viewBox 500×380 を枠の幅に合わせて拡大する。最大 2xl 幅） */
const RADAR_WIDE: RadarGeom = { W: 500, H: 380, cx: 250, cy: 198, R: 128, gap: 18, fsLabel: 13, fsValue: 12, fsScale: 10.5, lh: 15, actual: false }

/**
 * 狭い枠（スマホ）の配置。500 幅の図をそのまま縮めると分野名が 8px ほどになって読めないので、
 * 枠の幅で実寸に描き、文字は 12px 前後に保つ。分野名が左右にはみ出さない範囲で、いちばん大きい半径を選ぶ
 * （左右で分野名の長さが違うので、中心は左右の余りが等しくなる位置にずらす）
 */
function compactRadar(width: number, labels: string[]): RadarGeom {
  // タブレット程度の幅では、広い画面の図（13px）に近づける
  const roomy = width >= 480
  const fsLabel = roomy ? 13 : 12
  const fsValue = roomy ? 12 : 11
  const fsScale = roomy ? 10.5 : 10
  const lh = roomy ? 15 : 14
  const gap = roomy ? 14 : 10
  const pad = 4
  const n = labels.length
  const ang = labels.map((_, i) => -Math.PI / 2 + (2 * Math.PI * i) / n)
  const wid = labels.map((l) => Math.max(...radarLines(l).map((t) => textWidth(t, fsLabel)), textWidth('100%', fsValue)))
  // 中心から右端・左端までの長さ（半径 R のとき）
  const extent = (R: number) => {
    let right = R
    let left = R
    ang.forEach((a, i) => {
      const x = Math.cos(a) * (R + gap)
      const anchor = Math.abs(x) < 8 ? 'middle' : x > 0 ? 'start' : 'end'
      right = Math.max(right, x + (anchor === 'start' ? wid[i] : anchor === 'middle' ? wid[i] / 2 : 0))
      left = Math.max(left, -x + (anchor === 'end' ? wid[i] : anchor === 'middle' ? wid[i] / 2 : 0))
    })
    return { right, left }
  }
  let R = Math.min(128, Math.floor(width / 2) - pad)
  while (R > 40) {
    const { right, left } = extent(R)
    if (right + left <= width - pad * 2) break
    R--
  }
  const { right, left } = extent(R)
  const cx = pad + left + (width - pad * 2 - right - left) / 2
  // 上下：いちばん上の分野名（その下に値）と、いちばん下の分野名＋値が収まる高さ。上端にはホバーの吹き出しの場所を空ける
  let top = R
  let bottom = R
  ang.forEach((a, i) => {
    const y = Math.sin(a) * (R + gap)
    const lines = radarLines(labels[i]).length
    const upper = y < -R * 0.5
    const firstBaseline = upper ? y - (lines - 1) * lh - radarLift(lh, gap) : y
    top = Math.max(top, -(firstBaseline - fsLabel))
    bottom = Math.max(bottom, firstBaseline + lh * lines + 4)
  })
  const tip = 30
  const cy = tip + top
  return { W: width, H: Math.ceil(cy + bottom + pad), cx, cy, R, gap, fsLabel, fsValue, fsScale, lh, actual: true }
}

/**
 * レーダーチャート（単一系列なので凡例なし）。目盛りは 25% 刻みの細い線、
 * 値は 2px の線と薄い塗り、頂点に 8px の点（surface の縁取り）。解答 0 の軸は「—」。
 * 広い画面では図を大きくして（最大 2xl 幅）、分野名を読みやすくする。
 * 狭い枠では実寸で描き、文字が小さくなりすぎないようにする（compactRadar）
 */
function Radar({ stats }: { stats: Stat[] }) {
  const [hover, setHover] = useState<number | null>(null)
  const [box, boxW] = useBoxWidth(RADAR_WIDE.W)
  const g = boxW < 600 ? compactRadar(boxW, stats.map((s) => s.label)) : RADAR_WIDE
  const { W, H, cx, cy, R, gap, fsLabel, fsValue, fsScale, lh } = g
  const n = stats.length
  const angle = (i: number) => -Math.PI / 2 + (2 * Math.PI * i) / n
  const pt = (i: number, r: number) => [cx + Math.cos(angle(i)) * r, cy + Math.sin(angle(i)) * r] as const
  const rate = (s: Stat) => (s.answered ? s.correct / s.answered : 0)
  const poly = stats.map((s, i) => pt(i, R * rate(s)).join(',')).join(' ')
  // 目盛りの数字は、真下に近い2本の軸のあいだに置く（上の軸の分野名・値と重ならないように）
  const k = Math.round(n / 2 - 0.5)
  const scaleAngle = -Math.PI / 2 + (2 * Math.PI * (k + 0.5)) / n
  const scalePt = (f: number) => {
    const d = R * f * Math.cos(Math.PI / n) - 4
    return [cx + Math.cos(scaleAngle) * d, cy + Math.sin(scaleAngle) * d] as const
  }

  // 吹き出しは図の上端の中央（狭い枠では中心がずれるので、左右にはみ出さない位置に寄せる）
  const tipX = Math.min(Math.max(cx, 97), W - 97)

  return (
    <div ref={box} className="mt-2">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width={g.actual ? W : undefined}
        height={g.actual ? H : undefined}
        className={`mx-auto block h-auto w-full ${g.actual ? '' : 'max-w-md sm:max-w-lg lg:max-w-xl 2xl:max-w-2xl'}`}
        role="img"
        aria-label="大分類ごとの正答率のレーダーチャート（数値は下の表）"
      >
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={stats.map((_, i) => pt(i, R * f).join(',')).join(' ')} fill="none" stroke="var(--fig-line)" strokeOpacity={0.45} strokeWidth={1} />
        ))}
        {stats.map((_, i) => {
          const [x, y] = pt(i, R)
          return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="var(--fig-line)" strokeOpacity={0.45} strokeWidth={1} />
        })}
        {[0.5, 1].map((f) => {
          const [x, y] = scalePt(f)
          return (
            <text key={f} x={x} y={y} textAnchor="middle" fontSize={fsScale} fill="var(--fig-muted)">
              {f * 100}%
            </text>
          )
        })}
        <polygon points={poly} fill="var(--fig-accent)" fillOpacity={0.12} stroke="var(--fig-accent)" strokeWidth={2} strokeLinejoin="round" />
        {stats.map((s, i) => {
          const [x, y] = pt(i, R * rate(s))
          const [lx, ly0] = pt(i, R + gap)
          const anchor = Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end'
          const lines = radarLines(s.label)
          // 上側の軸は、値の文字が外側の目盛りの頂点（と 100% の点）に重ならない高さまで、分野名ごと持ち上げる
          const upper = ly0 < cy - R * 0.5
          const ly = ly0 + (upper ? -(lines.length - 1) * lh - radarLift(lh, gap) : 0)
          return (
            <g key={s.key} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} tabIndex={0}>
              <circle cx={x} cy={y} r={14} fill="transparent" />
              <circle cx={x} cy={y} r={4.5} fill="var(--fig-accent)" stroke="var(--fig-bg)" strokeWidth={2} />
              <text x={lx} y={ly} textAnchor={anchor} fontSize={fsLabel} fill="var(--fig-fg)">
                {lines.map((t, j) => (
                  <tspan key={j} x={lx} dy={j === 0 ? 0 : lh}>
                    {t}
                  </tspan>
                ))}
              </text>
              <text x={lx} y={ly + lh * lines.length} textAnchor={anchor} fontSize={fsValue} fill="var(--fig-muted)">
                {s.answered ? `${Math.round(rate(s) * 100)}%` : '—'}
              </text>
              <title>{`${s.label}：${s.answered ? `${Math.round(rate(s) * 100)}%（${s.correct}/${s.answered}問）` : 'まだ解いていない'}`}</title>
            </g>
          )
        })}
        {hover !== null && stats[hover] && (
          <g pointerEvents="none">
            <rect x={tipX - 95} y={4} width={190} height={24} rx={6} fill="var(--fig-panel)" stroke="var(--fig-line)" />
            <text x={tipX} y={20} textAnchor="middle" fontSize={12} fill="var(--fig-fg)">
              {stats[hover].label} {stats[hover].answered ? `${stats[hover].correct}/${stats[hover].answered}問` : '未解答'}
            </text>
          </g>
        )}
      </svg>
    </div>
  )
}

/** 親の横幅（CSS px）。図を拡大・縮小せず、文字を実寸で描くために使う */
function useBoxWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(fallback)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const w = Math.round(el.clientWidth)
      if (w > 0) setWidth(w)
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/**
 * 学習時間の縦棒（単一系列。上端だけ角丸、0 の日は棒なし）。
 * 枠の横幅に合わせて実寸で描く（拡大して文字が大きくなりすぎない・スマホで小さくなりすぎない）。
 * 広い画面では高さと棒の幅を増やし、日付を毎日表示する
 */
function StudyBars({ days }: { days: { k: string; label: string; sec: number }[] }) {
  const [box, W] = useBoxWidth(420)
  const wide = W >= 640
  const H = wide ? 250 : 170
  const fs = wide ? 13 : 11
  const left = wide ? 40 : 30
  const bottom = wide ? 30 : 24
  const top = 12
  const max = Math.max(30 * 60, ...days.map((d) => d.sec))
  const maxMin = Math.ceil(max / 60 / 30) * 30
  const plotH = H - bottom - top
  const band = (W - left - 8) / days.length
  const bw = Math.max(4, Math.min(wide ? 40 : 18, band - 6))
  const everyDay = band >= fs * 4
  const y = (min: number) => top + plotH - (min / maxMin) * plotH
  return (
    <div ref={box} className="mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block h-auto w-full" role="img" aria-label="直近14日の学習時間（分）">
        {[0, maxMin / 2, maxMin].map((m) => (
          <g key={m}>
            <line x1={left} x2={W - 4} y1={y(m)} y2={y(m)} stroke="var(--fig-line)" strokeOpacity={0.4} strokeWidth={1} />
            <text x={left - 6} y={y(m) + fs * 0.35} textAnchor="end" fontSize={fs} fill="var(--fig-muted)">
              {m}
            </text>
          </g>
        ))}
        {days.map((d, i) => {
          const m = d.sec / 60
          const x = left + i * band + (band - bw) / 2
          const h = (m / maxMin) * plotH
          const r = Math.min(4, h / 2)
          return (
            <g key={d.k}>
              {h > 0.5 && (
                <path
                  d={`M${x},${y(0)} V${y(m) + r} Q${x},${y(m)} ${x + r},${y(m)} H${x + bw - r} Q${x + bw},${y(m)} ${x + bw},${y(m) + r} V${y(0)} Z`}
                  fill="var(--fig-accent)"
                >
                  <title>{`${d.label}：${Math.round(m)}分`}</title>
                </path>
              )}
              <rect x={left + i * band} y={top} width={band} height={plotH} fill="transparent">
                <title>{`${d.label}：${Math.round(m)}分`}</title>
              </rect>
              {(everyDay || i % 2 === 1 || i === days.length - 1) && (
                <text x={x + bw / 2} y={H - (wide ? 9 : 8)} textAnchor="middle" fontSize={fs} fill="var(--fig-muted)">
                  {d.label}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
