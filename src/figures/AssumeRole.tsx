import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * ロールの引き受け（クロスアカウント、5コマ）。
 * 0 アカウント A の開発者が、アカウント B の S3 を読みたい（そのままでは読めない）
 * → 1 アカウント B に IAM ロールを作る。信頼ポリシー（だれが引き受けられるか）と権限ポリシー（何ができるか）の2枚の紙
 * → 2 開発者が AWS STS の AssumeRole を呼ぶ。STS は信頼ポリシーを確かめる（A 側でも sts:AssumeRole の許可が要る）
 * → 3 STS が有効期限つきの一時的な認証情報を返す（長く使えるアクセスキーを渡さなくてよい）
 * → 4 一時的な認証情報で S3 を読む。期限が切れると使えない
 *
 * 左にアカウント A（開発者・A 側の IAM ポリシー・一時的な認証情報）、右にアカウント B（IAM ロールと2枚の紙・S3 バケット）、
 * 中央上に AWS STS。STS とのやり取りは縦の矢印にして、矢印の文字はアカウントの枠の上の帯に置く。
 * 一時的な認証情報は鍵と時計のマーク＋「有効期限つき」の文字。スマホでも横にスクロールしない幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560

const STS = { x: 110, y: 10, w: 340, h: 48 }
const STS_B = STS.y + STS.h
/** STS とのやり取りの縦の線の x（AssumeRole の呼び出し・認証情報の返却・信頼ポリシーの確認） */
const UP_X = 130
const RET_X = 178
const CHK_X = 400
const BAND_Y1 = 82 // 矢印の文字（1行目）
const BAND_Y2 = 100 // 矢印の文字（2行目）

const FRAME_Y = 112
const FRAME_B = 466
const A = { x: 8, w: 188 }
const B = { x: 212, w: 340 }

const DEV = { x: 22, y: 148, w: 142, h: 56 }
// 1 行目「A 側の IAM ポリシー」（12・太字）の右端が、右上の折り目の縦の線と 8 以上離れる幅（右の ③ の線〈x=178〉とも 8 ほど離す）
const APOL = { x: 22, y: 222, w: 147, h: 82 }
const CARD = { x: 22, y: 366, w: 160, h: 84 } // 右辺は枠（x=196）から 14 離す

/**
 * IAM ロールの箱と2枚の紙。紙の見出しの右に「＝…」の補足を置くので、紙は箱いっぱいに広げ、
 * 補足の右端（文字の幅の見積もり）が紙の右上の折り目（右端－14）より左に来るようにする
 */
const ROLE = { x: 220, y: 148, w: 318, h: 196 }
const P1 = { x: 232, y: 190, w: 298, h: 72 }
const P2 = { x: 232, y: 272, w: 298, h: 58 }
/** 紙の見出し（14・太字）の右の補足の左端（見出しの幅の見積もり＋すき間 8） */
const PAPER_SUB_DX = 12 + Math.max(textWidth('信頼ポリシー', 14, true), textWidth('権限ポリシー', 14, true)) + 8
const S3 = { x: 290, y: 366, w: 248, h: 84 }
const READ_Y = CARD.y + CARD.h / 2

const NOTE = { x: 8, y: FRAME_B + 12, w: 544, h: 50 }
const H = NOTE.y + NOTE.h + 8

/** 人の形（頭と肩） */
function Person({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy - 8} r={7} fill={color} />
      <path d={`M${cx - 12} ${cy + 13}Q${cx - 12} ${cy + 1} ${cx} ${cy + 1}Q${cx + 12} ${cy + 1} ${cx + 12} ${cy + 13}Z`} fill={color} />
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

/** 鍵の形（左が持ち手の輪） */
function KeyIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
      <circle cx={cx - 6} cy={cy} r={5} />
      <line x1={cx - 1} y1={cy} x2={cx + 11} y2={cy} />
      <line x1={cx + 6} y1={cy} x2={cx + 6} y2={cy + 4} />
      <line x1={cx + 10} y1={cy} x2={cx + 10} y2={cy + 4} />
    </g>
  )
}

