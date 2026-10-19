import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 一括請求（AWS Organizations）の図（静的な図）。上から下へ 2 段。
 * 上段：組織のツリーを字下げした縦の一覧で描く：組織（ルート）→ 管理アカウント／OU：本番（EC 本番・分析）／OU：開発（開発・検証）。
 *       メンバーアカウントの行の右端に「請求 ↑」の印を付け、ツリーの右側を通る 1 本の縦の矢印で管理アカウントへまとめる。
 * 下段：利用量の合算。アカウントごとの短い横棒（どれも段階 1 で止まる）と、4 本をつないだ「組織の合計」の棒（段階 3 まで届く）。
 *       段階は色に加えて模様と帯の上の文字で区別し、量・単価・割引率の数値は書かない。
 * 最後に、リザーブドインスタンスと Savings Plans の割引も共有される旨の 1 行
 */

const W = 560

// ---------------- 上段：組織のツリー ----------------
interface Node {
  label: string
  /** ラベルのあとに小さく添える */
  sub?: string
  level: 0 | 1 | 2
  kind: 'root' | 'mgmt' | 'ou' | 'member'
}

const NODES: Node[] = [
  { label: '組織（ルート）', level: 0, kind: 'root' },
  { label: '管理アカウント', sub: '（支払いをまとめる・請求書は 1 通）', level: 1, kind: 'mgmt' },
  { label: 'OU：本番', sub: '（組織単位）', level: 1, kind: 'ou' },
  { label: 'EC 本番', sub: '（メンバーアカウント）', level: 2, kind: 'member' },
  { label: '分析', level: 2, kind: 'member' },
  { label: 'OU：開発', level: 1, kind: 'ou' },
  { label: '開発', level: 2, kind: 'member' },
  { label: '検証', level: 2, kind: 'member' },
]

const TREE_TITLE_Y = 22
const TREE_TOP = 40
const ROW_H = 28
const ROW_GAP = 7
const INDENT = 28
const ROW_X0 = 14
/** 行の箱の右端（右側に請求をまとめる矢印の通り道を空ける） */
const ROW_R = 492
/** 請求をまとめる縦の矢印の x */
const COLLECT_X = 524
const rowY = (i: number) => TREE_TOP + i * (ROW_H + ROW_GAP)
const rowX = (n: Node) => ROW_X0 + n.level * INDENT
const midY = (i: number) => rowY(i) + ROW_H / 2
const TREE_BOTTOM = rowY(NODES.length - 1) + ROW_H

/** 「請求 ↑」の印 */
const BILL_W = 62
const BILL_H = 20

// ---------------- 下段：利用量の合算 ----------------
const SEC2_TOP = TREE_BOTTOM + 44
const HEAD2_Y = SEC2_TOP
const EX_Y1 = HEAD2_Y + 21
const EX_Y2 = EX_Y1 + 17

/** 帯（段階）の範囲 */
const BAND_X0 = 140
const BANDS = [
  { label: '段階 1', sub: '単価が高い', x0: BAND_X0, x1: 290, pattern: 'none' as const },
  { label: '段階 2', sub: '', x0: 290, x1: 420, pattern: 'hatch' as const },
  { label: '段階 3', sub: '単価が低い', x0: 420, x1: 546, pattern: 'dots' as const },
]
const BAND_TOP = EX_Y2 + 16
const BAND_HEAD_H = 40

/** アカウントごとの利用量（棒の長さ。どれも段階 1 の幅 150 より短い） */
const USAGE = [
  { name: 'EC 本番', len: 72 },
  { name: '分析', len: 104 },
  { name: '開発', len: 58 },
  { name: '検証', len: 90 },
]
const BAR_H = 18
const BAR_GAP = 9
const BARS_TOP = BAND_TOP + BAND_HEAD_H + 8
const barY = (i: number) => BARS_TOP + i * (BAR_H + BAR_GAP)
const SUM_LABEL_Y = barY(USAGE.length) + 2
const TOTAL_Y = SUM_LABEL_Y + 16
const TOTAL_H = 22
const BAND_BOTTOM = TOTAL_Y + TOTAL_H + 12
const CAPTION_Y = BAND_BOTTOM + 26
const FOOT_Y1 = CAPTION_Y + 26
const FOOT_Y2 = FOOT_Y1 + 17
const H = FOOT_Y2 + 12

