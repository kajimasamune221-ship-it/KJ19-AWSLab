import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 検出から自動対応まで（6コマ）。上から下への流れ図：
 * EC2 インスタンス（プライベートサブネット）→ Amazon GuardDuty（虫めがね：脅威の検出）→ AWS Security Hub（受け皿：結果の集約）
 * → Amazon EventBridge のルール（ふるい：重要度：高 → Lambda へ）→ AWS Lambda（歯車：隔離する）。
 * Lambda から EC2 へ戻る曲がった矢印（左端）「セキュリティグループを付け替え」。Lambda の横に Amazon SNS → スマホ「担当者に通知」。
 * 0 EC2 が乗っ取られ、外のサーバーへ怪しい通信 → 1 GuardDuty がログを分析して検出（札が下へ）→ 2 Security Hub に集約（Inspector・Macie も）
 * → 3 EventBridge のルールが条件に合う札だけ通す（重要度：低は止まる）→ 4 Lambda が隔離し、SNS で通知 → 5 まとめ（検出・集約・判定・対応）
 * 異常・隔離は色に加えて ！・×・鍵の記号と文字で示す
 */

type Tone = 'accent' | 'warn' | 'info' | 'ok' | 'amber'
type NodeState = 'dim' | 'idle' | 'active' | 'warn'

const W = 580
/** 戻りの矢印の x（左端） */
const RET_X = 30
/** 主の列（5 つの箱）。いちばん長い名前「Amazon EventBridge のルール」が箱に収まる幅にする */
const MX = 52
const MW = 270
const MR = MX + MW
const MCX = MX + MW / 2
/** 右の列（補足の要素） */
const RX = 338
const RR = 570
const BOX_H = 58
const ROW_GAP = 60
const Y0 = 52
const rowY = (i: number) => Y0 + i * (BOX_H + ROW_GAP)
const rowCy = (i: number) => rowY(i) + BOX_H / 2
/** 箱 i と箱 i+1 のあいだの中央の y */
const gapCy = (i: number) => rowY(i) + BOX_H + ROW_GAP / 2
const EC2_Y = rowY(0)
const GD_Y = rowY(1)
const HUB_Y = rowY(2)
const EB_Y = rowY(3)
const LAM_Y = rowY(4)
const SUM_Y = LAM_Y + BOX_H + 40
const H = SUM_Y + 12

/** 検出結果の札 */
const TAG_W = 108
const TAG_H = 36

/** 外部のサーバー（右上）。幅は名前の幅（textWidth）＋左右 8 */
const EXT_W = Math.ceil(textWidth('外部の怪しいサーバー', 13, true)) + 16
const EXT = { x: RR - EXT_W, y: EC2_Y, w: EXT_W, h: BOX_H }
/** 「！乗っ取られた」の札の幅（文字の幅＋左右 9。丸い端でも字と線のあいだが 7 ほど残る） */
const HIJACK_W = textWidth('！乗っ取られた', 12.5, true) + 18
/** Amazon SNS の箱の幅（名前の幅＋左右 10） */
const SNS_W = Math.ceil(textWidth('Amazon SNS', 13, true)) + 20
/** 通知の吹き出しの幅（文字の幅＋左右 12。丸い端でも字の角と縁のあいだが 4 ほど残る） */
const BUBBLE_W = textWidth('通知が届いた', 12.5, true) + 24
/** ログの種類のチップの幅（文字の幅＋左右 10） */
const chipW = (t: string) => textWidth(t, 12.5) + 20

const NAMES = ['検出', '集約', '判定', '対応']

/** 段階的に出す要素（出るときにふわっと） */
function Show({ on, k, children, dimTo = 0 }: { on: boolean; k: number; children: ReactNode; dimTo?: number }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : dimTo }} transition={{ duration: 0.35 * k }} style={{ pointerEvents: on ? undefined : 'none' }}>
      {children}
    </motion.g>
  )
}

