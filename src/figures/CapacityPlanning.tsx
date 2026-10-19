import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * キャパシティの見積もり（5コマ）。
 * 0 オンプレミスは見込んだ最大の利用量に合わせて先にまとめて買う → 1 少ない時期は余る（むだ）
 * → 2 予想より増えると不足し、追加の購入まで数週間〜数か月かかる → 3 クラウドは数分で増減できる
 * → 4 使った分だけ払うので、余りも不足もわずか（キャパシティの予測が不要。u01 のレッスン・問題の呼び方にそろえる）
 *
 * 同じ「利用量」の曲線のグラフを上下に2つ重ねる（上＝オンプレミス、下＝クラウド）。
 * スマホでも横にスクロールせずに見られるよう、縦に積んで幅を抑え、文字を大きめにしている。
 * コマ1〜2では、利用量のうち見込みを超える先の部分（まだ分からない未来）を薄い点線にし、コマ3（予想より増える）で実線にする
 */

const W = 500
/** グラフの左右の端（x） */
const PX = 56
const PR = 484
const PW = PR - PX
/** グラフの高さ */
const PH = 210
/** 上のグラフ（オンプレミス）と下のグラフ（クラウド）の上端 */
const A_TOP = 116
const B_TOP = A_TOP + PH + 92
const H = B_TOP + PH + 34

/** 利用量（0〜1。上下に波打ちながら増えていく） */
const u = (t: number) => 0.12 + 0.62 * t + 0.09 * Math.sin(6 * Math.PI * t)
/** オンプレミスで最初に買った能力（見込んだ最大の利用量） */
const L1 = 0.52
/** 不足に気づいてから追加で買ったあとの能力 */
const L2 = 0.88
/** 追加の購入が届いた時点 */
const TS = 0.82
/** 利用量が最初の能力を超える時点（不足の始まり） */
const TC = (() => {
  for (let t = 0.5; t < TS; t += 0.001) if (u(t) > L1) return t
  return TS
})()

/** クラウドの能力：短い区切りごとに、その間の最大の利用量に少しだけ足した分（サーバー1台ずつの段） */
const SLOTS = 40
const UNIT = 0.035
const CLOUD = Array.from({ length: SLOTS }, (_, i) => {
  let m = 0
  for (let k = 0; k <= 12; k++) m = Math.max(m, u((i + k / 12) / SLOTS))
  return Math.ceil((m + 0.01) / UNIT) * UNIT
})

interface Frame {
  x: (t: number) => number
  y: (v: number) => number
  top: number
  bottom: number
}
const frame = (top: number): Frame => ({
  x: (t) => PX + t * PW,
  y: (v) => top + PH - v * PH,
  top,
  bottom: top + PH,
})

const range = (a: number, b: number, n = 160) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
const pathOf = (f: Frame, pts: [number, number][]) => 'M' + pts.map(([t, v]) => `${f.x(t).toFixed(1)} ${f.y(v).toFixed(1)}`).join('L')
/** t が a〜b の間で、上の線 top(t) と下の線 bottom(t) にはさまれた部分 */
const band = (f: Frame, a: number, b: number, top: (t: number) => number, bottom: (t: number) => number) =>
  pathOf(f, [
    ...range(a, b).map((t): [number, number] => [t, top(t)]),
    ...range(a, b)
      .reverse()
      .map((t): [number, number] => [t, bottom(t)]),
  ]) + 'Z'

/** 利用量の曲線（t が a〜b の部分） */
const usagePath = (f: Frame, a = 0, b = 1) =>
  pathOf(
    f,
    range(a, b, Math.round(240 * (b - a))).map((t) => [t, u(t)]),
  )

function cloudPath(f: Frame) {
  let d = `M${f.x(0)} ${f.y(CLOUD[0]).toFixed(1)}`
  CLOUD.forEach((c, i) => {
    if (i > 0) d += `V${f.y(c).toFixed(1)}`
    d += `H${f.x((i + 1) / SLOTS).toFixed(1)}`
  })
  return d
}
/** クラウドの能力と利用量のすき間（わずかな余り） */
const cloudSpare = (f: Frame) => CLOUD.map((c, i) => band(f, i / SLOTS, (i + 1) / SLOTS, () => c, u)).join('')

/** 段階的に出す要素（出るときにふわっと） */
function Show({ on, k, delay = 0, children }: { on: boolean; k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.4 * k, delay: on ? delay * k : 0 }}>
      {children}
    </motion.g>
  )
}

/**
 * 縦書きの文字（1文字ずつ上から積む）。
 * SVG の writing-mode はブラウザ（iOS Safari・Firefox）によって効かないことがあるので使わない
 */
