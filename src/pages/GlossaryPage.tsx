import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { LESSONS } from '../lib/data'

interface Entry {
  term: string
  reading?: string
  en?: string
  desc: string
  service: boolean
  lessons: { id: string; title: string }[]
}

/** 用語辞典：レッスンの用語カードを集めて検索できる。AWS のサービス名と一般の用語で絞り込める。各用語からレッスンへ戻れる */
export default function GlossaryPage() {
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'all' | 'service' | 'term'>('all')

  const entries = useMemo(() => {
    const map = new Map<string, Entry>()
    for (const l of LESSONS)
      for (const b of l.blocks) {
        if (b.type !== 'term') continue
        const e = map.get(b.term)
        if (e) {
          if (!e.lessons.some((x) => x.id === l.id)) e.lessons.push({ id: l.id, title: l.title })
          e.service ||= !!b.service
        } else map.set(b.term, { term: b.term, reading: b.reading, en: b.en, desc: b.desc, service: !!b.service, lessons: [{ id: l.id, title: l.title }] })
      }
    return [...map.values()].sort((a, b) => (a.reading ?? a.term).localeCompare(b.reading ?? b.term, 'ja'))
  }, [])

  const norm = (s: string) => s.toLowerCase().normalize('NFKC')
  const shown = entries.filter((e) => {
    if (kind === 'service' && !e.service) return false
    if (kind === 'term' && e.service) return false
    if (!q.trim()) return true
    const k = norm(q.trim())
    return [e.term, e.reading ?? '', e.en ?? '', e.desc].some((x) => norm(x).includes(k))
  })

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold lg:text-2xl">用語辞典</h1>
        <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-400">レッスンに出てくる用語 {entries.length}語。用語からレッスンに戻れます。</p>
      </div>
      <div className="space-y-2">
        <label className="flex max-w-2xl items-center gap-2 rounded-xl border-2 border-slate-300 bg-white px-3 py-2 focus-within:border-teal-600 dark:border-slate-600 dark:bg-slate-900">
          <Search className="h-5 w-5 text-slate-500 dark:text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="用語・読み・英語・説明で検索" aria-label="用語を検索" className="min-w-0 flex-1 bg-transparent outline-none" />
        </label>
        <div role="group" aria-label="種類" className="flex flex-wrap gap-2">
          {(
            [
              ['all', 'すべて'],
              ['service', 'AWS のサービス'],
              ['term', '用語・考え方'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`rounded-full border-2 px-3 py-1 text-sm font-bold ${
                kind === k ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200' : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400">{shown.length}件</p>
      <ul className="space-y-2">
        {shown.map((e) => (
          <li key={e.term} className="rounded-xl border border-slate-200 bg-white p-3 sm:px-5 sm:py-4 dark:border-slate-700 dark:bg-slate-900">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <span className="font-bold sm:text-lg">{e.term}</span>
              {e.reading && <span className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">{e.reading}</span>}
              {e.en && <span className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">{e.en}</span>}
              {e.service && <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-semibold text-sky-800 dark:bg-sky-900 dark:text-sky-200">サービス</span>}
            </p>
            <p className="mt-1 text-sm leading-relaxed lg:text-base">{e.desc}</p>
            <p className="mt-1 flex flex-wrap gap-x-4 text-xs sm:text-sm">
              {e.lessons.map((l) => (
                <Link key={l.id} to={`/lesson/${l.id}#term-${encodeURIComponent(e.term)}`} className="text-teal-700 hover:underline dark:text-teal-300">
                  → {l.title}
                </Link>
              ))}
            </p>
          </li>
        ))}
      </ul>
    </div>
  )
}
