import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 信頼ポリシーと許可ポリシー（静的な図）。上から下への 1 本の流れ。
 * ① 引き受ける側（プリンシパル）の小さな箱を 1 行に 2 つ（アカウント A の開発者・EC2）
 * ② 1 枚目の紙＝信頼ポリシー（門の形：上の帯を左に張り出させ、その下を引き受けの矢印が通る）。Principal の行を太枠で強調。
 *   一言は「ロールの 2 枚のうち」と範囲を限る（S3 のバケットポリシーなど、リソースベースのポリシーにも Principal は書くため）
 * ③ IAM ロールの箱（帽子の形）。①の開発者から②の門の下を通ってロールへ矢印「引き受ける（AssumeRole）」
 * ④ 2 枚目の紙＝許可ポリシー。Action と Resource の行を強調。Principal は書かない
 * ⑤ S3 バケットの箱。④から矢印「読み取り」。最後にまとめ 2 行。
 * 2 枚の紙は色に加えて「1 枚目／2 枚目」「だれが／何を」の文字で区別する。スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560
const X0 = 10
const X1 = W - X0
/** 本文の列（紙・ロール・バケット）。左に引き受けの矢印の通り道を取る */
const CX = 60
const CW = X1 - CX
const CMID = CX + CW / 2
/** 引き受けの矢印（縦）の x */
const AX = 34

// ---------------- ① 引き受ける側 ----------------
const HEAD_Y = 18
const PRIN = { y: 28, h: 46 }
const DEV = { x: X0, w: 220 }
const EC2 = { x: 250, w: X1 - 250 }
const PRIN_B = PRIN.y + PRIN.h

// ---------------- ② 1 枚目：信頼ポリシー ----------------
const BAND_H = 30
const CODE_SIZE = 13
const CODE_LH = 22
const CODE_X = CX + 12
const P1 = { band: PRIN_B + 34, body: PRIN_B + 34 + BAND_H, h: 112 }
const P1_B = P1.body + P1.h
/** 門の帯は左に張り出す（その下を矢印が通る） */
const GATE_X = AX - 16

const NOTE_LH = 18
const NOTE1_Y = P1_B + 20
/** 1 行は textWidth の見積もりで 470 以内（x=60 から図の右端 560 の手前に収まる）に折り返す */
const NOTES1 = [
  '…:root はルートユーザーのことではなく、アカウント A（111122223333）',
  '全体を信頼するという意味。アカウント A の中のだれに使わせるかは、',
  'アカウント A の側の IAM ポリシー（sts:AssumeRole の許可）で決める',
]
const NOTE2_Y = NOTE1_Y + NOTES1.length * NOTE_LH + 5

// ---------------- ③ ロール ----------------
const ROLE = { y: NOTE2_Y + 20, h: 56 }
const ROLE_B = ROLE.y + ROLE.h

// ---------------- ④ 2 枚目：許可ポリシー ----------------
const P2 = { band: ROLE_B + 30, body: ROLE_B + 30 + BAND_H, h: 112 }
const P2_B = P2.body + P2.h

// ---------------- ⑤ S3 バケット ----------------
const S3 = { y: P2_B + 40, h: 56 }
const S3_B = S3.y + S3.h

// ---------------- まとめ ----------------
const SUM = { y: S3_B + 16, h: 66 }
const H = SUM.y + SUM.h + 8

interface CodeLine {
  key: string
  rest: string
  /** 強調（太枠） */
  hot?: boolean
}
const CODE1: CodeLine[] = [
  { key: '"Effect"', rest: ': "Allow",' },
  { key: '"Principal"', rest: ': {"AWS": "arn:aws:iam::111122223333:root"},', hot: true },
  { key: '"Action"', rest: ': "sts:AssumeRole"' },
]
const CODE2: CodeLine[] = [
  { key: '"Effect"', rest: ': "Allow",' },
  { key: '"Action"', rest: ': "s3:GetObject",', hot: true },
  { key: '"Resource"', rest: ': "arn:aws:s3:::example-bucket/*"', hot: true },
]

