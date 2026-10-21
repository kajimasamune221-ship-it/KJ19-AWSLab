import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * VPC の基本の部品（5コマ）。
 * 0 VPC（10.0.0.0/16）→ 1 サブネット（AZ-a・AZ-c に、パブリックとプライベートを1つずつ）
 * → 2 インターネットゲートウェイ（パブリックサブネットのルートテーブルに 0.0.0.0/0 → インターネットゲートウェイ）
 * → 3 NAT ゲートウェイ（プライベートサブネットの EC2 が外へ出る。外からは入れない）→ 4 セキュリティグループ（EC2 ごとの防火壁）
 *
 * 上から「インターネット → インターネットゲートウェイ（VPC の壁の上）→ VPC（AZ の2列。それぞれパブリック・プライベートのサブネット）」と縦に積み、
 * いちばん下の枠に、そのコマのルートテーブル（宛先・ターゲットの小さな表）やセキュリティグループの規則を出す。
 * 部品はコマごとに足していき、そのコマで説明している部品だけを色の太い枠で強調する。
 * 通信の札は箱の下をくぐる（箱より先に描く）ので、ゲートウェイやサーバーに「入って」「出てくる」ように見える
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
interface Pt {
  x: number
  y: number
}

const W = 600
const CX = W / 2

// ---------------- 上：インターネット・インターネットゲートウェイ ----------------
const NET = { x: 210, y: 8, w: 180, h: 38 }
const VPC_Y = 94
const IGW = { x: 170, y: 76, w: 260, h: 36 }
const TAB = { x: 8, y: VPC_Y - 26, w: 148, h: 26 }
/** Web サーバーからの線を、インターネットゲートウェイの下へ折り曲げる高さ */
const ELBOW_Y = 122

// ---------------- VPC の中：AZ の2列 ----------------
const AZ_Y = 132
const AZ_BOTTOM = 434
const PUB_Y = 158
const PUB_BOTTOM = 296
const PRIV_Y = 314
const PRIV_BOTTOM = 424
const BOX_W = 108
const BOX_H = 48
/** Web サーバー・NAT ゲートウェイの上端 */
const SRV_Y = 202
/** DB サーバーの上端 */
const DB_Y = 330
const VPC_BOTTOM = 444
/** 札が止まる高さ（パブリックサブネットの上の余白） */
const STOP_Y = 174

interface Az {
  name: string
  x: number
  w: number
  /** サブネットの左端・幅 */
  sx: number
  sw: number
  /** 外側の箱（Web サーバー）・内側の箱（NAT ゲートウェイ・DB サーバー）の左端 */
  outer: number
  inner: number
  /**
   * Web サーバー・NAT ゲートウェイからインターネットゲートウェイへの線の x。
   * natX は、この線の上で止まる札「外から」（幅 52）の右端が、パブリックサブネットの右の辺から 10 ほど離れる位置
   */
  webX: number
  natX: number
  /** Web サーバーの線がインターネットゲートウェイに入る x */
  igwX: number
  /** サブネット名の寄せ方（AZ-c は線を避けて右に寄せる） */
  anchor: 'start' | 'end'
  pubCidr: string
  privCidr: string
}

const AZS: Az[] = [
  { name: 'AZ-a', x: 20, w: 272, sx: 28, sw: 256, outer: 38, inner: 166, webX: 58, natX: 246, igwX: 196, anchor: 'start', pubCidr: '10.0.1.0/24', privCidr: '10.0.3.0/24' },
  { name: 'AZ-c', x: 308, w: 272, sx: 316, sw: 256, outer: 454, inner: 326, webX: 542, natX: 354, igwX: 404, anchor: 'end', pubCidr: '10.0.2.0/24', privCidr: '10.0.4.0/24' },
]
const AZ_A = AZS[0]
const AZ_C = AZS[1]

// ---------------- 下：そのコマの表・説明 ----------------
const PANEL = { x: 8, y: VPC_BOTTOM + 10, w: W - 16, h: 128 }
const H = PANEL.y + PANEL.h + 8

