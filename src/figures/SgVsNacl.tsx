import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * セキュリティグループとネットワーク ACL のちがい（5コマ）。
 * 0 ネットワーク ACL＝サブネットの出入口、セキュリティグループ＝EC2（ENI）ごとの囲い
 * → 1 SG はステートフル（要求を許可すれば、返事は自動で通る）
 * → 2 ネットワーク ACL はステートレス（返事も、出ていく規則 1024-65535 で許可が要る）
 * → 3 SG は許可だけ。ネットワーク ACL は許可と拒否を書け、番号の小さい順に当てはめる
 * → 4 特定の IP アドレス（203.0.113.9）からの攻撃は、ネットワーク ACL の拒否の規則（#90）で止める
 *
 * 上から「利用者・攻撃者 → ネットワーク ACL の門（サブネットの上の壁）→ サブネットの中の EC2（セキュリティグループの点線の囲い）」
 * と縦に積み、下に規則の表を2つ（SG：許可だけ／ネットワーク ACL：番号・許可・拒否）並べる。
 * 要求は左の線を下へ、応答は右の線を上へ動く札で示し、門と囲いを通るたびに「✓ 許可」「✕ 拒否」の文字を出す。
 * 札は門・箱より先に描くので、門をくぐり、箱に入って見えなくなる
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
interface Pt {
  x: number
  y: number
}

const W = 560

// ---------------- 上：利用者・攻撃者 ----------------
const CLIENT = { x: 80, y: 10, w: 170, h: 48 }
const ATTACKER = { x: 330, y: 10, w: 160, h: 48 }
/** 要求（下り）・応答（上り）・攻撃の線の x */
const REQ_X = 140
const RES_X = 200
const ATK_X = 410

// ---------------- サブネットとネットワーク ACL の門 ----------------
const SUB = { x: 12, y: 116, w: W - 24, h: 220 }
/** 門の箱（2 行の字の上下に 5 ほどの余白が残る高さ） */
const GATE = { x: 60, y: 94, w: 460, h: 44 }
const GATE_LABEL_X = (RES_X + ATK_X) / 2 + 2
/** 門のすぐ下・囲いのすぐ上の文字の高さ */
const NACL_NOTE_Y = 156
const SG_NOTE_Y = 177
/** 線の横の文字の端（札の幅 44 より外に置き、通りすぎる札と重ならないように。右の注記はサブネットの右の辺から 4 以上離れるよう 26） */
const NOTE_L = REQ_X - 28
const NOTE_R = RES_X + 26

// ---------------- EC2 とセキュリティグループの囲い ----------------
const EC2_W = 124
const EC2_H = 48
const EC2_Y = 210
const EC2_A = { x: REQ_X - 32, label: 'EC2 A', sub: 'Web サーバー', ring: '（EC2 A 用）' }
const EC2_B = { x: 350, label: 'EC2 B', sub: '別のサーバー', ring: '（EC2 B 用）' }
const RING_PAD_X = 12
const RING_TOP = 186
const RING_BOTTOM = 306

// ---------------- 規則の表 ----------------
const TBL_X = 12
const TBL_W = W - 24
const ROW_H = 22
const SG_TITLE_Y = SUB.y + SUB.h + 24
const SG_TBL_Y = SG_TITLE_Y + 8
const NACL_TITLE_Y = SG_TBL_Y + ROW_H * 3 + 24
const NACL_TBL_Y = NACL_TITLE_Y + 8
const H = NACL_TBL_Y + ROW_H * 6 + 8

/** 1 列目は「アウトバウンド」（13・7 文字）と右の区切り線のあいだを 6 以上あける幅 */
const SG_COLS = [108, 168, 152, 108]
const NACL_COLS = [108, 52, 116, 152, 108]
/** 表の見出し（太字 14）と、その右に続ける補足の x（見出しの幅を見積もって 10 あける） */
const SG_TITLE = 'セキュリティグループの規則'
const NACL_TITLE = 'ネットワーク ACL の規則'
const SG_SUB_X = TBL_X + textWidth(SG_TITLE, 14, true) + 10
const NACL_SUB_X = TBL_X + textWidth(NACL_TITLE, 14, true) + 10

