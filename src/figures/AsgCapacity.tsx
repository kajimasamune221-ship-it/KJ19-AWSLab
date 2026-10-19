import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * Auto Scaling の最小・希望・最大（6コマ）。上から下へ 3 段：
 * 上段：負荷（CPU 使用率）のグラフ。目標 50% の点線と、今のコマの時刻のカーソル線
 * 中段：台数のメーター（0〜8 の目盛り。最小 2・最大 6 の太線と、希望する容量の ▼）
 * 下段：EC2 インスタンスの四角を 1 行に（最大 6 台。番号・新・故障・終了は文字で示す）
 * 0 3 つの台数（最小 2・希望 2・最大 6）。メーターだけを強調
 * 1 夜：希望は 2 のまま。1 台が故障 → 新しい台に置き換え
 * 2 朝：目標を超えた → 希望が 4 に（スケールアウト）
 * 3 昼：希望は最大の 6 で止まる（これ以上は増えない）
 * 4 夕方：希望が 2 まで下がる（スケールイン。最小より少なくはならない）
 * 5 まとめ：最小 ≦ 希望 ≦ 最大
 *
 * 数の区別は色だけでなく線の位置と文字で示す。スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
const PX = 56
const PR = 540
const PW = PR - PX

/* ---------- 上段：グラフ ---------- */
const G_TITLE_Y = 16
const G_TOP = 44
const G_H = 150
const G_B = G_TOP + G_H
const X_LABEL_Y = G_B + 20
const TARGET = 50
/** CPU 使用率（%）。夜は低く、昼に山、夕方から下がる */
const cpu = (t: number) => 15 + 70 * Math.exp(-(((t - 0.5) / 0.17) ** 2))
const gx = (t: number) => PX + t * PW
const gy = (v: number) => G_B - (v / 100) * G_H
/** 曲線が目標を初めて超える時刻 */
const T_CROSS = (() => {
  for (let t = 0; t < 0.5; t += 0.001) if (cpu(t) >= TARGET) return t
  return 0.5
})()
const N = 160
const CURVE = 'M' + Array.from({ length: N + 1 }, (_, i) => `${gx(i / N).toFixed(1)} ${gy(cpu(i / N)).toFixed(1)}`).join('L')
/** 目標を超えた部分（曲線と目標の線にはさまれた所） */
const OVER = (() => {
  const pts: string[] = []
  for (let i = 0; i <= N; i++) {
    const t = i / N
    if (cpu(t) >= TARGET) pts.push(`${gx(t).toFixed(1)} ${gy(cpu(t)).toFixed(1)}`)
  }
  const first = pts[0].split(' ')[0]
  const last = pts[pts.length - 1].split(' ')[0]
  return `M${first} ${gy(TARGET).toFixed(1)}L${pts.join('L')}L${last} ${gy(TARGET).toFixed(1)}Z`
})()
const TIMES: [number, string][] = [
  [0, '夜'],
  [0.25, '朝'],
  [0.5, '昼'],
  [0.75, '夕方'],
  [1, '夜'],
]

/* ---------- 中段：メーター ---------- */
const M_TITLE_Y = 248
const B_TOP = 286
const B_H = 28
const B_B = B_TOP + B_H
const MAX_SCALE = 8
const mx = (n: number) => PX + (n / MAX_SCALE) * PW
const MIN = 2
const MAX = 6
const TICK_Y = B_B + 19
const LIMIT_LABEL_Y = B_B + 40
const BUBBLE_Y = B_B + 48
const BUBBLE_H = 24

/* ---------- 下段：EC2 ---------- */
const R_TITLE_Y = 414
const E_Y = 426
const E_W = 74
const E_H = 56
const E_GAP = 8
const ex = (i: number) => PX + i * (E_W + E_GAP)
const CAP1_Y = 512
const CAP2_Y = 532
const H = CAP2_Y + 12

