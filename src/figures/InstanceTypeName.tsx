import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * インスタンスタイプの名前の読み方（静的な図）。
 * 上に大きな等幅の文字で「m7g.large」を 1 字ずつ置き、部分ごとに区切りの縦線と下線を入れる（m｜7｜g｜.｜large）。
 * 各部分の下に番号の丸（①〜④）を引き出し線で付け、その下に同じ番号の横長のバーを 4 本積んで説明する。
 * ④ サイズのバーには nano〜2xlarge の箱の列（右へ行くほど大きい）、その下にファミリーの頭文字の早見表（チップ）と、
 * 「先頭の g は GPU、世代の後ろの g は Graviton」の注記。部分と説明の対応は色だけでなく番号で結ぶ。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

type Tone = 'info' | 'accent' | 'amber' | 'ok'

const W = 560
const CX = W / 2

/**
 * 大きな文字（1 字ずつ等間隔に置く）。等幅 44 の字の幅は 0.6em＝26.4 なので、字の間隔を 38 にして、
 * 区切りの縦線（字と字のまん中）と字のあいだを左右とも 4 以上あける（文字の間隔が少し広いフォントでも 3 以上残る）
 */
const NAME = 'm7g.large'
const FS = 44
const ADV = 38
const CHAR_X0 = CX - ((NAME.length - 1) * ADV) / 2
const charX = (i: number) => CHAR_X0 + i * ADV
const TEXT_BASE = 60
const TEXT_TOP = TEXT_BASE - 36
const TEXT_BOTTOM = TEXT_BASE + 12
const UNDER_Y = TEXT_BOTTOM + 4
const BADGE_Y = UNDER_Y + 32

interface Part {
  n: number
  /** 文字の位置（NAME の index） */
  from: number
  to: number
  tone: Tone
  text: string
  title: string
}
const PARTS: Part[] = [
  { n: 1, from: 0, to: 0, tone: 'info', text: 'm', title: 'ファミリー（用途の種類）' },
  { n: 2, from: 1, to: 1, tone: 'accent', text: '7', title: '世代' },
  { n: 3, from: 2, to: 2, tone: 'amber', text: 'g', title: 'プロセッサーの種類（追加の属性）' },
  { n: 4, from: 4, to: 8, tone: 'ok', text: 'large', title: 'サイズ：vCPU とメモリの量' },
]
const partCx = (p: Part) => (charX(p.from) + charX(p.to)) / 2
/** 区切りの縦線（文字と文字の間） */
const SEP_X = [0.5, 1.5, 2.5, 3.5].map((i) => CHAR_X0 + i * ADV)

/** 説明のバー */
const BAR_X = 10
const BAR_W = W - 20
const BAR_GAP = 8
const BAR_H = [56, 56, 98, 134]
const BARS_Y = BADGE_Y + 24
const BAR_YS = BAR_H.reduce<number[]>((ys, _h, i) => [...ys, i === 0 ? BARS_Y : ys[i - 1] + BAR_H[i - 1] + BAR_GAP], [])
/** バーの中の文字の左端（番号の丸と等幅の札の右） */
const TEXT_X = BAR_X + 80

/**
 * ④ サイズの箱の列（右へ行くほど大きい）。いちばん小さい箱でも、等幅 13 の文字（nano・micro）の左右に 7 以上、上下に 4 以上の余白を取る。
 * 箱の列の右端は約 507、右の「…」（16）の右端は約 525 で、バーの右の枠（550）まで 25 ほどあく（左の余白 14 より広い）
 */
const SIZES = ['nano', 'micro', 'small', 'medium', 'large', 'xlarge', '2xlarge']
const SIZE_W0 = 48
const SIZE_H0 = 20
const SIZE_STEP_W = 5
const SIZE_STEP_H = 4
const SIZE_GAP = 6

/** ファミリーの早見表（チップ。行ごとに手で折り返す） */
const FAMILY_ROWS: { letter: string; text: string; on?: boolean }[][] = [
  [
    { letter: 'm', text: '汎用', on: true },
    { letter: 't', text: '汎用（バースト可能）' },
    { letter: 'c', text: 'コンピューティング最適化' },
  ],
  [
    { letter: 'r', text: 'メモリ最適化' },
    { letter: 'i', text: 'ストレージ最適化' },
  ],
  [{ letter: 'p・g', text: '高速コンピューティング（GPU など）' }],
]
/**
 * 頭文字（等幅・太字 13）の幅。等幅の英字は i も含めて 1 字 0.6em なので、少し広めに 0.62em で数える（textWidth は i を細く数える）。
 * 「・」などの全角の字は 1em
 */
