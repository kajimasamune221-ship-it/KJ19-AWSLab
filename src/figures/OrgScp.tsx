import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * SCP（サービスコントロールポリシー）と IAM の関係（6コマ）。
 * 0 組織のツリー（管理アカウント・OU 本番〈EC 本番・決済〉・OU 開発〈開発〉）
 * → 1 本番 OU に SCP を付ける。OU の中のアカウントすべてに効く（開発 OU には付かない）
 * → 2 SCP は上限を決めるだけで権限は与えない（「実行できる」のバーは空）
 * → 3 IAM のバーを加え、重なった操作だけが実行できる。IAM で許可しても SCP の外は拒否
 * → 4 SCP は管理アカウントには効かない。メンバーアカウントではルートユーザーにも効く
 * → 5 まとめ：SCP＝枠、IAM＝許可。両方そろって初めて実行できる
 *
 * 上段：組織のツリーを字下げした縦の一覧で描く（右側に SCP の例・効く／効かないの注記）。
 * 下段：4 つの操作のチップを並べた見出しのバーの下に、SCP（枠）／IAM（許可）／実行できる（重なり）の 3 本のバーを縦に積み、
 *       同じ列のチップに ○／× を記号で付ける（色は補助）。コマ 3 で IAM のバーが差し込まれ、「実行できる」のバーが下へ動く。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560

// ---------------- 上段：組織のツリー ----------------
interface Node {
  label: string
  /** ラベルのあとに小さく添える */
  sub?: string
  level: 0 | 1 | 2
  kind: 'root' | 'mgmt' | 'ou' | 'member'
  /** 本番 OU の SCP が効く */
  scp?: boolean
}

const NODES: Node[] = [
  { label: '組織（ルート）', level: 0, kind: 'root' },
  { label: '管理アカウント', sub: '（組織を管理する）', level: 1, kind: 'mgmt' },
  { label: 'OU：本番', sub: '（組織単位）', level: 1, kind: 'ou', scp: true },
  { label: 'EC 本番', sub: '（メンバーアカウント）', level: 2, kind: 'member', scp: true },
  { label: '決済', level: 2, kind: 'member', scp: true },
  { label: 'OU：開発', level: 1, kind: 'ou' },
  { label: '開発', level: 2, kind: 'member' },
]
const MGMT = 1
const OU_PROD = 2
const MEMBERS_PROD = [3, 4]
const OU_DEV = 5

const TREE_TOP = 12
const ROW_H = 26
const ROW_GAP = 6
const INDENT = 24
const ROW_X0 = 12
/** 行の箱の右端（右側に注記の場所を空ける） */
const ROW_R = 318
/** 右側の注記の左端 */
const NOTE_X = 330
const rowY = (i: number) => TREE_TOP + i * (ROW_H + ROW_GAP)
const rowX = (n: Node) => ROW_X0 + n.level * INDENT
const midY = (i: number) => rowY(i) + ROW_H / 2
const TREE_BOTTOM = rowY(NODES.length - 1) + ROW_H

// ---------------- 下段：操作の表 ----------------
const OPS = ['S3 を読む', 'EC2 起動・東京', 'EC2 起動・海外', 'CloudTrail 停止']
/** 列ごとの ○（true）／×（false） */
const SCP_OK = [true, true, false, false]
const IAM_OK = [true, true, true, false]
const RUN_OK = [true, true, false, false]
/** IAM では許可しても SCP で拒否される列 */
const DENIED_COL = 2

const BAR_X = 8
const BAR_W = W - 16
const CHIP_X0 = BAR_X + 14
const CHIP_W = 124
const CHIP_GAP = 6
const CHIP_H = 26
const chipX = (i: number) => CHIP_X0 + i * (CHIP_W + CHIP_GAP)

const HEAD_Y = TREE_BOTTOM + 24
const HEAD_H = 36
const BAR_H = 60
const BAR_GAP = 10
const SCP_Y = HEAD_Y + HEAD_H + BAR_GAP
const IAM_Y = SCP_Y + BAR_H + BAR_GAP
/** 「実行できる」のバー：IAM のバーが入る前は IAM の位置、入ったあとはその下 */
const RUN_Y = IAM_Y + BAR_H + BAR_GAP
const RUN_SHIFT = BAR_H + BAR_GAP
const RUN_BOTTOM = RUN_Y + BAR_H
/** 吹き出し（コマ 4）とまとめ（コマ 6）の場所 */
const BUBBLE_Y = RUN_BOTTOM + 10
const BUBBLE_H = 32
const H = BUBBLE_Y + BUBBLE_H + 10

