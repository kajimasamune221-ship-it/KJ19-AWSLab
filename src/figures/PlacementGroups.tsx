import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * プレイスメントグループの 3 種類（静的な図）。3 つの区画を上から積む：
 * ラックは縦長の箱（上に見出し帯）で、中のインスタンスは 1 列に縦に積む（実際のラックの棚のように）。
 * ① クラスター：1 つの AZ の中で、ネットワークの近い場所にまとめる。2 本のラックにインスタンスをぎっしり詰め、ラックのあいだを太い線（低遅延・高速なネットワーク）
 * ② パーティション：グループに分け、パーティションごとに別のラック。3 本のラックの上に「パーティション 1〜3」の札、各ラックに 2 台。ラックのあいだに区切りの線
 * ③ 分散：1 台ずつ別のラック。4 本のラックに 1 台ずつ、右端に「…最大 7」
 * 各区画の右上に「1 つの AZ だけ」「複数の AZ 可」のチップ。区画は色に加えて見出しの文字（①②③と名前）で区別する。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

type Tone = 'accent' | 'info' | 'ok'

const W = 560
const X = 8
const PW = W - X * 2
const TOP = 8
/** 凡例の高さ（「EC2＝インスタンス」の行と「縦長の箱＝ラック…」の行の 2 行） */
const LEGEND_H = 48
/** 区画の見出し（名前＋一言）の高さ */
const HEAD_H = 54
/** ラック（縦長の箱）の幅と高さ（中のインスタンス 4 台が、見出し帯の線・下の辺と 5 ほどあく高さ） */
const RACK_W = 66
const RACK_H = 114
/** ラックの見出し帯の高さ（見出し〈11.5〉の字の上下と、箱の上の辺・帯の下の線のあいだが 5 ほどあく高さ） */
const RACK_HEAD = 23
/** 見出し帯の上端から、見出しの文字の基準線まで */
const RACK_HEAD_BASE = 16
/** ラックの上の札（パーティションの番号）の高さと、札とラックのすき間 */
const TAG_H = 22
const TAG_GAP = 6
const INST_W = 48
const INST_H = 18
const LINE_H = 19
const GAP = 10

interface Rack {
  /** ラックの見出し */
  title: string
  /** ラックの上に付ける札（パーティションの番号） */
  tag?: string
  /** 縦に積むインスタンスの台数 */
  rows: number
  /** インスタンスどうしのすき間（ぎっしり詰めるときは小さく） */
  gapY: number
}
interface Section {
  name: string
  lead: string
  chip: string
  tone: Tone
  /** ラックのあいだの間隔 */
  rackGap: number
  racks: Rack[]
  /** ラックの右に添える文字 */
  more?: string
  lines: { text: string; bold?: boolean; warn?: boolean; muted?: boolean }[]
}

const SECTIONS: Section[] = [
  {
    name: '① クラスター',
    lead: '1 つの AZ の中で、ネットワークの近い場所にまとめる',
    chip: '1 つの AZ だけ',
    tone: 'accent',
    rackGap: 130,
    racks: [
      { title: 'ラック', rows: 4, gapY: 3 },
      { title: 'ラック', rows: 4, gapY: 3 },
    ],
    lines: [
      { text: '向いている：HPC、ノード間の通信が多い処理', bold: true },
      { text: '！ 近くにまとめるので、同じ障害の影響を受けやすい', warn: true },
    ],
  },
  {
    name: '② パーティション',
    lead: 'グループに分け、パーティションごとに別のラックに置く',
    chip: '複数の AZ 可',
    tone: 'info',
    rackGap: 74,
    racks: [
      { title: 'ラック', tag: 'パーティション 1', rows: 2, gapY: 8 },
      { title: 'ラック', tag: 'パーティション 2', rows: 2, gapY: 8 },
      { title: 'ラック', tag: 'パーティション 3', rows: 2, gapY: 8 },
    ],
    lines: [
      { text: '区切りの線：パーティションどうしは電源・ネットワークを共有しない', muted: true },
      { text: '向いている：Hadoop・Cassandra・Kafka などの大規模な分散処理', bold: true },
      { text: '1 つの AZ に最大 7 パーティション' },
    ],
  },
  {
    name: '③ 分散（スプレッド）',
    lead: '1 台ずつ別のラックに置く',
    chip: '複数の AZ 可',
    tone: 'ok',
    rackGap: 34,
    racks: [
      { title: 'ラック 1', rows: 1, gapY: 0 },
      { title: 'ラック 2', rows: 1, gapY: 0 },
      { title: 'ラック 3', rows: 1, gapY: 0 },
      { title: 'ラック 4', rows: 1, gapY: 0 },
    ],
    more: '…最大 7',
    lines: [
      { text: '向いている：少数の大事なインスタンス（同時に壊れては困るもの）', bold: true },
      { text: '1 つの AZ に、1 グループあたり最大 7 台（動いているインスタンス）' },
    ],
  },
]

