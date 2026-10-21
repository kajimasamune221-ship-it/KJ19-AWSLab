import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * VPC エンドポイント（4コマ）。プライベートサブネットの EC2 から VPC の外のサービスへの3つの通り道を、縦の3本の道（レーン）で描く。
 * 0 ① NAT ゲートウェイ経由（インターネット側を通る・NAT の処理料金）
 * → 1 ② ゲートウェイエンドポイント（ルートテーブルに S3・DynamoDB の経路が入る・追加料金なし）
 * → 2 ③ インターフェイスエンドポイント（サブネットの ENI〈プライベート IP〉から AWS PrivateLink で接続・時間と通信量で料金）
 * → 3 ②と③はインターネットに出ない（NAT を使わない分、NAT の処理料金が不要になる。②③の料金の札はそのまま残す）
 *
 * 上から：VPC の枠 → プライベートサブネット（ルートテーブル・EC2・ENI）→ パブリックサブネット（NAT ゲートウェイ）
 * → VPC の境目（インターネットゲートウェイ・ゲートウェイエンドポイント）→ VPC の外（インターネット側・各サービス）。
 * 道ごとに色（①赤・②緑・③青）と番号・文字を付ける（色だけで区別しない）。説明中の道を濃く、まだの道はうすく、済んだ道は少しうすく残す。
 * スマホでも横にスクロールしない幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
type State = 'now' | 'past' | 'future' | 'off'

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

const W = 560

/** 3本の道の中心（①NAT 経由・②ゲートウェイ・③インターフェイス） */
const L0 = 104
const L1 = 280
const L2 = 456

const VPC: Rect = { x: 8, y: 8, w: 544, h: 496 }
const VPC_B = VPC.y + VPC.h // 504
const PS: Rect = { x: 20, y: 42, w: 520, h: 320 } // 〜362
const RT: Rect = { x: 32, y: 74, w: 496, h: 125 } // 〜199（4 行目の背景の下と枠のあいだを 6 ほどあける）
/** 行の文字（13）の基準線。行の間隔は、行の背景の枠と字の上下が 4 以上あく高さ */
const RT_PITCH = 23
const RT_ROW = (i: number) => RT.y + 43 + i * RT_PITCH
/** 行の背景：基準線の上 RT_BG_UP から、高さ RT_PITCH（隣の行の背景とぴったり接する） */
const RT_BG_UP = 16.25
const RT_C1 = 46
/** 矢印・ターゲットの列は、いちばん長い宛先（太字）の幅から決める（実機のかな・記号は 1 文字＝1em） */
const RT_DEST_MAX = textWidth('DynamoDB のプレフィックスリスト', 13, true) // 約 217
const RT_ARROW = Math.ceil(RT_C1 + RT_DEST_MAX + 14 + 6.5) // 矢印の中心（約 284）
const RT_C2 = RT_ARROW + 16 // 約 300。「ゲートウェイエンドポイント」（太字）は約 469 まで
const RT_TAG_R = RT.x + RT.w - 6 // 行の札の右端（行の背景の右端にそろえる）

const EC2: Rect = { x: 190, y: 206, w: 180, h: 50 }
const EC2_MID = EC2.y + EC2.h / 2 // 231
const ENI: Rect = { x: 384, y: 280, w: 144, h: 70 } // 〜350

const PUB: Rect = { x: 20, y: 374, w: 168, h: 92 } // 〜466
const NAT: Rect = { x: 32, y: 418, w: 144, h: 42 } // 〜460

const IGW: Rect = { x: 40, y: VPC_B - 22, w: 128, h: 44 } // 482〜526
const GEP: Rect = { x: 200, y: VPC_B - 30, w: 160, h: 60 } // 474〜534