// ---------------- 通信の札の道順 ----------------
const NET_C: Pt = { x: CX, y: NET.y + NET.h / 2 }
const IGW_C: Pt = { x: CX, y: VPC_Y }
const webIn = (az: Az, end: number): Pt[] => [NET_C, IGW_C, { x: az.igwX, y: VPC_Y }, { x: az.igwX, y: ELBOW_Y }, { x: az.webX, y: ELBOW_Y }, { x: az.webX, y: end }]
/** インターネット → Web サーバー（AZ-a）。サーバーの箱の下に入って見えなくなる */
const PATH_WEB_IN = webIn(AZ_A, SRV_Y + 24)
const PATH_WEB_OUT = [...PATH_WEB_IN].reverse()
/** DB サーバー（AZ-a）→ NAT ゲートウェイ → インターネットゲートウェイ → インターネット */
const PATH_NAT_OUT: Pt[] = [{ x: AZ_A.natX, y: DB_Y + 24 }, { x: AZ_A.natX, y: VPC_Y }, IGW_C, NET_C]
const PATH_NAT_BACK = [...PATH_NAT_OUT].reverse()
/** 外から始まる通信：NAT ゲートウェイの手前で止まる */
const PATH_NAT_DENY: Pt[] = [NET_C, IGW_C, { x: AZ_A.natX, y: VPC_Y }, { x: AZ_A.natX, y: STOP_Y }]
/** HTTPS：Web サーバー（AZ-a）まで届く。SSH：Web サーバー（AZ-c）のセキュリティグループの手前で止まる */
const PATH_HTTPS = PATH_WEB_IN
const PATH_SSH = webIn(AZ_C, STOP_Y)

const SPEED = 480 // px/秒
const TOKEN_H = 20

function travel(path: Pt[]) {
  const lens = path.slice(1).map((p, i) => Math.hypot(p.x - path[i].x, p.y - path[i].y))
  const total = lens.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = [0, ...lens.map((l) => (acc += l) / total)]
  return { times, duration: Math.max(0.5, total / SPEED) }
}

/**
 * 道順に沿って動く札。箱より先に描くので、箱の下をくぐる（箱の中に入ると見えなくなる）。
 * stop：止められた札（最後の位置に残す。動きを減らす設定でも出す）
 */
function Packet({ path, label, tone, delay = 0, k, w = 44, stop = false }: { path: Pt[]; label: string; tone: Tone; delay?: number; k: number; w?: number; stop?: boolean }) {
  const end = path[path.length - 1]
  const body = (
    <>
      <rect width={w} height={TOKEN_H} rx={5} fill={C[tone]} />
      <text x={w / 2} y={TOKEN_H / 2 + 4.5} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={C.bg}>
        {label}
      </text>
    </>
  )
  if (!k) return stop ? <g transform={`translate(${end.x - w / 2} ${end.y - TOKEN_H / 2})`}>{body}</g> : null
  const { times, duration } = travel(path)
  const move = { duration, times, delay, ease: 'linear' as const }
  // 箱に入った札は、着いたら消す（箱からはみ出した端が残らないように）
  const fade = stop ? { opacity: 1, t: { duration: 0.01, delay } } : { opacity: [0, 1, 1, 0], t: { duration, delay, times: [0, 0.01, 0.97, 1] } }
  return (
    <motion.g
      initial={{ x: path[0].x - w / 2, y: path[0].y - TOKEN_H / 2, opacity: 0 }}
      animate={{ x: path.map((p) => p.x - w / 2), y: path.map((p) => p.y - TOKEN_H / 2), opacity: fade.opacity }}
      transition={{ x: move, y: move, opacity: fade.t }}
    >
      {body}
    </motion.g>
  )
}

/** 札が着いたあとに出す文字など */
function Appear({ at = 0, k, children }: { at?: number; k: number; children: ReactNode }) {
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: at * k }}>
      {children}
    </motion.g>
  )
}

/** コマで増える部品（ふわっと出す） */
function Show({ on, k, children }: { on: boolean; k: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.4 * k }} style={{ pointerEvents: 'none' }}>
      {children}
    </motion.g>
  )
}

