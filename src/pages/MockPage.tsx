import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, ChevronLeft, ChevronRight, Flag, LayoutGrid, Timer, XCircle } from 'lucide-react'
import { QUESTIONS, getQuestion, getQuestions } from '../lib/data'
import { MOCK_MODES, buildMock, domainFor, modeDef, poolOf } from '../lib/mock'
import {
  addMockResult,
  clearMockSession,
  getMockHistory,
  getMockSession,
  recordAnswer,
  saveMockSession,
  type MockMode,
  type MockResult,
  type MockSession,
} from '../lib/storage'
import { isCorrect, normalizeSelection, type Response } from '../lib/grading'
import { CHOICE_LABELS, selectCount, type Question } from '../lib/types'
import { domainsOf, getUnit } from '../data/units'
import Markdown from '../components/Markdown'
import FigureView from '../components/FigureView'
import QuestionCard from '../components/QuestionCard'
import { CONTAINER } from '../components/Layout'
import NotFoundPage from './NotFoundPage'
import { stemSummary } from '../lib/text'
import { useHoldReload } from '../pwa'

/** /mock・/mock/run・/mock/result/:id をまとめて受け持つ */
export default function MockPage() {
  const { view, id } = useParams()
  if (!view) return <MockHome />
  if (view === 'run') return <MockRun />
  if (view === 'result' && id) return <MockResultView id={id} />
  return <NotFoundPage />
}

// ---------------------------------------------------------------- モード選択

