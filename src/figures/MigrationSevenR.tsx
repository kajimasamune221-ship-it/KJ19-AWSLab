import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 移行の 7 つの R（静的な図）。
 * 横長のバー 7 本を上から積む。上の 2 本は「移さない」（保持・リタイア。点線の枠）、
 * 続く 5 本は「移す」（再配置・リホスト・リプラットフォーム・再購入・リファクタリング。実線の枠）で、
 * アプリに手を入れる量の少ない順に並べる。
 * 各バーは 1 行目に日本語名（太字）と英語名（収まらなければ 2 行目に下ろす）、次に一言、次に「例：」。
 * 「移す」のバーの 1 行目の右端に「変える量」の目盛り（四角 4 つ。塗った数で量を示し、色だけに頼らない）。
 * 目盛りの列の見出しは「目盛り（4 段階）」（「変える量」は左の「↓ 変える量：少ない → 多い（目安）」で言うので、同じ行に 2 回書かない）。
 * 日本語名と英語名は同じ <text> の中で続けて書き、フォントによらず間隔をそろえる。
 * スマホでも横にスクロールせずに見られる幅（560）にし、長い文は折り返す
 */

interface Strategy {
  ja: string
  en: string
  what: string
  example: string
  /** 変える量（四角 4 つのうち塗る数）。「移さない」は無し */
  change?: number
}

const KEEP: Strategy[] = [
  {
    ja: '保持',
    en: 'Retain／リテイン',
    what: 'いまは移さず、元の場所に残す',
    example: '例：最近更新したばかり・法令でいまの場所に置く必要がある・移す準備がまだ',
  },
  {
    ja: 'リタイア',
    en: 'Retire',
    what: '使っていないアプリを止めて廃止する',
    example: '例：ほとんど使われていない古い社内システム',
  },
]

const MOVE: Strategy[] = [
  {
    ja: '再配置',
    en: 'Relocate／リロケート',
    what: '仮想化の基盤ごと、多くのサーバーをまとめてそのまま移す',
    example: '例：社内の仮想化基盤のサーバー群を、AWS 上の同じ種類の仮想化基盤へ移す\n（アプリも OS も変えない）',
    change: 1,
  },
  {
    ja: 'リホスト',
    en: 'Rehost／リフトアンドシフト',
    what: 'アプリにも OS にも手を入れず、サーバーをそのまま EC2 へ移す',
    example: '例：AWS Application Migration Service で丸ごと複製する',
    change: 1,
  },
  {
    ja: 'リプラットフォーム',
    en: 'Replatform／リフトアンドリシェイプ',
    what: 'アプリの中身はほぼそのまま、一部をマネージドに替える',
    example: '例：自前のデータベースを Amazon RDS へ',
    change: 2,
  },
  {
    ja: '再購入',
    en: 'Repurchase／ドロップアンドショップ',
    what: '別の製品（SaaS）に乗り換える',
    example: '例：自社の顧客管理システムを SaaS の CRM へ',
    change: 3,
  },
  {
    ja: 'リファクタリング',
    en: 'Refactor／リアーキテクト',
    what: 'クラウドに合わせて作り直す',
    example: '例：1 つの大きなアプリを、Lambda などのサーバーレスと小さなサービスに分ける',
    change: 4,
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

/** 行頭に来てはいけない文字（句読点・閉じかっこ） */
const NO_LINE_START = new Set(['、', '。', '）', '・', '」', '／'])

/** 文を幅 maxW に折り返す。英数字のつながりは途中で切らない。「\n」は必ずそこで折り返す */
function wrapText(s: string, size: number, maxW: number): string[] {
  if (s.includes('\n')) return s.split('\n').flatMap((part) => wrapText(part, size, maxW))
  const tokens: string[] = []
  let run = ''
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0
    if (code <= 0x7f && ch !== ' ') {
      run += ch
      continue
    }
    if (run) {
      tokens.push(run)
      run = ''
    }
    tokens.push(ch)
  }
  if (run) tokens.push(run)

  const lines: string[] = []
  let line = ''
  for (const t of tokens) {
    const cand = line + t
    if (line && !NO_LINE_START.has(t) && textWidth(cand, size) > maxW) {
      lines.push(line.trimEnd())
      line = t === ' ' ? '' : t
    } else {
      line = cand
    }
  }
  if (line.trim()) lines.push(line.trimEnd())
  return lines
}

const W = 560
const FR_X = 8
const FR_W = W - FR_X * 2
const BAR_X = FR_X + 10
const BAR_W = FR_W - 20
const TX = BAR_X + 12
const TR = BAR_X + BAR_W - 12
const AVAIL = TR - TX
/** 目盛り（四角 4 つ）の幅と、名前の行で目盛りのために空ける幅 */
const SQ = 12
const SQ_GAP = 4
const METER_W = SQ * 4 + SQ_GAP * 3
const METER_RESERVE = METER_W + 14

const NAME_SIZE = 17
const EN_SIZE = 13
const WHAT_SIZE = 14
const EX_SIZE = 13
const HEAD_Y = 24
/** 枠の見出しの行の高さ（枠の上端からバーの上端まで） */
const FRAME_HEAD = 34
const FRAME_PAD_BOTTOM = 10
const BAR_GAP = 8
const FRAME_GAP = 14

interface TextLine {
  text: string
  /** 同じ行に続けて書く英語名（同じ <text> の <tspan> にして、日本語名との間隔をフォントによらずそろえる） */
  tail?: string
  x: number
  dy: number
  size: number
  weight: number
  color: string
}

interface BarLayout {
  s: Strategy
  lines: TextLine[]
  h: number
}

/** バーの中の文字の配置と高さを決める */
function layoutBar(s: Strategy, hasMeter: boolean): BarLayout {
  const lines: TextLine[] = []
  const jaW = textWidth(s.ja, NAME_SIZE)
  const enText = `（${s.en}）`
  const enW = textWidth(enText, EN_SIZE)
  const nameAvail = AVAIL - (hasMeter ? METER_RESERVE : 0)
  let y = 25
  // 全角の「（」は左に空きがあるので、名前との間は詰める（収まるかの判定は全角＝1em の多めの見積もり）
  if (jaW + 2 + enW <= nameAvail) {
    lines.push({ text: s.ja, tail: enText, x: TX, dy: y, size: NAME_SIZE, weight: 700, color: C.fg })
  } else {
    lines.push({ text: s.ja, x: TX, dy: y, size: NAME_SIZE, weight: 700, color: C.fg })
    // スマホで収まらないときは英語名を 2 行目に下ろす
    y += 19
    lines.push({ text: enText, x: TX, dy: y, size: EN_SIZE, weight: 400, color: C.muted })
  }
  y += 22
  for (const t of wrapText(s.what, WHAT_SIZE, AVAIL)) {
    lines.push({ text: t, x: TX, dy: y, size: WHAT_SIZE, weight: 400, color: C.fg })
    y += 19
  }
  y += 1
  for (const t of wrapText(s.example, EX_SIZE, AVAIL)) {
    lines.push({ text: t, x: TX, dy: y, size: EX_SIZE, weight: 400, color: C.muted })
    y += 18
  }
  return { s, lines, h: y - 18 + 5 + 12 }
}

const KEEP_LAYOUT = KEEP.map((s) => layoutBar(s, false))
const MOVE_LAYOUT = MOVE.map((s) => layoutBar(s, true))

const frameHeight = (bars: BarLayout[]) => FRAME_HEAD + bars.reduce((a, b) => a + b.h, 0) + BAR_GAP * (bars.length - 1) + FRAME_PAD_BOTTOM

const F1_Y = HEAD_Y + 18
const F1_H = frameHeight(KEEP_LAYOUT)
const F2_Y = F1_Y + F1_H + FRAME_GAP
const F2_H = frameHeight(MOVE_LAYOUT)
const H = F2_Y + F2_H + 8

/** 変える量の目盛り：四角 4 つのうち n 個を塗る */
function Meter({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <g aria-label={`変える量 ${n}/4`}>
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={x + i * (SQ + SQ_GAP)}
          y={y}
          width={SQ}
          height={SQ}
          rx={2}
          fill={i < n ? C.accent : C.bg}
          stroke={i < n ? C.accent : C.line}
          strokeWidth={1.3}
        />
      ))}
    </g>
  )
}