/** 「枠」「許可」の札（バーの右上） */
const TAG_H = 22

/** 出たり消えたりする部品 */
function Fade({ on, k, delay = 0, children }: { on: boolean; k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.35 * k, delay: on ? delay * k : 0 }} style={{ pointerEvents: 'none' }}>
      {children}
    </motion.g>
  )
}

/** 盾の形（SCP の札。横に必ず「SCP」の文字を置く） */
function Shield({ x, y, w, h, color }: { x: number; y: number; w: number; h: number; color: string }) {
  const d = `M${x} ${y}H${x + w}V${y + h * 0.55}Q${x + w} ${y + h * 0.85} ${x + w / 2} ${y + h}Q${x} ${y + h * 0.85} ${x} ${y + h * 0.55}Z`
  return <path d={d} fill={color} />
}

/** SCP の札（盾＋文字）。small はアカウントの行に広がる小さな印 */
function ScpBadge({ x, y, small = false }: { x: number; y: number; small?: boolean }) {
  const w = small ? 46 : 56
  const h = small ? 18 : 20
  const sw = small ? 9 : 11
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={5} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.5} />
      <Shield x={x + 6} y={y + 3.5} w={sw} h={h - 7} color={C.amber} />
      <Label x={x + 6 + sw + 4} y={y + h / 2 + (small ? 4 : 4.5)} size={small ? 11 : 12} weight={700} anchor="start">
        SCP
      </Label>
    </g>
  )
}

/** 木の枝（親の行の下から縦に下ろし、子の行へ横に枝を出す） */
function Branches({ parent, children }: { parent: number; children: number[] }) {
  const p = NODES[parent]
  const vx = rowX(p) + 12
  const last = children[children.length - 1]
  return (
    <g stroke={C.line} strokeWidth={1.5} fill="none">
      <line x1={vx} y1={rowY(parent) + ROW_H} x2={vx} y2={midY(last)} />
      {children.map((c) => (
        <line key={c} x1={vx} y1={midY(c)} x2={rowX(NODES[c])} y2={midY(c)} />
      ))}
    </g>
  )
}

function Row({ n, i, scpOn }: { n: Node; i: number; scpOn: boolean }) {
  const x = rowX(n)
  const y = rowY(i)
  const mgmt = n.kind === 'mgmt'
  const ou = n.kind === 'ou'
  const hl = scpOn && n.scp
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={ROW_R - x}
        height={ROW_H}
        rx={7}
        fill={mgmt ? C.accentSoft : hl ? C.amberSoft : ou ? C.panel : C.bg}
        stroke={mgmt ? C.accent : hl ? C.amber : C.line}
        strokeWidth={mgmt || hl ? 2.2 : 1.4}
      />
      <text x={x + 12} y={y + 18.5} fontSize={n.kind === 'root' || mgmt ? 14 : 13} fontWeight={700} fill={C.fg}>
        {n.label}
        {n.sub && (
          <tspan fontSize={11.5} fontWeight={400} fill={C.muted}>
            {n.sub}
          </tspan>
        )}
      </text>
    </g>
  )
}

/** 横長のバー（見出しの行＋チップの行） */
function Bar({
  y,
  tone,
  title,
  note,
  noteX,
  tag,
  tagW = 40,
  tagOn,
  k,
  children,
}: {
  y: number
  tone: Tone
  title: string
  note?: string
  noteX?: number
  tag?: string
  tagW?: number
  tagOn?: boolean
  k: number
  children?: ReactNode
}) {
  const tagX = BAR_X + BAR_W - 14 - tagW
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={10} fill={C[`${tone}Soft` as const]} fillOpacity={0.45} stroke={C[tone]} strokeWidth={1.8} />
      <Label x={BAR_X + 14} y={y + 19} size={13} weight={700} anchor="start">
        {title}
      </Label>
      {note && noteX !== undefined && (
        <Label x={noteX} y={y + 19} size={11.5} anchor="start" color={C.muted}>
          {note}
        </Label>
      )}
      {tag && (
        <Fade on={!!tagOn} k={k}>
          <rect x={tagX} y={y + 5} width={tagW} height={TAG_H} rx={TAG_H / 2} fill={C[tone]} />
          <Label x={tagX + tagW / 2} y={y + 5 + TAG_H / 2 + 4.5} size={12} weight={700} color={C.bg}>
            {tag}
          </Label>
        </Fade>
      )}
      {children}
    </g>
  )
}

