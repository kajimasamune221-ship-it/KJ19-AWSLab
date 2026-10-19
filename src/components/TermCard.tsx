import type { Block } from '../lib/types'

type Term = Extract<Block, { type: 'term' }>

export default function TermCard({ term }: { term: Term }) {
  return (
    <aside className="rounded-xl border-l-4 border-teal-600 bg-teal-50/60 px-4 py-3 sm:px-5 sm:py-4 dark:bg-teal-950/40">
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="text-xs font-bold text-teal-700 dark:text-teal-300">{term.service ? 'サービス' : '用語'}</span>
        <span className="text-lg font-bold">{term.term}</span>
        {term.reading && <span className="text-xs text-slate-500 sm:text-sm dark:text-slate-400">{term.reading}</span>}
        {term.en && <span className="text-sm text-slate-500 dark:text-slate-400">{term.en}</span>}
      </p>
      <p className="mt-1 text-[15px] leading-relaxed sm:text-base">{term.desc}</p>
    </aside>
  )
}
