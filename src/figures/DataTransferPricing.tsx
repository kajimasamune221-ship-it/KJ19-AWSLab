import { Box, C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * データ転送の料金：どこを通ると料金がかかるか（静的な図）。
 * 上から下へ：インターネット（雲）→ リージョン A（AZ-a に EC2 2 台・AZ-c に EC2 1 台）→ リージョン B（EC2 1 台）。
 * 線は 5 本：① インターネット → EC2（受信）無料／② EC2 → インターネット（送信）料金／③ 同じ AZ の中（プライベート IP アドレス）無料／
 * ④ AZ をまたぐ 料金／⑤ リージョンをまたぐ 料金。
 * 無料＝細い実線＋「無料」、料金＝太い破線＋「料金」＋コインの印。色（無料＝緑、料金＝橙）は補助。
 * 図の下に同じ番号のバーを 5 本積んで 1 行ずつ説明し、最後にまとめの 1 行
 */

const W = 560

/** 見出しと凡例 */
const TITLE_Y = 22
const LEGEND_Y = 46

/** インターネット（雲） */
const CLOUD = { cx: 164, cy: 95, w: 232, h: 66 }
const CLOUD_BOTTOM = CLOUD.cy + CLOUD.h / 2

/** リージョン A の枠 */
const RA = { x: 14, y: 152, w: 532, h: 318 }
/** AZ の枠 */
const AZA = { x: 28, y: 190, w: 282, h: 262 }
const AZC = { x: 360, y: 190, w: 172, h: 262 }

/** EC2 の箱 */
const EC2_W = 112
const EC2_H = 48
const EC2_1 = { x: 108, y: 232 }
const EC2_2 = { x: 108, y: 360 }
const EC2_3 = { x: 390, y: 360 }
const EC2_4 = { x: 390, y: 516 }
const cx = (b: { x: number }) => b.x + EC2_W / 2

/** リージョン B の枠 */
const RB = { x: 14, y: 500, w: 532, h: 80 }

/** 線の位置 */
const L1_X = cx(EC2_1) - 20
const L2_X = cx(EC2_1) + 20
const L3_X = cx(EC2_1)
const L4_Y = EC2_2.y + EC2_H / 2
const L5_X = cx(EC2_3)

/** 説明のバー */
const BARS_TOP = RB.y + RB.h + 24
const BAR_X = 12
const BAR_R = W - 12
const BAR_H = 40
const NOTE_H = 22
const BAR_GAP = 8

interface Row {
  num: string
  text: string
  note?: string
  paid: boolean
}

const ROWS: Row[] = [
  { num: '①', text: 'インターネット → EC2（受信：入ってくる）', paid: false },
  { num: '②', text: 'EC2 → インターネット（送信：外へ出る）', paid: true },
  {
    num: '③',
    text: '同じ AZ の中、プライベート IP アドレスどうし',
    note: 'パブリック IP や Elastic IP アドレスを通すと、同じ AZ でも料金がかかる',
    paid: false,
  },
  { num: '④', text: 'AZ をまたぐ（AZ-a ↔ AZ-c）', paid: true },
  { num: '⑤', text: 'リージョンをまたぐ（リージョン A → リージョン B）', paid: true },
]

const rowH = (r: Row) => BAR_H + (r.note ? NOTE_H : 0)
const ROW_Y = ROWS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? BARS_TOP : ys[i - 1] + rowH(ROWS[i - 1]) + BAR_GAP], [])
const ROWS_BOTTOM = ROW_Y[ROWS.length - 1] + rowH(ROWS[ROWS.length - 1])
const SUMMARY_Y = ROWS_BOTTOM + 30
const H = SUMMARY_Y + 14

/** 雲の形（240×70 の下書きを、指定の大きさに合わせる） */
function Cloud({ cx: x, cy: y, w, h, label }: { cx: number; cy: number; w: number; h: number; label: string }) {
  const d = 'M46 64C16 64 8 42 32 34C26 12 62 4 80 22C94 0 136 0 150 20C174 4 212 12 206 36C234 38 236 64 204 64Z'
  return (
    <g>
      <path
        d={d}
        transform={`translate(${x - w / 2} ${y - h / 2}) scale(${w / 240} ${h / 70})`}
        fill={C.panel}
        stroke={C.line}
        strokeWidth={1.6}
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
      <Label x={x} y={y + 8} size={15} weight={700}>
        {label}
      </Label>
    </g>
  )
}