/** 機器の箱（2行の文字） */
function Node({ x, y, w = BOX_W, h = BOX_H, label, sub, on, tone = 'accent', subBold = false }: { x: number; y: number; w?: number; h?: number; label: string; sub: string; on: boolean; tone?: Tone; subBold?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={on ? C[`${tone}Soft` as const] : C.bg} stroke={on ? C[tone] : C.line} strokeWidth={on ? 3 : 1.6} />
      <Label x={x + w / 2} y={y + 21} size={14} weight={700}>
        {label}
      </Label>
      <Label x={x + w / 2} y={y + 38} size={subBold ? 13 : 12} weight={subBold ? 700 : 400} color={subBold ? C.fg : C.muted}>
        {sub}
      </Label>
    </g>
  )
}

/** 線（パス）。active で強調色。arrows：両端か終わりに矢印 */
function Wire({ d, on, tone = 'accent', arrows = 'none' }: { d: string; on: boolean; tone?: 'accent' | 'info' | 'ok' | 'warn'; arrows?: 'none' | 'end' | 'both' }) {
  const marker = `url(#${on ? `arrow-${tone}` : 'arrow'})`
  return (
    <path
      d={d}
      fill="none"
      stroke={on ? C[tone] : C.line}
      strokeWidth={on ? 3 : 1.8}
      strokeLinejoin="round"
      markerEnd={arrows !== 'none' ? marker : undefined}
      markerStart={arrows === 'both' ? marker : undefined}
    />
  )
}

/** セキュリティグループの囲い（点線）と「SG」の札 */
function SgRing({ x, y, tagRight }: { x: number; y: number; tagRight: boolean }) {
  const pad = 6
  const rx = x - pad
  const ry = y - pad
  const rw = BOX_W + pad * 2
  const rh = BOX_H + pad * 2
  const tw = 30
  const tx = tagRight ? rx + rw - tw - 6 : rx + 6
  return (
    <g>
      <rect x={rx} y={ry} width={rw} height={rh} rx={11} fill="none" stroke={C.amber} strokeWidth={2.5} strokeDasharray="6 4" />
      <rect x={tx} y={ry - 9} width={tw} height={18} rx={5} fill={C.amber} />
      <Label x={tx + tw / 2} y={ry + 4.5} size={12} weight={700} color={C.bg}>
        SG
      </Label>
    </g>
  )
}

/** 表（見出しの行＋データの行）。hi の行を強調する */
function Table({
  x,
  y,
  cols,
  head,
  rows,
  hi = -1,
  on = true,
  tone = 'accent',
}: {
  x: number
  y: number
  cols: number[]
  head: string[]
  rows: string[][]
  hi?: number
  on?: boolean
  tone?: Tone
}) {
  const rh = 22
  const w = cols.reduce((a, b) => a + b, 0)
  const xs = cols.map((_, i) => x + cols.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <g opacity={on ? 1 : 0.55}>
      <rect x={x} y={y} width={w} height={rh * (rows.length + 1)} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1.2} />
      {hi >= 0 && <rect x={x + 1} y={y + rh * (hi + 1)} width={w - 2} height={rh} fill={C[`${tone}Soft` as const]} />}
      <line x1={x} y1={y + rh} x2={x + w} y2={y + rh} stroke={C.line} strokeWidth={1.2} />
      {xs.slice(1).map((cx) => (
        <line key={cx} x1={cx} y1={y} x2={cx} y2={y + rh * (rows.length + 1)} stroke={C.line} strokeWidth={1} />
      ))}
      {head.map((t, i) => (
        <Label key={t} x={xs[i] + 8} y={y + 15.5} size={12} weight={700} anchor="start" color={C.muted}>
          {t}
        </Label>
      ))}
      {rows.map((r, ri) =>
        r.map((t, ci) => (
          <Label key={`${ri}-${ci}`} x={xs[ci] + 8} y={y + rh * (ri + 1) + 16} size={13} weight={ri === hi ? 700 : 400} anchor="start">
            {t}
          </Label>
        )),
      )}
    </g>
  )
}

