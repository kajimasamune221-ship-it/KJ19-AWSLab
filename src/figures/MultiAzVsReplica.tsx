import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * RDS のマルチ AZ 配置とリードレプリカ（5コマ）。
 * 0 マルチ AZ：AZ-a のプライマリから AZ-c のスタンバイへ「同期」で複製 → 1 AZ-a の障害で自動でスタンバイに切り替わる（エンドポイント名は同じ）
 * → 2 （ふだんの状態に場面を戻して）スタンバイは待機用で読み取りに使えない（目的は可用性）
 * → 3 リードレプリカ：「非同期」で複製した読み取り専用のコピーに読み取りを分ける（目的は性能）
 * → 4 まず東京から大阪へ「非同期・別のリージョンへ」の複製を強調し（別のリージョンにも作れる）、
 *   少し遅れて東京の災害と、大阪のレプリカの昇格を出す（災害対策として昇格させる）
 *
 * スマホで横にスクロールしなくても読めるよう、上段（マルチ AZ）と下段（リードレプリカ）を縦に積む。
 * 同期＝太い実線、非同期＝点線、に加えて必ず「同期」「非同期」の文字を添える（色だけで区別しない）。
 * 説明中の段を色の枠で強調し、まだ説明していない段はうすく、説明が済んだ段は少しうすくして比べられるように残す
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const PAD = 8
/** 読み取りのアプリの箱の幅：「アプリ（読み取り）」（14・太字）の見積もり＋左右の余白 8＋枠の線 */
const RAPP_W = Math.ceil(textWidth('アプリ（読み取り）', 14, true) + 2 * 8 + 2)

// ---------------- 上段：マルチ AZ ----------------
const T = 8
const T_H = 290
const APP = { x: 150, y: T + 48, w: 180, h: 38 }
const EP = { x: 150, y: T + 96, w: 180, h: 26 }
const EP_CX = EP.x + EP.w / 2
const AZ_Y = T + 140
const AZ_H = 114
const AZ_A = { x: 20, w: 250 }
const AZ_C = { x: 290, w: 250 }
const CYL_W = 130
const CYL_H = 66
const CYL_Y = AZ_Y + 34
/**
 * 上段の円柱は「昇格した（読み書き）」（13px で 10 文字＝130）が収まるよう広くする。
 * 2 つの円柱の向かい合う側（同期の矢印の両端）は動かさず、外側へ広げる
 */
const TOP_CYL_W = 152
const PRI_CX = AZ_A.x + AZ_A.w / 2 + 1 - (TOP_CYL_W - CYL_W) / 2 // 135
const STB_CX = AZ_C.x + AZ_C.w / 2 - 1 + (TOP_CYL_W - CYL_W) / 2 // 425
const SYNC_Y = CYL_Y + 38
const READ = { x: W - PAD - 16 - RAPP_W, y: T + 48, w: RAPP_W, h: 38 }
const READ_X = 448
const NOTE_Y = AZ_Y + AZ_H + 24

// ---------------- 下段：リードレプリカ ----------------
const B = T + T_H + 10
const B_H = 372
const WAPP = { x: 108, y: B + 48, w: 160, h: 36 }
const REG_Y = B + 98
const REG_H = 206
const TOKYO = { x: 20, w: 336 }
const OSAKA = { x: 372, w: 168 }
const RP_H = 58
const P2 = { cx: 188, y: B + 124 }
const REP_Y = B + 236
const REPS = [104, 272, 456]
const RAPP_Y = B + 326
const RAPP_H = 36
const ASYNC_Y = P2.y + 40
/** 「非同期・別のリージョンへ」の札の中心（東京と大阪の枠の境目の上。線の少し上に置き、線そのものは隠さない） */
const CROSS_PILL = { cx: (TOKYO.x + TOKYO.w + OSAKA.x) / 2, cy: ASYNC_Y - 18 }
const CROSS_PILL_W = 176

const H = B + B_H + 8
/** 段の見出しの横の場面の札の左端（上段の見出し「RDS マルチ AZ 配置」の幅の見積もり＋すき間） */
const TOP_TITLE = 'RDS マルチ AZ 配置'
const SCENE_X = 56 + Math.ceil(textWidth(TOP_TITLE, 16, true)) + 10

