import { useState, type ReactNode } from 'react'
import { BITS_PER_TB, transferDays } from '../lib/transfertime'

/**
 * ネットワークで AWS へデータを移すのにかかる日数を計算するツール。
 * 入力：データ量（TB）・回線の帯域（Mbps／Gbps）・使える割合（％）。
 * ① ビットに直す → ② 実際に使える速度 → ③ 秒数 → ④ 日数 の順に式を見せ、
 * 日数を「1日以内／1週間以内／1週間をこえる」の帯（対数の目盛り）の上に印で示す。
 * 判定：1週間以内なら AWS DataSync（回線はインターネットか AWS Direct Connect）。
 * 1週間をこえるなら、回線を太くする（Direct Connect）・AWS Data Transfer Terminal に持ち込む を先に出し、
 * AWS Snowball Edge は「2025-11-07 から新規受付を停止」の注記つきで最後に添える（docs/research.md の 8章）。
 * 1週間という区切りは、このツールの目安（AWS の決まりではない）。画面にもそう書き添え、「判定」ではなく「目安」と書く
 */

type BwUnit = 'Mbps' | 'Gbps'

/** 1日の秒数 */
const DAY_SEC = 86400
/** 目安の区切り（日） */
const WEEK = 7

const PRESETS: { label: string; tb: string; bw: string; unit: BwUnit; util: number }[] = [
  { label: '10TB・100Mbps・50%', tb: '10', bw: '100', unit: 'Mbps', util: 50 },
  { label: '50TB・1Gbps・80%', tb: '50', bw: '1', unit: 'Gbps', util: 80 },
  { label: '200TB・10Gbps・80%', tb: '200', bw: '10', unit: 'Gbps', util: 80 },
  { label: '1,000TB・1Gbps・80%', tb: '1000', bw: '1', unit: 'Gbps', util: 80 },
]

/** 入力の数字を読む（全角の数字・カンマも受け付ける）。正の有限の数でなければ null */
function parsePositive(text: string): number | null {
  const t = text
    .trim()
    .replace(/[０-９．]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[,，]/g, '')
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return null
  const n = Number(t)
  return Number.isFinite(n) && n > 0 ? n : null
}

const fmt = (n: number, digits = 1) => n.toLocaleString('ja-JP', { maximumFractionDigits: digits })
/** 入力した値とそこから掛け算で出る値は、丸めずにそのまま出す（浮動小数点の端数だけを落とす） */
const fmtExact = (n: number) => n.toLocaleString('ja-JP', { maximumSignificantDigits: 15 })
/** 有効数字 digits けたで出す */
const fmtSig = (n: number, digits: number) => Number(n.toPrecision(digits)).toLocaleString('ja-JP', { maximumSignificantDigits: digits })
/** 丸めた値 shown が元の値 n と（浮動小数点の誤差を除いて）同じか */
const same = (shown: number, n: number) => Math.abs(shown - n) <= Math.abs(n) * 1e-9

/** 大きな数を「4 × 10^14」の形にする（有効数字3けた）。exact は丸めずに書けたかどうか（＝ か ≒ かを選ぶのに使う） */
function sci(n: number): { node: ReactNode; exact: boolean } {
  if (n < 1e6) return { node: fmtExact(n), exact: true }
  const exp = Math.floor(Math.log10(n))
  const mant = Number((n / 10 ** exp).toPrecision(3))
  // 丸めで 10 になったときは桁を上げる
  const [m, e] = mant >= 10 ? [mant / 10, exp + 1] : [mant, exp]
  return {
    node: (
      <>
        {m === 1 ? '' : `${fmtExact(m)} × `}10<sup>{e}</sup>
      </>
    ),
    exact: same(m * 10 ** e, n),
  }
}

/** 日数を読みやすい長さの言葉にする（1分未満は秒で） */
function durationText(days: number): string {
  const sec = days * DAY_SEC
  if (sec < 60) return `約 ${fmtSig(sec, 2)} 秒`
  if (days < 1 / 24) return `約 ${fmt(sec / 60, 0)} 分`
  if (days < 1) return `約 ${fmt(days * 24, 1)} 時間`
  return `約 ${fmt(days, 1)} 日`
}

/** ③ の秒数：100 秒以上は整数に、それより短いときは有効数字2けたに丸める */
function secondsText(sec: number): { text: string; exact: boolean } {
  const shown = sec >= 100 ? Math.round(sec) : Number(sec.toPrecision(2))
  return { text: fmtExact(shown), exact: same(shown, sec) }
}

