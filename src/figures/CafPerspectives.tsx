import { C, Label, Svg, type FigureProps } from './kit'

/**
 * AWS クラウド導入フレームワーク（CAF）の 6 つのパースペクティブ（静的な図）。
 * 上段「ビジネス寄り：ビジネスの能力に焦点」（枠は実線）と下段「技術寄り：技術の能力に焦点」（枠は二重線）の 2 つのまとまりを縦に積み、
 * 各段に横長のバーを 3 本ずつ：1 行目にパースペクティブの名前（日本語＋英語・太字）、2 行目に何を見る視点か、3 行目に主な関係者（名前より小さいが 375px でも読める 14）。
 * 段の区別は見出しの文字と枠の線の種類で示し、色は補助。図の下に「得られる効果」のバーと 4 つのチップ。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

interface Perspective {
  ja: string
  en: string
  /** 何を見る視点か */
  focus: string
  /** 主な関係者 */
  people: string
}

interface Group {
  title: string
  tone: 'info' | 'accent'
  /** 枠の線の種類 */
  frame: 'solid' | 'double'
  items: Perspective[]
}

const GROUPS: Group[] = [
  {
    title: 'ビジネス寄り：ビジネスの能力に焦点',
    tone: 'info',
    frame: 'solid',
    items: [
      { ja: 'ビジネス', en: 'Business', focus: 'クラウドへの投資を、事業の成果（デジタル変革）につなげる', people: 'CEO・CFO・CIO など' },
      { ja: '人員', en: 'People', focus: '文化・組織・スキルの育成で、人を変化に備えさせる', people: 'CIO・COO・部門をまたぐ責任者' },
      { ja: 'ガバナンス', en: 'Governance', focus: '取り組みを統制し、利益を最大に・リスクを最小にする（費用とリスクの管理）', people: 'CFO・データやリスクの責任者' },
    ],
  },
  {
    title: '技術寄り：技術の能力に焦点',
    tone: 'accent',
    frame: 'double',
    items: [
      { ja: 'プラットフォーム', en: 'Platform', focus: '拡張できるクラウドの基盤を設計して作る', people: 'CTO・アーキテクト・エンジニア' },
      { ja: 'セキュリティ', en: 'Security', focus: 'データとワークロードの機密性・完全性・可用性を守る', people: 'CISO・監査の担当' },
      { ja: 'オペレーション', en: 'Operations', focus: 'クラウドのサービスを、事業が求める水準で動かし続ける', people: 'インフラと運用の責任者' },
    ],
  },
]

const EFFECTS = ['ビジネスリスクの低減', 'ESG パフォーマンスの向上', '収益の増加', '運用効率の向上']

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
const FRAME_X = 10
const FRAME_W = W - FRAME_X * 2
const BAR_X = 22
const BAR_W = W - BAR_X * 2
const BAR_H = 78
const BAR_GAP = 8
/** 枠の見出しの行の高さ（バーはこの下から） */
const FRAME_HEAD = 38
const FRAME_H = FRAME_HEAD + 3 * BAR_H + 2 * BAR_GAP + 12
const GROUP_GAP = 14
const FRAME_Y = [8, 8 + FRAME_H + GROUP_GAP]

/** 得られる効果のバー */
const EFFECT_Y = FRAME_Y[1] + FRAME_H + GROUP_GAP
const EFFECT_HEAD = '得られる効果'
const EFFECT_CHIP_X = FRAME_X + 12 + Math.ceil(textWidth(EFFECT_HEAD, 15)) + 16
const CHIP_H = 24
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
    const w = Math.ceil(textWidth(text, 13)) + 18
    if (x > x0 && x + w > x0 + availW) {
      row += 1
      x = x0
    }
    chips.push({ text, x, w, row })
    x += w + CHIP_GAP
  }
  return { chips, rows: row + 1 }
}

const EFFECT_CHIPS = layoutChips(EFFECTS, EFFECT_CHIP_X, FRAME_X + FRAME_W - 12 - EFFECT_CHIP_X)
const EFFECT_H = 10 + EFFECT_CHIPS.rows * ROW_PITCH - 6 + 10
const H = EFFECT_Y + EFFECT_H + 8

/** 段の枠（実線か二重線）と見出し */
function Frame({ g, y }: { g: Group; y: number }) {
  const color = C[g.tone]
  return (
    <g>
      {g.frame === 'solid' ? (
        <rect x={FRAME_X} y={y} width={FRAME_W} height={FRAME_H} rx={14} fill="none" stroke={color} strokeWidth={2.2} />
      ) : (
        <g>
          <rect x={FRAME_X} y={y} width={FRAME_W} height={FRAME_H} rx={14} fill="none" stroke={color} strokeWidth={1.6} />
          <rect x={FRAME_X + 6} y={y + 6} width={FRAME_W - 12} height={FRAME_H - 12} rx={9} fill="none" stroke={color} strokeWidth={1.6} />
        </g>
      )}
      <Label x={BAR_X} y={y + 25} size={15} weight={700} anchor="start">
        {g.title}
      </Label>
      <Label x={BAR_X + BAR_W} y={y + 25} size={13} anchor="end" color={C.muted}>
        {g.frame === 'solid' ? '枠：実線' : '枠：二重線'}
      </Label>
    </g>
  )
}

/** パースペクティブのバー */
function Bar({ p, y, tone }: { p: Perspective; y: number; tone: 'info' | 'accent' }) {
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <rect x={BAR_X + 8} y={y + 8} width={6} height={BAR_H - 16} rx={3} fill={C[tone]} />
      <text x={BAR_X + 24} y={y + 26} fontSize={16} fontWeight={700} fill={C.fg}>
        {p.ja}
        <tspan fill={C[tone]} dx={1}>
          （{p.en}）
        </tspan>
      </text>
      <Label x={BAR_X + 24} y={y + 48} size={14} anchor="start">
        {p.focus}
      </Label>
      <Label x={BAR_X + 24} y={y + 67} size={14} anchor="start" color={C.muted}>
        主な関係者：{p.people}
      </Label>
    </g>
  )
}

export default function CafPerspectives(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="AWS クラウド導入フレームワーク（CAF）の 6 つのパースペクティブ：ビジネス寄りのビジネス・人員・ガバナンスと、技術寄りのプラットフォーム・セキュリティ・オペレーション。下に得られる効果"
        minWidth={0}
      >
        {GROUPS.map((g, gi) => {
          const y = FRAME_Y[gi]
          return (
            <g key={g.title}>
              <Frame g={g} y={y} />
              {g.items.map((p, i) => (
                <Bar key={p.en} p={p} y={y + FRAME_HEAD + i * (BAR_H + BAR_GAP)} tone={g.tone} />
              ))}
            </g>
          )
        })}

        {/* 得られる効果 */}
        <rect x={FRAME_X} y={EFFECT_Y} width={FRAME_W} height={EFFECT_H} rx={12} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={FRAME_X + 12} y={EFFECT_Y + EFFECT_H / 2 + 5.5} size={15} weight={700} anchor="start">
          {EFFECT_HEAD}
        </Label>
        {EFFECT_CHIPS.chips.map((c) => {
          const cy = EFFECT_Y + 10 + c.row * ROW_PITCH
          return (
            <g key={c.text}>
              <rect x={c.x} y={cy} width={c.w} height={CHIP_H} rx={7} fill={C.bg} stroke={C.fg} strokeWidth={1.2} />
              <Label x={c.x + c.w / 2} y={cy + 16.5} size={13}>
                {c.text}
              </Label>
            </g>
          )
        })}
      </Svg>
    </div>
  )
}