/** 段の枠と見出し（番号・名前・目的の札） */
function Band({
  y,
  h,
  n,
  title,
  purpose,
  purposeW,
  state,
  scene,
  k,
  children,
}: {
  y: number
  h: number
  n: number
  title: string
  purpose: string
  purposeW: number
  state: 'now' | 'past' | 'future'
  /** 見出しの横に出す場面の札（「障害のとき」「ふだんの状態」など。場面が切り替わったことを示す） */
  scene?: { text: string; tone: Tone; w: number }
  k: number
  children: ReactNode
}) {
  const now = state === 'now'
  const opacity = state === 'future' ? 0.28 : state === 'past' ? 0.5 : 1
  return (
    <motion.g initial={false} animate={{ opacity }} transition={{ duration: 0.35 * k }}>
      <rect x={PAD} y={y} width={W - PAD * 2} height={h} rx={14} fill={now ? C.panel : C.bg} stroke={now ? C.accent : C.line} strokeWidth={now ? 3 : 1.2} />
      <circle cx={35} cy={y + 25} r={13} fill={now ? C.accent : C.panel} stroke={C.accent} strokeWidth={1.5} />
      <Label x={35} y={y + 30} size={14} weight={700} color={now ? C.bg : C.fg}>
        {String(n)}
      </Label>
      <Label x={56} y={y + 31} size={16} weight={700} anchor="start">
        {title}
      </Label>
      {scene && (
        <motion.g key={scene.text} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
          <rect x={SCENE_X} y={y + 13} width={scene.w} height={24} rx={6} fill={C[`${scene.tone}Soft` as const]} stroke={C[scene.tone]} strokeWidth={1.5} />
          <Label x={SCENE_X + scene.w / 2} y={y + 30} size={13} weight={700}>
            {scene.text}
          </Label>
        </motion.g>
      )}
      <rect x={W - PAD - 12 - purposeW} y={y + 12} width={purposeW} height={26} rx={13} fill={C.bg} stroke={C.accent} strokeWidth={1.5} />
      <Label x={W - PAD - 12 - purposeW / 2} y={y + 30} size={13} weight={700}>
        {purpose}
      </Label>
      {children}
    </motion.g>
  )
}

/** データベース（円柱） */
function Cyl({
  cx,
  y,
  w = CYL_W,
  h = CYL_H,
  label,
  sub,
  tone,
  on,
  dim = false,
}: {
  cx: number
  y: number
  w?: number
  h?: number
  label: string
  sub: string
  tone: Tone
  on: boolean
  dim?: boolean
}) {
  const ry = 8
  const x = cx - w / 2
  const fill = on ? C[`${tone}Soft` as const] : C.panel
  const stroke = on ? C[tone] : C.line
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.4 : 1 }} transition={{ duration: 0.3 }}>
      <path d={`M${x} ${y + ry}V${y + h - ry}a${w / 2} ${ry} 0 0 0 ${w} 0V${y + ry}`} fill={fill} stroke={stroke} strokeWidth={on ? 2.5 : 1.8} />
      <ellipse cx={cx} cy={y + ry} rx={w / 2} ry={ry} fill={fill} stroke={stroke} strokeWidth={on ? 2.5 : 1.8} />
      <Label x={cx} y={y + h / 2 + 5} size={15} weight={700}>
        {label}
      </Label>
      <Label x={cx} y={y + h / 2 + 23} size={13} color={C.fg}>
        {sub}
      </Label>
    </motion.g>
  )
}

/** アプリの箱 */
function App({ x, y, w, h, label, on }: { x: number; y: number; w: number; h: number; label: string; on: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={on ? C.bg : C.panel} stroke={on ? C.fg : C.line} strokeWidth={1.8} />
      <Label x={x + w / 2} y={y + h / 2 + 5} size={14} weight={700}>
        {label}
      </Label>
    </g>
  )
}

