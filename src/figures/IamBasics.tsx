import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * IAM の基本（静的な図）。
 * AWS アカウントの枠の中に、上からルートユーザー（鍵マーク・普段は使わない・MFA）→ ポリシー（JSON の紙：Effect・Action・Resource）
 * → ポリシーを付ける先（IAM グループ・IAM ユーザー・IAM ロール）を横長のバーで縦に積む。ポリシーからは左の幹の線で各バーへ矢印を出す。
 * IAM ロールは「帽子」で描き、Amazon EC2 などのサービス（アカウントの中）と別の AWS アカウント（枠の外）が引き受ける矢印を付ける。
 * 枠の外は縦1列：枠のすぐ下に別の AWS アカウントのバー（点線）、その下に最小権限の原則の横長のバー。
 * ポリシーの紙は Effect・Action・Resource だけを見せ、外側の Version・Statement の行は省略したと注記する（実物の形は PolicyJson の図）。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const FRAME = { x: 8, y: 8, w: 544 }
const IN_X = 22
const IN_R = 538

// ルートユーザー
const ROOT = { x: IN_X, y: 44, w: IN_R - IN_X, h: 78 }
// IAM の見出し
const IAM_Y = ROOT.y + ROOT.h + 30
// ポリシーの紙。いちばん長いコードの行（等幅 13px・38 文字。等幅の英数字は 0.6em で約 296）の右に 8 以上あくよう、幅を 336 にする
const PAPER = { x: IN_X, y: IAM_Y + 14, w: 336, h: 150 }
const CODE_X = PAPER.x + 14
const CODE_Y0 = PAPER.y + 50
const CODE_LH = 20
const NOTE_X = PAPER.x + PAPER.w + 14
// 幹の線（ポリシーから各バーへ）
const TRUNK_X = 44
const BAR_X = 74
const BAR_W = IN_R - BAR_X
const ATTACH_Y = PAPER.y + PAPER.h + 22
const GROUP = { y: ATTACH_Y + 14, h: 96 }
const USER = { y: GROUP.y + GROUP.h + 10, h: 84 }
const ROLE = { y: USER.y + USER.h + 10, h: 92 }
const FRAME_BOTTOM = ROLE.y + ROLE.h + 16
// 枠の外（縦に積む）：別の AWS アカウント → 最小権限の原則
const OTHER = { x: BAR_X, y: FRAME_BOTTOM + 28, w: BAR_W, h: 42 }
/** 別のアカウントからの矢印の x（IAM ロールの帽子の真下） */
const OTHER_ARROW_X = BAR_X + 38
const LEAST = { x: FRAME.x, y: OTHER.y + OTHER.h + 14, w: FRAME.w, h: 58 }
const H = LEAST.y + LEAST.h + 8

/** 人の形（頭と肩） */
function Person({ cx, cy, s = 1, color }: { cx: number; cy: number; s?: number; color: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy - 9 * s} r={7 * s} fill={color} />
      <path d={`M${cx - 12 * s} ${cy + 13 * s}Q${cx - 12 * s} ${cy} ${cx} ${cy}Q${cx + 12 * s} ${cy} ${cx + 12 * s} ${cy + 13 * s}Z`} fill={color} />
    </g>
  )
}

/** 鍵の形 */
function KeyIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={4} strokeLinecap="round">
      <circle cx={cx - 12} cy={cy} r={10} />
      <line x1={cx - 2} y1={cy} x2={cx + 22} y2={cy} />
      <line x1={cx + 13} y1={cy} x2={cx + 13} y2={cy + 8} />
      <line x1={cx + 20} y1={cy} x2={cx + 20} y2={cy + 6} />
    </g>
  )
}

