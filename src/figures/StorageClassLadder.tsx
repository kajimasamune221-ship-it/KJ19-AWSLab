import { C, Label, Svg, type FigureProps } from './kit'

/**
 * S3 のストレージクラスのはしご（静的な図）。
 * 左右 2 本の細い柱の間に、横木＝ストレージクラスのバーを上から下へ 6 本。上に凡例（下へ行くほど保存の料金は安く、取り出しは遅く、
 * 最低保存期間は長い。② から下は取り出しにも料金）。各バーは 1 行目にクラス名、2 行目に向いているデータ、3 行目に「取り出し」「最低保存期間」のチップ。
 * 右端に保存の料金の棒（上ほど長い。最上段に「高い」、最下段に「いちばん安い」の文字）。③ には 1 つの AZ だけに保存する注意。
 * はしごの下に、別枠で S3 Intelligent-Tiering（アクセスを見て自動で段を移す）
 *
 * 料金の額は書かず、棒の長さと文字で高い・安いを示す
 *
 * ⑥ の取り出しは、標準の取り出しで 12 時間以内、安い取り出し方法の大量取り出し（Bulk）で 48 時間以内（データの量ではなく方法で決まる）。
 * 「大量取り出し〈Bulk〉」は凡例と同じ言葉（データの量ではなく取り出し方の名前だと分かるように）。
 * チップが 1 行に収まらないとき（⑥）は、「最低保存期間」のチップを次の行に送り、そのぶんバーを高くする
 */

interface Tier {
  name: string
  /** 名前の後ろに添える日本語名 */
  ja?: string
  target: string
  retrieve: string
  minDays: string
  /** 保存の料金の棒の長さ */
  cost: number
  costWord?: string
  note?: string
}

const TIERS: Tier[] = [
  { name: 'S3 Standard', ja: 'S3 標準', target: 'よく読むデータ', retrieve: 'ミリ秒', minDays: 'なし', cost: 100, costWord: '高い' },
  { name: 'S3 Standard-IA', ja: 'S3 標準 - 低頻度アクセス', target: 'たまに読む（目安：月に 1 回くらい）', retrieve: 'ミリ秒', minDays: '30 日', cost: 84 },
  {
    name: 'S3 One Zone-IA',
    target: 'たまに読み、失っても作り直せるデータ',
    retrieve: 'ミリ秒',
    minDays: '30 日',
    cost: 68,
    note: '1 つの AZ だけに保存（ほかのクラスは 3 つ以上の AZ）',
  },
  { name: 'S3 Glacier Instant Retrieval', target: 'めったに読まないが、読むときはすぐ（目安：四半期に 1 回くらい）', retrieve: 'ミリ秒', minDays: '90 日', cost: 52 },
  { name: 'S3 Glacier Flexible Retrieval', target: '年に 1〜2 回、取り出しを待てるデータ', retrieve: '数分〜12 時間（方法による）', minDays: '90 日', cost: 36 },
  { name: 'S3 Glacier Deep Archive', target: '長く保管するだけ（法令の保管など）', retrieve: '12 時間以内（大量取り出し〈Bulk〉は 48 時間以内）', minDays: '180 日', cost: 20, costWord: 'いちばん安い' },
]
const NUMS = ['①', '②', '③', '④', '⑤', '⑥']

const W = 560
/** 柱 */
const POLE_W = 8
const POLE_L = 12
const POLE_R = W - 12 - POLE_W
/** 横木（バー） */
const RUNG_X = POLE_L + POLE_W
const RUNG_R = POLE_R
const TEXT_X = RUNG_X + 16
const TEXT_R = RUNG_R - 16
const RUNG_H = 90
const NOTE_H = 22
const RUNG_GAP = 12
const LAD_TOP = 98

const CHIP_SIZE = 12.5
const CHIP_H = 22
const CHIP_PAD = 8
const CHIP_GAP = 8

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

const chipW = (text: string) => Math.ceil(textWidth(text, CHIP_SIZE)) + CHIP_PAD * 2

/** 小さなチップ 2 つが 1 行に収まるか */
const chipsFit = (t: Tier) => TEXT_X + chipW(`取り出し：${t.retrieve}`) + CHIP_GAP + chipW(`最低保存期間：${t.minDays}`) <= TEXT_R
const CHIP_ROW = CHIP_H + 6
const rungH = (t: Tier) => RUNG_H + (chipsFit(t) ? 0 : CHIP_ROW) + (t.note ? NOTE_H : 0)
const RUNG_Y = TIERS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? LAD_TOP : ys[i - 1] + rungH(TIERS[i - 1]) + RUNG_GAP], [])
const LAD_BOT = RUNG_Y[TIERS.length - 1] + rungH(TIERS[TIERS.length - 1])

const IT_Y = LAD_BOT + 30
const IT_H = 78
const H = IT_Y + IT_H + 8

/** 小さなチップ（「取り出し：…」など）。幅を返すため x を受け取って描く */
function Chip({ x, y, text, tone = 'plain' }: { x: number; y: number; text: string; tone?: 'plain' | 'warn' }) {
  const w = Math.ceil(textWidth(text, CHIP_SIZE)) + CHIP_PAD * 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={CHIP_H} rx={CHIP_H / 2} fill={tone === 'warn' ? C.warnSoft : C.bg} stroke={tone === 'warn' ? C.warn : C.line} strokeWidth={1.3} />
      <Label x={x + CHIP_PAD} y={y + 15.5} size={CHIP_SIZE} anchor="start" weight={tone === 'warn' ? 700 : 400} color={tone === 'warn' ? C.warn : C.fg}>
        {text}
      </Label>
    </g>
  )
}