/** 人の形（頭と肩） */
function Person({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy - 8} r={7} fill={color} />
      <path d={`M${cx - 12} ${cy + 13}Q${cx - 12} ${cy + 1} ${cx} ${cy + 1}Q${cx + 12} ${cy + 1} ${cx + 12} ${cy + 13}Z`} fill={color} />
    </g>
  )
}

/** サーバーの形（EC2 インスタンス） */
function ServerIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round">
      <rect x={cx - 12} y={cy - 12} width={24} height={10} rx={2} />
      <rect x={cx - 12} y={cy + 2} width={24} height={10} rx={2} />
      <circle cx={cx + 7} cy={cy - 7} r={1.6} fill={color} stroke="none" />
      <circle cx={cx + 7} cy={cy + 7} r={1.6} fill={color} stroke="none" />
    </g>
  )
}

/** 帽子の形（IAM ロール＝引き受けてかぶる帽子） */
function Hat({ cx, cy, color, soft }: { cx: number; cy: number; color: string; soft: string }) {
  return (
    <g>
      <ellipse cx={cx} cy={cy + 9} rx={20} ry={5} fill={soft} stroke={color} strokeWidth={2} />
      <path d={`M${cx - 11} ${cy + 8}V${cy - 6}Q${cx - 11} ${cy - 12} ${cx} ${cy - 12}Q${cx + 11} ${cy - 12} ${cx + 11} ${cy - 6}V${cy + 8}Z`} fill={soft} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <rect x={cx - 11} y={cy} width={22} height={4} fill={color} />
    </g>
  )
}

/** バケツの形（S3 バケット） */
function BucketIcon({ cx, cy, color, soft }: { cx: number; cy: number; color: string; soft: string }) {
  return (
    <g>
      <path d={`M${cx - 16} ${cy - 12}L${cx - 12} ${cy + 14}H${cx + 12}L${cx + 16} ${cy - 12}Z`} fill={soft} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <ellipse cx={cx} cy={cy - 12} rx={16} ry={4.5} fill={soft} stroke={color} strokeWidth={2} />
    </g>
  )
}

/** 紙の帯の右端のタグ（だれが／何を） */
function Tag({ right, cy, text, color }: { right: number; cy: number; text: string; color: string }) {
  const w = Math.ceil(textWidth(text, 14, true)) + 18
  return (
    <g>
      <rect x={right - w} y={cy - 11} width={w} height={22} rx={11} fill={C.bg} stroke={color} strokeWidth={1.6} />
      <Label x={right - w / 2} y={cy + 5} size={14} weight={700} color={color}>
        {text}
      </Label>
    </g>
  )
}

/** ポリシーの紙（帯＋本文の JSON＋一言） */
function Paper({
  bandY,
  bodyY,
  h,
  bandX,
  title,
  tag,
  code,
  note,
  color,
  soft,
}: {
  bandY: number
  bodyY: number
  h: number
  /** 帯の左端（門の形では左に張り出す） */
  bandX: number
  title: string
  tag: string
  code: CodeLine[]
  note: string
  color: string
  soft: string
}) {
  return (
    <g>
      <rect x={CX} y={bodyY - 2} width={CW} height={h + 2} rx={8} fill={C.panel} stroke={color} strokeWidth={1.6} />
      <rect x={bandX} y={bandY} width={X1 - bandX} height={BAND_H} rx={6} fill={soft} stroke={color} strokeWidth={2} />
      <Label x={CX + 12} y={bandY + 20} size={14} weight={700} anchor="start">
        {title}
      </Label>
      <Tag right={X1 - 8} cy={bandY + BAND_H / 2} text={tag} color={color} />
      {code.map((l, i) => {
        const base = bodyY + 12 + 16 + i * CODE_LH
        return (
          <g key={l.key}>
            {/* 強調の枠は行の高さより 2px 低くして、続く 2 行の枠が重ならないようにする */}
            {l.hot && <rect x={CX + 6} y={base - 15} width={CW - 12} height={CODE_LH - 2} rx={5} fill={soft} stroke={color} strokeWidth={2.4} />}
            <text x={CODE_X} y={base} fontSize={CODE_SIZE} fill={C.fg} style={{ fontFamily: 'var(--font-mono)' }}>
              <tspan fontWeight={700} fill={l.hot ? color : C.fg}>
                {l.key}
              </tspan>
              <tspan>{l.rest}</tspan>
            </text>
          </g>
        )
      })}
      <Label x={CX + 12} y={bodyY + 12 + 16 + code.length * CODE_LH + 10} size={13} weight={700} anchor="start" color={color}>
        {note}
      </Label>
    </g>
  )
}