/** 帽子の形（IAM ロール） */
function HatIcon({ cx, cy, color, soft }: { cx: number; cy: number; color: string; soft: string }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy + 12} rx={28} ry={7} fill={soft} stroke={color} strokeWidth={2.5} />
      <path d={`M${cx - 16} ${cy + 11}V${cy - 10}Q${cx - 16} ${cy - 18} ${cx} ${cy - 18}Q${cx + 16} ${cy - 18} ${cx + 16} ${cy - 10}V${cy + 11}Z`} fill={soft} stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
      <rect x={cx - 16} y={cy + 1} width={32} height={6} fill={color} />
    </g>
  )
}

/** 丸角の札 */
function Chip({ x, y, w, h = 26, tone, children, size = 14 }: { x: number; y: number; w: number; h?: number; tone: Tone; children: string; size?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.8} />
      <Label x={x + w / 2} y={y + h / 2 + size * 0.36} size={size} weight={700}>
        {children}
      </Label>
    </g>
  )
}

/** ポリシーの付け先のバー（左の幹から矢印を受ける） */
function Bar({ y, h, tone, children }: { y: number; h: number; tone: Tone; children: ReactNode }) {
  const cy = y + h / 2
  return (
    <g>
      <line x1={TRUNK_X} y1={cy} x2={BAR_X - 2} y2={cy} stroke={C.accent} strokeWidth={2.5} markerEnd="url(#arrow-accent)" />
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={C[tone]} strokeWidth={2} />
      {children}
    </g>
  )
}

const JSON_LINES: { text: string; note?: string }[] = [
  { text: '{' },
  { text: '  "Effect": "Allow",', note: '← 許可か、拒否か' },
  { text: '  "Action": "s3:GetObject",', note: '← 何をするか（操作）' },
  { text: '  "Resource": "arn:aws:s3:::photos/*"', note: '← どれに対してか' },
  { text: '}' },
]

