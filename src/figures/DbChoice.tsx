import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * データベースの選び方（静的な図）。
 * 4つの横長のバーを上から並べる：リレーショナル（Amazon RDS・Amazon Aurora）／キーバリュー（Amazon DynamoDB）／
 * インメモリ（Amazon ElastiCache）／データウェアハウス（Amazon Redshift）。
 * 各バーの左に「データの形」の小さな絵（表と結合・キーと値・メモリ・集計のグラフ）、右に種類の名前・サービス名・特徴2つ、
 * いちばん下に「向いている用途」の札。種類は色だけでなく名前の文字で区別する。
 * 文字はすべて C.fg で書き（色の付いた文字はライトモードでうすく見えるため）、種類の色はバーの枠・絵・札の地だけに使う。
 * スマホでも横にスクロールせずに見られる幅（560）にし、そのぶん文字は大きめ（特徴 16・種類の名前 19）にする
 */
type Tone = 'accent' | 'info' | 'ok' | 'amber'

interface Kind {
  title: string
  service: string
  points: [string, string]
  use: string
  tone: Tone
  icon: (x: number, y: number, tone: Tone) => ReactNode
  caption: string
}

const W = 560
const BAR_X = 8
const BAR_W = W - 16
const BAR_H = 154
const GAP = 12
const TOP = 8
const ICON = { dx: 14, dy: 14, w: 108, h: 90 }
/** 絵を描く位置（絵の枠の中で少し下げ、下の説明の文字との間をそろえる） */
const ICON_DRAW_DY = 6
const TEXT_X = BAR_X + ICON.dx + ICON.w + 16
const PILL = { dx: 10, dy: 116, h: 28 }
/** 「向いている用途」の札の左の見出し部分の幅 */
const PILL_HEAD_W = 120

const barY = (i: number) => TOP + i * (BAR_H + GAP)

// ---------------- データの形の小さな絵（幅 108・高さ 56 ほどの中に描く。絵の枠の下の段は説明の文字） ----------------

/** 表（行と列）2つと、それをつなぐ線（結合） */
function TablesIcon(x: number, y: number, tone: Tone) {
  const table = (tx: number, ty: number) => (
    <g>
      <rect x={tx} y={ty} width={40} height={40} rx={3} fill={C.bg} stroke={C[tone]} strokeWidth={1.5} />
      <rect x={tx} y={ty} width={40} height={10} rx={3} fill={C[tone]} />
      {[20, 30].map((d) => (
        <line key={d} x1={tx} y1={ty + d} x2={tx + 40} y2={ty + d} stroke={C[tone]} strokeWidth={1} />
      ))}
      <line x1={tx + 16} y1={ty + 10} x2={tx + 16} y2={ty + 40} stroke={C[tone]} strokeWidth={1} />
    </g>
  )
  return (
    <g>
      {table(x + 8, y + 6)}
      {table(x + 60, y + 14)}
      {/* 結合：左の表の行と右の表の行をつなぐ */}
      <path d={`M${x + 48} ${y + 31}C${x + 54} ${y + 31} ${x + 54} ${y + 29} ${x + 60} ${y + 29}`} fill="none" stroke={C.fg} strokeWidth={2} />
      <circle cx={x + 48} cy={y + 31} r={2.5} fill={C.fg} />
      <circle cx={x + 60} cy={y + 29} r={2.5} fill={C.fg} />
    </g>
  )
}

/** キー → 値 の組を3行 */
function KeyValueIcon(x: number, y: number, tone: Tone) {
  return (
    <g>
      {[0, 1, 2].map((i) => {
        const ry = y + 6 + i * 16
        return (
          <g key={i}>
            <rect x={x + 8} y={ry} width={26} height={12} rx={3} fill={C[tone]} />
            <line x1={x + 37} y1={ry + 6} x2={x + 48} y2={ry + 6} stroke={C.fg} strokeWidth={1.5} markerEnd="url(#arrow)" />
            <rect x={x + 52} y={ry} width={48} height={12} rx={3} fill={C.bg} stroke={C[tone]} strokeWidth={1.5} />
          </g>
        )
      })}
    </g>
  )
}

/** メモリ（基板にチップが並んだ形）と、速さの稲妻 */
function MemoryIcon(x: number, y: number, tone: Tone) {
  const mx = x + 6
  const my = y + 12
  const mw = 70
  const mh = 28
  return (
    <g>
      <rect x={mx} y={my} width={mw} height={mh} rx={3} fill={C.bg} stroke={C[tone]} strokeWidth={1.5} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={mx + 6 + i * 16} y={my + 6} width={11} height={13} rx={1.5} fill={C[tone]} />
      ))}
      {/* 端子 */}
      {Array.from({ length: 9 }, (_, i) => (
        <line key={i} x1={mx + 6 + i * 7.25} y1={my + mh} x2={mx + 6 + i * 7.25} y2={my + mh + 6} stroke={C[tone]} strokeWidth={2} />
      ))}
      {/* 稲妻（速い） */}
      <path d={`M${x + 92} ${y + 4}L${x + 82} ${y + 26}H${x + 90}L${x + 86} ${y + 46}L${x + 100} ${y + 20}H${x + 92}L${x + 98} ${y + 4}Z`} fill={C.amber} stroke={C.fg} strokeWidth={1} strokeLinejoin="round" />
    </g>
  )
}

