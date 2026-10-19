import { LEVELS, LEVEL_LABEL, LEVEL_SHORT, type Level } from '../lib/types'

const TONE: Record<Level, string> = {
  CLF: 'bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-200',
  SAA: 'bg-violet-100 text-violet-800 dark:bg-violet-900 dark:text-violet-200',
}

/** 対象レベルのバッジ（色だけに頼らず CLF/SAA と試験名を文字で出す） */
export default function LevelBadges({ levels, compact = false }: { levels: Level[]; compact?: boolean }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {LEVELS.filter((l) => levels.includes(l)).map((l) => (
        <span key={l} title={LEVEL_LABEL[l]} className={`rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap lg:text-xs ${TONE[l]}`}>
          {LEVEL_SHORT[l]}
          {!compact && ` ${LEVEL_LABEL[l]}`}
        </span>
      ))}
    </span>
  )
}
