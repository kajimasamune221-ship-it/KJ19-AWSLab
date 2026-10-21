import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * データレイクの流れ（静的な図）。上から下へ 5 段：
 * ① 取り込み（AWS DataSync・Amazon Data Firehose・AWS Transfer Family の 3 つの箱を 1 行に）
 * → ② Amazon S3（データレイク。raw/ と curated/ の 2 つのフォルダ）
 * → ③ AWS Glue（クローラーがスキーマを見つけて Glue データカタログに表として登録。ETL ジョブが CSV を Parquet に変えて curated/ へ＝②へ戻る矢印）
 * → ④ 分析（Amazon Athena・Amazon EMR・Amazon Redshift の 3 つの箱を 1 行に。鍵の印＝Lake Formation の権限が効く）
 * → ⑤ Amazon Quick Sight（グラフ・ダッシュボード）
 * ②〜④ を点線の大きな枠で囲み、枠の見出しに AWS Lake Formation（だれが何を見られるかをまとめて決める）。
 * ① の 3 つの箱からは 1 本の集める線で ② へ下りる。下りる線は左端（raw/ の上）に置き、Lake Formation の見出しはその右から書く。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560

// ---- ① 取り込み ----
const IN_HEAD_Y = 20
/** 3 つの箱は Lake Formation の枠と同じ左右の端（8〜552）にそろえる */
const IN_BOX = { y: 28, h: 76, w: 176, gap: 8, x0: 8 }
const inX = (i: number) => IN_BOX.x0 + i * (IN_BOX.w + IN_BOX.gap)
const IN_BOTTOM = IN_BOX.y + IN_BOX.h
/** ① から ② へ集める線（横の線の y と、下りる線の x。下りる線は raw/ のフォルダの上に着く） */
const BUS_Y = IN_BOTTOM + 12
const BUS_X = 60

// ---- Lake Formation の枠 ----
const LF = { x: 8, y: 138 }
const INNER_X = 22
const INNER_W = W - INNER_X * 2
const INNER_TX = INNER_X + 14
/** Lake Formation の見出しの x（左の下りる線をよけて、その右から書く） */
const LF_TX = BUS_X + 16

// ---- ② Amazon S3 ----
const S3 = { y: LF.y + 50, h: 80 }
const S3_BOTTOM = S3.y + S3.h
// ---- ③ AWS Glue ----
const GLUE = { y: S3_BOTTOM + 56, h: 104 }
const GLUE_BOTTOM = GLUE.y + GLUE.h
/** ② → ③ の下向きの矢印（クローラー）と ③ → ② の上向きの矢印（ETL）の x */
const CRAWL_X = 120
const ETL_X = 360
// ---- ④ 分析 ----
const AN_BOX = { y: GLUE_BOTTOM + 38, h: 78, w: 168, gap: 6 }
const anX = (i: number) => INNER_X + i * (AN_BOX.w + AN_BOX.gap)
const AN_BOTTOM = AN_BOX.y + AN_BOX.h
const LOCK_NOTE_Y = AN_BOTTOM + 20
const LF_BOTTOM = LOCK_NOTE_Y + 12
// ---- ⑤ Quick Sight ----
const QS = { y: LF_BOTTOM + 34, h: 60 }
const H = QS.y + QS.h + 8

/** 下向きの矢印の x（③ → ④、④ → ⑤） */
const FLOW_X = 140

interface Service {
  name: string
  subs: string[]
}
const INGEST: Service[] = [
  { name: 'AWS DataSync', subs: ['社内のファイルサーバーから', 'オンラインで転送'] },
  { name: 'Amazon Data Firehose', subs: ['旧称 Kinesis Data Firehose', 'ストリーミングデータを自動で', 'S3 へ。形式の変換もできる'] },
  { name: 'AWS Transfer Family', subs: ['取引先から SFTP で受け取る'] },
]
const ANALYZE: Service[] = [
  { name: 'Amazon Athena', subs: ['サーバーレスの SQL', 'カタログの表を', 'そのまま検索'] },
  { name: 'Amazon EMR', subs: ['Spark などの', '大規模な処理', '（分散処理の基盤）'] },
  { name: 'Amazon Redshift', subs: ['データウェアハウス', 'Redshift Spectrum で', 'S3 を直接読む'] },
]

/** サービスの箱（名前＋補足の行） */
function ServiceBox({ x, y, w, h, s, lock = false }: { x: number; y: number; w: number; h: number; s: Service; lock?: boolean }) {
  const cx = x + w / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <Label x={cx} y={y + 19} size={13} weight={700}>
        {s.name}
      </Label>
      {s.subs.map((t, i) => (
        <Label key={t} x={cx} y={y + 36 + i * 15} size={11.5} color={C.fg}>
          {t}
        </Label>
      ))}
      {lock && <Lock x={x + w - 20} y={y + 6} color={C.amber} />}
    </g>
  )
}