const PL_Y = 428 // 「AWS PrivateLink」の札（③の線の上）
// 両端が丸い形なので、文字（コマ3は上に寄せる）の角が丸みに近づかないよう、文字の幅より左右 20 ほど広くする
const CLOUD: Rect = { x: 28, y: 548, w: 152, h: 48 } // 〜596
const BANNER: Rect = { x: 196, y: 540, w: 344, h: 44 } // コマ3だけ（料金の札の上に出す。札は消さない）
const COST_Y = 602 // 料金の札の中心（②追加料金なし・③時間と通信量で料金。全コマで出す）
const FORK_Y = 630 // ②が S3 と DynamoDB に分かれる高さ

const SVC_Y = 654
const S3: Rect = { x: 24, y: SVC_Y, w: 160, h: 52 }
const DDB: Rect = { x: 200, y: SVC_Y, w: 160, h: 52 }
const OTHER: Rect = { x: 372, y: SVC_Y, w: 168, h: 66 }

const H = OTHER.y + OTHER.h + 10 // 730

/** コマごとの、各道の状態 */
function laneState(lane: 0 | 1 | 2, step: number): State {
  if (step >= 3) return lane === 0 ? 'off' : 'now'
  if (lane === step) return 'now'
  return lane < step ? 'past' : 'future'
}
const OPACITY: Record<State, number> = { now: 1, past: 0.5, future: 0.22, off: 0.4 }

/** 道ごとにまとめてうすくする */
function Lane({ state, k, children }: { state: State; k: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: OPACITY[state] }} transition={{ duration: 0.35 * k }}>
      {children}
    </motion.g>
  )
}

/** 箱（機器・サービス）。1〜3行の文字を縦の中央にそろえる */
function Node({
  r,
  lines,
  tone,
  on,
  rx = 8,
}: {
  r: Rect
  lines: { t: string; size?: number; bold?: boolean; color?: string; mono?: boolean }[]
  tone: Tone
  on: boolean
  rx?: number
}) {
  const lh = lines.map((l) => (l.size ?? 14) + 4)
  const total = lh.reduce((a, b) => a + b, 0)
  let cur = r.y + (r.h - total) / 2
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={rx} fill={on ? C[`${tone}Soft` as const] : C.panel} stroke={on ? C[tone] : C.line} strokeWidth={on ? 2.6 : 1.6} />
      {lines.map((l, i) => {
        const s = l.size ?? 14
        const y = cur + lh[i] / 2 + s * 0.36
        cur += lh[i]
        return (
          <Label key={i} x={r.x + r.w / 2} y={y} size={s} weight={l.bold === false ? 400 : 700} color={l.color ?? C.fg} mono={l.mono}>
            {l.t}
          </Label>
        )
      })}
    </g>
  )
}

/** 道の線（矢印つき）。説明中は太く */
function Wire({ d, tone, on }: { d: string; tone: Tone; on: boolean }) {
  return <path d={d} fill="none" stroke={C[tone]} strokeWidth={on ? 3.2 : 2} strokeLinejoin="round" markerEnd={`url(#arrow-${tone})`} />
}

/** 線の上に載せる札（線は札の後ろを通る） */
function Pill({ cx, cy, w, text, tone, h = PILL_H }: { cx: number; cy: number; w: number; text: string; tone: Tone; h?: number }) {
  return (
    <g>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={h / 2} fill={C.bg} stroke={C[tone]} strokeWidth={1.8} />
      <Label x={cx} y={cy + 4.6} size={13} weight={700} color={C[tone]}>
        {text}
      </Label>
    </g>
  )
}

/** 道の番号（①②③） */
function Num({ cx, cy, n, tone, on }: { cx: number; cy: number; n: string; tone: Tone; on: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={11.5} fill={on ? C[tone] : C.bg} stroke={C[tone]} strokeWidth={2} />
      <Label x={cx} y={cy + 4.6} size={13} weight={700} color={on ? C.bg : C[tone]}>
        {n}
      </Label>
    </g>
  )
}