// ---------------- 小さな絵（中心が 0,0） ----------------
function ServerIcon({ color }: { color: string }) {
  return (
    <g fill={C.bg} stroke={color} strokeWidth={2} strokeLinejoin="round">
      <rect x={-11} y={-12} width={22} height={24} rx={3} />
      <line x1={-6} y1={-4} x2={6} y2={-4} />
      <line x1={-6} y1={3} x2={6} y2={3} />
    </g>
  )
}
function MagnifierIcon({ color }: { color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
      <circle cx={-3} cy={-3} r={8} fill={C.bg} />
      <line x1={3} y1={3} x2={11} y2={11} />
    </g>
  )
}
function TrayIcon({ color }: { color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M-12 -2v6q0 7 7 7h10q7 0 7 -7v-6" fill={C.bg} />
      <line x1={0} y1={-12} x2={0} y2={1} markerEnd="url(#arrow)" />
    </g>
  )
}
function SieveIcon({ color }: { color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <path d="M-13 -4a13 13 0 0 0 26 0z" fill={C.bg} />
      <line x1={-6} y1={-4} x2={-6} y2={6} />
      <line x1={0} y1={-4} x2={0} y2={9} />
      <line x1={6} y1={-4} x2={6} y2={6} />
      <line x1={-11} y1={2} x2={11} y2={2} />
    </g>
  )
}
function GearIcon({ color }: { color: string }) {
  return (
    <g fill="none" stroke={color}>
      <circle r={9} strokeWidth={4.5} strokeDasharray="3.4 3.4" />
      <circle r={6} strokeWidth={2} fill={C.bg} />
      <circle r={2.5} fill={color} stroke="none" />
    </g>
  )
}
function LockIcon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth={2}>
      <path d="M-4 -1v-4a4 4 0 0 1 8 0v4" fill="none" />
      <rect x={-7} y={-1} width={14} height={11} rx={2} fill={C.bg} />
    </g>
  )
}
function PhoneIcon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth={2}>
      <rect x={-11} y={-19} width={22} height={38} rx={4} fill={C.bg} />
      <rect x={-7} y={-13} width={14} height={22} rx={1} fill="none" strokeWidth={1.2} />
      <circle cy={14} r={1.6} fill={color} stroke="none" />
    </g>
  )
}
/** × の印 */
function Cross({ x, y, r = 8 }: { x: number; y: number; r?: number }) {
  const d = r * 0.5
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={C.bg} stroke={C.warn} strokeWidth={2} />
      <path d={`M${x - d} ${y - d}l${2 * d} ${2 * d}M${x + d} ${y - d}l${-2 * d} ${2 * d}`} stroke={C.warn} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  )
}

/** 主の列の箱（絵・名前・一言）。状態で枠を変える */
function Node({ y, name, sub, icon, state, k }: { y: number; name: string; sub: string; icon: (color: string) => ReactNode; state: NodeState; k: number }) {
  const active = state === 'active' || state === 'warn'
  const tone: Tone = state === 'warn' ? 'warn' : 'accent'
  const color = active ? C[tone] : C.fg
  return (
    <motion.g initial={false} animate={{ opacity: state === 'dim' ? 0.4 : 1 }} transition={{ duration: 0.3 * k }}>
      <motion.rect
        x={MX}
        y={y}
        width={MW}
        height={BOX_H}
        rx={10}
        fill={active ? C[`${tone}Soft` as const] : C.panel}
        stroke={active ? C[tone] : C.line}
        initial={false}
        animate={{ strokeWidth: active ? 3 : 1.5 }}
      />
      <g transform={`translate(${MX + 26} ${y + BOX_H / 2})`}>{icon(color)}</g>
      <Label x={MX + 48} y={y + 25} size={14} anchor="start" weight={700}>
        {name}
      </Label>
      <Label x={MX + 48} y={y + 44} size={12.5} anchor="start" color={active ? C.fg : C.muted}>
        {sub}
      </Label>
    </motion.g>
  )
}