/** 鍵の印（x, y は左上。12 × 14） */
function Lock({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      <path d={`M${x + 3} ${y + 6}v-2.5a3 3 0 0 1 6 0v2.5`} fill="none" stroke={color} strokeWidth={1.8} />
      <rect x={x} y={y + 6} width={12} height={8} rx={2} fill={color} />
    </g>
  )
}

/** フォルダ（つまみ付きの箱） */
function Folder({ x, y, w, h, label }: { x: number; y: number; w: number; h: number; label: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w * 0.32} height={10} rx={3} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.4} />
      <rect x={x} y={y + 5} width={w} height={h - 5} rx={4} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.4} />
      <Label x={x + w / 2} y={y + 5 + (h - 5) / 2 + 4.5} size={12.5} weight={700}>
        {label}
      </Label>
    </g>
  )
}

/** 横長のバー（段）。見出しの右に 1 行の説明 */
function Bar({ y, h, title, desc, children }: { y: number; h: number; title: string; desc: string; children?: ReactNode }) {
  return (
    <g>
      <rect x={INNER_X} y={y} width={INNER_W} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <text x={INNER_TX} y={y + 22} fontSize={15} fontWeight={700} fill={C.fg}>
        {title}
        <tspan dx={8} fontSize={12.5} fontWeight={400} fill={C.muted}>
          {desc}
        </tspan>
      </text>
      {children}
    </g>
  )
}