function Bar({ y, layout, meter }: { y: number; layout: BarLayout; meter: boolean }) {
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={layout.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {layout.lines.map((l, i) => (
        <Label key={i} x={l.x} y={y + l.dy} size={l.size} weight={l.weight} color={l.color} anchor="start">
          {l.text}
          {l.tail && (
            <tspan fontSize={EN_SIZE} fontWeight={400} fill={C.muted}>
              {l.tail}
            </tspan>
          )}
        </Label>
      ))}
      {meter && layout.s.change !== undefined && <Meter x={TR - METER_W} y={y + 13} n={layout.s.change} />}
    </g>
  )
}

/** 枠の中にバーを積む */
function Group({ y, h, bars, meter, dashed, title, note }: { y: number; h: number; bars: BarLayout[]; meter: boolean; dashed: boolean; title: string; note?: string }) {
  let by = y + FRAME_HEAD
  const titleW = textWidth(title, 15)
  return (
    <g>
      <rect
        x={FR_X}
        y={y}
        width={FR_W}
        height={h}
        rx={14}
        fill="none"
        stroke={dashed ? C.muted : C.accent}
        strokeWidth={dashed ? 1.5 : 2}
        strokeDasharray={dashed ? '6 5' : undefined}
      />
      <Label x={FR_X + 14} y={y + 22} size={15} weight={700} anchor="start">
        {title}
      </Label>
      {note && (
        <Label x={FR_X + 14 + titleW + 12} y={y + 22} size={13} anchor="start" color={C.fg}>
          {note}
        </Label>
      )}
      {meter && (
        <Label x={TR} y={y + 22} size={13} anchor="end" color={C.fg}>
          目盛り（4 段階）
        </Label>
      )}
      {bars.map((b) => {
        const el = <Bar key={b.s.ja} y={by} layout={b} meter={meter} />
        by += b.h + BAR_GAP
        return el
      })}
    </g>
  )
}

export default function MigrationSevenR(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg w={W} h={H} title="移行の 7 つの R：移さない 2 つ（保持・リタイア）と、移す 5 つ（再配置・リホスト・リプラットフォーム・再購入・リファクタリング）を、アプリに手を入れる量の少ない順に積んだ図" minWidth={0}>
        <Label x={W / 2} y={HEAD_Y} size={16} weight={700}>
          移行の 7 つの R：アプリに手を入れる量（上ほど少ない）
        </Label>
        <Group y={F1_Y} h={F1_H} bars={KEEP_LAYOUT} meter={false} dashed title="移さない" />
        <Group y={F2_Y} h={F2_H} bars={MOVE_LAYOUT} meter dashed={false} title="移す" note="↓ 変える量：少ない → 多い（目安）" />
      </Svg>
    </div>
  )
}