function VText({ x, cy, text, size, color }: { x: number; cy: number; text: string; size: number; color: string }) {
  const chars = [...text]
  const top = cy - (chars.length * size) / 2
  return (
    <g fill={color} fontSize={size}>
      {chars.map((ch, i) => (
        <text key={i} x={x} y={top + (i + 0.5) * size + size * 0.36} textAnchor="middle">
          {ch}
        </text>
      ))}
    </g>
  )
}

/** 軸・目盛りの線と、軸の名前 */
function Axes({ f }: { f: Frame }) {
  return (
    <g>
      <line x1={PX} y1={f.bottom} x2={PX} y2={f.top - 4} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
      <line x1={PX} y1={f.bottom} x2={PR + 6} y2={f.bottom} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
      {/* 縦軸の名前は縦書き */}
      <VText x={PX - 26} cy={(f.top + f.bottom) / 2} text="必要な処理能力" size={16} color={C.muted} />
      <Label x={PR} y={f.bottom + 22} size={16} anchor="end" color={C.muted}>
        時間 →
      </Label>
    </g>
  )
}

/** 両向きの矢印（期間の長さ） */
function Span({ x1, x2, y, color }: { x1: number; x2: number; y: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={2} fill="none">
      <line x1={x1 + 2} y1={y} x2={x2 - 2} y2={y} markerStart="url(#arrow-warn)" markerEnd="url(#arrow-warn)" />
    </g>
  )
}

