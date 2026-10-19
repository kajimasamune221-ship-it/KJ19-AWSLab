import { useState, type CSSProperties, type ReactNode } from 'react'
import { AWS_RESERVED, awsUsableHosts, formatIPv4, maskOf, parseIPv4, subnetInfo, toBits } from '../lib/subnet'
import type { FigureProps } from './kit'

/**
 * VPC のサブネット計算ツール（AWS 向け）。
 * 入力は CIDR（例 10.0.1.0/24）。VPC とサブネットに指定できる /16〜/28 だけを受け付け、スライダーでもプレフィックス長を変えられる。
 * ① 先頭のアドレス・サブネットマスク・最後のアドレスを2進数で並べ、ネットワーク部（塗り）とホスト部（点線）を区別する
 * ② アドレスの総数 2^(32−n)、AWS が予約する5つ、使える数＝総数−5 を数字のタイルで示す
 * ③ 先頭から最後までのアドレスを横長のバーで縦に並べ、予約される5つ（先頭のネットワークアドレス・+1 VPC ルーター・+2 DNS・+3 将来用・最後のブロードキャスト）と
 *    使える範囲を「予約」「使える」の文字つきで示す。
 * 計算は src/lib/subnet.ts（awsUsableHosts・AWS_RESERVED・subnetInfo）を使う
 */

const MIN_PREFIX = 16
const MAX_PREFIX = 28

const PRESETS = ['10.0.0.0/16', '10.0.1.0/24', '10.0.1.64/26', '10.0.1.16/28']

type Parsed = { ok: true; ip: number; prefix: number } | { ok: false; error: string }

/** 全角の数字・ピリオド・スラッシュを半角にし、空白を取る */
function normalize(text: string) {
  return text.replace(/[０-９．／]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/\s+/g, '')
}

/** CIDR を読む。誤りは日本語の案内を返す */
function parseCidr(text: string): Parsed {
  const t = normalize(text)
  if (!t) return { ok: false, error: 'CIDR を入力してください（例：10.0.1.0/24）。' }
  const m = t.match(/^([^/]*)\/(.*)$/)
  if (!m) return { ok: false, error: '「/」とプレフィックス長がありません。10.0.1.0/24 のように、IP アドレスの後ろに「/」と数を付けてください。' }
  const ip = parseIPv4(m[1])
  if (ip === null) return { ok: false, error: '「/」の前の IP アドレスは、0〜255 の数4つをピリオドで区切って入力してください（例：10.0.1.0）。' }
  if (!/^\d{1,2}$/.test(m[2])) return { ok: false, error: '「/」の後ろには、プレフィックス長を数で入力してください（例：/24）。' }
  const prefix = Number(m[2])
  if (prefix > 32) return { ok: false, error: `プレフィックス長は 0〜32 の数です（いまは /${prefix}）。` }
  if (prefix < MIN_PREFIX || prefix > MAX_PREFIX)
    return {
      ok: false,
      error: `VPC とサブネットに指定できるのは /${MIN_PREFIX}（65,536 個）〜/${MAX_PREFIX}（16 個）です（いまは /${prefix}）。${prefix < MIN_PREFIX ? '/16 より大きな範囲は作れません。' : '/28 より小さな範囲は作れません。'}`,
    }
  return { ok: true, ip, prefix }
}

const fmt = (n: number) => n.toLocaleString('ja-JP')

const tone = {
  net: { background: 'var(--fig-accent)', color: 'var(--fig-bg)' } satisfies CSSProperties,
  host: { background: 'var(--fig-amber-soft)', color: 'var(--fig-fg)', borderColor: 'var(--fig-amber)' } satisfies CSSProperties,
  reserved: { background: 'var(--fig-warn-soft)', borderColor: 'var(--fig-warn)' } satisfies CSSProperties,
  usable: { background: 'var(--fig-ok-soft)', borderColor: 'var(--fig-ok)' } satisfies CSSProperties,
}

const inputBase = 'rounded-lg border-2 bg-white px-2 py-1.5 font-mono text-base lg:text-lg dark:bg-slate-800'

