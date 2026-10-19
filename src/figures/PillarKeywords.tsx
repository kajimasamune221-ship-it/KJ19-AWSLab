import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 問題文のキーワードから Well-Architected の柱を引く対応表（静的な図）。
 * 上に見出しの行「問題文にこの言葉 → この柱」（左はチップの形、右は柱のバーを小さくした形）。その下に 6 つの柱を横長のバーで上から積む。
 * 各バーは左端に柱ごとの色の帯、左上に番号と名前（太字）、その下にキーワードのチップ（角の丸い小さな四角）を折り返して並べる。
 * ②〜⑤ は名前の後ろに SAA の 4 分野との対応のタグ（「SAA：セキュア」など。375px でも読める 14）を付ける。
 * 柱の区別は色の帯だけでなく番号と名前の文字で示す。スマホでも横にスクロールせずに見られる幅（560）にする
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber' | 'muted'

interface Pillar {
  name: string
  /** SAA の分野との対応（②〜⑤） */
  saa?: string
  keywords: string[]
  tone: Tone
}

const PILLARS: Pillar[] = [
  {
    name: '運用上の優秀性（オペレーショナルエクセレンス）',
    keywords: ['運用をコードで実行する（自動化）', '小さく元に戻せる変更を頻繁に', '運用の手順を見直し、失敗から学ぶ'],
    tone: 'muted',
  },
  {
    name: 'セキュリティ',
    saa: 'SAA：セキュア',
    keywords: ['最小権限・強い ID の基盤', 'すべての層で守る', '追跡できる（トレーサビリティ）', '保管時と転送中のデータを守る'],
    tone: 'warn',
  },
  {
    name: '信頼性',
    saa: 'SAA：レジリエント',
    keywords: ['障害から自動で回復する', '復旧の手順をテストする', '水平にスケールして全体の可用性を上げる'],
    tone: 'ok',
  },
  {
    name: 'パフォーマンス効率',
    saa: 'SAA：高パフォーマンス',
    keywords: ['需要に合った種類と大きさのリソース', 'サーバーレス・数分で世界に展開', '新しい技術を試す（実験の頻度を上げる）'],
    tone: 'info',
  },
  {
    name: 'コスト最適化',
    saa: 'SAA：コスト最適化',
    keywords: ['使った分だけ払う', '費用を測り、部署ごとに分ける（タグ）', 'データセンターの運用にお金をかけない'],
    tone: 'amber',
  },
  {
    name: '持続可能性',
    keywords: ['環境への影響・エネルギーの消費', '使用率を上げて余りを減らす', 'より効率のよい新しいハードウェアとソフトウェアを使う'],
    tone: 'accent',
  },
]

/** 帯の色と、チップの塗り（muted には薄い色が無いので bg。バーの地 panel と同じ色にすると枠線だけに見える） */
const TONE = {
  accent: { line: C.accent, soft: C.accentSoft },
  info: { line: C.info, soft: C.infoSoft },
  warn: { line: C.warn, soft: C.warnSoft },
  ok: { line: C.ok, soft: C.okSoft },
  amber: { line: C.amber, soft: C.amberSoft },
  muted: { line: C.muted, soft: C.bg },
} as const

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

const CHIP_SIZE = 14
const CHIP_H = 26
const CHIP_PAD = 9
const CHIP_GAP = 6
const ROW_PITCH = CHIP_H + 6

interface Chip {
  text: string
  x: number
  w: number
  row: number
}

/** チップを左から並べ、収まらなければ次の行へ折り返す */
function layoutChips(texts: string[], x0: number, availW: number): { chips: Chip[]; rows: number } {
  const chips: Chip[] = []
  let x = x0
  let row = 0
  for (const text of texts) {
    const w = Math.ceil(textWidth(text, CHIP_SIZE)) + CHIP_PAD * 2
    if (x > x0 && x + w > x0 + availW) {
      row += 1
      x = x0
    }
    chips.push({ text, x, w, row })
    x += w + CHIP_GAP
  }
  return { chips, rows: row + 1 }
}

const W = 560
const BAR_X = 10
const BAR_W = W - BAR_X * 2
const GAP = 8
const HEAD_H = 46
const NAME_SIZE = 17
const NAME_X = BAR_X + 58
const CHIP_X = BAR_X + 22
const CHIP_AVAIL = BAR_X + BAR_W - 12 - CHIP_X
/** バーの中の見出しの行の高さ（チップはこの下） */
const BAR_HEAD = 40

