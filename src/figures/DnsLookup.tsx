import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { Box, C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * DNS の名前解決（Route 53、6コマ）。
 * 0 ブラウザーに www.example.com と入力（相手は IP アドレスで探すので「？」）
 * → 1 パソコンが DNS リゾルバーに「IP アドレスは？」と尋ねる
 * → 2 リゾルバーがルート → .com のネームサーバーに順に尋ね、担当の紹介が返る
 * → 3 Route 53 がホストゾーンの A レコードを見て IP アドレスを答え、リゾルバーを通ってブラウザーへ返る
 * → 4 リゾルバーは答えを TTL（300 秒）の間キャッシュし、2 回目はリゾルバーで折り返す
 * → 5 まとめ：IP アドレスが分かったら Web サーバーに接続。TTL が短い＝変更が早く伝わる／長い＝問い合わせが減る
 *
 * 上から下へ：ブラウザー（PC の形）と Web サーバーの行 → DNS リゾルバー（キャッシュの引き出しつき）→
 * ネームサーバーの横長のバー 3 本（ルート／.com／Amazon Route 53 とレコードの表）。
 * 問い合わせ＝実線の下向きの矢印（左の列から各バーの左端へ枝分かれ）、答え＝点線の上向きの矢印＋吹き出し。
 * 線の種類だけでなく「問い合わせ」「答え」の文字でも区別する。スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560

// ---- 1 行目：ブラウザーと Web サーバー ----
const PC = { x: 14, y: 10, w: 180, h: 72 }
const PC_CX = PC.x + PC.w / 2
const SRV = { x: 366, y: 18, w: 180, h: 62 }
const LINK_Y = 50

// ---- ブラウザー ⇄ リゾルバーの矢印（問い合わせ＝左、答え＝右） ----
const Q0_X = 84
const A0_X = 124
const ROW1_BOTTOM = 100

// ---- DNS リゾルバー ----
const RES = { x: 40, y: 154, w: 400, h: 104 }
const RES_B = RES.y + RES.h
const DRAWER = { x: RES.x + 12, y: RES.y + 68, w: RES.w - 24, h: 28 }

// ---- ネームサーバーのバー ----
const BAR_X = 150
const BAR_W = W - 8 - BAR_X
/** 問い合わせの幹（左）と答えの通り道（右） */
const QX = 70
const AX = 100
const ROOT = { y: 304, h: 44 }
const COM = { y: 390, h: 44 }
const R53 = { y: 476, h: 108 }
/** 問い合わせの枝が入る高さ（バーの上端から） */
const BRANCH_DY = 22
/** 答えの吹き出しの中心（バーの下端から。吹き出しの上の辺をバーの下の辺から 6 ほど離し、線が二重に見えないようにする） */
const ANS_DY = 20

// ---- TTL の説明（いちばん下） ----
const TTL = { x: 40, y: 626, w: W - 48, h: 64 }
const H = TTL.y + TTL.h + 8

type Tone = 'accent' | 'info' | 'ok' | 'amber'

/** そのコマから出す部品（あとのコマでも残す） */
function Fade({ show, k, delay = 0, children }: { show: boolean; k: number; delay?: number; children: ReactNode }) {
  if (!show) return null
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: delay * k }}>
      {children}
    </motion.g>
  )
}

/** うすくする（まだ説明していない／もう使わない部品） */
function Dim({ dim, k, children }: { dim: boolean; k: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.35 : 1 }} transition={{ duration: 0.3 * k }}>
      {children}
    </motion.g>
  )
}

/** 吹き出し（角の丸い札）。x は左端、cy は中心。幅は w と「太字の文字幅の見積もり＋左右の余白 10 ずつ」の大きい方 */
function Bubble({ x, cy, w: minW, text, tone, on = true, size = 12.5 }: { x: number; cy: number; w: number; text: string; tone: Tone; on?: boolean; size?: number }) {
  const w = Math.max(minW, Math.ceil(textWidth(text, size, true)) + 20)
  return (
    <g>
      <rect x={x} y={cy - 13} width={w} height={26} rx={8} fill={on ? C[`${tone}Soft` as const] : C.bg} stroke={on ? C[tone] : C.line} strokeWidth={on ? 1.8 : 1.2} />
      <Label x={x + w / 2} y={cy + 4.5} size={size} weight={700} color={on ? C.fg : C.muted}>
        {text}
      </Label>
    </g>
  )
}

