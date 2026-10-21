import { useLayoutEffect, useRef, useState } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * AWS サポートプランの新旧（静的な図）。上下 2 つの表を縦に積む。
 * 上の表「いまのプラン（2025-12-02 から）」：4 本の横長のバー（ベーシック → Business Support+ → Enterprise Support → Unified Operations）。
 *   各バーは 1 行目にプラン名（Business Support+ には「新設」のバッジ）、2 行目以降に技術的な問い合わせの可否と重大なケースの初回応答の目標。
 *   右端の欄に目標の分数を大きな数字で書き、その下に長さで比べる目盛りの棒（30 分が長く、5 分が短い）。
 *   Enterprise Support と Unified Operations は左の括弧でくくり「TAM が付く」。表の下に「目標で保証ではない」の注記。料金の額は書かない。
 * 下の表「旧プランとの対応」：旧プラン 5 本の行。「旧プランの名前 → いまの扱い」。終了する 3 つは名前に取り消し線と「終了」のバッジ（色だけにしない）。
 *   取り消し線の長さとバッジの位置は、描いたあとに名前の実際の文字の長さを測って決める（測れないときは見積もりを使う。
 *   字の形が後から変わったときも、ResizeObserver で測り直す）。
 *   右端の数字と目盛りの棒は、3 行目「…初回応答の目標 →」の矢印の先にそろえて、バーの下寄りに置く。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560
const X0 = 10
const X1 = W - X0
const PAD = 12

// ---------------- 上の表：いまのプラン ----------------
interface Plan {
  name: string
  badge?: string
  /** 2 行目以降 */
  lines: string[]
  /** 最も重大なケースの初回応答の目標（分）。無いプランは undefined */
  minutes?: number
  color: string
  soft: string
}

const PLANS: Plan[] = [
  {
    name: 'ベーシック（Basic）',
    lines: ['技術的なケースは開けない', '（請求・アカウントの問い合わせ、文書、re:Post、AWS Health Dashboard、', '　Trusted Advisor の一部のチェックは使える）'],
    color: C.muted,
    soft: C.panel,
  },
  { name: 'AWS Business Support+', badge: '新設', lines: ['技術的な問い合わせ：できる', '最も重大なケースの初回応答の目標 →'], minutes: 30, color: C.info, soft: C.infoSoft },
  { name: 'AWS Enterprise Support', lines: ['技術的な問い合わせ：できる', '最も重大なケースの初回応答の目標 →'], minutes: 15, color: C.accent, soft: C.accentSoft },
  { name: 'AWS Unified Operations', lines: ['技術的な問い合わせ：できる', '最も重大なケースの初回応答の目標 →'], minutes: 5, color: C.ok, soft: C.okSoft },
]
/** TAM が付くプラン（PLANS の index。ここから最後のバーまで） */
const TAM_FROM = 2

/** 上の表のバーは、左に括弧の余白を取る */
const BAR_X = 30
const BAR_W = X1 - BAR_X
const TEXT_X = BAR_X + PAD
/** 右端：応答時間の数字と目盛りの棒の欄 */
const TIME_W = 150
const TIME_R = X1 - PAD
const TIME_X = TIME_R - TIME_W
/** 目盛りの棒：30 分を 130px にする */
const SCALE = 130 / 30

const NAME_SIZE = 16
const LINE_H = 18
const TITLE1_Y = 22
const HEAD_Y = 44
const BARS_Y = 56
const BAR_GAP = 8
/** 2 行目以降（技術的な問い合わせ・目標の行）の文字の大きさ */
const LINE_SIZE = 13
const planH = (p: Plan) => 26 + p.lines.length * LINE_H + 12
/** バーの上端 y から、2 行目以降の i 行目の基線 */
const lineY = (y: number, i: number) => y + 26 + (i + 1) * LINE_H
const PLAN_Y = PLANS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? BARS_Y : ys[i - 1] + planH(PLANS[i - 1]) + BAR_GAP], [])
const PLANS_BOTTOM = PLAN_Y[PLANS.length - 1] + planH(PLANS[PLANS.length - 1])
/** 括弧の文字の行（TAM が付く）と「下ほど速い」 */
const TAM_Y = PLANS_BOTTOM + 20
const NOTE_Y = TAM_Y + 26
const NOTE_LH = 18
const NOTES = ['※ 応答時間は目標で、保証ではない。Unified Operations の 5 分は、', '　 AWS Incident Detection and Response を通して上げた重大なケースの目標']

// ---------------- 下の表：旧プランとの対応 ----------------
interface Old {
  name: string
  now: string
  sub?: string
  ended: boolean
}