const RT_COLS = [92, 188]
const RT_HEAD = ['宛先', 'ターゲット']
const RT_PUBLIC = [
  ['10.0.0.0/16', 'local'],
  ['0.0.0.0/0', 'インターネットゲートウェイ'],
]
const RT_PRIVATE = [
  ['10.0.0.0/16', 'local'],
  ['0.0.0.0/0', 'NAT ゲートウェイ（AZ-a）'],
]

/** いちばん下の枠：そのコマの表・説明 */
function Panel({ step, k }: { step: number; k: number }) {
  const px = PANEL.x + 14
  const top = PANEL.y
  const title = (text: string, y = top + 24, x = px) => (
    <Label x={x} y={y} size={14} anchor="start" weight={700}>
      {text}
    </Label>
  )
  const line = (i: number, text: ReactNode, color: string = C.fg) => (
    <Label x={px} y={top + 50 + i * 22} size={13} anchor="start" color={color}>
      {text}
    </Label>
  )
  let body: ReactNode
  if (step === 0) {
    body = (
      <>
        {title('VPC（Virtual Private Cloud）＝ 自分専用のネットワーク')}
        {line(0, '・1つのリージョンの中に作る。リージョンの中の AZ をまたいで使える')}
        {line(1, '・ほかの利用者の VPC とは分かれている')}
        {line(2, '・自分で作った VPC は、そのままではインターネットとつながっていない')}
      </>
    )
  } else if (step === 1) {
    body = (
      <>
        {title('サブネット ＝ VPC のアドレスを小さく分けた区画')}
        {line(0, '・1つのサブネットは、1つの AZ の中だけに作る（AZ をまたげない）')}
        {line(1, '・同じ役割のサブネットを2つの AZ に作ると、片方の AZ が止まっても動く')}
        {line(2, '・パブリックかプライベートかは、ルートテーブルの経路で決まる')}
      </>
    )
  } else if (step === 2) {
    const nx = PANEL.x + 310
    body = (
      <>
        {title('ルートテーブル（パブリックサブネット用）')}
        <Table x={px} y={top + 36} cols={RT_COLS} head={RT_HEAD} rows={RT_PUBLIC} hi={1} />
        <Label x={nx} y={top + 50} size={13} anchor="start">
          <tspan fontWeight={700}>local</tspan> ＝ VPC の中どうしの通信
        </Label>
        <Label x={nx} y={top + 72} size={13} anchor="start">
          <tspan fontWeight={700}>0.0.0.0/0</tspan> ＝ ほかのすべての宛先
        </Label>
        <Label x={nx} y={top + 94} size={13} anchor="start" color={C.accent} weight={700}>
          この経路があるサブネットが
        </Label>
        <Label x={nx} y={top + 112} size={13} anchor="start" color={C.accent} weight={700}>
          「パブリックサブネット」
        </Label>
      </>
    )
  } else if (step === 3) {
    const rx = PANEL.x + 296
    body = (
      <>
        <Label x={px} y={top + 24} size={13} anchor="start" weight={700} color={C.muted}>
          ルートテーブル（パブリック）
        </Label>
        <Table x={px} y={top + 34} cols={RT_COLS} head={RT_HEAD} rows={RT_PUBLIC} on={false} />
        {title('ルートテーブル（プライベート AZ-a）', top + 24, rx)}
        <Table x={rx} y={top + 34} cols={RT_COLS} head={RT_HEAD} rows={RT_PRIVATE} hi={1} />
        <Label x={px} y={top + 120} size={13} anchor="start" color={C.muted}>
          ※ AZ-c のプライベートサブネットのルートテーブルは、AZ-c の NAT ゲートウェイを指す
        </Label>
      </>
    )
  } else {
    body = (
      <>
        {title('セキュリティグループ（SG）の規則の例：許可だけを書く')}
        <Table
          x={px}
          y={top + 34}
          cols={[124, 188, 244]}
          head={['SG', '許可する通信（インバウンド）', '送信元']}
          rows={[
            ['Web サーバー用', 'HTTPS（443）', '0.0.0.0/0（どこからでも）'],
            ['DB サーバー用', 'MySQL（3306）', 'Web サーバー用の SG'],
          ]}
          hi={0}
          tone="amber"
        />
        <Label x={px} y={top + 120} size={13} anchor="start" weight={700} color={C.warn}>
          規則に書いていない通信は通さない（例：インターネットから DB サーバーへの接続）
        </Label>
      </>
    )
  }
  return (
    <g>
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
      <motion.g key={step} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
        {body}
      </motion.g>
    </g>
  )
}