/** AZ・リージョンの点線の枠（名前は左上か右上） */
function Frame({ x, y, w, h, name, anchor = 'start', tone, nameColor }: { x: number; y: number; w: number; h: number; name: string; anchor?: 'start' | 'end'; tone?: string; nameColor?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={tone ?? C.line} strokeWidth={tone ? 2.5 : 1.5} strokeDasharray="6 5" />
      <Label x={anchor === 'start' ? x + 10 : x + w - 10} y={y + 19} size={13} weight={700} anchor={anchor} color={nameColor ?? C.muted}>
        {name}
      </Label>
    </g>
  )
}

/** 線の上に載せる札（背景つき。点線の枠の上に重なっても読めるように） */
function Pill({ cx, cy, text, tone, w, stroke }: { cx: number; cy: number; text: string; tone: Tone; w: number; stroke?: string }) {
  return (
    <g>
      <rect x={cx - w / 2} y={cy - 12} width={w} height={24} rx={12} fill={C.bg} stroke={stroke ?? C[tone]} strokeWidth={2} />
      <Label x={cx} y={cy + 5} size={13} weight={700} color={C.fg}>
        {text}
      </Label>
    </g>
  )
}

/** 矢印の上を動く札 */
function Packet({ from, to, label, delay, k, tone = 'accent', w = 56 }: { from: [number, number]; to: [number, number]; label: string; delay: number; k: number; tone?: Tone; w?: number }) {
  if (!k) return null
  const h = 20
  const t = { duration: 0.7, delay, ease: 'easeInOut' as const }
  return (
    <motion.g
      initial={{ x: from[0] - w / 2, y: from[1] - h / 2, opacity: 0 }}
      animate={{ x: to[0] - w / 2, y: to[1] - h / 2, opacity: [0, 1, 1, 0] }}
      transition={{ x: t, y: t, opacity: { duration: 0.8, delay, times: [0, 0.15, 0.85, 1] } }}
    >
      <rect width={w} height={h} rx={5} fill={C[tone]} />
      <text x={w / 2} y={h / 2 + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        {label}
      </text>
    </motion.g>
  )
}

/** ×の印 */
function Cross({ cx, cy, r = 11, tone = 'warn' }: { cx: number; cy: number; r?: number; tone?: Tone }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      <path d={`M${cx - r * 0.45} ${cy - r * 0.45}l${r * 0.9} ${r * 0.9}M${cx + r * 0.45} ${cy - r * 0.45}l${-r * 0.9} ${r * 0.9}`} stroke={C[tone]} strokeWidth={2.4} strokeLinecap="round" />
    </g>
  )
}

