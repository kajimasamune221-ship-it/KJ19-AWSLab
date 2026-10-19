import { AlertTriangle, Loader2, Plane, WifiOff } from 'lucide-react'
import { useOfflineStatus, useOnline } from '../pwa'

/**
 * ヘッダー右上の小さな表示。飛行機など電波の無い場所へ行く前に、準備が済んだかどうかを確かめられるようにする（KJ17-SPI と同じ）。
 *  - 機内モードOK：全レッスン・全問題・図解をこのブラウザ（またはホーム画面のアプリ）に保存済み（Service Worker 有効）
 *  - オフライン準備中…：保存している途中（このまま通信できる場所で開いておく）。640〜1023px では「準備中…」と短く出す
 *  - オフライン中：いま通信できないが保存済み（保存済みのデータで動いている）
 *  - 保存前に圏外：保存が済む前に通信が切れた（閉じる・読み込み直すと開けない）
 *  - オフライン不可：このブラウザではオフライン保存が使えない
 */
export default function OfflineBadge() {
  const status = useOfflineStatus()
  const online = useOnline()

  const base = 'flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold whitespace-nowrap lg:text-xs'
  const amber = `${base} bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300`
  if (status === 'unsupported') {
    return (
      <span
        role="status"
        title="このブラウザ（またはプライベートブラウズ・シークレットモード）ではオフライン保存が使えません。機内モードで使うには、通常のモードの Safari や Chrome で開いてください"
        className={`${base} bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300`}
      >
        <WifiOff className="h-3.5 w-3.5" aria-hidden />
        オフライン不可
      </span>
    )
  }
  if (!online) {
    if (status === 'ready') {
      return (
        <span
          role="status"
          title="全レッスン・全問題をこのブラウザに保存済みです。通信が無くてもこのまま使えます"
          className={`${base} bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900`}
        >
          <WifiOff className="h-3.5 w-3.5" aria-hidden />
          オフライン中
        </span>
      )
    }
    return (
      <span
        role="status"
        title="保存が済む前に通信が切れました。このページを閉じたり読み込み直したりすると開けなくなり、図解も表示できないことがあります。通信できる場所でそのまま開いておけば、保存が再開されます"
        className={amber}
      >
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
        保存前に圏外
      </span>
    )
  }
  if (status === 'ready') {
    return (
      <span
        role="status"
        title="全レッスン・全問題をこのブラウザに保存済みです。機内でも、いまと同じ方法（同じブラウザ・同じホーム画面のアイコン）で開けば使えます"
        className={`${base} bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300`}
      >
        <Plane className="h-3.5 w-3.5" aria-hidden />
        機内モードOK
      </span>
    )
  }
  return (
    <span role="status" title="レッスンと問題をこのブラウザに保存しています。通信できる場所でこのまま開いておいてください" className={amber}>
      <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
      {/* 640〜1023px はヘッダーにナビが並んで狭いので「準備中…」と短く出す（読み上げは「オフライン準備中…」のまま） */}
      <span>
        <span className="sm:max-lg:sr-only">オフライン</span>準備中…
      </span>
    </span>
  )
}
