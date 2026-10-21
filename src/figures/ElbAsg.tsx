import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * Application Load Balancer（ALB）と Auto Scaling グループ（5コマ）。
 * 0 ALB が 2つの AZ の EC2 にリクエストを振り分ける → 1 ヘルスチェックに応答しない EC2 には送らない
 * → 2 Auto Scaling グループが異常な EC2 を終了して新しい EC2 に置き換える（自己修復）
 * → 3 CPU 使用率が目標を超えると EC2 を増やす（スケールアウト） → 4 AZ-a が丸ごと止まっても AZ-c で続け、台数を補う
 *
 * 上から下へ：利用者 → ALB → Auto Scaling グループ（点線の枠）の中に AZ-a・AZ-c（各 2列×3段の EC2 の置き場）→ CPU 使用率のメーター。
 * ALB からの線は、各 AZ の真ん中を下りる幹から左右の EC2 へ枝分かれさせる（線どうしが交わらない）。
 * 異常は×と「応答なし」「止まった」の文字、新しい EC2 は「新」の札と「新しく起動」の文字で示す（色だけにしない）。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
type AzId = 'a' | 'c'
type State = 'ok' | 'bad' | 'new' | 'down'

const W = 560
const CX = W / 2

const USERS = { x: 140, y: 8, w: 280, h: 52 }
const ALB = { x: 104, y: 86, w: 352, h: 56 }
const SPLIT_Y = 164

const ASG = { x: 8, y: 178, w: 544, h: 336 }
const AZ_Y = 212
const AZ_H = 214
const AZS: Record<AzId, { x: number; w: number }> = { a: { x: 18, w: 257 }, c: { x: 285, w: 257 } }
const BOX_W = 96
const BOX_H = 50
const ROW_Y = [AZ_Y + 32, AZ_Y + 94, AZ_Y + 156]

// メーター（Auto Scaling グループの枠の下のほう）
const M_LABEL_Y = AZ_Y + AZ_H + 28
const BAR = { x: 22, y: M_LABEL_Y + 10, w: 430, h: 20 }
const TARGET = 0.5
/** メーターの下の文字（目標の点線の下の端から 5 以上、グループの点線の枠から 6 以上あける） */
const M_NOTE_Y = BAR.y + BAR.h + 21

const H = ASG.y + ASG.h + 8

interface Slot {
  id: string
  az: AzId
  row: number
  col: 0 | 1
}
const SLOTS: Record<string, Slot> = {
  a0: { id: 'a0', az: 'a', row: 0, col: 0 },
  a1: { id: 'a1', az: 'a', row: 0, col: 1 },
  a2: { id: 'a2', az: 'a', row: 1, col: 0 },
  c0: { id: 'c0', az: 'c', row: 0, col: 0 },
  c1: { id: 'c1', az: 'c', row: 0, col: 1 },
  c2: { id: 'c2', az: 'c', row: 1, col: 0 },
  c3: { id: 'c3', az: 'c', row: 1, col: 1 },
  c4: { id: 'c4', az: 'c', row: 2, col: 0 },
  c5: { id: 'c5', az: 'c', row: 2, col: 1 },
}

/** コマごとの EC2（置き場と状態） */
const PLAN: Record<string, State>[] = [
  { a0: 'ok', a1: 'ok', c0: 'ok', c1: 'ok' },
  { a0: 'ok', a1: 'bad', c0: 'ok', c1: 'ok' },
  { a0: 'ok', a1: 'new', c0: 'ok', c1: 'ok' },
  { a0: 'ok', a1: 'ok', a2: 'new', c0: 'ok', c1: 'ok', c2: 'new' },
  { a0: 'down', a1: 'down', a2: 'down', c0: 'ok', c1: 'ok', c2: 'ok', c3: 'new', c4: 'new', c5: 'new' },
]

const busX = (az: AzId) => AZS[az].x + AZS[az].w / 2
const boxX = (s: Slot) => AZS[s.az].x + (s.col === 0 ? 10 : AZS[s.az].w - 10 - BOX_W)
const rowCY = (row: number) => ROW_Y[row] + BOX_H / 2
/** 幹から見て内側の箱のふち（枝の矢印の行き先） */
const edgeX = (s: Slot) => (s.col === 0 ? boxX(s) + BOX_W : boxX(s))

/** 人の形（頭の丸と肩） */
function Person({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy - 7} r={5} fill={C.fg} />
      <path d={`M${cx - 8} ${cy + 11}Q${cx - 8} ${cy}${' '}${cx} ${cy}Q${cx + 8} ${cy} ${cx + 8} ${cy + 11}Z`} fill={C.fg} />
    </g>
  )
}