function Rung({ t, i }: { t: Tier; i: number }) {
  const y = RUNG_Y[i]
  const h = rungH(t)
  const barR = TEXT_R
  const barL = barR - t.cost
  const chip1 = `取り出し：${t.retrieve}`
  const chip2 = `最低保存期間：${t.minDays}`
  const fit = chipsFit(t)
  const noteY = y + 58 + CHIP_ROW * (fit ? 1 : 2)
  return (
    <g>
      <rect x={RUNG_X} y={y} width={RUNG_R - RUNG_X} height={h} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 1 行目：クラス名 */}
      <text x={TEXT_X} y={y + 25} fontSize={15} fontWeight={700} fill={C.fg}>
        {NUMS[i]} {t.name}
        {t.ja && (
          <tspan fontSize={13} fontWeight={400} fill={C.muted}>
            （{t.ja}）
          </tspan>
        )}
      </text>
      {/* 保存の料金の棒（右端。上ほど長い） */}
      <rect x={barL} y={y + 13} width={t.cost} height={12} rx={3} fill={C.accent} />
      {t.costWord && (
        <Label x={barL - 7} y={y + 24} size={12.5} anchor="end" weight={700} color={C.accent}>
          {t.costWord}
        </Label>
      )}
      {/* 2 行目：向いているデータ */}
      <Label x={TEXT_X} y={y + 46} size={13} anchor="start">
        {t.target}
      </Label>
      {/* 3 行目：チップ */}
      <Chip x={TEXT_X} y={y + 58} text={chip1} />
      {fit ? <Chip x={TEXT_X + chipW(chip1) + CHIP_GAP} y={y + 58} text={chip2} /> : <Chip x={TEXT_X} y={y + 58 + CHIP_ROW} text={chip2} />}
      {/* 注意（③） */}
      {t.note && (
        <g>
          <Chip x={TEXT_X} y={noteY} text="注意" tone="warn" />
          <Label x={TEXT_X + chipW('注意') + 8} y={noteY + 15.5} size={12.5} anchor="start" weight={700} color={C.warn}>
            {t.note}
          </Label>
        </g>
      )}
    </g>
  )
}

export default function StorageClassLadder(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="S3 のストレージクラスのはしご：上から S3 Standard、S3 Standard-IA、S3 One Zone-IA、S3 Glacier Instant Retrieval、S3 Glacier Flexible Retrieval、S3 Glacier Deep Archive。下へ行くほど保存の料金は安く、取り出しは遅く、最低保存期間は長い。アクセスの傾向が分からないときは S3 Intelligent-Tiering"
      >
        {/* 凡例 */}
        <Label x={12} y={20} size={13} anchor="start" weight={700}>
          下へ行くほど：保存の料金は安い／取り出しは同じか遅い／最低保存期間は同じか長い
        </Label>
        <Label x={12} y={41} size={13} anchor="start">
          ② から下は、取り出すときにも料金がかかる
        </Label>
        <Label x={12} y={59} size={12.5} anchor="start" color={C.muted}>
          （S3 Glacier Flexible Retrieval の大量取り出し〈Bulk〉は無料）
        </Label>
        <Label x={TEXT_R} y={LAD_TOP - 11} size={12} anchor="end" color={C.muted}>
          棒の長さ ＝ 保存の料金
        </Label>
        <Label x={TEXT_X} y={LAD_TOP - 11} size={12} anchor="start" color={C.muted}>
          ストレージクラス（上から順に）
        </Label>

        {/* 柱 */}
        <rect x={POLE_L} y={LAD_TOP - 10} width={POLE_W} height={LAD_BOT - LAD_TOP + 20} rx={4} fill={C.line} />
        <rect x={POLE_R} y={LAD_TOP - 10} width={POLE_W} height={LAD_BOT - LAD_TOP + 20} rx={4} fill={C.line} />

        {TIERS.map((t, i) => (
          <Rung key={t.name} t={t} i={i} />
        ))}

        {/* はしごの外：Intelligent-Tiering */}
        <rect x={POLE_L} y={IT_Y} width={W - POLE_L * 2} height={IT_H} rx={10} fill={C.infoSoft} stroke={C.info} strokeWidth={2} />
        <text x={TEXT_X} y={IT_Y + 25} fontSize={13} fontWeight={700} fill={C.fg}>
          アクセスの傾向が分からない・変わる →
          <tspan dx={6} fontSize={15} fill={C.info}>
            S3 Intelligent-Tiering
          </tspan>
        </text>
        <Label x={TEXT_X} y={IT_Y + 47} size={13} anchor="start">
          アクセスを見て自動で段を移す（取り出しの料金なし）
        </Label>
        <Label x={TEXT_X} y={IT_Y + 67} size={12.5} anchor="start" color={C.muted}>
          オブジェクトごとに監視の料金が少しかかる
        </Label>
      </Svg>
    </div>
  )
}
