import { useState } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'
import Markdown from './Markdown'
import FigureView from './FigureView'
import { CHOICE_LABELS, LEVEL_SHORT, selectCount, type Question } from '../lib/types'
import { isAnswerChoice, isCorrect, normalizeSelection, type Response } from '../lib/grading'

interface Props {
  question: Question
  /** 見出し（「問1」「確認問題」など） */
  label?: string
  /** 解答した瞬間に呼ばれる（記録・復習キュー登録は呼び出し側で行う） */
  onAnswered?: (correct: boolean, response: Response) => void
  /** 見直し表示（模試の結果など）。response が null なら未解答として正答と解説だけを出す */
  review?: { response: Response | null }
}

/**
 * 1問分の表示と採点。即時採点し、全選択肢に「なぜ正しい／誤りか」を出す。
 * single はタップした時点で採点、multi は決められた数を選んで「解答する」を押した時点で採点する（本番と同じく部分点なし）。
 * key に問題IDを渡して使う（問題が変わったら状態をリセットするため）
 */
export default function QuestionCard({ question: q, label, onAnswered, review }: Props) {
  const [response, setResponse] = useState<Response | null>(review ? review.response : null)
  const [picked, setPicked] = useState<number[]>([])
  const answered = response !== null || !!review
  const correct = response !== null && isCorrect(q, response)
  const multi = q.format === 'multi'
  const need = selectCount(q)

  const submit = (r: Response) => {
    if (answered) return
    setResponse(r)
    onAnswered?.(isCorrect(q, r), r)
  }

  const chosenSet = new Set(response === null ? picked : Array.isArray(response) ? response : [response])

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 dark:border-slate-700 dark:bg-slate-900">
      <header className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        {label && <span className="font-bold text-slate-500 dark:text-slate-400">{label}</span>}
        {q.levels.map((lv) => (
          <span key={lv} className="rounded-full bg-teal-100 px-2 py-0.5 font-semibold text-teal-800 dark:bg-teal-900 dark:text-teal-200">
            {LEVEL_SHORT[lv]}
          </span>
        ))}
        <span className="text-slate-500 dark:text-slate-400" aria-label={`難易度 ${q.difficulty}`}>
          {'★'.repeat(q.difficulty)}
        </span>
        {multi && (
          <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-900 dark:text-amber-200">
            {need}つ選択
          </span>
        )}
      </header>

      <Markdown md={q.stem} className="text-[15px] sm:text-base" />
      {q.figure && (
        <div className="mt-4">
          <FigureView name={q.figure} />
        </div>
      )}

      {multi && !answered && (
        <p className="mt-3 text-sm text-slate-500 dark:text-slate-400" aria-live="polite">
          {picked.length < need ? `あと ${need - picked.length} つ選んでください` : '選び終わったら「解答する」を押してください'}
        </p>
      )}

      <ol className="mt-3 space-y-2">
        {q.choices.map((c, i) => {
          const isAns = isAnswerChoice(q, i)
          const chosen = chosenSet.has(i)
          let tone = 'border-slate-200 hover:border-teal-500 hover:bg-teal-50 dark:border-slate-700 dark:hover:bg-slate-800'
          if (answered) {
            if (isAns) tone = 'border-green-600 bg-green-50 dark:border-green-500 dark:bg-green-950'
            else if (chosen) tone = 'border-red-600 bg-red-50 dark:border-red-500 dark:bg-red-950'
            else tone = 'border-slate-200 dark:border-slate-700'
          } else if (chosen) {
            tone = 'border-teal-600 bg-teal-50 dark:border-teal-400 dark:bg-teal-950'
          }
          const onClick = () => {
            if (answered) return
            if (!multi) return submit(i)
            setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : p.length < need ? normalizeSelection([...p, i]) : p))
          }
          return (
            <li key={i}>
              <button
                type="button"
                disabled={answered || (multi && !chosen && picked.length >= need)}
                onClick={onClick}
                {...(multi ? { role: 'checkbox', 'aria-checked': chosen } : {})}
                className={`flex w-full items-start gap-3 rounded-xl border-2 px-3 py-3 text-left transition-colors disabled:cursor-default ${tone} ${
                  !answered && multi && !chosen && picked.length >= need ? 'opacity-60' : ''
                }`}
              >
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center text-sm font-bold ${multi ? 'rounded-md' : 'rounded-full'} ${
                    chosen && !answered ? 'bg-teal-700 text-white' : 'bg-slate-100 dark:bg-slate-800'
                  }`}
                >
                  {CHOICE_LABELS[i]}
                </span>
                <span className="min-w-0 flex-1">
                  <Markdown md={c} />
                  {answered && q.choiceNotes[i] && (
                    <span className={`mt-2 block text-sm lg:text-[0.95rem] ${isAns ? 'text-green-800 dark:text-green-300' : 'text-slate-600 dark:text-slate-300'}`}>
                      {q.choiceNotes[i]}
                    </span>
                  )}
                </span>
                {answered && isAns && <CheckCircle2 aria-label="正答" className="h-5 w-5 shrink-0 text-green-600" />}
                {answered && chosen && !isAns && <XCircle aria-label="あなたの解答（誤り）" className="h-5 w-5 shrink-0 text-red-600" />}
              </button>
            </li>
          )
        })}
      </ol>

      {multi && !answered && (
        <button
          type="button"
          disabled={picked.length !== need}
          onClick={() => submit(picked)}
          className="mt-3 rounded-xl bg-teal-700 px-5 py-2 font-bold text-white disabled:opacity-40"
        >
          解答する
        </button>
      )}

      {answered && (
        <section aria-live="polite" className={`mt-4 rounded-xl p-4 ${correct ? 'bg-green-50 dark:bg-green-950' : 'bg-red-50 dark:bg-red-950'}`}>
          <p className={`mb-2 flex flex-wrap items-center gap-2 font-bold ${correct ? 'text-green-800 dark:text-green-300' : 'text-red-800 dark:text-red-300'}`}>
            {correct ? <CheckCircle2 className="h-5 w-5" /> : <XCircle className="h-5 w-5" />}
            {correct ? '正解' : response === null ? '未解答' : '不正解'}
            {multi && (
              <span className="font-normal text-slate-700 dark:text-slate-300">
                （正答：{(q.answer as number[]).map((i) => CHOICE_LABELS[i]).join('・')}）
              </span>
            )}
          </p>
          <Markdown md={q.explanation} className="text-sm sm:text-[15px] lg:text-base" />
        </section>
      )}
    </article>
  )
}