// ---------------- 上段の中身 ----------------
function MultiAz({ step, k }: { step: number; k: number }) {
  const active = step <= 2
  const failed = step === 1
  const showRead = step === 2
  const to = failed ? STB_CX : PRI_CX
  // エンドポイントからつなぐ先（円柱の上のふちの少し上）
  const ex = to + (failed ? -18 : 18)
  const ey = CYL_Y - 3
  const syncTone: Tone = failed ? 'warn' : 'accent'
  const notes = [
    '書き込みは、両方の AZ に書けてから完了（同期）',
    '障害を見つけると、自動でスタンバイを昇格させる',
    'ふだんは、スタンバイは待機するだけ。読み取りの分散には使えない',
  ]
  const note = step <= 2 ? notes[step] : '同期・自動で切り替え・スタンバイは読めない＝可用性'
  return (
    <g>
      <App {...APP} label="アプリ（読み書き）" on={active} />
      <line x1={EP_CX} y1={APP.y + APP.h} x2={EP_CX} y2={EP.y} stroke={C.fg} strokeWidth={1.8} />
      {/* エンドポイント（接続先の名前） */}
      <rect x={EP.x} y={EP.y} width={EP.w} height={EP.h} rx={13} fill={C.bg} stroke={failed ? C.accent : C.fg} strokeWidth={failed ? 2.5 : 1.5} />
      <Label x={EP_CX} y={EP.y + 18} size={13} weight={700}>
        エンドポイント（DNS 名）
      </Label>
      {failed && (
        <motion.g key="same-name" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 1.2 * k }}>
          <Label x={EP.x + EP.w + 10} y={EP.y + 12} size={13} weight={700} anchor="start" color={C.accent}>
            ← 名前は変わらない
          </Label>
          <Label x={EP.x + EP.w + 26} y={EP.y + 30} size={13} anchor="start">
            （アプリはそのまま）
          </Label>
        </motion.g>
      )}

      <Frame x={AZ_A.x} y={AZ_Y} w={AZ_A.w} h={AZ_H} name={failed ? 'AZ-a（障害）' : 'AZ-a'} anchor="end" tone={failed ? C.warn : undefined} nameColor={failed ? C.warn : undefined} />
      <Frame x={AZ_C.x} y={AZ_Y} w={AZ_C.w} h={AZ_H} name="AZ-c" anchor="end" />

      {/* アプリの接続は1本（障害のときはスタンバイ側へ） */}
      <motion.line
        key={`conn-${failed}`}
        x1={EP_CX}
        y1={EP.y + EP.h}
        x2={ex}
        y2={ey}
        stroke={active ? C.accent : C.line}
        strokeWidth={active ? 3 : 1.8}
        markerEnd={`url(#${active ? 'arrow-accent' : 'arrow'})`}
        initial={{ opacity: failed && k ? 0 : 1 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.3 * k, delay: failed ? 0.9 * k : 0 }}
      />

      {/* プライマリ（AZ-a） */}
      <Cyl cx={PRI_CX} y={CYL_Y} w={TOP_CYL_W} label="プライマリ" sub="読み書き" tone="accent" on={active && !failed} dim={failed} />
      {failed && (
        <motion.g key="fail" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
          <Cross cx={PRI_CX + TOP_CYL_W / 2 - 4} cy={CYL_Y + 10} r={13} />
        </motion.g>
      )}

      {/* スタンバイ（AZ-c） */}
      <Cyl cx={STB_CX} y={CYL_Y} w={TOP_CYL_W} label={failed ? 'プライマリ' : 'スタンバイ'} sub={failed ? '昇格した（読み書き）' : '待機用'} tone={failed ? 'accent' : 'info'} on={active} />

      {/* 同期の太い矢印／切り替えの矢印 */}
      <line
        x1={PRI_CX + TOP_CYL_W / 2 + 2}
        y1={SYNC_Y}
        x2={STB_CX - TOP_CYL_W / 2 - 3}
        y2={SYNC_Y}
        stroke={active ? C[syncTone] : C.line}
        strokeWidth={active ? 5 : 3}
        markerEnd={`url(#${active ? `arrow-${syncTone}` : 'arrow'})`}
      />
      <Pill cx={(AZ_A.x + AZ_A.w + AZ_C.x) / 2} cy={SYNC_Y} text={failed ? '自動で切り替え' : '同期で複製'} tone={active ? syncTone : 'accent'} w={failed ? 112 : 92} />

      {/* スタンバイは読み取りに使えない */}
      {showRead && (
        <motion.g key="read" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.2 * k }}>
          <App {...READ} label="アプリ（読み取り）" on />
          <line x1={READ_X} y1={READ.y + READ.h} x2={READ_X} y2={CYL_Y - 2} stroke={C.warn} strokeWidth={2.5} strokeDasharray="6 5" markerEnd="url(#arrow-warn)" />
          <Cross cx={READ_X} cy={(READ.y + READ.h + AZ_Y) / 2 + 2} />
          <Label x={READ_X + 18} y={(READ.y + READ.h + AZ_Y) / 2 + 7} size={13} weight={700} anchor="start" color={C.warn}>
            読めない
          </Label>
        </motion.g>
      )}

      {/* 書き込みの札：プライマリ → スタンバイ（同期） */}
      {step === 0 && (
        <g key="tokens-0">
          <Packet from={[EP_CX, EP.y + EP.h + 6]} to={[PRI_CX + 20, CYL_Y - 14]} label="書き込み" w={64} delay={0.3} k={k} tone="info" />
          <Packet from={[PRI_CX + TOP_CYL_W / 2 + 26, SYNC_Y - 30]} to={[STB_CX - TOP_CYL_W / 2 - 26, SYNC_Y - 30]} label="複製" w={44} delay={1.1} k={k} />
        </g>
      )}

      <Label x={W / 2} y={NOTE_Y} size={13} weight={700} color={active ? C.fg : C.muted}>
        {note}
      </Label>
    </g>
  )
}

