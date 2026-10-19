import { C, Label, Svg, type FigureProps } from './kit'

/**
 * コンピューティングサービスを選ぶ流れ図（静的な図）。
 * 上から下へ、ひし形の質問を 3 つ積む。「はい」はひし形の下の頂点から下の結果のバーへ、
 * 「いいえ」は左の頂点から左のレーンを下って次の質問のひし形（左の頂点）へつなぐ。
 * ①15 分以内・突発的 → AWS Lambda／②ジョブをまとめて → AWS Batch／③コンテナでサーバーの管理なし → AWS Fargate／いいえ → Amazon EC2。
 * 結果のバー：1 行目 サービス名、2 行目 3 つのチップ（時間・管理の量・動き方）、3〜4 行目 一言。
 * はい・いいえは矢印の向きと文字で区別し、色は補助にする。スマホでも横にスクロールせずに見られる幅（560）
 */

/** 文字幅の見積もり（全角＝文字サイズ、半角＝0.58 倍）。チップの幅を決めるのに使う */
const tw = (s: string, size: number) => Array.from(s).reduce((a, ch) => a + (ch.charCodeAt(0) > 0x2e7f ? size : size * 0.58), 0)

const W = 560
const TOP = 18
/** ひし形：左右の頂点の x と高さ */
const D_L = 80
const D_R = 552
const D_H = 104
const D_CX = (D_L + D_R) / 2
/** 「いいえ」の縦のレーンの x */
const NO_X = 30
/** 結果のバー */
const BAR_X = 110
const BAR_W = 552 - BAR_X
const BAR_H = 96
/** ひし形の下の頂点 → バーの上端（「はい」の矢印）／バーの下端 → 次のひし形の上の頂点 */
const GAP_A = 32
const GAP_B = 22
const BLOCK = D_H + GAP_A + BAR_H + GAP_B

interface Result {
  name: string
  chips: [string, string, string]
  desc: string[]
}
interface Q {
  /** ひし形の中の文（2〜3 行）。exampleLast なら最後の行は例（うすい色・小さめ） */
  lines: string[]
  exampleLast?: boolean
  result: Result
}

const QUESTIONS: Q[] = [
  {
    lines: ['1 回の処理が 15 分以内で終わり、', 'リクエストやファイルの到着などの', 'イベントで突発的に動く？'],
    result: {
      name: 'AWS Lambda',
      chips: ['15 分まで', '管理：最も少ない', '突発的'],
      desc: ['サーバーの管理なし。リクエストの数と実行時間で課金。', '呼ばれないときは実行の料金がかからない'],
    },
  },
  {
    lines: ['大量の計算をジョブとして', '順番待ちさせて処理する？', '（夜間の集計・シミュレーションなど）'],
    exampleLast: true,
    result: {
      name: 'AWS Batch',
      chips: ['長くてよい', '管理：少ない', 'まとめて'],
      desc: ['ジョブに合わせて EC2・スポットインスタンス・Fargate の', '実行環境を自動で用意し、終わったら減らす'],
    },
  },
  {
    lines: ['コンテナで常に動くサービスで、', 'サーバー（EC2）の管理はしたくない？'],
    result: {
      name: 'AWS Fargate',
      chips: ['時間の制限なし', '管理：少ない', '常時'],
      desc: ['Amazon ECS・Amazon EKS から使う', 'サーバーレスのコンテナ実行環境（EC2 の台数・OS の管理が不要）'],
    },
  },
]

const FINAL: Result = {
  name: 'Amazon EC2',
  chips: ['時間の制限なし', '管理：多い', '常時'],
  desc: ['OS・インスタンスタイプ・GPU を自分で選べる。', 'ライセンスを持ち込める。Auto Scaling で台数を増減できる'],
}

/** 各ひし形の上の頂点の y */
const Q_Y = QUESTIONS.map((_, i) => TOP + i * BLOCK)
const barY = (i: number) => Q_Y[i] + D_H + GAP_A
/** 最後（いいえ）の EC2 のバー */
const EC2_Y = barY(QUESTIONS.length - 1) + BAR_H + GAP_B
const NOTE_Y = EC2_Y + BAR_H + 24
const H = NOTE_Y + 26

/** ひし形の質問（上の頂点に番号の丸） */
function Diamond({ y, n, q }: { y: number; n: number; q: Q }) {
  const cy = y + D_H / 2
  const pts = `${D_CX},${y} ${D_R},${cy} ${D_CX},${y + D_H} ${D_L},${cy}`
  const count = q.lines.length
  return (
    <g>
      <polygon points={pts} fill={C.panel} stroke={C.line} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={D_CX} cy={y + 2} r={13} fill={C.fg} />
      <Label x={D_CX} y={y + 6.5} size={13} weight={700} color={C.bg}>
        {String(n)}
      </Label>
      {q.lines.map((t, i) => {
        const example = q.exampleLast && i === count - 1
        const by = cy + (i - (count - 1) / 2) * 17 + 4.5
        return (
          <Label key={i} x={D_CX} y={by} size={example ? 12 : 13.5} weight={example ? 400 : 700} color={example ? C.muted : C.fg}>
            {t}
          </Label>
        )
      })}
    </g>
  )
}

