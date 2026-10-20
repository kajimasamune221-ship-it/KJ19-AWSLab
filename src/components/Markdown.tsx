import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/**
 * 教材用の小さな Markdown 表示。対応するのは
 * **太字**・`コード`・段落（空行区切り）・見出し（"## "〜"#### "。同じ段落の続きの行は本文）・箇条書き（"- "）・番号付き（"1. "）・表（| a | b |）・改行
 * のみ（外部ライブラリを使わず、オフラインで軽く動かすため）。
 */
export default function Markdown({ md, className = '' }: { md: string; className?: string }) {
  // ``` で囲んだコードは空行を含んでも1つのブロックにする
  const segments = md.replace(/\r\n/g, '\n').split(/^```[^\n]*\n([\s\S]*?)^```\s*$/m)
  const nodes: ReactNode[] = []
  segments.forEach((seg, si) => {
    if (si % 2 === 1) {
      nodes.push(
        <pre key={`c${si}`} className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-[13px] leading-6 sm:text-sm dark:border-slate-700 dark:bg-slate-950">
          {seg.replace(/\n$/, '')}
        </pre>,
      )
      return
    }
    seg
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean)
      .forEach((b, i) => nodes.push(<Fragment key={`${si}-${i}`}>{renderBlock(b)}</Fragment>))
  })
  return <div className={`space-y-3 leading-relaxed ${className}`}>{nodes}</div>
}