/** コインの印（通貨の記号・金額は書かない） */
function Coin({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.6} />
      <circle cx={x} cy={y} r={r * 0.52} fill="none" stroke={C.amber} strokeWidth={1.2} />
    </g>
  )
}

/** 無料の線：細い実線（緑） */
function FreeLine({ x1, y1, x2, y2, both = false }: { x1: number; y1: number; x2: number; y2: number; both?: boolean }) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={C.ok}
      strokeWidth={1.8}
      markerEnd="url(#arrow-ok)"
      markerStart={both ? 'url(#arrow-ok)' : undefined}
    />
  )
}

/** 料金の線：太い破線（橙） */
function PaidLine({ x1, y1, x2, y2, both = false }: { x1: number; y1: number; x2: number; y2: number; both?: boolean }) {
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={C.amber}
      strokeWidth={3.2}
      strokeDasharray="7 5"
      markerEnd="url(#dtp-arrow-amber)"
      markerStart={both ? 'url(#dtp-arrow-amber)' : undefined}
    />
  )
}

/** 線に添える「無料」「料金」の文字（料金にはコイン） */
function Tag({ x, y, paid, anchor = 'start', num }: { x: number; y: number; paid: boolean; anchor?: 'start' | 'end'; num: string }) {
  const word = paid ? '料金' : '無料'
  const text = `${num} ${word}`
  // コインは文字の右に 8 あけて置く。① などの丸数字は全角（1em）で描かれるので、全角の字に置きかえて幅を見積もる
  const textW = textWidth(`○ ${word}`, 13, true)
  const coinX = anchor === 'start' ? x + textW + 8 + 7 : x + 15
  return (
    <g>
      <Label x={x} y={y} size={13} weight={700} anchor={anchor} color={paid ? C.amber : C.ok}>
        {text}
      </Label>
      {paid && <Coin x={coinX} y={y - 5} />}
    </g>
  )
}

/** 右端のチップ（無料／料金＋コイン） */
function Chip({ x, y, paid }: { x: number; y: number; paid: boolean }) {
  const w = paid ? 78 : 56
  return (
    <g>
      <rect x={x - w} y={y} width={w} height={24} rx={12} fill={paid ? C.amberSoft : C.okSoft} stroke={paid ? C.amber : C.ok} strokeWidth={1.5} />
      <Label x={x - w + 10} y={y + 16.5} size={13} weight={700} anchor="start">
        {paid ? '料金' : '無料'}
      </Label>
      {paid && <Coin x={x - 14} y={y + 12} />}
    </g>
  )
}

function Ec2({ x, y }: { x: number; y: number }) {
  return <Box x={x} y={y} w={EC2_W} h={EC2_H} label="EC2" sub="インスタンス" fontSize={14} />
}

