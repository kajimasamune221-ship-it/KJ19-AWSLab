import { AnimatePresence, motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * Amazon SQS で疎結合にする（5コマ）。上から下への流れ図：
 * 利用者 → Web サーバー →（Amazon SQS のキュー）→ 処理サーバー（1〜3台）
 * 0 密結合：直接呼ぶ。処理サーバーが止まると注文も失敗する
 * 1 疎結合：キューに入れるだけで、すぐ応答
 * 2 処理サーバーが取り出して処理し、終わったら削除
 * 3 処理サーバーが止まっても、メッセージはキューで待つ（保持期間は最長 14 日）
 * 4 メッセージの数に合わせて Auto Scaling で台数を増やす
 *
 * キューは縦の筒。下が先頭（先に入ったもの）で、新しいメッセージは上から入る。
 * 止まったサーバーは×と「停止」の文字（色だけに頼らない）。文字は 14 以上（主要な名前は 15）
 */
const W = 560
const CX = W / 2

const USER = { x: 200, y: 12, w: 160, h: 40 }
const WEB = { x: 190, y: 96, w: 180, h: 54 }
/** キュー（縦の筒） */
const Q = { x: 240, y: 198, w: 80, bottom: 420 }
const CAP = 8 // 筒の上下のだ円の縦の半径
/** 「注文11」（14px 太字で約 46）が札の中で詰まらない幅 */
const MSG_W = 56
const MSG_H = 22
const SLOT = 28
const slotY = (i: number) => Q.bottom - 18 - i * SLOT

/** 処理サーバー（左・中央・右） */
const PW = 168
const PH = 60
const PY = 492
const PX = [20, 196, 372] as const
const procCx = (p: number) => PX[p] + PW / 2
/** 処理サーバーの中の、処理中のメッセージを置く場所 */
const procSlot = (p: number) => ({ x: PX[p] + PW - 32, y: PY + 21 })
/** キューから処理サーバーへの線の分かれ目（Auto Scaling グループの枠の内側） */
const FORK_Y = 466

/** Auto Scaling グループの点線枠。上辺は「取り出す（受信）」の文字の下、分岐より上 */
const ASG = { x: 10, y: 454, w: W - 20, h: 126 }
/** 密結合のコマ：矢印の中ほどに置く時計（待ち時間）の位置 */
const WAIT_Y = 335
const NOTE_Y = 606
const H = NOTE_Y + 14

type ProcState = 'idle' | 'busy' | 'done' | 'stopped'
interface Proc {
  p: number
  state: ProcState
  msg?: number
  status: string
  added?: boolean
}
interface Frame {
  /** キューの中のメッセージ（先頭＝下から） */
  queue: number[]
  procs: Proc[]
  note: string
}

const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i)

const FRAMES: Frame[] = [
  {
    queue: [],
    procs: [{ p: 1, state: 'stopped', status: '停止（応答なし）' }],
    note: '処理サーバーが止まる・遅れる → そのまま注文の失敗になる',
  },
  {
    queue: [1, 2, 3],
    procs: [{ p: 1, state: 'idle', status: '待機中' }],
    note: 'Web サーバーは処理の終わりを待たない → すぐ応答できる',
  },
  {
    queue: [2, 3],
    procs: [{ p: 1, state: 'done', msg: 1, status: '処理が済んだら削除' }],
    note: '処理が済んでから削除する → 途中で失敗しても注文は消えない',
  },
  {
    queue: range(2, 7),
    procs: [{ p: 1, state: 'stopped', status: '停止' }],
    note: '復旧したら、残っている 注文2 から続きを処理する',
  },
  {
    queue: range(5, 11),
    procs: [
      { p: 0, state: 'busy', msg: 2, status: '追加して処理中', added: true },
      { p: 1, state: 'busy', msg: 3, status: '処理中' },
      { p: 2, state: 'busy', msg: 4, status: '追加して処理中', added: true },
    ],
    note: 'メッセージが減ったら台数も減らす（むだな費用を抑える）',
  },
]
const LAST = FRAMES.length - 1

/** 縦の線の矢印 */
function VArrow({ x, y1, y2, tone, width = 2.2, dashed = false }: { x: number; y1: number; y2: number; tone: 'line' | 'accent' | 'warn' | 'ok'; width?: number; dashed?: boolean }) {
  const color = tone === 'line' ? C.line : C[tone]
  const marker = tone === 'line' ? 'arrow' : `arrow-${tone}`
  return <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={width} strokeDasharray={dashed ? '6 5' : undefined} markerEnd={`url(#${marker})`} />
}

