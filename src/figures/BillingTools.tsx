import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 請求・コスト管理のツール（静的な図）。
 * 時間の流れを上から下へ 3 つの区切り（使う前／使っている間／使った後）で示す。左端に細い縦の矢印（時間）と区切りの印。
 * 各区切りの見出しの下に、ツールの横長のバー：1 行目にツールの名前（太字）、2 行目に「答えてくれる質問」、3 行目に一言。
 * 使う前＝AWS Pricing Calculator、使っている間＝AWS Budgets、使った後＝AWS Cost Explorer・AWS Cost and Usage Report（CUR）。
 * 区切りは見出しの文字と区切りの線で示し、色は補助。最後にコスト配分タグの 1 行
 */

const W = 560
/** 時間の矢印の x */
const TL_X = 30
/** バーの左右 */
const BAR_X = 56
const BAR_R = W - 12
/** バーの中の文字の左（左端の色の帯のぶん空ける） */
const TEXT_X = BAR_X + 20

const TITLE_Y = 22
const TOP = 60

type Tone = 'info' | 'amber' | 'accent'

interface Tool {
  name: string
  /** 名前のあとに小さく添える（英語名や略称） */
  nameSub?: string
  question: string
  note: string[]
}

interface Section {
  label: string
  tone: Tone
  tools: Tool[]
}

const SECTIONS: Section[] = [
  {
    label: '使う前',
    tone: 'info',
    tools: [
      {
        name: 'AWS 料金見積りツール',
        nameSub: '（AWS Pricing Calculator）',
        question: '「この構成でいくらかかりそう？」',
        note: ['使うサービスと量を入れて、月額を見積もる'],
      },
    ],
  },
  {
    label: '使っている間',
    tone: 'amber',
    tools: [
      {
        name: 'AWS Budgets',
        question: '「予算を超えそう？」',
        note: ['予算を決め、実績や予測が超えそうなら', 'メールや Amazon SNS で知らせる'],
      },
    ],
  },
  {
    label: '使った後',
    tone: 'accent',
    tools: [
      {
        name: 'AWS Cost Explorer',
        question: '「何にいくら使った？ これからどうなりそう？」',
        note: ['過去の費用をサービス別・タグ別のグラフで見て、', '先の予測も出す'],
      },
      {
        name: 'AWS Cost and Usage Report',
        nameSub: '（CUR）',
        question: '「いちばん細かい明細は？」',
        note: ['リソースごと・時間ごとの明細を S3 に出力し、', 'Amazon Athena などで分析する'],
      },
    ],
  },
]

const HEAD_H = 30
const BAR_GAP = 8
const SECTION_GAP = 26
const NOTE_LINE = 18
const toolH = (t: Tool) => 70 + NOTE_LINE * t.note.length

/** 各区切り・各バーの y を先に計算する */
interface Placed {
  headY: number
  toolYs: number[]
  bottom: number
  /** 次の区切りとの区切り線の y（最後の区切りには無い） */
  dividerY?: number
}
const PLACED: Placed[] = []
{
  let y = TOP
  SECTIONS.forEach((s, i) => {
    const headY = y
    y += HEAD_H
    const toolYs: number[] = []
    s.tools.forEach((t) => {
      toolYs.push(y)
      y += toolH(t) + BAR_GAP
    })
    const bottom = y - BAR_GAP
    const last = i === SECTIONS.length - 1
    const dividerY = last ? undefined : bottom + SECTION_GAP / 2 + 2
    PLACED.push({ headY, toolYs, bottom, dividerY })
    y = bottom + SECTION_GAP + (last ? 0 : 4)
  })
}
const LAST = PLACED[PLACED.length - 1]
const FOOT_Y = LAST.bottom + 40
const H = FOOT_Y + 16
/** 時間の矢印の下端 */
const TL_END = LAST.bottom + 10

