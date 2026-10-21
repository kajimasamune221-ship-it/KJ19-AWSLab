import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * ストリーミングデータの分析の流れ（5コマ）。上から下への流れ図：
 * データの発生源 → Amazon Kinesis Data Streams（シャード）→ Amazon Data Firehose → Amazon S3（データレイク）
 * → AWS Glue データカタログ → Amazon Athena → Amazon Quick Sight（旧称 Amazon QuickSight）
 * 0 発生源 → 1 Kinesis Data Streams（ほかの読み手も） → 2 Data Firehose（ほかの届け先も）
 * → 3 S3・Glue・Athena（Athena は S3 のデータを直接読む） → 4 Quick Sight（グラフ）
 * そのコマの段を強調し、まだ出てこない段はうすく描く。右の列にそのコマの補足（読み手・届け先・グラフ）
 *
 * 文字は 14 以上（段の名前は 15）。左の列（本線）が幅 300、右の列（補足）が幅 210。
 * スマホでは最小幅 440 で少しだけ横にスクロールさせ、文字が小さくなりすぎないようにする（本線は画面に収まり、補足の列を横に見る）
 */
const W = 560
/** スマホでの最小幅。本線（左の列）は画面に収まり、右の補足の列は横にスクロールして見る */
const MIN_W = 440
const MX = 12
const MW = 284
const MR = MX + MW
const MCX = MX + MW / 2
const RX = 338
const RW = W - 12 - RX
/** S3 → Athena の脇道（右） */
const LANE_X = 314

interface Rect {
  x: number
  y: number
  w: number
  h: number
}
const row = (y: number, h: number): Rect => ({ x: MX, y, w: MW, h })
const SRC = row(12, 64)
const KDS = row(112, 104)
const FH = row(252, 74)
const S3 = row(360, 58)
const GLUE = row(452, 58)
const ATH = row(544, 58)
const QS = row(636, 58)
const H = QS.y + QS.h + 12

/**
 * 発生源の段の小さな札（14 の文字）。幅は kit の textWidth ＋左右 10、札のあいだ 8。
 * 角の丸みは小さめ（両端を半円にすると、字の端の上下が丸みの線に近づく）
 */
const SRC_CHIPS = ['センサー', 'スマホのアプリ', 'ログ'].reduce<{ t: string; x: number; w: number }[]>((out, t) => {
  const prev = out[out.length - 1]
  out.push({ t, x: prev ? prev.x + prev.w + 8 : 14, w: Math.ceil(textWidth(t, 14)) + 20 })
  return out
}, [])

/** 段の状態：今のコマ／もう通った／まだ */
type Phase = 'now' | 'past' | 'future'
const phaseOf = (step: number, at: number | number[]): Phase => {
  const list = Array.isArray(at) ? at : [at]
  if (list.includes(step)) return 'now'
  return Math.min(...list) < step ? 'past' : 'future'
}

/** 流れ図の段（箱） */
function Stage({ r, phase, children, k }: { r: Rect; phase: Phase; children: ReactNode; k: number }) {
  const now = phase === 'now'
  return (
    <motion.g initial={false} animate={{ opacity: phase === 'future' ? 0.35 : 1 }} transition={{ duration: 0.3 * k }}>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill={now ? C.accentSoft : C.panel} stroke={now ? C.accent : C.line} strokeWidth={now ? 2.8 : 1.5} />
      {children}
    </motion.g>
  )
}

/** 段の名前（1行目）と説明（2行目・3行目） */
function Texts({ r, title, lines, top = 23 }: { r: Rect; title: string; lines: { t: string; muted?: boolean; bold?: boolean }[]; top?: number }) {
  return (
    <g>
      <Label x={r.x + 14} y={r.y + top} size={15} weight={700} anchor="start">
        {title}
      </Label>
      {lines.map((l, i) => (
        <Label key={l.t} x={r.x + 14} y={r.y + top + 19 + i * 19} size={14} weight={l.bold ? 700 : 400} anchor="start" color={l.muted ? C.muted : C.fg}>
          {l.t}
        </Label>
      ))}
    </g>
  )
}

