import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * Amazon CloudFront のキャッシュ（5コマ）。
 * 0 CloudFront なし：東京の利用者が米国の S3 から直接取る（遠い）→ 1 近くのエッジロケーションへ取りに行く
 * → 2 キャッシュミス：エッジがオリジンから取ってきて返し、保存する → 3 キャッシュヒット：エッジがすぐ返す
 * → 4 TTL が過ぎたら、オリジンから取り直す
 *
 * 上：左に利用者（東京）、中央にエッジロケーション（東京）、右に遠くのオリジン（Amazon S3・米国）。
 *     近い＝短い矢印、遠い＝長い矢印。「要求」「画像」の札が矢印の上を動く（遠いほど時間がかかる）。
 * 下：届くまでの時間の目安を横棒で並べる（コマごとに1本ずつ増え、前のコマと比べられる）
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560

// ---------------- 上の場面 ----------------
const BOX_Y = 78
const BOX_H = 84
const USER = { x: 16, w: 92 }
const EDGE = { x: 150, w: 150 }
const ORIGIN = { x: 430, w: 118 }
const Y_REQ = BOX_Y + 24 // 要求の矢印（右向き）
const Y_RES = BOX_Y + 60 // 画像の矢印（左向き）
const JP = { x: 6, y: 8, w: 306, h: 236 }
const US = { x: 418, y: 8, w: 136, h: 236 }
const GAP_X = (EDGE.x + EDGE.w + ORIGIN.x) / 2 // 遠い区間のまん中
const SHORT_X = (USER.x + USER.w + EDGE.x) / 2 // 近い区間のまん中
/** キャッシュの箱：エッジの箱の真下に、少し幅を広げて置く（TTL の残りの棒を長く取るため。日本の枠の内側に収める） */
const CACHE = { x: EDGE.x - 3, y: BOX_Y + BOX_H + 12, w: EDGE.w + 6, h: 56 }
const BADGE_Y = BOX_Y - 32

// 札（要求・画像）の止まる場所：箱のふちの少し外
const TW = 44
const TH = 22
const AT = {
  userR: USER.x + USER.w + TW / 2 - 4,
  edgeL: EDGE.x - TW / 2 + 4,
  edgeR: EDGE.x + EDGE.w + TW / 2 - 4,
  originL: ORIGIN.x - TW / 2 + 4,
}

// 札が動く秒数：近い区間は短く、遠い区間は長く（約 3 倍）。
// StepPlayer の 1 コマは等速で 3 秒・×2 で 1.5 秒。いちばん長いコマ（ミス・TTL 切れ）でも
// 札の移動が約 1.33 秒、最後の文字の出終わりが約 1.48 秒で、×2 でも最後の状態（届いた・保存した・横棒）まで出し切り、
// 等速なら最後の状態が 1.5 秒ほど見える
const SHORT = 0.16
const LONG = 0.46
const DIRECT = SHORT + LONG
const PAUSE = 0.03
/** 文字・横棒の判定がふわっと出る秒数 */
const FADE = 0.15

// ---------------- 下の横棒 ----------------
const BARS_TOP = JP.y + JP.h + 26
const BAR_X = 184
const BAR_MAX = 300
const ROW_H = 34
const H = BARS_TOP + 26 + ROW_H * 4 + 4

/** 届くまでの時間の目安（近い区間の往復＝1 として、遠い区間は約 3 倍） */
const UNIT = BAR_MAX / 8.2
const ROWS: { label: string; len: number; verdict: string; tone: Tone; step: number }[] = [
  { label: 'CloudFront なし', len: 8 * UNIT, verdict: '遅い', tone: 'warn', step: 0 },
  { label: '初回（ミス）', len: 8.2 * UNIT, verdict: '遅い', tone: 'warn', step: 2 },
  { label: '2回目以降（ヒット）', len: 2 * UNIT, verdict: '速い', tone: 'ok', step: 3 },
  { label: 'TTL が切れたあと', len: 8.2 * UNIT, verdict: '遅い', tone: 'amber', step: 4 },
]

