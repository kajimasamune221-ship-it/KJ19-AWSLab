import { C, Label, Svg, type FigureProps } from './kit'

/**
 * EC2・コンテナ・Fargate・Lambda で管理する範囲（静的な図）。
 * 横長のバーを 4 本、上から積む：① Amazon EC2 → ② Amazon ECS／EKS（EC2 の上）→ ③ AWS Fargate → ④ AWS Lambda。
 * 各バーは 1 行目にサービス名、2 行目に 4 つのマス（物理・仮想化／OS／サーバーの台数／アプリ・データ・権限）、
 * 3 行目に「動かす単位」、必要なら 4 行目に補足。マスには「自分」「AWS」の文字を入れ、色だけで区別しない。
 * 右端の「アプリ・データ・権限」はどの行でも自分なので太枠で強調する。
 * 下へ行くほど AWS が管理する範囲が広い（左端の下向きの矢印と、いちばん上の 1 行）。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

type Owner = 'self' | 'aws'

interface Row {
  no: string
  name: string
  /** 名前の右に添える一言 */
  desc?: string
  /** 物理・仮想化／OS／サーバーの台数／アプリ・データ・権限 の順 */
  cells: Owner[]
  unit: string
  note?: string
}

/** マスの見出し（最上段の上に 1 回だけ。長いものは 2 行） */
const COLS: string[][] = [['物理・仮想化'], ['OS'], ['サーバーの台数'], ['アプリ・データ・', '権限']]

const ROWS: Row[] = [
  { no: '①', name: 'Amazon EC2', cells: ['aws', 'self', 'self', 'self'], unit: '仮想サーバー' },
  {
    no: '②',
    name: 'Amazon ECS／Amazon EKS',
    desc: 'EC2 の上で動かす',
    cells: ['aws', 'self', 'self', 'self'],
    unit: '自分で管理する EC2 の上のコンテナ',
    note: 'コンテナの管理役〈コントロールプレーン〉も AWS。クラスターの EC2 は自分で管理',
  },
  {
    no: '③',
    name: 'AWS Fargate',
    desc: 'ECS・EKS のコンテナを、サーバーを管理せずに動かす',
    cells: ['aws', 'aws', 'aws', 'self'],
    unit: 'サーバーが見えないコンテナ（長く動く処理も可）',
    note: 'タスクの CPU とメモリは自分で指定',
  },
  {
    no: '④',
    name: 'AWS Lambda',
    cells: ['aws', 'aws', 'aws', 'self'],
    unit: '関数（イベントで動き、1 回の実行は最大 15 分）',
    note: 'メモリの量は自分で指定（コードとデータは自分）',
  },
]

const W = 560
/** 左端の下向きの矢印 */
const ARROW_X = 13
const BAR_X = 26
const BAR_W = W - BAR_X - 8
const PAD = 10
const CELL_X0 = BAR_X + PAD
const CELL_GAP = 6
const CELL_W = (BAR_W - PAD * 2 - CELL_GAP * 3) / 4
const CELL_H = 36
const cellX = (i: number) => CELL_X0 + i * (CELL_W + CELL_GAP)
const cellCx = (i: number) => cellX(i) + CELL_W / 2

const LEGEND_Y = 22
const HINT_Y = 50
/** 見出しの行（1 行なら中央、2 行なら上下） */
const HEAD_MID = 84
const BARS_TOP = 104
/** バーの中の行の位置（バーの上端からの差） */
const TITLE_DY = 23
const CELL_DY = 34
const UNIT_DY = CELL_DY + CELL_H + 21
const NOTE_DY = UNIT_DY + 18
const BAR_GAP = 10
const barH = (r: Row) => (r.note ? NOTE_DY + 12 : UNIT_DY + 12)

const BAR_Y = ROWS.reduce<number[]>((acc, _r, i) => {
  acc.push(i === 0 ? BARS_TOP : acc[i - 1] + barH(ROWS[i - 1]) + BAR_GAP)
  return acc
}, [])
const BARS_BOTTOM = BAR_Y[ROWS.length - 1] + barH(ROWS[ROWS.length - 1])
const FOOT_Y = BARS_BOTTOM + 26
const H = FOOT_Y + 14

