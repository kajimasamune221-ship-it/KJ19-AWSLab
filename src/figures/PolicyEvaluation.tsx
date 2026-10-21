import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * IAM ポリシーの評価の順番（5コマ）。上から下へのフローチャート。
 * 0 関係するポリシーをすべて集める（アイデンティティベース・リソースベース・SCP・アクセス許可の境界の4枚の紙）
 * → 1 明示的な拒否（Deny）がどこかにある？ はい → 拒否
 * → 2 SCP・アクセス許可の境界で許されている？ いいえ → 拒否（上限を決めるだけ。はいでも、まだ許可ではない）
 * → 3 アイデンティティベースかリソースベースのポリシーで許可（Allow）されている？ はい → 許可
 * → 4 いいえ → 拒否（暗黙の拒否＝デフォルト）
 *
 * 判断はひし形を縦に積み、結論の箱は右の列（最後の拒否だけ下）。結論は色に加えて「✕ 拒否」「○ 許可」の文字で区別する。
 * いま説明している判断と結論を強調し、まだの判断はうすく、通ってきた道（幹の線）は色を付けて残す。
 * その判断で見るポリシーの紙も、上の4枚のうち同じ色で強調する。スマホでも横にスクロールしない幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
/** 幹（判断のひし形の中心の x） */
const DX = 196
const DW = 372

const PILL = { x: DX - 145, y: 8, w: 290, h: 34 }
const PANEL = { x: 8, y: 58, w: 544, h: 110 }
/** 4枚の紙。「アイデンティティ」（太字 13・約 104）が折った角にかからない幅にする */
const PAPER = { y: 92, w: 124, h: 66 }
const PAPER_X = [20, 152, 284, 416]

/** 判断のひし形（上端・高さ）。3行の判断は高くして、1行目・3行目の字の角がひし形の斜めの辺から 4 以上離れるようにする */
const DIA = [
  { top: 188, h: 96 },
  { top: 320, h: 96 },
  { top: 452, h: 116 },
] as const
const cyOf = (i: number) => DIA[i].top + DIA[i].h / 2
const bottomOf = (i: number) => DIA[i].top + DIA[i].h

/** 右の列の結論の箱 */
const RES_X = 432
const RES_W = 120
const RES_H = 56
/** 最後の拒否（幹の下） */
const LAST = { x: DX - 100, y: bottomOf(2) + 26, w: 200, h: 54 }
const H = LAST.y + LAST.h + 10

interface PaperSpec {
  lines: [string, string]
  sub: string
}
const PAPERS: PaperSpec[] = [
  { lines: ['アイデンティティ', 'ベース'], sub: '人・ロールに付ける' },
  { lines: ['リソース', 'ベース'], sub: 'バケットポリシーなど' },
  { lines: ['SCP', 'Organizations'], sub: '組織の上限' },
  { lines: ['アクセス許可', 'の境界'], sub: '人・ロールの上限' },
]

/** コマごとに強調する紙（その判断で見るポリシー） */
function paperTone(i: number, step: number): Tone | null {
  if (step === 0) return 'accent'
  if (step === 1) return 'warn'
  if (step === 2) return i >= 2 ? 'amber' : null
  if (step === 3) return i < 2 ? 'ok' : null
  return null
}

/** ポリシーの紙（右上の角を折った形） */
function Paper({ x, spec, tone }: { x: number; spec: PaperSpec; tone: Tone | null }) {
  const { y, w, h } = PAPER
  /** 折った角の大きさ。1行目の文字の上端（y+14.6）より 6 上で終わるようにする（右寄りの字と折り目の線が近づかないように） */
  const f = 8
  const stroke = tone ? C[tone] : C.line
  return (
    <g>
      <path
        d={`M${x} ${y}H${x + w - f}L${x + w} ${y + f}V${y + h}H${x}Z`}
        fill={tone ? C[`${tone}Soft` as const] : C.bg}
        stroke={stroke}
        strokeWidth={tone ? 2.4 : 1.5}
        strokeLinejoin="round"
      />
      <path d={`M${x + w - f} ${y}V${y + f}H${x + w}`} fill="none" stroke={stroke} strokeWidth={tone ? 2 : 1.3} strokeLinejoin="round" />
      <Label x={x + w / 2} y={y + 26} size={13} weight={700}>
        {spec.lines[0]}
      </Label>
      <Label x={x + w / 2} y={y + 42} size={13} weight={700}>
        {spec.lines[1]}
      </Label>
      <Label x={x + w / 2} y={y + 58} size={11} color={tone ? C.fg : C.muted}>
        {spec.sub}
      </Label>
    </g>
  )
}

