import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * AWS Step Functions のステートマシン（6コマ）。上から下への流れ図：
 * 開始 → 在庫の確認（Lambda）→ ひし形「在庫あり？」→ はい：支払い（Lambda）→ 発送（Lambda）→ 成功。
 * ひし形の「いいえ」は右の小さな箱「入荷待ちの連絡」へ。支払いの箱には、自分に戻る輪の矢印（Retry）と、
 * 右の小さな箱「注文の取り消し」へ向かう点線（Catch）。順番・分岐・再試行は実線、Catch（失敗したときの行き先）だけ点線。
 * 注文の札「注文 #1024」が、今のステップの左に付いて進む。
 * 0 全体を薄く出す → 1 在庫の確認 → 支払いへ札が進む（結果を渡す）→ 2 「いいえ」の枝（注文 #1025：在庫なし）
 * → 3 支払いがエラー：Retry（輪の矢印の上に 1 回目・2 回目の時計。右に時計の見方）→ 4 失敗：Catch で取り消しへ（実行の履歴の表）→ 5 まとめ（順番・分岐・再試行・エラー処理）
 * 各箱の状態は色に加えて「成功」「失敗」「再試行中」の文字で示す。幅 560（スマホでは縮小して横にスクロールしない。ほかの図と同じ倍率）
 */

const W = 560
/** 札（注文 #1024）の列のまん中 */
const TK_X = 50
/** 主の流れの箱 */
const MX = 100
const MW = 180
const MCX = MX + MW / 2
/** 右の列（例外の箱・注記・履歴） */
const RX = 314
const RW = 196

const START = { y: 34, h: 30 }
const INV = { y: 88, h: 50 }
const DIA = { cy: 196, hw: 72, hh: 30 }
const PAY = { y: 258, h: 50 }
const SHIP = { y: 340, h: 50 }
const END = { y: 420, h: 30 }
/** 名前と補足の 2 行が詰まりすぎないよう、取り消しの箱と同じ高さ（48）にする */
const WAIT = { x: RX, y: 196, w: RW, h: 48 }
/**
 * 状態の札（右上）と補足（下）が近づかない高さ（補足が長く、札の下まで伸びるため。札の下の辺から補足の字の上端まで 6 ほど）。
 * 上の端は、コマ 4 の時計の見方の行と「Catch」の文字のあいだが 12 ほどあく高さ（発送の箱とほぼ同じ高さ）
 */
const CANCEL = { x: RX, y: 344, w: RW, h: 52 }
/** Retry の輪（支払いの箱の右上） */
const LOOP = { outX: 300, topY: 238, inX: 240 }
/** 「いいえ」の枝が下へ折れる x（輪の右の辺より左。縦の区間は輪より上で終わる） */
const NO_X = 296
/** コマ 4 の時計：輪の上の辺に乗せる（矢印は右から左へ進むので、右が 1 回目・左が 2 回目） */
const CLOCK1 = { x: LOOP.outX - 14, y: LOOP.topY, r: 7 }
const CLOCK2 = { x: LOOP.inX + 16, y: LOOP.topY, r: 9 }
/** Catch の点線：支払いの箱の右の辺（下寄り）から出て、主の列と右の列のあいだを下り、取り消しの箱へ
 *  （箱の下から出すと、すぐ下の「発送」の箱の中を通ってしまうため） */
const CATCH = { fromY: PAY.y + 40, x: 292, y: CANCEL.y + 24 }
/** 実行の履歴（取り消しの箱の 10 下）。図の下のまとめの 1 行は、履歴の下の辺から字の上の端まで 12 ほどあける */
const HIST = { x: RX, y: CANCEL.y + CANCEL.h + 10, w: W - RX - 10, h: 84 }
const CAPTION_Y = HIST.y + HIST.h + 24
const H = CAPTION_Y + 12

const LAST = 5

type Status = '成功' | '失敗' | '再試行中' | '実行中' | undefined