/** ④ の答え：日数（1日未満は有効数字2けた）。1日未満なら時間・分も添える */
function daysText(days: number): { main: string; sub: string | null } {
  if (days >= 1) return { main: `約 ${fmt(days, 1)} 日`, sub: null }
  return { main: `約 ${Number(days.toPrecision(2)).toLocaleString('ja-JP', { maximumFractionDigits: 8 })} 日`, sub: durationText(days) }
}

/** 目盛り：1時間〜100日を対数で並べる */
const LOG_MIN = Math.log10(1 / 24)
const LOG_MAX = Math.log10(100)
const pos = (days: number) => Math.min(1, Math.max(0, (Math.log10(days) - LOG_MIN) / (LOG_MAX - LOG_MIN)))
const TICKS: { days: number; label: string; wideOnly?: boolean }[] = [
  { days: 1 / 24, label: '1時間' },
  { days: 1, label: '1日' },
  { days: WEEK, label: '1週間' },
  { days: 30, label: '30日', wideOnly: true }, // スマホでは「100日」と重なるので出さない
  { days: 100, label: '100日' },
]

const inputBase = 'rounded-lg border-2 bg-white px-2 py-1.5 font-mono text-base lg:text-lg dark:bg-slate-800'
const inputOk = 'border-slate-300 dark:border-slate-600'
const inputNg = 'border-red-500 focus:outline-2 focus:outline-offset-1 focus:outline-red-500 dark:border-red-400 dark:focus:outline-red-400'

export default function TransferTimeCalc() {
  const [tbText, setTbText] = useState('50')
  const [bwText, setBwText] = useState('1')
  const [unit, setUnit] = useState<BwUnit>('Gbps')
  const [util, setUtil] = useState(80)

  const tb = parsePositive(tbText)
  const bw = parsePositive(bwText)
  const mbps = bw === null ? null : unit === 'Gbps' ? bw * 1000 : bw
  const ok = tb !== null && mbps !== null
  const days = ok ? transferDays(tb, mbps, util / 100) : null
  const bits = ok ? sci(tb * BITS_PER_TB) : null
  const bps = ok ? sci((mbps * 1e6 * util) / 100) : null
  const secs = days !== null ? secondsText(days * DAY_SEC) : null

  const applyPreset = (p: (typeof PRESETS)[number]) => {
    setTbText(p.tb)
    setBwText(p.bw)
    setUnit(p.unit)
    setUtil(p.util)
  }

  return (
    <div className="space-y-4 text-[15px] sm:text-base lg:space-y-5">
      {/* 入力 */}
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <label className="flex flex-col gap-1 text-sm lg:text-base">
          移すデータ量
          <span className="flex items-center gap-1.5">
            <input
              value={tbText}
              onChange={(e) => setTbText(e.target.value)}
              inputMode="decimal"
              aria-invalid={tb === null}
              className={`w-28 lg:w-36 ${inputBase} ${tb === null ? inputNg : inputOk}`}
            />
            <span className="font-mono font-bold">TB</span>
          </span>
        </label>
        <label className="flex flex-col gap-1 text-sm lg:text-base">
          回線の帯域
          <span className="flex items-center gap-1">
            <input
              value={bwText}
              onChange={(e) => setBwText(e.target.value)}
              inputMode="decimal"
              aria-invalid={bw === null}
              className={`w-24 lg:w-32 ${inputBase} ${bw === null ? inputNg : inputOk}`}
            />
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as BwUnit)}
              aria-label="帯域の単位"
              className="rounded-lg border-2 border-slate-300 bg-white px-1 py-1.5 lg:px-2 lg:text-lg dark:border-slate-600 dark:bg-slate-800"
            >
              <option value="Mbps">Mbps</option>
              <option value="Gbps">Gbps</option>
            </select>
          </span>
        </label>
        <label className="flex w-full flex-col gap-1 text-sm sm:w-64 lg:w-80 lg:text-base">
          <span>
            転送に使える割合 <span className="font-mono font-bold lg:text-lg">{util}%</span>
          </span>
          <input type="range" min={10} max={100} step={5} value={util} onChange={(e) => setUtil(Number(e.target.value))} className="accent-teal-700" aria-label="転送に使える割合" />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-600 dark:text-slate-300">例：</span>
        {PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p)}
            className="rounded-full border border-slate-300 bg-white px-3 py-1 font-mono text-xs hover:bg-slate-100 sm:text-sm dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            {p.label}
          </button>
        ))}
      </div>

      {(tb === null || bw === null) && (
        <div className="space-y-1 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 lg:text-base dark:bg-red-950 dark:text-red-300" role="alert">
          {tb === null && <p>データ量は 0 より大きい数（TB）を入れてください（例：50、0.5）。</p>}
          {bw === null && <p>回線の帯域は 0 より大きい数を入れ、単位（Mbps・Gbps）を選んでください（例：1 Gbps、100 Mbps）。</p>}
        </div>
      )}

      {/* 計算の手順 */}
      {ok && days !== null && bits && bps && secs && (
        <>
          <ol className="space-y-2 rounded-xl bg-slate-100 p-3 text-sm sm:p-4 sm:text-base lg:space-y-3 lg:px-5 lg:text-lg dark:bg-slate-800">
            <Step n="①" title="ビットに直す">
              {fmtExact(tb)} TB × 8 × 10<sup>12</sup> {bits.exact ? '=' : '≒'}{' '}
              <b className="font-mono whitespace-nowrap">{bits.node} ビット</b>
            </Step>
            <Step n="②" title="実際に使える速度">
              {fmtExact(mbps)} Mbps × {util}% ={' '}
              <b className="font-mono whitespace-nowrap">{fmtExact((mbps * util) / 100)} Mbps</b>
              <span className="text-slate-600 dark:text-slate-300">
                {' '}
                （1秒に{bps.exact ? '' : ' 約'} <span className="whitespace-nowrap">{bps.node} ビット</span>）
              </span>
            </Step>
            <Step n="③" title="かかる秒数">
              ① ÷ ② {secs.exact ? '=' : '≒'} <b className="font-mono whitespace-nowrap">{secs.text} 秒</b>
            </Step>
            <Step n="④" title="日数にする">
              ③ ÷ 86,400（1日の秒数）={' '}
              <span className="font-mono text-xl font-bold whitespace-nowrap text-teal-800 lg:text-3xl dark:text-teal-300">{daysText(days).main}</span>
              {daysText(days).sub && <span className="ml-1 font-mono font-bold whitespace-nowrap">（{daysText(days).sub}）</span>}
            </Step>
          </ol>

          <Gauge days={days} />
          <Verdict days={days} mbps={mbps} />
        </>
      )}

      <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
        1TB＝10<sup>12</sup> バイト＝8 × 10<sup>12</sup> ビット、1Gbps＝1,000Mbps として計算する。「使える割合」は、業務のほかの通信と回線を分け合うぶんや、通信の手順にかかるぶんを引いた残り。
      </p>
    </div>
  )
}