// ---------------- 下段の中身 ----------------
/**
 * コマ5で、災害と昇格を出すまでの遅れ（秒）。先に「別のリージョンへの複製」（札が大阪へ届く）を見せてから出す。
 * 切り替え（0.3 秒）は 1.2 秒で終わる（等速のコマは 3 秒、2倍速でも 1.5 秒あるので、切り替え後の図も読める）
 */
const DR_DELAY = 0.9

/** 2つの状態を重ねて置き、show の側だけを見せる（コマ5の「ふだん → 昇格」の切り替えに使う） */
function Fade({ show, k, delay = 0, children }: { show: boolean; k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: show ? 1 : 0 }} transition={{ duration: 0.3 * k, delay: delay * k }}>
      {children}
    </motion.g>
  )
}

function Replica({ step, k }: { step: number; k: number }) {
  const active = step >= 3
  const dr = step === 4
  const now3 = step === 3 && k > 0
  const repTop = REP_Y - 2
  const p2Bottom = P2.y + RP_H
  // 災害の側（東京の書き込みアプリ・同じリージョンのレプリカ）を、少し遅れてうすくする
  const late = { duration: 0.3 * k, delay: dr ? DR_DELAY * k : 0 }
  const sameOn = step === 3
  // 別のリージョンへの複製：コマ4ではまだ説明前（うすく）、コマ5で info の色にして強調する
  const crossOn = dr
  const corner: [number, number] = [REPS[2], ASYNC_Y]
  return (
    <g>
      <motion.g initial={false} animate={{ opacity: dr ? 0.4 : 1 }} transition={late}>
        <App {...WAPP} label="アプリ（書き込み）" on={sameOn} />
        <Label x={WAPP.x + WAPP.w + 18} y={WAPP.y + 24} size={13} anchor="start" color={C.fg}>
          書き込みはプライマリだけ
        </Label>
        <line x1={P2.cx} y1={WAPP.y + WAPP.h} x2={P2.cx} y2={P2.y - 3} stroke={sameOn ? C.fg : C.line} strokeWidth={2} markerEnd="url(#arrow)" />
      </motion.g>

      {/* 東京リージョン：災害のときは赤の枠（少し遅れて切り替える） */}
      <Fade show={!dr} k={k} delay={dr ? DR_DELAY : 0}>
        <Frame x={TOKYO.x} y={REG_Y} w={TOKYO.w} h={REG_H} name="東京リージョン" />
      </Fade>
      <Fade show={dr} k={k} delay={dr ? DR_DELAY : 0}>
        <Frame x={TOKYO.x} y={REG_Y} w={TOKYO.w} h={REG_H} name="東京リージョン" tone={C.warn} nameColor={C.warn} />
      </Fade>

      {/* 大阪リージョン：コマ4ではうすく、コマ5で見せ、昇格のときに緑の枠 */}
      <motion.g initial={false} animate={{ opacity: step === 3 ? 0.25 : 1 }} transition={{ duration: 0.3 * k }}>
        <Fade show={!dr} k={k} delay={dr ? DR_DELAY : 0}>
          <Frame x={OSAKA.x} y={REG_Y} w={OSAKA.w} h={REG_H} name="大阪リージョン" tone={dr ? C.info : undefined} nameColor={dr ? C.info : undefined} />
        </Fade>
        <Fade show={dr} k={k} delay={dr ? DR_DELAY : 0}>
          <Frame x={OSAKA.x} y={REG_Y} w={OSAKA.w} h={REG_H} name="大阪リージョン" tone={C.ok} nameColor={C.ok} />
        </Fade>
      </motion.g>

      {/* プライマリ */}
      <motion.g initial={false} animate={{ opacity: dr ? 0.4 : 1 }} transition={late}>
        <Cyl cx={P2.cx} y={P2.y} h={RP_H} label="プライマリ" sub="読み書き" tone="accent" on={active} />
      </motion.g>
      {dr && (
        <motion.g key="disaster" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={late}>
          <Cross cx={P2.cx + CYL_W / 2 - 4} cy={P2.y + 10} r={13} />
          <Label x={P2.cx - CYL_W / 2 - 10} y={P2.y + 28} size={13} weight={700} anchor="end" color={C.warn}>
            災害で
          </Label>
          <Label x={P2.cx - CYL_W / 2 - 10} y={P2.y + 46} size={13} weight={700} anchor="end" color={C.warn}>
            使えない
          </Label>
        </motion.g>
      )}

      {/* 非同期の複製（点線）：同じリージョンの2台 */}
      {[0, 1].map((i) => {
        const x1 = P2.cx + (i === 0 ? -28 : 28)
        const x2 = REPS[i] + (i === 0 ? 10 : -10)
        return (
          <line
            key={i}
            x1={x1}
            y1={p2Bottom + 4}
            x2={x2}
            y2={repTop}
            stroke={sameOn ? C.info : C.line}
            strokeWidth={sameOn ? 2.5 : 1.8}
            strokeDasharray="6 5"
            markerEnd={`url(#${sameOn ? 'arrow-info' : 'arrow'})`}
          />
        )
      })}
      <Label x={P2.cx} y={(p2Bottom + repTop) / 2 + 9} size={13} weight={700} color={sameOn ? C.info : C.muted}>
        非同期
      </Label>

      {/* 札の下地：札をうすく出すコマ4でも、リージョンの枠の点線が札の字に透けないよう、不透明な背景色を先に敷く */}
      <rect x={CROSS_PILL.cx - CROSS_PILL_W / 2} y={CROSS_PILL.cy - 12} width={CROSS_PILL_W} height={24} rx={12} fill={C.bg} />

      {/* 非同期の複製（点線）：別のリージョンへ。コマ5で info の色にして強調する */}
      <motion.g initial={false} animate={{ opacity: step === 3 ? 0.25 : 1 }} transition={{ duration: 0.3 * k }}>
        <path
          d={`M${P2.cx + CYL_W / 2 + 2} ${ASYNC_Y}H${corner[0]}V${repTop}`}
          fill="none"
          stroke={crossOn ? C.info : C.line}
          strokeWidth={crossOn ? 2.5 : 1.8}
          strokeDasharray="6 5"
          markerEnd={`url(#${crossOn ? 'arrow-info' : 'arrow'})`}
        />
        {/* 札は点線の枠（リージョンの境目）の上に重ねて、境目を越えることを示す */}
        <Pill cx={CROSS_PILL.cx} cy={CROSS_PILL.cy} text="非同期・別のリージョンへ" tone="info" w={CROSS_PILL_W} stroke={crossOn ? C.info : C.line} />
      </motion.g>

      {/* 別のリージョンへの複製の札（先に見せる） */}
      {dr && (
        <g key="tokens-4">
          <Packet from={[corner[0], ASYNC_Y + 14]} to={[corner[0], repTop - 12]} label="複製" w={40} delay={0.1} k={k} tone="info" />
        </g>
      )}

      {/* リードレプリカ（同じリージョンの2台） */}
      {[0, 1].map((i) => (
        <motion.g key={i} initial={false} animate={{ opacity: dr ? 0.4 : 1 }} transition={late}>
          <Cyl cx={REPS[i]} y={REP_Y} h={RP_H} label="リードレプリカ" sub="読み取り専用" tone="info" on={sameOn} />
        </motion.g>
      ))}

      {/* 大阪のリードレプリカ：ふだんは読み取り専用 → 災害のときに昇格して単独の DB */}
      <motion.g initial={false} animate={{ opacity: step === 3 ? 0.25 : 1 }} transition={{ duration: 0.3 * k }}>
        <Fade show={!dr} k={k} delay={dr ? DR_DELAY : 0}>
          {!(dr && !k) && <Cyl cx={REPS[2]} y={REP_Y} h={RP_H} label="リードレプリカ" sub="読み取り専用" tone="info" on={dr} />}
        </Fade>
        {dr && (
          <motion.g key="promoted" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={late}>
            <Cyl cx={REPS[2]} y={REP_Y} h={RP_H} label="単独の DB" sub="読み書きできる" tone="ok" on />
          </motion.g>
        )}
      </motion.g>

      {/* 昇格の札 */}
      {dr && (
        <motion.g key="promote" initial={{ opacity: k ? 0 : 1, scale: k ? 0.8 : 1 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 * k, delay: (DR_DELAY + 0.05) * k }}>
          <Pill cx={REPS[2]} cy={(ASYNC_Y + repTop) / 2 + 6} text="昇格させる" tone="ok" w={92} />
        </motion.g>
      )}

      {/* 読み取りのアプリは、それぞれのレプリカへ分かれてつながる */}
      {[0, 1].map((i) => (
        <motion.g key={`r${i}`} initial={false} animate={{ opacity: dr ? 0.4 : 1 }} transition={late}>
          <ReadApp cx={REPS[i]} label="アプリ（読み取り）" tone={sameOn ? 'info' : undefined} />
        </motion.g>
      ))}
      <motion.g initial={false} animate={{ opacity: step === 3 ? 0.25 : 1 }} transition={{ duration: 0.3 * k }}>
        <Fade show={!dr} k={k} delay={dr ? DR_DELAY : 0}>
          {!(dr && !k) && <ReadApp cx={REPS[2]} label="アプリ（読み取り）" tone={dr ? 'info' : undefined} />}
        </Fade>
        {dr && (
          <motion.g key="rw-app" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={late}>
            <ReadApp cx={REPS[2]} label="アプリ（読み書き）" tone="ok" />
          </motion.g>
        )}
      </motion.g>

      {/* 複製の札（非同期：少し遅れて届く）。真ん中の「非同期」の文字から離して動かす */}
      {now3 && (
        <g key="tokens-3">
          <Packet from={[P2.cx - 50, p2Bottom + 10]} to={[REPS[0] + 14, repTop - 8]} label="複製" w={40} delay={0.6} k={k} tone="info" />
          <Packet from={[P2.cx + 50, p2Bottom + 10]} to={[REPS[1] - 14, repTop - 8]} label="複製" w={40} delay={1.1} k={k} tone="info" />
        </g>
      )}
    </g>
  )
}