function renderBlock(block: string): ReactNode {
  const lines = block.split('\n')
  // 見出し（### 節の名前）。レッスンは見出しのすぐ下の行から本文を書くので、残りの行は段落として続ける
  const h = lines[0].match(/^(#{2,4})\s+(.+?)\s*#*$/)
  if (h) {
    const level = h[1].length
    const cls = { 2: 'mt-4 text-xl font-bold lg:text-2xl', 3: 'mt-3 text-lg font-bold lg:text-xl', 4: 'mt-2 text-base font-bold lg:text-lg' }[level as 2 | 3 | 4]
    const rest = lines.slice(1).join('\n').trim()
    const heading = level === 2 ? <h2 className={cls}>{inline(h[2])}</h2> : level === 3 ? <h3 className={cls}>{inline(h[2])}</h3> : <h4 className={cls}>{inline(h[2])}</h4>
    return rest ? (
      <>
        {heading}
        {renderBlock(rest)}
      </>
    ) : (
      heading
    )
  }
  if (lines.every((l) => /^\s*[-・]\s+/.test(l))) {
    return (
      <ul className="list-disc space-y-1 pl-6">
        {lines.map((l, i) => (
          <li key={i}>{inline(l.replace(/^\s*[-・]\s+/, ''))}</li>
        ))}
      </ul>
    )
  }
  if (lines.every((l) => /^\s*\d+[.．]\s+/.test(l))) {
    return (
      <ol className="list-decimal space-y-1 pl-6">
        {lines.map((l, i) => (
          <li key={i}>{inline(l.replace(/^\s*\d+[.．]\s+/, ''))}</li>
        ))}
      </ol>
    )
  }
  if (lines.length >= 2 && lines.every((l) => l.trim().startsWith('|'))) {
    const rows = lines.map((l) =>
      l
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim()),
    )
    const hasHeader = rows.length >= 2 && rows[1].every((c) => /^:?-{2,}:?$/.test(c))
    const head = hasHeader ? rows[0] : null
    const body = hasHeader ? rows.slice(2) : rows
    return <Table head={head} body={body} />
  }
  return (
    <p>
      {lines.map((l, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {inline(l)}
        </Fragment>
      ))}
    </p>
  )
}

/**
 * 表の列ごとの折り返し方。日本語はどの文字の間でも折り返せるので、ふつうの表ではスマホで短い列が押しつぶされ、
 * 「移／行を／決め／る前」のように 1〜2 文字ずつ次の行に落ちる。そこで列ごとに最小の幅を決める（Safari でも効くやり方）。
 * - 短い列（どのマスも short 文字ぶん以下）：折り返さない（white-space: nowrap）
 * - 長い列：マスの中身に最小幅（floor 文字ぶん）を持たせ、それより細くならないようにする
 * 表が枠からはみ出したら、TABLE_LEVELS の次の段（基準をゆるめた決まり）で描き直す（Table の useLayoutEffect。画面に出る前に終わる）。
 * ゆるめる順：まず短い列も折り返してよいことにし（8→6→5 文字）、長い列の最小幅は 4.5〜5 文字ぶんを保つ。
 * いちばんゆるい段でも入らない表（スマホで 4 列前後の詰まった表）と、細い列に長い文が入って 1 マスが 7 行以上になる表は、
 * 表をやめて行ごとのカードを縦に積む（1 列目を見出しにし、ほかの列は「列の見出し：中身」の行にする）。細い折り返しも横スクロールも出さない。
 * 文字ぶんの数え方：全角＝1、半角英数＝0.6、空白＝0.3（実機の日本語フォントの字幅）
 * あわせて、1 列目と短い列は文節で折り返し（word-break: auto-phrase。lang="ja" の Chromium で効く）、
 * md 以上ではほかの列も文節で折り返す。どの幅でも text-wrap: pretty（最後の行に 1〜2 文字だけ残りにくくする）
 * 全レッスンの表を、実機に近い字幅（Noto Sans JP）で 375・768・1440px に描いて確かめた
 */
const TABLE_LEVELS = [
  { short: 8, floor: 5 },
  { short: 6, floor: 5 },
  { short: 5, floor: 4.5 },
]
/** TABLE_LEVELS のどの段でも入らない表は、行ごとのカードを縦に積む形にする（この段の番号） */
const STACKED = TABLE_LEVELS.length

function cellWrapClasses(rows: string[][], level: { short: number; floor: number }): (col: number) => { cls: string; minEm?: number } {
  const em = (c: string) => {
    let e = 0
    for (const ch of c.replace(/\*\*|`/g, '')) {
      const cp = ch.codePointAt(0) ?? 0
      e += cp >= 0x2e80 || (cp >= 0x2010 && cp <= 0x27bf) ? 1 : ch === ' ' ? 0.3 : 0.6
    }
    return e
  }
  const maxEm: number[] = []
  for (const r of rows) r.forEach((c, j) => (maxEm[j] = Math.max(maxEm[j] ?? 0, em(c))))
  // 列の多い表（5列以上）は、スマホで文節折り返しにすると列の最小幅が広がって表が枠からはみ出すので、md 以上だけにする
  const narrowOk = maxEm.length <= 4
  return (j) => {
    const m = maxEm[j]
    const phrase =
      j === 0
        ? `text-pretty ${narrowOk ? '[word-break:auto-phrase]' : 'md:[word-break:auto-phrase]'} ${m <= 12 ? 'md:whitespace-nowrap' : ''}`
        : narrowOk && m <= 4
          ? 'text-pretty [word-break:auto-phrase]'
          : 'text-pretty md:[word-break:auto-phrase]'
    if (m <= level.short) return { cls: `${phrase} whitespace-nowrap` }
    return { cls: phrase, minEm: Math.min(level.floor, m) }
  }
}

/**
 * 表。スマホでは幅いっぱい。広い画面では列が広がりすぎて値が離れないよう、中身に合わせた幅にする
 * （小さな表が小さくなりすぎないよう最小幅は持たせ、長い文の表は幅いっぱいまで広がって折り返す）。
 * 描いたあとに枠からはみ出していれば、列の決まりを 1 段ゆるめて描き直す。枠の幅が変わったら（画面の回転など）最初の段からやり直す
 */
function Table({ head, body }: { head: string[] | null; body: string[][] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [level, setLevel] = useState(0)
  const lastWidth = useRef(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || el.clientWidth === 0 || level >= STACKED) return
    if (el.scrollWidth > el.clientWidth + 1) setLevel(level + 1)
    else if (hasTallCell(el)) setLevel(STACKED)
  })
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    // 枠の幅が変わったら（画面の回転など）最初の段から。表の大きさだけが変わったら（フォントの読み込みなど）はみ出しを測り直す
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth
      if (lastWidth.current && w !== lastWidth.current) setLevel(0)
      else if (el.scrollWidth > el.clientWidth + 1) setLevel((l) => Math.min(l + 1, STACKED))
      else if (hasTallCell(el)) setLevel(STACKED)
      lastWidth.current = w
    })
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => ro.disconnect()
  }, [level])
  if (level >= STACKED) {
    return (
      <div ref={ref} data-table-level={level} className="space-y-2">
        {body.map((r, i) => (
          <div key={i} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600">
            <div className="font-semibold">
              {head?.[0] ? <span className="mr-1 text-xs font-normal text-slate-500 dark:text-slate-400">{inline(head[0])}</span> : null}
              {inline(r[0] ?? '')}
            </div>
            <dl className="mt-1 space-y-1">
              {r.slice(1).map((c, j) => (
                <div key={j} className="flex gap-2">
                  {head?.[j + 1] ? <dt className="shrink-0 basis-[7.5em] text-slate-500 dark:text-slate-400">{inline(head[j + 1])}</dt> : null}
                  <dd className="min-w-0 flex-1">{inline(c)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    )
  }
  const wrap = cellWrapClasses(head ? [head, ...body] : body, TABLE_LEVELS[level])
  return (
    <div ref={ref} className="overflow-x-auto" data-table-level={level}>
      <table className="w-full border-collapse text-sm sm:w-auto sm:min-w-[min(100%,36rem)] lg:text-[0.95rem]">
        {head && (
          <thead>
            <tr>
              {head.map((c, i) => (
                <th key={i} className={`border border-slate-300 bg-slate-100 px-2 py-1 text-left font-semibold sm:px-3 sm:py-1.5 dark:border-slate-600 dark:bg-slate-800 ${wrap(i).cls}`}>
                  <Cell minEm={wrap(i).minEm}>{inline(c)}</Cell>
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {body.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={`border border-slate-300 px-2 py-1 align-top sm:px-3 sm:py-1.5 dark:border-slate-600 ${wrap(j).cls}`}>
                  <Cell minEm={wrap(j).minEm}>{inline(c)}</Cell>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** 細い列に長い文が入って、1 つのマスが 7 行以上に折り返しているか（表のままより、カードのほうが読みやすい） */
function hasTallCell(wrapper: HTMLElement): boolean {
  const range = document.createRange()
  for (const td of Array.from(wrapper.querySelectorAll('td'))) {
    const cs = getComputedStyle(td)
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.6
    range.selectNodeContents(td)
    if (range.getBoundingClientRect().height / lh >= 6.5) return true
  }
  return false
}

/** マスの中身。最小幅があるときは、中身を最小幅つきの箱に入れて列が細くなりすぎないようにする（表のマスの min-width は効かないブラウザがある） */
function Cell({ minEm, children }: { minEm?: number; children: ReactNode }) {
  return minEm ? <div style={{ minWidth: `${minEm}em` }}>{children}</div> : <>{children}</>
}

/** **太字** と `コード` */
export function inline(text: string): ReactNode[] {
  const out: ReactNode[] = []
  const re = /\*\*(.+?)\*\*|`([^`]+)`/g
  let last = 0
  let m: RegExpExecArray | null
  let k = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1] !== undefined)
      out.push(
        <strong key={k++} className="font-bold text-teal-800 dark:text-teal-300">
          {m[1]}
        </strong>,
      )
    else
      out.push(
        <code key={k++} className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[0.92em] dark:bg-slate-800">
          {m[2]}
        </code>,
      )
    last = re.lastIndex
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