/** コマごとの札の動き（開始秒・道順・文字）と、全体の長さ */
interface Hop {
  from: number
  to: number
  y: number
  start: number
  dur: number
  label: string
  tone: Tone
}
function plan(step: number): { hops: Hop[]; total: number; badgeAt: number; storeAt: number } {
  const req = (from: number, to: number, start: number, dur: number): Hop => ({ from, to, y: Y_REQ, start, dur, label: '要求', tone: 'info' })
  const res = (from: number, to: number, start: number, dur: number): Hop => ({ from, to, y: Y_RES, start, dur, label: '画像', tone: 'accent' })
  if (step === 0) {
    const r = req(AT.userR, AT.originL, 0, DIRECT)
    const s = res(AT.originL, AT.userR, DIRECT + PAUSE, DIRECT)
    return { hops: [r, s], total: s.start + s.dur, badgeAt: 0, storeAt: 0 }
  }
  if (step === 1) {
    return { hops: [req(AT.userR, AT.edgeL, 0, SHORT)], total: SHORT, badgeAt: SHORT, storeAt: 0 }
  }
  if (step === 3) {
    const a = req(AT.userR, AT.edgeL, 0, SHORT)
    const b = res(AT.edgeL, AT.userR, SHORT + PAUSE, SHORT)
    return { hops: [a, b], total: b.start + b.dur, badgeAt: SHORT, storeAt: 0 }
  }
  // 2（ミス）と 4（TTL 切れ）：オリジンまで取りに行く
  const a = req(AT.userR, AT.edgeL, 0, SHORT)
  const b = req(AT.edgeR, AT.originL, SHORT + PAUSE, LONG)
  const c = res(AT.originL, AT.edgeR, b.start + LONG + PAUSE, LONG)
  const d = res(AT.edgeL, AT.userR, c.start + LONG + PAUSE, SHORT)
  return { hops: [a, b, c, d], total: d.start + d.dur, badgeAt: SHORT, storeAt: c.start + LONG }
}

/** 矢印の上を動く札。着いたら箱の中に入って消える（動きを減らす設定では描かない） */
function Packet({ hop, reduced }: { hop: Hop; reduced: boolean }) {
  if (reduced) return null
  const t = { duration: hop.dur, delay: hop.start, ease: 'linear' as const }
  return (
    <motion.g
      initial={{ x: hop.from - TW / 2, y: hop.y - TH / 2, opacity: 0 }}
      animate={{ x: hop.to - TW / 2, y: hop.y - TH / 2, opacity: [0, 1, 1, 0] }}
      transition={{ x: t, y: t, opacity: { duration: hop.dur + 0.1, delay: hop.start, times: [0, 0.12, 0.9, 1] } }}
    >
      <rect width={TW} height={TH} rx={5} fill={C[hop.tone]} />
      <text x={TW / 2} y={TH / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.bg}>
        {hop.label}
      </text>
    </motion.g>
  )
}

/** 決まった秒数のあとに出す */
function After({ at, k, children }: { at: number; k: number; children: ReactNode }) {
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: FADE * k, delay: at * k }}>
      {children}
    </motion.g>
  )
}

/** 決まった秒数のあいだだけ出す（ミスのコマの「空っぽ」など、途中で入れ替わる表示） */
function Until({ at, k, children }: { at: number; k: number; children: ReactNode }) {
  if (k === 0) return null
  return (
    <motion.g initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: FADE, delay: at }}>
      {children}
    </motion.g>
  )
}

