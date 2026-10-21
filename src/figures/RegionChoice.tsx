import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * リージョンの選び方（静的な図）。
 * 上に「どのリージョンに置く？」の見出しの箱と下向きの矢印。その下に 4 つの物差しを横長のバーで上から積む：
 * ① 法令とデータの所在（データ主権）・② 利用者との距離（レイテンシー）・③ 使えるサービス・④ 料金。
 * 各バーは 1 行目に番号と名前、2 行目に「確かめる質問」、3 行目に「例：」。
 * ① だけ太い枠にし、「最初に確かめる：満たさないリージョンは候補から外す」のタグを付ける（色だけでなく枠の太さと文字で区別）。
 * 図の下に 1 行「法令で候補を絞り、残りを距離・サービス・料金で比べる」。地図は描かない。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

interface Criterion {
  name: string
  /** 確かめる質問 */
  question: string
  /** 例 */
  example: string
}

const CRITERIA: Criterion[] = [
  {
    name: '法令とデータの所在（データ主権）',
    question: 'データを国や地域の外に置いてよいか？',
    example: '個人情報を国内に置く決まりがある → 国内のリージョンだけが候補',
  },
  {
    name: '利用者との距離（レイテンシー）',
    question: '利用者の近くか？',
    example: '利用者の多くが日本 → 日本のリージョンだと応答が速い',
  },
  {
    name: '使えるサービス',
    question: '使いたいサービスや機能が、そのリージョンにあるか？',
    example: '新しいサービスは一部のリージョンから始まることがある',
  },
  {
    name: '料金',
    question: '同じ構成でいくらか？',
    example: '同じサービスでもリージョンによって料金が違う',
  },
]

const FIRST_TAG = '最初に確かめる：満たさないリージョンは候補から外す'
/** タグの幅：文字の幅の見積もり＋左右の余白 14 ずつ（両端が丸いので、ほかの札より広めにあける） */
const FIRST_TAG_PAD = 14
const FIRST_TAG_W = Math.ceil(textWidth(FIRST_TAG, 13, true)) + FIRST_TAG_PAD * 2
const SUMMARY = '法令で候補を絞り、残りを距離・サービス・料金で比べる'

const W = 560
const BAR_X = 10
const BAR_W = W - BAR_X * 2
const GAP = 10

/** 見出しの箱と矢印 */
const HEAD = { x: 120, y: 8, w: 320, h: 42 }
const ARROW_BOTTOM = HEAD.y + HEAD.h + 28
const BARS_TOP = ARROW_BOTTOM + 4

/** ① はタグの行があるぶん背が高い */
const FIRST_H = 114
const BAR_H = 86
const barY = (i: number) => BARS_TOP + (i === 0 ? 0 : FIRST_H + GAP + (i - 1) * (BAR_H + GAP))
const barH = (i: number) => (i === 0 ? FIRST_H : BAR_H)

const BARS_BOTTOM = barY(CRITERIA.length - 1) + BAR_H
const SUMMARY_Y = BARS_BOTTOM + 18
const SUMMARY_H = 36
const H = SUMMARY_Y + SUMMARY_H + 8

/** 番号の丸 */
function Num({ cx, cy, n, strong }: { cx: number; cy: number; n: number; strong: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={13} fill={strong ? C.accent : C.panel} stroke={C.accent} strokeWidth={strong ? 2 : 1.5} />
      <Label x={cx} y={cy + 5} size={14} weight={700} color={strong ? C.bg : C.fg}>
        {String(n)}
      </Label>
    </g>
  )
}

/** 物差しのバー */
function Bar({ i, c }: { i: number; c: Criterion }) {
  const y = barY(i)
  const h = barH(i)
  const first = i === 0
  const textX = BAR_X + 44
  /** ① はタグの行を挟むので、質問と例の行を下へずらす */
  const shift = first ? 28 : 0
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={first ? C.accentSoft : C.panel} stroke={first ? C.accent : C.line} strokeWidth={first ? 3.5 : 1.5} />
      <Num cx={BAR_X + 24} cy={y + 24} n={i + 1} strong={first} />
      <Label x={textX} y={y + 29} size={17} weight={700} anchor="start">
        {c.name}
      </Label>
      {first && (
        // 「最初に確かめる」のタグ（名前の下の行。文字でも区別する）
        <g>
          <rect x={textX} y={y + 40} width={FIRST_TAG_W} height={24} rx={12} fill={C.accent} />
          <Label x={textX + FIRST_TAG_W / 2} y={y + 57} size={13} weight={700} color={C.bg}>
            {FIRST_TAG}
          </Label>
        </g>
      )}
      <Label x={textX} y={y + 54 + shift} size={14} anchor="start">
        「{c.question}」
      </Label>
      <Label x={textX} y={y + 74 + shift} size={13.5} anchor="start" color={C.muted}>
        例：{c.example}
      </Label>
    </g>
  )
}

export default function RegionChoice(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="リージョンの選び方：まず法令とデータの所在で候補を絞り、残りを利用者との距離・使えるサービス・料金で比べる 4 つの物差しの図"
        minWidth={0}
      >
        {/* 見出しの箱と下向きの矢印 */}
        <rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} rx={21} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={W / 2} y={HEAD.y + 27} size={17} weight={700}>
          どのリージョンに置く？
        </Label>
        <line x1={W / 2} y1={HEAD.y + HEAD.h} x2={W / 2} y2={ARROW_BOTTOM} stroke={C.fg} strokeWidth={2.5} markerEnd="url(#arrow)" />
        <Label x={W / 2 + 12} y={HEAD.y + HEAD.h + 19} size={13} anchor="start" color={C.muted}>
          4 つの物差しで決める
        </Label>

        {/* 4 つの物差し */}
        {CRITERIA.map((c, i) => (
          <Bar key={c.name} i={i} c={c} />
        ))}

        {/* まとめ */}
        <rect x={BAR_X} y={SUMMARY_Y} width={BAR_W} height={SUMMARY_H} rx={18} fill={C.bg} stroke={C.accent} strokeWidth={2} strokeDasharray="7 5" />
        <Label x={W / 2} y={SUMMARY_Y + 24} size={15} weight={700}>
          {SUMMARY}
        </Label>
      </Svg>
    </div>
  )
}
