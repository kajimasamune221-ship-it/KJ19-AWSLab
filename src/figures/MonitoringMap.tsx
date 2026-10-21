import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 運用の道具の使い分け（静的な図）。
 * 5本の横長のバーを上から下へ積む：Amazon CloudWatch・AWS CloudTrail・AWS Config・AWS Trusted Advisor・AWS Health Dashboard。
 * 各バーに、簡単な形のしるし（グラフ・操作の記録・時計・チェックリスト・雲）、サービス名、何を扱うか、
 * 「答えてくれる質問」の吹き出しを置く。右上の札で「見る対象」（自社のアカウント／AWS 側）を文字で区別する（色だけにしない）。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
type Mark = 'chart' | 'trail' | 'clock' | 'check' | 'cloud'

const W = 560
const PAD = 10
const TOP = 34
const BAR_H = 110
const GAP = 12
const TEXT_X = 80
const RIGHT = W - PAD - 12

interface Tool {
  name: string
  desc: string
  question: string
  target: string
  tone: Tone
  mark: Mark
}

const TOOLS: Tool[] = [
  {
    name: 'Amazon CloudWatch',
    desc: 'メトリクス（CPU 使用率などの数値）・ログ・アラーム',
    question: 'いまの状態と性能は？ しきい値を超えた？',
    target: '自社のアカウント',
    tone: 'info',
    mark: 'chart',
  },
  {
    name: 'AWS CloudTrail',
    desc: 'API の呼び出しの記録（だれの操作かが残る）',
    question: 'だれが・いつ・どこから・何をした？',
    target: '自社のアカウント',
    tone: 'accent',
    mark: 'trail',
  },
  {
    name: 'AWS Config',
    desc: 'リソースの設定の履歴と、規則に合っているかの確認',
    question: '設定がどう変わった？ 決まりに合っている？',
    target: '自社のアカウント',
    tone: 'amber',
    mark: 'clock',
  },
  {
    name: 'AWS Trusted Advisor',
    desc: 'AWS のベストプラクティスとの照合（コスト・セキュリティなど）',
    question: 'ベストプラクティスから外れていない？',
    target: '自社のアカウント',
    tone: 'ok',
    mark: 'check',
  },
  {
    name: 'AWS Health Dashboard',
    desc: 'AWS 側のサービスの障害や、予定されたメンテナンスの情報',
    question: 'AWS 側で障害やメンテナンスはない？',
    target: 'AWS 側',
    tone: 'warn',
    mark: 'cloud',
  },
]

const H = TOP + TOOLS.length * BAR_H + (TOOLS.length - 1) * GAP + PAD

/** サービスのしるし（44×44 の中に、簡単な形で描く） */
function MarkIcon({ x, y, mark, tone }: { x: number; y: number; mark: Mark; tone: Tone }) {
  const s = C[tone]
  const box = <rect x={x} y={y} width={44} height={44} rx={9} fill={C.bg} stroke={s} strokeWidth={2} />
  const line = { stroke: s, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' }
  switch (mark) {
    case 'chart':
      // 折れ線グラフ（メトリクス）
      return (
        <g>
          {box}
          <path d={`M${x + 9} ${y + 34}H${x + 36}M${x + 9} ${y + 34}V${y + 9}`} {...line} strokeWidth={1.8} />
          <path d={`M${x + 12} ${y + 28}L${x + 19} ${y + 21}L${x + 25} ${y + 25}L${x + 34} ${y + 13}`} {...line} />
        </g>
      )
    case 'trail':
      // 操作の記録（人の印＋記録の行）
      return (
        <g>
          {box}
          <circle cx={x + 13} cy={y + 13} r={4} fill={s} />
          <path d={`M${x + 7} ${y + 24}Q${x + 7} ${y + 18} ${x + 13} ${y + 18}Q${x + 19} ${y + 18} ${x + 19} ${y + 24}Z`} fill={s} />
          <path d={`M${x + 24} ${y + 12}H${x + 37}M${x + 24} ${y + 20}H${x + 37}M${x + 8} ${y + 30}H${x + 37}M${x + 8} ${y + 37}H${x + 30}`} {...line} strokeWidth={2} />
        </g>
      )
    case 'clock':
      // 時計（設定の履歴）
      return (
        <g>
          {box}
          <circle cx={x + 22} cy={y + 22} r={13} {...line} />
          <path d={`M${x + 22} ${y + 14}V${y + 22}L${x + 28} ${y + 26}`} {...line} />
        </g>
      )
    case 'check':
      // チェックリスト（照合）
      return (
        <g>
          {box}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <path d={`M${x + 8} ${y + 12 + i * 10}l3 3l5 -6`} {...line} strokeWidth={2} />
              <path d={`M${x + 21} ${y + 11 + i * 10}H${x + 37}`} {...line} strokeWidth={2} />
            </g>
          ))}
        </g>
      )
    case 'cloud':
      // 雲（AWS 側）と「!」
      return (
        <g>
          {box}
          <path
            d={`M${x + 11} ${y + 31}a6 6 0 0 1 1 -12a8 8 0 0 1 15 -3a6.5 6.5 0 0 1 6 15z`}
            {...line}
            strokeWidth={2}
          />
          <path d={`M${x + 22} ${y + 19}V${y + 25}`} {...line} strokeWidth={2.4} />
          <circle cx={x + 22} cy={y + 28.5} r={1.4} fill={s} />
        </g>
      )
  }
}