/** 木の枝（親の行の下から縦に下ろし、子の行へ横に枝を出す） */
function Branches({ parent, children }: { parent: number; children: number[] }) {
  const p = NODES[parent]
  const vx = rowX(p) + 14
  const last = children[children.length - 1]
  return (
    <g stroke={C.line} strokeWidth={1.5} fill="none">
      <line x1={vx} y1={rowY(parent) + ROW_H} x2={vx} y2={midY(last)} />
      {children.map((c) => (
        <line key={c} x1={vx} y1={midY(c)} x2={rowX(NODES[c])} y2={midY(c)} />
      ))}
    </g>
  )
}

function Row({ n, i }: { n: Node; i: number }) {
  const x = rowX(n)
  const y = rowY(i)
  const mgmt = n.kind === 'mgmt'
  const ou = n.kind === 'ou'
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={ROW_R - x}
        height={ROW_H}
        rx={7}
        fill={mgmt ? C.accentSoft : ou ? C.panel : C.bg}
        stroke={mgmt ? C.accent : C.line}
        strokeWidth={mgmt ? 2.2 : 1.4}
      />
      <text x={x + 12} y={y + 19} fontSize={n.kind === 'root' || mgmt ? 14 : 13} fontWeight={700} fill={C.fg}>
        {n.label}
        {n.sub && (
          <tspan fontSize={12} fontWeight={400} fill={C.muted}>
            {n.sub}
          </tspan>
        )}
      </text>
      {n.kind === 'member' && (
        <g>
          <rect x={ROW_R - 8 - BILL_W} y={y + (ROW_H - BILL_H) / 2} width={BILL_W} height={BILL_H} rx={BILL_H / 2} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.4} />
          <Label x={ROW_R - 8 - BILL_W / 2} y={y + ROW_H / 2 + 4.5} size={12} weight={700} color={C.accent}>
            請求 ↑
          </Label>
          {/* 右側の縦の矢印へつなぐ */}
          <line x1={ROW_R} y1={midY(i)} x2={COLLECT_X} y2={midY(i)} stroke={C.accent} strokeWidth={1.6} />
        </g>
      )}
    </g>
  )
}

function Band({ b }: { b: (typeof BANDS)[number] }) {
  const fill = b.pattern === 'hatch' ? 'url(#cb-hatch)' : b.pattern === 'dots' ? 'url(#cb-dots)' : 'none'
  const soft = b.pattern === 'hatch' ? C.infoSoft : b.pattern === 'dots' ? C.okSoft : 'none'
  const cx = (b.x0 + b.x1) / 2
  return (
    <g>
      {soft !== 'none' && <rect x={b.x0} y={BAND_TOP} width={b.x1 - b.x0} height={BAND_BOTTOM - BAND_TOP} fill={soft} fillOpacity={0.55} />}
      {fill !== 'none' && <rect x={b.x0} y={BAND_TOP} width={b.x1 - b.x0} height={BAND_BOTTOM - BAND_TOP} fill={fill} />}
      {/* 模様の上の文字が読めるよう、見出しの後ろに下地を敷く */}
      {fill !== 'none' && <rect x={cx - 40} y={BAND_TOP + 4} width={80} height={b.sub ? 35 : 20} rx={5} fill={C.bg} fillOpacity={0.85} />}
      <Label x={cx} y={BAND_TOP + 18} size={13} weight={700}>
        {b.label}
      </Label>
      {b.sub && (
        <Label x={cx} y={BAND_TOP + 34} size={11.5} color={C.muted}>
          {b.sub}
        </Label>
      )}
    </g>
  )
}