export default function SubnetCalc(_: FigureProps) {
  const [text, setText] = useState('10.0.1.0/24')
  const [lastPrefix, setLastPrefix] = useState(24)
  const parsed = parseCidr(text)
  const prefix = parsed.ok ? parsed.prefix : lastPrefix
  // 範囲外（/8 など）でも、入力どおりの数を見出しに出す（スライダーのつまみは /16〜/28 の端に置く）
  const raw = normalize(text).match(/\/(\d{1,2})$/)
  const shown = raw ? Number(raw[1]) : prefix
  const outOfRange = shown < MIN_PREFIX || shown > MAX_PREFIX

  const change = (v: string) => {
    setText(v)
    const p = parseCidr(v)
    if (p.ok) setLastPrefix(p.prefix)
  }
  // スライダー：「/」の前はそのままにして、プレフィックス長だけを書き換える
  const slide = (p: number) => {
    const t = normalize(text)
    const ipPart = t.includes('/') ? t.slice(0, t.indexOf('/')) : t
    change(`${ipPart || '10.0.0.0'}/${p}`)
  }

  return (
    <div className="space-y-4 text-[15px] sm:text-base lg:space-y-5">
      {/* 入力 */}
      <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
        <label className="flex flex-col gap-1 text-sm lg:text-base">
          CIDR（IP アドレス/プレフィックス長）
          <input
            value={text}
            onChange={(e) => change(e.target.value)}
            inputMode="decimal"
            spellCheck={false}
            autoComplete="off"
            aria-invalid={!parsed.ok}
            className={`w-52 lg:w-64 ${inputBase} ${parsed.ok ? 'border-slate-300 dark:border-slate-600' : 'border-red-500 dark:border-red-400'}`}
          />
        </label>
        <label className="flex w-full flex-col gap-1 text-sm sm:w-72 lg:w-96 lg:text-base">
          <span>
            プレフィックス長 <span className={`font-mono text-lg font-bold lg:text-xl ${outOfRange ? 'text-red-600 dark:text-red-400' : ''}`}>/{shown}</span>
            <span className="ml-2 text-xs text-slate-500 lg:text-sm dark:text-slate-400">{outOfRange ? '（範囲外。指定できるのは /16〜/28）' : '（/16〜/28）'}</span>
          </span>
          <input
            type="range"
            min={MIN_PREFIX}
            max={MAX_PREFIX}
            value={outOfRange ? Math.min(MAX_PREFIX, Math.max(MIN_PREFIX, shown)) : prefix}
            onChange={(e) => slide(Number(e.target.value))}
            className="accent-teal-700"
            aria-label="プレフィックス長"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-600 dark:text-slate-300">例：</span>
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => change(p)}
            className="rounded-full border border-slate-300 bg-white px-3 py-1 font-mono text-xs hover:bg-slate-100 sm:text-sm dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700"
          >
            {p}
          </button>
        ))}
      </div>

      {parsed.ok ? <Result ip={parsed.ip} prefix={parsed.prefix} onFix={change} /> : (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 lg:text-base dark:bg-red-950 dark:text-red-300">
          {parsed.error}
        </p>
      )}

      <p className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">
        一般のネットワークでは、先頭（ネットワークアドレス）と最後（ブロードキャスト）の2つを除いて「総数 − 2」がホストの数になる。
        AWS の VPC では、さらに +1（VPC ルーター）・+2（DNS）・+3（将来用）の3つも予約されるので「総数 − 5」になる。
      </p>
    </div>
  )
}