const TONE: Record<Tone, { stroke: string; soft: string }> = {
  info: { stroke: C.info, soft: C.infoSoft },
  amber: { stroke: C.amber, soft: C.amberSoft },
  accent: { stroke: C.accent, soft: C.accentSoft },
}

/** タグの形（コスト配分タグ） */
function TagIcon({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 6L6 0H22V14H6Z" fill={C.amberSoft} stroke={C.amber} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={7.5} cy={7} r={1.6} fill={C.amber} />
    </g>
  )
}

function ToolBar({ t, y, tone }: { t: Tool; y: number; tone: Tone }) {
  const h = toolH(t)
  const c = TONE[tone]
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_R - BAR_X} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.4} />
      {/* 左端の色の帯（補助） */}
      <rect x={BAR_X + 6} y={y + 10} width={5} height={h - 20} rx={2.5} fill={c.stroke} />
      {/* 1 行目：ツールの名前 */}
      <text x={TEXT_X} y={y + 24} fontSize={15} fontWeight={700} fill={C.fg}>
        {t.name}
        {t.nameSub && (
          <tspan fontSize={13} fontWeight={400} fill={C.muted}>
            {t.nameSub}
          </tspan>
        )}
      </text>
      {/* 2 行目：答えてくれる質問 */}
      <Label x={TEXT_X} y={y + 47} size={13} anchor="start" weight={700} color={c.stroke}>
        {t.question}
      </Label>
      {/* 3 行目：一言 */}
      {t.note.map((line, i) => (
        <Label key={line} x={TEXT_X} y={y + 66 + i * NOTE_LINE} size={12.5} anchor="start">
          {line}
        </Label>
      ))}
    </g>
  )
}

export default function BillingTools(_props: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="請求・コスト管理のツールを時間の流れで並べた図：使う前は AWS Pricing Calculator で見積もる、使っている間は AWS Budgets で予算の超過を知らせる、使った後は AWS Cost Explorer で何にいくら使ったかと予測を見る、AWS Cost and Usage Report でいちばん細かい明細を出す。コスト配分タグを有効にすると部署やプロジェクトごとに分けて見られる"
      >
        <Label x={12} y={TITLE_Y} size={15} weight={700} anchor="start">
          コスト管理のツール：いつ・何を知りたいときに使うか
        </Label>

        {/* 時間の矢印（左端） */}
        <Label x={TL_X} y={TOP - 12} size={12} color={C.muted}>
          時間
        </Label>
        <line x1={TL_X} y1={TOP - 2} x2={TL_X} y2={TL_END} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />

        {SECTIONS.map((s, i) => {
          const p = PLACED[i]
          const c = TONE[s.tone]
          return (
            <g key={s.label}>
              {/* 区切りの印（時間の矢印の上の丸）と見出し */}
              <circle cx={TL_X} cy={p.headY + 12} r={6.5} fill={c.soft} stroke={c.stroke} strokeWidth={2} />
              <line x1={TL_X + 7} y1={p.headY + 12} x2={BAR_X - 6} y2={p.headY + 12} stroke={c.stroke} strokeWidth={1.5} />
              <Label x={BAR_X} y={p.headY + 17} size={15} weight={700} anchor="start">
                {s.label}
              </Label>
              {s.tools.map((t, j) => (
                <ToolBar key={t.name} t={t} y={p.toolYs[j]} tone={s.tone} />
              ))}
              {/* 区切りの線 */}
              {p.dividerY !== undefined && (
                <line x1={TL_X + 12} y1={p.dividerY} x2={BAR_R} y2={p.dividerY} stroke={C.line} strokeWidth={1.2} strokeDasharray="4 4" />
              )}
            </g>
          )
        })}

        {/* コスト配分タグ */}
        <TagIcon x={12} y={FOOT_Y - 12} />
        <Label x={42} y={FOOT_Y} size={13} anchor="start">
          コスト配分タグを有効にすると、部署やプロジェクトごとに分けて見られる
        </Label>
      </Svg>
    </div>
  )
}
