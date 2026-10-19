import { C, Label, Svg, type FigureProps } from './kit'

/**
 * S3 のストレージクラスの選び方（費用の面から。静的な流れ図）。
 * 上から下へ、ひし形の質問 → 結果の横長のバー。
 * ① アクセスの傾向が分からない・変わる？ → はい：S3 Intelligent-Tiering／いいえ ↓
 * ② どのくらいの頻度で読む？ → よく読む：S3 Standard／たまに読む：S3 Standard-IA（作り直せるなら One Zone-IA）／めったに読まない ↓
 * ③ 取り出しにどれだけ待てる？ → 待てない：Glacier Instant Retrieval／数分〜数時間：Glacier Flexible Retrieval／12 時間ほど：Glacier Deep Archive
 * 各結果のバーの最後の行に 3 つのチップ（保存の料金＝■ の数と文字・最低保存期間・取り出しの料金）。料金の額は書かない。
 * 枝は左の縦の幹から右向きの矢印で出し、条件の文字をその横に書く（向きと文字で区別し、色は補助）。
 * 最後に、最低保存期間より早く消したときの料金と、ライフサイクルルールの一言。
 * スマホでも横にスクロールしない幅（560）
 */

const W = 560
const X = 8
const BW = W - X * 2
/** 質問のバーの両端のとがり（ひし形風）と高さ */
const TIP = 16
const Q_H = 42
/** 枝を出す左の縦の幹の x */
const TRUNK_X = 36
/** 結果のバーの左端・右端・内側の余白 */
const BAR_X = 56
const BAR_R = W - X
const BAR_IN = 12
/** 枝の条件の行の高さ（文字の行 → バーの上端） */
const COND_H = 26
/** チップ */
const CHIP_SIZE = 12
const CHIP_H = 22
const CHIP_PAD = 8
const CHIP_GAP = 6
const CHIP_ROW_GAP = 6
/** 保存の料金の目盛り（■）の 1 つの大きさとすき間 */
const CELL = 10
const CELL_GAP = 3
const COST_PREFIX = '保存の料金：'
/** すき間：質問のバー → 最初の枝／結果のバー → 次の枝／最後の結果のバー → 次の質問（「いいえ」の文字の行を含む） */
const GAP_Q = 12
const GAP_BAR = 12
const GAP_NEXT = 48
const TOP = 60

interface Chip {
  text: string
  /** ■ の数（保存の料金）。文字の前に置く */
  squares?: number
  tone?: 'plain' | 'warn' | 'info'
}
interface Result {
  name: string
  desc: string
  note?: string
  noteTone?: 'muted' | 'warn'
  chips: Chip[]
}
interface Branch {
  /** 枝の条件（「はい」「よく読む（毎日〜毎週）」など） */
  cond: string
  result: Result
}
interface Q {
  no: string
  text: string
  branches: Branch[]
  /** 残りの枝（次の質問へ下りる矢印の文字） */
  next?: string
}