export default function DataTransferPricing(_props: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="データ転送の料金：インターネットから EC2 に入ってくる通信と、同じアベイラビリティーゾーンの中のプライベート IP アドレスどうしの通信は無料。インターネットへ出ていく通信、アベイラビリティーゾーンをまたぐ通信、リージョンをまたぐ通信には料金がかかる"
      >
        <defs>
          <marker id="dtp-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.amber} />
          </marker>
        </defs>

        {/* 見出しと凡例 */}
        <Label x={BAR_X} y={TITLE_Y} size={15} weight={700} anchor="start">
          データ転送の料金：どこを通ると料金がかかるか
        </Label>
        <line x1={BAR_X + 2} y1={LEGEND_Y - 5} x2={BAR_X + 36} y2={LEGEND_Y - 5} stroke={C.ok} strokeWidth={1.8} />
        <Label x={BAR_X + 44} y={LEGEND_Y} size={12.5} anchor="start">
          無料（細い実線）
        </Label>
        <line x1={190} y1={LEGEND_Y - 5} x2={224} y2={LEGEND_Y - 5} stroke={C.amber} strokeWidth={3.2} strokeDasharray="7 5" />
        <Label x={232} y={LEGEND_Y} size={12.5} anchor="start">
          料金（太い破線）
        </Label>
        <Coin x={232 + textWidth('料金（太い破線）', 12.5) + 8 + 7} y={LEGEND_Y - 5} />

        {/* インターネット */}
        <Cloud cx={CLOUD.cx} cy={CLOUD.cy} w={CLOUD.w} h={CLOUD.h} label="インターネット" />

        {/* リージョン A */}
        <rect x={RA.x} y={RA.y} width={RA.w} height={RA.h} rx={12} fill="none" stroke={C.line} strokeWidth={1.6} />
        <Label x={RA.x + RA.w - 12} y={RA.y + 22} size={14} weight={700} anchor="end">
          リージョン A
        </Label>
        {/* AZ-a・AZ-c */}
        <rect x={AZA.x} y={AZA.y} width={AZA.w} height={AZA.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="5 4" />
        <Label x={AZA.x + 12} y={AZA.y + 20} size={13} weight={700} anchor="start">
          AZ-a
        </Label>
        <rect x={AZC.x} y={AZC.y} width={AZC.w} height={AZC.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="5 4" />
        <Label x={AZC.x + 12} y={AZC.y + 20} size={13} weight={700} anchor="start">
          AZ-c
        </Label>

        {/* ① 受信（下向き）・② 送信（上向き） */}
        <FreeLine x1={L1_X} y1={CLOUD_BOTTOM} x2={L1_X} y2={EC2_1.y - 1} />
        <PaidLine x1={L2_X} y1={EC2_1.y} x2={L2_X} y2={CLOUD_BOTTOM + 1} />
        <Tag x={L1_X - 10} y={RA.y + 22} paid={false} anchor="end" num="①" />
        <Tag x={L2_X + 10} y={RA.y + 22} paid anchor="start" num="②" />

        {/* EC2 */}
        <Ec2 x={EC2_1.x} y={EC2_1.y} />
        <Ec2 x={EC2_2.x} y={EC2_2.y} />
        <Ec2 x={EC2_3.x} y={EC2_3.y} />

        {/* ③ 同じ AZ の中 */}
        <FreeLine x1={L3_X} y1={EC2_1.y + EC2_H + 1} x2={L3_X} y2={EC2_2.y - 1} both />
        {/* AZ-a の枠の右端に近いので、「プライベート」「IP アドレス」の 2 行に分ける */}
        <Tag x={L3_X + 12} y={EC2_1.y + EC2_H + 28} paid={false} num="③" />
        <Label x={L3_X + 12} y={EC2_1.y + EC2_H + 45} size={11.5} anchor="start" color={C.muted}>
          プライベート
        </Label>
        <Label x={L3_X + 12} y={EC2_1.y + EC2_H + 60} size={11.5} anchor="start" color={C.muted}>
          IP アドレス
        </Label>

        {/* ④ AZ をまたぐ */}
        <PaidLine x1={EC2_2.x + EC2_W + 1} y1={L4_Y} x2={EC2_3.x - 1} y2={L4_Y} both />
        <Tag x={EC2_2.x + EC2_W + 8} y={L4_Y - 10} paid num="④" />

        {/* ⑤ リージョンをまたぐ */}
        <PaidLine x1={L5_X} y1={EC2_3.y + EC2_H + 1} x2={L5_X} y2={EC2_4.y - 1} />
        <Tag x={L5_X + 12} y={RB.y - 10} paid num="⑤" />

        {/* リージョン B */}
        <rect x={RB.x} y={RB.y} width={RB.w} height={RB.h} rx={12} fill="none" stroke={C.line} strokeWidth={1.6} />
        <Label x={RB.x + 14} y={RB.y + RB.h / 2 + 5} size={14} weight={700} anchor="start">
          リージョン B
        </Label>
        <Ec2 x={EC2_4.x} y={EC2_4.y} />

        {/* 説明のバー */}
        {ROWS.map((r, i) => {
          const y = ROW_Y[i]
          return (
            <g key={r.num}>
              <rect x={BAR_X} y={y} width={BAR_R - BAR_X} height={rowH(r)} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
              <text x={BAR_X + 14} y={y + 25} fontSize={13} fill={C.fg}>
                <tspan fontWeight={700} fontSize={15}>
                  {r.num}
                </tspan>
                <tspan dx={6}>{r.text}</tspan>
              </text>
              <Chip x={BAR_R - 10} y={y + 8} paid={r.paid} />
              {r.note && (
                <Label x={BAR_X + 14} y={y + 47} size={12} anchor="start" color={C.muted}>
                  {r.note}
                </Label>
              )}
            </g>
          )
        })}

        <Label x={BAR_X} y={SUMMARY_Y} size={14} weight={700} anchor="start">
          入ってくるのは無料。外へ出る・AZ やリージョンをまたぐと料金
        </Label>
      </Svg>
    </div>
  )
}
