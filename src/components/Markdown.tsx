import { Fragment, type ReactNode } from 'react'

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
    const wrap = cellWrapClasses(hasHeader ? [rows[0], ...body] : body)
    // スマホでは幅いっぱい。広い画面では列が広がりすぎて値が離れないよう、中身に合わせた幅にする
    // （小さな表が小さくなりすぎないよう最小幅は持たせ、長い文の表は幅いっぱいまで広がって折り返す）
    return (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm sm:w-auto sm:min-w-[min(100%,36rem)] lg:text-[0.95rem]">
          {head && (
            <thead>
              <tr>
                {head.map((c, i) => (
                  <th key={i} className={`border border-slate-300 bg-slate-100 px-2 py-1 text-left font-semibold sm:px-3 sm:py-1.5 dark:border-slate-600 dark:bg-slate-800 ${wrap(i)}`}>
                    {inline(c)}
                  </th>
                ))}
              </tr>
            </thead>
          )}
          <tbody>
            {body.map((r, i) => (
              <tr key={i}>
                {r.map((c, j) => (
                  <td key={j} className={`border border-slate-300 px-2 py-1 align-top sm:px-3 sm:py-1.5 dark:border-slate-600 ${wrap(j)}`}>
                    {inline(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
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
 * 表の列ごとの折り返し方。日本語は1文字ごとに折り返せるので、ふつうの表では短い見出しの列が
 * 「組／織」のように1〜2文字ずつ次の行に落ちたり、スマホで1文字幅に潰れたりする。そこで
 * - 1列目（見出しの列）と、どのセルも4文字以下の列：どの幅でも文節で折り返す（word-break: auto-phrase。lang="ja" の Chromium で効く）
 * - md 以上：ほかの列も文節で折り返す。1列目がどれも12文字以下なら、1列目は折り返さない
 * - どの幅でも text-wrap: pretty（最後の行に1〜2文字だけ残りにくくする）
 * スマホで全部の列を文節で折り返さないのは、列の最小幅が広がって表の中に横スクロールが出るため（全レッスンの表で確かめた）
 */
function cellWrapClasses(rows: string[][]): (col: number) => string {
  const len = (c: string) => [...c.replace(/\*\*|`/g, '')].length
  const maxLen: number[] = []
  for (const r of rows) r.forEach((c, j) => (maxLen[j] = Math.max(maxLen[j] ?? 0, len(c))))
  // 列の多い表（5列以上）は、スマホで文節折り返しにすると列の最小幅が広がって表が枠からはみ出すので、md 以上だけにする
  const narrowOk = maxLen.length <= 4
  return (j) => {
    if (j === 0) return `text-pretty ${narrowOk ? '[word-break:auto-phrase]' : 'md:[word-break:auto-phrase]'} ${maxLen[0] <= 12 ? 'md:whitespace-nowrap' : ''}`
    return narrowOk && maxLen[j] <= 4 ? 'text-pretty [word-break:auto-phrase]' : 'text-pretty md:[word-break:auto-phrase]'
  }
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
