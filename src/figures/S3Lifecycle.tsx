import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * S3 のライフサイクルルール（5コマ）。
 * 0 作ったばかり：S3 Standard → 1 30日：S3 Standard-IA → 2 90日：S3 Glacier Flexible Retrieval
 * → 3 180日：S3 Glacier Deep Archive → 4 7年：自動で削除（＋ S3 Intelligent-Tiering の案内）
 *
 * 上から下へストレージクラスの段を並べ、左に経過日数の目盛り、右の列のファイル（log-2026-04.gz）が
 * コマごとに下の段へ移る。段と段のあいだに「30日たったら自動で移す」などのルールの矢印。
 * 各段に保存料金（■の数と「高め」「最も安い」などの文字）と取り出しの速さ・料金を文字で書く（色だけに頼らない）。
 * 名前は docs/research.md のとおり「S3 Standard」を主にし、「S3 標準」「S3 標準 - 低頻度アクセス」を読みとして添える
 *
 * スマホ（幅 375px で図の幅は約 317px）でも文字が読めるよう、幅を 560 にし、段の中は
 * 名前 → 読む頻度 → 保存料金 → 取り出し を縦に積む（文字は 15 以上）
 */
const W = 560
const ROW_X = 74
const ROW_R = 552
const ROW_H = 98
const ROW_GAP = 26
const ROW_TOP = 64
const NAME_X = 88
const SLOT_X = 474 // ファイルの列のまん中
const DAY_X = 36 // 経過日数の列のまん中
const FS = 15 // 段の中の文字の大きさ

interface Tier {
  day: string
  name: string
  sub?: string
  access: string
  /** 保存料金の目安（■の数。4＝高め〜1＝最も安い、0＝かからない） */
  cost: number
  costWord: string
  retrieve: string
  fee: string
  rule?: string
}

const TIERS: Tier[] = [
  { day: '0日', name: 'S3 Standard', sub: 'S3 標準', access: 'よく読むデータ', cost: 4, costWord: '高め', retrieve: 'すぐ（ミリ秒）', fee: '料金なし' },
  {
    day: '30日',
    name: 'S3 Standard-IA',
    sub: 'S3 標準 - 低頻度アクセス',
    access: 'たまに読むデータ',
    cost: 3,
    costWord: '安い',
    retrieve: 'すぐ（ミリ秒）',
    fee: '料金あり',
    rule: '30日たったら自動で移す',
  },
  {
    day: '90日',
    name: 'S3 Glacier Flexible Retrieval',
    access: 'まれに読むデータ',
    cost: 2,
    costWord: 'さらに安い',
    retrieve: '数分〜数時間',
    fee: '料金は方法で変わる',
    rule: '90日たったら自動で移す',
  },
  {
    day: '180日',
    name: 'S3 Glacier Deep Archive',
    access: 'ほぼ読まない（保管）',
    cost: 1,
    costWord: '最も安い',
    retrieve: '12 時間以内が目安',
    fee: '料金あり',
    rule: '180日たったら自動で移す',
  },
  { day: '7年', name: '自動で削除', access: '有効期限（7年）が来たら消す', cost: 0, costWord: 'かからない', retrieve: 'できない（消える）', fee: '', rule: '7年たったら自動で削除' },
]
const LAST = TIERS.length - 1

const rowY = (i: number) => ROW_TOP + i * (ROW_H + ROW_GAP)
const NOTE_Y = rowY(LAST) + ROW_H + 16
const NOTE_H = 82
const H = NOTE_Y + NOTE_H + 8

/** ファイルの絵（角の折れた紙）。左上が (x, y) */
function FileIcon({ x, y, stroke, fill, dashed = false }: { x: number; y: number; stroke: string; fill: string; dashed?: boolean }) {
  return (
    <g>
      <path
        d={`M${x} ${y}h16l8 8v22h-24z`}
        fill={fill}
        stroke={stroke}
        strokeWidth={2}
        strokeLinejoin="round"
        strokeDasharray={dashed ? '4 3' : undefined}
      />
      <path d={`M${x + 16} ${y}v8h8`} fill="none" stroke={stroke} strokeWidth={1.6} strokeDasharray={dashed ? '4 3' : undefined} />
      {!dashed && <path d={`M${x + 5} ${y + 15}h14M${x + 5} ${y + 21}h14`} stroke={stroke} strokeWidth={1.4} />}
    </g>
  )
}

/** 保存料金の目安：■を4つ並べ、cost の数だけ塗る */
function CostMeter({ x, y, cost, on }: { x: number; y: number; cost: number; on: boolean }) {
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={x + i * 14}
          y={y - 11}
          width={11}
          height={11}
          rx={2}
          fill={i < cost ? (on ? C.accent : C.muted) : 'none'}
          stroke={on ? C.accent : C.line}
          strokeWidth={1.3}
        />
      ))}
    </g>
  )
}