type InstState = 'run' | 'new' | 'fail' | 'gone'
interface Inst {
  id: number
  state: InstState
}
interface Frame {
  /** カーソルの時刻（null は出さない） */
  t: number | null
  desired: number
  insts: Inst[]
  /** 希望の ▼ のそばの文字 */
  desiredText: string
  rowTitle: string
  bubbleMin?: string
  bubbleMax?: string
  cap1: string
  cap2: string
}

const run = (...ids: number[]): Inst[] => ids.map((id) => ({ id, state: 'run' }))

const FRAMES: Frame[] = [
  {
    t: null,
    desired: 2,
    insts: run(1, 2),
    desiredText: '希望：2（いま動かす台数）',
    rowTitle: 'EC2 インスタンス：いま 2 台',
    bubbleMin: '減るのはここまで',
    bubbleMax: '増えるのはここまで',
    cap1: '最小容量 2 台・希望する容量 2 台・最大容量 6 台',
    cap2: '希望する容量＝いま動かしたい台数。最小と最大はその下限と上限',
  },
  {
    t: 0.08,
    desired: 2,
    insts: [{ id: 1, state: 'fail' }, ...run(2), { id: 3, state: 'new' }],
    desiredText: '希望：2（変わらない）',
    rowTitle: 'EC2 インスタンス：1 台が故障 → 新しい台に置き換え（2 台を保つ）',
    cap1: '夜：負荷が低く、希望は 2 台のまま',
    cap2: '1 台が故障しても、自動で新しい台に置き換えて 2 台を保つ',
  },
  {
    t: 0.38,
    desired: 4,
    insts: [...run(2, 3), { id: 4, state: 'new' }, { id: 5, state: 'new' }],
    desiredText: '希望：4',
    rowTitle: 'EC2 インスタンス：いま 4 台（2 台増えた）',
    cap1: '朝：目標の 50% を超えた → 希望が 2 → 4 台（スケールアウト）',
    cap2: '負荷に合わせて、台数が自動で増える',
  },
  {
    t: 0.5,
    desired: 6,
    insts: [...run(2, 3, 4, 5), { id: 6, state: 'new' }, { id: 7, state: 'new' }],
    desiredText: '希望：6',
    rowTitle: 'EC2 インスタンス：いま 6 台（最大）',
    bubbleMax: 'これ以上は増えない',
    cap1: '昼：負荷が最大でも、希望は最大容量の 6 台で止まる',
    cap2: '最大容量は、費用の上限の役目もする',
  },
  {
    t: 0.78,
    desired: 2,
    insts: [...run(2, 3), { id: 4, state: 'gone' }, { id: 5, state: 'gone' }, { id: 6, state: 'gone' }, { id: 7, state: 'gone' }],
    desiredText: '希望：2',
    rowTitle: 'EC2 インスタンス：いま 2 台（4 台を終了）',
    bubbleMin: 'これ以上は減らない',
    cap1: '夕方：負荷が下がり、希望が 6 → 2 台（スケールイン）',
    cap2: '最小容量の 2 台より少なくはならない',
  },
  {
    t: null,
    desired: 4,
    insts: run(1, 2, 3, 4),
    desiredText: '希望：4',
    rowTitle: 'EC2 インスタンス：希望する容量の分だけ動く',
    cap1: '最小 ≦ 希望 ≦ 最大',
    cap2: '希望する容量が負荷に合わせて上下し、台数が自動で増減する（伸縮性）',
  },
]
const LAST = FRAMES.length - 1

/** 2 コマ目の中の段階：0 = 2 台 → 1 = 1 台が故障 → 2 = 新しい台が現れる（ミリ秒） */
const PH_REPLACE = [500, 1000]
const PH_NONE: number[] = []

/**
 * コマの中の段階（0 → times.length）を時間差で進める。
 * 動きを減らす設定（k=0）では最後の段階から始める
 */