interface NaclRow {
  id: string
  dir: string
  no: string
  port: string
  addr: string
  allow: boolean
  /** このコマから表に出る */
  from?: number
}
const NACL_ROWS: NaclRow[] = [
  { id: 'in90', dir: 'インバウンド', no: '90', port: 'すべて', addr: '203.0.113.9/32', allow: false, from: 3 },
  { id: 'in100', dir: 'インバウンド', no: '100', port: 'HTTPS（443）', addr: '0.0.0.0/0', allow: true },
  { id: 'inAll', dir: 'インバウンド', no: '*', port: 'すべて', addr: '0.0.0.0/0', allow: false },
  { id: 'out100', dir: 'アウトバウンド', no: '100', port: '1024-65535', addr: '0.0.0.0/0', allow: true },
  { id: 'outAll', dir: 'アウトバウンド', no: '*', port: 'すべて', addr: '0.0.0.0/0', allow: false },
]

// ---------------- 札の道順 ----------------
const PATH_REQ: Pt[] = [
  { x: REQ_X, y: CLIENT.y + CLIENT.h / 2 },
  { x: REQ_X, y: EC2_Y + EC2_H / 2 },
]
const PATH_RES: Pt[] = [
  { x: RES_X, y: EC2_Y + EC2_H / 2 },
  { x: RES_X, y: CLIENT.y + CLIENT.h / 2 },
]
/** 攻撃の札が止まる高さ（門の直前。札が線の矢印の先の根元を隠し、先だけが札の下から門を指す） */
const ATK_STOP_Y = GATE.y - 16
const PATH_ATK: Pt[] = [
  { x: ATK_X, y: ATTACKER.y + ATTACKER.h / 2 },
  { x: ATK_X, y: ATK_STOP_Y },
]

const SPEED = 200 // px/秒（門・囲いを通る瞬間が見えるよう、ゆっくり）
const TOKEN_H = 22

const lenOf = (p: Pt[]) => Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y)
const durOf = (p: Pt[]) => lenOf(p) / SPEED
/** 線の上の y に札が着くまでの秒数（縦の線だけ） */
const at = (p: Pt[], y: number) => Math.abs(y - p[0].y) / SPEED

/** 動く札。stop：止められた札（最後の位置に残し、動きを減らす設定でも出す） */
function Packet({ path, label, tone, delay = 0, k, w = 44, stop = false }: { path: Pt[]; label: string; tone: Tone; delay?: number; k: number; w?: number; stop?: boolean }) {
  const [a, b] = path
  const body = (
    <>
      <rect width={w} height={TOKEN_H} rx={5} fill={C[tone]} />
      <text x={w / 2} y={TOKEN_H / 2 + 4.75} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.bg}>
        {label}
      </text>
    </>
  )
  if (!k) return stop ? <g transform={`translate(${b.x - w / 2} ${b.y - TOKEN_H / 2})`}>{body}</g> : null
  const duration = durOf(path)
  const fade = stop ? { opacity: 1, t: { duration: 0.01, delay } } : { opacity: [0, 1, 1, 0], t: { duration, delay, times: [0, 0.01, 0.97, 1] } }
  return (
    <motion.g
      initial={{ x: a.x - w / 2, y: a.y - TOKEN_H / 2, opacity: 0 }}
      animate={{ x: b.x - w / 2, y: b.y - TOKEN_H / 2, opacity: fade.opacity }}
      transition={{ x: { duration, delay, ease: 'linear' }, y: { duration, delay, ease: 'linear' }, opacity: fade.t }}
    >
      {body}
    </motion.g>
  )
}

/** 札が通ったあとに出す文字など */
function Appear({ t = 0, k, children }: { t?: number; k: number; children: ReactNode }) {
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 * k, delay: t * k }}>
      {children}
    </motion.g>
  )
}