/** レプリカの下の、読み取りのアプリと矢印 */
function ReadApp({ cx, label, tone }: { cx: number; label: string; tone?: 'info' | 'ok' }) {
  return (
    <g>
      <line
        x1={cx}
        y1={RAPP_Y - 2}
        x2={cx}
        y2={REP_Y + RP_H + 4}
        stroke={tone ? C[tone] : C.line}
        strokeWidth={tone ? 2.5 : 1.8}
        markerEnd={`url(#${tone ? `arrow-${tone}` : 'arrow'})`}
      />
      <App x={cx - RAPP_W / 2} y={RAPP_Y} w={RAPP_W} h={RAPP_H} label={label} on={!!tone} />
    </g>
  )
}

export default function MultiAzVsReplica({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(4, step))
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="RDS のマルチ AZ 配置とリードレプリカ：マルチ AZ は別の AZ のスタンバイへ同期で複製し、障害のときは自動で切り替わる（スタンバイは読み取りに使えない）。リードレプリカは非同期で複製した読み取り専用のコピーで、読み取りを分散し、別のリージョンのものは災害のときに昇格できる"
      >
        <Band
          y={T}
          h={T_H}
          n={1}
          title={TOP_TITLE}
          purpose="目的：可用性"
          purposeW={104}
          state={s <= 2 ? 'now' : 'past'}
          scene={s === 1 ? { text: '障害のとき', tone: 'warn', w: 86 } : s === 2 ? { text: 'ふだんの状態', tone: 'info', w: 100 } : undefined}
          k={k}
        >
          <MultiAz step={s} k={k} />
        </Band>
        <Band y={B} h={B_H} n={2} title="リードレプリカ" purpose="目的：性能（読み取りの分散）" purposeW={200} state={s >= 3 ? 'now' : 'future'} k={k}>
          <Replica step={s} k={k} />
        </Band>
      </Svg>
    </div>
  )
}
