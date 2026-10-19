import { Link } from 'react-router-dom'
import { QUESTIONS, getQuestion } from '../lib/data'
import { REVIEW_INTERVALS_DAYS, dayKey, dueReviewIds, getAnswerLog, getReviewQueue } from '../lib/storage'
import { stemSummary } from '../lib/text'

/** 復習：間隔反復（1日→3日→7日→14日）の予定と、苦手な問題 */
export default function ReviewPage() {
  const queue = getReviewQueue()
  const due = dueReviewIds()
  const log = getAnswerLog()
  const weak = QUESTIONS.filter((q) => log[q.id] && !log[q.id].lastCorrect)

  // 今後14日の予定
  const now = Date.now()
  const upcoming = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now + (i + 1) * 86400000)
    d.setHours(0, 0, 0, 0)
    const k = dayKey(d.getTime())
    return { k, label: `${d.getMonth() + 1}/${d.getDate()}`, n: Object.values(queue).filter((v) => v.due > now && dayKey(v.due) === k).length }
  }).filter((x) => x.n > 0)

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold lg:text-2xl">復習</h1>
        <p className="mt-1 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          間違えた問題は {REVIEW_INTERVALS_DAYS.join('日→')}日 の間隔でもう一度出題されます。正解すると間隔が延び、14日後に正解したら卒業です。
        </p>
      </div>

      <section className="rounded-2xl border-2 border-teal-600 bg-white p-4 text-center sm:flex sm:flex-wrap sm:items-center sm:gap-x-8 sm:gap-y-2 sm:px-6 sm:text-left dark:bg-slate-900">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">今日の復習</p>
          <p className="text-4xl font-bold tabular-nums">
            {due.length}
            <span className="text-lg">問</span>
          </p>
        </div>
        {due.length > 0 ? (
          <Link to="/quiz/review" className="mt-3 inline-block rounded-xl bg-teal-700 px-6 py-3 font-bold text-white hover:bg-teal-800 sm:mt-0 sm:ml-auto sm:px-8">
            復習を始める
          </Link>
        ) : (
          <p className="mt-2 text-sm text-slate-500 sm:mt-0 sm:text-base dark:text-slate-400">今日の分は終わっています。</p>
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold text-slate-500 dark:text-slate-400">これからの予定</h2>
          <ul className="flex flex-wrap gap-2">
            {upcoming.map((u) => (
              <li
                key={u.k}
                className="flex min-w-[6.5rem] items-baseline justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm sm:text-base dark:border-slate-700 dark:bg-slate-900"
              >
                <span>{u.label}</span>
                <span className="font-bold tabular-nums">{u.n}問</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-sm font-bold text-slate-500 dark:text-slate-400">苦手な問題（直近で間違えた問題）{weak.length}問</h2>
        {weak.length > 0 ? (
          <>
            <Link
              to="/quiz/weak"
              className="block rounded-xl border-2 border-teal-700 px-4 py-2.5 text-center font-bold text-teal-800 hover:bg-teal-50 sm:inline-block sm:px-8 dark:text-teal-300 dark:hover:bg-teal-950"
            >
              苦手な問題をまとめて解く
            </Link>
            <ul className="space-y-1 text-sm sm:text-[0.95rem]">
              {weak.slice(0, 20).map((q) => (
                <li key={q.id} className="rounded-lg bg-white px-3 py-2 sm:px-4 dark:bg-slate-900">
                  {/* 余白（padding）に2行目がはみ出さないよう、1行に切るのは中の文字だけにする */}
                  <span className="line-clamp-1">{stemSummary(getQuestion(q.id)?.stem ?? '')}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">まだありません。</p>
        )}
      </section>
    </div>
  )
}