/** 縦の線（矢印つき） */
function Lane({ x, y1, y2, on, tone }: { x: number; y1: number; y2: number; on: boolean; tone: 'info' | 'ok' | 'warn' }) {
  return <line x1={x} y1={y1} x2={x} y2={y2} stroke={on ? C[tone] : C.line} strokeWidth={on ? 3 : 1.8} markerEnd={`url(#${on ? `arrow-${tone}` : 'arrow'})`} />
}

/** 人（利用者・攻撃者）の箱 */
function Person({ box, label, sub, on, tone }: { box: typeof CLIENT; label: string; sub: string; on: boolean; tone: Tone }) {
  return (
    <g>
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx={10} fill={on ? C[`${tone}Soft` as const] : C.panel} stroke={on ? C[tone] : C.line} strokeWidth={on ? 2.5 : 1.6} />
      <Label x={box.x + box.w / 2} y={box.y + 21} size={14} weight={700}>
        {label}
      </Label>
      <Label x={box.x + box.w / 2} y={box.y + 38} size={12.5} mono color={C.fg}>
        {sub}
      </Label>
    </g>
  )
}

/** EC2 とセキュリティグループの囲い */
function Ec2({ e, on, ringOn }: { e: typeof EC2_A; on: boolean; ringOn: boolean }) {
  const rx = e.x - RING_PAD_X
  const rw = EC2_W + RING_PAD_X * 2
  const cx = e.x + EC2_W / 2
  return (
    <g>
      <rect x={rx} y={RING_TOP} width={rw} height={RING_BOTTOM - RING_TOP} rx={14} fill="none" stroke={C.amber} strokeWidth={ringOn ? 3 : 1.8} strokeDasharray="7 5" />
      <rect x={e.x} y={EC2_Y} width={EC2_W} height={EC2_H} rx={8} fill={on ? C.accentSoft : C.bg} stroke={on ? C.accent : C.line} strokeWidth={on ? 2.5 : 1.6} />
      <Label x={cx} y={EC2_Y + 21} size={14} weight={700}>
        {e.label}
      </Label>
      <Label x={cx} y={EC2_Y + 38} size={12} color={C.muted}>
        {e.sub}
      </Label>
      <Label x={cx} y={RING_BOTTOM - 24} size={13} weight={700} color={ringOn ? C.amber : C.fg}>
        セキュリティグループ
      </Label>
      <Label x={cx} y={RING_BOTTOM - 8} size={12} color={C.muted}>
        {e.ring}
      </Label>
    </g>
  )
}

/** 表の枠・見出し・縦の区切り（colRows：縦の区切りを引く行数〈見出しを含む〉。省くと全部の行） */
function Grid({ y, cols, rows, head, on, colRows }: { y: number; cols: number[]; rows: number; head: string[]; on: boolean; colRows?: number }) {
  const xs = colXs(cols)
  const h = ROW_H * (rows + 1)
  const colH = ROW_H * (colRows ?? rows + 1)
  return (
    <g>
      <motion.rect x={TBL_X} y={y} width={TBL_W} rx={6} fill={C.bg} stroke={on ? C.accent : C.line} initial={false} animate={{ height: h, strokeWidth: on ? 2.2 : 1.2 }} transition={{ duration: 0.3 }} />
      <rect x={TBL_X + 1} y={y + 1} width={TBL_W - 2} height={ROW_H - 1} rx={5} fill={C.panel} />
      {xs.slice(1).map((x) => (
        <motion.line key={x} x1={x} x2={x} y1={y} initial={false} animate={{ y2: y + colH }} transition={{ duration: 0.3 }} stroke={C.line} strokeWidth={1} />
      ))}
      {head.map((t, i) => (
        <Label key={t} x={xs[i] + 8} y={y + 15.5} size={12} weight={700} anchor="start" color={C.muted}>
          {t}
        </Label>
      ))}
    </g>
  )
}

function colXs(cols: number[]) {
  return cols.map((_, i) => TBL_X + cols.slice(0, i).reduce((a, b) => a + b, 0))
}