/** 横向きの矢印（線＋矢じり）。右向き・左向きどちらも。head={false} で矢じりのない線（通っていない道） */
function Arrow({ x1, x2, y, tone, dashed = false, dim = false, head = true }: { x1: number; x2: number; y: number; tone: Tone | 'line'; dashed?: boolean; dim?: boolean; head?: boolean }) {
  const color = tone === 'line' ? C.line : C[tone]
  const marker = tone === 'line' || tone === 'amber' ? 'arrow' : `arrow-${tone}`
  return (
    <line
      x1={x1}
      y1={y}
      x2={x2}
      y2={y}
      stroke={color}
      strokeWidth={dim ? 1.8 : 3}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd={head ? `url(#${marker})` : undefined}
      opacity={dim ? 0.7 : 1}
    />
  )
}

function Pill({ cx, y, w, tone, children }: { cx: number; y: number; w: number; tone: Tone; children: ReactNode }) {
  return (
    <g>
      <rect x={cx - w / 2} y={y} width={w} height={26} rx={13} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={2} />
      <Label x={cx} y={y + 18} size={15} weight={700}>
        {children}
      </Label>
    </g>
  )
}

/** 人の形（頭と肩） */
function Person({ cx, y, color }: { cx: number; y: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2}>
      <circle cx={cx} cy={y} r={7} />
      <path d={`M${cx - 12} ${y + 22}a12 11 0 0 1 24 0`} />
    </g>
  )
}

/** バケツの形（S3 のバケットのたとえ。公式アイコンではない簡単な形） */
function Bucket({ cx, y, color }: { cx: number; y: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2}>
      <ellipse cx={cx} cy={y} rx={13} ry={4} />
      <path d={`M${cx - 13} ${y}L${cx - 9} ${y + 20}a9 3 0 0 0 18 0L${cx + 13} ${y}`} />
    </g>
  )
}

/** TTL の残りの棒の左端（キャッシュの箱の左からの距離。「TTL の残り」の文字の右） */
const TTL_X = 84

/** エッジのキャッシュ（中身と TTL〈保存期間〉の残り） */
function Cache({ state, ttl, tone, active }: { state: string; ttl: number | null; tone: Tone | 'line'; active: boolean }) {
  const stroke = tone === 'line' ? C.line : C[tone]
  return (
    <g>
      <rect x={CACHE.x} y={CACHE.y} width={CACHE.w} height={CACHE.h} rx={8} fill={active && tone !== 'line' ? C[`${tone}Soft` as const] : C.panel} stroke={stroke} strokeWidth={active ? 2 : 1.5} strokeDasharray={ttl === null ? '5 4' : undefined} />
      <Label x={CACHE.x + CACHE.w / 2} y={CACHE.y + 22} size={14} weight={700}>
        {state}
      </Label>
      {ttl !== null && (
        <g>
          <Label x={CACHE.x + 10} y={CACHE.y + 46} size={13} anchor="start" color={C.fg}>
            TTL の残り
          </Label>
          <rect x={CACHE.x + TTL_X} y={CACHE.y + 37} width={CACHE.w - TTL_X - 10} height={10} rx={5} fill="none" stroke={C.line} strokeWidth={1.2} />
          {ttl > 0 && <rect x={CACHE.x + TTL_X} y={CACHE.y + 37} width={(CACHE.w - TTL_X - 10) * ttl} height={10} rx={5} fill={C.ok} />}
        </g>
      )}
    </g>
  )
}