/** 道に沿って流れるデータ（文字のない小さな丸。箱の後ろを通る）。動きを減らす設定では描かない */
function Flow({ pts, tone, delay = 0 }: { pts: [number, number][]; tone: Tone; delay?: number }) {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
  const total = lens.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = [0, ...lens.map((l) => (acc += l) / total)]
  const duration = Math.max(1, total / 380)
  const tr = { duration, times, delay, ease: 'linear' as const, repeat: Infinity, repeatDelay: 0.5 }
  return (
    <motion.circle
      r={6.5}
      fill={C[tone]}
      stroke={C.bg}
      strokeWidth={2}
      initial={{ cx: pts[0][0], cy: pts[0][1] }}
      animate={{ cx: pts.map((p) => p[0]), cy: pts.map((p) => p[1]) }}
      transition={{ cx: tr, cy: tr }}
    />
  )
}

/** ルートテーブルの1行。強調するときは背景に色を敷く */
function RtRow({ i, dest, target, tone, on, mono = false, rows = 1 }: { i: number; dest: string; target: string; tone: Tone; on: boolean; mono?: boolean; rows?: number }) {
  const y = RT_ROW(i)
  return (
    <g>
      {/* rows：背景がまたぐ行の数（いっしょに強調する行は 1 つの背景にまとめ、枠の線が二重に見えないようにする。0 は上の行の背景に入る） */}
      {rows > 0 && (
        <rect x={RT.x + 6} y={y - RT_BG_UP} width={RT.w - 12} height={RT_PITCH * rows} rx={5} fill={on ? C[`${tone}Soft` as const] : 'none'} stroke={on ? C[tone] : 'none'} strokeWidth={1.5} />
      )}
      <Label x={RT_C1} y={y} size={13} anchor="start" mono={mono} weight={on ? 700 : 400}>
        {dest}
      </Label>
      <Label x={RT_ARROW} y={y} size={13} color={C.muted}>
        →
      </Label>
      <Label x={RT_C2} y={y} size={13} anchor="start" weight={on ? 700 : 400}>
        {target}
      </Label>
    </g>
  )
}

/** ルートテーブルの行の右端の札（「追加」「ENI 宛て」）。幅は文字に合わせる（行のターゲットの文字にかからないように） */
function RtTag({ y1, y2, text, tone }: { y1: number; y2: number; text: string; tone: Tone }) {
  const w = Math.ceil(textWidth(text, 12, true)) + 16
  const x = RT_TAG_R - w
  return (
    <g>
      <rect x={x} y={y1} width={w} height={y2 - y1} rx={6} fill={C[tone]} />
      <Label x={x + w / 2} y={(y1 + y2) / 2 + 4.5} size={12} weight={700} color={C.bg}>
        {text}
      </Label>
    </g>
  )
}

/**
 * うすく表示する道の箱・札・番号の下に敷く、不透明な下地（背景色）。
 * 道ごとにうすくすると箱の塗りも透けて、後ろを通る線や VPC の枠が文字に透けて見えるので、線と箱の間に敷いて隠す
 */
function Backing({ rects, circles }: { rects: (Rect & { rx: number })[]; circles: { cx: number; cy: number; r: number }[] }) {
  return (
    <g>
      {rects.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={r.h} rx={r.rx} fill={C.bg} />
      ))}
      {circles.map((c, i) => (
        <circle key={i} cx={c.cx} cy={c.cy} r={c.r} fill={C.bg} />
      ))}
    </g>
  )
}

/** 線の上の札の大きさ（下地と札で同じ値を使う） */
const PILL_H = 24
const pillRect = (cx: number, cy: number, w: number) => ({ x: cx - w / 2, y: cy - PILL_H / 2, w, h: PILL_H, rx: PILL_H / 2 })
const PL_W = 140
const FREE_W = 104
const PAID_W = 148
const NUM = { n1: { cx: (EC2.x + L0) / 2, cy: EC2_MID }, n2: { cx: L1, cy: 302 }, n3: { cx: (EC2.x + EC2.w + L2) / 2, cy: EC2_MID } }