/** 段と段のあいだの下向きの矢印と、その横の言葉 */
function Down({ from, to, label, phase }: { from: Rect; to: Rect; label: string; phase: Phase }) {
  const now = phase === 'now'
  const y1 = from.y + from.h + 2
  const y2 = to.y - 3
  return (
    <motion.g initial={false} animate={{ opacity: phase === 'future' ? 0.35 : 1 }}>
      <line x1={MCX} y1={y1} x2={MCX} y2={y2} stroke={now ? C.accent : C.line} strokeWidth={now ? 2.8 : 1.8} markerEnd={`url(#${now ? 'arrow-accent' : 'arrow'})`} />
      <Label x={MCX + 12} y={(y1 + y2) / 2 + 5} size={14} weight={now ? 700 : 400} anchor="start" color={now ? C.fg : C.muted}>
        {label}
      </Label>
    </motion.g>
  )
}

/** 矢印の上を流れ続けるデータの点（矢印の先の手前で消える。動きを減らす設定では止めて並べる） */
function Stream({ x, y1, y2, active, k }: { x: number; y1: number; y2: number; active: boolean; k: number }) {
  const n = 2
  const size = 9
  const end = y2 - 14 - size
  const color = active ? C.accent : C.muted
  return (
    <g>
      {Array.from({ length: n }, (_, i) =>
        k ? (
          <motion.rect
            key={i}
            x={x - size / 2}
            width={size}
            height={size}
            rx={2}
            fill={color}
            stroke={C.bg}
            strokeWidth={1.5}
            initial={{ y: y1, opacity: 0 }}
            animate={{ y: [y1, end], opacity: [0, 1, 1, 0] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: 'linear', delay: (i * 1.1) / n, times: [0, 0.15, 0.8, 1] }}
          />
        ) : (
          <rect key={i} x={x - size / 2} y={y1 + i * ((end - y1) / Math.max(1, n - 1))} width={size} height={size} rx={2} fill={color} stroke={C.bg} strokeWidth={1.5} />
        ),
      )}
    </g>
  )
}

/** 右の列の、横向きの矢印 */
function Side({ x1, x2, y, active }: { x1: number; x2: number; y: number; active: boolean }) {
  return <line x1={x1} y1={y} x2={x2} y2={y} stroke={active ? C.accent : C.line} strokeWidth={active ? 2.6 : 1.8} markerEnd={`url(#${active ? 'arrow-accent' : 'arrow'})`} />
}

/** 右の列の小さな箱（読み手・届け先） */
function SideBox({ r, title, sub, active }: { r: Rect; title: string; sub: string; active: boolean }) {
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={8} fill={active ? C.bg : C.panel} stroke={active ? C.accent : C.line} strokeWidth={active ? 2 : 1.4} />
      <Label x={r.x + 12} y={r.y + 19} size={14} weight={700} anchor="start">
        {title}
      </Label>
      <Label x={r.x + 12} y={r.y + 38} size={14} anchor="start" color={active ? C.fg : C.muted}>
        {sub}
      </Label>
    </g>
  )
}

/** 右の列のまとまり（そのコマから出し、あとのコマでは残す） */
function Extra({ show, k, children }: { show: boolean; k: number; children: ReactNode }) {
  if (!show) return null
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.2 * k }}>
      {children}
    </motion.g>
  )
}

