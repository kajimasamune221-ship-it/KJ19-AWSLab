import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider, createBrowserRouter } from 'react-router-dom'
import { routes } from './App'
import { QUESTIONS, loadData } from './lib/data'
import { pruneReviewQueue } from './lib/storage'
import { setupPWA } from './pwa'
import { preloadFigures } from './figures/registry'
import './index.css'

// Service Worker を登録（初回表示後に全ファイルをプリキャッシュし、機内モードでも動くようにする。更新は解答中を避けて適用する）
setupPWA()

const root = document.getElementById('root')!

/** 読み込みに失敗した・時間がかかっているときの案内（React の描画の前なので、素の HTML で出す） */
function showLoadProblem(message: string) {
  root.innerHTML =
    `<div style="padding:48px 16px;line-height:1.8;text-align:center;text-wrap:pretty;word-break:auto-phrase"><p>${message}</p>` +
    '<button type="button" id="reload-app" style="margin-top:12px;padding:8px 20px;border-radius:12px;background:#0f766e;color:#fff;font-weight:bold">再読み込み</button></div>'
  document.getElementById('reload-app')?.addEventListener('click', () => window.location.reload())
  // 通信が戻ったら自動で読み込み直す
  window.addEventListener('online', reloadWhenOnline, { once: true })
}
const reloadWhenOnline = () => window.location.reload()

// 空港の Wi-Fi などで通信が止まったまま終わらないときに、「読み込み中…」のままにしない
const slow = setTimeout(() => showLoadProblem('読み込みに時間がかかっています。通信状態を確かめて、再読み込みしてください。'), 30_000)

// 問題・レッスンのデータを読み込んでから描画する（画面からは同期的に使える）
loadData().then(
  () => {
    // 時間がかかって案内を出したあとに読み込めた場合は、通信が戻っても読み込み直さない（描画で案内は置き換わる）
    clearTimeout(slow)
    window.removeEventListener('online', reloadWhenOnline)
    // 問題で使う図を先に読み込んでおく（解答中に新しい版に入れ替わっても、図が欠けないように）
    preloadFigures(QUESTIONS.map((q) => q.figure))
    // 問題データの更新で消えた問題を復習キューから外す
    pruneReviewQueue(new Set(QUESTIONS.map((q) => q.id)))

    const router = createBrowserRouter(routes)
    createRoot(root).render(
      <StrictMode>
        <RouterProvider router={router} />
      </StrictMode>,
    )
  },
  (e: unknown) => {
    // 初回（まだ端末に保存していないとき）に通信が切れた場合。失敗した読み込みはページを読み込み直すまで失敗し続けるので、読み込み直す
    clearTimeout(slow)
    console.error(e)
    showLoadProblem('データを読み込めませんでした。通信状態を確かめて、再読み込みしてください。')
  },
)
