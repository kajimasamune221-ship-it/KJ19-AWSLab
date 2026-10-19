import { Component, Suspense, type ReactNode } from 'react'
import { isFigureName } from '../figures/specs'
import { getFigure } from '../figures/registry'
import Placeholder from '../figures/Placeholder'
import StepPlayer from './StepPlayer'
import { useOfflineStatus, useOnline } from '../pwa'

/**
 * 図解・アニメーションの表示。animation は StepPlayer で再生・コマ送りする。
 * 対話型ツール（SubnetCalc など）や静的な図はそのまま表示する。
 */
export default function FigureView({ name, steps, caption }: { name: string; steps?: string[]; caption?: string }) {
  const entry = isFigureName(name) ? getFigure(name) : null
  const Comp = entry?.component
  const body = !Comp ? (
    <Placeholder name={name} />
  ) : steps && steps.length > 0 && !entry.interactive ? (
    <StepPlayer steps={steps}>{(step) => <Comp step={step} />}</StepPlayer>
  ) : (
    <Comp step={0} />
  )
  return (
    <figure className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 dark:border-slate-700 dark:bg-slate-900">
      {caption && <figcaption className="mb-2 text-sm font-bold text-slate-600 lg:text-base dark:text-slate-300">{caption}</figcaption>}
      <FigureErrorBoundary key={name}>
        <Suspense fallback={<p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">図を読み込み中…</p>}>{body}</Suspense>
      </FigureErrorBoundary>
    </figure>
  )
}

/**
 * 図のファイル（遅延読み込み）が取れなかったときに、図の枠の中だけに案内を出す（レッスンの本文や問題はそのまま読める）。
 * 同じファイルの読み込みはページを読み込み直すまで失敗し続けるので、再読み込みのボタンを出す
 */
class FigureErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error(error)
  }
  render() {
    if (!this.state.failed) return this.props.children
    return <FigureLoadError />
  }
}

function FigureLoadError() {
  const online = useOnline()
  const status = useOfflineStatus()
  // 通信できず保存も済んでいないときに読み込み直すと、アプリが開けなくなることがある
  const unsafe = !online && status !== 'ready'
  return (
    <div className="space-y-3 rounded-xl bg-amber-50 px-4 py-6 text-center text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100">
      <p className="text-pretty [word-break:auto-phrase]">
        {unsafe
          ? '図を読み込めませんでした。通信が切れていて、まだ保存も済んでいません。通信できる場所で再読み込みしてください（いま読み込み直すと、アプリが開けなくなることがあります）。'
          : '図を読み込めませんでした。通信できる場所で（または右上が「機内モードOK」になってから）再読み込みしてください。'}
      </p>
      <button type="button" onClick={() => window.location.reload()} className="rounded-lg bg-teal-700 px-4 py-2 font-bold text-white hover:bg-teal-800">
        再読み込み
      </button>
    </div>
  )
}