export default function KinesisPipeline({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(4, step))
  const p = (at: number | number[]) => phaseOf(s, at)

  const consumer1: Rect = { x: RX, y: KDS.y, w: RW, h: 48 }
  const consumer2: Rect = { x: RX, y: KDS.y + 56, w: RW, h: 48 }
  const dest: Rect = { x: RX, y: FH.y + 2, w: RW, h: 70 }
  const chart: Rect = { x: RX, y: QS.y - 8, w: RW, h: QS.h + 16 }

  return (
    <Svg
      w={W}
      h={H}
      minWidth={MIN_W}
      title="ストリーミングデータを Amazon Kinesis Data Streams で受け取り、Amazon Data Firehose で Amazon S3 に届け、AWS Glue データカタログと Amazon Athena で分析して Amazon Quick Sight でグラフにするまでの流れ"
    >
      {/* ---------- 0 データの発生源 ---------- */}
      <Stage r={SRC} phase={p(0)} k={k}>
        <Label x={SRC.x + 14} y={SRC.y + 23} size={15} weight={700} anchor="start">
          データの発生源
        </Label>
        {SRC_CHIPS.map((c) => (
          <g key={c.t}>
            <rect x={SRC.x + c.x} y={SRC.y + 33} width={c.w} height={24} rx={8} fill={C.bg} stroke={s === 0 ? C.accent : C.line} strokeWidth={1.4} />
            <Label x={SRC.x + c.x + c.w / 2} y={SRC.y + 50.3} size={14}>
              {c.t}
            </Label>
          </g>
        ))}
      </Stage>
      <Extra show k={k}>
        <Label x={RX} y={SRC.y + 28} size={14} weight={700} anchor="start" color={s === 0 ? C.accent : C.muted}>
          毎秒たくさん・絶え間なく
        </Label>
        <Label x={RX} y={SRC.y + 49} size={14} anchor="start" color={s === 0 ? C.fg : C.muted}>
          （ストリーミングデータ）
        </Label>
      </Extra>
      <Down from={SRC} to={KDS} label="送り続ける" phase={s === 0 ? 'now' : 'past'} />
      <Stream x={MCX} y1={SRC.y + SRC.h + 4} y2={KDS.y - 4} active={s <= 1} k={k} />

      {/* ---------- 1 Kinesis Data Streams ---------- */}
      <Stage r={KDS} phase={p(1)} k={k}>
        <Texts r={KDS} title="Amazon Kinesis Data Streams" lines={[{ t: '届いた順に並べて受け取り、ためておく', muted: s !== 1 }]} />
        {[0, 1, 2].map((i) => {
          const x = KDS.x + 12 + i * 88
          return (
            <g key={i}>
              <rect x={x} y={KDS.y + 58} width={82} height={34} rx={6} fill={C.bg} stroke={s === 1 ? C.accent : C.line} strokeWidth={1.4} />
              <Label x={x + 41} y={KDS.y + 80} size={14} weight={700}>
                シャード {i + 1}
              </Label>
            </g>
          )
        })}
      </Stage>
      <Extra show={s >= 1} k={k}>
        <Label x={RX} y={KDS.y - 8} size={14} weight={700} anchor="start" color={s === 1 ? C.accent : C.muted}>
          読み手（ほぼリアルタイム）
        </Label>
        <Side x1={MR + 2} x2={RX - 3} y={consumer1.y + consumer1.h / 2} active={s === 1} />
        <Side x1={MR + 2} x2={RX - 3} y={consumer2.y + consumer2.h / 2} active={s === 1} />
        <SideBox r={consumer1} title="AWS Lambda" sub="異常をすぐ通知する" active={s === 1} />
        <SideBox r={consumer2} title="ほかの読み手のアプリ" sub="ランキングを更新する" active={s === 1} />
      </Extra>
      <Down from={KDS} to={FH} label="読み手の1つ" phase={p(2)} />

      {/* ---------- 2 Data Firehose ---------- */}
      <Stage r={FH} phase={p(2)} k={k}>
        <Texts
          r={FH}
          title="Amazon Data Firehose"
          lines={[
            { t: '（旧称 Kinesis Data Firehose）', muted: true },
            { t: '読み手のプログラムは不要', bold: s === 2, muted: s < 2 },
          ]}
        />
      </Stage>
      <Extra show={s >= 2} k={k}>
        <Side x1={MR + 2} x2={RX - 3} y={dest.y + dest.h / 2} active={s === 2} />
        <rect x={dest.x} y={dest.y} width={dest.w} height={dest.h} rx={8} fill={s === 2 ? C.bg : C.panel} stroke={s === 2 ? C.accent : C.line} strokeWidth={s === 2 ? 2 : 1.4} />
        <Label x={dest.x + 12} y={dest.y + 20} size={14} anchor="start" color={C.muted}>
          ほかの届け先
        </Label>
        <Label x={dest.x + 12} y={dest.y + 40} size={14} weight={700} anchor="start">
          Amazon Redshift
        </Label>
        <Label x={dest.x + 12} y={dest.y + 60} size={14} anchor="start">
          OpenSearch Service など
        </Label>
      </Extra>
      <Down from={FH} to={S3} label="自動で届ける" phase={p(2)} />
      {s >= 2 && <Stream x={MCX} y1={FH.y + FH.h + 4} y2={S3.y - 4} active={s === 2} k={k} />}

      {/* ---------- 3 S3・Glue・Athena ---------- */}
      <Stage r={S3} phase={p(3) === 'future' && s === 2 ? 'past' : p(3)} k={k}>
        <Texts r={S3} title="Amazon S3" lines={[{ t: 'データレイク：形式を問わずためる', muted: s < 3 }]} />
      </Stage>
      <Down from={S3} to={GLUE} label="クローラーで調べる" phase={p(3)} />
      <Stage r={GLUE} phase={p(3)} k={k}>
        <Texts r={GLUE} title="AWS Glue データカタログ" lines={[{ t: '表の定義（列の名前・置き場所）を登録', muted: s < 3 }]} />
      </Stage>
      <Down from={GLUE} to={ATH} label="表の定義を使う" phase={p(3)} />
      <Stage r={ATH} phase={p(3)} k={k}>
        <Texts r={ATH} title="Amazon Athena" lines={[{ t: 'SQL でそのまま分析（サーバー不要）', muted: s < 3 }]} />
      </Stage>
      {/* S3 → Athena：データは S3 に置いたまま、Athena が直接読む */}
      <motion.g initial={false} animate={{ opacity: s < 3 ? 0.35 : 1 }}>
        <path
          d={`M${MR + 2} ${S3.y + S3.h / 2}H${LANE_X}V${ATH.y + ATH.h / 2}H${MR + 4}`}
          fill="none"
          stroke={s === 3 ? C.accent : C.line}
          strokeWidth={s === 3 ? 2.6 : 1.8}
          strokeDasharray="6 4"
          markerEnd={`url(#${s === 3 ? 'arrow-accent' : 'arrow'})`}
        />
      </motion.g>
      <Extra show={s >= 3} k={k}>
        <Label x={LANE_X + 12} y={GLUE.y + 21} size={14} weight={700} anchor="start" color={s === 3 ? C.accent : C.muted}>
          データは S3 に置いたまま
        </Label>
        <Label x={LANE_X + 12} y={GLUE.y + 41} size={14} anchor="start" color={s === 3 ? C.fg : C.muted}>
          Athena が直接読む
        </Label>
      </Extra>
      <Down from={ATH} to={QS} label="結果をグラフに" phase={p(4)} />

      {/* ---------- 4 Quick Sight ---------- */}
      <Stage r={QS} phase={p(4)} k={k}>
        <Texts r={QS} title="Amazon Quick Sight" lines={[{ t: '（旧称 Amazon QuickSight）', muted: true }]} />
      </Stage>
      <Extra show={s >= 4} k={k}>
        <Side x1={MR + 2} x2={RX - 3} y={QS.y + QS.h / 2} active />
        <rect x={chart.x} y={chart.y} width={chart.w} height={chart.h} rx={8} fill={C.bg} stroke={C.accent} strokeWidth={2} />
        <Label x={chart.x + 12} y={chart.y + 20} size={14} weight={700} anchor="start">
          グラフ・ダッシュボード
        </Label>
        <line x1={chart.x + 12} y1={chart.y + chart.h - 10} x2={chart.x + chart.w - 12} y2={chart.y + chart.h - 10} stroke={C.line} strokeWidth={1.4} />
        {[14, 22, 18, 30, 36].map((bh, i) => (
          <motion.rect
            key={i}
            x={chart.x + 20 + i * 36}
            width={22}
            rx={2}
            fill={C.accent}
            initial={{ y: chart.y + chart.h - 10, height: 0 }}
            animate={{ y: chart.y + chart.h - 10 - bh, height: bh }}
            transition={{ duration: 0.5 * k, delay: (0.3 + i * 0.08) * k }}
          />
        ))}
      </Extra>
    </Svg>
  )
}