function Row({ i, step, k }: { i: number; step: number; k: number }) {
  const t = TIERS[i]
  const y = rowY(i)
  const active = step === i
  const del = i === LAST
  const tone = del ? C.warn : C.accent
  const toneSoft = del ? C.warnSoft : C.accentSoft
  const muted = active ? C.fg : C.muted
  return (
    <g>
      <motion.rect
        x={ROW_X}
        y={y}
        width={ROW_R - ROW_X}
        height={ROW_H}
        rx={10}
        initial={false}
        animate={{ strokeWidth: active ? 3 : 1.4 }}
        transition={{ duration: 0.3 * k }}
        fill={active ? toneSoft : C.panel}
        stroke={active ? tone : C.line}
        strokeDasharray={del && !active ? '6 5' : undefined}
      />
      {/* 名前（＋日本語の読み） */}
      <text x={NAME_X} y={y + 25} fontSize={16} fontWeight={700} fill={C.fg}>
        {t.name}
        {t.sub && (
          <tspan dx={8} fontSize={FS} fontWeight={400} fill={C.muted}>
            {t.sub}
          </tspan>
        )}
      </text>
      {/* 読む頻度 */}
      <Label x={NAME_X} y={y + 47} size={FS} weight={700} anchor="start" color={active ? tone : C.muted}>
        {t.access}
      </Label>

      {/* 保存料金・取り出し */}
      {t.cost > 0 ? (
        <g>
          <Label x={NAME_X} y={y + 69} size={FS} anchor="start" color={muted}>
            保存料金
          </Label>
          <CostMeter x={NAME_X + 68} y={y + 68} cost={t.cost} on={active} />
          <Label x={NAME_X + 130} y={y + 69} size={FS} weight={700} anchor="start" color={muted}>
            {t.costWord}
          </Label>
        </g>
      ) : (
        <Label x={NAME_X} y={y + 69} size={FS} anchor="start" color={muted}>
          保存料金：<tspan fontWeight={700}>{t.costWord}</tspan>
        </Label>
      )}
      <Label x={NAME_X} y={y + 90} size={FS} anchor="start" color={muted}>
        取り出し：<tspan fontWeight={700}>{t.retrieve}</tspan>
        {t.fee && <tspan>・{t.fee}</tspan>}
      </Label>
    </g>
  )
}

/** 経過日数の目盛り（左の列） */
function DayColumn({ step, k }: { step: number; k: number }) {
  const y0 = rowY(0) + ROW_H / 2
  const y1 = rowY(LAST) + ROW_H / 2
  const yNow = rowY(step) + ROW_H / 2
  return (
    <g>
      <line x1={DAY_X} y1={y0} x2={DAY_X} y2={y1} stroke={C.line} strokeWidth={3} />
      <motion.line
        x1={DAY_X}
        y1={y0}
        x2={DAY_X}
        initial={false}
        animate={{ y2: yNow }}
        transition={{ duration: 0.9 * k, ease: 'easeInOut' }}
        stroke={C.accent}
        strokeWidth={5}
        strokeLinecap="round"
      />
      {TIERS.map((t, i) => {
        const cy = rowY(i) + ROW_H / 2
        const now = i === step
        const passed = i < step
        return (
          <g key={t.day}>
            {/* 「180日」（15・太字）の左右が丸みの線から 4 以上離れる幅 */}
            <rect
              x={DAY_X - 31}
              y={cy - 15}
              width={62}
              height={30}
              rx={15}
              fill={now ? C.accent : passed ? C.accentSoft : C.bg}
              stroke={now || passed ? C.accent : C.line}
              strokeWidth={now ? 2.5 : 1.5}
            />
            <Label x={DAY_X} y={cy + 5} size={15} weight={700} color={now ? C.bg : C.fg}>
              {t.day}
            </Label>
          </g>
        )
      })}
    </g>
  )
}