/** 判定の文字（色だけでなく「許可」「拒否」の文字で） */
function Verdict({ x, y, allow, bold = false }: { x: number; y: number; allow: boolean; bold?: boolean }) {
  return (
    <Label x={x} y={y} size={13} anchor="start" weight={bold ? 700 : 600} color={allow ? C.ok : C.warn}>
      {allow ? '✓ 許可' : '✕ 拒否'}
    </Label>
  )
}

/** セキュリティグループの規則の表 */
function SgTable({ step, k }: { step: number; k: number }) {
  const on = step === 1 || step === 3
  const xs = colXs(SG_COLS)
  const r1 = SG_TBL_Y + ROW_H
  const r2 = SG_TBL_Y + ROW_H * 2
  const dim = step === 2 ? 0.45 : 1
  return (
    <motion.g initial={false} animate={{ opacity: dim }} transition={{ duration: 0.3 * k }}>
      <Label x={TBL_X} y={SG_TITLE_Y} size={14} weight={700} anchor="start" color={on ? C.accent : C.fg}>
        {SG_TITLE}
      </Label>
      <Label x={SG_SUB_X} y={SG_TITLE_Y} size={13} weight={700} anchor="start" color={step === 3 || step === 4 ? C.warn : C.muted}>
        許可だけ（拒否は書けない）・ステートフル
      </Label>
      {/* 縦の区切りは見出しと 1 行目だけ（2 行目は区切りをまたいで 1 つのセルに書く） */}
      <Grid y={SG_TBL_Y} cols={SG_COLS} rows={2} colRows={2} head={['方向', 'ポート', '送信元・宛先', '判定']} on={on} />
      {step === 1 && (
        <>
          <rect x={TBL_X + 1} y={r1} width={TBL_W - 2} height={ROW_H} fill={C.okSoft} />
          <rect x={TBL_X + 1} y={r2} width={TBL_W - 2} height={ROW_H - 1} rx={5} fill={C.okSoft} />
        </>
      )}
      {/* 区切り線（塗りの上に描き直す） */}
      {xs.slice(1).map((x) => (
        <line key={x} x1={x} x2={x} y1={r1} y2={r1 + ROW_H} stroke={C.line} strokeWidth={1} />
      ))}
      <line x1={TBL_X} x2={TBL_X + TBL_W} y1={r1} y2={r1} stroke={C.line} strokeWidth={1} />
      <line x1={TBL_X} x2={TBL_X + TBL_W} y1={r2} y2={r2} stroke={C.line} strokeWidth={1} />
      <Label x={xs[0] + 8} y={r1 + 16} size={13} anchor="start">
        インバウンド
      </Label>
      <Label x={xs[1] + 8} y={r1 + 16} size={13} anchor="start">
        HTTPS（443）
      </Label>
      <Label x={xs[2] + 8} y={r1 + 16} size={13} anchor="start">
        0.0.0.0/0
      </Label>
      <Verdict x={xs[3] + 8} y={r1 + 16} allow bold={step === 1} />
      {/* アウトバウンド：返事のための規則はいらない（区切りをまたいで1つのセルに書く。2 行目は 1 列目の右だけ区切る） */}
      <line x1={xs[1]} x2={xs[1]} y1={r2} y2={r2 + ROW_H} stroke={C.line} strokeWidth={1} />
      <Label x={xs[0] + 8} y={r2 + 16} size={13} anchor="start">
        アウトバウンド
      </Label>
      <Label x={xs[1] + 8} y={r2 + 16} size={13} anchor="start" weight={step === 1 ? 700 : 400} color={step === 1 ? C.ok : C.fg}>
        返事のための規則はいらない（許可した要求の返事は自動で通る）
      </Label>
    </motion.g>
  )
}

