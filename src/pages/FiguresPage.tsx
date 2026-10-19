import { Link, useParams } from 'react-router-dom'
import { FIGURE_NAMES, FIGURE_SPECS, isFigureName } from '../figures/specs'
import { implementedFigures } from '../figures/registry'
import { figureTitle } from '../figures/titles'
import FigureView from '../components/FigureView'
import { LESSONS } from '../lib/data'
import NotFoundPage from './NotFoundPage'

const KIND_LABEL = { animation: 'アニメ', tool: 'ツール', figure: '図' } as const

/** 図解ギャラリー：すべての図解・アニメ・ツールを一覧し、使っているレッスンへ戻れる */
export default function FiguresPage() {
  const { name } = useParams()
  const done = new Set(implementedFigures())

  if (name) {
    if (!isFigureName(name)) return <NotFoundPage />
    const spec = FIGURE_SPECS[name]
    const usedIn = LESSONS.filter((l) => l.blocks.some((b) => (b.type === 'animation' || b.type === 'figure') && b.component === name))
    return (
      <div className="space-y-4">
        <div>
          <p className="text-sm">
            <Link to="/figures" className="text-teal-700 hover:underline dark:text-teal-300">
              図解ギャラリー
            </Link>
          </p>
          <h1 className="mt-1 text-xl font-bold lg:text-2xl">{figureTitle(name)}</h1>
          <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-400">{spec.desc}</p>
        </div>
        <FigureView name={name} steps={spec.steps} />
        {usedIn.length > 0 && (
          <div className="space-y-1 text-sm sm:text-base">
            <p className="font-bold">この図を使っているレッスン</p>
            {usedIn.map((l) => (
              <Link key={l.id} to={`/lesson/${l.id}`} className="block text-teal-700 hover:underline dark:text-teal-300">
                {l.title}
              </Link>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold lg:text-2xl">図解ギャラリー</h1>
        <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-400">構成図・アニメ・計算ツールを単独で開けます。</p>
      </div>
      <ul className="space-y-2">
        {FIGURE_NAMES.map((n) => (
          <li key={n}>
            <Link
              to={`/figures/${n}`}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
            >
              <span className="w-12 shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-center text-[11px] font-bold lg:w-14 lg:text-xs dark:bg-slate-800">{KIND_LABEL[FIGURE_SPECS[n].kind]}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{figureTitle(n)}</span>
                <span className="line-clamp-1 text-xs text-slate-500 sm:text-sm dark:text-slate-400">{FIGURE_SPECS[n].desc}</span>
              </span>
              {!done.has(n) && <span className="shrink-0 text-xs text-slate-500 sm:text-sm dark:text-slate-400">準備中</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