export default function ConsolidatedBilling(_props: FigureProps) {
  const MGMT = 1
  const LAST_MEMBER = NODES.length - 1
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="AWS Organizations の一括請求：組織の中のメンバーアカウントの請求は管理アカウントに 1 通にまとまる。料金の段階（ボリューム割引）は組織の合計の利用量で数えるので、アカウントごとでは段階 1 に収まる量でも、合算すると単価の安い段階 3 まで届く。リザーブドインスタンスと Savings Plans の割引も組織の中で共有される"
      >
        <defs>
          <pattern id="cb-hatch" width={8} height={8} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1={0} y1={0} x2={0} y2={8} stroke={C.info} strokeWidth={1.2} strokeOpacity={0.45} />
          </pattern>
          <pattern id="cb-dots" width={8} height={8} patternUnits="userSpaceOnUse">
            <circle cx={4} cy={4} r={1.4} fill={C.ok} fillOpacity={0.6} />
          </pattern>
        </defs>

        {/* ---------- 上段：組織のツリーと請求のまとまり ---------- */}
        <Label x={ROW_X0} y={TREE_TITLE_Y} size={15} weight={700} anchor="start">
          組織のアカウントと、請求のまとまり方
        </Label>
        <Branches parent={0} children={[1, 2, 5]} />
        <Branches parent={2} children={[3, 4]} />
        <Branches parent={5} children={[6, 7]} />
        {NODES.map((n, i) => (
          <Row key={n.label} n={n} i={i} />
        ))}
        {/* 右側を通る 1 本の縦の矢印：メンバーアカウントの請求を管理アカウントへ */}
        <line x1={COLLECT_X} y1={midY(LAST_MEMBER)} x2={COLLECT_X} y2={midY(MGMT)} stroke={C.accent} strokeWidth={2.2} />
        <line x1={COLLECT_X} y1={midY(MGMT)} x2={ROW_R + 2} y2={midY(MGMT)} stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
        <text
          x={COLLECT_X + 18}
          y={(midY(2) + midY(LAST_MEMBER)) / 2}
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          fill={C.accent}
          style={{ writingMode: 'vertical-rl' }}
        >
          まとめて 1 通
        </text>

        {/* ---------- 下段：利用量の合算 ---------- */}
        <Label x={ROW_X0} y={HEAD2_Y} size={15} weight={700} anchor="start">
          料金の段階は、組織の合計の量で数える
        </Label>
        <Label x={ROW_X0} y={EX_Y1} size={12.5} anchor="start" color={C.muted}>
          例：S3 の保存量やインターネットへのデータ転送量のように、
        </Label>
        <Label x={ROW_X0 + 26} y={EX_Y2} size={12.5} anchor="start" color={C.muted}>
          使う量が増えると単価が下がる料金
        </Label>

        {BANDS.map((b) => (
          <Band key={b.label} b={b} />
        ))}
        {/* 帯の区切りの線 */}
        {BANDS.slice(1).map((b) => (
          <line key={b.label} x1={b.x0} y1={BAND_TOP} x2={b.x0} y2={BAND_BOTTOM} stroke={C.line} strokeWidth={1.3} strokeDasharray="5 4" />
        ))}
        <Label x={BAND_X0 - 8} y={BAND_TOP + 18} size={11.5} anchor="end" color={C.muted}>
          使う量 →
        </Label>

        {/* アカウントごとの利用量 */}
        {USAGE.map((u, i) => (
          <g key={u.name}>
            <Label x={BAND_X0 - 10} y={barY(i) + BAR_H / 2 + 4.5} size={13} anchor="end">
              {u.name}
            </Label>
            <rect x={BAND_X0} y={barY(i)} width={u.len} height={BAR_H} rx={3} fill={C.info} />
          </g>
        ))}
        <Label x={BAND_X0 - 10} y={SUM_LABEL_Y + 6} size={11.5} anchor="end" color={C.muted}>
          4 つを足す ↓
        </Label>
        {/* 組織の合計：4 本をつないだ 1 本 */}
        <Label x={BAND_X0 - 10} y={TOTAL_Y + TOTAL_H / 2 + 4.5} size={13} anchor="end" weight={700}>
          組織の合計
        </Label>
        {USAGE.reduce<{ x: number; els: JSX.Element[] }>(
          (acc, u) => {
            acc.els.push(
              <g key={u.name}>
                <rect x={acc.x} y={TOTAL_Y} width={u.len - 2} height={TOTAL_H} rx={2} fill={C.info} />
                <Label x={acc.x + (u.len - 2) / 2} y={TOTAL_Y + TOTAL_H / 2 + 4} size={11.5} weight={700} color={C.bg}>
                  {u.name}
                </Label>
              </g>,
            )
            acc.x += u.len
            return acc
          },
          { x: BAND_X0, els: [] },
        ).els}

        <Label x={ROW_X0} y={CAPTION_Y} size={14} weight={700} anchor="start">
          合算すると、単価の安い段階に早く届く（ボリューム割引）
        </Label>
        <Label x={ROW_X0} y={FOOT_Y1} size={12.5} anchor="start" color={C.muted}>
          リザーブドインスタンスと Savings Plans の割引も、組織の中のアカウントで共有される
        </Label>
        <Label x={ROW_X0} y={FOOT_Y2} size={12.5} anchor="start" color={C.muted}>
          （管理アカウントで共有を止めることもできる）
        </Label>
      </Svg>
    </div>
  )
}