/** 移動するメッセージ（「注文N」の札）。done は処理済み（点線と取り消し線） */
function Msg({ n, x, y, done, k }: { n: number; x: number; y: number; done: boolean; k: number }) {
  return (
    <motion.g
      initial={{ x: CX - MSG_W / 2, y: WEB.y + WEB.h - MSG_H / 2, opacity: 0 }}
      animate={{ x: x - MSG_W / 2, y: y - MSG_H / 2, opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.3 * k } }}
      transition={{ duration: 0.8 * k, ease: 'easeInOut' }}
    >
      <motion.rect
        width={MSG_W}
        height={MSG_H}
        rx={5}
        initial={false}
        animate={{ fill: done ? 'rgba(0,0,0,0)' : 'var(--fig-accent)' }}
        transition={{ duration: 0.3 * k, delay: done ? 0.8 * k : 0 }}
        stroke={done ? C.muted : C.accent}
        strokeWidth={1.6}
        strokeDasharray={done ? '4 3' : undefined}
      />
      <text x={MSG_W / 2} y={MSG_H / 2 + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={done ? C.muted : C.bg}>
        注文{n}
      </text>
      {done && (
        <motion.line
          x1={4}
          y1={MSG_H / 2}
          x2={MSG_W - 4}
          y2={MSG_H / 2}
          stroke={C.warn}
          strokeWidth={2.2}
          initial={{ opacity: k ? 0 : 1 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 * k, delay: 0.8 * k }}
        />
      )}
    </motion.g>
  )
}