/** 時計の印 */
function Clock({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
      <circle cx={cx} cy={cy} r={7} />
      <path d={`M${cx} ${cy - 4}V${cy}H${cx + 3}`} />
    </g>
  )
}

/** パソコン（ブラウザーの画面に入力欄） */
function Pc({ on, typed }: { on: boolean; typed: boolean }) {
  const { x, y, w, h } = PC
  const stroke = on ? C.accent : C.line
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={on ? C.accentSoft : C.panel} stroke={stroke} strokeWidth={on ? 3 : 1.5} />
      <Label x={PC_CX} y={y + 20} size={13} weight={700}>
        ブラウザー
      </Label>
      {/* 入力欄 */}
      <rect x={x + 12} y={y + 30} width={w - 24} height={28} rx={5} fill={C.bg} stroke={typed ? C.accent : C.line} strokeWidth={typed ? 2 : 1.2} />
      <Label x={x + 20} y={y + 49} size={13} anchor="start" mono weight={700}>
        {typed ? 'www.example.com' : ''}
      </Label>
      {/* 台 */}
      <path d={`M${PC_CX - 14} ${y + h}h28v6h18v6h-64v-6h18z`} fill={C.line} />
    </g>
  )
}

/** 問い合わせの枝：幹（x=QX）を下り、答えの通り道（x=AX）を小さく跳び越えてバーの左端へ */
function QueryBranch({ y, on }: { y: number; on: boolean }) {
  const d = `M${QX} ${RES_B + 2}V${y}H${AX - 7}a7 7 0 0 1 14 0H${BAR_X - 3}`
  return <path d={d} fill="none" stroke={on ? C.accent : C.line} strokeWidth={on ? 3 : 1.8} strokeLinejoin="round" markerEnd={`url(#${on ? 'arrow-accent' : 'arrow'})`} />
}

/** 答え：バーの下端から下へ少し出て左へ、答えの通り道（x=AX）を上ってリゾルバーへ（点線） */
function AnswerPath({ yb, on }: { yb: number; on: boolean }) {
  const d = `M${BAR_X + 12} ${yb + 2}V${yb + ANS_DY}H${AX}V${RES_B + 4}`
  return <path d={d} fill="none" stroke={on ? C.ok : C.line} strokeWidth={on ? 3 : 1.8} strokeDasharray="6 5" strokeLinejoin="round" markerEnd={`url(#${on ? 'arrow-ok' : 'arrow'})`} />
}

/** ネームサーバーのバー */
function NsBar({ y, h, on, children }: { y: number; h: number; on: boolean; children: ReactNode }) {
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={on ? C.accentSoft : C.panel} stroke={on ? C.accent : C.line} strokeWidth={on ? 3 : 1.5} />
      {children}
    </g>
  )
}

/** 縦の矢印（ブラウザー ⇄ リゾルバー） */
function VArrow({ x, y1, y2, on, dashed = false, tone = 'accent' }: { x: number; y1: number; y2: number; on: boolean; dashed?: boolean; tone?: 'accent' | 'ok' }) {
  return (
    <line
      x1={x}
      y1={y1}
      x2={x}
      y2={y2}
      stroke={on ? C[tone] : C.line}
      strokeWidth={on ? 3 : 1.8}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd={`url(#${on ? `arrow-${tone}` : 'arrow'})`}
    />
  )
}