/** 箱のあいだの下向きの矢印（主の列の中央）と、その右の文字 */
function Flow({ from, label, active, dim, dashed = false, k }: { from: number; label: string; active: boolean; dim: boolean; dashed?: boolean; k: number }) {
  const y1 = rowY(from) + BOX_H + 2
  const y2 = rowY(from + 1) - 3
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.4 : 1 }} transition={{ duration: 0.3 * k }}>
      <line
        x1={MCX}
        y1={y1}
        x2={MCX}
        y2={y2}
        stroke={active ? C.accent : C.line}
        strokeWidth={active ? 3 : 1.8}
        strokeDasharray={dashed ? '6 5' : undefined}
        markerEnd={`url(#${active ? 'arrow-accent' : 'arrow'})`}
      />
      <Label x={MCX + 64} y={(y1 + y2) / 2 + 4.5} size={12.5} anchor="start" color={active ? C.fg : C.muted} weight={active ? 700 : 400}>
        {label}
      </Label>
    </motion.g>
  )
}

/** 検出結果の札（2 行）。位置が変わるとすべる */
function Tag({ cx, cy, line1, line2, tone, visible, k }: { cx: number; cy: number; line1: string; line2: string; tone: Tone; visible: boolean; k: number }) {
  return (
    <motion.g
      initial={false}
      animate={{ x: cx - TAG_W / 2, y: cy - TAG_H / 2, opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.8 * k, ease: 'easeInOut' }}
    >
      <rect width={TAG_W} height={TAG_H} rx={6} fill={C[tone]} />
      <text x={TAG_W / 2} y={14.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        {line1}
      </text>
      <text x={TAG_W / 2} y={29.5} textAnchor="middle" fontSize={12} fill={C.bg}>
        {line2}
      </text>
    </motion.g>
  )
}

/** 小さなチップ（ログの種類） */
function Chip({ x, y, text }: { x: number; y: number; text: string }) {
  const w = chipW(text)
  return (
    <g>
      <rect x={x} y={y} width={w} height={22} rx={11} fill={C.bg} stroke={C.line} strokeWidth={1.3} />
      <Label x={x + w / 2} y={y + 15.5} size={12.5}>
        {text}
      </Label>
    </g>
  )
}

/** 役目の札（コマ 6） */
function Pill({ x, y, text }: { x: number; y: number; text: string }) {
  const w = textWidth(text, 13, true) + 22
  return (
    <g>
      <rect x={x} y={y} width={w} height={22} rx={11} fill={C.accent} />
      <Label x={x + w / 2} y={y + 15.5} size={13} weight={700} color={C.bg}>
        {text}
      </Label>
    </g>
  )
}

export default function DetectRespond({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(5, step))
  const nodeState = (i: number): NodeState => (s === i ? 'active' : s < i ? 'dim' : 'idle')
  const isolated = s >= 4

  // 検出結果の札（重要度：高）の位置。箱のあいだでは少し上に寄せ、下の矢印の先が札の文字に触れないようにする
  const TAG_LIFT = 6
  const tagPos =
    s <= 1
      ? { cx: MCX, cy: gapCy(1) - TAG_LIFT }
      : s === 2
        ? { cx: MCX, cy: gapCy(2) - TAG_LIFT }
        : s === 3
          ? { cx: MCX, cy: gapCy(3) - TAG_LIFT }
          : { cx: MR - 10 - TAG_W / 2, cy: LAM_Y + BOX_H / 2 }

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="検出から自動対応までの流れ：乗っ取られた EC2 インスタンスの怪しい通信を Amazon GuardDuty が検出し、AWS Security Hub に集約、Amazon EventBridge のルールが重要度の高い検出結果だけを AWS Lambda に渡し、Lambda がセキュリティグループを付け替えて隔離し、Amazon SNS で担当者に通知する"
      >
        {/* ---------- 戻りの矢印（Lambda → EC2：セキュリティグループを付け替え） ---------- */}
        <Show on={isolated} k={k} dimTo={0.3}>
          <path
            d={`M${MX} ${rowCy(4)}H${RET_X + 8}a8 8 0 0 1 -8 -8V${rowCy(0) + 8}a8 8 0 0 1 8 -8H${MX - 3}`}
            fill="none"
            stroke={isolated ? C.accent : C.line}
            strokeWidth={isolated ? 3 : 1.8}
            markerEnd={`url(#${isolated ? 'arrow-accent' : 'arrow'})`}
          />
          <text
            x={RET_X - 16}
            y={(rowCy(0) + rowCy(4)) / 2}
            textAnchor="middle"
            fontSize={13}
            fontWeight={700}
            fill={isolated ? C.accent : C.muted}
            style={{ writingMode: 'vertical-rl' }}
          >
            セキュリティグループを付け替え
          </text>
        </Show>

        {/* ---------- 主の列：5 つの箱 ---------- */}
        <Node y={EC2_Y} name="EC2 インスタンス" sub="プライベートサブネット" icon={(c) => <ServerIcon color={c} />} state={s === 0 ? 'warn' : 'idle'} k={k} />
        <Node y={GD_Y} name="Amazon GuardDuty" sub="脅威の検出" icon={(c) => <MagnifierIcon color={c} />} state={nodeState(1)} k={k} />
        <Node y={HUB_Y} name="AWS Security Hub" sub="結果の集約" icon={(c) => <TrayIcon color={c} />} state={nodeState(2)} k={k} />
        <Node y={EB_Y} name="Amazon EventBridge のルール" sub="重要度：高 → Lambda へ" icon={(c) => <SieveIcon color={c} />} state={nodeState(3)} k={k} />
        <Node y={LAM_Y} name="AWS Lambda" sub="隔離する" icon={(c) => <GearIcon color={c} />} state={nodeState(4)} k={k} />

        {/* 乗っ取られた印（EC2 の上） */}
        <Show on={!isolated} k={k}>
          {/* 札の下の辺（EC2_Y + 8）は、箱の名前の字の上端（EC2_Y + 12.7）から 4 以上離す */}
          <rect x={MR - 8 - HIJACK_W} y={EC2_Y - 14} width={HIJACK_W} height={22} rx={11} fill={C.warn} />
          <Label x={MR - 8 - HIJACK_W / 2} y={EC2_Y + 1.5} size={12.5} weight={700} color={C.bg}>
            ！乗っ取られた
          </Label>
        </Show>

        {/* 隔離の枠（コマ 5〜） */}
        <Show on={isolated} k={k}>
          <rect x={MX - 8} y={EC2_Y - 8} width={MW + 16} height={BOX_H + 16} rx={14} fill="none" stroke={C.accent} strokeWidth={2.5} strokeDasharray="8 5" />
          {/* 鍵と文字は隔離の枠（上の辺 EC2_Y - 8）の上に、線から 4 以上離して置く */}
          <LockIcon x={MX} y={EC2_Y - 24} color={C.accent} />
          <Label x={MX + 14} y={EC2_Y - 15} size={13} anchor="start" weight={700} color={C.accent}>
            隔離：通信を許可しないセキュリティグループに付け替え
          </Label>
        </Show>

        {/* ---------- 箱のあいだの矢印 ---------- */}
        <Flow from={0} label="通信の記録（ログ）" active={s === 1} dim={s < 1} dashed k={k} />
        <Flow from={1} label="検出結果" active={s === 2} dim={s < 2} k={k} />
        <Flow from={2} label="イベント" active={s === 3} dim={s < 3} k={k} />
        <Flow from={3} label="呼び出す" active={s === 4} dim={s < 4} k={k} />

        {/* ---------- 右上：外部の怪しいサーバーとの通信 ---------- */}
        <rect x={EXT.x} y={EXT.y} width={EXT.w} height={EXT.h} rx={10} fill={C.panel} stroke={s === 0 ? C.warn : C.line} strokeWidth={s === 0 ? 2.5 : 1.5} />
        <Label x={EXT.x + EXT.w / 2} y={EXT.y + 25} size={13} weight={700}>
          外部の怪しいサーバー
        </Label>
        <Label x={EXT.x + EXT.w / 2} y={EXT.y + 44} size={12.5} color={C.muted}>
          攻撃者の指示・採掘
        </Label>
        <line
          x1={MR + 2}
          y1={rowCy(0)}
          x2={EXT.x - 3}
          y2={rowCy(0)}
          stroke={isolated ? C.line : C.warn}
          strokeWidth={isolated ? 1.8 : 2.6}
          strokeDasharray="6 5"
          markerEnd={isolated ? undefined : 'url(#arrow-warn)'}
        />
        <Show on={!isolated} k={k}>
          <Label x={(MR + EXT.x) / 2} y={rowCy(0) - 9} size={13} weight={700} color={C.warn}>
            ！怪しい通信
          </Label>
        </Show>
        {/* 隔離の枠（右端 MR + 8）と外部のサーバーのあいだの中央に、× の印と「通信できない」（文字は × の丸から 5 以上上に） */}
        <Show on={isolated} k={k}>
          <Cross x={(MR + 8 + EXT.x) / 2} y={rowCy(0)} r={9} />
          <Label x={(MR + 8 + EXT.x) / 2} y={rowCy(0) - 17} size={13} weight={700} color={C.warn}>
            通信できない
          </Label>
        </Show>

        {/* ---------- 右：GuardDuty が読むログ（コマ 2〜） ---------- */}
        <Show on={s >= 1} k={k}>
          <line x1={RX - 2} y1={rowCy(1)} x2={MR + 4} y2={rowCy(1)} stroke={C.accent} strokeWidth={2} strokeDasharray="5 4" markerEnd="url(#arrow-accent)" />
          <Chip x={RX + 4} y={GD_Y - 2} text="VPC フローログ" />
          <Chip x={RX + 4 + chipW('VPC フローログ') + 8} y={GD_Y - 2} text="DNS のログ" />
          <Chip x={RX + 4} y={GD_Y + 25} text="CloudTrail" />
          <Label x={RX + 4} y={GD_Y + 68} size={13} anchor="start" weight={700}>
            ログは GuardDuty が自分で読む
          </Label>
          <Label x={RX + 4} y={GD_Y + 86} size={12.5} anchor="start" color={C.muted}>
            （自分で集めなくてよい）
          </Label>
        </Show>

        {/* ---------- 右：Inspector・Macie の結果も Security Hub へ（コマ 3〜） ---------- */}
        <Show on={s >= 2} k={k}>
          {[
            { name: 'Amazon Inspector', sub: '脆弱性の検査の結果', y: HUB_Y - 13 },
            { name: 'Amazon Macie', sub: '機密データの発見の結果', y: HUB_Y + 32 },
          ].map((t) => (
            <g key={t.name}>
              {/* 2 行の字の上下に 4 以上の余白が残る高さ（40） */}
              <rect x={RX + 78} y={t.y} width={RR - RX - 78} height={40} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
              <Label x={RX + 78 + (RR - RX - 78) / 2} y={t.y + 17} size={13} weight={700}>
                {t.name}
              </Label>
              <Label x={RX + 78 + (RR - RX - 78) / 2} y={t.y + 33} size={11.5} color={C.muted}>
                {t.sub}
              </Label>
              <line x1={RX + 76} y1={t.y + 20} x2={MR + 4} y2={t.y + 20} stroke={s === 2 ? C.accent : C.line} strokeWidth={s === 2 ? 2.4 : 1.8} markerEnd={`url(#${s === 2 ? 'arrow-accent' : 'arrow'})`} />
            </g>
          ))}
          <Label x={RX + 40} y={HUB_Y + 23} size={12} color={C.muted}>
            結果
          </Label>
        </Show>

        {/* ---------- 右：条件に合わない札は止まる（コマ 4〜） ---------- */}
        <Show on={s >= 3} k={k}>
          <Label x={RX + 4} y={EB_Y + 18} size={13} anchor="start" weight={700} color={C.warn}>
            「重要度：低」は条件に合わない
          </Label>
          <Label x={RX + 4} y={EB_Y + 36} size={13} anchor="start">
            → ルール（ふるい）で止まる
          </Label>
          <Label x={RX + 4} y={EB_Y + 54} size={12.5} anchor="start" color={C.muted}>
            （Lambda は呼ばれない）
          </Label>
        </Show>

        {/* ---------- 右：SNS → スマホ（コマ 5〜） ---------- */}
        <Show on={isolated} k={k}>
          <line x1={MR + 2} y1={rowCy(4)} x2={RX - 3} y2={rowCy(4)} stroke={C.accent} strokeWidth={2.4} markerEnd="url(#arrow-accent)" />
          {/* 2 行の字の上下に 4 以上の余白が残る高さ（40） */}
          <rect x={RX} y={LAM_Y + 9} width={SNS_W} height={40} rx={8} fill={C.panel} stroke={C.accent} strokeWidth={2} />
          <Label x={RX + SNS_W / 2} y={LAM_Y + 26} size={13} weight={700}>
            Amazon SNS
          </Label>
          <Label x={RX + SNS_W / 2} y={LAM_Y + 41.5} size={11.5} color={C.muted}>
            メール・SMS
          </Label>
          <line x1={RX + SNS_W + 2} y1={rowCy(4)} x2={RX + SNS_W + 24} y2={rowCy(4)} stroke={C.accent} strokeWidth={2.4} markerEnd="url(#arrow-accent)" />
          <PhoneIcon x={RX + SNS_W + 40} y={rowCy(4)} color={C.fg} />
          <Label x={RX + SNS_W + 40} y={LAM_Y + BOX_H + 18} size={12.5} weight={700}>
            担当者に通知
          </Label>
          {/* 通知の吹き出し（スマホの右上。しっぽはスマホの上を指す） */}
          <rect x={RX + SNS_W + 56 - BUBBLE_W / 2} y={LAM_Y - 22} width={BUBBLE_W} height={22} rx={11} fill={C.okSoft} stroke={C.ok} strokeWidth={1.5} />
          <path d={`M${RX + SNS_W + 44} ${LAM_Y}l4 6l4 -6z`} fill={C.ok} />
          <Label x={RX + SNS_W + 56} y={LAM_Y - 6.25} size={12.5} weight={700}>
            通知が届いた
          </Label>
        </Show>

        {/* ---------- 検出結果の札 ---------- */}
        <Tag cx={MCX} cy={EB_Y - 20} line1="重要度：低" line2="種類：試し行為" tone="info" visible={s >= 3} k={k} />
        <Show on={s >= 3} k={k}>
          <Cross x={MCX - TAG_W / 2} y={EB_Y - 20 - TAG_H / 2} />
        </Show>
        <Tag {...tagPos} line1="重要度：高" line2="暗号通貨の採掘" tone="warn" visible={s >= 1} k={k} />

        {/* ---------- コマ 6：役目の札とまとめ ---------- */}
        <Show on={s >= 5} k={k}>
          {NAMES.map((n, i) => (
            <Pill key={n} x={MX + 10} y={rowY(i + 1) - 13} text={n} />
          ))}
          <text x={W / 2} y={SUM_Y} textAnchor="middle" fontSize={13.5} fill={C.fg}>
            <tspan fontWeight={700}>検出 → 集約 → 判定 → 対応</tspan>
            <tspan dx={8}>とつなぐと、人の手を待たずに被害の広がりを止められる</tspan>
          </text>
        </Show>
      </Svg>
    </div>
  )
}