/** 判断のひし形。文字は1行ずつ渡す */
function Diamond({ i, lines, size, tone, on }: { i: number; lines: string[]; size: number; tone: Tone; on: boolean }) {
  const { top, h } = DIA[i]
  const cy = cyOf(i)
  const lh = size + 5
  const y0 = cy - ((lines.length - 1) * lh) / 2 + size * 0.36
  return (
    <g>
      <polygon
        points={`${DX},${top} ${DX + DW / 2},${cy} ${DX},${top + h} ${DX - DW / 2},${cy}`}
        fill={on ? C[`${tone}Soft` as const] : C.panel}
        stroke={on ? C[tone] : C.line}
        strokeWidth={on ? 3 : 1.6}
        strokeLinejoin="round"
      />
      {lines.map((t, j) => (
        <Label key={j} x={DX} y={y0 + j * lh} size={size} weight={700}>
          {t}
        </Label>
      ))}
    </g>
  )
}

/** 結論の箱（✕ 拒否／○ 許可）。色だけでなく記号と文字で区別する */
function Result({ x, y, w, h, kind, sub, on }: { x: number; y: number; w: number; h: number; kind: 'deny' | 'allow'; sub: string; on: boolean }) {
  const tone: Tone = kind === 'deny' ? 'warn' : 'ok'
  const cx = x + w / 2
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={on ? C[`${tone}Soft` as const] : C.bg} stroke={C[tone]} strokeWidth={on ? 3 : 1.6} />
      <Label x={cx} y={y + 24} size={17} weight={700} color={on ? C.fg : C[tone]}>
        {kind === 'deny' ? '✕ 拒否' : '○ 許可'}
      </Label>
      <Label x={cx} y={y + 44} size={12} color={on ? C.fg : C.muted} weight={on ? 700 : 400}>
        {sub}
      </Label>
    </g>
  )
}

type EdgeState = 'idle' | 'done' | 'now'

/** 矢印（幹・結論への枝）。通った道は強調色、いまの枝は結論の色で太く */
function Edge({ x1, y1, x2, y2, state, tone = 'accent' }: { x1: number; y1: number; x2: number; y2: number; state: EdgeState; tone?: 'accent' | 'warn' | 'ok' }) {
  const color = state === 'idle' ? C.line : state === 'now' ? C[tone] : C.accent
  const marker = state === 'idle' ? 'arrow' : state === 'now' ? `arrow-${tone}` : 'arrow-accent'
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={state === 'now' ? 3.2 : state === 'done' ? 2.6 : 1.8} markerEnd={`url(#${marker})`} />
}

/** うすくする・戻すをまとめて動かす */
function Fade({ opacity, k, children }: { opacity: number; k: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity }} transition={{ duration: 0.35 * k }}>
      {children}
    </motion.g>
  )
}