function usePhase(step: number, times: number[], k: number) {
  const [st, setSt] = useState({ step, phase: k ? 0 : times.length })
  useEffect(() => {
    if (!k) {
      setSt({ step, phase: times.length })
      return
    }
    setSt({ step, phase: 0 })
    const timers = times.map((t, i) => window.setTimeout(() => setSt({ step, phase: i + 1 }), t))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [step, times, k])
  return st.step === step ? st.phase : 0
}

/** 吹き出し（上向きの小さな三角つき） */
function Bubble({ cx, y, text, tone }: { cx: number; y: number; text: string; tone: 'accent' | 'warn' }) {
  const w = text.length * 12.5 + 16
  const x = cx - w / 2
  return (
    <g>
      <path d={`M${cx - 6} ${y}L${cx} ${y - 7}L${cx + 6} ${y}Z`} fill={C[tone]} />
      <rect x={x} y={y} width={w} height={BUBBLE_H} rx={6} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={cx} y={y + 16.5} size={12.5} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** EC2 の四角。番号と状態の文字で区別する */
function Ec2({ inst, slot, k }: { inst: Inst; slot: number; k: number }) {
  const { state } = inst
  const stroke = state === 'new' ? C.ok : state === 'fail' ? C.warn : state === 'gone' ? C.muted : C.accent
  const fill = state === 'new' ? C.okSoft : state === 'fail' ? C.warnSoft : state === 'gone' ? 'none' : C.accentSoft
  const status = state === 'new' ? '新' : state === 'fail' ? '故障' : state === 'gone' ? '終了' : ''
  const statusColor = state === 'new' ? C.ok : state === 'fail' ? C.warn : C.muted
  return (
    <motion.g
      initial={{ x: ex(slot), opacity: k ? 0 : 1 }}
      animate={{ x: ex(slot), opacity: state === 'gone' ? 0.6 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 * k }}
    >
      <rect width={E_W} height={E_H} y={E_Y} rx={8} fill={fill} stroke={stroke} strokeWidth={state === 'run' ? 1.8 : 2.4} strokeDasharray={state === 'gone' ? '6 4' : undefined} />
      <Label x={E_W / 2} y={E_Y + 15} size={11} color={C.muted}>
        EC2
      </Label>
      <Label x={E_W / 2} y={E_Y + 34} size={16} weight={700} color={state === 'gone' ? C.muted : C.fg}>
        #{inst.id}
      </Label>
      {status && (
        <Label x={E_W / 2} y={E_Y + 50} size={12.5} weight={700} color={statusColor}>
          {status}
        </Label>
      )}
      {state === 'fail' && (
        <g>
          <circle cx={E_W - 11} cy={E_Y + 11} r={9} fill={C.bg} stroke={C.warn} strokeWidth={2} />
          <path d={`M${E_W - 15} ${E_Y + 7}l8 8M${E_W - 7} ${E_Y + 7}l-8 8`} stroke={C.warn} strokeWidth={2.4} strokeLinecap="round" />
        </g>
      )}
    </motion.g>
  )
}

export default function AsgCapacity({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(LAST, step))
  const f = FRAMES[s]
  const phase = usePhase(s, s === 1 ? PH_REPLACE : PH_NONE, k)
  const tr = { duration: 0.3 * k }

  // 2 コマ目は段階ごとに台を出す（2 台 → 故障 → 置き換え）
  const insts: Inst[] = s === 1 ? (phase === 0 ? run(1, 2) : phase === 1 ? [{ id: 1, state: 'fail' }, ...run(2)] : f.insts) : f.insts
  const rowTitle = s === 1 && phase < 2 ? (phase === 0 ? 'EC2 インスタンス：いま 2 台' : 'EC2 インスタンス：1 台が故障') : f.rowTitle

  const dimGraph = s === 0
  const dimRow = s === 0
  const meterHot = s === 0 || s === LAST
  const showOver = s === 2 || s === 3
  const minHot = s === 4
  const maxHot = s === 3
  const desiredX = mx(f.desired)

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Auto Scaling グループの最小容量・希望する容量・最大容量：上段は時刻ごとの CPU 使用率のグラフ、中段は 0〜8 のメーターに最小 2・最大 6 の線と希望する容量の印、下段は動いている EC2 インスタンス。負荷が目標の 50% を超えると希望が増えて台数が増え、下がると減る。最小より少なく、最大より多くはならない"
      >
        {/* ---------- 上段：負荷のグラフ ---------- */}
        <motion.g initial={false} animate={{ opacity: dimGraph ? 0.35 : 1 }} transition={tr}>
          <Label x={PX} y={G_TITLE_Y} size={14} weight={700} anchor="start">
            負荷（CPU 使用率）
          </Label>
          <rect x={PX} y={G_TOP} width={PW} height={G_H} fill={C.panel} stroke={C.line} strokeWidth={1} />
          {/* 目標の線 */}
          <line x1={PX} y1={gy(TARGET)} x2={PR} y2={gy(TARGET)} stroke={C.warn} strokeWidth={1.6} strokeDasharray="6 5" />
          <Label x={PX - 6} y={G_TOP + 5} size={12} anchor="end" color={C.muted}>
            100%
          </Label>
          <Label x={PR - 6} y={gy(TARGET) - 7} size={12.5} anchor="end" weight={700} color={C.warn}>
            目標 50%
          </Label>
          <Label x={PX - 6} y={G_B + 4} size={12} anchor="end" color={C.muted}>
            0%
          </Label>
          {/* 目標を超えた部分 */}
          <motion.path d={OVER} fill={C.warnSoft} initial={false} animate={{ opacity: showOver ? 0.8 : 0 }} transition={tr} />
          <path d={CURVE} fill="none" stroke={C.info} strokeWidth={2.6} strokeLinejoin="round" />
          {TIMES.map(([t, name]) => (
            <g key={`${t}-${name}`}>
              <line x1={gx(t)} y1={G_B} x2={gx(t)} y2={G_B + 5} stroke={C.line} strokeWidth={1.2} />
              <Label x={gx(t)} y={X_LABEL_Y} size={13}>
                {name}
              </Label>
            </g>
          ))}
          {/* 超えた所の印（3 コマ目から） */}
          <motion.g initial={false} animate={{ opacity: showOver ? 1 : 0 }} transition={tr}>
            <circle cx={gx(T_CROSS)} cy={gy(TARGET)} r={5.5} fill={C.bg} stroke={C.warn} strokeWidth={2.4} />
            <Label x={gx(T_CROSS) - 10} y={gy(TARGET) - 10} size={13} weight={700} anchor="end" color={C.warn}>
              超えた
            </Label>
          </motion.g>
          {/* 今のコマの時刻（カーソル） */}
          <motion.g
            initial={false}
            animate={{ x: gx(f.t ?? 0.5) - gx(0.5), opacity: f.t === null ? 0 : 1 }}
            transition={{ duration: 0.6 * k, ease: 'easeInOut' }}
          >
            <line x1={gx(0.5)} y1={G_TOP} x2={gx(0.5)} y2={G_B} stroke={C.accent} strokeWidth={2.5} />
            <Label x={gx(0.5)} y={G_TOP - 6} size={12.5} weight={700} color={C.accent}>
              いま
            </Label>
          </motion.g>
        </motion.g>

        {/* ---------- 中段：台数のメーター ---------- */}
        <Label x={PX} y={M_TITLE_Y} size={14} weight={700} anchor="start">
          台数のメーター（最小・希望・最大）
        </Label>
        <rect x={PX} y={B_TOP} width={PW} height={B_H} rx={4} fill={C.panel} stroke={C.line} strokeWidth={1} />
        <rect x={mx(MIN)} y={B_TOP} width={mx(MAX) - mx(MIN)} height={B_H} fill={C.accentSoft} />
        <Label x={(mx(MIN) + mx(MAX)) / 2} y={B_TOP + B_H / 2 + 5} size={13} weight={700}>
          この範囲で動く
        </Label>
        {/* 目盛り */}
        {Array.from({ length: MAX_SCALE + 1 }, (_, n) => (
          <g key={n}>
            <line x1={mx(n)} y1={B_B} x2={mx(n)} y2={B_B + 5} stroke={C.line} strokeWidth={1.2} />
            <Label x={mx(n)} y={TICK_Y} size={12} weight={n === MIN || n === MAX ? 700 : 400} color={n === MIN || n === MAX ? C.fg : C.muted}>
              {n}
            </Label>
          </g>
        ))}
        {/* 最小・最大の太線 */}
        <line x1={mx(MIN)} y1={B_TOP - 8} x2={mx(MIN)} y2={B_B + 8} stroke={minHot || meterHot ? C.accent : C.fg} strokeWidth={4} strokeLinecap="round" />
        <line x1={mx(MAX)} y1={B_TOP - 8} x2={mx(MAX)} y2={B_B + 8} stroke={maxHot || meterHot ? C.accent : C.fg} strokeWidth={4} strokeLinecap="round" />
        <Label x={mx(MIN)} y={LIMIT_LABEL_Y} size={13.5} weight={700} color={minHot ? C.accent : C.fg}>
          最小 {MIN}
        </Label>
        <Label x={mx(MAX)} y={LIMIT_LABEL_Y} size={13.5} weight={700} color={maxHot ? C.accent : C.fg}>
          最大 {MAX}
        </Label>
        {/* 吹き出し */}
        <AnimatePresence initial={false}>
          {f.bubbleMin && (
            <motion.g key={`min-${s}`} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ ...tr, delay: 0.5 * k }}>
              <Bubble cx={mx(MIN)} y={BUBBLE_Y} text={f.bubbleMin} tone={minHot ? 'warn' : 'accent'} />
            </motion.g>
          )}
          {f.bubbleMax && (
            <motion.g key={`max-${s}`} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ ...tr, delay: 0.5 * k }}>
              <Bubble cx={mx(MAX)} y={BUBBLE_Y} text={f.bubbleMax} tone={maxHot ? 'warn' : 'accent'} />
            </motion.g>
          )}
        </AnimatePresence>
        {/* 希望する容量の ▼ */}
        <motion.g initial={false} animate={{ x: desiredX - mx(0) }} transition={{ duration: 0.7 * k, ease: 'easeInOut' }}>
          <path d={`M${mx(0) - 9} ${B_TOP - 20}H${mx(0) + 9}L${mx(0)} ${B_TOP - 5}Z`} fill={C.accent} />
        </motion.g>
        <motion.g initial={false} animate={{ x: desiredX - mx(0) }} transition={{ duration: 0.7 * k, ease: 'easeInOut' }}>
          <Label x={mx(0) + 14} y={B_TOP - 9} size={14} weight={700} anchor="start" color={C.accent}>
            {f.desiredText}
          </Label>
        </motion.g>

        {/* ---------- 下段：EC2 インスタンス ---------- */}
        <motion.g initial={false} animate={{ opacity: dimRow ? 0.4 : 1 }} transition={tr}>
          <Label x={PX} y={R_TITLE_Y} size={14} weight={700} anchor="start">
            {rowTitle}
          </Label>
          {/* 最大 6 台ぶんの枠 */}
          {Array.from({ length: MAX }, (_, i) => (
            <rect key={i} x={ex(i)} y={E_Y} width={E_W} height={E_H} rx={8} fill="none" stroke={C.line} strokeWidth={1} strokeDasharray="3 4" opacity={0.6} />
          ))}
          <AnimatePresence initial={false}>
            {insts.map((inst, i) => (
              <Ec2 key={inst.id} inst={inst} slot={i} k={k} />
            ))}
          </AnimatePresence>
        </motion.g>

        {/* ---------- まとめ ---------- */}
        <Label x={W / 2} y={CAP1_Y} size={s === LAST ? 16 : 14.5} weight={700} color={s === LAST ? C.accent : C.fg}>
          {f.cap1}
        </Label>
        <Label x={W / 2} y={CAP2_Y} size={13}>
          {f.cap2}
        </Label>
      </Svg>
    </div>
  )
}
