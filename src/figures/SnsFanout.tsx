import { AnimatePresence, motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * Amazon SNS のファンアウト（4コマ）。上から下への流れ図：
 * 注文アプリ → Amazon SNS のトピック（拡声器）→ 3つの SQS キュー → 在庫・発送・メール通知の処理
 * 0 1件の注文で3つの処理を動かしたい → 1 トピックに1回だけ発行
 * → 2 購読している3つのキューに同じメッセージが届く（1→3） → 3 それぞれ自分のペース。1つが止まってもほかは動く
 * 止まった処理は×と「停止」の文字（色だけに頼らない）。文字は 14 以上（主要な名前は 15）
 */
const W = 560
const CX = W / 2

const APP = { x: 190, y: 14, w: 180, h: 52 }
const TOPIC = { x: 150, y: 120, w: 260, h: 64 }
const FORK_Y = 222
/** 3つの列（キューと処理） */
const COL_W = 176
const COLS = [10, 192, 374] as const
const colCx = (c: number) => COLS[c] + COL_W / 2
const QY = 262
const QH = 64
const PY = 368
const PH = 78
const NOTE_Y = 478
const H = NOTE_Y + 14

const MSG_W = 44
const MSG_H = 22
const PUB_AT = { x: APP.x + APP.w + 38, y: APP.y + APP.h / 2 }
const TOPIC_SLOT = { x: TOPIC.x + TOPIC.w - 36, y: TOPIC.y + TOPIC.h / 2 }

const PROCS = [
  { title: '在庫の処理', sub: '在庫を減らす' },
  { title: '発送の処理', sub: '発送を手配する' },
  { title: 'メール通知', sub: '確認メールを送る' },
] as const

const NOTES = [
  '1件の注文で、3つの処理を同時に動かしたい',
  '注文アプリは SNS に1回送るだけ（3か所に送らなくてよい）',
  'トピックを購読しているキューの数だけ届ける（1 → 3）',
  '1つが止まっても、ほかは止まらない（止まった分はキューで待つ）',
]

/** コマ3の各列のようす */
const LATE = [
  { queue: [] as number[], status: '注文1〜3 処理済み', stopped: false },
  { queue: [1, 2, 3], status: '停止', stopped: true },
  { queue: [3], status: '注文2 を処理中', stopped: false },
]

/** 縦の矢印 */
function VArrow({ x, y1, y2, tone, dashed = false }: { x: number; y1: number; y2: number; tone: 'line' | 'accent' | 'warn'; dashed?: boolean }) {
  const color = tone === 'line' ? C.line : C[tone]
  return (
    <line
      x1={x}
      y1={y1}
      x2={x}
      y2={y2}
      stroke={color}
      strokeWidth={tone === 'line' ? 1.8 : 2.6}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd={`url(#${tone === 'line' ? 'arrow' : `arrow-${tone}`})`}
    />
  )
}

/** メッセージの札（「注文N」）。新しく出る札はトピックから出てくる */
function Msg({ n, x, y, k, from }: { n: number; x: number; y: number; k: number; from: { x: number; y: number } }) {
  return (
    <motion.g
      initial={{ x: from.x - MSG_W / 2, y: from.y - MSG_H / 2, opacity: 0 }}
      animate={{ x: x - MSG_W / 2, y: y - MSG_H / 2, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 * k } }}
      transition={{ duration: 0.8 * k, ease: 'easeInOut' }}
    >
      <rect width={MSG_W} height={MSG_H} rx={5} fill={C.accent} />
      <text x={MSG_W / 2} y={MSG_H / 2 + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.bg}>
        注文{n}
      </text>
    </motion.g>
  )
}