const letterW = (s: string) => [...s].reduce((w, ch) => w + ((ch.codePointAt(0) ?? 0) >= 0x2e80 ? 13 : 0.62 * 13), 0)
/**
 * チップの幅：左右の余白 12 ＋ 頭文字（等幅・太字）＋ 3 ＋「＝」＋ 3 ＋ 説明。文字の幅は広めの見積もり（実機の字幅より広め）
 * いちばん長い 1 行目（m・t・c）でも右端は約 506 で、早見表の枠（右の内側 536）に収まる
 */
const chipW = (c: { letter: string; text: string }) => Math.ceil(12 + Math.max(letterW(c.letter), textWidth(c.letter, 13, true)) + 3 + textWidth('＝', 13) + 3 + textWidth(c.text, 13) + 12)
const CHIP_H = 26
const CHIP_PITCH = 32
const FAM_Y = BAR_YS[3] + BAR_H[3] + 12
const FAM_H = 30 + FAMILY_ROWS.length * CHIP_PITCH + 2
const NOTE_Y = FAM_Y + FAM_H + 24
const H = NOTE_Y + 20 + 12

/** 番号の丸（①〜④）。部分の色で塗る */
function Badge({ cx, cy, n, tone }: { cx: number; cy: number; n: number; tone: Tone }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={11} fill={C[tone]} />
      <Label x={cx} y={cy + 4.5} size={13} weight={700} color={C.bg}>
        {String(n)}
      </Label>
    </g>
  )
}

/** バーの左の等幅の札（名前のその部分） */
function Tile({ x, cy, text, tone, w }: { x: number; cy: number; text: string; tone: Tone; w: number }) {
  return (
    <g>
      <rect x={x} y={cy - 14} width={w} height={28} rx={5} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      <Label x={x + w / 2} y={cy + 6} size={17} weight={700} mono color={C[tone]}>
        {text}
      </Label>
    </g>
  )
}

/** バーの枠と、左の番号・札・見出し */
function Bar({ i, children }: { i: number; children?: ReactNode }) {
  const p = PARTS[i]
  const y = BAR_YS[i]
  const tileW = p.text.length > 1 ? 64 : 34
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H[i]} rx={10} fill={C.panel} stroke={C[p.tone]} strokeWidth={1.8} />
      <Badge cx={BAR_X + 20} cy={y + 20} n={p.n} tone={p.tone} />
      <Tile x={BAR_X + 38} cy={y + 20} text={p.text} tone={p.tone} w={tileW} />
      <Label x={BAR_X + 38 + tileW + 10} y={y + 25} size={15} weight={700} anchor="start">
        {p.title}
      </Label>
      {children}
    </g>
  )
}