interface Frame {
  /** 札 A（注文 #1024）の位置（主の流れの何番目か：0 在庫の確認 … 4 成功） */
  tokenA: 0 | 1 | 2 | 3 | 4
  tokenANote?: string
  tokenADim?: boolean
  /** 札 B（注文 #1025）を出すか */
  tokenB?: boolean
  inv?: Status
  pay?: Status
  payNote?: string
  ship?: Status
  wait?: Status
  cancel?: Status
  /** 強調する線 */
  hi: 'none' | 'pass' | 'no' | 'retry' | 'catch' | 'all'
  caption: string
}

const FRAMES: Frame[] = [
  { tokenA: 0, hi: 'none', caption: '手順（順番・分岐・再試行・失敗したとき）を、ステートマシンの定義に書く' },
  { tokenA: 2, inv: '成功', pay: '実行中', hi: 'pass', caption: 'ステートマシンが順番を管理し、前のステップの結果を次のステップへ渡す' },
  { tokenA: 2, tokenADim: true, tokenB: true, inv: '成功', wait: '実行中', hi: 'no', caption: '結果（在庫なし）を見て、Choice が進む先を切り替える' },
  { tokenA: 2, inv: '成功', pay: '再試行中', payNote: '一時的なエラー（応答なし）', hi: 'retry', caption: '一時的なエラーは、間隔を広げながら自動で再試行する（指数バックオフ）' },
  { tokenA: 2, tokenANote: '失敗', inv: '成功', pay: '失敗', payNote: '3 回再試行しても失敗', cancel: '成功', hi: 'catch', caption: '再試行しても失敗 → Catch で決めたステップへ。履歴でどこで失敗したか分かる' },
  { tokenA: 4, inv: '成功', pay: '成功', ship: '成功', hi: 'all', caption: '各 Lambda 関数は自分の仕事だけを書けばよい（流れの制御は Step Functions）' },
]

/** 札 A の位置（主の流れの左） */
const TOKEN_Y = [INV.y + INV.h / 2, DIA.cy, PAY.y + PAY.h / 2, SHIP.y + SHIP.h / 2, END.y + END.h / 2] as const

/**
 * コマ 4 の時計の見方（右の列の 1 行）：時計（小）「1 回目：少し待つ」 時計（大）「2 回目：2 倍待つ」。
 * 位置は kit の textWidth（広めの見積もり）で決め、文字と次の時計のあいだは 9 あける。
 * 1 行が右の列（RX〜）に収まらないので、時計の小は Catch の点線（x=292）と右の列のあいだから始める（右端は見積もりで 549。図の幅 560 の内）。
 * 字は補足なので 12（12.5 では右端が図の端から 3 ほどになる）。縦は、上の「（設定の例）…」と下の「Catch」のまん中あたり（y）に置く
 */
const LEGEND = (() => {
  const size = 12
  const y = PAY.y + 46
  const text1 = '1 回目：少し待つ'
  const text2 = '2 回目：2 倍待つ'
  const c1 = { x: 308 + CLOCK1.r, r: CLOCK1.r }
  const t1 = c1.x + c1.r + 5
  const c2 = { x: t1 + textWidth(text1, size, true) + 9 + CLOCK2.r, r: CLOCK2.r }
  const t2 = c2.x + c2.r + 5
  return { size, y, text1, text2, c1, t1, c2, t2 }
})()

const statusTone = (s: Status): 'ok' | 'warn' | 'amber' | 'accent' => (s === '成功' ? 'ok' : s === '失敗' ? 'warn' : s === '再試行中' ? 'amber' : 'accent')