/**
 * 1本のバー。上から：名前（17）→ 何を扱うか（14）→ 吹き出し。右上に見る対象の札（y+12〜36）。
 * 「何を扱うか」の行は札の下を通ることがあるので、札の下の辺から 4 以上下げ（y+54）、吹き出しのしっぽの先（y+62）とも 4 以上あける
 */
function ToolBar({ tool, y }: { tool: Tool; y: number }) {
  const tone = tool.tone
  const tagW = Math.ceil(textWidth(tool.target, 13, true)) + 24
  const bubbleY = y + 70
  const bubbleH = 34
  return (
    <g>
      <rect x={PAD} y={y} width={W - PAD * 2} height={BAR_H} rx={12} fill={C.panel} stroke={C[tone]} strokeWidth={1.8} />
      <rect x={PAD + 4} y={y + 10} width={5} height={BAR_H - 20} rx={2.5} fill={C[tone]} />
      <MarkIcon x={24} y={y + 12} mark={tool.mark} tone={tone} />

      {/* 名前と、何を扱うか */}
      <Label x={TEXT_X} y={y + 30} size={17} weight={700} anchor="start">
        {tool.name}
      </Label>
      <Label x={TEXT_X} y={y + 54} size={14} anchor="start">
        {tool.desc}
      </Label>

      {/* 見る対象の札 */}
      <rect x={RIGHT - tagW} y={y + 12} width={tagW} height={24} rx={12} fill={C.bg} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={RIGHT - tagW / 2} y={y + 28.5} size={13} weight={700}>
        {tool.target}
      </Label>

      {/* 答えてくれる質問の吹き出し（左上に小さなしっぽ） */}
      <path
        d={`M${TEXT_X + 16} ${bubbleY}l8 -8l8 8`}
        fill={C.bg}
        stroke={C[tone]}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
      <rect x={TEXT_X} y={bubbleY} width={RIGHT - TEXT_X} height={bubbleH} rx={10} fill={C.bg} stroke={C[tone]} strokeWidth={1.8} />
      {/* しっぽと吹き出しのつなぎ目の線を消す */}
      <path d={`M${TEXT_X + 17.5} ${bubbleY}h13`} stroke={C.bg} strokeWidth={3} />
      <Label x={TEXT_X + 12} y={bubbleY + 23} size={16} weight={700} anchor="start">
        {`「${tool.question}」`}
      </Label>
    </g>
  )
}

export default function MonitoringMap(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="運用の道具の使い分け：Amazon CloudWatch は「いまの状態と性能」、AWS CloudTrail は「だれが・いつ・何をしたか」、AWS Config は「設定がどう変わったか」、AWS Trusted Advisor は「ベストプラクティスから外れていないか」、AWS Health Dashboard は「AWS 側で障害やメンテナンスはないか」に答える"
      >
        <Label x={PAD + 2} y={22} size={14} anchor="start" color={C.muted}>
          吹き出し＝その道具が答えてくれる質問。右上の札＝見る対象
        </Label>
        {TOOLS.map((t, i) => (
          <ToolBar key={t.name} tool={t} y={TOP + i * (BAR_H + GAP)} />
        ))}
      </Svg>
    </div>
  )
}
