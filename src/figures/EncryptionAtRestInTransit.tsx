import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 転送中の暗号化と保管時の暗号化（静的な図）。
 * 上から下への縦の流れ図：利用者（スマホ・PC）→ 筒（転送中の暗号化：TLS／HTTPS）→ アプリ（ロードバランサー・EC2 を 1 つの箱に）
 * → 筒 → 保存先（円柱。外側に錠の帯＝保管時の暗号化：鍵は AWS KMS）。
 * 筒の中を流れるデータは「●●●」の読めない印（ゆっくり下へ流れる。prefers-reduced-motion では止めて描く）。
 * 2 種類の暗号化は色（転送中＝青、保管時＝緑）に加えて、形（筒／帯）と見出しの文字で区別し、
 * 図の下に同じ色・形の印を付けた横長のバーを 2 本積んでまとめる。スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560
/** 流れの中心の x（左に「例：…」の小さな添え書き、右に暗号化の見出しを置くので、少し右寄り） */
const CX = 200
const PIPE_W = 40
/** 右側の見出しの左端（筒の錠の印の右） */
const NOTE_X = CX + 46

/** 利用者 */
const USER_LABEL_Y = 22
const DEVICE_Y = 34
const DEVICE_H = 48
/** 筒 1（利用者 → アプリ） */
const PIPE1 = { y1: DEVICE_Y + DEVICE_H + 4, y2: 180 }
/** アプリ */
const APP = { x: CX - 90, y: PIPE1.y2, w: 180, h: 58 }
/** 筒 2（アプリ → 保存先） */
const PIPE2 = { y1: APP.y + APP.h, y2: APP.y + APP.h + 90 }
/** 保存先（円柱） */
const CYL = { x: CX - 60, y: PIPE2.y2, w: 120, h: 104, ry: 10 }
/** 「保存先」の文字の基準線。上のふた（楕円の下端 CYL.y+20）にかからないよう、字の上端（基準線の約 13 上）を 4 以上下げる */
const CYL_LABEL_Y = CYL.y + 37
const BAND = { x: CYL.x - 10, y: CYL.y + 44, w: CYL.w + 20, h: 22 }
/** まとめのバー */
const BAR_X = 10
const BAR_W = W - 20
const BAR_H = 110
const BAR1_Y = CYL.y + CYL.h + 20
const BAR2_Y = BAR1_Y + BAR_H + 10
const H = BAR2_Y + BAR_H + 10

/** 南京錠の印（まわりに白い丸を敷いて、線や箱の上でも見えるようにする） */
function Lock({ cx, cy, color, s = 18 }: { cx: number; cy: number; color: string; s?: number }) {
  const bw = s
  const bh = s * 0.72
  const by = cy - bh / 2 + s * 0.16
  const r = s * 0.3
  return (
    <g>
      <circle cx={cx} cy={cy} r={s * 0.82} fill={C.bg} stroke={color} strokeWidth={1.5} />
      <path d={`M${cx - r} ${by} v${-s * 0.22} a${r} ${r} 0 0 1 ${2 * r} 0 v${s * 0.22}`} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
      <rect x={cx - bw / 2} y={by} width={bw} height={bh} rx={3} fill={color} />
      <circle cx={cx} cy={by + bh / 2} r={2} fill={C.bg} />
    </g>
  )
}

/** スマホの形 */
function Phone({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={26} height={DEVICE_H} rx={5} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
      <rect x={x + 4} y={y + 6} width={18} height={32} rx={2} fill={C.bg} stroke={C.line} strokeWidth={1} />
      <circle cx={x + 13} cy={y + DEVICE_H - 5} r={1.8} fill={C.fg} />
    </g>
  )
}

/** ノート PC の形（画面＋台） */
function Laptop({ x, y }: { x: number; y: number }) {
  const sw = 60
  const sh = 36
  return (
    <g>
      <rect x={x} y={y + 4} width={sw} height={sh} rx={4} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
      <rect x={x + 5} y={y + 9} width={sw - 10} height={sh - 10} rx={2} fill={C.bg} stroke={C.line} strokeWidth={1} />
      <path d={`M${x - 6} ${y + DEVICE_H} L${x} ${y + sh + 4} H${x + sw} L${x + sw + 6} ${y + DEVICE_H} Z`} fill={C.panel} stroke={C.fg} strokeWidth={1.8} strokeLinejoin="round" />
    </g>
  )
}