function MockHome() {
  const navigate = useNavigate()
  const session = getMockSession()
  const history = getMockHistory()
  const [confirmMode, setConfirmMode] = useState<MockMode | null>(null)

  const start = (mode: MockMode) => {
    const qs = buildMock(mode, QUESTIONS)
    const now = Date.now()
    const s: MockSession = {
      id: `m${now}`,
      mode,
      questionIds: qs.map((q) => q.id),
      answers: {},
      flags: [],
      current: 0,
      startedAt: now,
      deadline: now + modeDef(mode).minutes * 60 * 1000,
    }
    saveMockSession(s)
    navigate('/mock/run')
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold">模擬試験</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          本番と同じ問題数・時間で、試験ガイドの分野の割合に合わせて出題します。解答中は正誤を表示せず、終了後にまとめて採点します。途中で画面を閉じても、時間内なら続きから再開できます。
        </p>
      </div>

      {session && (
        <section className="rounded-2xl border-2 border-amber-500 bg-amber-50 p-4 dark:bg-amber-950">
          <p className="font-bold">解答途中の模擬試験があります</p>
          <p className="mt-1 text-sm">
            {modeDef(session.mode).label}・{Object.keys(session.answers).length}/{session.questionIds.length}問 解答済み
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/mock/run" className="rounded-xl bg-teal-700 px-4 py-2 font-bold text-white">
              続きから再開
            </Link>
            <button
              type="button"
              className="rounded-xl border border-slate-300 px-4 py-2 dark:border-slate-600"
              onClick={() => {
                clearMockSession()
                navigate(0)
              }}
            >
              破棄する
            </button>
          </div>
        </section>
      )}

      <ul className="space-y-3">
        {MOCK_MODES.map((m) => {
          const n = poolOf(m.mode, QUESTIONS).length
          const short = n < m.count
          return (
            <li key={m.mode} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:px-5">
              {/* 広い画面では「この形式で受ける」をバーの右端に置く（ボタンを画面幅いっぱいに間延びさせない） */}
              <div className="sm:flex sm:items-center sm:gap-4">
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <Timer className="mt-0.5 h-6 w-6 shrink-0 text-teal-700 dark:text-teal-300" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold sm:text-lg">{m.label}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{m.sub}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      出題できる問題：{n}問{short && `（${m.count}問に足りないため、ある分だけで実施）`}
                    </p>
                  </div>
                </div>
                {confirmMode !== m.mode && (
                  <button
                    type="button"
                    disabled={n === 0}
                    onClick={() => setConfirmMode(m.mode)}
                    className="mt-3 w-full rounded-xl border-2 border-teal-700 px-4 py-2 font-bold text-teal-800 disabled:opacity-40 dark:text-teal-300 sm:mt-0 sm:w-auto sm:shrink-0 sm:px-6"
                  >
                    この形式で受ける
                  </button>
                )}
              </div>
              {confirmMode === m.mode && (
                // 広い画面では文を左・ボタンを右の1行にして、押した「この形式で受ける」の近く（右端）にボタンを出す
                <div className="mt-3 rounded-xl bg-slate-100 p-3 text-sm sm:flex sm:items-center sm:justify-between sm:gap-4 sm:py-2.5 sm:pl-4 dark:bg-slate-800">
                  <p className="min-w-0">
                    {Math.min(n, m.count)}問・{m.minutes}分で始めます。{session ? '解答途中の模擬試験は破棄されます。' : ''}
                  </p>
                  <div className="mt-2 flex gap-2 sm:mt-0 sm:shrink-0">
                    <button type="button" disabled={n === 0} onClick={() => start(m.mode)} className="rounded-xl bg-teal-700 px-4 py-2 font-bold text-white disabled:opacity-40 sm:px-6">
                      開始する
                    </button>
                    <button type="button" onClick={() => setConfirmMode(null)} className="rounded-xl border border-slate-300 bg-white px-4 py-2 dark:border-slate-600 dark:bg-slate-900">
                      やめる
                    </button>
                  </div>
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {history.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-500 dark:text-slate-400">これまでの結果</h2>
          <ul className="space-y-2">
            {history.map((r) => (
              <li key={r.id}>
                <Link to={`/mock/result/${r.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 hover:border-teal-500 dark:border-slate-700 dark:bg-slate-900">
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{modeDef(r.mode).label}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">{new Date(r.finishedAt).toLocaleString('ja-JP')}</span>
                  </span>
                  <span className="text-lg font-bold tabular-nums">
                    {r.correctIds.length}/{r.questionIds.length}
                  </span>
                  <ChevronRight className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- 解答中

function useNow(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

function formatRemain(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return `${h > 0 ? `${h}:` : ''}${String(m).padStart(h > 0 ? 2 : 1, '0')}:${String(sec).padStart(2, '0')}`
}

function finishSession(s: MockSession, timeUp: boolean): MockResult {
  const qs = getQuestions(s.questionIds)
  const correctIds: string[] = []
  for (const q of qs) {
    const a = s.answers[q.id]
    const ok = a !== undefined && isCorrect(q, a)
    if (ok) correctIds.push(q.id)
    if (a !== undefined) recordAnswer(q.id, ok)
  }
  // 時間切れのあとで再開した場合も、終了時刻は制限時間の終わりにする
  const finishedAt = timeUp ? Math.min(Date.now(), s.deadline) : Date.now()
  const r: MockResult = { id: s.id, mode: s.mode, startedAt: s.startedAt, finishedAt, questionIds: s.questionIds, answers: s.answers, correctIds, timeUp }
  addMockResult(r)
  clearMockSession()
  return r
}

function MockRun() {
  const navigate = useNavigate()
  const [session, setSession] = useState<MockSession | null>(() => getMockSession())
  const [panel, setPanel] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const now = useNow(1000)
  const finishedRef = useRef(false)
  // 受験中は、新しい版が届いても読み込み直さない（終了・採点してから適用する）
  useHoldReload(!!session)

  const questions = useMemo(() => (session ? getQuestions(session.questionIds) : []), [session?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  /** 別の画面（タブ）でこの模試がすでに終わっていたら、記録を二重にしない */
  const endedElsewhere = (s: MockSession) => getMockSession()?.id !== s.id
  const goToResultOf = (id: string) => navigate(getMockHistory().some((r) => r.id === id) ? `/mock/result/${id}` : '/mock', { replace: true })

  const update = (patch: Partial<MockSession>) => {
    if (session && endedElsewhere(session)) return goToResultOf(session.id)
    setSession((s) => {
      if (!s) return s
      const next = { ...s, ...patch }
      saveMockSession(next)
      return next
    })
  }

  const finish = (timeUp: boolean) => {
    if (!session || finishedRef.current) return
    finishedRef.current = true
    if (endedElsewhere(session)) return goToResultOf(session.id)
    const r = finishSession(session, timeUp)
    navigate(`/mock/result/${r.id}`, { replace: true })
  }

  const panelRef = useRef<HTMLElement>(null)
  useEffect(() => {
    if (panel) panelRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [panel])

  const remain = session ? session.deadline - now : 0
  useEffect(() => {
    if (session && remain <= 0) finish(true)
  }) // 毎秒の再描画で時間切れを確かめる

  if (!session || questions.length === 0)
    return (
      <div className="py-12 text-center">
        <p>解答中の模擬試験はありません。</p>
        <Link to="/mock" className="mt-4 inline-block text-teal-700 underline dark:text-teal-300">
          模擬試験へ
        </Link>
      </div>
    )

  const q = questions[Math.min(session.current, questions.length - 1)]
  const answer = session.answers[q.id]
  const flagged = session.flags.includes(q.id)
  const answeredCount = questions.filter((x) => session.answers[x.id] !== undefined).length
  const def = modeDef(session.mode)
  const lowTime = remain < 5 * 60 * 1000

  const go = (i: number) => {
    update({ current: Math.max(0, Math.min(questions.length - 1, i)) })
    setPanel(false)
    window.scrollTo(0, 0)
  }

  return (
    <>
      {/* 終了確認のシート（fixed）は space-y の外に置く（space-y の下余白を受けて画面の下端から浮かないように） */}
      <div className="space-y-4">
        {/* 上部の帯：残り時間・進み具合・一覧・終了。
            スマホは2段（形式名・残り時間／問番号・一覧・終了）、広い画面では1行にまとめる。
            ヘッダーの真下に付け（main の上余白を打ち消す）、背景と下線は border-image で画面の左右の端まで伸ばす
            （中身は本文と同じ幅のまま。border-image のはみ出しは描くだけで、ページの横スクロールにはならない） */}
        <div
          className="sticky top-14 z-30 -mx-4 -mt-5 px-4 py-2 backdrop-blur [--band-bg:color-mix(in_oklab,var(--color-white)_95%,transparent)] [--band-line:var(--color-slate-200)] sm:top-16 sm:-mx-6 sm:-mt-8 sm:px-6 lg:-mx-8 lg:px-8 dark:[--band-bg:color-mix(in_oklab,var(--color-slate-900)_95%,transparent)] dark:[--band-line:var(--color-slate-700)]"
          style={{ borderImage: 'linear-gradient(to bottom, var(--band-bg) calc(100% - 1px), var(--band-line) 0) 0 fill / 0 / 0 100vmax' }}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:flex-nowrap sm:gap-x-4">
            <span className="order-1 min-w-0 flex-1 truncate text-sm font-bold sm:flex-none sm:text-base">{def.label}</span>
            <span
              className={`order-2 flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-sm font-bold tabular-nums sm:order-4 sm:ml-auto sm:px-3 sm:text-base lg:text-lg ${lowTime ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200' : 'bg-slate-100 dark:bg-slate-800'}`}
              role="timer"
              aria-label={`残り時間 ${formatRemain(remain)}`}
            >
              <Timer className="h-4 w-4 sm:h-5 sm:w-5" />
              {formatRemain(remain)}
            </span>
            <span className="order-3 basis-full sm:hidden" aria-hidden />
            <span className="order-4 flex items-baseline gap-2 sm:order-2">
              <span className="text-sm tabular-nums sm:text-base">
                問{session.current + 1} / {questions.length}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 sm:text-sm">（解答済 {answeredCount}）</span>
            </span>
            <span className="order-5 ml-auto flex items-center gap-2 sm:ml-0">
              <button
                type="button"
                onClick={() => setPanel((p) => !p)}
                aria-expanded={panel}
                className="flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-sm sm:px-3 sm:py-1.5 dark:border-slate-600"
              >
                <LayoutGrid className="h-4 w-4" />
                問題一覧
              </button>
              <button type="button" onClick={() => setConfirmEnd(true)} className="rounded-lg bg-slate-800 px-3 py-1 text-sm font-bold text-white sm:px-4 sm:py-1.5 dark:bg-slate-200 dark:text-slate-900">
                終了
              </button>
            </span>
          </div>
        </div>

        {panel && (
          <section ref={panelRef} aria-label="問題一覧" className="scroll-mt-40 rounded-2xl border border-slate-200 bg-white p-3 sm:scroll-mt-36 sm:p-4 dark:border-slate-700 dark:bg-slate-900">
            <p className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>■ 解答済</span>
              <span>□ 未解答</span>
              <span>⚑ 見直し</span>
            </p>
            {/* 番号のタイル。広い画面では1行20個にして、タイルが横に間延びしないようにする */}
            <div className="grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-20 lg:gap-2">
              {questions.map((x, i) => {
                const done = session.answers[x.id] !== undefined
                const fl = session.flags.includes(x.id)
                return (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => go(i)}
                    aria-label={`問${i + 1}${done ? ' 解答済' : ' 未解答'}${fl ? ' 見直し' : ''}`}
                    className={`relative h-10 rounded-lg border text-sm tabular-nums lg:h-11 ${
                      i === session.current ? 'ring-2 ring-teal-600' : ''
                    } ${done ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 dark:border-slate-600'}`}
                  >
                    {i + 1}
                    {fl && <span className="absolute -top-1.5 -right-1 text-xs text-amber-600">⚑</span>}
                  </button>
                )
              })}
            </div>
          </section>
        )}

        <ExamQuestion
          key={q.id}
          q={q}
          no={session.current + 1}
          answer={answer}
          onAnswer={(a) => {
            const answers = { ...session.answers }
            if (a === undefined) delete answers[q.id]
            else answers[q.id] = a
            update({ answers })
          }}
        />

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => go(session.current - 1)} disabled={session.current === 0} className="flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-2.5 disabled:opacity-35 dark:border-slate-600">
            <ChevronLeft className="h-5 w-5" />
            前へ
          </button>
          <button
            type="button"
            onClick={() => update({ flags: flagged ? session.flags.filter((x) => x !== q.id) : [...session.flags, q.id] })}
            aria-pressed={flagged}
            className={`mx-auto flex items-center gap-1 rounded-xl border px-3 py-2.5 text-sm ${flagged ? 'border-amber-600 bg-amber-50 font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200' : 'border-slate-300 dark:border-slate-600'}`}
          >
            <Flag className="h-4 w-4" />
            {flagged ? '見直し中' : '見直す'}
          </button>
          {session.current + 1 < questions.length ? (
            <button type="button" onClick={() => go(session.current + 1)} className="flex items-center gap-1 rounded-xl bg-teal-700 px-3 py-2.5 font-bold text-white">
              次へ
              <ChevronRight className="h-5 w-5" />
            </button>
          ) : (
            <button type="button" onClick={() => setConfirmEnd(true)} className="rounded-xl bg-teal-700 px-3 py-2.5 font-bold text-white">
              終了へ
            </button>
          )}
        </div>
      </div>

      {confirmEnd && (
        <section
          role="dialog"
          aria-modal="true"
          aria-label="終了の確認"
          className="fixed inset-x-0 bottom-0 z-50 border-t-2 border-slate-800 bg-white py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:py-5 dark:border-slate-300 dark:bg-slate-900"
        >
          {/* 本文と同じ幅・同じ左端にそろえる。広い画面では文とボタンを1行に並べる */}
          <div className={`${CONTAINER} sm:flex sm:items-center sm:gap-6`}>
            <div className="min-w-0 sm:flex-1">
              <p className="font-bold sm:text-lg">試験を終了して採点しますか？</p>
              <p className="mt-1 text-sm">
                未解答 {questions.length - answeredCount}問・見直し {session.flags.length}問
              </p>
            </div>
            <div className="mt-3 flex gap-2 sm:mt-0 sm:shrink-0">
              <button type="button" autoFocus onClick={() => finish(false)} className="rounded-xl bg-teal-700 px-4 py-2 font-bold text-white sm:px-5 sm:py-2.5">
                終了して採点
              </button>
              <button type="button" onClick={() => setConfirmEnd(false)} className="rounded-xl border border-slate-300 px-4 py-2 sm:px-5 sm:py-2.5 dark:border-slate-600">
                戻る
              </button>
            </div>
          </div>
        </section>
      )}
    </>
  )
}

/**
 * 解答中の1問（正誤は出さない。選び直せる）。
 * multi は決められた数まで選べる（選んだ数が足りないうちは未解答として数える）
 */
function ExamQuestion({ q, no, answer, onAnswer }: { q: Question; no: number; answer: Response | undefined; onAnswer: (a: Response | undefined) => void }) {
  const multi = q.format === 'multi'
  const need = selectCount(q)
  // multi の選びかけ（数が足りない間も表示に残す）
  const [picked, setPicked] = useState<number[]>(Array.isArray(answer) ? answer : [])
  const selected = (i: number) => (multi ? picked.includes(i) : answer === i)
  const toggle = (i: number) => {
    if (!multi) return onAnswer(answer === i ? undefined : i)
    const next = picked.includes(i) ? picked.filter((x) => x !== i) : picked.length < need ? normalizeSelection([...picked, i]) : picked
    setPicked(next)
    onAnswer(next.length === need ? next : undefined)
  }
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-slate-900">
      <p className="mb-2 flex flex-wrap items-center gap-2 text-sm font-bold text-slate-500 dark:text-slate-400">
        問{no}
        {multi && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800 dark:bg-amber-900 dark:text-amber-200">{need}つ選択</span>}
      </p>
      <Markdown md={q.stem} className="text-[15px] sm:text-base" />
      {q.figure && (
        <div className="mt-4">
          <FigureView name={q.figure} />
        </div>
      )}
      {multi && (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
          {picked.length < need ? `あと ${need - picked.length} つ選んでください（選び終わるまで未解答として数えます）` : `${need}つ選びました`}
        </p>
      )}
      <ol className="mt-3 space-y-2">
        {q.choices.map((c, i) => {
          const on = selected(i)
          const locked = multi && !on && picked.length >= need
          return (
            <li key={i}>
              <button
                type="button"
                {...(multi ? { role: 'checkbox', 'aria-checked': on } : { 'aria-pressed': on })}
                disabled={locked}
                onClick={() => toggle(i)}
                className={`flex w-full items-start gap-3 rounded-xl border-2 px-3 py-3 text-left disabled:opacity-60 ${
                  on ? 'border-teal-600 bg-teal-50 dark:bg-teal-950' : 'border-slate-200 hover:border-teal-400 dark:border-slate-700'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center text-sm font-bold ${multi ? 'rounded-md' : 'rounded-full'} ${on ? 'bg-teal-700 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                >
                  {CHOICE_LABELS[i]}
                </span>
                <span className="min-w-0 flex-1">
                  <Markdown md={c} />
                </span>
                {on && <span className="shrink-0 text-xs font-bold text-teal-700 dark:text-teal-300">選択中</span>}
              </button>
            </li>
          )
        })}
      </ol>
    </article>
  )
}

// ---------------------------------------------------------------- 結果

function MockResultView({ id }: { id: string }) {
  const r = getMockHistory().find((x) => x.id === id)
  const [open, setOpen] = useState<string | null>(null)
  const [onlyWrong, setOnlyWrong] = useState(false)
  if (!r) return <NotFoundPage />
  const def = modeDef(r.mode)
  const qs = getQuestions(r.questionIds)
  // 点数は受験時の採点（保存した正答ID）で数える。問題データの更新で消えた問題があっても分母は受験時の問題数
  const correct = new Set(r.correctIds)
  const total = r.questionIds.length
  const missing = total - qs.length
  const rate = total ? correct.size / total : 0
  const gap = Math.max(0, Math.ceil(def.passRate * total) - correct.size)
  const minutes = Math.round((r.finishedAt - r.startedAt) / 60000)

  // 試験ガイドの分野ごとの成績
  const byDomain = domainsOf(r.mode)
    .map((d) => {
      const inD = qs.filter((q) => domainFor(q, r.mode) === d.id)
      return { d, n: inD.length, c: inD.filter((q) => correct.has(q.id)).length }
    })
    .filter((x) => x.n > 0)
  const passPct = Math.round(def.passRate * 100)

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm">
          <Link to="/mock" className="text-teal-700 hover:underline dark:text-teal-300">
            模擬試験
          </Link>
        </p>
        <h1 className="text-xl font-bold">{def.label} の結果</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">{new Date(r.finishedAt).toLocaleString('ja-JP')}</p>
      </div>
      <section className="rounded-2xl bg-white p-5 text-center dark:bg-slate-900">
        <p className="text-4xl font-bold tabular-nums sm:text-5xl">
          {correct.size} <span className="text-xl text-slate-500 sm:text-2xl dark:text-slate-400">/ {total}</span>
        </p>
        <p className="mt-1 text-sm sm:text-base">正答率 {Math.round(rate * 100)}%</p>
        <p className={`mt-2 text-sm font-bold sm:text-base ${rate >= def.passRate ? 'text-green-700 dark:text-green-300' : 'text-amber-700 dark:text-amber-300'}`}>
          {rate >= def.passRate
            ? `合格の目安（${passPct}%）に届いています`
            : rate >= def.passRate - 0.1
              ? `合格の目安（${passPct}%）まであと少し（あと${gap}問）`
              : `合格の目安（${passPct}%）まであと${gap}問`}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          所要 {minutes}分／制限 {def.minutes}分{r.timeUp ? '（時間切れ）' : ''}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          ※ 本番は 100〜1,000 点の換算スコアで、合格は {r.mode === 'CLF' ? '700' : '720'} 点以上です。換算のしかたは公開されていないため、正答率とは一致しません。
        </p>
        {missing > 0 && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">問題データの更新で、{missing}問は表示できません（点数は受験時の採点です）。</p>}
      </section>

      {byDomain.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-bold text-slate-500 dark:text-slate-400">分野別</h2>
          {/* スマホは「分野名・値」の下に棒、広い画面では「分野名｜棒｜値」の1行（値が分野名から遠く離れないように） */}
          {byDomain.map(({ d, n, c }) => (
            <div key={d.id} className="rounded-xl bg-white p-3 text-sm dark:bg-slate-900 sm:flex sm:items-center sm:gap-4 sm:px-4">
              <div className="flex justify-between gap-2 sm:contents">
                <span className="min-w-0 sm:w-80 sm:shrink-0">
                  <span className="mr-1 text-xs text-slate-500 dark:text-slate-400">第{d.id.split('-')[1]}分野</span>
                  {d.title}
                </span>
                <span className="shrink-0 tabular-nums sm:order-last sm:w-32 sm:text-right">
                  {c}/{n}（{Math.round((c / n) * 100)}%）
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800 sm:mt-0 sm:flex-1" aria-hidden>
                <div className="h-full rounded-full bg-teal-600" style={{ width: `${(c / n) * 100}%` }} />
              </div>
            </div>
          ))}
        </section>
      )}

      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-500 dark:text-slate-400">解答一覧（○✕は受験時の採点）</h2>
          <label className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" checked={onlyWrong} onChange={(e) => setOnlyWrong(e.target.checked)} />
            間違い・未解答だけ
          </label>
        </div>
        <ol className="space-y-2">
          {qs.map((q, i) => {
            if (onlyWrong && correct.has(q.id)) return null
            const a = r.answers[q.id]
            const unit = getUnit(q.unit)
            return (
              <li key={q.id} className="rounded-xl bg-white dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setOpen(open === q.id ? null : q.id)}
                  aria-expanded={open === q.id}
                  className="flex w-full items-start gap-2 p-3 text-left text-sm"
                >
                  {correct.has(q.id) ? (
                    <CheckCircle2 aria-label="正解" className="h-5 w-5 shrink-0 text-green-600" />
                  ) : (
                    <XCircle aria-label={a === undefined ? '未解答' : '不正解'} className="h-5 w-5 shrink-0 text-red-600" />
                  )}
                  <span className="w-10 shrink-0 text-slate-500 dark:text-slate-400">問{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2">{stemSummary(q.stem)}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {unit?.title}
                      {a === undefined && '・未解答'}
                    </span>
                  </span>
                </button>
                {open === q.id && (
                  <div className="p-2 pt-0">
                    <QuestionCard question={getQuestion(q.id)!} review={{ response: a ?? null }} />
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