/** 状態の札の高さ。字（12）の上下に 4 以上の余白が残る */
const CHIP_H = 22
/** 状態の札（箱の右上）。幅は文字の幅（textWidth）＋左右 10（丸い端でも字の角と縁のあいだが 4 ほど残る） */
function StatusChip({ x, y, status, k }: { x: number; y: number; status: Status; k: number }) {
  if (!status) return null
  const tone = statusTone(status)
  const w = Math.ceil(textWidth(status, 12, true)) + 20
  return (
    <motion.g key={status} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.5 * k }}>
      <rect x={x - w} y={y} width={w} height={CHIP_H} rx={CHIP_H / 2} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.4} />
      <Label x={x - w / 2} y={y + CHIP_H / 2 + 4.56} size={12} weight={700}>
        {status}
      </Label>
    </motion.g>
  )
}

/** ステップの箱（名前・補足・状態の札） */
function Step({
  x,
  y,
  w,
  h,
  title,
  sub,
  status,
  note,
  k,
}: {
  x: number
  y: number
  w: number
  h: number
  title: string
  sub: string
  status: Status
  /** 補足の代わりに出す注意（赤） */
  note?: string
  k: number
}) {
  const tone = statusTone(status)
  const active = !!status
  return (
    <g>
      <motion.rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={8}
        initial={false}
        animate={{ strokeWidth: active ? 2.6 : 1.5 }}
        fill={active ? C[`${tone}Soft` as const] : C.panel}
        stroke={active ? C[tone] : C.line}
      />
      <Label x={x + 12} y={y + 21} size={14} weight={700} anchor="start">
        {title}
      </Label>
      {/* 補足は、札（y+5〜y+27）の下の辺から字の上端まで 4 以上、箱の下の辺まで 4 以上あける（補足が札の下まで伸びることがある） */}
      <Label x={x + 12} y={y + h - 7} size={12} anchor="start" weight={note ? 700 : 400} color={note ? C.warn : C.muted}>
        {note ?? sub}
      </Label>
      <StatusChip x={x + w - 8} y={y + 5} status={status} k={k} />
    </g>
  )
}

/** 丸い端の箱（開始・成功） */
function Pill({ y, h, text, active, tone }: { y: number; h: number; text: string; active: boolean; tone: 'accent' | 'ok' }) {
  const w = 96
  return (
    <g>
      <rect x={MCX - w / 2} y={y} width={w} height={h} rx={h / 2} fill={active ? C[`${tone}Soft` as const] : C.bg} stroke={active ? C[tone] : C.fg} strokeWidth={active ? 2.6 : 1.6} />
      <Label x={MCX} y={y + h / 2 + 5} size={14} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 主の流れの縦の矢印 */
function VArrow({ y1, y2, active }: { y1: number; y2: number; active: boolean }) {
  return (
    <line x1={MCX} y1={y1 + 2} x2={MCX} y2={y2 - 3} stroke={active ? C.accent : C.fg} strokeWidth={active ? 3 : 2.2} markerEnd={`url(#${active ? 'arrow-accent' : 'arrow'})`} />
  )
}

/** 時計の印 */
function Clock({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y} r={r} fill={C.bg} />
      <path d={`M${x} ${y - r * 0.6} V${y} H${x + r * 0.55}`} />
    </g>
  )
}

/** 注文の札（Token と同じ見た目。下に短い注記を付けられる） */
function OrderTag({ x, y, label, note, dim, k, from }: { x: number; y: number; label: string; note?: string; dim?: boolean; k: number; from?: { x: number; y: number } }) {
  /** 文字の幅（textWidth）＋左右 10 */
  const w = Math.ceil(textWidth(label, 12.5, true)) + 20
  const h = 24
  return (
    <motion.g
      initial={from ? { x: from.x - w / 2, y: from.y - h / 2, opacity: k ? 0 : 1 } : false}
      animate={{ x: x - w / 2, y: y - h / 2, opacity: dim ? 0.4 : 1 }}
      transition={{ duration: 0.9 * k, ease: 'easeInOut' }}
    >
      <rect width={w} height={h} rx={6} fill={C.accent} />
      <text x={w / 2} y={h / 2 + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.bg}>
        {label}
      </text>
      {note && (
        <text x={w / 2} y={h + 15} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.warn}>
          {note}
        </text>
      )}
    </motion.g>
  )
}

