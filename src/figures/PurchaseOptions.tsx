import { C, Label, Svg, type FigureProps } from './kit'

/**
 * EC2 の購入オプションの比較（静的な図）。
 * 横長のバーを 5 本、上から積む：① オンデマンド → ② Savings Plans → ③ リザーブドインスタンス → ④ スポット → ⑤ 専有ホスト。
 * 各バーは 1 行目に名前（日本語＋英語）と、右上に「安い理由：約束」「安い理由：余り」などのタグ、
 * 2 行目に何を約束するか（または約束なし）、3 行目に「割引」の目盛り（■ の数＋文字）と「中断のおそれ」、
 * 4 行目に「向いている使い方」。割引の大きさは ■ の数と文字、中断のおそれは文字（スポットだけ「あり」＋！の印）で示す。
 * 割引の率の数字は書かない（条件で変わるため）。最後に「割引が大きいのは約束か中断を受け入れるとき」のまとめ
 */
const W = 560
const BAR_X = 12
const BAR_R = W - 12
const IN_X = BAR_X + 14
const IN_R = BAR_R - 12
const METER_X = IN_X + 34
const CELL_W = 22
const CELL_GAP = 4
const DISC_WORD_X = METER_X + 4 * CELL_W + 3 * CELL_GAP + 8
const STOP_X = 300

const LEGEND_Y = 48
const BARS_TOP = 62
const BAR_H = 102
const BAR_GAP = 8
const barY = (i: number) => BARS_TOP + i * (BAR_H + BAR_GAP)
const FOOT_Y = barY(4) + BAR_H + 24
const H = FOOT_Y + 32

type Reason = 'base' | 'commit' | 'spare' | 'dedicated'

interface Option {
  name: string
  en?: string
  reason: Reason
  commit: string
  discount: number
  discountWord: string
  stop: boolean
  stopWord: string
  fit: string
}

const OPTIONS: Option[] = [
  {
    name: '① オンデマンドインスタンス',
    en: 'On-Demand',
    reason: 'base',
    commit: '約束なし。使った分だけ払う（Linux などは秒単位）',
    discount: 0,
    discountWord: 'なし（基準の料金）',
    stop: false,
    stopWord: 'なし',
    fit: '短い期間・読めない利用・急に増えた分',
  },
  {
    name: '② Savings Plans',
    reason: 'commit',
    commit: '1 年か 3 年、1 時間あたりの利用額（金額）を約束する',
    discount: 3,
    discountWord: '大きい',
    stop: false,
    stopWord: 'なし',
    fit: '1 年中動く土台（RI より柔軟。新しく買うならまずこれ）',
  },
  {
    name: '③ リザーブドインスタンス（RI）',
    en: 'Reserved Instances',
    reason: 'commit',
    commit: '1 年か 3 年、インスタンスの条件（タイプ・リージョンなど）を約束する',
    discount: 3,
    discountWord: '大きい',
    stop: false,
    stopWord: 'なし',
    fit: '1 年中動く土台で、使うインスタンスが決まっているもの',
  },
  {
    name: '④ スポットインスタンス',
    en: 'Spot Instances',
    reason: 'spare',
    commit: '約束なし。AWS で余っている容量を使う',
    discount: 4,
    discountWord: '最も大きい',
    stop: true,
    stopWord: 'あり（2 分前に通知）',
    fit: '止まってもやり直せる処理（バッチ・変換・テスト）',
  },
  {
    name: '⑤ 専有ホスト',
    en: 'Dedicated Hosts',
    reason: 'dedicated',
    commit: '物理サーバーを 1 台まるごと自社用に確保（予約で割引も受けられる）',
    discount: 0,
    discountWord: '目的は専有',
    stop: false,
    stopWord: 'なし',
    fit: 'ライセンスの持ち込み（BYOL）・物理サーバーを専有する決まり',
  },
]

const REASON: Record<Reason, { text: string; w: number; tone: string; soft: string }> = {
  base: { text: '基本の買い方', w: 96, tone: C.line, soft: C.bg },
  commit: { text: '安い理由：約束', w: 110, tone: C.info, soft: C.infoSoft },
  spare: { text: '安い理由：余り', w: 110, tone: C.amber, soft: C.amberSoft },
  dedicated: { text: '目的：専有', w: 84, tone: C.line, soft: C.bg },
}