/** ネットワーク ACL の規則の表（#90 はコマ3から足す。番号の小さい順に当てはめる） */
function NaclTable({ step, k }: { step: number; k: number }) {
  const on = step >= 2
  const xs = colXs(NACL_COLS)
  const rows = NACL_ROWS.filter((r) => r.from === undefined || step >= r.from)
  const dim = step === 1 ? 0.45 : 1
  // コマ3：#90（当てはまらない）→ #100（当てはまる）の順に色を付ける。コマ2：#100 の2行。コマ4：#90
  const t90 = at(PATH_REQ, GATE.y + GATE.h) + 0.1
  const fill = (id: string): { color: string; delay: number } | null => {
    if (step === 2 && (id === 'in100' || id === 'out100')) return { color: C.okSoft, delay: id === 'in100' ? 0 : durOf(PATH_REQ) + 0.2 }
    if (step === 3 && id === 'in90') return { color: C.line, delay: t90 }
    if (step === 3 && id === 'in100') return { color: C.okSoft, delay: t90 + 0.7 }
    if (step === 4 && id === 'in90') return { color: C.warnSoft, delay: durOf(PATH_ATK) }
    return null
  }
  return (
    <motion.g initial={false} animate={{ opacity: dim }} transition={{ duration: 0.3 * k }}>
      <Label x={TBL_X} y={NACL_TITLE_Y} size={14} weight={700} anchor="start" color={on ? C.accent : C.fg}>
        {NACL_TITLE}
      </Label>
      <Label x={NACL_SUB_X} y={NACL_TITLE_Y} size={13} weight={700} anchor="start" color={step >= 3 ? C.info : C.muted}>
        許可と拒否・番号の小さい順・ステートレス
      </Label>
      <Grid y={NACL_TBL_Y} cols={NACL_COLS} rows={rows.length} head={['方向', '番号', 'ポート', '送信元・宛先', '判定']} on={on} />
      {rows.map((r, i) => {
        const y = NACL_TBL_Y + ROW_H * (i + 1)
        const f = fill(r.id)
        const isNew = r.from !== undefined && step === r.from
        // コマ3の #90：当てはまらずに飛ばす行（灰色にして文字もうすく）
        const skipped = step === 3 && r.id === 'in90'
        const tc = skipped ? C.muted : C.fg
        return (
          <motion.g key={r.id} initial={isNew && k ? { opacity: 0, y: -6 } : false} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 * k }}>
            <motion.g initial={false} animate={{ y: y - NACL_TBL_Y }} transition={{ duration: 0.3 * k }}>
              {f && (
                <motion.rect
                  key={`${step}-${r.id}`}
                  x={TBL_X + 1}
                  y={NACL_TBL_Y}
                  width={TBL_W - 2}
                  height={ROW_H}
                  fill={f.color}
                  initial={{ opacity: k ? 0 : 1 }}
                  animate={{ opacity: skipped ? 0.22 : 1 }}
                  transition={{ duration: 0.25 * k, delay: f.delay * k }}
                />
              )}
              <line x1={TBL_X} x2={TBL_X + TBL_W} y1={NACL_TBL_Y} y2={NACL_TBL_Y} stroke={C.line} strokeWidth={1} />
              {xs.slice(1).map((x) => (
                <line key={x} x1={x} x2={x} y1={NACL_TBL_Y} y2={NACL_TBL_Y + ROW_H} stroke={C.line} strokeWidth={1} />
              ))}
              <Label x={xs[0] + 8} y={NACL_TBL_Y + 16} size={13} anchor="start" color={tc}>
                {r.dir}
              </Label>
              <Label x={xs[1] + 8} y={NACL_TBL_Y + 16} size={13} anchor="start" weight={700} color={tc}>
                {r.no}
              </Label>
              <Label x={xs[2] + 8} y={NACL_TBL_Y + 16} size={13} anchor="start" color={tc}>
                {r.port}
              </Label>
              <Label x={xs[3] + 8} y={NACL_TBL_Y + 16} size={13} anchor="start" color={tc}>
                {r.addr}
              </Label>
              <Verdict x={xs[4] + 8} y={NACL_TBL_Y + 16} allow={r.allow} bold={!!f} />
            </motion.g>
          </motion.g>
        )
      })}
    </motion.g>
  )
}