/** まとめのコマの小さなチップ（順番・分岐…）。幅は文字の幅＋左右 11（丸い端でも字の角と縁のあいだが 4 ほど残る） */
function KeyChip({ x, y, text, k }: { x: number; y: number; text: string; k: number }) {
  const w = Math.ceil(textWidth(text, 12.5, true)) + 22
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.8 * k }}>
      <rect x={x - w / 2} y={y - 11} width={w} height={22} rx={11} fill={C.infoSoft} stroke={C.info} strokeWidth={1.5} />
      <Label x={x} y={y + 4.5} size={12.5} weight={700} color={C.fg}>
        {text}
      </Label>
    </motion.g>
  )
}

/** 実行の履歴（小さな表） */
function History({ k }: { k: number }) {
  const rows: [string, string, 'ok' | 'warn'][] = [
    ['在庫の確認', '成功', 'ok'],
    ['支払い', '再試行 3 回 → 失敗', 'warn'],
    ['注文の取り消し', '成功', 'ok'],
  ]
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.9 * k }}>
      <rect x={HIST.x} y={HIST.y} width={HIST.w} height={HIST.h} rx={8} fill={C.bg} stroke={C.line} strokeWidth={1.3} />
      <Label x={HIST.x + 10} y={HIST.y + 17} size={12.5} weight={700} anchor="start">
        実行の履歴
      </Label>
      <Label x={HIST.x + HIST.w - 10} y={HIST.y + 17} size={11.5} anchor="end" color={C.muted}>
        ステップ名・結果
      </Label>
      <line x1={HIST.x + 8} y1={HIST.y + 24} x2={HIST.x + HIST.w - 8} y2={HIST.y + 24} stroke={C.line} strokeWidth={1} />
      {rows.map(([name, result, tone], i) => {
        const y = HIST.y + 40 + i * 18
        return (
          <g key={name}>
            <Label x={HIST.x + 10} y={y} size={12.5} anchor="start">
              {name}
            </Label>
            <Label x={HIST.x + 112} y={y} size={12.5} anchor="start" weight={700} color={C[tone]}>
              {result}
            </Label>
          </g>
        )
      })}
    </motion.g>
  )
}