/** 割引の目盛り（4 つのうち n 個を塗る） */
function Meter({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={x + i * (CELL_W + CELL_GAP)}
          y={y}
          width={CELL_W}
          height={12}
          rx={2.5}
          fill={i < n ? C.accent : 'none'}
          stroke={i < n ? C.accent : C.line}
          strokeWidth={1.3}
        />
      ))}
    </g>
  )
}

/** 注意の印（三角に！） */
function WarnMark({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y - 8}l8 14h-16z`} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.6} strokeLinejoin="round" />
      <line x1={x} y1={y - 3} x2={x} y2={y + 1.5} stroke={C.warn} strokeWidth={1.8} strokeLinecap="round" />
      <circle cx={x} cy={y + 4} r={1.1} fill={C.warn} />
    </g>
  )
}

function OptionBar({ o, i }: { o: Option; i: number }) {
  const y = barY(i)
  const r = REASON[o.reason]
  const rowY = y + 66
  return (
    <g>
      <rect
        x={BAR_X}
        y={y}
        width={BAR_R - BAR_X}
        height={BAR_H}
        rx={10}
        fill={o.stop ? C.warnSoft : C.panel}
        stroke={o.stop ? C.warn : C.line}
        strokeWidth={o.stop ? 2 : 1.4}
        fillOpacity={o.stop ? 0.45 : 1}
      />
      {/* 1 行目：名前と、安くなる理由のタグ */}
      <text x={IN_X} y={y + 22} fontSize={15} fontWeight={700} fill={C.fg}>
        {o.name}
        {o.en && (
          <tspan dx={6} fontSize={13} fontWeight={400} fill={C.muted}>
            {o.en}
          </tspan>
        )}
      </text>
      <rect x={IN_R - r.w} y={y + 8} width={r.w} height={21} rx={10.5} fill={r.soft} stroke={r.tone} strokeWidth={1.5} />
      <Label x={IN_R - r.w / 2} y={y + 23} size={13} weight={700}>
        {r.text}
      </Label>

      {/* 2 行目：何を約束するか */}
      <Label x={IN_X} y={y + 44} size={13} anchor="start">
        {o.commit}
      </Label>

      {/* 3 行目：割引の大きさと中断のおそれ */}
      <Label x={IN_X} y={rowY} size={13} anchor="start" color={C.muted}>
        割引
      </Label>
      <Meter x={METER_X} y={rowY - 11} n={o.discount} />
      <Label x={DISC_WORD_X} y={rowY} size={13} anchor="start" weight={700}>
        {o.discountWord}
      </Label>
      <text x={STOP_X} y={rowY} fontSize={13} fill={C.muted}>
        中断のおそれ：
        <tspan fontWeight={700} fill={o.stop ? C.warn : C.fg}>
          {o.stopWord}
        </tspan>
      </text>
      {o.stop && <WarnMark x={STOP_X - 12} y={rowY - 5} />}

      {/* 4 行目：向いている使い方 */}
      <text x={IN_X} y={y + 89} fontSize={13} fill={C.muted}>
        向いている：
        <tspan fill={C.fg} fontWeight={700}>
          {o.fit}
        </tspan>
      </text>
    </g>
  )
}

export default function PurchaseOptions(_props: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="EC2 の購入オプションの比較：オンデマンド（約束なし・割引なし）、Savings Plans（1 年か 3 年、利用額を約束して割引）、リザーブドインスタンス（1 年か 3 年、インスタンスの条件を約束して割引）、スポットインスタンス（余った容量で割引が最も大きいが、2 分前の通知で中断されることがある）、専有ホスト（物理サーバーを専有。ライセンスの持ち込み）"
      >
        <Label x={BAR_X} y={24} size={15} weight={700} anchor="start">
          EC2 の購入オプション：割引・中断のおそれ・向いている使い方
        </Label>
        <Label x={BAR_X} y={LEGEND_Y - 2} size={13} anchor="start" color={C.muted}>
          割引の ■ が多いほど、オンデマンドより安い（割引の率は条件で変わる）
        </Label>

        {OPTIONS.map((o, i) => (
          <OptionBar key={o.name} o={o} i={i} />
        ))}

        <Label x={BAR_X} y={FOOT_Y} size={14} anchor="start" weight={700}>
          割引が大きいのは「長く使うと約束する」か「中断を受け入れる」とき
        </Label>
        <Label x={BAR_X} y={FOOT_Y + 21} size={13} anchor="start" color={C.muted}>
          専有ホストは安くするためではなく、物理サーバーを自社だけで使うための選択肢
        </Label>
      </Svg>
    </div>
  )
}
