import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 分析のサービスの流れ（静的な図）。
 * データの流れを上から下へ 5 段の横長のバーで示す：① 取り込む → ② ためる → ③ 整える → ④ 分析する → ⑤ 見せる。
 * 段の間は下向きの矢印、左端に細い縦の矢印「データの流れ」。各バーの左上に番号の丸と段の名前（太字）、
 * その下にサービスを 1 行に 1 つずつ「サービス名：役割」で並べる（旧称は次の行に小さく）。
 * 図の下に 1 行の例「センサー → Data Firehose → S3 → Glue → Athena → Quick Sight」。
 * 段の区別は番号と名前の文字で示し、色は補助にする。スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber' | 'fg'

interface Service {
  name: string
  desc: string
  /** 旧称などの小さな補足（次の行に出す） */
  note?: string
}

interface Stage {
  name: string
  hint: string
  tone: Tone
  services: Service[]
}

const STAGES: Stage[] = [
  {
    name: '取り込む',
    hint: '届いたそばから受け取る',
    tone: 'info',
    services: [
      { name: 'Amazon Kinesis Data Streams', desc: '流れ続けるデータをほぼリアルタイムに受信' },
      { name: 'Amazon Data Firehose', desc: '受け取ったデータを S3 などへ自動で届ける', note: '旧称 Amazon Kinesis Data Firehose' },
    ],
  },
  {
    name: 'ためる',
    hint: 'データレイク',
    tone: 'amber',
    services: [{ name: 'Amazon S3', desc: '形を問わずに大量にためる' }],
  },
  {
    name: '整える',
    hint: '形をそろえる・下ごしらえ',
    tone: 'accent',
    services: [
      { name: 'AWS Glue', desc: 'データの変換〈ETL〉と、どこに何があるかのデータカタログ' },
      { name: 'Amazon EMR', desc: 'Apache Spark などで大量のデータを分散処理' },
    ],
  },
  {
    name: '分析する',
    hint: '集計・検索',
    tone: 'ok',
    services: [
      { name: 'Amazon Athena', desc: 'S3 のデータにそのまま SQL' },
      { name: 'Amazon Redshift', desc: 'データウェアハウス。ためて高速に集計' },
      { name: 'Amazon OpenSearch Service', desc: '検索とログの分析' },
    ],
  },
  {
    name: '見せる',
    hint: '人が判断に使う',
    tone: 'fg',
    services: [{ name: 'Amazon Quick Sight', desc: 'グラフとダッシュボード', note: '旧称 Amazon QuickSight' }],
  },
]

const W = 560
const PAD = 10
/** 左端の縦の矢印の x */
const FLOW_X = 22
const BAR_X = 38
const BAR_W = W - PAD - BAR_X
const RIGHT = BAR_X + BAR_W
const BAR_CX = BAR_X + BAR_W / 2
const TOP = 10
/** 段の間（下向きの矢印を置く） */
const GAP = 30
const HEAD_H = 44
const LINE_H = 24
const NOTE_H = 17
const BOTTOM_PAD = 8
/** 段の名前の x（番号の丸の右） */
const TEXT_X = BAR_X + 44
/** サービスの行の x（番号の丸の下から。長い行が収まるように左に寄せる） */
const SVC_X = BAR_X + 16
const NAME_SIZE = 17

/** 日本語の文字は全角（font-size と同じ幅）、英数字は約 0.62 倍として幅を見積もる（見出しの一言の位置に使う） */
function estimateWidth(text: string, size: number): number {
  let w = 0
  for (const ch of text) w += /[ -~]/.test(ch) ? size * 0.62 : size
  return w
}

function barHeight(s: Stage): number {
  const notes = s.services.filter((x) => x.note).length
  return HEAD_H + s.services.length * LINE_H + notes * NOTE_H + BOTTOM_PAD
}

const BAR_Y: number[] = []
{
  let y = TOP
  for (const s of STAGES) {
    BAR_Y.push(y)
    y += barHeight(s) + GAP
  }
}
const LAST = STAGES.length - 1
const BARS_BOTTOM = BAR_Y[LAST] + barHeight(STAGES[LAST])
const EXAMPLE_Y = BARS_BOTTOM + 16
const EXAMPLE_H = 34
const H = EXAMPLE_Y + EXAMPLE_H + 10

const toneColor = (tone: Tone) => (tone === 'fg' ? C.fg : C[tone])