/** 時計の形（有効期限） */
function ClockIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <circle cx={cx} cy={cy} r={8} />
      <line x1={cx} y1={cy} x2={cx} y2={cy - 5} />
      <line x1={cx} y1={cy} x2={cx + 4} y2={cy + 2} />
    </g>
  )
}

/** バケツの形（S3 バケット） */
function BucketIcon({ cx, cy, color, soft }: { cx: number; cy: number; color: string; soft: string }) {
  return (
    <g>
      <path d={`M${cx - 18} ${cy - 14}L${cx - 13} ${cy + 16}H${cx + 13}L${cx + 18} ${cy - 14}Z`} fill={soft} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <ellipse cx={cx} cy={cy - 14} rx={18} ry={5} fill={soft} stroke={color} strokeWidth={2} />
    </g>
  )
}

/** ポリシーの紙（右上の角を折った形） */
function PaperShape({ r, tone, on }: { r: { x: number; y: number; w: number; h: number }; tone: Tone; on: boolean }) {
  const f = 14
  const { x, y, w, h } = r
  return (
    <g>
      <path
        d={`M${x} ${y}H${x + w - f}L${x + w} ${y + f}V${y + h}H${x}Z`}
        fill={on ? C[`${tone}Soft` as const] : C.bg}
        stroke={C[tone]}
        strokeWidth={on ? 2.6 : 1.5}
        strokeLinejoin="round"
      />
      <path d={`M${x + w - f} ${y}V${y + f}H${x + w}`} fill="none" stroke={C[tone]} strokeWidth={on ? 2 : 1.3} strokeLinejoin="round" />
    </g>
  )
}

/** うすくする・出す・消すをまとめて動かす */
function Fade({ opacity, k, children }: { opacity: number; k: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity }} transition={{ duration: 0.4 * k }}>
      {children}
    </motion.g>
  )
}

/** 線に沿って流れる小さな丸（動きを減らす設定では描かない） */
function Flow({ pts, tone, delay = 0 }: { pts: [number, number][]; tone: Tone; delay?: number }) {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
  const total = lens.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = [0, ...lens.map((l) => (acc += l) / total)]
  const tr = { duration: Math.max(0.9, total / 260), times, delay, ease: 'linear' as const, repeat: Infinity, repeatDelay: 0.6 }
  return (
    <motion.circle
      r={6}
      fill={C[tone]}
      stroke={C.bg}
      strokeWidth={2}
      initial={{ cx: pts[0][0], cy: pts[0][1] }}
      animate={{ cx: pts.map((p) => p[0]), cy: pts.map((p) => p[1]) }}
      transition={{ cx: tr, cy: tr }}
    />
  )
}

/** 矢印。いまのコマは太く、済んだものは細く残す */
function Arrow({ d, tone, now, dashed = false }: { d: string; tone: 'accent' | 'info' | 'ok' | 'warn'; now: boolean; dashed?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={C[tone]}
      strokeWidth={now ? 3.2 : 1.8}
      strokeDasharray={dashed ? '7 5' : undefined}
      strokeLinejoin="round"
      markerEnd={`url(#arrow-${tone})`}
    />
  )
}