export default function TrustVsPermission(_: FigureProps) {
  const roleMid = ROLE.y + ROLE.h / 2
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="IAM ロールに付く 2 枚の紙：1 枚目の信頼ポリシー（Principal＝だれが引き受けられるか。アカウント A の 111122223333 を信頼）と、2 枚目の許可ポリシー（Action と Resource＝引き受けたあと何ができるか。example-bucket の s3:GetObject）。アカウント A の開発者が門を通ってロール S3ReadRole を引き受け、S3 バケットを読み取る流れ"
        minWidth={0}
      >
        {/* ---------- 引き受けの矢印（箱より先に描いて、門の帯の下を通す） ---------- */}
        <path
          d={`M${AX} ${PRIN_B}V${roleMid}H${CX - 3}`}
          fill="none"
          stroke={C.accent}
          strokeWidth={3}
          strokeLinejoin="round"
          markerEnd="url(#arrow-accent)"
        />
        <Label x={AX + 10} y={P1.band - 12} size={13} weight={700} anchor="start" color={C.accent}>
          引き受ける（AssumeRole）
        </Label>
        {/* EC2 からも同じ門へ */}
        <line x1={EC2.x + EC2.w / 2} y1={PRIN_B} x2={EC2.x + EC2.w / 2} y2={P1.band - 3} stroke={C.line} strokeWidth={1.8} strokeDasharray="5 4" markerEnd="url(#arrow)" />
        <Label x={EC2.x + EC2.w / 2 + 8} y={P1.band - 12} size={13} anchor="start" color={C.muted}>
          EC2 のときも同じ門
        </Label>

        {/* ---------- ① 引き受ける側 ---------- */}
        <Label x={X0} y={HEAD_Y} size={13} weight={700} anchor="start">
          引き受ける側（プリンシパル）
        </Label>
        <rect x={DEV.x} y={PRIN.y} width={DEV.w} height={PRIN.h} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.8} />
        <Person cx={DEV.x + 26} cy={PRIN.y + 23} color={C.accent} />
        <Label x={DEV.x + 48} y={PRIN.y + 28} size={14} weight={700} anchor="start">
          アカウント A の開発者
        </Label>
        <rect x={EC2.x} y={PRIN.y} width={EC2.w} height={PRIN.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.6} />
        <ServerIcon cx={EC2.x + 26} cy={PRIN.y + 23} color={C.fg} />
        <Label x={EC2.x + 48} y={PRIN.y + 28} size={14} weight={700} anchor="start">
          EC2（ec2.amazonaws.com）
        </Label>

        {/* ---------- ② 1 枚目：信頼ポリシー（門） ---------- */}
        <Paper
          bandY={P1.band}
          bodyY={P1.body}
          h={P1.h}
          bandX={GATE_X}
          title="1 枚目：信頼ポリシー＝だれが引き受けられるか"
          tag="だれが"
          code={CODE1}
          note="★ ロールの 2 枚のうち、Principal（だれが）を書くのは信頼ポリシーだけ"
          color={C.amber}
          soft={C.amberSoft}
        />
        {NOTES1.map((n, i) => (
          <Label key={i} x={CX} y={NOTE1_Y + i * NOTE_LH} size={13} anchor="start" color={C.fg}>
            {n}
          </Label>
        ))}
        <Label x={CX} y={NOTE2_Y} size={13} anchor="start" color={C.fg}>
          {'EC2 に渡すなら Principal は {"Service": "ec2.amazonaws.com"}'}
        </Label>

        {/* ---------- ③ IAM ロール ---------- */}
        <rect x={CX} y={ROLE.y} width={CW} height={ROLE.h} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={2.2} />
        <Hat cx={CX + 30} cy={roleMid - 2} color={C.fg} soft={C.bg} />
        <Label x={CX + 60} y={ROLE.y + 24} size={15} weight={700} anchor="start">
          ロール：S3ReadRole（アカウント B）
        </Label>
        <Label x={CX + 60} y={ROLE.y + 43} size={13} anchor="start" color={C.fg}>
          信頼ポリシーに書かれた相手だけが引き受けられる
        </Label>

        {/* ロール → 2 枚目 */}
        <line x1={CMID} y1={ROLE_B} x2={CMID} y2={P2.band - 3} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
        <Label x={CMID + 10} y={ROLE_B + 19} size={13} anchor="start" color={C.fg}>
          ロールに付いている
        </Label>

        {/* ---------- ④ 2 枚目：許可ポリシー ---------- */}
        <Paper
          bandY={P2.band}
          bodyY={P2.body}
          h={P2.h}
          bandX={CX}
          title="2 枚目：許可ポリシー＝引き受けたあと何ができるか"
          tag="何を"
          code={CODE2}
          note="★ Principal は書かない（ロールに付けるので、使う人＝そのロール）"
          color={C.ok}
          soft={C.okSoft}
        />

        {/* 2 枚目 → S3 */}
        <line x1={CMID} y1={P2_B} x2={CMID} y2={S3.y - 3} stroke={C.ok} strokeWidth={3} markerEnd="url(#arrow-ok)" />
        <Label x={CMID + 10} y={P2_B + 24} size={13} weight={700} anchor="start" color={C.ok}>
          読み取り（s3:GetObject）
        </Label>

        {/* ---------- ⑤ S3 バケット ---------- */}
        <rect x={CX} y={S3.y} width={CW} height={S3.h} rx={10} fill={C.panel} stroke={C.ok} strokeWidth={1.8} />
        <BucketIcon cx={CX + 30} cy={S3.y + S3.h / 2} color={C.ok} soft={C.bg} />
        <Label x={CX + 60} y={S3.y + 24} size={15} weight={700} anchor="start">
          example-bucket（アカウント B）
        </Label>
        <Label x={CX + 60} y={S3.y + 43} size={13} anchor="start" color={C.fg}>
          Amazon S3 バケット。許可ポリシーに書いた操作だけができる
        </Label>

        {/* ---------- まとめ ---------- */}
        <rect x={X0} y={SUM.y} width={X1 - X0} height={SUM.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
        <Tag right={X0 + 14 + 62} cy={SUM.y + 20} text="1 枚目" color={C.amber} />
        <Label x={X0 + 14 + 62 + 10} y={SUM.y + 25} size={13.5} weight={700} anchor="start">
          信頼ポリシーに無い相手は、ロールを引き受けられない
        </Label>
        <Tag right={X0 + 14 + 62} cy={SUM.y + 46} text="2 枚目" color={C.ok} />
        <Label x={X0 + 14 + 62 + 10} y={SUM.y + 51} size={13.5} weight={700} anchor="start">
          許可ポリシーに無い操作は、引き受けてもできない
        </Label>
      </Svg>
    </div>
  )
}