/** ×の印 */
function Cross({ cx, cy, r = 11 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={C.bg} stroke={C.warn} strokeWidth={2} />
      <path
        d={`M${cx - r * 0.45} ${cy - r * 0.45}l${r * 0.9} ${r * 0.9}M${cx + r * 0.45} ${cy - r * 0.45}l${-r * 0.9} ${r * 0.9}`}
        stroke={C.warn}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </g>
  )
}

/** 「新」の札 */
function NewBadge({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill={C.ok} />
      <Label x={cx} y={cy + 4.5} size={13} weight={700} color={C.bg}>
        新
      </Label>
    </g>
  )
}

const SUB: Record<State, string> = { ok: '正常', bad: '応答なし', new: '新しく起動', down: '止まった' }

/** EC2 の箱。appear のときは delay だけ待ってから現れる */
function Ec2({ slot, state, appear, delay, k }: { slot: Slot; state: State; appear: boolean; delay: number; k: number }) {
  const x = boxX(slot)
  const y = ROW_Y[slot.row]
  const tone: Tone = state === 'bad' || state === 'down' ? 'warn' : state === 'new' ? 'ok' : 'accent'
  const strong = state === 'bad' || state === 'new'
  return (
    <motion.g initial={{ opacity: appear && k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: appear ? delay * k : 0 }}>
      <g opacity={state === 'down' ? 0.5 : 1}>
        <rect
          x={x}
          y={y}
          width={BOX_W}
          height={BOX_H}
          rx={8}
          fill={strong ? C[`${tone}Soft` as const] : C.panel}
          stroke={strong ? C[tone] : C.line}
          strokeWidth={strong ? 2.5 : 1.5}
          strokeDasharray={state === 'down' ? '5 4' : undefined}
        />
        <Label x={x + BOX_W / 2} y={y + 21} size={14} weight={700}>
          EC2
        </Label>
        <Label x={x + BOX_W / 2} y={y + 40} size={13} weight={strong ? 700 : 400} color={strong ? C.fg : C.muted}>
          {SUB[state]}
        </Label>
      </g>
      {state === 'new' && <NewBadge cx={x + BOX_W - 4} cy={y + 2} />}
      {(state === 'bad' || state === 'down') && <Cross cx={x + BOX_W - 4} cy={y + 2} />}
    </motion.g>
  )
}

/** 置き換えで消えていく、異常な EC2（コマ2の動きだけ） */
function Leaving({ slot, k }: { slot: Slot; k: number }) {
  if (!k) return null
  const x = boxX(slot)
  const y = ROW_Y[slot.row]
  return (
    <motion.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 0.3, delay: 0.25 }}>
      <rect x={x} y={y} width={BOX_W} height={BOX_H} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={2.5} strokeDasharray="5 4" />
      <Label x={x + BOX_W / 2} y={y + 21} size={14} weight={700}>
        EC2
      </Label>
      <Label x={x + BOX_W / 2} y={y + 40} size={13} weight={700}>
        終了する
      </Label>
      <Cross cx={x + BOX_W - 4} cy={y + 2} />
    </motion.g>
  )
}

/** 線の上を流れる丸（リクエスト・ヘルスチェック） */
function Dot({ pts, delay, k, tone }: { pts: [number, number][]; delay: number; k: number; tone: Tone }) {
  if (!k) return null
  const seg = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]))
  const total = seg.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = [0, ...seg.map((d) => (acc += d) / total)]
  const duration = 0.9
  return (
    <motion.circle
      r={6}
      fill={C[tone]}
      stroke={C.bg}
      strokeWidth={1.5}
      initial={{ cx: pts[0][0], cy: pts[0][1], opacity: 0 }}
      animate={{ cx: pts.map((p) => p[0]), cy: pts.map((p) => p[1]), opacity: [0, 1, 1, 0] }}
      transition={{
        cx: { duration, delay, times, ease: 'linear' },
        cy: { duration, delay, times, ease: 'linear' },
        opacity: { duration, delay, times: [0, 0.08, 0.9, 1] },
      }}
    />
  )
}