export default function VpcBasics({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(4, step))
  const t = (path: Pt[], delay = 0) => delay + travel(path).duration

  const showSubnets = s >= 1
  const showIgw = s >= 2
  const showNat = s >= 3
  const showSg = s === 4

  // ステップ2：要求 → 応答。ステップ3：外へ出る → 外から入ろうとして止まる。ステップ4：HTTPS → SSH
  const d2 = t(PATH_WEB_IN) + 0.15
  const d3a = t(PATH_NAT_OUT) + 0.15
  const d3b = d3a + t(PATH_NAT_BACK) + 0.1
  const d4 = t(PATH_HTTPS) + 0.1

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="VPC の基本：VPC（10.0.0.0/16）の中に、AZ-a と AZ-c のそれぞれでパブリックサブネット（Web サーバー・NAT ゲートウェイ）とプライベートサブネット（DB サーバー）を作る。インターネットゲートウェイが VPC とインターネットの出入口で、パブリックサブネットのルートテーブルは 0.0.0.0/0 をインターネットゲートウェイへ、プライベートサブネットのルートテーブルは 0.0.0.0/0 を NAT ゲートウェイへ向ける。セキュリティグループは EC2 ごとの防火壁"
      >
        {/* ---------- VPC の枠 ---------- */}
        <rect
          x={8}
          y={VPC_Y}
          width={W - 16}
          height={VPC_BOTTOM - VPC_Y}
          rx={14}
          fill={s === 0 ? C.accentSoft : 'none'}
          fillOpacity={s === 0 ? 0.35 : 0}
          stroke={s === 0 ? C.accent : C.fg}
          strokeWidth={s === 0 ? 3 : 1.8}
        />
        <rect x={TAB.x} y={TAB.y} width={TAB.w} height={TAB.h + 8} rx={8} fill={s === 0 ? C.accent : C.fg} />
        <Label x={TAB.x + TAB.w / 2} y={TAB.y + 18} size={14} weight={700} color={C.bg}>
          VPC 10.0.0.0/16
        </Label>

        {/* 0：空の VPC に、使えるアドレスの範囲 */}
        <Show on={s === 0} k={k}>
          <Label x={CX} y={236} size={22} weight={700} mono>
            10.0.0.0 〜 10.0.255.255
          </Label>
          <Label x={CX} y={266} size={15}>
            の 65,536 個の IP アドレスを、自分だけで使える
          </Label>
        </Show>

        {/* ---------- AZ とサブネット ---------- */}
        <Show on={showSubnets} k={k}>
          {AZS.map((az) => {
            // サブネットの名前と CIDR は、サブネットの枠の左右・下の辺から 10・8 ほど離す
            const ax = az.anchor === 'start' ? az.sx + 10 : az.sx + az.sw - 10
            const onPub = s === 1 || s === 2
            const onPriv = s === 1 || (s === 3 && az === AZ_A)
            return (
              <g key={az.name}>
                <rect x={az.x} y={AZ_Y} width={az.w} height={AZ_BOTTOM - AZ_Y} rx={10} fill="none" stroke={s === 1 ? C.accent : C.line} strokeWidth={s === 1 ? 2.2 : 1.5} strokeDasharray="6 5" />
                <Label x={(az.webX + az.natX) / 2} y={AZ_Y + 18} size={14} weight={700} color={s === 1 ? C.accent : C.muted}>
                  {az.name}
                </Label>
                {/* パブリックサブネット */}
                <rect x={az.sx} y={PUB_Y} width={az.sw} height={PUB_BOTTOM - PUB_Y} rx={8} fill={C.okSoft} stroke={onPub ? C.ok : C.line} strokeWidth={onPub ? 2.5 : 1.3} />
                <Label x={ax} y={PUB_BOTTOM - 23} size={13} weight={700} anchor={az.anchor}>
                  パブリックサブネット
                </Label>
                <Label x={ax} y={PUB_BOTTOM - 8} size={12} anchor={az.anchor} color={C.muted}>
                  {az.pubCidr}
                </Label>
                {/* プライベートサブネット */}
                <rect x={az.sx} y={PRIV_Y} width={az.sw} height={PRIV_BOTTOM - PRIV_Y} rx={8} fill={C.infoSoft} stroke={onPriv ? C.info : C.line} strokeWidth={onPriv ? 2.5 : 1.3} />
                <Label x={ax} y={PRIV_BOTTOM - 23} size={13} weight={700} anchor={az.anchor}>
                  プライベートサブネット
                </Label>
                <Label x={ax} y={PRIV_BOTTOM - 8} size={12} anchor={az.anchor} color={C.muted}>
                  {az.privCidr}
                </Label>
                {/* 外側のあき：外から直接は入れない */}
                <Label x={az.outer + BOX_W / 2} y={DB_Y + 20} size={13} weight={onPriv ? 700 : 400} color={onPriv ? C.info : C.fg}>
                  ✕ 外から直接は
                </Label>
                <Label x={az.outer + BOX_W / 2} y={DB_Y + 38} size={13} weight={onPriv ? 700 : 400} color={onPriv ? C.info : C.fg}>
                  入れない
                </Label>
              </g>
            )
          })}
        </Show>

        {/* ---------- 線（箱・札より先に描く） ---------- */}
        <Show on={showIgw} k={k}>
          <Wire d={`M${CX} ${NET.y + NET.h}V${IGW.y}`} on={s === 2 || s === 3} />
          {AZS.map((az) => (
            <Wire key={az.name} d={`M${az.webX} ${SRV_Y}V${ELBOW_Y}H${az.igwX}V${IGW.y + IGW.h + 1}`} on={s === 2} arrows="both" />
          ))}
        </Show>
        <Show on={showNat} k={k}>
          {AZS.map((az) => {
            const on = s === 3 && az === AZ_A
            return (
              <g key={az.name}>
                <Wire d={`M${az.natX} ${DB_Y}V${SRV_Y + BOX_H + 1}`} on={on} arrows="end" />
                <Wire d={`M${az.natX} ${SRV_Y}V${IGW.y + IGW.h + 1}`} on={on} arrows="end" />
              </g>
            )
          })}
        </Show>

        {/* ---------- 通信の札（箱の下をくぐる） ---------- */}
        {s === 2 && (
          <g key="s2">
            <Packet path={PATH_WEB_IN} label="要求" tone="info" k={k} />
            <Packet path={PATH_WEB_OUT} label="応答" tone="ok" delay={d2} k={k} />
          </g>
        )}
        {s === 3 && (
          <g key="s3">
            <Packet path={PATH_NAT_OUT} label="要求" tone="info" k={k} />
            <Packet path={PATH_NAT_BACK} label="応答" tone="ok" delay={d3a} k={k} />
            <Packet path={PATH_NAT_DENY} label="外から" tone="warn" w={52} delay={d3b} k={k} stop />
          </g>
        )}
        {s === 4 && (
          <g key="s4">
            <Packet path={PATH_HTTPS} label="HTTPS" tone="info" w={54} k={k} />
            <Packet path={PATH_SSH} label="SSH" tone="warn" delay={d4} k={k} stop />
          </g>
        )}

        {/* ---------- 箱 ---------- */}
        <rect x={NET.x} y={NET.y} width={NET.w} height={NET.h} rx={19} fill={C.panel} stroke={showIgw ? C.fg : C.line} strokeWidth={1.8} />
        <Label x={CX} y={NET.y + 25} size={15} weight={700} color={showIgw ? C.fg : C.muted}>
          インターネット
        </Label>
        <Show on={s <= 1} k={k}>
          <Label x={NET.x + NET.w + 10} y={NET.y + 24} size={13} anchor="start" color={C.muted}>
            （まだつながっていない）
          </Label>
        </Show>

        <Show on={showIgw} k={k}>
          <rect x={IGW.x} y={IGW.y} width={IGW.w} height={IGW.h} rx={8} fill={s === 2 ? C.accentSoft : C.bg} stroke={s === 2 ? C.accent : C.fg} strokeWidth={s === 2 ? 3 : 1.8} />
          <Label x={CX} y={IGW.y + 23} size={14} weight={700}>
            インターネットゲートウェイ
          </Label>
        </Show>

        <Show on={showSubnets} k={k}>
          {AZS.map((az) => (
            <g key={az.name}>
              <Node x={az.outer} y={SRV_Y} label="Web サーバー" sub="EC2" on={s === 2 || (s === 4 && az === AZ_A)} tone={s === 4 ? 'amber' : 'accent'} />
              <Node x={az.inner} y={DB_Y} label="DB サーバー" sub="EC2" on={s === 3 && az === AZ_A} tone="info" />
            </g>
          ))}
        </Show>
        <Show on={showNat} k={k}>
          {AZS.map((az) => (
            <Node key={az.name} x={az.inner} y={SRV_Y} label="NAT" sub="ゲートウェイ" subBold on={s === 3 && az === AZ_A} />
          ))}
        </Show>

        {/* 4：セキュリティグループ（EC2 ごと） */}
        <Show on={showSg} k={k}>
          {AZS.map((az) => (
            <g key={az.name}>
              <SgRing x={az.outer} y={SRV_Y} tagRight={az === AZ_A} />
              <SgRing x={az.inner} y={DB_Y} tagRight={az === AZ_C} />
            </g>
          ))}
        </Show>

        {/* ---------- そのコマの結果の文字 ---------- */}
        {s === 2 && (
          <Appear key="r2" at={t(PATH_WEB_IN)} k={k}>
            {/* 1 行だとパブリックサブネットの右の枠を越えるので 2 行に分ける（Web サーバーの箱の上の余白に収める） */}
            <Label x={AZ_A.webX + 12} y={STOP_Y + 2} size={13} weight={700} anchor="start" color={C.ok}>
              ✓ インターネットと
            </Label>
            <Label x={AZ_A.webX + 12} y={STOP_Y + 20} size={13} weight={700} anchor="start" color={C.ok}>
              {'\u3000直接やり取りできる'}
            </Label>
          </Appear>
        )}
        {s === 3 && (
          <g key="r3">
            <Appear at={t(PATH_NAT_OUT)} k={k}>
              <Label x={NET.x + NET.w + 10} y={NET.y + 24} size={13} weight={700} anchor="start" color={C.ok}>
                ✓ 内から外へは出られる
              </Label>
            </Appear>
            <Appear at={d3b + travel(PATH_NAT_DENY).duration} k={k}>
              <Label x={AZ_A.natX - 34} y={STOP_Y + 5} size={13} weight={700} anchor="end" color={C.warn}>
                ✕ 外からは入れない
              </Label>
            </Appear>
          </g>
        )}
        {s === 4 && (
          <g key="r4">
            <Appear at={t(PATH_HTTPS)} k={k}>
              <Label x={AZ_A.webX + 12} y={STOP_Y + 5} size={13} weight={700} anchor="start" color={C.ok}>
                ✓ HTTPS（443）は許可
              </Label>
            </Appear>
            <Appear at={d4 + travel(PATH_SSH).duration} k={k}>
              <Label x={AZ_C.webX - 30} y={STOP_Y + 5} size={13} weight={700} anchor="end" color={C.warn}>
                ✕ SSH（22）は許可なし
              </Label>
            </Appear>
          </g>
        )}

        <Panel step={s} k={k} />
      </Svg>
    </div>
  )
}