/** 筒の中を下へ流れる、読めないデータ（●●●） */
function FlowDots({ y1, y2, k }: { y1: number; y2: number; k: number }) {
  const n = 3
  const gap = 13
  const top = y1 + 16
  const bottom = y2 - 30
  const travel = bottom - top - (n - 1) * gap
  const dots = Array.from({ length: n }, (_, i) => <circle key={i} cx={CX} cy={top + i * gap} r={4.2} fill={C.info} />)
  if (!k) {
    // 動かさないときは筒の中ほどに止めて描く
    return <g transform={`translate(0 ${travel / 2})`}>{dots}</g>
  }
  return (
    <motion.g
      initial={{ y: 0, opacity: 0 }}
      animate={{ y: travel, opacity: [0, 1, 1, 0] }}
      transition={{
        y: { duration: 2.4, ease: 'linear', repeat: Infinity, repeatDelay: 0.4 },
        opacity: { duration: 2.4, times: [0, 0.15, 0.85, 1], repeat: Infinity, repeatDelay: 0.4 },
      }}
    >
      {dots}
    </motion.g>
  )
}

/** 筒（パイプ）。両端に継ぎ目、下端に向きの矢じり、右に錠の印と「転送中の暗号化」の見出し */
function Pipe({ y1, y2, k, example }: { y1: number; y2: number; k: number; example?: string }) {
  const x = CX - PIPE_W / 2
  const mid = (y1 + y2) / 2
  return (
    <g>
      <rect x={x} y={y1} width={PIPE_W} height={y2 - y1} fill={C.infoSoft} stroke={C.info} strokeWidth={2} />
      {/* 筒らしく見せる薄い縦の線 */}
      <line x1={x + 8} y1={y1 + 8} x2={x + 8} y2={y2 - 8} stroke={C.info} strokeOpacity={0.3} strokeWidth={1.5} />
      <line x1={x + PIPE_W - 8} y1={y1 + 8} x2={x + PIPE_W - 8} y2={y2 - 8} stroke={C.info} strokeOpacity={0.3} strokeWidth={1.5} />
      {/* 継ぎ目 */}
      <rect x={x - 4} y={y1} width={PIPE_W + 8} height={8} rx={2} fill={C.info} />
      <rect x={x - 4} y={y2 - 8} width={PIPE_W + 8} height={8} rx={2} fill={C.info} />
      {/* 流れの向き（下へ） */}
      <path d={`M${CX - 7} ${y2 - 22} L${CX + 7} ${y2 - 22} L${CX} ${y2 - 12} Z`} fill={C.info} />
      <FlowDots y1={y1} y2={y2} k={k} />
      {/* 錠の印と見出し */}
      <Lock cx={x + PIPE_W + 2} cy={mid} color={C.info} />
      <Label x={NOTE_X} y={mid - 3} size={15} weight={700} anchor="start" color={C.info}>
        転送中の暗号化
      </Label>
      <Label x={NOTE_X} y={mid + 17} size={14} anchor="start">
        （TLS／HTTPS）
      </Label>
      {example && (
        <Label x={x - 12} y={mid + 5} size={13} anchor="end" color={C.muted}>
          {example}
        </Label>
      )}
    </g>
  )
}

/** まとめのバーの左に置く、筒の小さな印（横向き） */
function MiniPipe({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x + 3} y={y - 7} width={30} height={14} fill={C.infoSoft} stroke={C.info} strokeWidth={1.5} />
      <rect x={x} y={y - 9} width={5} height={18} rx={1} fill={C.info} />
      <rect x={x + 31} y={y - 9} width={5} height={18} rx={1} fill={C.info} />
      {[0, 1, 2].map((i) => (
        <circle key={i} cx={x + 12 + i * 6} cy={y} r={2.2} fill={C.info} />
      ))}
    </g>
  )
}

/** まとめのバーの左に置く、帯を巻いた円柱の小さな印 */
function MiniBand({ x, y }: { x: number; y: number }) {
  const w = 24
  const h = 26
  const ry = 4
  const top = y - h / 2
  return (
    <g>
      <path d={`M${x + 6} ${top + ry} V${top + h - ry} a${w / 2} ${ry} 0 0 0 ${w} 0 V${top + ry}`} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <ellipse cx={x + 6 + w / 2} cy={top + ry} rx={w / 2} ry={ry} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <rect x={x} y={y - 4} width={w + 12} height={9} rx={2} fill={C.okSoft} stroke={C.ok} strokeWidth={1.5} />
    </g>
  )
}