const LAYOUT = PILLARS.map((p) => layoutChips(p.keywords, CHIP_X, CHIP_AVAIL))
const BAR_H = LAYOUT.map((l) => BAR_HEAD + l.rows * ROW_PITCH + 4)
const BAR_Y = BAR_H.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? HEAD_H : ys[i - 1] + BAR_H[i - 1] + GAP], [])
const H = BAR_Y[PILLARS.length - 1] + BAR_H[PILLARS.length - 1] + 10

/** 見出しの行「問題文にこの言葉 → この柱」 */
function Heading() {
  const chipText = '問題文にこの言葉'
  const chipW = Math.ceil(textWidth(chipText, 14)) + 22
  const arrowW = 34
  const pillarText = 'この柱'
  /** 柱のバーを小さくした形：左の余白 8・帯 5・間 7・文字・右の余白 10 */
  const pillarW = 8 + 5 + 7 + Math.ceil(textWidth(pillarText, 17)) + 10
  const total = chipW + 10 + arrowW + 10 + pillarW
  const x0 = (W - total) / 2
  const y = 10
  const arrowX = x0 + chipW + 10
  const pillarX = arrowX + arrowW + 10
  return (
    <g>
      <rect x={x0} y={y} width={chipW} height={28} rx={8} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <Label x={x0 + chipW / 2} y={y + 19} size={14} weight={700}>
        {chipText}
      </Label>
      <line x1={arrowX} y1={y + 14} x2={arrowX + arrowW - 2} y2={y + 14} stroke={C.fg} strokeWidth={2.5} markerEnd="url(#arrow)" />
      {/* 柱のバーを小さくした形（角丸の四角＋左端の帯＋太字） */}
      <rect x={pillarX} y={y} width={pillarW} height={28} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <rect x={pillarX + 8} y={y + 6} width={5} height={16} rx={2.5} fill={C.fg} />
      <Label x={pillarX + 20} y={y + 20} size={17} weight={700} anchor="start">
        {pillarText}
      </Label>
    </g>
  )
}

/** SAA の分野のタグ（名前の後ろ） */
function SaaTag({ x, y, text, tone }: { x: number; y: number; text: string; tone: Tone }) {
  const w = Math.ceil(textWidth(text, 14)) + 18
  return (
    <g>
      <rect x={x} y={y} width={w} height={24} rx={12} fill={C.bg} stroke={TONE[tone].line} strokeWidth={1.5} />
      <Label x={x + w / 2} y={y + 17} size={14} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 柱のバー */
function Bar({ i, p }: { i: number; p: Pillar }) {
  const y = BAR_Y[i]
  const h = BAR_H[i]
  const t = TONE[p.tone]
  const { chips } = LAYOUT[i]
  const nameW = Math.ceil(textWidth(p.name, NAME_SIZE))
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 柱ごとの色の帯 */}
      <rect x={BAR_X + 8} y={y + 8} width={6} height={h - 16} rx={3} fill={t.line} />
      {/* 番号と名前 */}
      <circle cx={BAR_X + 36} cy={y + 21} r={13} fill={C.bg} stroke={t.line} strokeWidth={2} />
      <Label x={BAR_X + 36} y={y + 26} size={14} weight={700}>
        {String(i + 1)}
      </Label>
      <Label x={NAME_X} y={y + 27} size={NAME_SIZE} weight={700} anchor="start">
        {p.name}
      </Label>
      {p.saa && <SaaTag x={NAME_X + nameW + 10} y={y + 9} text={p.saa} tone={p.tone} />}
      {/* キーワードのチップ */}
      {chips.map((c) => {
        const cy = y + BAR_HEAD + c.row * ROW_PITCH
        return (
          <g key={c.text}>
            <rect x={c.x} y={cy} width={c.w} height={CHIP_H} rx={7} fill={t.soft} stroke={t.line} strokeWidth={1.2} />
            <Label x={c.x + c.w / 2} y={cy + 18} size={CHIP_SIZE}>
              {c.text}
            </Label>
          </g>
        )
      })}
    </g>
  )
}

export default function PillarKeywords(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="問題文のキーワードから AWS Well-Architected フレームワークの 6 つの柱（運用上の優秀性・セキュリティ・信頼性・パフォーマンス効率・コスト最適化・持続可能性）を引く対応表。②〜⑤ には SAA の 4 分野との対応のタグ"
        minWidth={0}
      >
        <Heading />
        {PILLARS.map((p, i) => (
          <Bar key={p.name} i={i} p={p} />
        ))}
      </Svg>
    </div>
  )
}
