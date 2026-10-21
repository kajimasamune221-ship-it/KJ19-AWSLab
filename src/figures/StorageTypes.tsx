import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * ストレージの3種類（4コマ）。
 * 0 ブロック（Amazon EBS）→ 1 ファイル（Amazon EFS）→ 2 オブジェクト（Amazon S3）→ 3 使い分け
 *
 * スマホで横にスクロールしなくても読めるよう、仕様の「3列」を上から下への3段に積む。
 * 段1：AZ-a の中で EC2 1台に EBS ボリュームを付ける。別の AZ の EC2 には付けられない（×と文字）
 * 段2：AZ-a・AZ-c の EC2 3台が、1つの共有フォルダ（EFS）を同時につかむ
 * 段3：インターネットから PUT／GET の矢印で、バケット（S3）のオブジェクト（キー名つき）を出し入れする
 * コマごとに1段ずつ強調し、まだ説明していない段はうすくする。最後のコマで各段に「使い分け」の札を出す
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const L = 22 // 段の中身の左端
const R = 538 // 段の中身の右端
const GAP = 10

const BAND_H = [170, 220, 220]
const BAND_Y = [8, 8 + BAND_H[0] + GAP, 8 + BAND_H[0] + GAP + BAND_H[1] + GAP]
const H = BAND_Y[2] + BAND_H[2] + 8

interface Kind {
  title: string
  service: string
  desc: string
  use: string
  tone: Tone
}

const KINDS: Kind[] = [
  { title: 'ブロックストレージ', service: 'Amazon EBS', desc: '1台の EC2 に付ける、仮想のハードディスク', use: 'OS やデータベースのディスク', tone: 'amber' },
  { title: 'ファイルストレージ', service: 'Amazon EFS', desc: '複数の EC2 から同時に使える、共有フォルダ', use: '共有フォルダ（複数の EC2 で同じファイル）', tone: 'info' },
  { title: 'オブジェクトストレージ', service: 'Amazon S3', desc: 'ファイルを「バケット」に置き、URL（API）で出し入れする', use: '画像・バックアップ・静的サイト', tone: 'ok' },
]

/** 段の枠と見出し。強調中は色の枠、まだ説明していない段はうすくする */
function Band({ i, step, k, children }: { i: number; step: number; k: number; children: ReactNode }) {
  const kind = KINDS[i]
  const y = BAND_Y[i]
  const h = BAND_H[i]
  const active = step === i || step === 3
  const future = step < i
  const tone = C[kind.tone]
  return (
    <motion.g initial={false} animate={{ opacity: future ? 0.3 : 1 }} transition={{ duration: 0.35 * k }}>
      <rect
        x={8}
        y={y}
        width={W - 16}
        height={h}
        rx={14}
        fill={active ? C.panel : C.bg}
        stroke={active ? tone : C.line}
        strokeWidth={step === i ? 3 : active ? 2 : 1.2}
      />
      {/* 番号の丸 */}
      <circle cx={L + 13} cy={y + 24} r={13} fill={active ? tone : C.panel} stroke={tone} strokeWidth={1.5} />
      <Label x={L + 13} y={y + 29} size={14} weight={700} color={active ? C.bg : C.fg}>
        {String(i + 1)}
      </Label>
      <text x={L + 34} y={y + 30} fontSize={16} fontWeight={700} fill={C.fg}>
        {kind.title}
        <tspan fill={tone} dx={4}>
          （{kind.service}）
        </tspan>
      </text>
      {step === 3 ? (
        <UsePill i={i} k={k} />
      ) : (
        <Label x={L + 34} y={y + 52} size={15} anchor="start" color={C.muted}>
          {kind.desc}
        </Label>
      )}
      {children}
    </motion.g>
  )
}

/** 最後のコマで、見出しの下の説明の代わりに出す「使い分け」の札 */
function UsePill({ i, k }: { i: number; k: number }) {
  const kind = KINDS[i]
  const y = BAND_Y[i] + 36
  return (
    <motion.g key={`use-${i}`} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: i * 0.45 * k }}>
      <rect x={L + 30} y={y} width={R - L - 30} height={24} rx={12} fill={C[`${kind.tone}Soft` as const]} stroke={C[kind.tone]} strokeWidth={2} />
      <text x={L + 42} y={y + 17} fontSize={14} fontWeight={700} fill={C.fg}>
        使い分け
        <tspan dx={6} fill={C[kind.tone]}>
          →
        </tspan>
        <tspan dx={6}>{kind.use}</tspan>
      </text>
    </motion.g>
  )
}

/** AZ の点線の枠（左上に名前） */
function AzFrame({ x, y, w, h, name }: { x: number; y: number; w: number; h: number; name: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 5" />
      <Label x={x + 10} y={y + 18} size={13} weight={700} anchor="start" color={C.muted}>
        {name}
      </Label>
    </g>
  )
}

