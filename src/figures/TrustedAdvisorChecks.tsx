import { C, Label, Svg, type FigureProps } from './kit'

/**
 * AWS Trusted Advisor の 6 つのカテゴリ（静的な図）。
 * 見出しの下に判定の凡例（赤 ×＝対応を推奨・黄 ！＝調査を推奨・緑 ✓＝問題なし。色に加えて記号と文字）を小さな枠に入れる。
 * その下に 6 本の横長のバーを積む。各バーは 1 行目に小さなアイコン（お金・メーター・鍵・盾・目盛り・歯車）とカテゴリ名、
 * 右端にベーシックで使える範囲のチップ（文字）。2 行目にチェックの例。
 * バー・アイコン・チップは判定の 3 色（赤・黄・緑）を使わず、すべて同じ青にする（カテゴリの色が判定に見えないように）。
 * いちばん下に、すべてのチェックを使えるプランの注記。スマホでも横にスクロールせずに見られる幅（560）にする
 */

/** 文字の幅の見積もり（全角＝1em、半角＝0.56em、大文字＝0.68em、空白＝0.3em） */
function textWidth(s: string, size: number): number {
  let w = 0
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0
    if (code > 0x7f) w += size
    else if (ch === ' ') w += size * 0.3
    else if (/[A-Z]/.test(ch)) w += size * 0.68
    else w += size * 0.56
  }
  return w
}

type Icon = 'money' | 'meter' | 'key' | 'shield' | 'gauge' | 'gear'

interface Category {
  name: string
  icon: Icon
  /** チェックの例（行ごと） */
  examples: string[]
  /** ベーシックで使える範囲のチップ */
  chip?: string
}

/** カテゴリの目印の色。判定の 3 色（赤・黄・緑）と取り違えないよう、どのカテゴリも同じ青にする */
const CAT_COLOR = C.info
const CAT_SOFT = C.infoSoft

const CATEGORIES: Category[] = [
  { name: 'コスト最適化', icon: 'money', examples: ['使用率の低い EC2 インスタンス、関連付けられていない Elastic IP アドレス'] },
  { name: 'パフォーマンス', icon: 'meter', examples: ['使用率が高すぎる EC2 インスタンス'] },
  { name: 'セキュリティ', icon: 'key', examples: ['特定のポートを 0.0.0.0/0 に開いたセキュリティグループ', 'ルートユーザーの MFA が無効'], chip: 'ベーシックでは一部' },
  { name: '耐障害性', icon: 'shield', examples: ['EBS のスナップショットが無い・古い', 'RDS がマルチ AZ 配置でない'], chip: 'ベーシックでは一部' },
  { name: 'サービスの制限', icon: 'gauge', examples: ['使用量がサービスクォータ（上限）に近づいている'], chip: 'ベーシックでもすべて' },
  { name: '運用上の優秀性', icon: 'gear', examples: ['ログの記録が有効になっていないリソース'] },
]

const W = 560
const X0 = 10
const X1 = W - X0
const PAD = 14
const TITLE_Y = 24
/** 判定の凡例の枠（上端・高さ）と文字の基線 */
const LEGEND_BOX = { y: 36, h: 30 }
const LEGEND_Y = LEGEND_BOX.y + 20
const BARS_Y = LEGEND_BOX.y + LEGEND_BOX.h + 10
const GAP = 8
const NAME_SIZE = 16
const EX_SIZE = 13
const EX_LH = 18
/** アイコンの丸の中心 x と、名前の左端 */
const ICON_CX = X0 + PAD + 16
const NAME_X = X0 + PAD + 40
const barH = (c: Category) => 40 + c.examples.length * EX_LH + 6
const BAR_Y = CATEGORIES.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? BARS_Y : ys[i - 1] + barH(CATEGORIES[i - 1]) + GAP], [])
const BARS_BOTTOM = BAR_Y[CATEGORIES.length - 1] + barH(CATEGORIES[CATEGORIES.length - 1])
const NOTE = { y: BARS_BOTTOM + 14, h: 58 }
const H = NOTE.y + NOTE.h + 10