/** 吹き出し（上の EC2 を指す矢印つき） */
function Callout({ x, y, w, lines, tone, pointTo }: { x: number; y: number; w: number; lines: string[]; tone: Tone; pointTo?: [number, number] }) {
  const h = 14 + lines.length * 19
  return (
    <g>
      {pointTo && <line x1={pointTo[0]} y1={y} x2={pointTo[0]} y2={pointTo[1] + 3} stroke={C[tone]} strokeWidth={2} markerEnd={`url(#arrow-${tone === 'ok' ? 'ok' : tone === 'warn' ? 'warn' : 'accent'})`} />}
      <rect x={x} y={y} width={w} height={h} rx={8} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      {lines.map((t, i) => (
        <Label key={i} x={x + w / 2} y={y + 23 + i * 19} size={13} weight={i === 0 ? 700 : 400}>
          {t}
        </Label>
      ))}
    </g>
  )
}

/** CPU 使用率のメーター（目標の線つき） */
function Meter({ value, status, over, on, k }: { value: number; status: string; over: boolean; on: boolean; k: number }) {
  const tx = BAR.x + BAR.w * TARGET
  const base = Math.min(value, TARGET) * BAR.w
  const extra = Math.max(0, value - TARGET) * BAR.w
  const t = { duration: 0.5 * k, delay: 0.05 * k }
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0.45 }} transition={{ duration: 0.3 * k }}>
      <Label x={BAR.x} y={M_LABEL_Y} size={13} weight={700} anchor="start">
        CPU 使用率（グループの平均）
      </Label>
      <rect x={BAR.x} y={BAR.y} width={BAR.w} height={BAR.h} rx={4} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <motion.rect x={BAR.x} y={BAR.y} height={BAR.h} rx={4} fill={C.info} initial={false} animate={{ width: base }} transition={t} />
      <motion.rect x={tx} y={BAR.y} height={BAR.h} fill={C.warn} initial={false} animate={{ width: extra }} transition={t} />
      {/* 目標の点線：長さ 32（点線の 4・3 のくり返しで、上下の端に 4 の線が来る）。下の端は「目標 50%」の字から 5 ほど離す */}
      <line x1={tx} y1={BAR.y - 8} x2={tx} y2={BAR.y + BAR.h + 4} stroke={C.fg} strokeWidth={2} strokeDasharray="4 3" />
      <Label x={tx} y={M_NOTE_Y} size={13} weight={700}>
        目標 {Math.round(TARGET * 100)}%
      </Label>
      <Label x={BAR.x + BAR.w + 12} y={BAR.y + 16} size={16} weight={700} anchor="start" color={over ? C.warn : C.fg}>
        {Math.round(value * 100)}%
      </Label>
      <Label x={ASG.x + ASG.w - 14} y={M_NOTE_Y} size={13} weight={over ? 700 : 400} anchor="end" color={over ? C.warn : C.fg}>
        {status}
      </Label>
    </motion.g>
  )
}