/** EC2 の箱 */
function Ec2({ x, y, w, h, sub, tone, on, dim = false }: { x: number; y: number; w: number; h: number; sub?: string; tone: Tone; on: boolean; dim?: boolean }) {
  return (
    <g opacity={dim ? 0.45 : 1}>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={on ? C.bg : C.panel} stroke={on ? C[tone] : C.line} strokeWidth={on ? 2 : 1.5} strokeDasharray={dim ? '5 4' : undefined} />
      <Label x={x + w / 2} y={y + (sub ? h / 2 - 2 : h / 2 + 5)} size={14} weight={700}>
        EC2
      </Label>
      {sub && (
        <Label x={x + w / 2} y={y + h / 2 + 15} size={13} color={C.muted}>
          {sub}
        </Label>
      )}
    </g>
  )
}

/** ディスク（円柱） */
function Disk({ x, y, w, h, on }: { x: number; y: number; w: number; h: number; on: boolean }) {
  const ry = 8
  const fill = on ? C.amberSoft : C.panel
  const stroke = on ? C.amber : C.line
  return (
    <g>
      <path d={`M${x} ${y + ry}V${y + h - ry}a${w / 2} ${ry} 0 0 0 ${w} 0V${y + ry}`} fill={fill} stroke={stroke} strokeWidth={2} />
      <ellipse cx={x + w / 2} cy={y + ry} rx={w / 2} ry={ry} fill={fill} stroke={stroke} strokeWidth={2} />
      <Label x={x + w / 2} y={y + h / 2 + 6} size={15} weight={700}>
        EBS
      </Label>
      <Label x={x + w / 2} y={y + h / 2 + 24} size={13}>
        ボリューム
      </Label>
    </g>
  )
}

// ---------------- 段1：EBS ----------------
function EbsBand({ step, k }: { step: number; k: number }) {
  const t = BAND_Y[0]
  const on = step === 0 || step === 3
  const now = step === 0 && k > 0
  const fy = t + 68
  const fh = 92
  const ec2 = { x: L + 16, y: fy + 28, w: 92, h: 54 }
  const disk = { x: 204, y: fy + 22, w: 74, h: 62 }
  const lineY = ec2.y + ec2.h / 2
  const other = { x: 418, y: fy + 26, w: 96, h: 36 }
  const crossX = 346
  const crossY = other.y + other.h / 2
  return (
    <g>
      <AzFrame x={L} y={fy} w={274} h={fh} name="AZ-a" />
      <AzFrame x={306} y={fy} w={R - 306} h={fh} name="AZ-c" />
      <Ec2 {...ec2} sub="インスタンス" tone="amber" on={on} />
      {/* アタッチ（接続） */}
      <motion.line
        key={`attach-${step}`}
        x1={ec2.x + ec2.w}
        y1={lineY}
        x2={disk.x}
        y2={lineY}
        stroke={on ? C.amber : C.line}
        strokeWidth={4}
        initial={{ pathLength: now ? 0 : 1 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.3 * k, delay: 0.4 * k }}
      />
      <Label x={(ec2.x + ec2.w + disk.x) / 2} y={lineY - 10} size={13} weight={700} color={on ? C.amber : C.muted}>
        アタッチ
      </Label>
      <motion.g key={`disk-${step}`} initial={{ x: now ? 50 : 0, opacity: now ? 0 : 1 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.4 * k }}>
        <Disk {...disk} on={on} />
      </motion.g>

      {/* 別の AZ の EC2 には付けられない */}
      <line x1={disk.x + disk.w} y1={crossY} x2={other.x - 2} y2={crossY} stroke={on ? C.warn : C.line} strokeWidth={2} strokeDasharray="5 4" />
      <circle cx={crossX} cy={crossY} r={11} fill={C.bg} stroke={on ? C.warn : C.line} strokeWidth={2} />
      <path d={`M${crossX - 5} ${crossY - 5}l10 10M${crossX + 5} ${crossY - 5}l-10 10`} stroke={on ? C.warn : C.muted} strokeWidth={2.4} strokeLinecap="round" />
      <Ec2 {...other} tone="amber" on={false} dim />
      <Label x={(306 + R) / 2} y={fy + 78} size={13} weight={700} color={on ? C.warn : C.muted}>
        × 別の AZ の EC2 には付けられない
      </Label>
    </g>
  )
}

