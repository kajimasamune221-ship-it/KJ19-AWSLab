import { Link } from 'react-router-dom'
import { CheckCircle2, ChevronDown, ClipboardCheck, Flag, Timer } from 'lucide-react'
import { STAGES, UNITS, getUnit, unitsOf } from '../data/units'
import { getLesson, practiceQuestions, stageTestOf } from '../lib/data'
import { getAnswerLog, getCompletedLessons, type AnswerLog } from '../lib/storage'
import LevelBadges from '../components/LevelBadges'
import { useLevel } from '../lib/useLevel'
import { LEVELS, LEVEL_LABEL, LEVEL_SHORT, type Level, type Stage, type Unit } from '../lib/types'

/** CLF の範囲の最後のステージ（ここまでで CLF、その先が SAA） */
const CLF_LAST_STAGE = Math.max(...UNITS.filter((u) => u.levels.includes('CLF')).map((u) => u.stage))

/**
 * ロードマップ：CLF（基礎）から SAA（設計）までの単元を、学ぶ順に上から下へつないだ流れ図。
 * 目標が CLF のときは CLF の範囲（ステージ1〜4）を並べ、その先（SAA）は最後にたたんで置く
 */
export default function RoadmapPage() {
  const [level, setLevel] = useLevel()
  const done = new Set(getCompletedLessons())
  const log = getAnswerLog()

  const inScope = UNITS.filter((u) => u.levels.includes(level))
  const doneCount = inScope.filter((u) => done.has(u.id)).length
  const mainStages = STAGES.filter((s) => (level === 'CLF' ? s.no <= CLF_LAST_STAGE : true))
  const laterStages = STAGES.filter((s) => level === 'CLF' && s.no > CLF_LAST_STAGE)

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h1 className="text-xl font-bold lg:text-2xl">ロードマップ</h1>
        <p className="text-sm text-slate-600 sm:text-base dark:text-slate-400">
          上から順に進みます。各単元はレッスン（用語と図）→ 演習問題の順に。ステージの最後に確認テストがあります。
        </p>
        <div role="group" aria-label="目標の試験" className="flex flex-wrap gap-2">
          {LEVELS.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setLevel(l)}
              aria-pressed={level === l}
              className={`rounded-full border-2 px-3 py-1 text-sm font-bold transition-colors ${
                level === l
                  ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-200'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {LEVEL_SHORT[l]} {LEVEL_LABEL[l]}
            </button>
          ))}
        </div>
        <div>
          <p className="text-sm text-slate-600 sm:text-base dark:text-slate-400">
            {LEVEL_SHORT[level]} の範囲は <span className="font-bold text-slate-900 dark:text-slate-100">{inScope.length}単元</span>（レッスン読了 {doneCount}）
          </p>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
            role="progressbar"
            aria-label="レッスンの進み具合"
            aria-valuemin={0}
            aria-valuemax={inScope.length}
            aria-valuenow={doneCount}
          >
            <div className="h-full bg-teal-600" style={{ width: `${inScope.length ? (doneCount / inScope.length) * 100 : 0}%` }} />
          </div>
        </div>
      </section>

      <ol className="space-y-2" aria-label="ステージ">
        {mainStages.map((s, i) => (
          <StageBlock key={s.no} stage={s} level={level} done={done} log={log} first={i === 0}>
            {s.no === CLF_LAST_STAGE && <Goal level="CLF" />}
            {s.no === STAGES[STAGES.length - 1].no && <Goal level="SAA" />}
          </StageBlock>
        ))}
      </ol>

      {laterStages.length > 0 && (
        <details className="group rounded-2xl border border-dashed border-slate-300 dark:border-slate-700">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm text-slate-600 sm:text-base dark:text-slate-400 [&::-webkit-details-marker]:hidden">
            <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
            <span>
              この先：SAA（ソリューションアーキテクト）の範囲（ステージ{laterStages[0].no}〜{laterStages[laterStages.length - 1].no}・
              {UNITS.filter((u) => u.stage > CLF_LAST_STAGE).length}単元）も見る
            </span>
          </summary>
          <ol className="space-y-2 px-3 pb-3">
            {laterStages.map((s, i) => (
              <StageBlock key={s.no} stage={s} level={level} done={done} log={log} first={i === 0} dim>
                {s.no === STAGES[STAGES.length - 1].no && <Goal level="SAA" />}
              </StageBlock>
            ))}
          </ol>
        </details>
      )}
    </div>
  )
}

/** 1つのステージ：見出し → 単元のバー（縦の線でつなぐ）→ 確認テスト */
function StageBlock({
  stage,
  level,
  done,
  log,
  first,
  dim = false,
  children,
}: {
  stage: Stage
  level: Level
  done: Set<string>
  log: AnswerLog
  first: boolean
  dim?: boolean
  children?: React.ReactNode
}) {
  const units = unitsOf(stage.no)
  const test = stageTestOf(stage.no)
  const saa = stage.no > CLF_LAST_STAGE
  return (
    <li id={`stage-${stage.no}`} className="scroll-mt-20">
      {!first && (
        <div className="flex justify-start pl-[0.95rem] sm:pl-[1.2rem]" aria-hidden>
          <ChevronDown className="h-6 w-6 text-slate-400 dark:text-slate-500" />
        </div>
      )}
      <section aria-labelledby={`stage-h-${stage.no}`} className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-5 dark:border-slate-700 dark:bg-slate-900">
        <header className="flex items-start gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-base font-bold text-white sm:h-11 sm:w-11 sm:text-lg ${
              saa ? 'bg-violet-700' : 'bg-sky-700'
            }`}
          >
            {stage.no}
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={`stage-h-${stage.no}`} className="flex flex-wrap items-center gap-x-2 gap-y-1 font-bold sm:text-lg">
              <span>
                <span className="mr-1 text-sm text-slate-500 dark:text-slate-400">ステージ{stage.no}</span>
                {stage.title}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold lg:text-xs ${saa ? 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200' : 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200'}`}>
                {saa ? 'SAA の範囲' : 'CLF・SAA 共通'}
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 sm:text-sm dark:text-slate-400">{stage.desc}</p>
          </div>
        </header>

        {/* 単元を縦の線でつなぐ（左の線と丸が「流れ」。並び方はどの幅でも縦1列） */}
        <ol className={`relative mt-3 space-y-2 pl-7 sm:pl-9 ${dim ? 'opacity-80' : ''}`}>
          <span aria-hidden className="absolute top-2 bottom-2 left-[0.95rem] w-0.5 bg-slate-200 sm:left-[1.2rem] dark:bg-slate-700" />
          {units.map((u) => (
            <UnitBar key={u.id} unit={u} level={level} done={done.has(u.id)} log={log} />
          ))}
          {test && (
            <li className="relative">
              <span aria-hidden className="absolute top-1/2 -left-[0.95rem] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-sm bg-amber-500 sm:-left-[1.05rem]" />
              <Link
                to={`/quiz/test/${test.id}`}
                className="flex items-center gap-2 rounded-xl border-2 border-dashed border-amber-400 px-3 py-2.5 font-bold text-amber-900 hover:bg-amber-50 sm:px-4 dark:border-amber-700 dark:text-amber-200 dark:hover:bg-amber-950"
              >
                <ClipboardCheck className="h-5 w-5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1">
                  {test.title}
                  <span className="ml-1 text-sm font-normal">（{test.questionIds.length}問）</span>
                </span>
              </Link>
            </li>
          )}
        </ol>
      </section>
      {children}
    </li>
  )
}

/** 単元のバー：番号・名前・ひとこと・進み具合。押すとレッスンへ */
function UnitBar({ unit: u, level, done, log }: { unit: Unit; level: Level; done: boolean; log: AnswerLog }) {
  const lesson = getLesson(u.id)
  const qs = practiceQuestions(u.id, u.levels.includes(level) ? level : undefined)
  const tried = qs.filter((q) => log[q.id])
  const right = tried.filter((q) => log[q.id].lastCorrect).length
  const prereq = u.prerequisites.map((p) => getUnit(p)).filter((x) => !!x)
  const inScope = u.levels.includes(level)
  return (
    <li className="relative">
      <span
        aria-hidden
        className={`absolute top-5 -left-[0.95rem] h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 sm:-left-[1.05rem] ${
          done ? 'border-green-600 bg-green-600' : 'border-slate-400 bg-white dark:border-slate-500 dark:bg-slate-900'
        }`}
      />
      <Link
        to={lesson ? `/lesson/${u.id}` : '#'}
        aria-disabled={!lesson}
        className={`block rounded-xl border px-3 py-2.5 transition-colors sm:px-4 ${
          lesson ? 'border-slate-200 hover:border-teal-500 hover:bg-teal-50/50 dark:border-slate-700 dark:hover:bg-slate-800' : 'pointer-events-none border-dashed border-slate-200 dark:border-slate-700'
        } ${inScope ? '' : 'opacity-60'}`}
      >
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-xs font-bold text-slate-500 tabular-nums sm:text-sm dark:text-slate-400">{u.id.slice(1)}</span>
          <span className="font-bold sm:text-[1.05rem]">{u.title}</span>
          <LevelBadges levels={u.levels} compact />
          {done && <CheckCircle2 aria-label="レッスン読了" className="h-4 w-4 shrink-0 text-green-600" />}
        </span>
        <span className="mt-0.5 block text-xs text-slate-600 sm:text-sm dark:text-slate-400">{u.summary}</span>
        <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-500 sm:text-xs dark:text-slate-400">
          {lesson ? (
            <span>
              演習 {tried.length}/{qs.length}問{tried.length > 0 && `・正答 ${Math.round((right / tried.length) * 100)}%`}
            </span>
          ) : (
            <span>準備中</span>
          )}
          {prereq.length > 0 && <span>先に：{prereq.map((p) => p.title).join('・')}</span>}
        </span>
      </Link>
    </li>
  )
}

/** ゴールの目印（CLF・SAA の範囲の終わり）。模試へつなぐ */
function Goal({ level }: { level: Level }) {
  const saa = level === 'SAA'
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-emerald-500 bg-emerald-50 px-3 py-2.5 text-sm sm:px-4 sm:text-base dark:border-emerald-700 dark:bg-emerald-950">
      <Flag className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300" aria-hidden />
      <span className="min-w-0 flex-1 text-emerald-900 dark:text-emerald-100">
        <span className="font-bold">ゴール：{LEVEL_SHORT[level]} の範囲はここまで</span>
        <span className="block text-xs sm:text-sm">{LEVEL_LABEL[level]}{saa ? ' – アソシエイト' : ''}</span>
      </span>
      <Link
        to="/mock"
        className="flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-bold whitespace-nowrap text-white hover:bg-emerald-800"
      >
        <Timer className="h-4 w-4" aria-hidden />
        {LEVEL_SHORT[level]} の模試へ
      </Link>
    </div>
  )
}