export default function DnsLookup({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(5, step))

  const known = s >= 3 // IP アドレスが分かった
  const cached = s >= 4
  const nsDim = s === 4 // 2 回目はネームサーバーに行かない
  const rootOn = s === 2
  const comOn = s === 2
  const r53On = s === 3

  // ブラウザーとリゾルバーの間の吹き出し（コマごとに 1 つ）
  const slot =
    s === 1 || s === 2
      ? { text: 'www.example.com の IP アドレスは？', w: 262, tone: 'accent' as Tone, on: s === 1 }
      : s === 3 || s === 5
        ? { text: '答え：192.0.2.10', w: 150, tone: 'ok' as Tone, on: s === 3 }
        : s === 4
          ? { text: '2 回目：キャッシュからすぐ答える', w: 236, tone: 'amber' as Tone, on: true }
          : null

  // 答えの通り道は重なるので、強調しているものを最後（いちばん上）に描く
  const answers: { key: string; yb: number; on: boolean; show: boolean }[] = [
    { key: 'root', yb: ROOT.y + ROOT.h, on: rootOn, show: s >= 2 },
    { key: 'com', yb: COM.y + COM.h, on: comOn, show: s >= 2 },
    { key: 'r53', yb: R53.y + R53.h, on: r53On, show: s >= 3 },
  ]
  const branches: { key: string; y: number; on: boolean; show: boolean }[] = [
    { key: 'root', y: ROOT.y + BRANCH_DY, on: rootOn, show: s >= 2 },
    { key: 'com', y: COM.y + BRANCH_DY, on: comOn, show: s >= 2 },
    { key: 'r53', y: R53.y + BRANCH_DY, on: r53On, show: s >= 3 },
  ]

  const tx = BAR_X + 14
  // 名前の列は、3 コマ目で強調する行の四角（左端 HL.x）から 8 ほど内側に置く
  const col = { name: tx + 10, type: tx + 180, value: tx + 226, ttl: tx + 338 }
  const headY = R53.y + 50
  const rowY = R53.y + 62
  const rowH = 36
  /** レコードの表の枠 */
  const TABLE = { x: BAR_X + 10, y: R53.y + 36, w: BAR_W - 20, h: rowH + 26 }
  /** 強調の四角（行・TTL のマス）は、表の枠の線から 6 内側（線が二重に見えないように）。高さ 24 の中に字を上下 5 ずつあけて置く */
  const HL = { x: TABLE.x + 6, y: rowY + 6, w: TABLE.w - 12, h: 24 }
  const rowBase = HL.y + 17

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="DNS の名前解決：ブラウザーが www.example.com の IP アドレスを DNS リゾルバーに尋ね、リゾルバーがルート、.com のネームサーバー、Amazon Route 53 の順に尋ねて A レコードの 192.0.2.10 を得る。答えは TTL の間キャッシュされ、IP アドレスが分かったら Web サーバーに接続する"
      >
        {/* ---------- 1 行目：ブラウザーと Web サーバー ---------- */}
        <Pc on={s === 0 || s === 5} typed />
        <Box x={SRV.x} y={SRV.y} w={SRV.w} h={SRV.h} label="Web サーバー" sub={known ? '192.0.2.10' : 'IP アドレス：？'} fontSize={15} active={s === 5} />
        {s < 5 ? (
          <g>
            <line x1={PC.x + PC.w + 4} y1={LINK_Y} x2={SRV.x - 4} y2={LINK_Y} stroke={C.line} strokeWidth={1.8} strokeDasharray="4 4" />
            <Label x={(PC.x + PC.w + SRV.x) / 2} y={LINK_Y - 8} size={12.5} weight={700} color={s === 0 ? C.fg : C.muted}>
              {known ? 'IP アドレスが分かった' : '相手は IP アドレスで探す'}
            </Label>
            <Label x={(PC.x + PC.w + SRV.x) / 2} y={LINK_Y + 20} size={16} weight={700} color={known ? C.ok : C.warn}>
              {known ? '192.0.2.10' : '？'}
            </Label>
          </g>
        ) : (
          <Fade show k={k}>
            <line x1={PC.x + PC.w + 4} y1={LINK_Y} x2={SRV.x - 4} y2={LINK_Y} stroke={C.accent} strokeWidth={4} markerEnd="url(#arrow-accent)" />
            <Label x={(PC.x + PC.w + SRV.x) / 2} y={LINK_Y - 9} size={14} weight={700} color={C.accent}>
              接続
            </Label>
            <Label x={(PC.x + PC.w + SRV.x) / 2} y={LINK_Y + 21} size={12.5} weight={700}>
              192.0.2.10 へ
            </Label>
          </Fade>
        )}

        {/* ---------- ブラウザー ⇄ リゾルバー ---------- */}
        <Fade show={s >= 1} k={k}>
          <VArrow x={Q0_X} y1={ROW1_BOTTOM} y2={RES.y - 3} on={s === 1 || s === 4} />
          <Label x={Q0_X - 6} y={RES.y - 22} size={12} anchor="end" color={C.muted}>
            問い合わせ
          </Label>
        </Fade>
        <Fade show={s >= 3} k={k} delay={s === 3 ? 1.2 : 0}>
          <VArrow x={A0_X} y1={RES.y - 2} y2={ROW1_BOTTOM + 3} on={s === 3 || s === 4} dashed tone="ok" />
        </Fade>
        {slot && (
          <Fade key={`slot-${s}`} show k={k} delay={s === 3 ? 1.3 : 0.15}>
            <Bubble x={A0_X + 14} cy={(ROW1_BOTTOM + RES.y) / 2} w={slot.w} text={slot.text} tone={slot.tone} on={slot.on} />
          </Fade>
        )}

        {/* ---------- DNS リゾルバー ---------- */}
        <g>
          <rect x={RES.x} y={RES.y} width={RES.w} height={RES.h} rx={10} fill={s === 1 || s === 4 ? C.accentSoft : C.panel} stroke={s === 1 || s === 4 ? C.accent : C.line} strokeWidth={s === 1 || s === 4 ? 3 : 1.5} />
          <Label x={RES.x + 14} y={RES.y + 22} size={15} weight={700} anchor="start">
            DNS リゾルバー
          </Label>
          <Label x={RES.x + 14} y={RES.y + 41} size={12.5} anchor="start">
            名前解決（名前 → IP アドレス）を代わりに行う係
          </Label>
          <Label x={RES.x + 14} y={RES.y + 58} size={12} anchor="start" color={C.muted}>
            例：プロバイダーの DNS サーバー
          </Label>
          {/* キャッシュの引き出し */}
          <rect x={DRAWER.x} y={DRAWER.y} width={DRAWER.w} height={DRAWER.h} rx={5} fill={cached ? C.amberSoft : C.bg} stroke={cached ? C.amber : C.line} strokeWidth={cached ? 2 : 1.2} />
          {/* 引き出しの取っ手（右端） */}
          <rect x={DRAWER.x + DRAWER.w - 13} y={DRAWER.y + 7} width={5} height={DRAWER.h - 14} rx={2.5} fill={cached ? C.amber : C.line} />
          <Label x={DRAWER.x + 12} y={DRAWER.y + 18} size={12.5} weight={700} anchor="start">
            キャッシュ
          </Label>
          {cached ? (
            <Fade show k={k} delay={0.3}>
              <Label x={DRAWER.x + 86} y={DRAWER.y + 18} size={12.5} weight={700} anchor="start" mono>
                www → 192.0.2.10
              </Label>
              <Clock cx={DRAWER.x + 232} cy={DRAWER.y + 14} color={C.amber} />
              <Label x={DRAWER.x + 246} y={DRAWER.y + 18} size={12.5} weight={700} anchor="start">
                残り 300 秒
              </Label>
            </Fade>
          ) : (
            <Label x={DRAWER.x + 86} y={DRAWER.y + 18} size={12} anchor="start" color={C.muted}>
              （空）
            </Label>
          )}
        </g>

        {/* ---------- ネームサーバー ---------- */}
        <Dim dim={nsDim} k={k}>
          {/* 問い合わせの幹と枝（実線・下向き） */}
          {/* 通り道の名前：幹の左に「問い合わせ」、答えの通り道の右に「答え」 */}
          <Fade show={s >= 2} k={k}>
            <Label x={QX - 7} y={RES_B + 24} size={12} anchor="end" color={C.muted}>
              問い合わせ
            </Label>
            <Label x={AX + 8} y={RES_B + 24} size={12} anchor="start" color={C.muted}>
              答え
            </Label>
          </Fade>
          {branches
            .filter((b) => b.show)
            .sort((a, b) => Number(a.on) - Number(b.on))
            .map((b) => (
              <Fade key={b.key} show k={k} delay={s === 2 && b.key === 'com' ? 0.7 : 0}>
                <QueryBranch y={b.y} on={b.on} />
              </Fade>
            ))}
          {answers
            .filter((a) => a.show)
            .sort((a, b) => Number(a.on) - Number(b.on))
            .map((a) => (
              <Fade key={a.key} show k={k} delay={s === 2 ? (a.key === 'root' ? 0.35 : 1.05) : s === 3 ? 0.5 : 0}>
                <AnswerPath yb={a.yb} on={a.on} />
              </Fade>
            ))}

          {/* ルート */}
          <NsBar y={ROOT.y} h={ROOT.h} on={rootOn}>
            <Label x={tx} y={ROOT.y + 27} size={15} weight={700} anchor="start">
              ルートのネームサーバー
            </Label>
            <Label x={BAR_X + BAR_W - 14} y={ROOT.y + 27} size={12} anchor="end" color={C.muted}>
              世界に 13 系統
            </Label>
          </NsBar>
          <Fade show={s >= 2} k={k} delay={s === 2 ? 0.4 : 0}>
            <Bubble x={BAR_X + 24} cy={ROOT.y + ROOT.h + ANS_DY} w={176} text="「.com の担当はこちら」" tone="ok" on={rootOn} />
          </Fade>

          {/* .com */}
          <NsBar y={COM.y} h={COM.h} on={comOn}>
            <Label x={tx} y={COM.y + 27} size={15} weight={700} anchor="start">
              .com のネームサーバー
            </Label>
          </NsBar>
          <Fade show={s >= 2} k={k} delay={s === 2 ? 1.1 : 0}>
            <Bubble x={BAR_X + 24} cy={COM.y + COM.h + ANS_DY} w={236} text="「example.com の担当は Route 53」" tone="ok" on={comOn} />
          </Fade>

          {/* Amazon Route 53 */}
          <NsBar y={R53.y} h={R53.h} on={r53On}>
            <text x={tx} y={R53.y + 24} fontSize={15} fontWeight={700} fill={C.fg}>
              Amazon Route 53
              <tspan dx={8} fontSize={12.5} fontWeight={400}>
                （ホストゾーン：example.com）
              </tspan>
            </text>
            {/* レコードの表：見出しと 1 行 */}
            <rect x={TABLE.x} y={TABLE.y} width={TABLE.w} height={TABLE.h} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1} />
            <line x1={TABLE.x} y1={rowY} x2={TABLE.x + TABLE.w} y2={rowY} stroke={C.line} strokeWidth={1} />
            {[
              { x: col.name, t: '名前' },
              { x: col.type, t: '種類' },
              { x: col.value, t: '値' },
              { x: col.ttl, t: 'TTL' },
            ].map((c) => (
              <Label key={c.t} x={c.x} y={headY + 4} size={12} anchor="start" color={C.muted}>
                {c.t}
              </Label>
            ))}
            {/* レコードの行（3 コマ目で強調。TTL のマスは 5 コマ目から） */}
            <motion.rect
              x={HL.x}
              y={HL.y}
              width={HL.w}
              height={HL.h}
              rx={4}
              initial={false}
              animate={{ opacity: r53On ? 1 : 0 }}
              transition={{ duration: 0.3 * k, delay: r53On ? 0.3 * k : 0 }}
              fill={C.accentSoft}
              stroke={C.accent}
              strokeWidth={1.5}
            />
            {cached && <rect x={col.ttl - 8} y={HL.y} width={HL.x + HL.w - (col.ttl - 8)} height={HL.h} rx={4} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.5} />}
            <Label x={col.name} y={rowBase} size={12.5} anchor="start" mono weight={700}>
              www.example.com
            </Label>
            <Label x={col.type} y={rowBase} size={12.5} anchor="start" weight={700}>
              A
            </Label>
            <Label x={col.value} y={rowBase} size={12.5} anchor="start" mono weight={700}>
              192.0.2.10
            </Label>
            <Label x={col.ttl} y={rowBase} size={12.5} anchor="start" weight={700}>
              300
            </Label>
          </NsBar>
          <Fade show={s >= 3} k={k} delay={s === 3 ? 0.6 : 0}>
            <Bubble x={BAR_X + 24} cy={R53.y + R53.h + ANS_DY} w={176} text="「192.0.2.10」" tone="ok" on={r53On} />
          </Fade>
        </Dim>

        {/* ---------- TTL の説明（4 コマ目から。5 コマ目でタグ） ---------- */}
        <Fade show={s >= 4} k={k} delay={s === 4 ? 0.6 : 0}>
          <rect x={TTL.x} y={TTL.y} width={TTL.w} height={TTL.h} rx={10} fill={s === 5 ? C.amberSoft : C.panel} stroke={s >= 4 ? C.amber : C.line} strokeWidth={s === 5 ? 2.5 : 1.5} />
          <Label x={TTL.x + 14} y={TTL.y + 21} size={13} weight={700} anchor="start">
            TTL（答えを覚えておく時間）：300 秒の間はリゾルバーがすぐ答える
          </Label>
          {s === 5 ? (
            <Fade show k={k} delay={0.4}>
              {/* 札は 1 行目の字の下から 6、外の箱の下の線から 6 ほど離す（線が二重に見えないように） */}
              <Bubble x={TTL.x + 14} cy={TTL.y + 43} w={200} text="短い＝変更が早く伝わる" tone="amber" />
              <Bubble x={TTL.x + 226} cy={TTL.y + 43} w={200} text="長い＝問い合わせが減る" tone="amber" />
            </Fade>
          ) : (
            <Label x={TTL.x + 14} y={TTL.y + 44} size={12.5} anchor="start" color={C.muted}>
              その間はルートや Route 53 に尋ねない（下のネームサーバーには行かない）
            </Label>
          )}
        </Fade>
      </Svg>
    </div>
  )
}
