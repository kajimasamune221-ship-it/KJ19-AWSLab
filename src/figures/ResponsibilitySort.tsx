import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 責任の仕分けの表（静的な図）。
 * 横長の帯を 3 本、上から「お客様の責任（クラウド内のセキュリティ）」「共有（両方がそれぞれの範囲で行う）」
 * 「AWS の責任（クラウドのセキュリティ）」の順に積む（SharedResponsibility と同じく AWS が下の土台）。
 * 帯の中に作業のカード（角の丸い小さな四角）を左から並べ、収まらなければ折り返す。
 * 共有のカードは 2 行にして「AWS＝…／お客様＝…」に分ける。
 * パッチのカードには「パッチ管理のうち、お客様の分／AWS の分」と添え、共有の「パッチ管理」と同じ話だと分かるようにする。
 * 帯の区別は見出しの文字と枠の線の種類（お客様＝実線、共有＝二重線、AWS＝太線）で示し、色は補助にする。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

type Tone = 'amber' | 'accent' | 'info'
type Border = 'solid' | 'double' | 'thick'

interface Card {
  /** 1 行目（太字にするのは共有の見出しだけ） */
  main: string
  /** 2 行目（共有：AWS＝…／お客様＝…。ほか：小さな添え書き） */
  sub?: string
}

interface Band {
  title: string
  note?: string
  tone: Tone
  border: Border
  /** 共有のカード（1 行目を太字・2 行目を普通の大きさにする） */
  split: boolean
  cards: Card[]
}

const BANDS: Band[] = [
  {
    title: 'お客様の責任（クラウド内のセキュリティ）',
    tone: 'amber',
    border: 'solid',
    split: false,
    cards: [
      { main: 'データの分類（どれが機密か決める）' },
      { main: '暗号化の設定（使うか・どの鍵か）' },
      { main: 'IAM の権限（だれに何を許すか）' },
      { main: 'セキュリティグループの設定' },
      { main: 'EC2 のゲスト OS のパッチ当て', sub: 'パッチ管理のうち、お客様の分' },
      { main: 'アプリのコード' },
    ],
  },
  {
    title: '共有（両方がそれぞれの範囲で行う）',
    note: '同じ種類の作業を、AWS とお客様がそれぞれの範囲で行う',
    tone: 'accent',
    border: 'double',
    split: true,
    cards: [
      { main: 'パッチ管理', sub: 'AWS＝基盤の機器／お客様＝ゲスト OS とアプリ' },
      { main: '構成管理', sub: 'AWS＝基盤の機器／お客様＝ゲスト OS・データベース・アプリの設定' },
      { main: '意識の向上と教育', sub: 'AWS＝AWS の社員／お客様＝自社の社員' },
    ],
  },
  {
    title: 'AWS の責任（クラウドのセキュリティ）',
    tone: 'info',
    border: 'thick',
    split: false,
    cards: [
      { main: 'データセンターの建物と入館の管理' },
      { main: 'ハードウェアの交換・廃棄' },
      { main: 'ハイパーバイザー（仮想化の基盤）のパッチ', sub: 'パッチ管理のうち、AWS の分' },
      { main: 'AWS のネットワーク機器' },
      { main: 'Amazon RDS・AWS Lambda の OS のパッチ（マネージドのため）', sub: 'パッチ管理のうち、AWS の分' },
    ],
  },
]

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

const W = 560
const BAND_X = 8
const BAND_W = W - BAND_X * 2
const CARD_X0 = BAND_X + 12
const CARD_AVAIL = BAND_W - 24
const CARD_PAD = 10
const CARD_GAP = 8
const ROW_GAP = 8
const MAIN_SIZE = 14
/** パッチのカードの添え書き（スマホで 0.57 倍に縮んでも読めるよう、13 にして本文と同じ色にする） */
const SUB_SIZE = 13
/** 共有のカードの 2 行目 */
const SPLIT_SUB_SIZE = 13
const BAND_GAP = 12
const TOP = 8

const TONE = {
  amber: { line: C.amber, soft: C.amberSoft },
  accent: { line: C.accent, soft: C.accentSoft },
  info: { line: C.info, soft: C.infoSoft },
} as const

interface Placed {
  card: Card
  x: number
  w: number
  row: number
  h: number
}

interface BandLayout {
  band: Band
  cards: Placed[]
  /** 行ごとの高さ */
  rowH: number[]
  /** 帯の上端からカードの 1 行目の上端まで */
  cardsTop: number
  h: number
}

function cardSize(card: Card, split: boolean): { w: number; h: number } {
  const subSize = split ? SPLIT_SUB_SIZE : SUB_SIZE
  const w = Math.ceil(Math.max(textWidth(card.main, MAIN_SIZE), card.sub ? textWidth(card.sub, subSize) : 0)) + CARD_PAD * 2
  const h = card.sub ? 48 : 30
  return { w, h }
}