export default function ElbAsg({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(4, step))
  const plan = PLAN[s]
  const ids = Object.keys(plan)
  const azDown = s === 4
  const crowd = s >= 3

  // コマごとの「新」の EC2 が現れるまでの待ち時間（秒）
  const appearDelay = (id: string) => {
    if (s === 2) return 0.6
    if (s === 3) return id === 'a2' ? 0.6 : 0.75
    if (s === 4) return 0.35 + ['c3', 'c4', 'c5'].indexOf(id) * 0.15
    return 0
  }
  // ALB の線を「送る」で描くか（異常・停止の EC2 には送らない）
  const sending = (st: State) => st === 'ok' || st === 'new'

  const albSub = ['リクエストを振り分ける', 'ヘルスチェックで応答を確かめる', '新しい EC2 にも振り分ける', '増えた EC2 にも振り分ける', '動いている AZ-c の EC2 だけに振り分ける'][s]
  const capacity = s <= 2 ? '希望するキャパシティ：4台' : s === 3 ? '希望するキャパシティ：4台 → 6台' : '希望するキャパシティ：6台（AZ-c で補う）'
  const asgOn = s >= 2

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Application Load Balancer と Auto Scaling グループ：ALB が2つの AZ の EC2 にリクエストを振り分け、ヘルスチェックに応答しない EC2 には送らない。Auto Scaling グループは異常な EC2 を新しい EC2 に置き換え、CPU 使用率が目標を超えると EC2 を増やし、AZ が止まったときはもう1つの AZ に EC2 を起動して台数を補う"
      >
        {/* ---------- 利用者 ---------- */}
        <rect x={USERS.x} y={USERS.y} width={USERS.w} height={USERS.h} rx={10} fill={C.panel} stroke={crowd ? C.warn : C.line} strokeWidth={crowd ? 2.5 : 1.5} />
        {[0, 1, 2, 3, 4, 5].map((i) =>
          i < 3 || crowd ? (
            <motion.g
              key={`p${i}-${crowd && i >= 3 ? s : 'base'}`}
              initial={{ opacity: i >= 3 && k ? 0 : 1 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 * k, delay: (i - 3) * 0.15 * k }}
            >
              <Person cx={USERS.x + 22 + i * 22} cy={USERS.y + 26} />
            </motion.g>
          ) : null,
        )}
        <Label x={USERS.x + 160} y={USERS.y + 22} size={15} weight={700} anchor="start">
          利用者
        </Label>
        <Label x={USERS.x + 160} y={USERS.y + 41} size={13} weight={crowd ? 700 : 400} anchor="start" color={crowd ? C.warn : C.fg}>
          {crowd ? 'アクセスが増えた' : 'リクエストを送る'}
        </Label>
        <line x1={CX} y1={USERS.y + USERS.h} x2={CX} y2={ALB.y - 3} stroke={C.fg} strokeWidth={2} markerEnd="url(#arrow)" />

        {/* ---------- ALB ---------- */}
        <rect
          x={ALB.x}
          y={ALB.y}
          width={ALB.w}
          height={ALB.h}
          rx={10}
          fill={s <= 1 ? C.accentSoft : C.panel}
          stroke={s <= 1 ? C.accent : C.line}
          strokeWidth={s <= 1 ? 3 : 1.5}
        />
        <Label x={CX} y={ALB.y + 23} size={15} weight={700}>
          Application Load Balancer（ALB）
        </Label>
        <Label x={CX} y={ALB.y + 43} size={13} weight={s === 1 ? 700 : 400}>
          {albSub}
        </Label>

        {/* ---------- Auto Scaling グループ（点線の枠） ---------- */}
        <rect
          x={ASG.x}
          y={ASG.y}
          width={ASG.w}
          height={ASG.h}
          rx={14}
          fill="none"
          stroke={asgOn ? C.accent : C.muted}
          strokeWidth={asgOn ? 2.8 : 1.8}
          strokeDasharray="9 6"
        />
        <Label x={CX} y={ASG.y + 22} size={14} weight={700} color={asgOn ? C.accent : C.fg}>
          Auto Scaling グループ（点線の枠）
        </Label>

        {/* ---------- AZ の枠 ---------- */}
        {(['a', 'c'] as AzId[]).map((az) => {
          const down = az === 'a' && azDown
          return (
            <g key={az}>
              <rect
                x={AZS[az].x}
                y={AZ_Y}
                width={AZS[az].w}
                height={AZ_H}
                rx={10}
                fill={down ? C.warnSoft : C.bg}
                fillOpacity={down ? 0.5 : 1}
                stroke={down ? C.warn : C.line}
                strokeWidth={down ? 2.5 : 1.5}
              />
              {/* 「AZ-a（障害）」の右端は左上の EC2 の × の丸に近いので、少し上に置く */}
              <Label x={AZS[az].x + 10} y={AZ_Y + 18} size={13} weight={700} anchor="start" color={down ? C.warn : C.muted}>
                {down ? 'AZ-a（障害）' : `AZ-${az}`}
              </Label>
            </g>
          )
        })}

        {/* ---------- ALB からの線：真ん中の幹 → 各 AZ の幹 → 各 EC2 への枝 ---------- */}
        <line x1={CX} y1={ALB.y + ALB.h} x2={CX} y2={SPLIT_Y} stroke={C.accent} strokeWidth={3} />
        {(['a', 'c'] as AzId[]).map((az) => {
          const mine = ids.filter((id) => SLOTS[id].az === az)
          const live = !(az === 'a' && azDown)
          const lowest = Math.max(...mine.map((id) => SLOTS[id].row))
          const color = live ? C.accent : C.line
          const bx = busX(az)
          return (
            <g key={`bus-${az}`}>
              <line x1={CX} y1={SPLIT_Y} x2={bx} y2={SPLIT_Y} stroke={color} strokeWidth={live ? 3 : 1.8} strokeDasharray={live ? undefined : '6 5'} />
              <motion.line
                x1={bx}
                y1={SPLIT_Y - 1.5}
                x2={bx}
                initial={false}
                animate={{ y2: rowCY(lowest) }}
                transition={{ duration: 0.3 * k, delay: s >= 3 ? 0.45 * k : 0 }}
                stroke={color}
                strokeWidth={live ? 3 : 1.8}
                strokeDasharray={live ? undefined : '6 5'}
              />
              {mine.map((id) => {
                const slot = SLOTS[id]
                const st = plan[id]
                const on = sending(st)
                const appear = st === 'new'
                const y = rowCY(slot.row)
                const tip = edgeX(slot) + (slot.col === 0 ? 3 : -3)
                return (
                  <motion.line
                    key={`${id}-${on}-${appear ? s : ''}`}
                    x1={bx}
                    y1={y}
                    x2={tip}
                    y2={y}
                    stroke={on ? C.accent : C.line}
                    strokeWidth={on ? 2.5 : 1.8}
                    strokeDasharray={on ? undefined : '4 4'}
                    markerEnd={on ? 'url(#arrow-accent)' : undefined}
                    initial={{ opacity: appear && k ? 0 : 1 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 * k, delay: appear ? (appearDelay(id) + 0.25) * k : 0 }}
                  />
                )
              })}
            </g>
          )
        })}

        {/* ---------- EC2 ---------- */}
        {s === 2 && <Leaving key="leaving" slot={SLOTS.a1} k={k} />}
        {ids.map((id) => {
          const st = plan[id]
          const appear = st === 'new'
          return <Ec2 key={`${id}-${appear ? `n${s}` : 'p'}`} slot={SLOTS[id]} state={st} appear={appear} delay={appearDelay(id)} k={k} />
        })}

        {/* ---------- 流れる丸：コマ0はリクエスト、コマ1はヘルスチェック ---------- */}
        {(s === 0 || s === 1) && (
          <g key={`dots-${s}`}>
            {ids.map((id, i) => {
              const slot = SLOTS[id]
              const y = rowCY(slot.row)
              const pts: [number, number][] = [
                [CX, ALB.y + ALB.h],
                [CX, SPLIT_Y],
                [busX(slot.az), SPLIT_Y],
                [busX(slot.az), y],
                [edgeX(slot) + (slot.col === 0 ? 8 : -8), y],
              ]
              return <Dot key={id} pts={pts} delay={0.15 + i * 0.25} k={k} tone={s === 0 ? 'accent' : 'info'} />
            })}
          </g>
        )}

        {/* ---------- 吹き出し（AZ-a の下のあいている所） ---------- */}
        {s === 1 && (
          <motion.g key="c1" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.5 * k }}>
            <Callout
              x={AZS.a.x + 10}
              y={ROW_Y[1] + 16}
              w={AZS.a.w - 20}
              lines={['ヘルスチェックに応答しない', '→ ALB はこの EC2 に送らない']}
              tone="warn"
              pointTo={[boxX(SLOTS.a1) + BOX_W / 2, ROW_Y[0] + BOX_H]}
            />
          </motion.g>
        )}
        {s === 2 && (
          <motion.g key="c2" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.8 * k }}>
            <Callout
              x={AZS.a.x + 10}
              y={ROW_Y[1] + 16}
              w={AZS.a.w - 20}
              lines={['自己修復', '異常な EC2 を終了し、', '新しい EC2 に置き換える']}
              tone="ok"
              pointTo={[boxX(SLOTS.a1) + BOX_W / 2, ROW_Y[0] + BOX_H]}
            />
          </motion.g>
        )}
        {s === 3 && (
          <motion.g key="c3" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.9 * k }}>
            <Callout x={AZS.a.x + 10} y={ROW_Y[2] - 4} w={AZS.a.w - 20} lines={['スケールアウト', '各 AZ に 1台ずつ増やした']} tone="ok" />
          </motion.g>
        )}
        {s === 4 && (
          <motion.g key="c4" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.2 * k }}>
            <Callout x={AZS.a.x + 10} y={ROW_Y[2] - 4} w={AZS.a.w - 20} lines={['AZ ごと止まった', 'ALB は AZ-a に送らない']} tone="warn" />
          </motion.g>
        )}

        {/* ---------- メーターとキャパシティ ---------- */}
        <Label x={ASG.x + ASG.w - 14} y={M_LABEL_Y} size={13} weight={700} anchor="end" color={s >= 3 ? C.accent : C.fg}>
          {capacity}
        </Label>
        <Meter
          value={s === 3 ? 0.8 : s === 4 ? 0.5 : 0.4}
          over={s === 3}
          status={s === 3 ? '目標を超えた → EC2 を増やす' : s === 4 ? '目標どおり' : '目標より低い'}
          on={s === 3 || s === 0}
          k={k}
        />
      </Svg>
    </div>
  )
}