export default function IamBasics(_: FigureProps) {
  const textX = BAR_X + 76
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="IAM の基本：AWS アカウントの中のルートユーザー・ポリシー・IAM グループ・IAM ユーザー・IAM ロールと、ポリシーを付ける先、最小権限の原則を示す図"
        minWidth={0}
      >
        {/* AWS アカウントの枠 */}
        <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={FRAME_BOTTOM - FRAME.y} rx={14} fill="none" stroke={C.fg} strokeWidth={2} />
        <Label x={IN_X} y={FRAME.y + 24} size={16} anchor="start" weight={700}>
          AWS アカウント
        </Label>

        {/* ルートユーザー */}
        <rect x={ROOT.x} y={ROOT.y} width={ROOT.w} height={ROOT.h} rx={10} fill={C.warnSoft} stroke={C.warn} strokeWidth={2} />
        <KeyIcon cx={ROOT.x + 40} cy={ROOT.y + ROOT.h / 2} color={C.warn} />
        <Label x={ROOT.x + 82} y={ROOT.y + 26} size={17} anchor="start" weight={700}>
          ルートユーザー
        </Label>
        <Label x={ROOT.x + 82} y={ROOT.y + 47} size={13} anchor="start">
          アカウントを作ったときのユーザー
        </Label>
        <Label x={ROOT.x + 82} y={ROOT.y + 66} size={13} anchor="start">
          すべての操作ができる
        </Label>
        <Chip x={ROOT.x + ROOT.w - 166} y={ROOT.y + 10} w={154} tone="warn">
          普段は使わない
        </Chip>
        <Chip x={ROOT.x + ROOT.w - 166} y={ROOT.y + 42} w={154} tone="warn">
          MFA を必ず設定
        </Chip>

        {/* IAM の見出し */}
        <line x1={IN_X} y1={IAM_Y - 22} x2={IN_R} y2={IAM_Y - 22} stroke={C.line} strokeWidth={1.2} strokeDasharray="5 5" />
        <Label x={IN_X} y={IAM_Y} size={15} anchor="start" weight={700}>
          IAM：だれに、何を許すかを決めるしくみ
        </Label>

        {/* ポリシーの紙（右上の角を折った形） */}
        <path
          d={`M${PAPER.x} ${PAPER.y}H${PAPER.x + PAPER.w - 22}L${PAPER.x + PAPER.w} ${PAPER.y + 22}V${PAPER.y + PAPER.h}H${PAPER.x}Z`}
          fill={C.bg}
          stroke={C.accent}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <path d={`M${PAPER.x + PAPER.w - 22} ${PAPER.y}V${PAPER.y + 22}H${PAPER.x + PAPER.w}`} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} strokeLinejoin="round" />
        <Label x={CODE_X} y={PAPER.y + 24} size={15} anchor="start" weight={700}>
          ポリシー（JSON の文書）
        </Label>
        {JSON_LINES.map((l, i) => (
          <g key={i}>
            <text x={CODE_X} y={CODE_Y0 + i * CODE_LH} fontSize={13} fill={C.fg} style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'pre' }}>
              {l.text}
            </text>
            {l.note && (
              <Label x={NOTE_X} y={CODE_Y0 + i * CODE_LH} size={13} anchor="start" weight={700}>
                {l.note}
              </Label>
            )}
          </g>
        ))}
        {/* 実際のポリシーは { "Version": …, "Statement": [ { Effect・Action・Resource } ] } の形 */}
        <Label x={NOTE_X} y={CODE_Y0 + 4 * CODE_LH + 4} size={13} anchor="start" color={C.muted}>
          ※ 外側の Version と
        </Label>
        <Label x={NOTE_X + 13} y={CODE_Y0 + 4 * CODE_LH + 21} size={13} anchor="start" color={C.muted}>
          Statement の行は省略
        </Label>

        {/* 幹の線：ポリシー → 各バー */}
        <line x1={TRUNK_X} y1={PAPER.y + PAPER.h} x2={TRUNK_X} y2={ROLE.y + ROLE.h / 2} stroke={C.accent} strokeWidth={2.5} />
        <Label x={TRUNK_X + 12} y={ATTACH_Y + 1} size={13} anchor="start" weight={700} color={C.accent}>
          ポリシーを付ける（アタッチ）
        </Label>

        {/* IAM グループ */}
        <Bar y={GROUP.y} h={GROUP.h} tone="info">
          <Person cx={BAR_X + 26} cy={GROUP.y + GROUP.h / 2 + 2} s={0.85} color={C.info} />
          <Person cx={BAR_X + 50} cy={GROUP.y + GROUP.h / 2 + 2} s={0.85} color={C.info} />
          <Person cx={BAR_X + 38} cy={GROUP.y + GROUP.h / 2 + 12} s={0.9} color={C.info} />
          <Label x={textX} y={GROUP.y + 28} size={16} anchor="start" weight={700}>
            IAM グループ
          </Label>
          <Label x={textX} y={GROUP.y + 50} size={13} anchor="start">
            ユーザーを束ねる
          </Label>
          <Label x={textX} y={GROUP.y + 70} size={13} anchor="start">
            メンバー全員に同じ権限
          </Label>
          {['IAM ユーザー A', 'IAM ユーザー B'].map((name, i) => {
            const y = GROUP.y + 16 + i * 34
            return (
              <g key={name}>
                <rect x={IN_R - 162} y={y} width={150} height={28} rx={8} fill={C.bg} stroke={C.info} strokeWidth={1.5} />
                <Person cx={IN_R - 144} cy={y + 15} s={0.6} color={C.info} />
                <Label x={IN_R - 128} y={y + 19} size={13} anchor="start">
                  {name}
                </Label>
              </g>
            )
          })}
        </Bar>

        {/* IAM ユーザー */}
        <Bar y={USER.y} h={USER.h} tone="info">
          <Person cx={BAR_X + 38} cy={USER.y + USER.h / 2 + 4} s={1.15} color={C.info} />
          <Label x={textX} y={USER.y + 28} size={16} anchor="start" weight={700}>
            IAM ユーザー
          </Label>
          <Label x={textX} y={USER.y + 50} size={13} anchor="start">
            人（1人に1つ作る）
          </Label>
          <Chip x={IN_R - 162} y={USER.y + 14} w={150} tone="info" size={13}>
            長期の認証情報
          </Chip>
          <Label x={IN_R - 87} y={USER.y + 60} size={13}>
            パスワード・
          </Label>
          <Label x={IN_R - 87} y={USER.y + 76} size={13}>
            アクセスキー
          </Label>
        </Bar>

        {/* IAM ロール */}
        <Bar y={ROLE.y} h={ROLE.h} tone="ok">
          <HatIcon cx={BAR_X + 38} cy={ROLE.y + ROLE.h / 2} color={C.ok} soft={C.okSoft} />
          <Label x={textX} y={ROLE.y + 28} size={16} anchor="start" weight={700}>
            IAM ロール
          </Label>
          <Label x={textX} y={ROLE.y + 50} size={13} anchor="start">
            一時的に引き受ける帽子
          </Label>
          <Label x={textX} y={ROLE.y + 70} size={13} anchor="start">
            期限つきの認証情報
          </Label>
          {/* アカウントの中のサービスが引き受ける */}
          <rect x={IN_R - 132} y={ROLE.y + 12} width={120} height={44} rx={8} fill={C.bg} stroke={C.ok} strokeWidth={1.5} />
          <Label x={IN_R - 72} y={ROLE.y + 30} size={13} weight={700}>
            Amazon EC2
          </Label>
          <Label x={IN_R - 72} y={ROLE.y + 48} size={13}>
            などのサービス
          </Label>
          {/* 「引き受ける」の右端と EC2 の箱の左の辺のあいだを 6 以上あける（矢印の真ん中より少し左に置く） */}
          <line x1={IN_R - 138} y1={ROLE.y + 34} x2={IN_R - 194} y2={ROLE.y + 34} stroke={C.ok} strokeWidth={2.5} markerEnd="url(#arrow-ok)" />
          <Label x={IN_R - 172} y={ROLE.y + 24} size={13} color={C.fg}>
            引き受ける
          </Label>
        </Bar>

        {/* 枠の外：別の AWS アカウントが引き受ける（枠のすぐ下の点線のバー → 帽子の真下へ矢印） */}
        <rect x={OTHER.x} y={OTHER.y} width={OTHER.w} height={OTHER.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.8} strokeDasharray="6 4" />
        <Label x={OTHER.x + 16} y={OTHER.y + OTHER.h / 2 + 5.5} size={15} anchor="start" weight={700}>
          別の AWS アカウント
        </Label>
        <Label x={OTHER.x + 176} y={OTHER.y + OTHER.h / 2 + 5} size={13} anchor="start" color={C.muted}>
          （この AWS アカウントの外）
        </Label>
        <line x1={OTHER_ARROW_X} y1={OTHER.y - 2} x2={OTHER_ARROW_X} y2={ROLE.y + ROLE.h + 3} stroke={C.ok} strokeWidth={2.5} markerEnd="url(#arrow-ok)" />
        <Label x={OTHER_ARROW_X + 12} y={FRAME_BOTTOM + 19} size={13} anchor="start">
          引き受ける
        </Label>

        {/* 最小権限の原則（横長のバー） */}
        <rect x={LEAST.x} y={LEAST.y} width={LEAST.w} height={LEAST.h} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
        <Label x={LEAST.x + 14} y={LEAST.y + 24} size={15} anchor="start" weight={700}>
          最小権限の原則
        </Label>
        <Label x={LEAST.x + 14} y={LEAST.y + 46} size={13} anchor="start">
          仕事に必要な操作・リソースだけを許可する。「すべて許可（*）」は避ける
        </Label>
      </Svg>
    </div>
  )
}