/** まとめのバー（見出しの札＋説明 2 行） */
function SummaryBar({
  y,
  tone,
  title,
  lead,
  lines,
  icon,
}: {
  y: number
  tone: 'info' | 'ok'
  title: string
  lead: string
  lines: [string, string, string]
  icon: 'pipe' | 'band'
}) {
  const color = C[tone]
  const pillX = BAR_X + 56
  const pillW = 116
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={12} fill={C[`${tone}Soft` as const]} stroke={color} strokeWidth={2} />
      {icon === 'pipe' ? <MiniPipe x={BAR_X + 12} y={y + 22} /> : <MiniBand x={BAR_X + 12} y={y + 22} />}
      <rect x={pillX} y={y + 10} width={pillW} height={24} rx={12} fill={color} />
      <Label x={pillX + pillW / 2} y={y + 27} size={14} weight={700} color={C.bg}>
        {title}
      </Label>
      <Label x={pillX + pillW + 10} y={y + 27} size={15} weight={700} anchor="start">
        {lead}
      </Label>
      {lines.map((line, i) => (
        <Label key={i} x={BAR_X + 12} y={y + 56 + i * 21} size={14} anchor="start">
          {line}
        </Label>
      ))}
    </g>
  )
}

export default function EncryptionAtRestInTransit(_: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="利用者からアプリ、アプリから保存先へ流れるデータは筒（TLS／HTTPS）で転送中に暗号化し、保存先（S3・RDS など）に置いたデータは錠の帯（鍵は AWS KMS）で保管時に暗号化する図"
      >
        {/* ---------- 利用者 ---------- */}
        <Label x={CX} y={USER_LABEL_Y} size={15} weight={700}>
          利用者（スマホ・PC）
        </Label>
        <Phone x={CX - 52} y={DEVICE_Y} />
        <Laptop x={CX - 16} y={DEVICE_Y} />

        {/* ---------- 筒 1：利用者 → アプリ ---------- */}
        <Pipe y1={PIPE1.y1} y2={PIPE1.y2} k={k} example="例：ログインの画面" />

        {/* ---------- アプリ ---------- */}
        <rect x={APP.x} y={APP.y} width={APP.w} height={APP.h} rx={8} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={CX} y={APP.y + 25} size={16} weight={700}>
          アプリ
        </Label>
        <Label x={CX} y={APP.y + 46} size={14} color={C.muted}>
          ロードバランサー・EC2
        </Label>

        {/* ---------- 筒 2：アプリ → 保存先 ---------- */}
        <Pipe y1={PIPE2.y1} y2={PIPE2.y2} k={k} />

        {/* ---------- 保存先（円柱）と錠の帯 ---------- */}
        <path
          d={`M${CYL.x} ${CYL.y + CYL.ry} V${CYL.y + CYL.h - CYL.ry} a${CYL.w / 2} ${CYL.ry} 0 0 0 ${CYL.w} 0 V${CYL.y + CYL.ry}`}
          fill={C.panel}
          stroke={C.fg}
          strokeWidth={1.8}
        />
        <ellipse cx={CX} cy={CYL.y + CYL.ry} rx={CYL.w / 2} ry={CYL.ry} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={CX} y={CYL_LABEL_Y} size={15} weight={700}>
          保存先
        </Label>
        <rect x={BAND.x} y={BAND.y} width={BAND.w} height={BAND.h} rx={4} fill={C.okSoft} stroke={C.ok} strokeWidth={2} />
        <Label x={CX} y={BAND.y + BAND.h + 21} size={14}>
          例：S3・RDS
        </Label>
        <Lock cx={BAND.x + BAND.w} cy={BAND.y + BAND.h / 2} color={C.ok} />
        <Label x={BAND.x + BAND.w + 24} y={BAND.y + BAND.h / 2 - 3} size={15} weight={700} anchor="start" color={C.ok}>
          保管時の暗号化
        </Label>
        <Label x={BAND.x + BAND.w + 24} y={BAND.y + BAND.h / 2 + 17} size={14} anchor="start">
          （鍵の管理は AWS KMS など）
        </Label>
        <Label x={BAND.x - 10} y={BAND.y + BAND.h / 2 + 5} size={13} anchor="end" color={C.muted}>
          例：注文のデータ
        </Label>

        {/* ---------- まとめ ---------- */}
        <SummaryBar
          y={BAR1_Y}
          tone="info"
          icon="pipe"
          title="転送中の暗号化"
          lead="＝ 動いているデータを守る"
          lines={[
            '動いているデータを、通り道で盗み見されないように守る（筒の印）',
            'TLS／HTTPS で通信を暗号化する',
            'HTTPS の証明書は AWS Certificate Manager（ACM）で用意できる',
          ]}
        />
        <SummaryBar
          y={BAR2_Y}
          tone="ok"
          icon="band"
          title="保管時の暗号化"
          lead="＝ 置いてあるデータを守る"
          lines={[
            'ディスク（EBS）・バケット（S3）・データベース（RDS）に',
            '置いたデータを守る（帯の印）。鍵は AWS KMS で管理できる',
            '（専用のハードウェアで鍵を持つなら AWS CloudHSM）',
          ]}
        />
      </Svg>
    </div>
  )
}
