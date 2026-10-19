import { useEffect } from 'react'
import { Link, useRouteError } from 'react-router-dom'
import { AlertTriangle, RefreshCw } from 'lucide-react'
import { useOfflineStatus, useOnline } from '../pwa'

/**
 * 画面の表示に失敗したとき（遅延読み込みのファイルが取れないなど）の案内。
 * React Router の既定の英語のエラー画面の代わりに出す。ヘッダーと下のナビは残る（Layout の Outlet の中に出す）
 */
export default function RouteError() {
  const error = useRouteError()
  const online = useOnline()
  const offline = useOfflineStatus()
  useEffect(() => {
    console.error(error)
  }, [error])

  // 通信できず、保存も済んでいないときは、読み込み直すとアプリが開けなくなることがある
  const unsafe = !online && offline !== 'ready'
  const message =
    offline === 'ready'
      ? '画面の表示中に問題が起きました。再読み込みしてください（保存済みなので、通信が無くても開けます）。'
      : unsafe
        ? 'まだ端末に保存できていないファイルがあり、通信も切れています。通信できる場所で再読み込みしてください（いま読み込み直すと、アプリが開けなくなることがあります）。'
        : 'まだ端末に保存できていないファイルがあり、通信が切れた可能性があります。再読み込みしてください。'
  return (
    <div className="mx-auto max-w-2xl space-y-4 px-4 py-10 text-center">
      <AlertTriangle className="mx-auto h-10 w-10 text-amber-600 dark:text-amber-400" aria-hidden />
      <h1 className="text-lg font-bold lg:text-xl">この画面を表示できませんでした</h1>
      <p className="text-pretty text-sm leading-relaxed text-slate-600 [word-break:auto-phrase] sm:text-base dark:text-slate-300">{message}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 font-bold text-white hover:bg-teal-800"
        >
          <RefreshCw className="h-4 w-4" aria-hidden />
          再読み込み
        </button>
        <Link to="/" className="rounded-xl border border-slate-300 px-5 py-2.5 font-bold dark:border-slate-600">
          ホームへ
        </Link>
      </div>
    </div>
  )
}