function Result({ ip, prefix, onFix }: { ip: number; prefix: number; onFix: (v: string) => void }) {
  const info = subnetInfo(ip, prefix)
  const mask = maskOf(prefix)
  const total = 2 ** (32 - prefix)
  const usable = awsUsableHosts(prefix)
  const fixed = `${formatIPv4(info.network)}/${prefix}`
  const hostBitsSet = info.network !== ip

  const rows: { label: string; value: number }[] = [
    ...(hostBitsSet ? [{ label: '入力した IP アドレス', value: ip }] : []),
    { label: '先頭のアドレス（ネットワークアドレス）', value: info.network },
    { label: 'サブネットマスク', value: mask },
    { label: '最後のアドレス（ブロードキャストアドレス）', value: info.broadcast },
  ]

  const list: { offset: string; addr: ReactNode; reserved: boolean; what: ReactNode }[] = [
    { offset: '先頭', addr: formatIPv4(info.network), reserved: true, what: 'ネットワークアドレス（このサブネット自体を表す）' },
    { offset: '+1', addr: formatIPv4(info.network + 1), reserved: true, what: 'VPC ルーター用' },
    { offset: '+2', addr: formatIPv4(info.network + 2), reserved: true, what: 'DNS 用（Amazon が用意する DNS サーバーのために予約）' },
    { offset: '+3', addr: formatIPv4(info.network + 3), reserved: true, what: '将来の利用のため' },
    {
      offset: '+4 〜 最後の1つ前',
      addr: (
        <>
          <span className="whitespace-nowrap">{formatIPv4(info.network + 4)} 〜</span> <span className="whitespace-nowrap">{formatIPv4(info.broadcast - 1)}</span>
        </>
      ),
      reserved: false,
      what: (
        <>
          EC2 などに割り当てられる：<b className="font-mono">{fmt(usable)}</b> 個
        </>
      ),
    },
    { offset: '最後', addr: formatIPv4(info.broadcast), reserved: true, what: 'ブロードキャストアドレス（VPC はブロードキャストを使わないが、予約される）' },
  ]

  return (
    <div className="space-y-4 lg:space-y-5">
      {hostBitsSet && (
        <div className="flex flex-col gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 sm:flex-row sm:items-center sm:gap-3 lg:text-base dark:bg-amber-950 dark:text-amber-100" role="status">
          <p className="min-w-0 flex-1">
            ホスト部に 1 が混ざっています。この範囲の先頭（ネットワークアドレス）は <b className="font-mono">{formatIPv4(info.network)}</b> なので、CIDR は{' '}
            <b className="font-mono">{fixed}</b> と書きます（下は {fixed} として計算）。
          </p>
          <button type="button" onClick={() => onFix(fixed)} className="self-start rounded-lg bg-amber-700 px-3 py-1 text-sm font-bold whitespace-nowrap text-white hover:bg-amber-800 sm:self-auto">
            {fixed} に直す
          </button>
        </div>
      )}

      {/* ① 2進数 */}
      <section className="space-y-2 lg:space-y-3">
        <h4 className="text-sm font-bold lg:text-base">① 2進数で見る（32 ビット）</h4>
        {rows.map((r) => (
          <div key={r.label}>
            <div className="flex flex-wrap items-baseline gap-x-3 text-xs sm:text-sm lg:text-base">
              <span className="font-semibold text-slate-600 dark:text-slate-300">{r.label}</span>
              <span className="font-mono font-bold">{formatIPv4(r.value)}</span>
            </div>
            <Bits bits={toBits(r.value)} prefix={prefix} />
          </div>
        ))}
        <p className="flex flex-wrap gap-1 text-[11px] sm:gap-2 sm:text-xs lg:text-sm">
          <span className="rounded px-1 sm:px-1.5" style={tone.net}>
            ■ ネットワーク部 {prefix} ビット（どのネットワークか）
          </span>
          <span className="rounded border border-dashed px-1 sm:px-1.5" style={tone.host}>
            □ ホスト部 {32 - prefix} ビット（その中のどの機器か）
          </span>
        </p>
      </section>

      {/* ② 数 */}
      <section className="space-y-2">
        <h4 className="text-sm font-bold lg:text-base">② 使えるアドレスの数</h4>
        <dl className="flex flex-wrap gap-2 lg:gap-3">
          <Tile
            label="アドレスの総数"
            formula={
              <>
                2<sup>{32 - prefix}</sup> =
              </>
            }
            value={fmt(total)}
          />
          <Tile label="AWS が予約" formula="先頭4つ＋最後1つ =" value={String(AWS_RESERVED)} />
          <Tile label="使える数" formula={`${fmt(total)} − ${AWS_RESERVED} =`} value={fmt(usable)} strong />
        </dl>
      </section>

      {/* ③ アドレスの並び */}
      <section className="space-y-2">
        <h4 className="text-sm font-bold lg:text-base">③ 先頭から最後までのアドレス（{fmt(total)} 個）</h4>
        <ol className="space-y-1.5 lg:space-y-2" aria-label="アドレスの並びと、AWS が予約する5つ">
          {list.map((r) => (
            <li key={r.offset} className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-lg border-l-4 px-3 py-1.5 lg:py-2" style={r.reserved ? tone.reserved : tone.usable}>
              <span className="w-full text-sm sm:w-auto sm:min-w-[22rem] lg:min-w-[26rem] lg:text-base">
                <span
                  className="mr-2 inline-block rounded px-1.5 text-xs font-bold lg:text-sm"
                  style={{ background: r.reserved ? 'var(--fig-warn)' : 'var(--fig-ok)', color: 'var(--fig-bg)' }}
                >
                  {r.reserved ? '予約' : '使える'}
                </span>
                <span className="mr-2 text-xs text-slate-600 lg:text-sm dark:text-slate-300">{r.offset}</span>
                <span className="font-mono font-bold">{r.addr}</span>
              </span>
              <span className="text-sm text-slate-700 lg:text-base dark:text-slate-200">{r.what}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}

/**
 * 32ビットを8ビットごとに区切り、ネットワーク部を塗り、ホスト部を点線で囲む。
 * 4つの組を横幅いっぱいに等分するので、広い画面ほどビットが大きくなる
 */
function Bits({ bits, prefix }: { bits: string; prefix: number }) {
  return (
    <span className="mt-0.5 grid grid-cols-4 gap-0.5 font-mono text-[11px] sm:gap-1 sm:text-sm md:text-base lg:gap-2 lg:text-xl" aria-hidden>
      {[0, 1, 2, 3].map((o) => (
        <span key={o} className="grid grid-cols-8">
          {bits
            .slice(o * 8, o * 8 + 8)
            .split('')
            .map((b, i) => {
              const net = o * 8 + i < prefix
              return (
                <span key={i} className={`text-center lg:py-0.5 ${net ? '' : 'border-y border-dashed'}`} style={net ? tone.net : tone.host}>
                  {b}
                </span>
              )
            })}
        </span>
      ))}
    </span>
  )
}

function Tile({ label, formula, value, strong = false }: { label: string; formula: ReactNode; value: string; strong?: boolean }) {
  return (
    <div
      className={`max-w-full min-w-0 rounded-lg px-3 py-2 lg:px-4 lg:py-2.5 ${strong ? 'border-2' : 'bg-slate-100 dark:bg-slate-800'}`}
      style={strong ? tone.usable : undefined}
    >
      <dt className="text-xs text-slate-600 lg:text-sm dark:text-slate-300">{label}</dt>
      <dd className="font-mono">
        <span className="text-sm text-slate-600 lg:text-base dark:text-slate-300">{formula} </span>
        <b className="text-lg lg:text-2xl">{value}</b>
      </dd>
    </div>
  )
}