function Step({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <li>
      <span className="font-bold">
        {n} {title}：
      </span>
      {children}
    </li>
  )
}

/** 日数の帯：1日以内／1週間以内／1週間をこえる（対数の目盛り） */
function Gauge({ days }: { days: number }) {
  const p = pos(days)
  const over = days > 100
  const under = days < 1 / 24
  const align = p < 0.15 ? 'left' : p > 0.85 ? 'right' : 'center'
  const zone = days <= 1 ? 0 : days <= WEEK ? 1 : 2
  const zones = [
    { from: 0, to: pos(1), label: '1日以内', bg: 'var(--fig-ok-soft)', border: 'var(--fig-ok)' },
    { from: pos(1), to: pos(WEEK), label: '1週間以内', bg: 'var(--fig-amber-soft)', border: 'var(--fig-amber)' },
    { from: pos(WEEK), to: 1, label: '1週間をこえる', bg: 'var(--fig-warn-soft)', border: 'var(--fig-warn)' },
  ]
  return (
    <div>
      <div role="img" aria-label={`かかる時間 ${durationText(days)} は「${zones[zone].label}」の範囲`} className="px-2 pt-12 pb-1 lg:pt-14">
        <div className="relative">
          {/* 印：吹き出しと、帯の上の端を指す三角。帯の中は通さない（範囲の名前を隠さないため） */}
          <div className="absolute -top-12 h-12 lg:-top-14 lg:h-14" style={{ left: `${p * 100}%` }}>
            <span
              className={`absolute top-0 z-10 rounded-md bg-slate-900 px-2 py-0.5 font-mono text-sm font-bold whitespace-nowrap text-white lg:text-base dark:bg-slate-100 dark:text-slate-900 ${
                align === 'left' ? 'left-0 -translate-x-2' : align === 'right' ? 'right-0 translate-x-2' : 'left-0 -translate-x-1/2'
              }`}
            >
              {under ? '1時間未満' : over ? '100日以上' : durationText(days)}
            </span>
            <span className="absolute top-5 bottom-2 left-0 w-0.5 -translate-x-1/2 bg-slate-900 dark:bg-slate-100" />
            <span className="absolute bottom-0 left-0 h-0 w-0 -translate-x-1/2 border-x-[8px] border-t-[10px] border-x-transparent border-t-slate-900 dark:border-t-slate-100" />
          </div>
          {/* 3つの範囲。印のある範囲は内側を太い枠で囲む */}
          <div className="flex h-9 overflow-hidden rounded-md border-2 border-slate-300 text-xs font-bold sm:text-sm lg:h-11 lg:text-base dark:border-slate-600">
            {zones.map((z, i) => (
              <span
                key={z.label}
                className={`flex items-center justify-center border-r-2 px-1 text-center leading-tight text-slate-800 last:border-r-0 dark:text-slate-100 ${
                  i === zone ? 'shadow-[inset_0_0_0_2px_var(--fig-fg)]' : ''
                }`}
                style={{ width: `${(z.to - z.from) * 100}%`, background: z.bg, borderColor: z.border }}
              >
                {z.label}
              </span>
            ))}
          </div>
        </div>
        {/* 目盛り */}
        <div className="relative mt-1 h-5 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
          {TICKS.map((t, i) => (
            <span
              key={t.label}
              className={`absolute top-0 whitespace-nowrap ${i === 0 ? 'left-0' : i === TICKS.length - 1 ? 'right-0' : '-translate-x-1/2'} ${t.wideOnly ? 'hidden sm:inline' : ''}`}
              style={i === 0 || i === TICKS.length - 1 ? undefined : { left: `${pos(t.days) * 100}%` }}
            >
              {t.label}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-1.5 px-2 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
        ※「1日」「1週間」の区切りは、このツールで考えるための目安（AWS が決めた基準ではない）。
      </p>
    </div>
  )
}

/** 判定と、次に考える方法 */
function Verdict({ days, mbps }: { days: number; mbps: number }) {
  if (days <= WEEK) {
    return (
      <div className="space-y-1.5 rounded-xl border-2 p-3 text-sm sm:p-4 sm:text-base lg:text-lg" style={{ borderColor: 'var(--fig-ok)', background: 'var(--fig-ok-soft)' }} aria-live="polite">
        <p className="font-bold">
          目安：ネットワークで送れる（{days <= 1 ? '1日以内に終わる' : '1週間以内に終わる'}）
        </p>
        <p>
          <b>AWS DataSync</b> で送る（転送の自動化・速さ・中身の確かめを任せられる）。回線は今のインターネットのほか、安定した専用線の
          <b> AWS Direct Connect</b> も使える。
        </p>
      </div>
    )
  }
  // 同じ「使える割合」で1週間に収めるのに要る帯域（日数は帯域に反比例する）
  const needMbps = (mbps * days) / WEEK
  // 1Gbps 以上は小数第1位、10Mbps 以上は整数、それより小さいときは有効数字2けた（「約 0 Mbps」と出さない）
  const need = needMbps >= 1000 ? `約 ${fmt(needMbps / 1000, 1)} Gbps` : needMbps >= 10 ? `約 ${fmt(needMbps, 0)} Mbps` : `約 ${fmtSig(needMbps, 2)} Mbps`
  return (
    <div className="space-y-2 rounded-xl border-2 p-3 text-sm sm:p-4 sm:text-base lg:text-lg" style={{ borderColor: 'var(--fig-warn)', background: 'var(--fig-warn-soft)' }} aria-live="polite">
      <p className="font-bold">目安：ネットワークだと1週間をこえる → ほかの方法も比べる</p>
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>
          <b>回線を太くする</b>：AWS Direct Connect（専用線）など。1週間で終えるには、いまと同じ割合で <b className="font-mono whitespace-nowrap">{need}</b> の帯域が要る（専用線の用意には時間がかかる）。
        </li>
        <li>
          <b>機器ごと持ち込む</b>：AWS Data Transfer Terminal（AWS が用意した施設に自分のストレージを持ち込み、高速の回線でアップロードする。使える場所は限られる）。
        </li>
        <li>
          <b>物理デバイスで運ぶ</b>：AWS Snowball Edge。
          <span className="ml-1 inline-block rounded bg-white/80 px-1.5 text-xs font-bold text-red-700 sm:text-sm dark:bg-slate-900/80 dark:text-red-300">
            2025-11-07 から新規の受付を停止（すでに使っている利用者だけ）
          </span>
        </li>
      </ol>
    </div>
  )
}
