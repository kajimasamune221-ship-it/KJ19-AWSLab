import { Link } from 'react-router-dom'
import { AlertTriangle, BookOpen, CheckCircle2, ChevronRight, Images, Library, Map as MapIcon, Plane, RotateCcw, Timer, type LucideIcon } from 'lucide-react'
import { LESSONS, QUESTIONS } from '../lib/data'
import { dueReviewIds, getAnswerLog, getCompletedLessons } from '../lib/storage'
import { LEVELS, LEVEL_LABEL, LEVEL_SHORT, type Level } from '../lib/types'
import { useLevel } from '../lib/useLevel'
import { EXAM_GUIDES } from '../data/units'
import { inAppBrowserName, isIOS, isStandalone } from '../lib/platform'
import { useOfflineStatus, type OfflineStatus } from '../pwa'

const LEVEL_DESC: Record<Level, string> = {
  CLF: `基礎・${EXAM_GUIDES.CLF.code}・${EXAM_GUIDES.CLF.count}問 ${EXAM_GUIDES.CLF.minutes}分`,
  SAA: `設計・${EXAM_GUIDES.SAA.code}・${EXAM_GUIDES.SAA.count}問 ${EXAM_GUIDES.SAA.minutes}分`,
}

export default function HomePage() {
  const [level, setLevel] = useLevel()
  const offline = useOfflineStatus()
  const log = getAnswerLog()
  const done = new Set(getCompletedLessons())
  const due = dueReviewIds().length

  const levelQs = QUESTIONS.filter((q) => q.levels.includes(level))
  const answered = levelQs.filter((q) => log[q.id])
  const correctNow = answered.filter((q) => log[q.id].lastCorrect).length
  const levelLessons = LESSONS.filter((l) => l.levels.includes(level))
  const lessonsDone = levelLessons.filter((l) => done.has(l.id)).length
  const nextLesson = levelLessons.find((l) => !done.has(l.id))

  return (
    <div className="space-y-6">
      <section>
        <h1 className="text-xl font-bold sm:text-2xl lg:text-3xl">AWS 学習ラボ</h1>
        <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          クラウドの基本（CLF）から設計（SAA）まで。ロードマップの順に、用語と図で覚えて、試験形式の問題で仕上げる。
        </p>
      </section>

      <OfflineGuide status={offline} />

      <section aria-labelledby="level-h">
        <h2 id="level-h" className="mb-2 text-sm font-bold text-slate-500 dark:text-slate-400">
          目標の試験
        </h2>
        <div className="space-y-2">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              className={`flex w-full flex-wrap items-baseline gap-x-2 rounded-xl border-2 p-3 text-left transition-colors sm:gap-x-3 sm:px-4 ${
                level === l ? 'border-teal-600 bg-teal-50 dark:bg-teal-950' : 'border-slate-200 bg-white hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{LEVEL_SHORT[l]}</span>
              <span className="font-bold sm:text-lg">{LEVEL_LABEL[l]}</span>
              <span className="order-last basis-full text-xs text-slate-500 sm:order-none sm:basis-auto sm:text-sm dark:text-slate-400">{LEVEL_DESC[l]}</span>
              {level === l && <span className="ml-auto text-xs font-bold text-teal-700 sm:text-sm dark:text-teal-300">選択中</span>}
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2 text-center">
        <Stat label="レッスン" value={`${lessonsDone}/${levelLessons.length}`} />
        <Stat label="解いた問題" value={`${answered.length}/${levelQs.length}`} />
        <Stat label="正答率（直近）" value={answered.length ? `${Math.round((correctNow / answered.length) * 100)}%` : '—'} />
      </section>

      <section className="space-y-3">
        <Link
          to="/review"
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
        >
          <RotateCcw className="h-8 w-8 shrink-0 text-amber-600" />
          <span className="flex-1">
            <span className="block text-sm text-slate-500 dark:text-slate-400">今日の復習</span>
            <span className="text-2xl font-bold">{due}</span> 問
          </span>
          <ChevronRight className="h-5 w-5 text-slate-500 dark:text-slate-400" />
        </Link>
        <Link
          to={nextLesson ? `/lesson/${nextLesson.id}` : '/roadmap'}
          className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900"
        >
          <BookOpen className="h-8 w-8 shrink-0 text-teal-600" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm text-slate-500 dark:text-slate-400">{nextLesson ? '次のレッスン' : 'ロードマップ'}</span>
            <span className="block truncate font-bold">{nextLesson ? nextLesson.title : 'すべての単元を見る'}</span>
          </span>
          <ChevronRight className="h-5 w-5 text-slate-500 dark:text-slate-400" />
        </Link>
      </section>

      <section aria-labelledby="tools-h" className="space-y-2">
        <h2 id="tools-h" className="text-sm font-bold text-slate-500 dark:text-slate-400">
          道具
        </h2>
        <ToolLink to="/roadmap" icon={MapIcon} title="ロードマップ" sub="CLF から SAA まで、学ぶ順に並べた単元の流れ図" />
        <ToolLink to="/mock" icon={Timer} title="模擬試験" sub="本番と同じ問題数・時間で、分野の割合に合わせて出題" />
        <ToolLink to="/glossary" icon={Library} title="用語辞典" sub="サービス名・用語を検索して、レッスンへ戻る" />
        <ToolLink to="/figures" icon={Images} title="図解ギャラリー" sub="構成図・アニメーション・計算ツールの一覧" />
      </section>
    </div>
  )
}

function ToolLink({ to, icon: Icon, title, sub }: { to: string; icon: LucideIcon; title: string; sub: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900">
      <Icon className="h-6 w-6 shrink-0 text-teal-700 dark:text-teal-300" />
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block text-xs text-slate-500 sm:text-sm dark:text-slate-400">{sub}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-slate-500 dark:text-slate-400" />
    </Link>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="text-lg font-bold tabular-nums sm:text-xl lg:text-2xl">{value}</div>
      <div className="text-[11px] text-slate-500 sm:text-xs lg:text-sm dark:text-slate-400">{label}</div>
    </div>
  )
}

/**
 * 機内モード（飛行機など電波の無い場所）で使うための案内（KJ17-SPI と同じ）。
 * 保存データは「端末」ではなく、開いたブラウザ／ホーム画面のアプリごとに別々に持つので、開いている環境に合わせて伝える
 */
function OfflineGuide({ status }: { status: OfflineStatus }) {
  const ios = isIOS()
  const standalone = isStandalone()
  const inApp = inAppBrowserName()
  // iPhone・iPad の Safari のタブ（LINE などのアプリ内ブラウザは除く）。ホーム画面に追加してから準備してもらう
  const iosHome = ios && !standalone && !inApp
  const wrap = 'text-pretty [word-break:auto-phrase]'

  if (status === 'unsupported') {
    return (
      <p className={`rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 sm:text-base dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 ${wrap}`}>
        {inApp
          ? `${inApp} のアプリ内ブラウザでは、オフライン保存（機内モードで使うための保存）が使えません。メニューの「Safari で開く」「ブラウザで開く」から、Safari や Chrome で開き直してください。`
          : 'このブラウザ（またはプライベートブラウズ・シークレットモード）では、オフライン保存が使えません。機内モードで使うには、通常のモードの Safari や Chrome で開いてください。'}
      </p>
    )
  }

  // LINE などのアプリ内ブラウザ：保存データが消えやすいので、まず外のブラウザで開き直してもらう（準備の手順はそちらで出す）
  if (inApp) {
    return (
      <section className={`space-y-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:text-base dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100 ${wrap}`}>
        <h2 className="flex items-center gap-1.5 font-bold">
          <Plane className="h-4 w-4" aria-hidden />
          飛行機など電波の無い場所で使うには
        </h2>
        <p>
          {status === 'ready'
            ? `いまは保存済みで使えますが、${inApp} のアプリ内ブラウザは保存データが消えやすく、機内で開けないことがあります。右上のメニューから「Safari で開く」／「ブラウザで開く」を選んで Safari や Chrome でも開き、そちらでも右上が「機内モードOK」になるのを確かめてから、機内ではそちらで開いてください。`
            : `${inApp} のアプリ内ブラウザでは保存データが消えやすく、機内で開けないことがあります。まず右上のメニューから「Safari で開く」／「ブラウザで開く」を選んで、Safari や Chrome で開き直してください。準備の手順はそちらの画面に出ます。`}
        </p>
        {inApp === 'LINE' && (
          <p>
            <a href={`${import.meta.env.BASE_URL}?openExternalBrowser=1`} className="font-bold underline">
              Safari／Chrome で開く
            </a>
          </p>
        )}
      </section>
    )
  }

  const ready = status === 'ready'
  const notes: string[] = []
  if (iosHome)
    notes.push(
      ready
        ? 'このままでも使えますが、Safari のタブはしばらく開かないと保存データが消えることがあります。確実にするには「共有」→「ホーム画面に追加」をし、そのアイコンから開いて、そこでも右上が「機内モードOK」になるのを確かめてください（ホーム画面のアプリと Safari は保存場所が別です。学習記録は「記録」→「書き出す／読み込む」で移せます）。'
        : 'iPhone・iPad は、ホーム画面に追加したアプリと Safari で保存場所が別です。Safari のタブのままだと、しばらく開かないと保存データが消えることもあります（学習記録は「記録」→「書き出す／読み込む」で移せます）。',
    )
  const noteList = notes.map((n) => (
    <p key={n} className="flex items-start gap-2 rounded-lg bg-white/70 px-3 py-2 text-xs text-amber-900 lg:text-sm dark:bg-slate-900/60 dark:text-amber-200">
      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      {n}
    </p>
  ))

  if (ready) {
    return (
      <section className={`space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 sm:text-base dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100 ${wrap}`}>
        <p className="flex items-start gap-2 font-bold">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 sm:mt-1" aria-hidden />
          全レッスン・全問題・図解をこのブラウザに保存済みです。飛行機の中など、Wi-Fi・電波の無い場所でも使えます。
        </p>
        <p className="pl-6 text-xs lg:text-sm">
          機内では、いま開いているのと同じ方法（同じブラウザ・同じホーム画面のアイコン）で開いてください。乗る前にもう一度開いて、右上が「機内モードOK」になっていることを確かめておくと安心です。
        </p>
        {noteList}
      </section>
    )
  }

  return (
    <section className={`space-y-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:text-base dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100 ${wrap}`}>
      <h2 className="flex items-center gap-1.5 font-bold">
        <Plane className="h-4 w-4" aria-hidden />
        飛行機など電波の無い場所で使うには
      </h2>
      <ol className="list-decimal space-y-0.5 pl-5">
        {iosHome && <li>「共有」→「ホーム画面に追加」をして、追加したアイコンから開く</li>}
        <li>通信できる場所で、このページを開いたまま少し待つ</li>
        <li>右上の表示が「機内モードOK」になれば準備完了</li>
        <li>機内でも同じ方法（同じブラウザ・同じホーム画面のアイコン）で開く</li>
      </ol>
      {noteList}
      <p className="text-xs lg:text-sm">
        1分以上たっても「機内モードOK」にならないときは、通信状態を確かめて
        <button type="button" onClick={() => window.location.reload()} className="mx-1 font-bold underline">
          再読み込み
        </button>
        してください。
      </p>
    </section>
  )
}