const OLDS: Old[] = [
  { name: 'ベーシック', now: '→ そのまま', ended: false },
  { name: 'Developer', now: '→ 2027-01-01 に終了', sub: 'Business Support+ に切り替えられる', ended: true },
  { name: 'Business', now: '→ 2027-01-01 に終了', sub: 'Business Support+ に切り替えられる', ended: true },
  { name: 'Enterprise On-Ramp', now: '→ 2027-01-01 に終了', sub: '2026 年のうちに Enterprise Support へ移される', ended: true },
  { name: 'Enterprise', now: '→ Enterprise Support としてそのまま続く', ended: false },
]

const OLD_NAME_SIZE = 15
const TITLE2_Y = NOTE_Y + NOTES.length * NOTE_LH + 20
const ROWS_Y = TITLE2_Y + 12
const oldH = (o: Old) => (o.sub ? 60 : 40)
const OLD_Y = OLDS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? ROWS_Y : ys[i - 1] + oldH(OLDS[i - 1]) + BAR_GAP], [])
const OLDS_BOTTOM = OLD_Y[OLDS.length - 1] + oldH(OLDS[OLDS.length - 1])
const FINAL_Y = OLDS_BOTTOM + 26
const H = FINAL_Y + 12

/**
 * 文字の実際の幅を測る。最初は見積もり（kit の textWidth）、描いたあとに実際の長さに置きかえる。
 * 字の形（フォント・字の間隔）が後から決まったときも、fonts.ready と ResizeObserver で測り直す
 */
function useTextWidth(text: string, size: number) {
  const ref = useRef<SVGTextElement>(null)
  const [w, setW] = useState(() => Math.ceil(textWidth(text, size, true)))
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof el.getComputedTextLength !== 'function') return
    const measure = () => {
      const len = el.getComputedTextLength()
      if (len > 0) setW(Math.ceil(len))
    }
    measure()
    let alive = true
    document.fonts?.ready.then(() => alive && measure())
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => alive && measure()) : null
    ro?.observe(el)
    return () => {
      alive = false
      ro?.disconnect()
    }
  }, [text])
  return [ref, w] as const
}

/** 小さなバッジ（新設・終了） */
function Badge({ x, cy, text, color, soft }: { x: number; cy: number; text: string; color: string; soft: string }) {
  const w = Math.ceil(textWidth(text, 12, true)) + 14
  return (
    <g>
      <rect x={x} y={cy - 10} width={w} height={20} rx={6} fill={soft} stroke={color} strokeWidth={1.5} />
      <Label x={x + w / 2} y={cy + 4.5} size={12} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** いまのプランのバー */
function PlanBar({ p, y }: { p: Plan; y: number }) {
  const h = planH(p)
  const [nameRef, nameW] = useTextWidth(p.name, NAME_SIZE)
  /** いちばん下の行（「…初回応答の目標 →」）の文字の中心 */
  const arrowCy = lineY(y, p.lines.length - 1) - LINE_SIZE * 0.35
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={p.minutes ? p.color : C.line} strokeWidth={1.6} />
      {/* 左端の色の帯 */}
      <rect x={BAR_X + 6} y={y + 8} width={5} height={h - 16} rx={2.5} fill={p.color} />
      <text ref={nameRef} x={TEXT_X + 6} y={y + 23} fontSize={NAME_SIZE} fontWeight={700} fill={C.fg}>
        {p.name}
      </text>
      {p.badge && <Badge x={TEXT_X + 6 + nameW + 10} cy={y + 18} text={p.badge} color={C.accent} soft={C.accentSoft} />}
      {p.lines.map((l, i) => (
        <Label key={i} x={TEXT_X + 6} y={lineY(y, i)} size={i === 0 ? 13.5 : LINE_SIZE} anchor="start" weight={i === 0 ? 700 : 400}>
          {l}
        </Label>
      ))}
      {/* 右端：応答時間の目標 */}
      {p.minutes ? (
        <g>
          {/* 数字と棒は、3 行目の「→」が指す高さ（棒の中心＝3 行目の文字の中心）にそろえる */}
          <Label x={TIME_R} y={arrowCy - 13} size={24} weight={700} anchor="end" color={p.color}>
            {`${p.minutes} 分`}
          </Label>
          <rect x={TIME_X} y={arrowCy - 6} width={TIME_W} height={12} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1} />
          <rect x={TIME_X} y={arrowCy - 6} width={p.minutes * SCALE} height={12} rx={6} fill={p.color} />
        </g>
      ) : (
        <Label x={TIME_R} y={y + 34} size={24} weight={700} anchor="end" color={C.muted}>
          —
        </Label>
      )}
    </g>
  )
}