/** 拡声器の絵（トピック） */
function Megaphone({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M${x - 16} ${y - 6}h9l16 -11v34l-16 -11h-9z`} fill={C.bg} />
      <path d={`M${x - 11} ${y + 6}l3 10h6l-2 -10`} />
      <path d={`M${x + 15} ${y - 6}q5 6 0 12`} />
      <path d={`M${x + 20} ${y - 12}q10 12 0 24`} />
    </g>
  )
}

/** SQS キュー（横向きの筒） */
function Queue({ c, active, dim, count }: { c: number; active: boolean; dim: boolean; count?: string }) {
  const x = COLS[c] + 4
  const w = COL_W - 8
  const stroke = active ? C.accent : C.line
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.35 : 1 }} transition={{ duration: 0.3 }}>
      <rect x={x} y={QY} width={w} height={QH} rx={12} fill={C.panel} stroke={stroke} strokeWidth={active ? 2.6 : 1.6} />
      <ellipse cx={x + w - 10} cy={QY + QH / 2} rx={7} ry={QH / 2 - 3} fill="none" stroke={stroke} strokeWidth={1.4} />
      <Label x={x + 12} y={QY + 21} size={14} weight={700} anchor="start">
        SQS キュー
      </Label>
      {count && (
        <Label x={x + w - 24} y={QY + 21} size={14} weight={700} anchor="end" color={C.warn}>
          {count}
        </Label>
      )}
    </motion.g>
  )
}

/** 処理の箱 */
function Proc({ c, state, status }: { c: number; state: 'dim' | 'wish' | 'idle' | 'busy' | 'stopped'; status?: string }) {
  const x = COLS[c] + 4
  const w = COL_W - 8
  const p = PROCS[c]
  const stopped = state === 'stopped'
  const strong = state === 'busy' || state === 'wish'
  const stroke = stopped ? C.warn : strong ? C.accent : C.line
  const fill = stopped ? C.warnSoft : strong ? C.accentSoft : C.panel
  return (
    <motion.g initial={false} animate={{ opacity: state === 'dim' ? 0.35 : 1 }} transition={{ duration: 0.3 }}>
      <rect x={x} y={PY} width={w} height={PH} rx={8} fill={fill} stroke={stroke} strokeWidth={stopped || strong ? 2.6 : 1.5} strokeDasharray={stopped ? '6 4' : undefined} />
      <Label x={x + 12} y={PY + 25} size={15} weight={700} anchor="start">
        {p.title}
      </Label>
      <Label x={x + 12} y={PY + 46} size={14} anchor="start" color={C.muted}>
        {p.sub}
      </Label>
      {status && (
        <Label x={x + 12} y={PY + 67} size={14} weight={700} anchor="start" color={stopped ? C.warn : C.fg}>
          {status}
        </Label>
      )}
      {stopped && (
        <g>
          <circle cx={x + w - 22} cy={PY + 22} r={12} fill={C.bg} stroke={C.warn} strokeWidth={2.4} />
          <path d={`M${x + w - 27.5} ${PY + 16.5}l11 11M${x + w - 16.5} ${PY + 16.5}l-11 11`} stroke={C.warn} strokeWidth={2.6} strokeLinecap="round" />
        </g>
      )}
    </motion.g>
  )
}

export default function SnsFanout({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(NOTES.length - 1, step))

  // メッセージの札の位置
  const queueSlots = (c: number, list: number[]) =>
    list.map((n, i) => ({ key: `q${c}-${n}`, n, x: colCx(c) - 10 + (i - (list.length - 1) / 2) * (MSG_W + 4), y: QY + 45 }))
  const msgs =
    s === 0
      ? [{ key: 'pub-1', n: 1, ...PUB_AT }]
      : s === 1
        ? [{ key: 'pub-1', n: 1, ...TOPIC_SLOT }]
        : s === 2
          ? [0, 1, 2].flatMap((c) => queueSlots(c, [1]))
          : [0, 1, 2].flatMap((c) => queueSlots(c, LATE[c].queue))

  const fanActive = s === 2
  const fanTone = s === 0 ? 'line' : fanActive ? 'accent' : 'line'
  const fanColor = fanActive ? C.accent : C.line
  const fanWidth = fanActive ? 2.6 : 1.8

  return (
    // 横にスクロールしない大きさ（幅 560）なので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="注文アプリが Amazon SNS のトピックに1回だけ発行すると、購読している3つの SQS キューに同じメッセージが届き、在庫・発送・メール通知の処理がそれぞれ自分のペースで進むファンアウトのようす"
      >
        {/* ---------- 注文アプリ ---------- */}
        <rect x={APP.x} y={APP.y} width={APP.w} height={APP.h} rx={8} fill={s <= 1 ? C.accentSoft : C.panel} stroke={s <= 1 ? C.accent : C.line} strokeWidth={s <= 1 ? 2.6 : 1.5} />
        <Label x={CX} y={APP.y + 23} size={15} weight={700}>
          注文アプリ
        </Label>
        <Label x={CX} y={APP.y + 42} size={14} color={C.muted}>
          注文を受け付ける
        </Label>

        {/* ---------- 0：つなぎ方が決まっていない ---------- */}
        {s === 0 && (
          <g>
            <line x1={CX} y1={APP.y + APP.h + 2} x2={CX} y2={FORK_Y} stroke={C.line} strokeWidth={1.8} strokeDasharray="6 5" />
            <line x1={colCx(0)} y1={FORK_Y} x2={colCx(2)} y2={FORK_Y} stroke={C.line} strokeWidth={1.8} strokeDasharray="6 5" />
            {[0, 1, 2].map((c) => (
              <VArrow key={c} x={colCx(c)} y1={FORK_Y} y2={PY - 3} tone="line" dashed />
            ))}
            <rect x={TOPIC.x} y={TOPIC.y} width={TOPIC.w} height={TOPIC.h} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.6} strokeDasharray="6 5" />
            <Label x={CX} y={TOPIC.y + 27} size={14} weight={700}>
              1件の注文で3つを動かすには？
            </Label>
            <Label x={CX} y={TOPIC.y + 47} size={14} color={C.muted}>
              （同時に・互いを待たずに）
            </Label>
          </g>
        )}

        {/* ---------- 1〜：SNS トピック ---------- */}
        {s >= 1 && (
          <g>
            <VArrow x={CX} y1={APP.y + APP.h + 2} y2={TOPIC.y - 3} tone={s === 1 ? 'accent' : 'line'} />
            <Label x={CX + 14} y={APP.y + APP.h + 25} size={14} weight={s === 1 ? 700 : 400} anchor="start" color={s === 1 ? C.fg : C.muted}>
              発行（パブリッシュ）
            </Label>
            <Label x={CX + 14} y={APP.y + APP.h + 44} size={14} weight={s === 1 ? 700 : 400} anchor="start" color={s === 1 ? C.accent : C.muted}>
              1回だけ
            </Label>

            <motion.g key="topic" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
              <rect
                x={TOPIC.x}
                y={TOPIC.y}
                width={TOPIC.w}
                height={TOPIC.h}
                rx={10}
                fill={s === 1 ? C.accentSoft : C.panel}
                stroke={s === 1 || s === 2 ? C.accent : C.line}
                strokeWidth={s === 1 || s === 2 ? 2.6 : 1.5}
              />
              <Megaphone x={TOPIC.x + 34} y={TOPIC.y + TOPIC.h / 2} color={s <= 2 ? C.accent : C.muted} />
              <Label x={TOPIC.x + 72} y={TOPIC.y + 28} size={15} weight={700} anchor="start">
                Amazon SNS
              </Label>
              <Label x={TOPIC.x + 72} y={TOPIC.y + 48} size={14} anchor="start">
                トピック
              </Label>
            </motion.g>

            {/* トピック → 3つのキュー（購読） */}
            <line x1={CX} y1={TOPIC.y + TOPIC.h} x2={CX} y2={FORK_Y} stroke={fanColor} strokeWidth={fanWidth} />
            <line x1={colCx(0)} y1={FORK_Y} x2={colCx(2)} y2={FORK_Y} stroke={fanColor} strokeWidth={fanWidth} />
            {[0, 1, 2].map((c) => (
              <VArrow key={c} x={colCx(c)} y1={FORK_Y} y2={QY - 3} tone={fanTone} />
            ))}
            <Label x={CX + 14} y={TOPIC.y + TOPIC.h + 24} size={14} weight={fanActive ? 700 : 400} anchor="start" color={fanActive ? C.fg : C.muted}>
              購読（サブスクライブ）
            </Label>
            {s >= 2 && (
              <g>
                <Label x={(colCx(0) + colCx(1)) / 2} y={FORK_Y + 25} size={14} weight={fanActive ? 700 : 400} color={fanActive ? C.accent : C.muted}>
                  ファンアウト
                </Label>
                <Label x={(colCx(1) + colCx(2)) / 2} y={FORK_Y + 25} size={14} weight={fanActive ? 700 : 400} color={fanActive ? C.fg : C.muted}>
                  同じメッセージ
                </Label>
              </g>
            )}

            {/* キュー */}
            {[0, 1, 2].map((c) => (
              <Queue key={c} c={c} active={s === 2 || (s === 3 && LATE[c].queue.length > 0)} dim={s === 1} count={s === 3 && LATE[c].stopped ? `${LATE[c].queue.length}件待ち` : undefined} />
            ))}

            {/* キュー → 処理 */}
            {[0, 1, 2].map((c) => (
              <VArrow
                key={c}
                x={colCx(c)}
                y1={QY + QH + 2}
                y2={PY - 3}
                tone={s === 3 && !LATE[c].stopped ? 'accent' : 'line'}
                dashed={s === 3 && LATE[c].stopped}
              />
            ))}
          </g>
        )}

        {/* ---------- 処理（在庫・発送・メール通知） ---------- */}
        {[0, 1, 2].map((c) => (
          <Proc
            key={c}
            c={c}
            state={s === 0 ? 'wish' : s === 3 ? (LATE[c].stopped ? 'stopped' : 'busy') : s === 1 ? 'dim' : 'idle'}
            status={s === 3 ? LATE[c].status : undefined}
          />
        ))}

        {/* ---------- メッセージ ---------- */}
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <Msg key={m.key} n={m.n} x={m.x} y={m.y} k={k} from={m.key === 'pub-1' ? PUB_AT : TOPIC_SLOT} />
          ))}
        </AnimatePresence>

        {/* ---------- まとめ ---------- */}
        <Label x={CX} y={NOTE_Y} size={14} weight={700}>
          {NOTES[s]}
        </Label>
      </Svg>
    </div>
  )
}
