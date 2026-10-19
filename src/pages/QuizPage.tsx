import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { CheckCircle2, XCircle } from 'lucide-react'
import { QUESTIONS, STAGE_TESTS, getLesson, getQuestions, practiceQuestions } from '../lib/data'
import { dueReviewIds, getAnswerLog, markLessonDone, recordAnswer } from '../lib/storage'
import { LEVEL_LABEL, LEVEL_SHORT, type Level, type Question } from '../lib/types'
import QuestionCard from '../components/QuestionCard'
import NotFoundPage from './NotFoundPage'
import { stemSummary } from '../lib/text'
import { useHoldReload } from '../pwa'

interface QuizSet {
  title: string
  questions: Question[]
  backTo: string
  backLabel: string
  onFinish?: () => void
}

/** URL から出題セットを決める */
function useQuizSet(): QuizSet | null {
  const { kind, id = '' } = useParams()
  const [params] = useSearchParams()
  return useMemo(() => {
    if (kind === 'lesson' || kind === 'practice') {
      const lesson = getLesson(id)
      if (!lesson) return null
      const back = { backTo: `/lesson/${lesson.id}`, backLabel: 'レッスンに戻る' }
      if (kind === 'lesson')
        return { title: `小テスト：${lesson.title}`, questions: getQuestions(lesson.quizIds), onFinish: () => markLessonDone(lesson.id), ...back }
      const lv = params.get('level') as Level | null
      const level = lv && lv in LEVEL_LABEL ? lv : undefined
      return {
        title: `演習${level ? `（${LEVEL_SHORT[level]}）` : ''}：${lesson.title}`,
        questions: practiceQuestions(lesson.id, level),
        ...back,
      }
    }
    if (kind === 'test') {
      const test = STAGE_TESTS.find((t) => t.id === id)
      if (!test) return null
      return { title: test.title, questions: getQuestions(test.questionIds), backTo: `/roadmap#stage-${test.stage}`, backLabel: 'ロードマップに戻る' }
    }
    if (kind === 'review') {
      return { title: '今日の復習', questions: getQuestions(dueReviewIds()), backTo: '/review', backLabel: '復習に戻る' }
    }
    if (kind === 'weak') {
      const log = getAnswerLog()
      return { title: '苦手な問題', questions: QUESTIONS.filter((q) => log[q.id] && !log[q.id].lastCorrect), backTo: '/review', backLabel: '復習に戻る' }
    }
    return null
    // 復習は開いた時点の対象で固定する（解くたびに対象が減って入れ替わらないように）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, id, params])
}

export default function QuizPage() {
  const set = useQuizSet()
  const [index, setIndex] = useState(0)
  const [results, setResults] = useState<Record<string, boolean>>({})
  // この画面にいる間（結果を見ている間を含む）は、新しい版が届いても読み込み直さない。
  // 解答と結果はメモリ上にしか無いため。画面を離れたときに適用する
  const total = set?.questions.length ?? 0
  useHoldReload(total > 0)

  if (!set) return <NotFoundPage />
  const { questions } = set

  if (questions.length === 0)
    return (
      <div className="py-12 text-center">
        <h1 className="text-lg font-bold">{set.title}</h1>
        <p className="mt-3 text-slate-500 dark:text-slate-400">いま出題する問題はありません。</p>
        <Link to={set.backTo} className="mt-6 inline-block text-teal-700 underline dark:text-teal-300">
          {set.backLabel}
        </Link>
      </div>
    )

  const finished = index >= questions.length
  const q = questions[Math.min(index, questions.length - 1)]
  const answered = q.id in results

  if (finished) {
    const correct = questions.filter((x) => results[x.id]).length
    return (
      <div className="space-y-5">
        <h1 className="text-lg font-bold lg:text-xl">{set.title}</h1>
        <div className="rounded-2xl bg-white p-6 text-center dark:bg-slate-900">
          <p className="text-sm text-slate-500 dark:text-slate-400">結果</p>
          <p className="text-4xl font-bold">
            {correct} <span className="text-xl text-slate-500 dark:text-slate-400">/ {questions.length}</span>
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">正答率 {Math.round((correct / questions.length) * 100)}%</p>
          {correct < questions.length && <p className="mt-2 text-sm text-amber-700 dark:text-amber-300">間違えた問題は復習に追加しました（明日から出題）。</p>}
        </div>
        <ol className="space-y-2">
          {questions.map((x, i) => (
            <li key={x.id} className="flex items-start gap-2 rounded-xl bg-white p-3 text-sm sm:px-4 sm:text-[0.95rem] dark:bg-slate-900">
              {results[x.id] ? (
                <CheckCircle2 aria-label="正解" className="h-5 w-5 shrink-0 text-green-600" />
              ) : (
                <XCircle aria-label="不正解" className="h-5 w-5 shrink-0 text-red-600" />
              )}
              <span className="text-slate-500 dark:text-slate-400">問{i + 1}</span>
              <span className="line-clamp-2 flex-1">{stemSummary(x.stem)}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setResults({})
              setIndex(0)
            }}
            className="rounded-xl border border-slate-300 px-4 py-2.5 font-bold dark:border-slate-600"
          >
            もう一度
          </button>
          <Link to={set.backTo} className="rounded-xl bg-teal-700 px-4 py-2.5 font-bold text-white">
            {set.backLabel}
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-base font-bold sm:text-lg lg:text-xl">{set.title}</h1>
        <div className="mt-2 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={index + 1}>
            <div className="h-full bg-teal-600 transition-all" style={{ width: `${((index + (answered ? 1 : 0)) / questions.length) * 100}%` }} />
          </div>
          <span className="text-sm text-slate-500 tabular-nums sm:text-base dark:text-slate-400">
            {index + 1}/{questions.length}
          </span>
        </div>
      </div>

      <QuestionCard
        key={q.id}
        question={q}
        label={`問${index + 1}`}
        onAnswered={(ok) => {
          recordAnswer(q.id, ok)
          setResults((r) => ({ ...r, [q.id]: ok }))
        }}
      />

      <div className="flex justify-end">
        <button
          type="button"
          disabled={!answered}
          onClick={() => {
            const nextIndex = index + 1
            if (nextIndex >= questions.length) set.onFinish?.()
            setIndex(nextIndex)
            window.scrollTo(0, 0)
          }}
          className="rounded-xl bg-teal-700 px-6 py-3 font-bold text-white disabled:opacity-40"
        >
          {index + 1 >= questions.length ? '結果を見る' : '次の問題へ'}
        </button>
      </div>
    </div>
  )
}