export default function StepFunctionsFlow({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(LAST, step))
  const f = FRAMES[s]
  const faint = s === 0
  const diaRight = MCX + DIA.hw
  const noColor = f.hi === 'no' ? C.info : C.line
  const retryColor = f.hi === 'retry' ? C.amber : C.line
  const catchColor = f.hi === 'catch' ? C.warn : C.line

  return (
    // 横にスクロールしない大きさにする（kit の「横にスクロールできます」の案内は隠す）
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="AWS Step Functions のステートマシン：開始 → 在庫の確認 → 在庫あり？ → 支払い → 発送 → 成功の流れ図。在庫が無ければ入荷待ちの連絡へ分岐し、支払いの一時的なエラーは Retry で再試行、それでも失敗したら Catch で注文の取り消しへ進む。注文の札が今のステップの横に付いて進む"
      >
        <defs>
          {/* Retry の輪の矢印の先（kit に無い amber 色） */}
          <marker id="sf-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.amber} />
          </marker>
        </defs>
        <Label x={10} y={20} size={13.5} weight={700} anchor="start">
          ステートマシン（手順の定義）
        </Label>
        {/* 「いいえ」の枝（Choice）と Retry の輪も実線なので、点線は Catch だけと書く */}
        <Label x={W - 10} y={20} size={12} anchor="end" color={C.muted}>
          実線＝順番・分岐・再試行／点線＝Catch（失敗したとき）
        </Label>

        <motion.g initial={false} animate={{ opacity: faint ? 0.5 : 1 }} transition={{ duration: 0.4 * k }}>
          {/* ---------- 主の流れ ---------- */}
          <Pill y={START.y} h={START.h} text="開始" active={false} tone="accent" />
          <VArrow y1={START.y + START.h} y2={INV.y} active={f.hi === 'all'} />
          <Step x={MX} y={INV.y} w={MW} h={INV.h} title="在庫の確認" sub="Lambda 関数を呼ぶ" status={f.inv} k={k} />
          <VArrow y1={INV.y + INV.h} y2={DIA.cy - DIA.hh} active={f.hi === 'pass' || f.hi === 'all'} />
          {f.hi === 'pass' && (
            <Label x={MCX + 10} y={DIA.cy - DIA.hh - 9} size={13} weight={700} anchor="start" color={C.accent}>
              結果を渡す
            </Label>
          )}

          {/* ひし形：在庫あり？ */}
          <polygon
            points={`${MCX},${DIA.cy - DIA.hh} ${diaRight},${DIA.cy} ${MCX},${DIA.cy + DIA.hh} ${MCX - DIA.hw},${DIA.cy}`}
            fill={f.hi === 'no' ? C.infoSoft : C.panel}
            stroke={f.hi === 'no' ? C.info : C.line}
            strokeWidth={f.hi === 'no' ? 2.6 : 1.5}
          />
          <Label x={MCX} y={DIA.cy + 5} size={14} weight={700}>
            在庫あり？
          </Label>
          <Label x={MCX - DIA.hw - 2} y={DIA.cy - DIA.hh + 2} size={11.5} anchor="end" color={C.muted}>
            Choice
          </Label>

          <VArrow y1={DIA.cy + DIA.hh} y2={PAY.y} active={f.hi === 'pass' || f.hi === 'all'} />
          <Label x={MCX + 10} y={PAY.y - 10} size={13} weight={700} anchor="start">
            はい
          </Label>

          {/* いいえ → 入荷待ちの連絡（折れ線） */}
          <polyline
            points={`${diaRight + 2},${DIA.cy} ${NO_X},${DIA.cy} ${NO_X},${WAIT.y + 22} ${WAIT.x - 3},${WAIT.y + 22}`}
            fill="none"
            stroke={noColor}
            strokeWidth={f.hi === 'no' ? 3 : 1.8}
            markerEnd={`url(#${f.hi === 'no' ? 'arrow-info' : 'arrow'})`}
          />
          <Label x={diaRight + 6} y={DIA.cy - 7} size={13} weight={700} anchor="start" color={f.hi === 'no' ? C.info : C.fg}>
            いいえ
          </Label>
          <Step x={WAIT.x} y={WAIT.y} w={WAIT.w} h={WAIT.h} title="入荷待ちの連絡" sub="在庫が無いときだけ" status={f.wait} k={k} />

          {/* 支払い */}
          <Step x={MX} y={PAY.y} w={MW} h={PAY.h} title="支払い" sub="Lambda 関数を呼ぶ" status={f.pay} note={f.payNote} k={k} />

          {/* Retry：自分に戻る輪の矢印（右上） */}
          <path
            d={`M${MX + MW} ${PAY.y + 14}H${LOOP.outX}V${LOOP.topY}H${LOOP.inX}V${PAY.y - 3}`}
            fill="none"
            stroke={retryColor}
            strokeWidth={f.hi === 'retry' ? 3 : 1.8}
            markerEnd={`url(#${f.hi === 'retry' ? 'sf-arrow-amber' : 'arrow'})`}
          />
          <Label x={RX} y={PAY.y + 4} size={13} weight={700} anchor="start" color={f.hi === 'retry' ? C.amber : C.fg}>
            Retry：最大 3 回・間隔を 2 倍ずつ
          </Label>
          <Label x={RX} y={PAY.y + 21} size={12} anchor="start" color={C.muted}>
            （設定の例）一時的なエラーならやり直す
          </Label>

          {/* Catch：注文の取り消しへ（点線） */}
          <polyline
            points={`${MX + MW},${CATCH.fromY} ${CATCH.x},${CATCH.fromY} ${CATCH.x},${CATCH.y} ${CANCEL.x - 3},${CATCH.y}`}
            fill="none"
            stroke={catchColor}
            strokeWidth={f.hi === 'catch' ? 3 : 1.8}
            strokeDasharray="6 5"
            markerEnd={`url(#${f.hi === 'catch' ? 'arrow-warn' : 'arrow'})`}
          />
          <Label x={CATCH.x + 6} y={CANCEL.y - 8} size={13} weight={700} anchor="start" color={f.hi === 'catch' ? C.warn : C.fg}>
            Catch
          </Label>
          <Step x={CANCEL.x} y={CANCEL.y} w={CANCEL.w} h={CANCEL.h} title="注文の取り消し" sub="再試行しても失敗したとき" status={f.cancel} k={k} />

          {/* 発送 → 成功 */}
          <VArrow y1={PAY.y + PAY.h} y2={SHIP.y} active={f.hi === 'all'} />
          <Step x={MX} y={SHIP.y} w={MW} h={SHIP.h} title="発送" sub="Lambda 関数を呼ぶ" status={f.ship} k={k} />
          <VArrow y1={SHIP.y + SHIP.h} y2={END.y} active={f.hi === 'all'} />
          <Pill y={END.y} h={END.h} text="成功" active={f.hi === 'all'} tone="ok" />
        </motion.g>

        {/* ---------- コマ 4：再試行の時計（間隔が広がる） ----------
            時計は輪の矢印の上の辺に置く（矢印の向きの順に 1 回目→2 回目で、だんだん大きく）。
            右の列には同じ大きさの時計で、どちらが何回目かの見方を添える */}
        {f.hi === 'retry' && (
          <motion.g key="clocks" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.6 * k }}>
            <Clock x={CLOCK1.x} y={CLOCK1.y} r={CLOCK1.r} color={C.amber} />
            <Clock x={CLOCK2.x} y={CLOCK2.y} r={CLOCK2.r} color={C.amber} />
            <Clock x={LEGEND.c1.x} y={LEGEND.y} r={LEGEND.c1.r} color={C.amber} />
            <Label x={LEGEND.t1} y={LEGEND.y + 4.5} size={LEGEND.size} anchor="start" weight={700}>
              {LEGEND.text1}
            </Label>
            <Clock x={LEGEND.c2.x} y={LEGEND.y} r={LEGEND.c2.r} color={C.amber} />
            <Label x={LEGEND.t2} y={LEGEND.y + 4.5} size={LEGEND.size} anchor="start" weight={700}>
              {LEGEND.text2}
            </Label>
          </motion.g>
        )}

        {/* ---------- コマ 5：実行の履歴 ---------- */}
        {f.hi === 'catch' && <History k={k} />}

        {/* ---------- コマ 6：定義に書けること ---------- */}
        {f.hi === 'all' && (
          <g>
            <KeyChip x={TK_X} y={INV.y + INV.h / 2} text="順番" k={k} />
            <KeyChip x={TK_X} y={DIA.cy} text="分岐" k={k} />
            <KeyChip x={TK_X} y={PAY.y + 13} text="再試行" k={k} />
            <KeyChip x={TK_X} y={PAY.y + 39} text="エラー処理" k={k} />
          </g>
        )}

        {/* ---------- 注文の札 ---------- */}
        <OrderTag x={TK_X} y={TOKEN_Y[f.tokenA]} label="注文 #1024" note={f.tokenANote} dim={f.tokenADim} k={k} />
        {f.tokenB && <OrderTag x={TK_X} y={DIA.cy} label="注文 #1025" note="在庫なし" k={k} from={{ x: TK_X, y: TOKEN_Y[0] }} />}

        {/* ---------- 説明 ---------- */}
        <Label x={W / 2} y={CAPTION_Y} size={13.5} weight={700} color={f.hi === 'catch' ? C.warn : C.fg}>
          {f.caption}
        </Label>
      </Svg>
    </div>
  )
}