/** 小さなチップ（文字で意味を示す。「管理：…」のチップだけ色を付けて見比べやすくする） */
function Chip({ x, y, text, w, highlight }: { x: number; y: number; text: string; w: number; highlight: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={20} rx={10} fill={highlight ? C.accentSoft : C.bg} stroke={highlight ? C.accent : C.line} strokeWidth={1.2} />
      <Label x={x + w / 2} y={y + 14.5} size={12} weight={600}>
        {text}
      </Label>
    </g>
  )
}

/** 結果のバー（太枠）：サービス名／チップ 3 つ／一言 */
function ResultBar({ y, r }: { y: number; r: Result }) {
  let cx = BAR_X + 12
  const chips = r.chips.map((text) => {
    const w = tw(text, 12) + 16
    const x = cx
    cx += w + 8
    return { text, w, x }
  })
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={10} fill={C.bg} stroke={C.accent} strokeWidth={2.6} />
      <Label x={BAR_X + 12} y={y + 22} size={15} weight={700} anchor="start">
        {r.name}
      </Label>
      {chips.map((c) => (
        <Chip key={c.text} x={c.x} y={y + 31} text={c.text} w={c.w} highlight={c.text.startsWith('管理')} />
      ))}
      {r.desc.map((t, i) => (
        <Label key={i} x={BAR_X + 12} y={y + 70 + i * 17} size={12.5} anchor="start">
          {t}
        </Label>
      ))}
    </g>
  )
}

/** 「はい」：ひし形の下の頂点からバーの上端へ、縦の矢印と文字 */
function Yes({ y1, y2 }: { y1: number; y2: number }) {
  return (
    <g>
      <line x1={D_CX} y1={y1 + 2} x2={D_CX} y2={y2 - 3} stroke={C.accent} strokeWidth={2.4} markerEnd="url(#arrow-accent)" />
      <Label x={D_CX + 10} y={(y1 + y2) / 2 + 5} size={13} weight={700} anchor="start" color={C.accent}>
        はい
      </Label>
    </g>
  )
}

/** 「いいえ」：ひし形の左の頂点 → 左のレーンを下る → 次のひし形の左の頂点（または EC2 のバーの左端）へ */
function No({ cy1, cy2, toX }: { cy1: number; cy2: number; toX: number }) {
  return (
    <g>
      <path d={`M${D_L - 2} ${cy1}H${NO_X}V${cy2}H${toX - 3}`} fill="none" stroke={C.line} strokeWidth={2.2} strokeLinejoin="round" markerEnd="url(#arrow)" />
      <Label x={NO_X + 8} y={(cy1 + cy2) / 2 + 5} size={13} weight={700} anchor="start">
        いいえ
      </Label>
    </g>
  )
}

export default function ComputeChooser(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="コンピューティングサービスを選ぶ流れ図：15 分以内で終わりイベントで突発的に動く処理なら AWS Lambda、大量の計算をジョブとしてまとめて処理するなら AWS Batch、コンテナで常に動きサーバーの管理をしたくなければ AWS Fargate、OS やインスタンスまで自分で選び管理するなら Amazon EC2"
      >
        {QUESTIONS.map((q, i) => {
          const y = Q_Y[i]
          const cy = y + D_H / 2
          const by = barY(i)
          const last = i === QUESTIONS.length - 1
          const nextCy = last ? EC2_Y + BAR_H / 2 : Q_Y[i + 1] + D_H / 2
          return (
            <g key={i}>
              <Diamond y={y} n={i + 1} q={q} />
              <Yes y1={y + D_H} y2={by} />
              <ResultBar y={by} r={q.result} />
              <No cy1={cy} cy2={nextCy} toX={last ? BAR_X : D_L} />
            </g>
          )
        })}

        {/* いいえが続いたら EC2 */}
        <ResultBar y={EC2_Y} r={FINAL} />

        <Label x={W / 2} y={NOTE_Y} size={13} weight={700}>
          OS やインスタンスまで自分で選び、管理するなら EC2。
        </Label>
        <Label x={W / 2} y={NOTE_Y + 18} size={13} weight={700}>
          その分、自由度がいちばん高い
        </Label>
      </Svg>
    </div>
  )
}