const QUESTIONS: Q[] = [
  {
    no: '①',
    text: 'アクセスの傾向が分からない・変わる？',
    branches: [
      {
        cond: 'はい',
        result: {
          name: 'S3 Intelligent-Tiering',
          desc: 'アクセスに合わせて自動で層を移す（取り出しの料金なし）',
          note: 'オブジェクトごとに少額の監視の料金がかかる',
          chips: [{ text: '保存の料金：層によって変わる', tone: 'info' }, { text: '最低保存期間：なし' }, { text: '取り出しの料金：なし' }],
        },
      },
    ],
    next: 'いいえ',
  },
  {
    no: '②',
    text: 'どのくらいの頻度で読む？',
    branches: [
      {
        cond: 'よく読む（毎日〜毎週）',
        result: {
          name: 'S3 Standard',
          desc: 'いちばん基本のクラス。いつでもすぐ読める',
          chips: [{ text: '高い', squares: 5 }, { text: '最低保存期間：なし' }, { text: '取り出しの料金：なし' }],
        },
      },
      {
        cond: 'たまに読む（目安：月に 1 回ほど）。読むときはすぐ要る',
        result: {
          name: 'S3 Standard-IA',
          desc: 'たまにしか読まないが、読むときはすぐ要るデータ',
          note: '作り直せるデータなら S3 One Zone-IA（1 つの AZ だけに保存。さらに安い）',
          noteTone: 'warn',
          chips: [{ text: '', squares: 4 }, { text: '最低保存期間：30 日' }, { text: '取り出しの料金：あり', tone: 'warn' }],
        },
      },
    ],
    next: 'めったに読まない → ③へ',
  },
  {
    no: '③',
    text: '取り出しにどれだけ待てる？',
    branches: [
      {
        cond: '待てない（ミリ秒で要る）',
        result: {
          name: 'S3 Glacier Instant Retrieval',
          desc: 'めったに読まないが、読むときはミリ秒で取り出せる',
          chips: [{ text: '', squares: 3 }, { text: '最低保存期間：90 日' }, { text: '取り出しの料金：あり', tone: 'warn' }],
        },
      },
      {
        cond: '数分〜数時間なら待てる',
        result: {
          name: 'S3 Glacier Flexible Retrieval',
          desc: '取り出しに数分〜数時間（取り出し方で変わる）',
          chips: [{ text: '', squares: 2 }, { text: '最低保存期間：90 日' }, { text: '取り出しの料金：取り出し方で変わる', tone: 'warn' }],
        },
      },
      {
        cond: '12 時間ほど待てる（ほぼ読まない長期保管）',
        result: {
          name: 'S3 Glacier Deep Archive',
          desc: '長く保管するだけのデータ。標準の取り出しで 12 時間以内',
          chips: [{ text: '安い', squares: 1 }, { text: '最低保存期間：180 日' }, { text: '取り出しの料金：あり', tone: 'warn' }],
        },
      },
    ],
  },
]

/** 文字のおおよその幅（全角＝文字の大きさ、半角＝0.58 倍、空白＝0.3 倍） */
const textWidth = (s: string, size: number) =>
  [...s].reduce((a, ch) => a + (ch === ' ' ? size * 0.3 : ch.charCodeAt(0) > 0x2e7f ? size : size * 0.58), 0)

/** チップの幅。保存の料金は「保存の料金：」＋ ■ の目盛り（＋ 文字） */
const chipW = (c: Chip) =>
  c.squares
    ? Math.ceil(textWidth(COST_PREFIX, CHIP_SIZE) + c.squares * CELL + (c.squares - 1) * CELL_GAP + (c.text ? 5 + textWidth(c.text, CHIP_SIZE) : 0)) + CHIP_PAD * 2
    : Math.ceil(textWidth(c.text, CHIP_SIZE)) + CHIP_PAD * 2

/** チップを左から並べ、右端を超えたら次の行へ折り返す */
function layoutChips(chips: Chip[], x0: number, right: number): { c: Chip; x: number; row: number }[] {
  const out: { c: Chip; x: number; row: number }[] = []
  let x = x0
  let row = 0
  for (const c of chips) {
    const w = chipW(c)
    if (x > x0 && x + w > right) {
      x = x0
      row += 1
    }
    out.push({ c, x, row })
    x += w + CHIP_GAP
  }
  return out
}
const chipRows = (chips: Chip[]) => layoutChips(chips, BAR_X + BAR_IN, BAR_R - BAR_IN).reduce((m, p) => Math.max(m, p.row), 0) + 1

/** 結果のバーの高さ（名前 → 一言 → 注意 → チップ） */
const barHeight = (r: Result) => {
  const chipsTop = (r.note ? 72 : 54) // チップの上端（バーの上端から）
  const rows = chipRows(r.chips)
  return chipsTop + rows * CHIP_H + (rows - 1) * CHIP_ROW_GAP + 11
}