/** 旧プランの行 */
function OldRow({ o, y }: { o: Old; y: number }) {
  const h = oldH(o)
  /** 名前の幅（取り消し線を文字の端にそろえ、バッジと「→ いまの扱い」をその右に置くため、実際の長さを測る） */
  const [nameRef, nameW] = useTextWidth(o.name, OLD_NAME_SIZE)
  const nameX = X0 + PAD
  const badgeX = nameX + nameW + 8
  const badgeW = o.ended ? Math.ceil(textWidth('終了', 12, true)) + 14 : 0
  const nowX = o.ended ? badgeX + badgeW + 10 : nameX + nameW + 10
  return (
    <g>
      <rect x={X0} y={y} width={X1 - X0} height={h} rx={10} fill={C.panel} stroke={o.ended ? C.warn : C.line} strokeWidth={1.5} strokeDasharray={o.ended ? '6 4' : undefined} />
      <text ref={nameRef} x={nameX} y={y + 25} fontSize={OLD_NAME_SIZE} fontWeight={700} fill={o.ended ? C.muted : C.fg}>
        {o.name}
      </text>
      {o.ended && (
        <>
          {/* 取り消し線 */}
          <line x1={nameX - 2} y1={y + 20} x2={nameX + nameW + 2} y2={y + 20} stroke={C.warn} strokeWidth={2.2} strokeLinecap="round" />
          <Badge x={badgeX} cy={y + 20} text="終了" color={C.warn} soft={C.warnSoft} />
        </>
      )}
      <Label x={nowX} y={y + 25} size={14} weight={700} anchor="start">
        {o.now}
      </Label>
      {o.sub && (
        <Label x={nameX} y={y + 47} size={13} anchor="start" color={C.fg}>
          {o.sub}
        </Label>
      )}
    </g>
  )
}

export default function SupportPlansOldNew(_: FigureProps) {
  /** 括弧は TAM_FROM のバーの上端から、TAM_TO のバーの下の文字の行まで */
  const tamTop = PLAN_Y[TAM_FROM] + 6
  const bx = BAR_X - 12
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="AWS サポートプランの新旧：上の表はいまの 4 つのプラン（ベーシック・Business Support+・Enterprise Support・Unified Operations）と、最も重大なケースの初回応答の目標（30 分・15 分・5 分。下ほど速い）。下の表は旧プラン（Developer・Business・Enterprise On-Ramp は 2027-01-01 に終了）といまのプランの対応"
        minWidth={0}
      >
        {/* ---------- 上の表 ---------- */}
        <Label x={X0} y={TITLE1_Y} size={15} weight={700} anchor="start">
          いまのプラン（2025-12-02 から）
        </Label>
        <Label x={X0} y={HEAD_Y} size={13} anchor="start" color={C.fg}>
          右の数字＝最も重大なケース（業務に欠かせないシステムが止まった）の初回応答の目標
        </Label>
        {PLANS.map((p, i) => (
          <PlanBar key={p.name} p={p} y={PLAN_Y[i]} />
        ))}

        {/* TAM が付く範囲の括弧（左）と文字（下） */}
        <path d={`M${BAR_X - 4} ${tamTop}H${bx}V${TAM_Y}H${BAR_X - 4}`} fill="none" stroke={C.fg} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <Label x={BAR_X + 2} y={TAM_Y + 5} size={13} weight={700} anchor="start">
          TAM（テクニカルアカウントマネージャー）が付く
        </Label>
        <Label x={TIME_R} y={TAM_Y + 5} size={13} weight={700} anchor="end" color={C.fg}>
          ↓ 下ほど速い
        </Label>

        {NOTES.map((n, i) => (
          <Label key={i} x={X0} y={NOTE_Y + i * NOTE_LH} size={13} anchor="start" color={C.fg}>
            {n}
          </Label>
        ))}

        {/* ---------- 下の表 ---------- */}
        <Label x={X0} y={TITLE2_Y} size={15} weight={700} anchor="start">
          旧プランとの対応
        </Label>
        {OLDS.map((o, i) => (
          <OldRow key={o.name} o={o} y={OLD_Y[i]} />
        ))}
        <Label x={X0} y={FINAL_Y} size={13} weight={700} anchor="start">
          問題に旧プランの名前が出ても、この表で読みかえる
        </Label>
      </Svg>
    </div>
  )
}