export default function SgVsNacl({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(4, step))

  const gateOn = s === 0 || s === 2 || s >= 3
  const ringOn = s === 0 || s === 1
  const showReq = s <= 3
  const showRes = s === 1 || s === 2
  const resDelay = durOf(PATH_REQ) + 0.25
  // 札が門の下・囲いの上を通りすぎた時刻
  const reqPastGate = at(PATH_REQ, GATE.y + GATE.h)
  const reqPastRing = at(PATH_REQ, RING_TOP)
  const resPastRing = resDelay + at(PATH_RES, RING_TOP)
  const resPastGate = resDelay + at(PATH_RES, GATE.y)

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="セキュリティグループとネットワーク ACL：ネットワーク ACL はサブネットの出入口で、許可と拒否の規則を番号の小さい順に当てはめ、返事の通信も出ていく規則で確かめる（ステートレス）。セキュリティグループは EC2 ごとの囲いで、許可の規則だけを書き、許可した要求への返事は自動で通す（ステートフル）。特定の IP アドレスからの攻撃は、ネットワーク ACL の拒否の規則で止める"
      >
        {/* ---------- サブネットの枠 ---------- */}
        <rect x={SUB.x} y={SUB.y} width={SUB.w} height={SUB.h} rx={12} fill={C.panel} stroke={gateOn ? C.info : C.fg} strokeWidth={gateOn ? 2.2 : 1.6} />
        <Label x={SUB.x + 12} y={SUB.y + SUB.h - 12} size={13} weight={700} anchor="start">
          サブネット（10.0.1.0/24）
        </Label>
        <Label x={SUB.x + SUB.w - 12} y={SUB.y + SUB.h - 12} size={12} anchor="end" color={C.muted}>
          ネットワーク ACL はサブネットを出入りする全通信に効く
        </Label>

        {/* ---------- 線 ---------- */}
        <Label x={REQ_X - 28} y={CLIENT.y + CLIENT.h + 24} size={13} weight={700} anchor="end" color={showReq ? C.info : C.muted}>
          要求 ↓
        </Label>
        <Label x={RES_X + 28} y={CLIENT.y + CLIENT.h + 24} size={13} weight={700} anchor="start" color={showRes ? C.ok : C.muted}>
          ↑ 応答
        </Label>
        <Lane x={REQ_X} y1={CLIENT.y + CLIENT.h} y2={EC2_Y - 1} on={showReq} tone="info" />
        <Lane x={RES_X} y1={EC2_Y} y2={CLIENT.y + CLIENT.h + 1} on={showRes} tone="ok" />
        <motion.g initial={false} animate={{ opacity: s >= 3 ? 1 : 0 }} transition={{ duration: 0.3 * k }}>
          <Lane x={ATK_X} y1={ATTACKER.y + ATTACKER.h} y2={GATE.y - 1} on={s === 4} tone="warn" />
        </motion.g>

        {/* ---------- 札（門・箱より先に描く＝門をくぐる） ---------- */}
        {showReq && <Packet key={`req-${s}`} path={PATH_REQ} label="要求" tone="info" k={k} />}
        {showRes && <Packet key={`res-${s}`} path={PATH_RES} label="応答" tone="ok" delay={resDelay} k={k} />}
        {s === 4 && <Packet key="atk" path={PATH_ATK} label="攻撃" tone="warn" k={k} stop />}

        {/* ---------- 利用者・攻撃者 ---------- */}
        <Person box={CLIENT} label="利用者" sub="198.51.100.7" on={showReq} tone="info" />
        <motion.g initial={false} animate={{ opacity: s >= 3 ? (s === 3 ? 0.55 : 1) : 0 }} transition={{ duration: 0.3 * k }}>
          <Person box={ATTACKER} label="攻撃者" sub="203.0.113.9" on={s === 4} tone="warn" />
        </motion.g>

        {/* ---------- ネットワーク ACL の門（サブネットの上の壁） ---------- */}
        <rect x={GATE.x} y={GATE.y} width={GATE.w} height={GATE.h} rx={8} fill={gateOn ? C.infoSoft : C.bg} stroke={gateOn ? C.info : C.line} strokeWidth={gateOn ? 3 : 1.6} />
        <Label x={GATE_LABEL_X} y={GATE.y + 19} size={14} weight={700}>
          ネットワーク ACL
        </Label>
        <Label x={GATE_LABEL_X} y={GATE.y + 36} size={12} color={C.fg}>
          サブネットの出入口
        </Label>

        {/* ---------- EC2 とセキュリティグループ ---------- */}
        <Ec2 e={EC2_A} on={showReq || showRes} ringOn={ringOn} />
        <Ec2 e={EC2_B} on={false} ringOn={s === 0} />

        {/* ---------- 通ったところの文字 ---------- */}
        {s === 0 && (
          <g key="n0">
            <Appear t={reqPastGate} k={k}>
              <Label x={NOTE_R} y={NACL_NOTE_Y} size={13} weight={700} anchor="start" color={C.info}>
                ① ネットワーク ACL で確認（サブネットの出入口）
              </Label>
            </Appear>
            <Appear t={reqPastRing} k={k}>
              <Label x={NOTE_R} y={SG_NOTE_Y} size={13} weight={700} anchor="start" color={C.amber}>
                ② セキュリティグループで確認（EC2 の前）
              </Label>
            </Appear>
          </g>
        )}
        {s === 1 && (
          <g key="n1">
            <Appear t={reqPastRing} k={k}>
              <Label x={NOTE_L} y={SG_NOTE_Y} size={13} weight={700} anchor="end" color={C.ok}>
                ✓ 443 を許可
              </Label>
            </Appear>
            <Appear t={resPastRing} k={k}>
              <Label x={NOTE_R} y={SG_NOTE_Y} size={13} weight={700} anchor="start" color={C.ok}>
                ✓ ステートフル：返事は自動で通る
              </Label>
            </Appear>
          </g>
        )}
        {s === 2 && (
          <g key="n2">
            <Appear t={reqPastGate} k={k}>
              <Label x={NOTE_L} y={NACL_NOTE_Y} size={13} weight={700} anchor="end" color={C.ok}>
                ✓ 受信 #100
              </Label>
            </Appear>
            <Appear t={resPastGate} k={k}>
              <Label x={NOTE_R} y={NACL_NOTE_Y} size={13} weight={700} anchor="start" color={C.ok}>
                ✓ ステートレス：返事も送信 #100 で確認
              </Label>
              <Label x={NOTE_R} y={NACL_NOTE_Y + 17} size={12} anchor="start" color={C.fg}>
                （宛先は一時ポート 50123 番 → 1024-65535 に入る）
              </Label>
            </Appear>
          </g>
        )}
        {s === 3 && (
          <g key="n3">
            <Appear t={reqPastGate} k={k}>
              <Label x={NOTE_R} y={NACL_NOTE_Y} size={13} anchor="start" color={C.fg}>
                #90（203.0.113.9 から）… 当てはまらない → 次へ
              </Label>
            </Appear>
            <Appear t={reqPastGate + 0.7} k={k}>
              <Label x={NOTE_R} y={NACL_NOTE_Y + 18} size={13} weight={700} anchor="start" color={C.ok}>
                #100（443 番）… 当てはまる → ✓ 許可
              </Label>
            </Appear>
          </g>
        )}
        {s === 4 && (
          <g key="n4">
            <Appear t={durOf(PATH_ATK)} k={k}>
              <Label x={ATK_X + 30} y={ATK_STOP_Y + 5} size={13} weight={700} anchor="start" color={C.warn}>
                ✕ #90 で拒否
              </Label>
              <Label x={NOTE_R} y={NACL_NOTE_Y} size={13} weight={700} anchor="start" color={C.warn}>
                SG には拒否の規則を書けない
              </Label>
              <Label x={NOTE_R} y={NACL_NOTE_Y + 18} size={13} anchor="start" color={C.fg}>
                → 特定の IP はネットワーク ACL で止める
              </Label>
            </Appear>
          </g>
        )}

        {/* ---------- 規則の表 ---------- */}
        <SgTable step={s} k={k} />
        <NaclTable step={s} k={k} />
      </Svg>
    </div>
  )
}