/** ○／× のチップ（記号＋操作の名前）。strong は太枠、dim は拒否された操作の薄い枚 */
function MarkChip({ x, y, ok, label, strong = false, dim = false }: { x: number; y: number; ok: boolean; label: string; strong?: boolean; dim?: boolean }) {
  const tone: Tone = ok ? 'ok' : 'warn'
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={CHIP_W}
        height={CHIP_H}
        rx={7}
        fill={dim ? C.bg : C[`${tone}Soft` as const]}
        stroke={C[tone]}
        strokeWidth={strong ? 3 : 1.5}
        strokeDasharray={dim ? '4 3' : undefined}
      />
      <Label x={x + CHIP_W / 2} y={y + CHIP_H / 2 + 4.5} size={13} weight={700} color={dim ? C.muted : C.fg}>
        {(ok ? '○ ' : '× ') + label}
      </Label>
    </g>
  )
}

export default function OrgScp({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(5, step))
  const scpOn = s >= 1
  const runOn = s >= 2
  const iamOn = s >= 3
  const noteOn = s >= 4
  const final = s === 5
  /** コマ 4〜5：IAM では許可しても SCP で拒否される列を強調 */
  const denyFocus = s === 3 || s === 4
  const chipRowY = (barY: number) => barY + 30

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="AWS Organizations の SCP と IAM の関係：本番 OU に付けた SCP は OU の中のメンバーアカウントすべてに効き、使える操作の上限（枠）を決めるだけで権限は与えない。実行できるのは SCP の枠と IAM の許可が重なった操作だけ。SCP は管理アカウントには効かず、メンバーアカウントではルートユーザーにも効く"
      >
        {/* ---------- 上段：組織のツリー ---------- */}
        <Branches parent={0} children={[MGMT, OU_PROD, OU_DEV]} />
        <Branches parent={OU_PROD} children={MEMBERS_PROD} />
        <Branches parent={OU_DEV} children={[6]} />
        {NODES.map((n, i) => (
          <Row key={n.label} n={n} i={i} scpOn={scpOn} />
        ))}

        {/* コマ 2〜：本番 OU の SCP の札と、その下のアカウントに広がる小さな印 */}
        <Fade on={scpOn} k={k}>
          <ScpBadge x={ROW_R - 8 - 56} y={rowY(OU_PROD) + 3} />
        </Fade>
        {MEMBERS_PROD.map((i, idx) => (
          <Fade key={i} on={scpOn} k={k} delay={0.4 + idx * 0.25}>
            <ScpBadge x={ROW_R - 8 - 46} y={rowY(i) + 4} small />
          </Fade>
        ))}
        <Fade on={scpOn} k={k} delay={0.4}>
          <Label x={ROW_R - 10} y={midY(OU_DEV) + 4} size={11.5} anchor="end" color={C.muted}>
            （SCP なし）
          </Label>
          {/* SCP の例（本番 OU の行の右） */}
          <Label x={NOTE_X} y={rowY(OU_PROD) + 11} size={11.5} anchor="start" color={C.fg}>
            例：東京・大阪以外のリージョンと
          </Label>
          <Label x={NOTE_X} y={rowY(OU_PROD) + 25} size={11.5} anchor="start" color={C.fg}>
            CloudTrail の停止を禁止
          </Label>
        </Fade>

        {/* コマ 5〜：効かない相手・効く相手 */}
        <Fade on={noteOn} k={k}>
          <line x1={ROW_R} y1={midY(MGMT)} x2={NOTE_X} y2={midY(MGMT)} stroke={C.warn} strokeWidth={1.6} />
          <rect x={NOTE_X} y={midY(MGMT) - 12} width={118} height={24} rx={12} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.6} />
          <Label x={NOTE_X + 59} y={midY(MGMT) + 4.5} size={13} weight={700}>
            SCP が効かない
          </Label>
        </Fade>
        <Fade on={noteOn} k={k} delay={0.3}>
          <path
            d={`M${NOTE_X} ${rowY(MEMBERS_PROD[0]) + 3}H${NOTE_X + 7}V${rowY(MEMBERS_PROD[1]) + ROW_H - 3}H${NOTE_X}`}
            fill="none"
            stroke={C.amber}
            strokeWidth={2}
          />
          <Label x={NOTE_X + 16} y={(midY(MEMBERS_PROD[0]) + midY(MEMBERS_PROD[1])) / 2 + 4.5} size={13} weight={700} anchor="start" color={C.amber}>
            ルートユーザーにも効く
          </Label>
        </Fade>

        {/* ---------- 下段：操作の表 ---------- */}
        {/* 見出しのバー：4 つの操作 */}
        <Fade on={scpOn} k={k} delay={0.5}>
          <rect x={BAR_X} y={HEAD_Y} width={BAR_W} height={HEAD_H} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.4} />
          {OPS.map((op, i) => (
            <g key={op}>
              <rect x={chipX(i)} y={HEAD_Y + 5} width={CHIP_W} height={CHIP_H} rx={7} fill={C.bg} stroke={C.line} strokeWidth={1.4} />
              <Label x={chipX(i) + CHIP_W / 2} y={HEAD_Y + 5 + CHIP_H / 2 + 4.5} size={13} weight={700}>
                {op}
              </Label>
            </g>
          ))}
        </Fade>

        {/* SCP が許す範囲（上限） */}
        <Fade on={scpOn} k={k} delay={0.7}>
          <Bar y={SCP_Y} tone="amber" title="SCP が許す範囲（上限）" note="本番 OU のアカウント全部に効く" noteX={BAR_X + 190} tag="枠" tagOn={final} k={k}>
            {OPS.map((op, i) => (
              <MarkChip key={op} x={chipX(i)} y={chipRowY(SCP_Y)} ok={SCP_OK[i]} label={op} strong={denyFocus && i === DENIED_COL} />
            ))}
          </Bar>
        </Fade>

        {/* IAM ポリシーで許可した範囲（コマ 4 で差し込む） */}
        <Fade on={iamOn} k={k} delay={0.25}>
          <Bar y={IAM_Y} tone="info" title="IAM ポリシーで許可した範囲" note="人やロールに付ける" noteX={BAR_X + 200} tag="許可" tagW={48} tagOn={final} k={k}>
            {OPS.map((op, i) => (
              <MarkChip key={op} x={chipX(i)} y={chipRowY(IAM_Y)} ok={IAM_OK[i]} label={op} strong={denyFocus && i === DENIED_COL} />
            ))}
          </Bar>
        </Fade>

        {/* 実行できる＝重なった部分（IAM が入ると下へ動く） */}
        <motion.g initial={false} animate={{ opacity: runOn ? 1 : 0, y: iamOn ? 0 : -RUN_SHIFT }} transition={{ duration: 0.45 * k }} style={{ pointerEvents: 'none' }}>
          <Bar y={RUN_Y} tone="ok" title="実行できる＝重なった部分" k={k}>
            <Fade on={s === 2} k={k} delay={0.3}>
              <Label x={BAR_X + 14} y={chipRowY(RUN_Y) + CHIP_H / 2 + 4.5} size={13} weight={700} anchor="start" color={C.warn}>
                × SCP だけでは何もできない（権限は IAM で与える）
              </Label>
            </Fade>
            <Fade on={iamOn} k={k} delay={0.6}>
              {OPS.map((op, i) => (
                <MarkChip key={op} x={chipX(i)} y={chipRowY(RUN_Y)} ok={RUN_OK[i]} label={op} strong={RUN_OK[i] || (denyFocus && i === DENIED_COL)} dim={!RUN_OK[i]} />
              ))}
            </Fade>
          </Bar>
        </motion.g>

        {/* コマ 4〜5：吹き出し「IAM では許可 → SCP で拒否」（EC2 起動・海外の列） */}
        <Fade on={denyFocus} k={k} delay={0.9}>
          <path
            d={`M${chipX(DENIED_COL) + CHIP_W / 2 - 8} ${BUBBLE_Y}L${chipX(DENIED_COL) + CHIP_W / 2} ${BUBBLE_Y - 8}L${chipX(DENIED_COL) + CHIP_W / 2 + 8} ${BUBBLE_Y}Z`}
            fill={C.warn}
          />
          <rect x={chipX(DENIED_COL) + CHIP_W / 2 - 112} y={BUBBLE_Y} width={224} height={BUBBLE_H} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.8} />
          <Label x={chipX(DENIED_COL) + CHIP_W / 2} y={BUBBLE_Y + BUBBLE_H / 2 + 4.5} size={13} weight={700} color={C.warn}>
            IAM では許可 → SCP で拒否
          </Label>
        </Fade>

        {/* コマ 6：まとめ */}
        <Fade on={final} k={k} delay={0.3}>
          <Label x={W / 2} y={BUBBLE_Y + BUBBLE_H / 2 + 5} size={14} weight={700}>
            枠（SCP）の中で、許可（IAM）された操作だけが実行できる
          </Label>
        </Fade>
      </Svg>
    </div>
  )
}