export default function InstanceTypeName(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="インスタンスタイプの名前 m7g.large の読み方：m＝ファミリー（汎用）、7＝世代、g＝プロセッサーの種類（AWS Graviton）、large＝サイズ（vCPU とメモリの量）。ファミリーの頭文字の早見表つき"
      >
        {/* ---------- 名前（1 字ずつ） ---------- */}
        {NAME.split('').map((ch, i) => {
          const part = PARTS.find((p) => i >= p.from && i <= p.to)
          return (
            <Label key={i} x={charX(i)} y={TEXT_BASE} size={FS} weight={700} mono color={part ? C[part.tone] : C.muted}>
              {ch}
            </Label>
          )
        })}
        {SEP_X.map((x) => (
          <line key={x} x1={x} y1={TEXT_TOP} x2={x} y2={TEXT_BOTTOM} stroke={C.line} strokeWidth={1.5} strokeDasharray="4 3" />
        ))}
        {/* 部分ごとの下線・引き出し線・番号 */}
        {PARTS.map((p) => {
          const x1 = charX(p.from) - 12
          const x2 = charX(p.to) + 12
          const cx = partCx(p)
          return (
            <g key={p.n}>
              <line x1={x1} y1={UNDER_Y} x2={x2} y2={UNDER_Y} stroke={C[p.tone]} strokeWidth={4} strokeLinecap="round" />
              <line x1={cx} y1={UNDER_Y + 4} x2={cx} y2={BADGE_Y - 12} stroke={C[p.tone]} strokeWidth={1.8} />
              <Badge cx={cx} cy={BADGE_Y} n={p.n} tone={p.tone} />
            </g>
          )
        })}

        {/* ---------- ① ファミリー ---------- */}
        <Bar i={0}>
          {/* 見積もりで右端が約 520（バーの右端 550 まで 30）。英字の広いフォントでもバーの枠にかからない長さにする */}
          <Label x={TEXT_X} y={BAR_YS[0] + 46} size={14} anchor="start">
            m ＝ 汎用（General purpose）。頭文字で用途が分かる（下の表）
          </Label>
        </Bar>

        {/* ---------- ② 世代 ---------- */}
        <Bar i={1}>
          <Label x={TEXT_X} y={BAR_YS[1] + 46} size={14} anchor="start">
            数字が大きいほど新しい（例：m6g より m7g が新しい世代）
          </Label>
        </Bar>

        {/* ---------- ③ プロセッサーの種類 ---------- */}
        <Bar i={2}>
          <Label x={TEXT_X} y={BAR_YS[2] + 46} size={14} anchor="start">
            ここでは AWS Graviton（AWS が設計した Arm の CPU）
          </Label>
          <Label x={TEXT_X} y={BAR_YS[2] + 66} size={14} anchor="start">
            ほかに a ＝ AMD、i ＝ Intel。機能を表す文字もある：
          </Label>
          <Label x={TEXT_X} y={BAR_YS[2] + 86} size={14} anchor="start">
            d ＝ インスタンスストア付き、n ＝ ネットワークが強い など
          </Label>
        </Bar>

        {/* ---------- ④ サイズ ---------- */}
        <Bar i={3}>
          {(() => {
            const y = BAR_YS[3]
            const bottom = y + 102
            let x = BAR_X + 14
            return (
              <g>
                {SIZES.map((s, i) => {
                  const w = SIZE_W0 + i * SIZE_STEP_W
                  const h = SIZE_H0 + i * SIZE_STEP_H
                  const on = s === 'large'
                  const bx = x
                  x += w + SIZE_GAP
                  return (
                    <g key={s}>
                      <rect x={bx} y={bottom - h} width={w} height={h} rx={4} fill={on ? C.okSoft : C.bg} stroke={on ? C.ok : C.line} strokeWidth={on ? 2.2 : 1.5} />
                      <Label x={bx + w / 2} y={bottom - h / 2 + 4.5} size={13} weight={on ? 700 : 400} mono>
                        {s}
                      </Label>
                    </g>
                  )
                })}
                <Label x={x + 2} y={bottom - 6} size={16} weight={700} anchor="start" color={C.muted}>
                  …
                </Label>
                {/* 右へ行くほど大きい（文字と矢印） */}
                <Label x={BAR_X + 14} y={y + 53} size={13} weight={700} anchor="start" color={C.ok}>
                  小さい順。右へ行くほど vCPU・メモリが多い
                </Label>
                <line x1={BAR_X + 14 + textWidth('小さい順。右へ行くほど vCPU・メモリが多い', 13, true) + 10} y1={y + 48} x2={x - 10} y2={y + 48} stroke={C.ok} strokeWidth={1.8} markerEnd="url(#arrow-ok)" />
                <Label x={BAR_X + 14} y={y + 124} size={13} anchor="start" color={C.muted}>
                  ファミリーによって使えるサイズは違う（例：nano があるのは t 系だけ）
                </Label>
              </g>
            )
          })()}
        </Bar>

        {/* ---------- ファミリーの早見表 ---------- */}
        <rect x={BAR_X} y={FAM_Y} width={BAR_W} height={FAM_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 4" />
        <Label x={BAR_X + 14} y={FAM_Y + 21} size={14} weight={700} anchor="start">
          ファミリーの頭文字の早見表
        </Label>
        {FAMILY_ROWS.map((row, r) => {
          let x = BAR_X + 14
          const y = FAM_Y + 30 + r * CHIP_PITCH
          return row.map((chip) => {
            const cx = x
            const w = chipW(chip)
            x += w + 8
            return (
              <g key={chip.letter}>
                <rect x={cx} y={y} width={w} height={CHIP_H} rx={13} fill={chip.on ? C.infoSoft : C.bg} stroke={chip.on ? C.info : C.line} strokeWidth={chip.on ? 2 : 1.5} />
                <text x={cx + 12} y={y + 18} fontSize={13} fill={C.fg}>
                  <tspan fontWeight={700} style={{ fontFamily: 'var(--font-mono)' }}>
                    {chip.letter}
                  </tspan>
                  <tspan dx={3}>＝</tspan>
                  <tspan dx={3}>{chip.text}</tspan>
                </text>
              </g>
            )
          })
        })}

        {/* ---------- 注記 ---------- */}
        <Label x={BAR_X + 2} y={NOTE_Y} size={13} anchor="start" color={C.muted}>
          注：先頭の g（例：g5）は GPU のファミリー、世代の後ろの g は Graviton。
        </Label>
        <Label x={BAR_X + 2} y={NOTE_Y + 20} size={13} anchor="start" color={C.muted}>
          i も同じで、先頭ならストレージ最適化、世代の後ろなら Intel。位置で意味が変わる
        </Label>
      </Svg>
    </div>
  )
}