/** 段と段のあいだのルールの矢印（そのコマで動いたものを強調） */
function RuleArrow({ i, step, k }: { i: number; step: number; k: number }) {
  // i 番目の段へ入る矢印（i ≥ 1）
  if (step < i) return null
  const t = TIERS[i]
  const yTop = rowY(i - 1) + ROW_H + 2
  const yBot = rowY(i) - 3
  const now = step === i
  const del = i === LAST
  const color = now ? (del ? C.warn : C.accent) : C.line
  const marker = now ? (del ? 'arrow-warn' : 'arrow-accent') : 'arrow'
  return (
    <motion.g key={`rule-${i}-${step}`} initial={{ opacity: now && k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
      <line x1={SLOT_X} y1={yTop} x2={SLOT_X} y2={yBot} stroke={color} strokeWidth={now ? 3 : 1.8} markerEnd={`url(#${marker})`} />
      <Label x={SLOT_X - 14} y={(yTop + yBot) / 2 + 5} size={FS} weight={700} anchor="end" color={now ? color : C.muted}>
        {t.rule}
      </Label>
    </motion.g>
  )
}

/** 移っていくファイル（log-2026-04.gz） */
function MovingFile({ step, k }: { step: number; k: number }) {
  const deleted = step === LAST
  const dur = 0.9 * k
  return (
    <motion.g initial={false} animate={{ y: rowY(step) }} transition={{ duration: dur, ease: 'easeInOut' }}>
      <motion.g initial={false} animate={{ opacity: deleted ? 0.45 : 1 }} transition={{ duration: 0.3 * k, delay: deleted ? dur : 0 }}>
        <FileIcon x={SLOT_X - 12} y={10} stroke={deleted ? C.warn : C.accent} fill={C.bg} />
        <Label x={SLOT_X} y={60} size={FS} weight={700} mono>
          log-2026-04.gz
        </Label>
      </motion.g>
      {deleted && (
        <motion.g key="deleted" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: dur }}>
          {/* 取り消し線（削除の意味で、わざと文字に重ねる）。字の幅が広い端末でも両端が字の外に出る長さ */}
          <line x1={SLOT_X - 70} y1={55} x2={SLOT_X + 70} y2={55} stroke={C.warn} strokeWidth={2.4} />
          <circle cx={SLOT_X + 22} cy={16} r={11} fill={C.warnSoft} stroke={C.warn} strokeWidth={2} />
          <path d={`M${SLOT_X + 17} 11l10 10M${SLOT_X + 27} 11l-10 10`} stroke={C.warn} strokeWidth={2.4} strokeLinecap="round" />
        </motion.g>
      )}
    </motion.g>
  )
}

/** すでに通りすぎた段に残す、ファイルのあと（点線） */
function Ghost({ i }: { i: number }) {
  const y = rowY(i)
  return (
    <g>
      <FileIcon x={SLOT_X - 12} y={y + 10} stroke={C.line} fill="none" dashed />
      <Label x={SLOT_X} y={y + 60} size={FS} color={C.muted}>
        移動済み
      </Label>
    </g>
  )
}

function Note({ step, k }: { step: number; k: number }) {
  if (step !== LAST)
    return (
      <g>
        <Label x={12} y={NOTE_Y + 24} size={FS} anchor="start" color={C.muted}>
          ■ の数＝保存料金の目安（多いほど高い）。
        </Label>
        <Label x={12} y={NOTE_Y + 47} size={FS} anchor="start" color={C.muted}>
          下の段ほど保存料金は安いが、取り出しに時間や料金がかかる。
        </Label>
      </g>
    )
  return (
    <motion.g key="note" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 1.1 * k }}>
      <rect x={8} y={NOTE_Y} width={W - 16} height={NOTE_H} rx={10} fill={C.infoSoft} stroke={C.info} strokeWidth={2} />
      <text x={22} y={NOTE_Y + 26} fontSize={FS} fontWeight={700} fill={C.fg}>
        アクセスの傾向が分からないときは
        <tspan dx={6} fill={C.info}>
          S3 Intelligent-Tiering
        </tspan>
      </text>
      <Label x={22} y={NOTE_Y + 49} size={FS} anchor="start">
        読まれないデータを自動で安い層へ移し、読まれたら戻す。
      </Label>
      <Label x={22} y={NOTE_Y + 71} size={FS} anchor="start">
        （オブジェクトごとに、監視と自動化の小さな月額料金がかかる）
      </Label>
    </motion.g>
  )
}

export default function S3Lifecycle({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(LAST, step))
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="S3 のライフサイクルルール：ログのファイルを、作ってすぐは S3 Standard（S3 標準）、30日で S3 Standard-IA（S3 標準 - 低頻度アクセス）、90日で S3 Glacier Flexible Retrieval、180日で S3 Glacier Deep Archive へ自動で移し、7年で自動で削除する。下の段ほど保存料金は安いが、取り出しに時間や料金がかかる"
      >
        <Label x={10} y={24} size={16} weight={700} anchor="start">
          ライフサイクルルールの例：ログのファイル
        </Label>
        <Label x={W - 10} y={24} size={16} weight={700} anchor="end" color={C.accent}>
          経過：{TIERS[s].day}
        </Label>
        <Label x={DAY_X} y={52} size={FS} color={C.muted}>
          経過日数
        </Label>
        <Label x={NAME_X} y={52} size={FS} anchor="start" color={C.muted}>
          ストレージクラス・保存料金・取り出し
        </Label>
        <Label x={SLOT_X} y={52} size={FS} color={C.muted}>
          ファイル
        </Label>

        <DayColumn step={s} k={k} />
        {TIERS.map((t, i) => (
          <Row key={t.day} i={i} step={s} k={k} />
        ))}
        {TIERS.map((t, i) => (i >= 1 ? <RuleArrow key={t.day} i={i} step={s} k={k} /> : null))}
        {TIERS.map((t, i) => (i < s ? <Ghost key={t.day} i={i} /> : null))}
        <MovingFile step={s} k={k} />
        <Note step={s} k={k} />
      </Svg>
    </div>
  )
}