/** 処理サーバーの箱 */
function ProcBox({ proc, k }: { proc: Proc; k: number }) {
  const x = PX[proc.p]
  const stopped = proc.state === 'stopped'
  const active = proc.state === 'busy' || proc.state === 'done'
  const stroke = stopped ? C.warn : active ? C.accent : C.line
  const fill = stopped ? C.warnSoft : active ? C.accentSoft : C.panel
  const slot = procSlot(proc.p)
  return (
    <motion.g key={`${proc.p}-${proc.added ? 'add' : 'base'}`} initial={{ opacity: proc.added && k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
      <rect x={x} y={PY} width={PW} height={PH} rx={8} fill={fill} stroke={stroke} strokeWidth={active || stopped ? 2.6 : 1.5} strokeDasharray={stopped ? '6 4' : undefined} />
      <Label x={x + 12} y={PY + 26} size={14} weight={700} anchor="start">
        処理サーバー
      </Label>
      <Label x={x + 12} y={PY + 49} size={14} weight={stopped ? 700 : 400} anchor="start" color={stopped ? C.warn : active ? C.fg : C.muted}>
        {proc.status}
      </Label>
      {stopped && (
        <g>
          <circle cx={slot.x} cy={slot.y} r={13} fill={C.bg} stroke={C.warn} strokeWidth={2.4} />
          <path d={`M${slot.x - 6} ${slot.y - 6}l12 12M${slot.x + 6} ${slot.y - 6}l-12 12`} stroke={C.warn} strokeWidth={2.8} strokeLinecap="round" />
        </g>
      )}
      {proc.state === 'idle' && (
        <rect x={slot.x - MSG_W / 2} y={slot.y - MSG_H / 2} width={MSG_W} height={MSG_H} rx={5} fill="none" stroke={C.line} strokeDasharray="4 3" />
      )}
    </motion.g>
  )
}

/** Amazon SQS のキュー（縦の筒） */
function Tube({ k, highlight }: { k: number; highlight: boolean }) {
  const { x, y, w, bottom } = Q
  const r = w / 2
  const stroke = highlight ? C.accent : C.line
  return (
    <motion.g key="tube" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
      <path d={`M${x} ${y}V${bottom}a${r} ${CAP} 0 0 0 ${w} 0V${y}`} fill={C.panel} stroke={stroke} strokeWidth={highlight ? 2.6 : 1.8} />
      <ellipse cx={x + r} cy={y} rx={r} ry={CAP} fill={C.bg} stroke={stroke} strokeWidth={highlight ? 2.6 : 1.8} />
    </motion.g>
  )
}

export default function SqsDecouple({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(LAST, step))
  const f = FRAMES[s]
  const tight = s === 0
  const hasQueue = s >= 1

  // メッセージの位置（キューの中・処理サーバーの中）
  const msgs: { n: number; x: number; y: number; done: boolean }[] = [
    ...f.queue.map((n, i) => ({ n, x: CX, y: slotY(i), done: false })),
    ...f.procs.filter((p) => p.msg !== undefined).map((p) => ({ n: p.msg!, ...procSlot(p.p), done: p.state === 'done' })),
  ]

  const respondOk = !tight
  const multi = f.procs.length > 1
  const pullActive = s === 2 || s === 4
  const queueTone = s === 3 ? 'warn' : 'accent'

  return (
    // 横にスクロールしない大きさ（幅 560）なので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Web サーバーと処理サーバーのあいだに Amazon SQS のキューを置いて疎結合にし、処理サーバーが止まってもメッセージがキューで待ち、たまった数に合わせて Auto Scaling で台数を増減するようす"
      >
        {/* ---------- 左上：密結合／疎結合 ---------- */}
        <rect x={16} y={14} width={78} height={30} rx={15} fill={tight ? C.warnSoft : C.accentSoft} stroke={tight ? C.warn : C.accent} strokeWidth={2} />
        <Label x={55} y={34} size={15} weight={700}>
          {tight ? '密結合' : '疎結合'}
        </Label>
        <Label x={16} y={64} size={14} anchor="start" color={C.muted}>
          {tight ? '直接つなぐ' : 'あいだにキュー'}
        </Label>

        {/* ---------- 利用者 ---------- */}
        <rect x={USER.x} y={USER.y} width={USER.w} height={USER.h} rx={USER.h / 2} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
        <Label x={CX} y={USER.y + 26} size={15} weight={700}>
          利用者
        </Label>
        {/* 注文（下向き）と応答（上向き） */}
        <VArrow x={CX - 18} y1={USER.y + USER.h + 2} y2={WEB.y - 2} tone="line" />
        <Label x={CX - 28} y={80} size={14} anchor="end">
          注文
        </Label>
        <line
          x1={CX + 18}
          y1={WEB.y - 2}
          x2={CX + 18}
          y2={USER.y + USER.h + 2}
          stroke={respondOk ? C.ok : C.warn}
          strokeWidth={2.6}
          markerEnd={`url(#${respondOk ? 'arrow-ok' : 'arrow-warn'})`}
        />
        <Label x={CX + 28} y={80} size={14} weight={700} anchor="start" color={respondOk ? C.ok : C.warn}>
          {respondOk ? 'すぐ応答：受付完了' : 'エラー：注文失敗'}
        </Label>

        {/* ---------- Web サーバー ---------- */}
        <rect x={WEB.x} y={WEB.y} width={WEB.w} height={WEB.h} rx={8} fill={s <= 1 ? C.accentSoft : C.panel} stroke={s <= 1 ? C.accent : C.line} strokeWidth={s <= 1 ? 2.6 : 1.5} />
        <Label x={CX} y={WEB.y + 24} size={15} weight={700}>
          Web サーバー
        </Label>
        <Label x={CX} y={WEB.y + 43} size={14} color={C.muted}>
          注文を受け付ける
        </Label>

        {/* ---------- 密結合：直接呼ぶ ---------- */}
        {tight && (
          <g>
            <VArrow x={CX} y1={WEB.y + WEB.h + 2} y2={PY - 3} tone="warn" width={2.6} />
            <Label x={CX + 14} y={232} size={15} weight={700} anchor="start">
              直接呼ぶ（同期）
            </Label>
            <Label x={CX + 14} y={253} size={14} anchor="start" color={C.muted}>
              処理が終わるまで待つ
            </Label>
            <Label x={CX - 14} y={243} size={14} anchor="end" color={C.muted}>
              （キューなし）
            </Label>
            {/* 待ち時間：矢印の中ほどの時計 */}
            <circle cx={CX} cy={WAIT_Y} r={13} fill={C.bg} stroke={C.warn} strokeWidth={2.2} />
            <path d={`M${CX} ${WAIT_Y - 7}V${WAIT_Y}h5`} fill="none" stroke={C.warn} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            <Label x={CX + 22} y={WAIT_Y + 5} size={14} weight={700} anchor="start">
              待っている…
            </Label>
            <Label x={CX + 14} y={436} size={14} weight={700} anchor="start" color={C.warn}>
              応答が返ってこない
            </Label>
          </g>
        )}

        {/* ---------- 疎結合：キュー ---------- */}
        {hasQueue && (
          <g>
            <VArrow x={CX} y1={WEB.y + WEB.h + 2} y2={Q.y - CAP - 3} tone={s === 1 || s === 3 ? 'accent' : 'line'} width={s === 1 || s === 3 ? 2.6 : 2} />
            <Label x={CX + 14} y={178} size={14} weight={s === 1 ? 700 : 400} anchor="start" color={s === 1 ? C.fg : C.muted}>
              キューに入れる（非同期）
            </Label>
            <Tube k={k} highlight={s === 1 || s === 3 || s === 4} />
            <Label x={Q.x - 14} y={286} size={15} weight={700} anchor="end">
              Amazon SQS
            </Label>
            <Label x={Q.x - 14} y={306} size={14} anchor="end">
              キュー
            </Label>
            <Label x={Q.x - 14} y={325} size={14} anchor="end" color={C.muted}>
              （メッセージを預かる）
            </Label>

            {/* キューから処理サーバーへ（受信） */}
            {multi ? (
              <g>
                <line x1={CX} y1={Q.bottom + CAP + 2} x2={CX} y2={FORK_Y} stroke={C.accent} strokeWidth={2.6} />
                <line x1={procCx(0)} y1={FORK_Y} x2={procCx(2)} y2={FORK_Y} stroke={C.accent} strokeWidth={2.6} />
                {[0, 1, 2].map((p) => (
                  <VArrow key={p} x={procCx(p)} y1={FORK_Y} y2={PY - 3} tone="accent" width={2.6} />
                ))}
              </g>
            ) : (
              <VArrow x={CX} y1={Q.bottom + CAP + 2} y2={PY - 3} tone={pullActive ? 'accent' : 'line'} width={pullActive ? 2.6 : 2} dashed={s === 3} />
            )}
            <Label x={CX + 14} y={Q.bottom + CAP + 16} size={14} weight={pullActive ? 700 : 400} anchor="start" color={pullActive ? C.fg : C.muted}>
              取り出す（受信）
            </Label>
          </g>
        )}

        {/* ---------- キューの右の説明 ---------- */}
        {s === 3 && (
          <motion.g key="wait" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.6 * k }}>
            <Label x={Q.x + Q.w + 16} y={280} size={15} weight={700} anchor="start" color={queueTone === 'warn' ? C.fg : C.accent}>
              消えずに待つ
            </Label>
            <Label x={Q.x + Q.w + 16} y={302} size={14} anchor="start">
              保持期間：最長 14 日
            </Label>
          </motion.g>
        )}
        {s === 4 && (
          <motion.g key="count" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.6 * k }}>
            <Label x={Q.x + Q.w + 16} y={262} size={15} weight={700} anchor="start" color={C.accent}>
              メッセージ数：{f.queue.length}件
            </Label>
            <Label x={Q.x + Q.w + 16} y={286} size={14} anchor="start">
              多い → 台数を増やす
            </Label>
            <Label x={Q.x + Q.w + 16} y={308} size={14} anchor="start">
              少ない → 台数を減らす
            </Label>
          </motion.g>
        )}

        {/* ---------- Auto Scaling グループ ---------- */}
        {s === 4 && (
          <motion.g key="asg" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
            <rect x={ASG.x} y={ASG.y} width={ASG.w} height={ASG.h} rx={12} fill="none" stroke={C.accent} strokeWidth={2.2} strokeDasharray="7 5" />
            <Label x={ASG.x + 12} y={ASG.y + ASG.h - 12} size={14} weight={700} anchor="start" color={C.accent}>
              Auto Scaling グループ（1〜3台）
            </Label>
          </motion.g>
        )}

        {/* ---------- 処理サーバー ---------- */}
        {f.procs.map((p) => (
          <ProcBox key={`${p.p}-${p.added ? 'add' : 'base'}`} proc={p} k={k} />
        ))}

        {/* ---------- メッセージ ---------- */}
        <AnimatePresence initial={false}>
          {msgs.map((m) => (
            <Msg key={m.n} n={m.n} x={m.x} y={m.y} done={m.done} k={k} />
          ))}
        </AnimatePresence>

        {/* ---------- まとめ ---------- */}
        <Label x={CX} y={NOTE_Y} size={14} weight={700} color={tight ? C.warn : C.fg}>
          {f.note}
        </Label>
      </Svg>
    </div>
  )
}