/** 各質問のバーの上端と、各枝（条件の行）の上端を順に決める */
const Q_Y: number[] = []
const BR_Y: number[][] = []
let H = 0
{
  let y = TOP
  QUESTIONS.forEach((q) => {
    Q_Y.push(y)
    y += Q_H + GAP_Q
    const ys: number[] = []
    q.branches.forEach((b, i) => {
      ys.push(y)
      y += COND_H + barHeight(b.result) + (i < q.branches.length - 1 ? GAP_BAR : 0)
    })
    BR_Y.push(ys)
    y += q.next ? GAP_NEXT : 0
  })
  H = y
}
const LAST_Q = QUESTIONS[QUESTIONS.length - 1]
const LAST_BR = BR_Y[QUESTIONS.length - 1]
const FLOW_END = LAST_BR[LAST_BR.length - 1] + COND_H + barHeight(LAST_Q.branches[LAST_Q.branches.length - 1].result)
const FOOT_Y = FLOW_END + 20
const FOOT_H = 54
H = FOOT_Y + FOOT_H + 8

/** 質問のバー（両端をとがらせた形。左に番号） */
function QBar({ y, q }: { y: number; q: Q }) {
  const l = X
  const r = X + BW
  const pts = `${l + TIP},${y} ${r - TIP},${y} ${r},${y + Q_H / 2} ${r - TIP},${y + Q_H} ${l + TIP},${y + Q_H} ${l},${y + Q_H / 2}`
  return (
    <g>
      <polygon points={pts} fill={C.panel} stroke={C.line} strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={l + TIP + 8} y={y + Q_H / 2 - 13} width={30} height={26} rx={13} fill={C.fg} />
      <Label x={l + TIP + 23} y={y + Q_H / 2 + 5} size={14} weight={700} color={C.bg}>
        {q.no}
      </Label>
      <Label x={l + TIP + 50} y={y + Q_H / 2 + 5} size={14} weight={700} anchor="start">
        {q.text}
      </Label>
    </g>
  )
}

/** チップ（「最低保存期間：30 日」など。保存の料金は ■ を強調色で） */
function ChipView({ c, x, y }: { c: Chip; x: number; y: number }) {
  const w = chipW(c)
  const tone = c.tone ?? 'plain'
  const stroke = tone === 'warn' ? C.warn : tone === 'info' ? C.info : C.line
  const fill = tone === 'warn' ? C.warnSoft : tone === 'info' ? C.infoSoft : C.bg
  return (
    <g>
      <rect x={x} y={y} width={w} height={CHIP_H} rx={CHIP_H / 2} fill={fill} stroke={stroke} strokeWidth={1.3} />
      {c.squares ? (
        <g>
          <Label x={x + CHIP_PAD} y={y + 15.5} size={CHIP_SIZE} anchor="start">
            {COST_PREFIX}
          </Label>
          {Array.from({ length: c.squares }, (_, i) => (
            <rect
              key={i}
              x={x + CHIP_PAD + textWidth(COST_PREFIX, CHIP_SIZE) + i * (CELL + CELL_GAP)}
              y={y + (CHIP_H - CELL) / 2}
              width={CELL}
              height={CELL}
              rx={2}
              fill={C.accent}
            />
          ))}
          {c.text && (
            <Label x={x + CHIP_PAD + textWidth(COST_PREFIX, CHIP_SIZE) + c.squares * CELL + (c.squares - 1) * CELL_GAP + 5} y={y + 15.5} size={CHIP_SIZE} anchor="start" weight={700}>
              {c.text}
            </Label>
          )}
        </g>
      ) : (
        <Label x={x + CHIP_PAD} y={y + 15.5} size={CHIP_SIZE} anchor="start" weight={tone === 'plain' ? 400 : 700}>
          {c.text}
        </Label>
      )}
    </g>
  )
}

/** 結果のバー：名前・一言・（注意）・チップ */
function ResultBar({ y, r }: { y: number; r: Result }) {
  const h = barHeight(r)
  const chipsTop = y + (r.note ? 72 : 54)
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_R - BAR_X} height={h} rx={10} fill={C.bg} stroke={C.accent} strokeWidth={2.4} />
      <Label x={BAR_X + BAR_IN} y={y + 23} size={15} weight={700} anchor="start">
        {r.name}
      </Label>
      <Label x={BAR_X + BAR_IN} y={y + 42} size={13} anchor="start">
        {r.desc}
      </Label>
      {r.note && (
        <Label x={BAR_X + BAR_IN} y={y + 60} size={12.5} anchor="start" color={r.noteTone === 'warn' ? C.warn : C.muted} weight={r.noteTone === 'warn' ? 700 : 400}>
          {r.note}
        </Label>
      )}
      {layoutChips(r.chips, BAR_X + BAR_IN, BAR_R - BAR_IN).map((p, i) => (
        <ChipView key={i} c={p.c} x={p.x} y={chipsTop + p.row * (CHIP_H + CHIP_ROW_GAP)} />
      ))}
    </g>
  )
}