/** 集計のグラフ（棒グラフと合計の線） */
function ChartIcon(x: number, y: number, tone: Tone) {
  const base = y + 50
  const bars = [14, 22, 18, 32, 40]
  return (
    <g>
      <line x1={x + 10} y1={y + 4} x2={x + 10} y2={base} stroke={C.fg} strokeWidth={1.5} />
      <line x1={x + 10} y1={base} x2={x + 100} y2={base} stroke={C.fg} strokeWidth={1.5} />
      {bars.map((h, i) => (
        <rect key={i} x={x + 18 + i * 16} y={base - h} width={11} height={h} fill={C[tone]} />
      ))}
      <polyline
        points={bars.map((h, i) => `${x + 23.5 + i * 16},${base - h - 6}`).join(' ')}
        fill="none"
        stroke={C.fg}
        strokeWidth={1.5}
        strokeDasharray="3 3"
      />
    </g>
  )
}

const KINDS: Kind[] = [
  {
    title: 'リレーショナル',
    service: 'Amazon RDS・Amazon Aurora',
    points: ['表（行と列）に入れて、SQL で読み書きする', '表どうしの結合・トランザクションができる'],
    use: '注文・在庫・会員など、正確さが大事な業務データ',
    tone: 'info',
    icon: TablesIcon,
    caption: '表と結合',
  },
  {
    title: 'キーバリュー',
    service: 'Amazon DynamoDB',
    points: ['キーを指定して高速に読み書き・大規模に強い', 'サーバーレス（サーバーの管理が不要）'],
    use: 'ゲームのスコア・買い物かごなど、大量のアクセス',
    tone: 'amber',
    icon: KeyValueIcon,
    caption: 'キー → 値',
  },
  {
    title: 'インメモリ',
    service: 'Amazon ElastiCache',
    points: ['データをメモリに置き、ミリ秒未満で返す', 'データベースの手前のキャッシュに使う'],
    use: 'よく読むデータのキャッシュ・セッションの保存',
    tone: 'accent',
    icon: MemoryIcon,
    caption: 'メモリ（速い）',
  },
  {
    title: 'データウェアハウス',
    service: 'Amazon Redshift',
    points: ['大量のデータを集めて、SQL で集計・分析', '列ごとに保存して、集計が速い（列指向）'],
    use: '何年分もの売上の集計・BI ツールでの分析',
    tone: 'ok',
    icon: ChartIcon,
    caption: '集計・分析',
  },
]

const H = barY(KINDS.length) - GAP + 8

function Bar({ i }: { i: number }) {
  const k = KINDS[i]
  const y = barY(i)
  const tone = C[k.tone]
  const soft = C[`${k.tone}Soft` as const]
  const ix = BAR_X + ICON.dx
  const iy = y + ICON.dy
  const px = BAR_X + PILL.dx
  const pw = BAR_W - PILL.dx * 2
  const pillY = y + PILL.dy
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={14} fill={C.panel} stroke={tone} strokeWidth={2.5} />

      {/* データの形の絵 */}
      <rect x={ix} y={iy} width={ICON.w} height={ICON.h} rx={8} fill={soft} stroke={tone} strokeWidth={1} />
      {k.icon(ix, iy + ICON_DRAW_DY, k.tone)}
      <Label x={ix + ICON.w / 2} y={iy + ICON.h - 9} size={13} weight={700}>
        {k.caption}
      </Label>

      {/* 種類の名前・サービス名・特徴2つ（文字はすべて C.fg） */}
      <Label x={TEXT_X} y={y + 33} size={19} weight={700} anchor="start">
        {k.title}
      </Label>
      <Label x={TEXT_X} y={y + 56} size={16} weight={700} anchor="start">
        {k.service}
      </Label>
      {k.points.map((p, j) => (
        <Label key={j} x={TEXT_X} y={y + 81 + j * 22} size={16} anchor="start">
          {`・${p}`}
        </Label>
      ))}

      {/* 向いている用途：左の見出しは種類の色のうすい地、文字は C.fg */}
      <rect x={px} y={pillY} width={pw} height={PILL.h} rx={PILL.h / 2} fill={C.bg} stroke={tone} strokeWidth={1.5} />
      <path
        d={`M${px + PILL_HEAD_W} ${pillY + 0.75}H${px + PILL.h / 2}a${PILL.h / 2 - 0.75} ${PILL.h / 2 - 0.75} 0 0 0 0 ${PILL.h - 1.5}H${px + PILL_HEAD_W}Z`}
        fill={soft}
      />
      <line x1={px + PILL_HEAD_W} y1={pillY} x2={px + PILL_HEAD_W} y2={pillY + PILL.h} stroke={tone} strokeWidth={1.5} />
      <Label x={px + PILL_HEAD_W / 2 + 3} y={pillY + 19} size={14} weight={700}>
        向いている用途
      </Label>
      <Label x={px + PILL_HEAD_W + 10} y={pillY + 19.5} size={15} anchor="start">
        {k.use}
      </Label>
    </g>
  )
}

export default function DbChoice(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="データベースの選び方：リレーショナル（Amazon RDS・Amazon Aurora）は表と SQL で業務データ、キーバリュー（Amazon DynamoDB）はキーで高速に大量のアクセス、インメモリ（Amazon ElastiCache）はミリ秒未満のキャッシュ、データウェアハウス（Amazon Redshift）は大量データの集計・分析に向く"
      >
        {KINDS.map((_, i) => (
          <Bar key={i} i={i} />
        ))}
      </Svg>
    </div>
  )
}