// ---------------- 段2：EFS ----------------
function EfsBand({ step, k }: { step: number; k: number }) {
  const t = BAND_Y[1]
  const on = step === 1 || step === 3
  const now = step === 1 && k > 0
  const fy = t + 68
  const fh = 66
  const ey = fy + 24
  const eh = 34
  const ec2s = [
    { x: L + 18, w: 96 },
    { x: L + 140, w: 96 },
    { x: 372, w: 96 },
  ]
  const folder = { x: 150, y: fy + fh + 24, w: 260, h: 54 }
  const targets = [folder.x + 40, folder.x + folder.w / 2, folder.x + folder.w - 40]
  // 矢印の先：タブ（左から 76 まで）の上の辺は folder.y、それより右の上の辺は folder.y + 8
  const tipY = targets.map((x) => (x <= folder.x + 76 ? folder.y - 2 : folder.y + 6))
  return (
    <g>
      <AzFrame x={L} y={fy} w={262} h={fh} name="AZ-a" />
      <AzFrame x={296} y={fy} w={R - 296} h={fh} name="AZ-c" />
      {ec2s.map((e, i) => (
        <Ec2 key={i} x={e.x} y={ey} w={e.w} h={eh} tone="info" on={on} />
      ))}
      {/* 3台から共有フォルダへ（同時に読み書き） */}
      {ec2s.map((e, i) => (
        <motion.line
          key={`l-${step}-${i}`}
          x1={e.x + e.w / 2}
          y1={ey + eh}
          x2={targets[i]}
          y2={tipY[i]}
          stroke={on ? C.info : C.line}
          strokeWidth={on ? 3 : 1.8}
          markerEnd={`url(#${on ? 'arrow-info' : 'arrow'})`}
          markerStart={`url(#${on ? 'arrow-info' : 'arrow'})`}
          initial={{ opacity: now ? 0 : 1 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35 * k, delay: (0.5 + i * 0.35) * k }}
        />
      ))}
      {/* 共有フォルダ（タブつきのフォルダの形） */}
      <motion.g key={`folder-${step}`} initial={{ opacity: now ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
        <path
          d={`M${folder.x} ${folder.y + 8}v-8h76l8 8h${folder.w - 84}v${folder.h}h-${folder.w}z`}
          fill={on ? C.infoSoft : C.panel}
          stroke={on ? C.info : C.line}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <Label x={folder.x + folder.w / 2} y={folder.y + 29} size={15} weight={700}>
          EFS ファイルシステム
        </Label>
        <Label x={folder.x + folder.w / 2} y={folder.y + 47} size={13}>
          共有フォルダ（/shared）
        </Label>
      </motion.g>
      <Label x={L} y={folder.y + 24} size={14} weight={700} anchor="start" color={on ? C.info : C.muted}>
        3台から
      </Label>
      <Label x={L} y={folder.y + 43} size={14} weight={700} anchor="start" color={on ? C.info : C.muted}>
        同時に読み書き
      </Label>
      <Label x={R} y={folder.y + 24} size={14} weight={700} anchor="end" color={on ? C.info : C.muted}>
        複数の AZ
      </Label>
      <Label x={R} y={folder.y + 43} size={14} weight={700} anchor="end" color={on ? C.info : C.muted}>
        から使える
      </Label>
    </g>
  )
}

// ---------------- 段3：S3 ----------------
const OBJECTS = ['img/cat.jpg', 'db/0401.bak', 'index.html', 'log/app.log']

/** 矢印の上を動く札（PUT・GET） */
function Packet({ from, to, y, label, delay, k }: { from: number; to: number; y: number; label: string; delay: number; k: number }) {
  if (!k) return null
  const w = 40
  const h = 20
  const t = { duration: 0.9, delay, ease: 'easeInOut' as const }
  return (
    <motion.g
      initial={{ x: from - w / 2, y: y - h / 2, opacity: 0 }}
      animate={{ x: to - w / 2, y: y - h / 2, opacity: [0, 1, 1, 0] }}
      transition={{ x: t, y: t, opacity: { duration: 1, delay, times: [0, 0.15, 0.85, 1] } }}
    >
      <rect width={w} height={h} rx={5} fill={C.ok} />
      <text x={w / 2} y={h / 2 + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        {label}
      </text>
    </motion.g>
  )
}

function S3Band({ step, k }: { step: number; k: number }) {
  const t = BAND_Y[2]
  const on = step === 2 || step === 3
  const now = step === 2 && k > 0
  // 「インターネット」（14・太字）の左右に 8 以上あける幅。角の丸みは字の高さにかからない大きさ
  const net = { x: L, y: t + 80, w: 122, h: 74, rx: 18 }
  const b = { x: 244, y: t + 70, w: R - 244, h: 120 }
  const putY = net.y + 22
  const getY = net.y + net.h - 22
  const ax1 = net.x + net.w + 2
  const ax2 = b.x + 4
  const taper = 9
  const chipW = 132
  const chipH = 24
  const chipX = [b.x + 12, b.x + 12 + chipW + 8]
  const chipY = [b.y + 40, b.y + 40 + chipH + 6]
  const tone = on ? C.ok : C.line
  return (
    <g>
      {/* インターネット（利用者・アプリ） */}
      <rect x={net.x} y={net.y} width={net.w} height={net.h} rx={net.rx} fill={on ? C.bg : C.panel} stroke={tone} strokeWidth={2} />
      <Label x={net.x + net.w / 2} y={net.y + 33} size={14} weight={700}>
        インターネット
      </Label>
      <Label x={net.x + net.w / 2} y={net.y + 52} size={13} color={C.muted}>
        利用者・アプリ
      </Label>

      {/* PUT（置く）・GET（取る） */}
      <line x1={ax1} y1={putY} x2={ax2} y2={putY} stroke={tone} strokeWidth={on ? 3 : 1.8} markerEnd={`url(#${on ? 'arrow-ok' : 'arrow'})`} />
      <line x1={ax2} y1={getY} x2={ax1} y2={getY} stroke={tone} strokeWidth={on ? 3 : 1.8} markerEnd={`url(#${on ? 'arrow-ok' : 'arrow'})`} />
      <Label x={(ax1 + ax2) / 2} y={putY - 15} size={13} weight={700} color={on ? C.ok : C.muted}>
        PUT（置く）
      </Label>
      <Label x={(ax1 + ax2) / 2} y={getY + 26} size={13} weight={700} color={on ? C.ok : C.muted}>
        GET（取る）
      </Label>

      {/* バケット（下が少しすぼまった入れ物） */}
      <path
        d={`M${b.x} ${b.y + 8}L${b.x + taper} ${b.y + b.h}H${b.x + b.w - taper}L${b.x + b.w} ${b.y + 8}`}
        fill={on ? C.okSoft : C.panel}
        stroke={tone}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <ellipse cx={b.x + b.w / 2} cy={b.y + 8} rx={b.w / 2} ry={8} fill={on ? C.okSoft : C.panel} stroke={tone} strokeWidth={2} />
      <Label x={b.x + 16} y={b.y + 33} size={14} weight={700} anchor="start">
        バケット
      </Label>
      <Label x={b.x + b.w - 14} y={b.y + 33} size={13} anchor="end" color={C.fg}>
        中身＝キー名つきのオブジェクト
      </Label>
      {OBJECTS.map((o, i) => {
        const x = chipX[i % 2]
        const y = chipY[Math.floor(i / 2)]
        return (
          <motion.g key={`${o}-${step}`} initial={{ opacity: now ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: (0.3 + i * 0.2) * k }}>
            <rect x={x} y={y} width={chipW} height={chipH} rx={5} fill={C.bg} stroke={tone} strokeWidth={1.5} />
            {/* ファイルの角の折れ */}
            <path d={`M${x + 8} ${y + 5}h8l4 4v10h-12z`} fill="none" stroke={tone} strokeWidth={1.3} />
            <Label x={x + 26} y={y + 17} size={13} anchor="start" mono>
              {o}
            </Label>
          </motion.g>
        )
      })}
      <Label x={b.x + b.w / 2} y={b.y + b.h - 8} size={13} color={C.muted}>
        …ほか多数
      </Label>

      {/* 特徴 */}
      <text x={L} y={t + 210} fontSize={14} fontWeight={700} fill={on ? C.fg : C.muted}>
        ・容量の上限を気にせず使える
        <tspan dx={12}>・耐久性 99.999999999%（イレブンナイン）</tspan>
      </text>

      {step === 2 && (
        <g key="packets">
          <Packet from={ax1 + 22} to={ax2 - 22} y={putY} label="PUT" delay={1.0} k={k} />
          <Packet from={ax2 - 22} to={ax1 + 22} y={getY} label="GET" delay={2.0} k={k} />
        </g>
      )}
    </g>
  )
}

export default function StorageTypes({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(3, step))
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="ストレージの3種類：ブロックストレージ（Amazon EBS）は1台の EC2 に付けるディスクで同じ AZ の中で使う。ファイルストレージ（Amazon EFS）は複数の EC2 が複数の AZ から同時に使う共有フォルダ。オブジェクトストレージ（Amazon S3）はバケットにキー名つきのオブジェクトを置き、インターネットから API で出し入れする"
      >
        <Band i={0} step={s} k={k}>
          <EbsBand step={s} k={k} />
        </Band>
        <Band i={1} step={s} k={k}>
          <EfsBand step={s} k={k} />
        </Band>
        <Band i={2} step={s} k={k}>
          <S3Band step={s} k={k} />
        </Band>
      </Svg>
    </div>
  )
}
