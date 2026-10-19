import { useEffect, useState, type ReactNode } from 'react'
import { MotionConfig, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react'

const SPEEDS = [0.5, 1, 2] as const
/** 等速のときの1コマの長さ（ミリ秒） */
const BASE_MS = 3000

interface Props {
  steps: string[]
  /** そのコマの図を描く */
  children: (step: number) => ReactNode
}

/**
 * アニメーション共通の再生コントロール（CLAUDE.md 4章）。
 * 再生／一時停止／1コマ戻る／1コマ進む／速度切替。各コマの説明文を下に出す。
 * prefers-reduced-motion のときは自動再生を出さず、動きのないコマ送り表示にする。
 * 広い画面（lg 以上）では、図・説明・操作ボタンが1画面に収まるよう、図（SVG）の高さを
 * 「画面の高さ − ヘッダー・見出し・説明・ボタンの分」までに抑える（共通の Svg より少し低め）。
 */
export default function StepPlayer({ steps, children }: Props) {
  const reduced = useReducedMotion() ?? false
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speedIdx, setSpeedIdx] = useState(1)
  const last = steps.length - 1

  useEffect(() => {
    if (!playing) return
    if (step >= last) {
      setPlaying(false)
      return
    }
    const t = setTimeout(() => setStep((s) => Math.min(s + 1, last)), BASE_MS / SPEEDS[speedIdx])
    return () => clearTimeout(t)
  }, [playing, step, last, speedIdx])

  const go = (s: number) => {
    setPlaying(false)
    setStep(Math.max(0, Math.min(last, s)))
  }

  const togglePlay = () => {
    if (playing) return setPlaying(false)
    if (step >= last) setStep(0)
    setPlaying(true)
  }

  const btn =
    'flex h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-2 text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-35 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'

  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'never'}>
      <div
        className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(step + 1)
          if (e.key === 'ArrowLeft') go(step - 1)
        }}
        aria-label="アニメーション（左右キーでコマ送り）"
      >
        <div className="overflow-hidden rounded-xl bg-[var(--fig-bg)] lg:[&_svg[role=img]]:max-h-[calc(100dvh-17.5rem)]">{children(step)}</div>

        <p aria-live="polite" className="mt-3 min-h-[3em] rounded-lg bg-slate-100 px-3 py-2 text-[15px] leading-relaxed sm:text-base lg:text-lg dark:bg-slate-800">
          <span className="mr-2 inline-block rounded bg-teal-700 px-1.5 text-xs font-bold leading-5 text-white">
            {step + 1}/{steps.length}
          </span>
          {steps[step]}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" className={btn} onClick={() => go(0)} disabled={step === 0} aria-label="最初に戻る">
            <RotateCcw className="h-4 w-4" />
          </button>
          <button type="button" className={btn} onClick={() => go(step - 1)} disabled={step === 0} aria-label="1コマ戻る">
            <ChevronLeft className="h-5 w-5" />
          </button>
          {!reduced && (
            <button
              type="button"
              className={`${btn} gap-1 bg-teal-700! px-4 font-bold text-white! hover:bg-teal-800! dark:border-teal-600`}
              onClick={togglePlay}
              aria-label={playing ? '一時停止' : '再生'}
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              <span className="text-sm">{playing ? '停止' : '再生'}</span>
            </button>
          )}
          <button type="button" className={btn} onClick={() => go(step + 1)} disabled={step === last} aria-label="1コマ進む">
            <ChevronRight className="h-5 w-5" />
          </button>
          {!reduced && (
            <button
              type="button"
              className={`${btn} text-sm font-semibold`}
              onClick={() => setSpeedIdx((i) => (i + 1) % SPEEDS.length)}
              aria-label={`再生速度 ${SPEEDS[speedIdx]}倍（タップで切替）`}
            >
              ×{SPEEDS[speedIdx]}
            </button>
          )}
          {/* 進み具合：スマホでは小さな点、広い画面では残りの幅いっぱいの区切りバー（押すとそのコマへ） */}
          <div className="ml-auto flex gap-1 sm:ml-2 sm:min-w-32 sm:flex-1" aria-hidden>
            {steps.map((_, i) => (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                onClick={() => go(i)}
                className="group flex h-2.5 w-2.5 items-center sm:h-8 sm:w-auto sm:flex-1"
              >
                <span
                  className={`block h-2.5 w-full rounded-full transition-colors sm:h-2 ${
                    i === step ? 'bg-teal-600' : i < step ? 'bg-teal-300 dark:bg-teal-800' : 'bg-slate-300 group-hover:bg-slate-400 dark:bg-slate-600 dark:group-hover:bg-slate-500'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
        {reduced && <p className="mt-2 text-xs text-slate-500 lg:text-sm dark:text-slate-400">動きを減らす設定のため、コマ送りで表示しています。</p>}
      </div>
    </MotionConfig>
  )
}