/** 1 段のバー */
function StageBar({ s, index, y }: { s: Stage; index: number; y: number }) {
  const color = toneColor(s.tone)
  const h = barHeight(s)
  const headY = y + 24
  const nameW = estimateWidth(s.name, NAME_SIZE)
  let lineY = y + HEAD_H + 14
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={12} fill={C.panel} stroke={color} strokeWidth={1.8} />
      {/* 左端の色の帯 */}
      <rect x={BAR_X + 4} y={y + 8} width={5} height={h - 16} rx={2.5} fill={color} />
      {/* 番号の丸 */}
      <circle cx={BAR_X + 26} cy={headY - 5} r={11} fill={color} />
      <Label x={BAR_X + 26} y={headY - 0.5} size={13} weight={700} color={C.bg}>
        {index + 1}
      </Label>
      {/* 段の名前と一言 */}
      <Label x={TEXT_X} y={headY} size={NAME_SIZE} weight={700} anchor="start">
        {s.name}
      </Label>
      <Label x={TEXT_X + nameW + 2} y={headY} size={13.5} anchor="start" color={C.muted}>
        {`（${s.hint}）`}
      </Label>
      <line x1={SVC_X} y1={y + HEAD_H - 8} x2={RIGHT - 12} y2={y + HEAD_H - 8} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />
      {/* サービスの行 */}
      {s.services.map((sv) => {
        const el = (
          <g key={sv.name}>
            <text x={SVC_X} y={lineY} fontSize={15} fill={C.fg}>
              <tspan fontWeight={700}>{sv.name}</tspan>
              <tspan fontSize={14}>{`：${sv.desc}`}</tspan>
            </text>
            {sv.note && (
              <Label x={SVC_X + 14} y={lineY + NOTE_H} size={12} anchor="start" color={C.muted}>
                {`（${sv.note}）`}
              </Label>
            )}
          </g>
        )
        lineY += LINE_H + (sv.note ? NOTE_H : 0)
        return el
      })}
    </g>
  )
}

/** 左端の細い縦の矢印「データの流れ」（文字は線の上に 1 文字ずつ縦に置く） */
function FlowArrow() {
  const y1 = BAR_Y[0] + 6
  const y2 = BARS_BOTTOM - 4
  const chars = [...'データの流れ']
  const lh = 15
  const mid = (y1 + y2) / 2
  const y0 = mid - ((chars.length - 1) * lh) / 2
  return (
    <g>
      <line x1={FLOW_X} y1={y1} x2={FLOW_X} y2={y2} stroke={C.muted} strokeWidth={1.8} markerEnd="url(#arrow)" />
      <rect x={FLOW_X - 9} y={y0 - 13} width={18} height={chars.length * lh + 6} fill={C.bg} />
      {chars.map((ch, i) => (
        <Label key={i} x={FLOW_X} y={y0 + i * lh} size={12.5} weight={700} color={C.muted}>
          {ch}
        </Label>
      ))}
    </g>
  )
}

export default function AnalyticsMap(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="分析のサービスの流れ：① 取り込む（Amazon Kinesis Data Streams・Amazon Data Firehose）→ ② ためる（Amazon S3）→ ③ 整える（AWS Glue・Amazon EMR）→ ④ 分析する（Amazon Athena・Amazon Redshift・Amazon OpenSearch Service）→ ⑤ 見せる（Amazon Quick Sight）を上から下へ 5 段に積んだ図"
      >
        <FlowArrow />
        {STAGES.map((s, i) => (
          <g key={s.name}>
            <StageBar s={s} index={i} y={BAR_Y[i]} />
            {i < LAST && (
              <line x1={BAR_CX} y1={BAR_Y[i] + barHeight(s) + 2} x2={BAR_CX} y2={BAR_Y[i + 1] - 3} stroke={C.fg} strokeWidth={2.5} markerEnd="url(#arrow)" />
            )}
          </g>
        ))}
        {/* 図の下の例 */}
        <rect x={PAD} y={EXAMPLE_Y} width={W - PAD * 2} height={EXAMPLE_H} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.5} strokeDasharray="5 4" />
        <Label x={PAD + 12} y={EXAMPLE_Y + 22} size={14} anchor="start">
          <tspan fontWeight={700}>例：</tspan>
          センサー → Data Firehose → S3 → Glue → Athena → Quick Sight
        </Label>
      </Svg>
    </div>
  )
}