export default function PolicyEvaluation({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  /** 判断 i（1〜3）のうすさ：まだならうすく */
  const diaOpacity = (d: number) => (step >= d ? 1 : 0.3)
  /** 結論の箱のうすさ：いま＝濃く、通り過ぎた＝少しうすく、まだ＝うすく */
  const resOpacity = (d: number) => (step === d ? 1 : step > d ? 0.5 : 0.3)
  const trunk = (d: number): EdgeState => (step >= d ? 'done' : 'idle')
  const c0 = cyOf(0)
  const c1 = cyOf(1)
  const c2 = cyOf(2)
  const gapMid = (i: number) => (bottomOf(i) + DIA[i + 1].top) / 2

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="IAM ポリシーの評価の順番：関係するポリシーを集め、明示的な拒否があれば拒否、SCP やアクセス許可の境界で許されていなければ拒否、アイデンティティベースかリソースベースのポリシーで許可されていれば許可、どこにも許可がなければ暗黙の拒否となるフローチャート"
      >
        {/* ---------- 幹の線（箱より先に描く） ---------- */}
        <Edge x1={DX} y1={PILL.y + PILL.h} x2={DX} y2={PANEL.y - 2} state={step === 0 ? 'now' : 'done'} />
        <Edge x1={DX} y1={PANEL.y + PANEL.h} x2={DX} y2={DIA[0].top - 2} state={trunk(1)} />
        <Fade opacity={diaOpacity(2)} k={k}>
          <Edge x1={DX} y1={bottomOf(0)} x2={DX} y2={DIA[1].top - 2} state={trunk(2)} />
          <Label x={DX - 10} y={gapMid(0) + 5} size={13} weight={700} anchor="end">
            いいえ
          </Label>
        </Fade>
        <Fade opacity={diaOpacity(3)} k={k}>
          <Edge x1={DX} y1={bottomOf(1)} x2={DX} y2={DIA[2].top - 2} state={trunk(3)} />
          <Label x={DX - 10} y={gapMid(1) + 5} size={13} weight={700} anchor="end">
            はい
          </Label>
        </Fade>
        {/* SCP・境界は上限を決めるだけ。範囲内でも、それだけでは許可にならない（判断2のコマから出す） */}
        <Fade opacity={step >= 2 ? 1 : 0.3} k={k}>
          <Label x={DX + 10} y={gapMid(1) + 5} size={12} weight={700} anchor="start" color={step === 2 ? C.amber : C.fg}>
            範囲内でも、まだ許可ではない
          </Label>
        </Fade>
        <Fade opacity={step >= 4 ? 1 : 0.3} k={k}>
          <Edge x1={DX} y1={bottomOf(2)} x2={DX} y2={LAST.y - 2} state={step === 4 ? 'now' : 'idle'} tone="warn" />
          <Label x={DX - 10} y={(bottomOf(2) + LAST.y) / 2 + 5} size={13} weight={700} anchor="end">
            いいえ
          </Label>
        </Fade>

        {/* 結論への枝 */}
        {[
          { d: 1, cy: c0, label: 'はい', tone: 'warn' as const },
          { d: 2, cy: c1, label: 'いいえ', tone: 'warn' as const },
          { d: 3, cy: c2, label: 'はい', tone: 'ok' as const },
        ].map((b) => (
          <Fade key={b.d} opacity={resOpacity(b.d)} k={k}>
            <Edge x1={DX + DW / 2} y1={b.cy} x2={RES_X - 2} y2={b.cy} state={step === b.d ? 'now' : 'idle'} tone={b.tone} />
            {/* 枝の真ん中より少し左（「いいえ」の右端と結論の箱の線のあいだを 6 ほどあける。左はひし形の斜めの辺から十分離れている） */}
            <Label x={(DX + DW / 2 + RES_X) / 2 - 3} y={b.cy - 8} size={13} weight={700}>
              {b.label}
            </Label>
          </Fade>
        ))}

        {/* ---------- リクエスト ---------- */}
        <rect
          x={PILL.x}
          y={PILL.y}
          width={PILL.w}
          height={PILL.h}
          rx={PILL.h / 2}
          fill={step === 0 ? C.accentSoft : C.bg}
          stroke={C.accent}
          strokeWidth={step === 0 ? 2.6 : 1.6}
        />
        <Label x={DX} y={PILL.y + 22} size={14} weight={700}>
          リクエスト（だれが・何を・どれに）
        </Label>

        {/* ---------- 関係するポリシーを集める ---------- */}
        <rect
          x={PANEL.x}
          y={PANEL.y}
          width={PANEL.w}
          height={PANEL.h}
          rx={12}
          fill={step === 0 ? C.accentSoft : C.panel}
          stroke={step === 0 ? C.accent : C.line}
          strokeWidth={step === 0 ? 2.6 : 1.5}
          strokeDasharray={step === 0 ? undefined : '6 4'}
        />
        <Label x={PANEL.x + 14} y={PANEL.y + 23} size={14} weight={700} anchor="start">
          関係するポリシーをすべて集める
        </Label>
        {PAPERS.map((p, i) => (
          <Paper key={i} x={PAPER_X[i]} spec={p} tone={paperTone(i, step)} />
        ))}

        {/* ---------- 判断のひし形 ---------- */}
        <Fade opacity={diaOpacity(1)} k={k}>
          <Diamond i={0} lines={['明示的な拒否（Deny）が', 'どこかにある？']} size={14} tone="warn" on={step === 1} />
        </Fade>
        <Fade opacity={diaOpacity(2)} k={k}>
          <Diamond i={1} lines={['SCP・アクセス許可の境界', 'で許されている？']} size={14} tone="amber" on={step === 2} />
        </Fade>
        <Fade opacity={diaOpacity(3)} k={k}>
          <Diamond i={2} lines={['アイデンティティベースか', 'リソースベースのポリシーで', '許可（Allow）されている？']} size={13} tone="ok" on={step === 3} />
        </Fade>

        {/* ---------- 結論 ---------- */}
        <Fade opacity={resOpacity(1)} k={k}>
          <Result x={RES_X} y={c0 - RES_H / 2} w={RES_W} h={RES_H} kind="deny" sub="Allow があっても" on={step === 1} />
        </Fade>
        <Fade opacity={resOpacity(2)} k={k}>
          <Result x={RES_X} y={c1 - RES_H / 2} w={RES_W} h={RES_H} kind="deny" sub="上限の外" on={step === 2} />
        </Fade>
        <Fade opacity={resOpacity(3)} k={k}>
          <Result x={RES_X} y={c2 - RES_H / 2} w={RES_W} h={RES_H} kind="allow" sub="Allow がある" on={step === 3} />
        </Fade>
        <Fade opacity={step >= 4 ? 1 : 0.3} k={k}>
          <Result x={LAST.x} y={LAST.y} w={LAST.w} h={LAST.h} kind="deny" sub="暗黙の拒否（デフォルト）" on={step === 4} />
        </Fade>

        {/* 同じアカウントと別のアカウントの違い。許可（Allow）の判断の補足なので、「○ 許可」の箱の真下に置く（暗黙の拒否の注記と読まれないように） */}
        <Fade opacity={step >= 3 ? 1 : 0} k={k}>
          {['※ 同じアカウント内なら', 'どちらかの許可でよい', '別のアカウントからは', '両方の許可が必要'].map((t, i) => (
            <Label key={t} x={RES_X - 14} y={c2 + RES_H / 2 + 26 + i * 17} size={12} anchor="start" color={C.muted}>
              {t}
            </Label>
          ))}
        </Fade>
      </Svg>
    </div>
  )
}