/** ラックの上に札があれば、その分だけラックを下げる */
const tagSpace = (s: Section) => (s.racks.some((r) => r.tag) ? TAG_H + TAG_GAP : 0)
const sectionHeight = (s: Section) => HEAD_H + tagSpace(s) + RACK_H + 12 + s.lines.length * LINE_H + 10

/** 各区画の上端 y */
const SEC_Y: number[] = []
{
  let y = TOP + LEGEND_H
  for (const s of SECTIONS) {
    SEC_Y.push(y)
    y += sectionHeight(s) + GAP
  }
}
const H = SEC_Y[SECTIONS.length - 1] + sectionHeight(SECTIONS[SECTIONS.length - 1]) + 8

/** インスタンス（小さな四角＋「EC2」の文字） */
function Instance({ x, y, tone }: { x: number; y: number; tone: Tone }) {
  return (
    <g>
      <rect x={x} y={y} width={INST_W} height={INST_H} rx={4} fill={C[tone]} />
      <text x={x + INST_W / 2} y={y + INST_H / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.bg}>
        EC2
      </text>
    </g>
  )
}

/** ラック（縦長の箱。上に見出し帯、中にインスタンスを 1 列に縦に積む） */
function RackBox({ x, y, rack, tone }: { x: number; y: number; rack: Rack; tone: Tone }) {
  const w = RACK_W
  const gridH = rack.rows * INST_H + (rack.rows - 1) * rack.gapY
  const x0 = x + (w - INST_W) / 2
  const y0 = y + RACK_HEAD + (RACK_H - RACK_HEAD - gridH) / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={RACK_H} rx={6} fill={C.bg} stroke={C[tone]} strokeWidth={1.8} />
      <path d={`M${x} ${y + RACK_HEAD}V${y + 6}a6 6 0 0 1 6 -6h${w - 12}a6 6 0 0 1 6 6v${RACK_HEAD - 6}z`} fill={C[`${tone}Soft` as const]} />
      <line x1={x} y1={y + RACK_HEAD} x2={x + w} y2={y + RACK_HEAD} stroke={C[tone]} strokeWidth={1} />
      <Label x={x + w / 2} y={y + RACK_HEAD_BASE} size={11.5} weight={700}>
        {rack.title}
      </Label>
      {Array.from({ length: rack.rows }, (_, r) => (
        <Instance key={r} x={x0} y={y0 + r * (INST_H + rack.gapY)} tone={tone} />
      ))}
    </g>
  )
}

/** ラックの上の札（パーティションの番号）。中心 x で置く */
function RackTag({ cx, y, label, tone }: { cx: number; y: number; label: string; tone: Tone }) {
  const w = Math.ceil(textWidth(label, 12.5, true)) + 16
  return (
    <g>
      <rect x={cx - w / 2} y={y} width={w} height={TAG_H} rx={6} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={cx} y={y + 15.5} size={12.5} weight={700}>
        {label}
      </Label>
    </g>
  )
}