/** 「自分」「AWS」のマス。right は右端の列（太枠） */
function Cell({ x, y, owner, right }: { x: number; y: number; owner: Owner; right: boolean }) {
  const self = owner === 'self'
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={CELL_W}
        height={CELL_H}
        rx={6}
        fill={self ? C.amberSoft : C.panel}
        stroke={self ? C.amber : C.line}
        strokeWidth={right ? 3.5 : self ? 1.6 : 1.2}
      />
      <Label x={x + CELL_W / 2} y={y + CELL_H / 2 + 5.5} size={15} weight={self ? 700 : 400} color={self ? C.fg : C.muted}>
        {self ? '自分' : 'AWS'}
      </Label>
    </g>
  )
}

export default function ComputeSpectrum(_props: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Amazon EC2・Amazon ECS／EKS・AWS Fargate・AWS Lambda の 4 本のバーで、物理・仮想化／OS／サーバーの台数／アプリ・データ・権限をどちらが管理するかを比べる図。下へ行くほど AWS が管理する範囲が広い"
      >
        {/* ---------- 凡例 ---------- */}
        <rect x={BAR_X} y={LEGEND_Y - 13} width={30} height={18} rx={4} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.6} />
        <Label x={BAR_X + 38} y={LEGEND_Y + 1} size={14} anchor="start">
          自分＝お客様が管理
        </Label>
        <rect x={BAR_X + 190} y={LEGEND_Y - 13} width={30} height={18} rx={4} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
        <Label x={BAR_X + 228} y={LEGEND_Y + 1} size={14} anchor="start">
          AWS＝AWS が管理
        </Label>
        <Label x={BAR_X} y={HINT_Y} size={14} weight={700} anchor="start" color={C.info}>
          ↓ 下へ行くほど AWS が管理する範囲が広い（運用の手間が減る）
        </Label>

        {/* ---------- マスの見出し（1 回だけ） ---------- */}
        {COLS.map((lines, i) =>
          lines.length === 1 ? (
            <Label key={i} x={cellCx(i)} y={HEAD_MID + 5} size={13} weight={700}>
              {lines[0]}
            </Label>
          ) : (
            <g key={i}>
              <Label x={cellCx(i)} y={HEAD_MID - 3} size={13} weight={700}>
                {lines[0]}
              </Label>
              <Label x={cellCx(i)} y={HEAD_MID + 13} size={13} weight={700}>
                {lines[1]}
              </Label>
            </g>
          ),
        )}

        {/* ---------- 左端の下向きの矢印 ---------- */}
        <line x1={ARROW_X} y1={BARS_TOP + 2} x2={ARROW_X} y2={BARS_BOTTOM - 2} stroke={C.info} strokeWidth={2.5} markerEnd="url(#arrow-info)" />

        {/* ---------- 4 本のバー ---------- */}
        {ROWS.map((r, ri) => {
          const y = BAR_Y[ri]
          return (
            <g key={r.name}>
              <rect x={BAR_X} y={y} width={BAR_W} height={barH(r)} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
              <text x={CELL_X0} y={y + TITLE_DY} fontSize={15} fontWeight={700} fill={C.fg}>
                {r.no} {r.name}
                {r.desc && (
                  <tspan dx={10} fontSize={13} fontWeight={400} fill={C.muted}>
                    {r.desc}
                  </tspan>
                )}
              </text>
              {r.cells.map((o, ci) => (
                <Cell key={ci} x={cellX(ci)} y={y + CELL_DY} owner={o} right={ci === 3} />
              ))}
              <text x={CELL_X0} y={y + UNIT_DY} fontSize={13} fill={C.muted}>
                動かす単位：
                <tspan fontWeight={700} fill={C.fg}>
                  {r.unit}
                </tspan>
              </text>
              {r.note && (
                <Label x={CELL_X0} y={y + NOTE_DY} size={12} anchor="start" color={C.muted}>
                  ※ {r.note}
                </Label>
              )}
            </g>
          )
        })}

        {/* ---------- 右端の列の注記 ---------- */}
        <Label x={W / 2 + 6} y={FOOT_Y} size={13} weight={700}>
          右端の列（アプリ・データ・権限）は、どの行でも「自分」が管理する
        </Label>
      </Svg>
    </div>
  )
}