/** 判定の凡例の丸（色＋記号） */
function Verdict({ cx, cy, mark, color, soft }: { cx: number; cy: number; mark: string; color: string; soft: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={9} fill={soft} stroke={color} strokeWidth={2} />
      <Label x={cx} y={cy + 4.5} size={12} weight={700} color={color}>
        {mark}
      </Label>
    </g>
  )
}

/** 凡例の 1 行：判定の丸と文字を左から並べ、小さな枠に入れる（下のバーのカテゴリと分けて読めるように） */
function Legend() {
  const items = [
    { mark: '×', text: '赤＝対応を推奨', color: C.warn, soft: C.warnSoft },
    { mark: '！', text: '黄＝調査を推奨', color: C.amber, soft: C.amberSoft },
    { mark: '✓', text: '緑＝問題なし', color: C.ok, soft: C.okSoft },
  ]
  let x = X0 + 10
  const head = 'チェック結果：'
  const nodes = [
    <Label key="head" x={x} y={LEGEND_Y} size={13} anchor="start" weight={700}>
      {head}
    </Label>,
  ]
  x += Math.ceil(textWidth(head, 13)) + 4
  items.forEach((it, i) => {
    nodes.push(<Verdict key={`v${i}`} cx={x + 9} cy={LEGEND_Y - 4.5} mark={it.mark} color={it.color} soft={it.soft} />)
    x += 24
    nodes.push(
      <Label key={`t${i}`} x={x} y={LEGEND_Y} size={13} anchor="start">
        {it.text}
      </Label>,
    )
    x += Math.ceil(textWidth(it.text, 13)) + (i < items.length - 1 ? 18 : 0)
  })
  return (
    <g>
      <rect x={X0} y={LEGEND_BOX.y} width={x + 10 - X0} height={LEGEND_BOX.h} rx={8} fill={C.bg} stroke={C.line} strokeWidth={1.2} />
      {nodes}
    </g>
  )
}

/** カテゴリのアイコン（簡単な形。公式アイコンは使わない） */
function CategoryIcon({ icon, cx, cy, color }: { icon: Icon; cx: number; cy: number; color: string }) {
  const stroke = { fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (icon) {
    case 'money': // 硬貨（¥）
      return (
        <g>
          <circle cx={cx} cy={cy} r={9} {...stroke} />
          <text x={cx} y={cy + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={color}>
            ¥
          </text>
        </g>
      )
    case 'meter': // メーター（半円と針）
      return (
        <g {...stroke}>
          <path d={`M${cx - 10} ${cy + 5}A10 10 0 0 1 ${cx + 10} ${cy + 5}`} />
          <line x1={cx} y1={cy + 5} x2={cx + 6} y2={cy - 3} strokeWidth={2.4} />
          <circle cx={cx} cy={cy + 5} r={1.8} fill={color} />
        </g>
      )
    case 'key': // 鍵（左が持ち手の輪）
      return (
        <g {...stroke} strokeWidth={2.2}>
          <circle cx={cx - 5} cy={cy} r={4.5} />
          <line x1={cx - 0.5} y1={cy} x2={cx + 11} y2={cy} />
          <line x1={cx + 6} y1={cy} x2={cx + 6} y2={cy + 4} />
          <line x1={cx + 10} y1={cy} x2={cx + 10} y2={cy + 4} />
        </g>
      )
    case 'shield': // 盾
      return (
        <g {...stroke}>
          <path d={`M${cx} ${cy - 10}L${cx + 9} ${cy - 6}V${cy + 1}Q${cx + 9} ${cy + 8} ${cx} ${cy + 11}Q${cx - 9} ${cy + 8} ${cx - 9} ${cy + 1}V${cy - 6}Z`} />
          <path d={`M${cx - 4} ${cy}L${cx - 1} ${cy + 3}L${cx + 4} ${cy - 3}`} />
        </g>
      )
    case 'gauge': // 目盛り（横の物差しと、上限の近くまで来た印）
      return (
        <g {...stroke}>
          <line x1={cx - 11} y1={cy + 4} x2={cx + 11} y2={cy + 4} strokeWidth={2.4} />
          {[-8, -4, 0, 4, 8].map((dx, i) => (
            <line key={dx} x1={cx + dx} y1={cy + 4} x2={cx + dx} y2={cy + (i % 2 === 0 ? -4 : -1)} />
          ))}
          <path d={`M${cx + 6} ${cy - 10}l3 5h-6z`} fill={color} stroke="none" />
        </g>
      )
    case 'gear': // 歯車
      return (
        <g {...stroke}>
          <circle cx={cx} cy={cy} r={6} />
          <circle cx={cx} cy={cy} r={2} fill={color} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const r = (deg * Math.PI) / 180
            return <line key={deg} x1={cx + Math.cos(r) * 6.5} y1={cy + Math.sin(r) * 6.5} x2={cx + Math.cos(r) * 10.5} y2={cy + Math.sin(r) * 10.5} strokeWidth={3} />
          })}
        </g>
      )
  }
}