/** 枝：幹から右向きの矢印と条件の文字。その下に結果のバー */
function BranchView({ y, b }: { y: number; b: Branch }) {
  const ly = y + 13
  return (
    <g>
      <line x1={TRUNK_X} y1={ly} x2={BAR_X - 2} y2={ly} stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
      <Label x={BAR_X + 8} y={ly + 4.5} size={13} weight={700} anchor="start" color={C.accent}>
        {b.cond}
      </Label>
      <ResultBar y={y + COND_H} r={b.result} />
    </g>
  )
}

export default function StorageCostChooser(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="S3 のストレージクラスを費用から選ぶ流れ図：アクセスの傾向が分からないなら S3 Intelligent-Tiering。よく読むなら S3 Standard、たまに読むなら S3 Standard-IA（作り直せるなら S3 One Zone-IA）。めったに読まないなら、取り出しを待てない場合は S3 Glacier Instant Retrieval、数分〜数時間なら S3 Glacier Flexible Retrieval、12 時間ほど待てるなら S3 Glacier Deep Archive。下の結果ほど保存の料金は安いが、最低保存期間は長く、取り出しに料金がかかる"
      >
        <Label x={X} y={22} size={15} weight={700} anchor="start">
          S3 のストレージクラスの選び方（費用の面から）
        </Label>
        <Label x={X} y={43} size={12.5} anchor="start" color={C.muted}>
          保存の料金は
        </Label>
        <rect x={X + 64} y={43 - CELL + 1} width={CELL} height={CELL} rx={2} fill={C.accent} />
        <Label x={X + 78} y={43} size={12.5} anchor="start" color={C.muted}>
          が多いほど高い（②③の結果は下ほど安い）。料金の額は条件で変わるので書かない
        </Label>

        {QUESTIONS.map((q, qi) => {
          const qy = Q_Y[qi]
          const ys = BR_Y[qi]
          const lastB = q.branches[q.branches.length - 1]
          const lastBottom = ys[ys.length - 1] + COND_H + barHeight(lastB.result)
          const nextTop = qi < QUESTIONS.length - 1 ? Q_Y[qi + 1] : null
          // 幹：質問のバーの下端から、最後の枝の矢印の高さ（次の質問があればその上端）まで
          const trunkEnd = nextTop ?? ys[ys.length - 1] + 13
          return (
            <g key={q.no}>
              <QBar y={qy} q={q} />
              <line x1={TRUNK_X} y1={qy + Q_H + 1} x2={TRUNK_X} y2={nextTop ? nextTop - 3 : trunkEnd} stroke={C.line} strokeWidth={2.2} markerEnd={nextTop ? 'url(#arrow)' : undefined} />
              {q.branches.map((b, bi) => (
                <BranchView key={b.cond} y={ys[bi]} b={b} />
              ))}
              {q.next && nextTop && (
                <Label x={TRUNK_X + 12} y={(lastBottom + nextTop) / 2 + 5} size={13} weight={700} anchor="start">
                  {q.next}
                </Label>
              )}
            </g>
          )
        })}

        {/* 最後の一言 */}
        <rect x={X} y={FOOT_Y} width={BW} height={FOOT_H} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
        <Label x={X + 14} y={FOOT_Y + 22} size={13} weight={700} anchor="start" color={C.warn}>
          最低保存期間より早く消すと、残りの日数分の料金もかかる
        </Label>
        <Label x={X + 14} y={FOOT_Y + 42} size={13} anchor="start">
          決まった日数で移すなら、ライフサイクルルールで自動にする
        </Label>
      </Svg>
    </div>
  )
}