function layoutBand(band: Band): BandLayout {
  const cards: Placed[] = []
  const rowH: number[] = []
  let x = CARD_X0
  let row = 0
  for (const card of band.cards) {
    const { w, h } = cardSize(card, band.split)
    if (x > CARD_X0 && x + w > CARD_X0 + CARD_AVAIL) {
      row += 1
      x = CARD_X0
    }
    cards.push({ card, x, w, row, h })
    rowH[row] = Math.max(rowH[row] ?? 0, h)
    x += w + CARD_GAP
  }
  const cardsTop = band.note ? 56 : 38
  const h = cardsTop + rowH.reduce((a, b) => a + b, 0) + ROW_GAP * (rowH.length - 1) + 12
  return { band, cards, rowH, cardsTop, h }
}

const LAYOUT = BANDS.map(layoutBand)
const BAND_Y = LAYOUT.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? TOP : ys[i - 1] + LAYOUT[i - 1].h + BAND_GAP], [])
const LAST = LAYOUT.length - 1
const FOOT_Y = BAND_Y[LAST] + LAYOUT[LAST].h + 26
const H = FOOT_Y + 12

/** 帯の枠（実線・二重線・太線） */
function Frame({ y, h, tone, border }: { y: number; h: number; tone: Tone; border: Border }) {
  const color = TONE[tone].line
  if (border === 'double') {
    return (
      <g>
        <rect x={BAND_X} y={y} width={BAND_W} height={h} rx={14} fill={C.bg} stroke={color} strokeWidth={1.5} />
        <rect x={BAND_X + 4} y={y + 4} width={BAND_W - 8} height={h - 8} rx={11} fill="none" stroke={color} strokeWidth={1.5} />
      </g>
    )
  }
  return <rect x={BAND_X} y={y} width={BAND_W} height={h} rx={14} fill={C.bg} stroke={color} strokeWidth={border === 'thick' ? 4.5 : 1.8} />
}

function BandView({ y, layout }: { y: number; layout: BandLayout }) {
  const { band, cards, rowH, cardsTop } = layout
  const t = TONE[band.tone]
  /** 行の上端（帯の上端からの距離） */
  const rowTop = rowH.map((_, r) => cardsTop + rowH.slice(0, r).reduce((a, b) => a + b, 0) + ROW_GAP * r)
  return (
    <g>
      <Frame y={y} h={layout.h} tone={band.tone} border={band.border} />
      <Label x={BAND_X + 16} y={y + 25} size={16} weight={700} anchor="start">
        {band.title}
      </Label>
      {band.note && (
        <Label x={BAND_X + 16} y={y + 45} size={13} anchor="start" color={C.fg}>
          {band.note}
        </Label>
      )}
      {cards.map((p) => {
        const cy = y + rowTop[p.row]
        const h = rowH[p.row]
        const cx = p.x + p.w / 2
        return (
          <g key={p.card.main}>
            <rect x={p.x} y={cy} width={p.w} height={h} rx={8} fill={t.soft} stroke={t.line} strokeWidth={1.3} />
            {p.card.sub ? (
              band.split ? (
                <>
                  <Label x={cx} y={cy + h / 2 - 4} size={MAIN_SIZE} weight={700}>
                    {p.card.main}
                  </Label>
                  <Label x={cx} y={cy + h / 2 + 14} size={SPLIT_SUB_SIZE}>
                    {p.card.sub}
                  </Label>
                </>
              ) : (
                <>
                  <Label x={cx} y={cy + h / 2 - 4} size={MAIN_SIZE}>
                    {p.card.main}
                  </Label>
                  <Label x={cx} y={cy + h / 2 + 14} size={SUB_SIZE}>
                    {p.card.sub}
                  </Label>
                </>
              )
            ) : (
              <Label x={cx} y={cy + h / 2 + 5} size={MAIN_SIZE}>
                {p.card.main}
              </Label>
            )}
          </g>
        )
      })}
    </g>
  )
}

export default function ResponsibilitySort(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="責任の仕分け：お客様の責任（データの分類・暗号化・IAM・セキュリティグループ・ゲスト OS のパッチ・アプリ）、共有（パッチ管理・構成管理・教育）、AWS の責任（建物・ハードウェア・ハイパーバイザー・ネットワーク機器・マネージドサービスの OS）を 3 本の帯に分けた表"
        minWidth={0}
      >
        {LAYOUT.map((l, i) => (
          <BandView key={l.band.title} y={BAND_Y[i]} layout={l} />
        ))}
        <Label x={W / 2} y={FOOT_Y} size={13.5} weight={700}>
          データの分類・暗号化の設定・アクセス権限は、どのサービスでも常にお客様
        </Label>
      </Svg>
    </div>
  )
}