/** 区画（見出し・チップ・ラックの行・説明の行） */
function SectionPanel({ y, s }: { y: number; s: Section }) {
  const h = sectionHeight(s)
  const chipW = Math.ceil(textWidth(s.chip, 11.5, true)) + 18
  const chipX = X + PW - 12 - chipW
  const racksW = s.racks.length * RACK_W + (s.racks.length - 1) * s.rackGap
  const moreW = s.more ? Math.ceil(textWidth(s.more, 13, true)) + 10 : 0
  const rx0 = X + (PW - racksW - moreW) / 2
  const tagY = y + HEAD_H
  const ry = tagY + tagSpace(s)
  const rackX = (i: number) => rx0 + i * (RACK_W + s.rackGap)
  const textY0 = ry + RACK_H + 12 + 14
  return (
    <g>
      <rect x={X} y={y} width={PW} height={h} rx={12} fill={C.panel} stroke={C[s.tone]} strokeWidth={1.8} />
      {/* 見出し */}
      <Label x={X + 14} y={y + 24} size={15} weight={700} anchor="start">
        {s.name}
      </Label>
      <Label x={X + 14} y={y + 44} size={12.5} anchor="start" color={C.muted}>
        {s.lead}
      </Label>
      {/* 右上のチップ */}
      <rect x={chipX} y={y + 10} width={chipW} height={22} rx={11} fill={C.bg} stroke={C[s.tone]} strokeWidth={1.5} />
      <Label x={chipX + chipW / 2} y={y + 25} size={11.5} weight={700}>
        {s.chip}
      </Label>
      {/* ラック */}
      {s.racks.map((r, i) => (
        <g key={i}>
          {r.tag && <RackTag cx={rackX(i) + RACK_W / 2} y={tagY} label={r.tag} tone={s.tone} />}
          <RackBox x={rackX(i)} y={ry} rack={r} tone={s.tone} />
        </g>
      ))}
      {s.more && (
        <Label x={rackX(s.racks.length - 1) + RACK_W + 8} y={ry + RACK_H / 2 + 5} size={13} weight={700} anchor="start" color={C.muted}>
          {s.more}
        </Label>
      )}
      {/* クラスター：ラックのあいだの太い線 */}
      {s.tone === 'accent' &&
        s.racks.slice(1).map((_, i) => {
          const x1 = rackX(i) + RACK_W
          const x2 = rackX(i + 1)
          const cx = (x1 + x2) / 2
          const ly = ry + RACK_H / 2 + 12
          return (
            <g key={i}>
              <line x1={x1} y1={ly} x2={x2} y2={ly} stroke={C.accent} strokeWidth={6} strokeLinecap="round" />
              <Label x={cx} y={ly - 24} size={11.5} weight={700}>
                低遅延・高速な
              </Label>
              <Label x={cx} y={ly - 9} size={11.5} weight={700}>
                ネットワーク
              </Label>
            </g>
          )
        })}
      {/* パーティション：ラックのあいだの区切りの線 */}
      {s.tone === 'info' &&
        s.racks.slice(1).map((_, i) => {
          const cx = (rackX(i) + RACK_W + rackX(i + 1)) / 2
          return <line key={i} x1={cx} y1={tagY - 2} x2={cx} y2={ry + RACK_H + 4} stroke={C.info} strokeWidth={2} strokeDasharray="5 4" />
        })}
      {/* 説明の行 */}
      {s.lines.map((l, i) => (
        <Label key={l.text} x={X + 14} y={textY0 + i * LINE_H} size={l.muted ? 12 : 12.5} weight={l.bold || l.warn ? 700 : 400} anchor="start" color={l.warn ? C.warn : l.muted ? C.muted : C.fg}>
          {l.text}
        </Label>
      ))}
    </g>
  )
}

export default function PlacementGroups(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="プレイスメントグループの 3 種類：クラスターは 1 つの AZ の中のネットワークの近い場所にまとめる（HPC 向け。同じ障害の影響を受けやすい）、パーティションはパーティションごとに別のラックに置く（大規模な分散処理向け。1 つの AZ に最大 7 パーティション）、分散は 1 台ずつ別のラックに置く（少数の大事なインスタンス向け。1 つの AZ に最大 7 台）"
      >
        {/* 凡例 */}
        <rect x={X + 4} y={TOP + 3} width={INST_W} height={INST_H} rx={4} fill={C.fg} />
        <text x={X + 4 + INST_W / 2} y={TOP + 3 + INST_H / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.bg}>
          EC2
        </text>
        <Label x={X + 4 + INST_W + 8} y={TOP + 17} size={12.5} anchor="start">
          ＝インスタンス
        </Label>
        <Label x={X + 4} y={TOP + 37} size={12.5} anchor="start">
          縦長の箱＝ラック（サーバーを収める棚。電源・ネットワークの単位）
        </Label>

        {SECTIONS.map((s, i) => (
          <SectionPanel key={s.name} y={SEC_Y[i]} s={s} />
        ))}
      </Svg>
    </div>
  )
}