/** 小さなチップ（クローラー・ETL ジョブ） */
function Chip({ x, y, w, text }: { x: number; y: number; w: number; text: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={24} rx={12} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.4} />
      <Label x={x + w / 2} y={y + 16.5} size={12.5} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 縦の矢印（下向きが既定）と、その右の説明（1〜2 行） */
function VArrow({ x, y1, y2, lines, up = false }: { x: number; y1: number; y2: number; lines: string[]; up?: boolean }) {
  const mid = (y1 + y2) / 2
  return (
    <g>
      <line x1={x} y1={up ? y2 : y1} x2={x} y2={up ? y1 + 3 : y2 - 3} stroke={C.fg} strokeWidth={2} markerEnd="url(#arrow)" />
      {lines.map((t, i) => (
        <Label key={t} x={x + 12} y={mid + 4.5 + (i - (lines.length - 1) / 2) * 18} size={12.5} anchor="start" color={C.fg}>
          {t}
        </Label>
      ))}
    </g>
  )
}

export default function DataLake(_: FigureProps) {
  const glueRow1 = GLUE.y + 36
  const glueRow2 = GLUE.y + 70
  /** Glue データカタログの箱（右端は ③ のバーの右の辺から 10 離す） */
  const catX = INNER_TX + 192
  const catW = 300
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="データレイクの流れ：AWS DataSync・Amazon Data Firehose・AWS Transfer Family で取り込んだデータを Amazon S3 の raw/ に置き、AWS Glue のクローラーがスキーマを見つけて Glue データカタログに登録、ETL ジョブが Parquet に変えて curated/ へ。Amazon Athena・Amazon EMR・Amazon Redshift で分析し、Amazon Quick Sight でグラフにする。S3 から分析までを AWS Lake Formation の権限で守る"
      >
        {/* ---------- ① 取り込み ---------- */}
        <text x={IN_BOX.x0} y={IN_HEAD_Y} fontSize={14} fontWeight={700} fill={C.fg}>
          ① 取り込み
          <tspan dx={8} fontSize={12.5} fontWeight={400} fill={C.muted}>
            社内・ストリーミング・取引先からデータを集める
          </tspan>
        </text>
        {INGEST.map((s, i) => (
          <ServiceBox key={s.name} x={inX(i)} y={IN_BOX.y} w={IN_BOX.w} h={IN_BOX.h} s={s} />
        ))}
        {/* 3 つの箱から集めて ② へ下りる線 */}
        <path
          d={`M${inX(0) + IN_BOX.w / 2} ${IN_BOTTOM}V${BUS_Y}M${inX(1) + IN_BOX.w / 2} ${IN_BOTTOM}V${BUS_Y}M${inX(2) + IN_BOX.w / 2} ${IN_BOTTOM}V${BUS_Y}M${inX(2) + IN_BOX.w / 2} ${BUS_Y}H${BUS_X}V${S3.y - 3}`}
          fill="none"
          stroke={C.fg}
          strokeWidth={2}
          strokeLinejoin="round"
          markerEnd="url(#arrow)"
        />
        <Label x={BUS_X + 10} y={LF.y - 7} size={12.5} anchor="start" color={C.fg}>
          届いたデータを raw/ に置く
        </Label>

        {/* ---------- AWS Lake Formation の枠（②〜④） ---------- */}
        <rect x={LF.x} y={LF.y} width={W - LF.x * 2} height={LF_BOTTOM - LF.y} rx={12} fill="none" stroke={C.amber} strokeWidth={1.8} strokeDasharray="7 5" />
        <text x={LF_TX} y={LF.y + 20} fontSize={13.5} fontWeight={700} fill={C.fg}>
          AWS Lake Formation
          <tspan dx={8} fontSize={12.5} fontWeight={400} fill={C.muted}>
            ②〜④ をまとめて守る
          </tspan>
        </text>
        <Label x={LF_TX} y={LF.y + 38} size={12.5} anchor="start" color={C.fg}>
          データベース・表・列・行の単位で、だれが何を見られるかをまとめて決める
        </Label>

        {/* ---------- ② Amazon S3 ---------- */}
        <Bar y={S3.y} h={S3.h} title="② Amazon S3（データレイク）" desc="形式を問わず、安く、たくさんためる">
          {/* curated/ の名前のほうが長いので、右のフォルダを広くする */}
          <Folder x={INNER_TX} y={S3.y + 36} w={228} h={34} label="raw/（届いたまま）" />
          <Folder x={INNER_TX + 240} y={S3.y + 36} w={252} h={34} label="curated/（整えたデータ・Parquet）" />
        </Bar>

        {/* ② → ③：クローラー／③ → ②：ETL ジョブ */}
        <VArrow x={CRAWL_X} y1={S3_BOTTOM + 2} y2={GLUE.y} lines={['クローラーが S3 のデータを調べる', '（データの形＝スキーマを見つける）']} />
        <VArrow x={ETL_X} y1={S3_BOTTOM} y2={GLUE.y - 2} lines={['ETL ジョブが整えて置く', '（CSV → Parquet）']} up />

        {/* ---------- ③ AWS Glue ---------- */}
        <Bar y={GLUE.y} h={GLUE.h} title="③ AWS Glue" desc="データを調べて整える（サーバーレスの ETL）">
          <Chip x={INNER_TX} y={glueRow1} w={92} text="クローラー" />
          <line x1={INNER_TX + 96} y1={glueRow1 + 12} x2={catX - 3} y2={glueRow1 + 12} stroke={C.fg} strokeWidth={2} markerEnd="url(#arrow)" />
          {/* 矢印の線の上（矢じりの手前）の真ん中に置き、矢じりに字がかからないようにする */}
          <Label x={(INNER_TX + 96 + catX - 14) / 2} y={glueRow1 + 5} size={11.5} color={C.fg}>
            表として登録
          </Label>
          <rect x={catX} y={glueRow1} width={catW} height={24} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1.4} />
          <text x={catX + catW / 2} y={glueRow1 + 16.5} textAnchor="middle" fontSize={12.5} fill={C.fg}>
            <tspan fontWeight={700}>Glue データカタログ</tspan>（表の定義：列・置き場所）
          </text>
          <Chip x={INNER_TX} y={glueRow2} w={92} text="ETL ジョブ" />
          <Label x={INNER_TX + 104} y={glueRow2 + 16.5} size={12.5} anchor="start" color={C.fg}>
            CSV を Parquet に変えて curated/ へ置く（上の矢印で ② へ）
          </Label>
        </Bar>

        {/* ③ → ④ */}
        <VArrow x={FLOW_X} y1={GLUE_BOTTOM + 2} y2={AN_BOX.y} lines={['カタログの表を使って、S3 のデータを検索・処理する']} />

        {/* ---------- ④ 分析 ---------- */}
        {ANALYZE.map((s, i) => (
          <ServiceBox key={s.name} x={anX(i)} y={AN_BOX.y} w={AN_BOX.w} h={AN_BOX.h} s={s} lock />
        ))}
        <Lock x={INNER_X + 2} y={LOCK_NOTE_Y - 12} color={C.amber} />
        <Label x={INNER_X + 20} y={LOCK_NOTE_Y} size={12.5} anchor="start" color={C.fg}>
          ＝ Lake Formation の権限が効く（許された表・列・行だけ見える）
        </Label>

        {/* ④ → ⑤ */}
        <VArrow x={FLOW_X} y1={LF_BOTTOM + 2} y2={QS.y} lines={['結果をグラフに']} />

        {/* ---------- ⑤ Amazon Quick Sight ---------- */}
        <Bar y={QS.y} h={QS.h} title="⑤ Amazon Quick Sight" desc="（旧称 Amazon QuickSight）">
          <Label x={INNER_TX} y={QS.y + 45} size={13} anchor="start">
            グラフ・ダッシュボードで見る・共有する
          </Label>
          {/* 小さな棒グラフ */}
          <line x1={INNER_X + INNER_W - 126} y1={QS.y + QS.h - 12} x2={INNER_X + INNER_W - 14} y2={QS.y + QS.h - 12} stroke={C.line} strokeWidth={1.4} />
          {[16, 26, 20, 34, 40].map((bh, i) => (
            <rect key={i} x={INNER_X + INNER_W - 118 + i * 21} y={QS.y + QS.h - 12 - bh} width={14} height={bh} rx={2} fill={C.accent} />
          ))}
        </Bar>
      </Svg>
    </div>
  )
}