/** 右端のチップ（ベーシックで使える範囲） */
function Chip({ right, cy, text, color, soft }: { right: number; cy: number; text: string; color: string; soft: string }) {
  const w = Math.ceil(textWidth(text, 12.5)) + 18
  return (
    <g>
      <rect x={right - w} y={cy - 11} width={w} height={22} rx={11} fill={soft} stroke={color} strokeWidth={1.5} />
      <Label x={right - w / 2} y={cy + 4.5} size={12.5} weight={700}>
        {text}
      </Label>
    </g>
  )
}

function Bar({ c, y }: { c: Category; y: number }) {
  const h = barH(c)
  return (
    <g>
      <rect x={X0} y={y} width={X1 - X0} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* カテゴリの帯（判定の色ではない。どのカテゴリも同じ色） */}
      <rect x={X0 + 6} y={y + 8} width={5} height={h - 16} rx={2.5} fill={CAT_COLOR} />
      <circle cx={ICON_CX} cy={y + 22} r={15} fill={C.bg} stroke={CAT_COLOR} strokeWidth={1.5} />
      <CategoryIcon icon={c.icon} cx={ICON_CX} cy={y + 22} color={CAT_COLOR} />
      <Label x={NAME_X} y={y + 28} size={NAME_SIZE} weight={700} anchor="start">
        {c.name}
      </Label>
      {c.chip && <Chip right={X1 - PAD} cy={y + 22} text={c.chip} color={CAT_COLOR} soft={CAT_SOFT} />}
      {c.examples.map((e, i) => (
        <Label key={i} x={NAME_X} y={y + 40 + (i + 1) * EX_LH - 4} size={EX_SIZE} anchor="start">
          {i === 0 ? `例：${e}` : `　　${e}`}
        </Label>
      ))}
    </g>
  )
}

export default function TrustedAdvisorChecks(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="AWS Trusted Advisor の 6 つのカテゴリ（コスト最適化・パフォーマンス・セキュリティ・耐障害性・サービスの制限・運用上の優秀性）とチェックの例。チェック結果は赤 ×＝対応を推奨・黄 ！＝調査を推奨・緑 ✓＝問題なし。サービスの制限はベーシックでもすべて、セキュリティと耐障害性はベーシックでは一部。すべてのチェックは Business Support+・Enterprise Support・Unified Operations で使える"
        minWidth={0}
      >
        <Label x={X0} y={TITLE_Y} size={16} weight={700} anchor="start">
          AWS Trusted Advisor の 6 つのカテゴリ
        </Label>
        <Legend />
        {CATEGORIES.map((c, i) => (
          <Bar key={c.name} c={c} y={BAR_Y[i]} />
        ))}

        {/* ---------- すべてのチェックを使えるプラン ---------- */}
        <rect x={X0} y={NOTE.y} width={X1 - X0} height={NOTE.h} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.8} />
        <Label x={X0 + PAD} y={NOTE.y + 23} size={13.5} weight={700} anchor="start">
          すべてのチェックを使えるのは、次の 3 つのプラン（旧プランでは Business 以上）
        </Label>
        <Label x={X0 + PAD} y={NOTE.y + 44} size={13} anchor="start">
          Business Support+・Enterprise Support・Unified Operations
        </Label>
      </Svg>
    </div>
  )
}