function Scene({ step, k, reduced }: { step: number; k: number; reduced: boolean }) {
  const p = plan(step)
  const edgeOn = step >= 1
  const viaOrigin = step === 2 || step === 4
  const hit = step === 3
  // 届いたことを示す文字を出す秒数
  const doneAt = p.total
  return (
    <g>
      {/* 日本・米国の枠 */}
      <rect x={JP.x} y={JP.y} width={JP.w} height={JP.h} rx={12} fill="none" stroke={C.line} strokeDasharray="6 5" />
      <Label x={JP.x + 12} y={JP.y + 22} size={15} weight={700} anchor="start">
        日本（東京）
      </Label>
      <rect x={US.x} y={US.y} width={US.w} height={US.h} rx={12} fill="none" stroke={C.line} strokeDasharray="6 5" />
      <Label x={US.x + 12} y={US.y + 22} size={15} weight={700} anchor="start">
        米国
      </Label>

      {/* 遠い区間（海をこえる） */}
      <Label x={GAP_X} y={BADGE_Y} size={16} weight={700} color={C.warn}>
        遠い
      </Label>
      <Label x={GAP_X} y={BADGE_Y + 18} size={13} color={C.muted}>
        （海をこえる）
      </Label>
      {[0, 1].map((i) => (
        <path
          key={i}
          d={`M${JP.x + JP.w + 8} ${CACHE.y + 22 + i * 12}q8 -6 16 0t16 0t16 0t16 0t16 0t16 0`}
          fill="none"
          stroke={C.info}
          strokeOpacity={0.5}
          strokeWidth={1.5}
        />
      ))}
      <Label x={GAP_X} y={CACHE.y + 57} size={13} color={C.muted}>
        太平洋
      </Label>

      {/* 矢印 */}
      {step === 0 && (
        <g>
          <Arrow x1={USER.x + USER.w + 2} x2={ORIGIN.x - 3} y={Y_REQ} tone="info" />
          <Arrow x1={ORIGIN.x - 2} x2={USER.x + USER.w + 3} y={Y_RES} tone="accent" />
          <Label x={GAP_X} y={Y_REQ - 15} size={13} weight={700} color={C.info}>
            要求
          </Label>
          <Label x={GAP_X} y={Y_RES + 26} size={13} weight={700} color={C.accent}>
            画像
          </Label>
          <Label x={EDGE.x + EDGE.w / 2} y={Y_RES + 26} size={13} color={C.muted}>
            CloudFront を使わない
          </Label>
        </g>
      )}
      {step >= 1 && (
        <g>
          <Arrow x1={USER.x + USER.w + 2} x2={EDGE.x - 3} y={Y_REQ} tone="info" />
          <Label x={SHORT_X} y={Y_REQ - 15} size={13} weight={700} color={C.info}>
            要求
          </Label>
        </g>
      )}
      {(step >= 2) && (
        <g>
          <Arrow x1={EDGE.x - 2} x2={USER.x + USER.w + 3} y={Y_RES} tone="accent" />
          <Label x={SHORT_X} y={Y_RES + 26} size={13} weight={700} color={C.accent}>
            画像
          </Label>
        </g>
      )}
      {viaOrigin && (
        <g>
          <Arrow x1={EDGE.x + EDGE.w + 2} x2={ORIGIN.x - 3} y={Y_REQ} tone="info" />
          <Arrow x1={ORIGIN.x - 2} x2={EDGE.x + EDGE.w + 3} y={Y_RES} tone="accent" />
          <Label x={GAP_X} y={Y_REQ - 15} size={13} weight={700} color={C.info}>
            {step === 4 ? '取り直す' : '取りに行く'}
          </Label>
          <Label x={GAP_X} y={Y_RES + 26} size={13} weight={700} color={C.accent}>
            画像
          </Label>
        </g>
      )}
      {hit && (
        <g>
          {/* 通らない道：矢じりのない薄い点線 */}
          <Arrow x1={EDGE.x + EDGE.w + 2} x2={ORIGIN.x - 2} y={Y_REQ} tone="line" dashed dim head={false} />
          <Arrow x1={ORIGIN.x - 2} x2={EDGE.x + EDGE.w + 2} y={Y_RES} tone="line" dashed dim head={false} />
          <Label x={GAP_X} y={(Y_REQ + Y_RES) / 2 + 5} size={14} weight={700} color={C.ok}>
            通信なし
          </Label>
        </g>
      )}

      {/* 利用者 */}
      <rect x={USER.x} y={BOX_Y} width={USER.w} height={BOX_H} rx={10} fill={C.amberSoft} stroke={C.amber} strokeWidth={step === 0 ? 3 : 2} />
      <Person cx={USER.x + USER.w / 2} y={BOX_Y + 18} color={C.amber} />
      <Label x={USER.x + USER.w / 2} y={BOX_Y + 60} size={17} weight={700}>
        利用者
      </Label>
      <Label x={USER.x + USER.w / 2} y={BOX_Y + 77} size={13} color={C.muted}>
        東京
      </Label>

      {/* エッジロケーション（コマ1から） */}
      {edgeOn && (
        <motion.g initial={step === 1 ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
          <rect x={EDGE.x} y={BOX_Y} width={EDGE.w} height={BOX_H} rx={10} fill={C.infoSoft} stroke={C.info} strokeWidth={3} />
          <Label x={EDGE.x + EDGE.w / 2} y={BOX_Y + 23} size={13} color={C.muted}>
            Amazon CloudFront
          </Label>
          <Label x={EDGE.x + EDGE.w / 2} y={BOX_Y + 48} size={15} weight={700}>
            エッジロケーション
          </Label>
          <Label x={EDGE.x + EDGE.w / 2} y={BOX_Y + 69} size={13} color={C.muted}>
            東京（近く）
          </Label>
        </motion.g>
      )}

      {/* オリジン */}
      <motion.g initial={false} animate={{ opacity: hit ? 0.45 : 1 }} transition={{ duration: 0.3 * k }}>
        <rect x={ORIGIN.x} y={BOX_Y} width={ORIGIN.w} height={BOX_H} rx={10} fill={C.okSoft} stroke={C.ok} strokeWidth={step === 0 || viaOrigin ? 3 : 2} />
        <Bucket cx={ORIGIN.x + 22} y={BOX_Y + 14} color={C.ok} />
        <Label x={ORIGIN.x + 72} y={BOX_Y + 28} size={16} weight={700}>
          オリジン
        </Label>
        <Label x={ORIGIN.x + ORIGIN.w / 2} y={BOX_Y + 55} size={14} weight={700}>
          Amazon S3
        </Label>
        <Label x={ORIGIN.x + ORIGIN.w / 2} y={BOX_Y + 74} size={13} color={C.muted}>
          米国のリージョン
        </Label>
      </motion.g>

      {/* キャッシュ（エッジの中の保存場所） */}
      {step === 1 && <Cache state="キャッシュ：空っぽ" ttl={null} tone="line" active={false} />}
      {step === 2 && (
        <g key="miss">
          <Until at={p.storeAt} k={k}>
            <Cache state="キャッシュ：空っぽ" ttl={null} tone="line" active={false} />
          </Until>
          <After at={p.storeAt} k={k}>
            <Cache state="画像を保存した" ttl={1} tone="ok" active />
          </After>
        </g>
      )}
      {step === 3 && <Cache state="保存済みの画像" ttl={0.6} tone="ok" active />}
      {step === 4 && (
        <g key="ttl">
          <Until at={p.storeAt} k={k}>
            <Cache state="期限切れの画像" ttl={0} tone="amber" active />
          </Until>
          <After at={p.storeAt} k={k}>
            <Cache state="最新の画像を保存" ttl={1} tone="ok" active />
          </After>
        </g>
      )}

      {/* エッジの上の札：ミス・ヒット・TTL 切れ */}
      <g key={`badge-${step}`}>
        {step === 1 && (
          <After at={p.badgeAt} k={k}>
            <Pill cx={EDGE.x + EDGE.w / 2} y={BADGE_Y} w={136} tone="info">
              近くに取りに行く
            </Pill>
          </After>
        )}
        {step === 2 && (
          <After at={p.badgeAt} k={k}>
            <Pill cx={EDGE.x + EDGE.w / 2} y={BADGE_Y} w={136} tone="warn">
              × キャッシュミス
            </Pill>
          </After>
        )}
        {step === 3 && (
          <After at={p.badgeAt} k={k}>
            <Pill cx={EDGE.x + EDGE.w / 2} y={BADGE_Y} w={146} tone="ok">
              ✓ キャッシュヒット
            </Pill>
          </After>
        )}
        {step === 4 && (
          <After at={0} k={k}>
            <Pill cx={EDGE.x + EDGE.w / 2} y={BADGE_Y} w={136} tone="amber">
              TTL が切れた
            </Pill>
          </After>
        )}
      </g>

      {/* 利用者に画像が届いた */}
      {step !== 1 && (
        <g key={`done-${step}`}>
          <After at={doneAt} k={k}>
            <Label x={USER.x + USER.w / 2} y={CACHE.y + 22} size={14} weight={700} color={C.accent}>
              ✓ 届いた
            </Label>
          </After>
        </g>
      )}

      {/* 動く札 */}
      <g key={`hops-${step}`}>
        {p.hops.map((h, i) => (
          <Packet key={i} hop={h} reduced={reduced} />
        ))}
      </g>
    </g>
  )
}

function TimeBars({ step, k }: { step: number; k: number }) {
  const total = plan(step).total
  return (
    <g>
      <Label x={14} y={BARS_TOP} size={15} weight={700} anchor="start">
        届くまでの時間（目安）
      </Label>
      <Label x={W - 12} y={BARS_TOP} size={13} anchor="end" color={C.muted}>
        遠い区間を通るほど長い
      </Label>
      {ROWS.map((r, i) => {
        const y = BARS_TOP + 26 + i * ROW_H
        // まだ出していない行も、薄い見出しと空の溝だけ先に出しておく（これから比べることが分かるように）
        if (step < r.step)
          return (
            <g key={r.label} opacity={0.6}>
              <Label x={16} y={y + 13} size={14} anchor="start" color={C.muted}>
                {r.label}
              </Label>
              <rect x={BAR_X} y={y} width={BAR_MAX} height={16} rx={4} fill={C.panel} stroke={C.line} strokeWidth={1} strokeDasharray="4 4" />
            </g>
          )
        const current = step === r.step
        return (
          <g key={r.label}>
            <Label x={16} y={y + 13} size={14} weight={current ? 700 : 400} anchor="start" color={current ? C.fg : C.muted}>
              {r.label}
            </Label>
            <rect x={BAR_X} y={y} width={BAR_MAX} height={16} rx={4} fill={C.panel} />
            <motion.rect
              key={`bar-${step}`}
              x={BAR_X}
              y={y}
              height={16}
              rx={4}
              fill={C[r.tone]}
              fillOpacity={current ? 1 : 0.55}
              initial={{ width: current && k ? 0 : r.len }}
              animate={{ width: r.len }}
              transition={{ duration: current ? total * k : 0, ease: 'linear' }}
            />
            <motion.g key={`v-${step}`} initial={{ opacity: current && k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: FADE * k, delay: current ? total * k : 0 }}>
              {/* 長い棒の判定は溝の右の外にそろえる（溝の端に文字がくっつかないように） */}
              <Label x={BAR_X + (r.len > BAR_MAX * 0.9 ? BAR_MAX : r.len) + 8} y={y + 13} size={14} weight={700} anchor="start" color={current ? C[r.tone] : C.muted}>
                {r.verdict}
              </Label>
            </motion.g>
          </g>
        )
      })}
    </g>
  )
}

export default function CloudFrontCache({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(4, step))
  return (
    <Svg
      w={W}
      h={H}
      minWidth={0}
      title="Amazon CloudFront：東京の利用者は近くのエッジロケーションから画像を受け取る。初回はエッジが米国のオリジン（Amazon S3）から取ってきて保存し（キャッシュミス）、2回目以降はエッジからすぐ返す（キャッシュヒット）。TTL が過ぎたら取り直す"
    >
      <Scene step={s} k={k} reduced={reduced} />
      <TimeBars step={s} k={k} />
    </Svg>
  )
}