export default function VpcEndpoints({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s0 = laneState(0, step)
  const s1 = laneState(1, step)
  const s2 = laneState(2, step)
  const on0 = s0 === 'now'
  const on1 = s1 === 'now'
  const on2 = s2 === 'now'
  const gwRoutes = step >= 1 // ゲートウェイエンドポイントを作ると、ルートテーブルに経路が入る

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="VPC エンドポイント：プライベートサブネットの EC2 から S3 などへ、NAT ゲートウェイ経由（インターネット側を通る）、ゲートウェイエンドポイント（S3・DynamoDB 用、追加料金なし）、インターフェイスエンドポイント（ENI と AWS PrivateLink、有料）の3つの通り道"
      >
        {/* ---------- VPC・サブネットの枠 ---------- */}
        <rect x={VPC.x} y={VPC.y} width={VPC.w} height={VPC.h} rx={14} fill="none" stroke={C.fg} strokeWidth={1.8} />
        <Label x={22} y={31} size={15} weight={700} anchor="start">
          VPC
        </Label>
        <Label x={58} y={31} size={13} anchor="start" color={C.muted}>
          （自分専用のネットワーク）
        </Label>

        <rect x={PS.x} y={PS.y} width={PS.w} height={PS.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 4" />
        <Label x={32} y={63} size={14} weight={700} anchor="start">
          プライベートサブネット
        </Label>
        <Label x={198} y={63} size={13} anchor="start" color={C.muted}>
          インターネットと直接はつながらない
        </Label>

        <motion.g initial={false} animate={{ opacity: OPACITY[s0] }} transition={{ duration: 0.35 * k }}>
          <rect x={PUB.x} y={PUB.y} width={PUB.w} height={PUB.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 4" />
          {/* ①の線（x=104）をよけて、線の右に2行で書く */}
          <Label x={114} y={PUB.y + 19} size={13} weight={700} anchor="start">
            パブリック
          </Label>
          <Label x={114} y={PUB.y + 36} size={13} weight={700} anchor="start">
            サブネット
          </Label>
        </motion.g>

        {/* ---------- ルートテーブル ---------- */}
        <rect x={RT.x} y={RT.y} width={RT.w} height={RT.h} rx={8} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
        <Label x={RT_C1} y={RT.y + 20} size={14} weight={700} anchor="start">
          ルートテーブル
        </Label>
        <Label x={152} y={RT.y + 20} size={12} anchor="start" color={C.muted}>
          （宛先 → ターゲット）
        </Label>
        <RtRow i={0} dest="10.0.0.0/16" target="local（VPC の中）" tone="info" on={step === 2 || step === 3} mono />
        <RtRow i={1} dest="0.0.0.0/0（そのほか）" target="NAT ゲートウェイ" tone="warn" on={step === 0} mono />
        <motion.g initial={false} animate={{ opacity: gwRoutes ? 1 : 0 }} transition={{ duration: 0.35 * k }}>
          <RtRow i={2} dest="S3 のプレフィックスリスト" target="ゲートウェイエンドポイント" tone="accent" on={step === 1 || step === 3} rows={2} />
          <RtRow i={3} dest="DynamoDB のプレフィックスリスト" target="ゲートウェイエンドポイント" tone="accent" on={step === 1 || step === 3} rows={0} />
        </motion.g>
        {/* コマ0：まだエンドポイントが無いので、経路の行は空き */}
        <motion.g initial={false} animate={{ opacity: gwRoutes ? 0 : 1 }} transition={{ duration: 0.35 * k }}>
          <Label x={RT.x + RT.w / 2} y={(RT_ROW(2) + RT_ROW(3)) / 2} size={13} color={C.muted}>
            （ゲートウェイエンドポイントを作ると、ここに経路が入る）
          </Label>
        </motion.g>
        {/* 札は行の背景の枠の 1 内側（字の上下は 4 以上あく） */}
        {step === 1 && <RtTag y1={RT_ROW(2) - RT_BG_UP + 1} y2={RT_ROW(3) - RT_BG_UP + RT_PITCH - 1} text="追加" tone="accent" />}
        {step === 2 && <RtTag y1={RT_ROW(0) - RT_BG_UP + 1} y2={RT_ROW(0) - RT_BG_UP + RT_PITCH - 1} text="ENI 宛て" tone="info" />}

        {/* ---------- 線（箱より先に描いて、箱の後ろを通す） ---------- */}
        <Lane state={s0} k={k}>
          <Wire d={`M${EC2.x} ${EC2_MID}H${L0}V${NAT.y - 2}`} tone="warn" on={on0} />
          <Wire d={`M${L0} ${NAT.y + NAT.h}V${IGW.y - 2}`} tone="warn" on={on0} />
          <Wire d={`M${L0} ${IGW.y + IGW.h}V${CLOUD.y - 2}`} tone="warn" on={on0} />
          <Wire d={`M${L0} ${CLOUD.y + CLOUD.h}V${S3.y - 2}`} tone="warn" on={on0} />
        </Lane>
        <Lane state={s1} k={k}>
          <Wire d={`M${L1} ${EC2.y + EC2.h}V${GEP.y - 2}`} tone="accent" on={on1} />
          <Wire d={`M${L1} ${GEP.y + GEP.h}V${DDB.y - 2}`} tone="accent" on={on1} />
          <Wire d={`M${L1} ${FORK_Y}H160V${S3.y - 2}`} tone="accent" on={on1} />
        </Lane>
        <Lane state={s2} k={k}>
          <Wire d={`M${EC2.x + EC2.w} ${EC2_MID}H${L2}V${ENI.y - 2}`} tone="info" on={on2} />
          <Wire d={`M${L2} ${ENI.y + ENI.h}V${OTHER.y - 2}`} tone="info" on={on2} />
        </Lane>

        {/* ---------- 流れるデータ（説明中の道だけ） ---------- */}
        {!reduced && (
          <g key={step}>
            {on0 && <Flow pts={[[EC2.x, EC2_MID], [L0, EC2_MID], [L0, S3.y + 26]]} tone="warn" />}
            {on1 && (
              <>
                <Flow pts={[[L1, EC2.y + EC2.h], [L1, DDB.y + 26]]} tone="accent" />
                <Flow pts={[[L1, EC2.y + EC2.h], [L1, FORK_Y], [160, FORK_Y], [160, S3.y + 26]]} tone="accent" delay={0.4} />
              </>
            )}
            {on2 && <Flow pts={[[EC2.x + EC2.w, EC2_MID], [L2, EC2_MID], [L2, OTHER.y + 30]]} tone="info" delay={step === 3 ? 0.2 : 0} />}
          </g>
        )}

        {/* ---------- うすくする道の箱・札・番号の下地（線を透かさない） ---------- */}
        <Backing
          rects={[
            { ...NAT, rx: 8 },
            { ...IGW, rx: 8 },
            { ...CLOUD, rx: CLOUD.h / 2 },
            { ...GEP, rx: 8 },
            { ...ENI, rx: 8 },
            pillRect(L1, COST_Y, FREE_W),
            pillRect(L2, PL_Y, PL_W),
            pillRect(L2, COST_Y, PAID_W),
          ]}
          circles={[NUM.n1, NUM.n2, NUM.n3].map((c) => ({ ...c, r: 12.5 }))}
        />

        {/* ---------- 箱 ---------- */}
        <Node
          r={EC2}
          lines={[
            { t: 'Amazon EC2', size: 15 },
            { t: 'S3 などを使いたい', size: 12, bold: false },
          ]}
          tone="accent"
          on={false}
        />

        <Lane state={s0} k={k}>
          <Node
            r={NAT}
            lines={[
              { t: 'NAT ゲートウェイ' },
              { t: step === 3 ? '' : '処理料金がかかる', size: 12, color: on0 ? C.warn : C.muted },
            ]}
            tone="warn"
            on={on0}
          />
          <Node
            r={IGW}
            lines={[{ t: 'インターネット' }, { t: 'ゲートウェイ' }]}
            tone="warn"
            on={on0}
          />
          <g>
            <rect x={CLOUD.x} y={CLOUD.y} width={CLOUD.w} height={CLOUD.h} rx={CLOUD.h / 2} fill={on0 ? C.warnSoft : C.bg} stroke={on0 ? C.warn : C.line} strokeWidth={on0 ? 2.6 : 1.6} strokeDasharray="5 4" />
            <Label x={L0} y={step === 3 ? CLOUD.y + 21 : CLOUD.y + 29} size={14} weight={700}>
              インターネット側
            </Label>
          </g>
          <Num {...NUM.n1} n="1" tone="warn" on={on0} />
        </Lane>

        <Lane state={s1} k={k}>
          <Node
            r={GEP}
            lines={[{ t: 'ゲートウェイ' }, { t: 'エンドポイント' }, { t: 'S3・DynamoDB 用', size: 12, bold: false }]}
            tone="accent"
            on={on1}
          />
          <Num {...NUM.n2} n="2" tone="accent" on={on1} />
          <Pill cx={L1} cy={COST_Y} w={FREE_W} text="追加料金なし" tone="ok" />
        </Lane>

        <Lane state={s2} k={k}>
          <Node
            r={ENI}
            lines={[{ t: 'インターフェイス' }, { t: 'エンドポイント' }, { t: 'ENI 10.0.1.25', size: 13, bold: false, mono: true }]}
            tone="info"
            on={on2}
          />
          <Num {...NUM.n3} n="3" tone="info" on={on2} />
          <Pill cx={L2} cy={PL_Y} w={PL_W} text="AWS PrivateLink" tone="info" />
          <Pill cx={L2} cy={COST_Y} w={PAID_W} text="時間と通信量で料金" tone="amber" />
        </Lane>

        {/* VPC の外のサービス */}
        <Node r={S3} lines={[{ t: 'Amazon S3', size: 15 }]} tone={step === 0 ? 'warn' : 'accent'} on={step === 0 || step === 1 || step === 3} />
        <Node r={DDB} lines={[{ t: 'Amazon DynamoDB', size: 14 }]} tone="accent" on={step === 1 || step === 3} />
        <Node
          r={OTHER}
          lines={[{ t: '多くの AWS サービス' }, { t: '（Amazon SQS など）', size: 12, bold: false }, { t: '他社のサービスも', size: 13 }]}
          tone="info"
          on={step >= 2}
        />

        {/* コマ3：②③はインターネットに出ない。①はうすくした上に、はっきりした文字で「使わない」「通らない」を重ねる。②③の料金の札は残す（③は有料のまま） */}
        {step === 3 && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k }}>
            <Label x={L0} y={NAT.y + 34} size={12} weight={700} color={C.ok}>
              使わない＝費用が減る
            </Label>
            <Label x={L0} y={CLOUD.y + 38} size={12} weight={700} color={C.warn}>
              ✕ 通らない
            </Label>
            <rect x={BANNER.x} y={BANNER.y} width={BANNER.w} height={BANNER.h} rx={12} fill={C.okSoft} stroke={C.ok} strokeWidth={2} />
            <Label x={BANNER.x + BANNER.w / 2} y={BANNER.y + 18} size={13} weight={700}>
              ② も ③ も インターネットに出ない ＝ 安全
            </Label>
            <Label x={BANNER.x + BANNER.w / 2} y={BANNER.y + 35} size={13} weight={700}>
              NAT ゲートウェイの処理料金は不要 ＝ 費用が減る
            </Label>
          </motion.g>
        )}
      </Svg>
    </div>
  )
}