export default function AssumeRole({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const shown = (from: number) => (step >= from ? 1 : 0)

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="ロールの引き受け：アカウント A の開発者が AWS STS の AssumeRole でアカウント B の IAM ロール（信頼ポリシーと権限ポリシー）を引き受け、有効期限つきの一時的な認証情報でアカウント B の S3 バケットを読む流れ"
      >
        {/* ---------- アカウントの枠 ---------- */}
        <rect x={A.x} y={FRAME_Y} width={A.w} height={FRAME_B - FRAME_Y} rx={14} fill="none" stroke={C.fg} strokeWidth={1.8} />
        <Label x={A.x + 12} y={FRAME_Y + 24} size={15} weight={700} anchor="start">
          アカウント A
        </Label>
        <rect x={B.x} y={FRAME_Y} width={B.w} height={FRAME_B - FRAME_Y} rx={14} fill="none" stroke={C.fg} strokeWidth={1.8} />
        <Label x={B.x + 12} y={FRAME_Y + 24} size={15} weight={700} anchor="start">
          アカウント B
        </Label>

        {/* ---------- 矢印（箱より先に描いて、箱の後ろを通す） ---------- */}
        {/* コマ0：読みたいが、そのままでは読めない */}
        <Fade opacity={step === 0 ? 1 : 0} k={k}>
          <Arrow d={`M${DEV.x + DEV.w} ${DEV.y + 28}H${S3.x + 40}V${S3.y - 3}`} tone="warn" now dashed />
          <Label x={(DEV.x + DEV.w + S3.x + 40) / 2 + 6} y={DEV.y + 20} size={13} weight={700}>
            読みたい
          </Label>
          <Label x={S3.x + 54} y={262} size={13} weight={700} anchor="start" color={C.warn}>
            ✕ アカウントが違うので、
          </Label>
          <Label x={S3.x + 54} y={281} size={13} weight={700} anchor="start" color={C.warn}>
            そのままでは読めない
          </Label>
        </Fade>

        {/* コマ2〜：AssumeRole の呼び出しと、信頼ポリシーの確認の文字（確認の矢印そのものは IAM ロールの箱の上に描くので下にある） */}
        <Fade opacity={shown(2)} k={k}>
          <Arrow d={`M${UP_X} ${DEV.y}V${STS_B + 2}`} tone="accent" now={step === 2} />
          <Label x={UP_X - 8} y={BAND_Y1} size={13} weight={700} anchor="end" mono>
            AssumeRole
          </Label>
          <Label x={UP_X - 8} y={BAND_Y2} size={13} weight={700} anchor="end">
            を呼ぶ
          </Label>
          <Label x={CHK_X + 8} y={BAND_Y1} size={13} weight={700} anchor="start">
            信頼ポリシー
          </Label>
          <Label x={CHK_X + 8} y={BAND_Y2} size={13} weight={700} anchor="start">
            を確かめる
          </Label>
        </Fade>

        {/* コマ3〜：一時的な認証情報を返す */}
        <Fade opacity={shown(3)} k={k}>
          <Arrow d={`M${RET_X} ${STS_B}V${CARD.y - 3}`} tone="info" now={step === 3} />
          <Label x={RET_X + 8} y={BAND_Y1} size={13} weight={700} anchor="start">
            一時的な
          </Label>
          <Label x={RET_X + 8} y={BAND_Y2} size={13} weight={700} anchor="start">
            認証情報を返す
          </Label>
        </Fade>

        {/* コマ4：一時的な認証情報で S3 を読む */}
        <Fade opacity={shown(4)} k={k}>
          <Arrow d={`M${CARD.x + CARD.w} ${READ_Y}H${S3.x - 3}`} tone="ok" now={step === 4} />
          {/* 文字はアカウント B の枠の線と S3 の箱のあいだの真ん中に置く（線のすぐ右に貼り付かないように） */}
          <Label x={(B.x + S3.x) / 2} y={READ_Y - 10} size={13} weight={700}>
            読み取る
          </Label>
        </Fade>

        {/* 流れるデータ（いまのコマの矢印だけ） */}
        {!reduced && (
          <g key={step}>
            {step === 2 && <Flow pts={[[UP_X, DEV.y], [UP_X, STS_B]]} tone="accent" />}
            {step === 3 && <Flow pts={[[RET_X, STS_B], [RET_X, CARD.y]]} tone="info" />}
            {step === 4 && <Flow pts={[[CARD.x + CARD.w, READ_Y], [S3.x, READ_Y]]} tone="ok" />}
          </g>
        )}

        {/* ---------- AWS STS ---------- */}
        <rect
          x={STS.x}
          y={STS.y}
          width={STS.w}
          height={STS.h}
          rx={10}
          fill={step === 2 || step === 3 ? C.accentSoft : C.panel}
          stroke={step === 2 || step === 3 ? C.accent : C.line}
          strokeWidth={step === 2 || step === 3 ? 2.8 : 1.6}
        />
        <Label x={STS.x + STS.w / 2} y={STS.y + 21} size={15} weight={700}>
          AWS STS
        </Label>
        <Label x={STS.x + STS.w / 2} y={STS.y + 39} size={12} color={step === 2 || step === 3 ? C.fg : C.muted}>
          一時的な認証情報を発行するサービス
        </Label>

        {/* ---------- アカウント A ---------- */}
        <rect
          x={DEV.x}
          y={DEV.y}
          width={DEV.w}
          height={DEV.h}
          rx={10}
          fill={step === 0 || step === 2 ? C.accentSoft : C.panel}
          stroke={step === 0 || step === 2 ? C.accent : C.line}
          strokeWidth={step === 0 || step === 2 ? 2.6 : 1.6}
        />
        <Person cx={DEV.x + 26} cy={DEV.y + 28} color={C.accent} />
        <Label x={DEV.x + 50} y={DEV.y + 25} size={15} weight={700} anchor="start">
          開発者
        </Label>
        <Label x={DEV.x + 50} y={DEV.y + 44} size={12} anchor="start" color={C.muted}>
          S3 を読みたい
        </Label>

        {/* A 側の IAM ポリシー（呼び出す側にも許可が要る） */}
        <Fade opacity={step >= 2 ? 1 : 0} k={k}>
          <PaperShape r={APOL} tone="accent" on={step === 2} />
          <Label x={APOL.x + 10} y={APOL.y + 21} size={12} weight={700} anchor="start">
            A 側の IAM ポリシー
          </Label>
          <Label x={APOL.x + 10} y={APOL.y + 43} size={12} weight={700} anchor="start" mono>
            sts:AssumeRole
          </Label>
          <Label x={APOL.x + 10} y={APOL.y + 63} size={12} anchor="start">
            を許可しておく
          </Label>
        </Fade>

        {/* 一時的な認証情報 */}
        <motion.g initial={false} animate={{ opacity: shown(3), y: step >= 3 ? 0 : -24 }} transition={{ duration: 0.5 * k }}>
          <rect
            x={CARD.x}
            y={CARD.y}
            width={CARD.w}
            height={CARD.h}
            rx={10}
            fill={step >= 3 ? C.infoSoft : C.panel}
            stroke={C.info}
            strokeWidth={step === 3 || step === 4 ? 2.8 : 1.6}
          />
          <KeyIcon cx={CARD.x + 18} cy={CARD.y + 19} color={C.info} />
          <Label x={CARD.x + 36} y={CARD.y + 24} size={14} weight={700} anchor="start">
            一時的な認証情報
          </Label>
          <ClockIcon cx={CARD.x + 18} cy={CARD.y + 45} color={C.amber} />
          <Label x={CARD.x + 36} y={CARD.y + 50} size={13} weight={700} anchor="start">
            有効期限つき
          </Label>
          <Label x={CARD.x + 36} y={CARD.y + 71} size={12} weight={step === 4 ? 700 : 400} anchor="start" color={step === 4 ? C.warn : C.muted}>
            {step === 4 ? '切れたら ✕ 使えない' : '既定は 1 時間'}
          </Label>
        </motion.g>

        {/* ---------- アカウント B ---------- */}
        <Fade opacity={shown(1)} k={k}>
          <rect x={ROLE.x} y={ROLE.y} width={ROLE.w} height={ROLE.h} rx={12} fill={C.panel} stroke={step === 1 ? C.fg : C.line} strokeWidth={step === 1 ? 2.2 : 1.6} />
          <Hat cx={ROLE.x + 26} cy={ROLE.y + 22} color={C.fg} soft={C.bg} />
          <Label x={ROLE.x + 54} y={ROLE.y + 28} size={15} weight={700} anchor="start">
            IAM ロール
          </Label>
        </Fade>

        {/* コマ2〜：STS が信頼ポリシーを確かめる矢印。IAM ロールの箱（不透明）の上・紙の下に描いて、矢印の先が箱に隠れないようにする */}
        <Fade opacity={shown(2)} k={k}>
          <Arrow d={`M${CHK_X} ${STS_B}V${P1.y - 3}`} tone="accent" now={step === 2} dashed />
        </Fade>
        {!reduced && step === 2 && (
          <g key={`chk-${step}`}>
            <Flow pts={[[CHK_X, STS_B], [CHK_X, P1.y]]} tone="accent" delay={0.5} />
          </g>
        )}

        <Fade opacity={shown(1)} k={k}>
          {/* 1枚目：信頼ポリシー */}
          <PaperShape r={P1} tone="amber" on={step === 1 || step === 2} />
          <Label x={P1.x + 12} y={P1.y + 21} size={14} weight={700} anchor="start">
            信頼ポリシー
          </Label>
          <Label x={P1.x + PAPER_SUB_DX} y={P1.y + 21} size={12} anchor="start" color={step === 1 || step === 2 ? C.fg : C.muted}>
            ＝だれが引き受けられるか
          </Label>
          <Label x={P1.x + 12} y={P1.y + 43} size={13} anchor="start">
            アカウント A に
          </Label>
          <Label x={P1.x + 12} y={P1.y + 62} size={13} anchor="start">
            引き受け（AssumeRole）を許す
          </Label>

          {/* 2枚目：権限ポリシー */}
          <PaperShape r={P2} tone="ok" on={step === 1 || step === 4} />
          <Label x={P2.x + 12} y={P2.y + 21} size={14} weight={700} anchor="start">
            権限ポリシー
          </Label>
          <Label x={P2.x + PAPER_SUB_DX} y={P2.y + 21} size={12} anchor="start" color={step === 1 || step === 4 ? C.fg : C.muted}>
            ＝引き受けたあと何ができるか
          </Label>
          <Label x={P2.x + 12} y={P2.y + 44} size={13} anchor="start">
            S3 の読み取り（s3:GetObject）を許可
          </Label>
        </Fade>

        {/* コマ2：STS が信頼ポリシーを確かめた結果 */}
        <Fade opacity={step === 2 ? 1 : 0} k={k}>
          <rect x={P1.x + P1.w - 66} y={P1.y + 32} width={56} height={26} rx={13} fill={C.okSoft} stroke={C.ok} strokeWidth={2} />
          <Label x={P1.x + P1.w - 38} y={P1.y + 50} size={13} weight={700}>
            ○ OK
          </Label>
        </Fade>

        {/* S3 バケット */}
        <rect
          x={S3.x}
          y={S3.y}
          width={S3.w}
          height={S3.h}
          rx={10}
          fill={step === 4 ? C.okSoft : step === 0 ? C.warnSoft : C.panel}
          stroke={step === 4 ? C.ok : step === 0 ? C.warn : C.line}
          strokeWidth={step === 4 || step === 0 ? 2.6 : 1.6}
        />
        <BucketIcon cx={S3.x + 34} cy={S3.y + 44} color={step === 4 ? C.ok : step === 0 ? C.warn : C.muted} soft={C.bg} />
        <Label x={S3.x + 66} y={S3.y + 36} size={15} weight={700} anchor="start">
          Amazon S3
        </Label>
        <Label x={S3.x + 66} y={S3.y + 58} size={13} anchor="start">
          バケット（アカウント B）
        </Label>

        {/* ---------- 下の一言（コマ3・4） ---------- */}
        <Fade opacity={step >= 3 ? 1 : 0} k={k}>
          <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={10} fill={step === 4 ? C.okSoft : C.infoSoft} stroke={step === 4 ? C.ok : C.info} strokeWidth={1.8} />
          <Label x={NOTE.x + 14} y={NOTE.y + 20} size={13} weight={700} anchor="start">
            {step === 4 ? 'できるのは、権限ポリシーで許可した操作（S3 の読み取り）だけ' : '長く使えるアクセスキーを、アカウント A に渡さなくてよい'}
          </Label>
          <Label x={NOTE.x + 14} y={NOTE.y + 39} size={13} anchor="start">
            {step === 4 ? '期限が切れたら使えない → 必要なら、もう一度 AssumeRole を呼ぶ' : '一時的な認証情報は、もし漏れても期限が来れば使えなくなる'}
          </Label>
        </Fade>
      </Svg>
    </div>
  )
}
