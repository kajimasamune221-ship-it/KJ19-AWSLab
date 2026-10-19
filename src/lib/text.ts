/**
 * 一覧（復習・結果・模試の問題一覧）に出す問題文の要約。
 * 表やコードの前までを1行にまとめ、Markdown の記号（** と `）を外す。表で始まる問題は表の記号を外して並べる
 */
export function stemSummary(md: string): string {
  const head: string[] = []
  for (const line of md.split('\n')) {
    const t = line.trim()
    if (t.startsWith('|') || t.startsWith('```')) break
    head.push(t)
  }
  const text = head.join(' ').trim() || md.replace(/^\s*\|?[\s:|-]*\|[\s:|-]*$/gm, ' ').replace(/\|/g, ' ')
  return text.replace(/\*\*|`/g, '').replace(/\s+/g, ' ').trim()
}