export default function CapacityPlanning({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const A = frame(A_TOP)
  const B = frame(B_TOP)
  const onPremActive = step <= 2
  const cloudActive = step >= 3

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="利用量の波に対して、オンプレミスは先に買った能力が余ったり足りなかったりし、クラウドは利用量に合わせて増減できることを比べるグラフ"
        minWidth={0}
      >
        {/* 凡例（色だけに頼らず文字で） */}
        <g>
          <line x1={14} y1={20} x2={50} y2={20} stroke={C.fg} strokeWidth={2.5} />
          <Label x={58} y={26} size={16} anchor="start">
            利用量（必要な能力）
          </Label>
          <line x1={258} y1={20} x2={294} y2={20} stroke={C.info} strokeWidth={4} />
          <Label x={302} y={26} size={16} anchor="start">
            用意した能力
          </Label>
          <rect x={14} y={39} width={36} height={18} rx={3} fill={C.muted} fillOpacity={0.3} />
          <Label x={58} y={54} size={16} anchor="start">
            むだ（余り）
          </Label>
          <rect x={258} y={39} width={36} height={18} rx={3} fill={C.warn} fillOpacity={0.35} />
          <Label x={302} y={54} size={16} anchor="start">
            不足（処理しきれない）
          </Label>
        </g>

        {/* ---------- 上：オンプレミス ---------- */}
        <motion.g initial={false} animate={{ opacity: step === 3 ? 0.45 : 1 }} transition={{ duration: 0.4 * k }}>
          <rect
            x={4}
            y={A.top - 44}
            width={W - 8}
            height={PH + 76}
            rx={12}
            fill="none"
            stroke={onPremActive ? C.accent : C.line}
            strokeWidth={onPremActive ? 2.5 : 1.2}
            strokeDasharray={onPremActive ? undefined : '6 5'}
          />
          <Label x={16} y={A.top - 18} size={18} anchor="start" weight={700}>
            オンプレミス
          </Label>
          <Label x={134} y={A.top - 18} size={16} anchor="start" color={C.muted}>
            先にまとめて買う
          </Label>
          <Axes f={A} />

          {/* むだ（余り）：最初に買った能力の下 */}
          <Show on={step >= 1} k={k}>
            <path
              d={band(
                A,
                0,
                TS,
                () => L1,
                (t) => Math.min(u(t), L1),
              )}
              fill={C.muted}
              fillOpacity={0.3}
            />
            <Label x={A.x(0.2)} y={A.y(0.355)} size={17} weight={700}>
              むだ
            </Label>
          </Show>
          {/* 追加で買ったあとの余り */}
          <Show on={step >= 2} k={k} delay={0.5}>
            <path
              d={band(
                A,
                TS,
                1,
                () => L2,
                (t) => Math.min(u(t), L2),
              )}
              fill={C.muted}
              fillOpacity={0.3}
            />
            <Label x={A.x(0.915)} y={A.y(0.75)} size={15} weight={700}>
              むだ
            </Label>
          </Show>
          {/* 不足 */}
          <Show on={step >= 2} k={k}>
            <path
              d={band(
                A,
                0,
                TS,
                (t) => Math.max(u(t), L1),
                () => L1,
              )}
              fill={C.warn}
              fillOpacity={0.35}
            />
            <Label x={A.x(0.745)} y={A.y(0.73)} size={17} weight={700} color={C.warn}>
              不足
            </Label>
            {/* 追加の購入が届くまでの時間 */}
            <line x1={A.x(TC)} y1={A.y(L1)} x2={A.x(TC)} y2={A.y(0.27)} stroke={C.warn} strokeWidth={1.5} strokeDasharray="4 4" />
            <line x1={A.x(TS)} y1={A.y(L1)} x2={A.x(TS)} y2={A.y(0.27)} stroke={C.warn} strokeWidth={1.5} strokeDasharray="4 4" />
            <Span x1={A.x(TC)} x2={A.x(TS)} y={A.y(0.31)} color={C.warn} />
            <Label x={A.x((TC + TS) / 2)} y={A.y(0.2) + 2} size={16} weight={700} color={C.warn}>
              追加の購入まで
            </Label>
            <Label x={A.x((TC + TS) / 2)} y={A.y(0.2) + 23} size={16} weight={700} color={C.warn}>
              数週間〜数か月
            </Label>
          </Show>

          {/* 利用量の曲線。見込みを超える先（TC 以降）は、コマ1〜2ではまだ分からない未来なので薄い点線 */}
          <path d={usagePath(A, 0, TC)} fill="none" stroke={C.fg} strokeWidth={2.5} strokeLinejoin="round" />
          <motion.path
            d={usagePath(A, TC, 1)}
            fill="none"
            stroke={C.fg}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeDasharray={step < 2 ? '3 6' : undefined}
            initial={false}
            animate={{ opacity: step < 2 ? 0.3 : 1 }}
            transition={{ duration: 0.4 * k }}
          />

          {/* 用意した能力（階段） */}
          {/* 最初の計画（最後まで同じ能力）と、追加で買ったあとの階段。継ぎ目が出ないよう、それぞれ1本の線で描いて入れ替える */}
          <Show on={step < 2} k={k}>
            <path d={`M${A.x(0)} ${A.y(L1)}H${A.x(1)}`} fill="none" stroke={C.info} strokeWidth={4} />
          </Show>
          <Show on={step >= 2} k={k}>
            <path d={`M${A.x(0)} ${A.y(L1)}H${A.x(TS)}V${A.y(L2)}H${A.x(1)}`} fill="none" stroke={C.info} strokeWidth={4} strokeLinejoin="miter" />
            {/* 階段の立ち上がり（x＝TS）に触れないよう、右端に寄せて少し上に */}
            <Label x={PR + 4} y={A.y(L2) - 13} size={15} anchor="end" weight={700} color={C.info}>
              追加で購入
            </Label>
          </Show>
          <Label x={A.x(0.02)} y={A.y(L1) - 10} size={15} anchor="start" weight={700} color={C.info}>
            見込んだ最大の利用量に合わせて購入
          </Label>
        </motion.g>

        {/* ---------- 下：クラウド ---------- */}
        <motion.g initial={false} animate={{ opacity: cloudActive ? 1 : 0.35 }} transition={{ duration: 0.4 * k }}>
          <rect
            x={4}
            y={B.top - 44}
            width={W - 8}
            height={PH + 76}
            rx={12}
            fill="none"
            stroke={cloudActive ? C.accent : C.line}
            strokeWidth={cloudActive ? 2.5 : 1.2}
            strokeDasharray={cloudActive ? undefined : '6 5'}
          />
          <Label x={16} y={B.top - 18} size={18} anchor="start" weight={700}>
            クラウド
          </Label>
          <Label x={98} y={B.top - 18} size={16} anchor="start" color={C.muted}>
            使う分だけ、すぐ増減
          </Label>
          <Show on={step >= 4} k={k} delay={0.5}>
            <rect x={W - 12 - 212} y={B.top - 38} width={212} height={29} rx={14.5} fill={C.okSoft} stroke={C.ok} strokeWidth={1.5} />
            <Label x={W - 12 - 106} y={B.top - 17.6} size={16} weight={700}>
              キャパシティの予測が不要
            </Label>
          </Show>
          <Axes f={B} />

          <Show on={step >= 4} k={k}>
            <path d={cloudSpare(B)} fill={C.muted} fillOpacity={0.3} />
            <Label x={B.x(0.78)} y={B.y(0.25)} size={16} weight={700}>
              余りも不足もわずか
            </Label>
            <Label x={B.x(0.78)} y={B.y(0.25) + 22} size={16}>
              使った分だけ支払う
            </Label>
          </Show>

          <path d={usagePath(B)} fill="none" stroke={C.fg} strokeWidth={2.5} strokeLinejoin="round" />

          {cloudActive && (
            <motion.path
              d={cloudPath(B)}
              fill="none"
              stroke={C.info}
              strokeWidth={3}
              strokeLinejoin="round"
              initial={{ pathLength: k ? 0 : 1 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.1 * k, ease: 'linear' }}
            />
          )}
          <Show on={cloudActive} k={k}>
            <Label x={B.x(0.02)} y={B.y(0.86)} size={16} anchor="start" weight={700} color={C.info}>
              利用量に合わせて、数分で増やす・減らす
            </Label>
          </Show>
        </motion.g>
      </Svg>
    </div>
  )
}
