import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * セキュリティのサービスの地図（静的な図）。
 * 左：通り道（インターネット → 入口〈エッジ〉の AWS Shield・AWS WAF → VPC のネットワーク ACL・セキュリティグループ → Amazon EC2 → Amazon S3）。
 * 右：そのまわりの道具。見張る道具（Amazon GuardDuty・Amazon Inspector・Amazon Macie・AWS Security Hub・Amazon Detective）と
 *     鍵の道具（AWS KMS・AWS Secrets Manager・AWS Certificate Manager）を、関係する通り道の部分と同じ高さに置き、点線でつなぐ
 *     （線が交差しないように、右の列は「つなぐ相手」の高さの順に並べる）。
 * 道具の種類は色だけでなく「防ぐ」「見張る」「鍵」の札の文字でも示す。
 * Amazon S3 は VPC の中には置けないサービスなので、VPC の枠の外に描く。
 * AWS Certificate Manager は入口（CloudFront・ALB など HTTPS を受ける所）全体に関係するので、点線は入口の枠の見出しの高さにつなぐ（AWS Shield とは関係が無い）。
 * いちばん下：GuardDuty・Inspector・Macie の結果を Security Hub に集め、Detective で原因を調べる。
 * 通り道（いちばん下が S3）の続きに見えないよう、見出し「見張る道具の結果を集めて、調べる」つきの区切り線の下に置く。
 * スマホでは図が約 0.57 倍に縮むので、役割を言う本文の文字は 13 にそろえる。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

type Group = 'guard' | 'watch' | 'key'
const GROUP_TONE = { guard: 'accent', watch: 'info', key: 'amber' } as const
const GROUP_TEXT: Record<Group, string> = { guard: '防ぐ', watch: '見張る', key: '鍵' }

const W = 560

// ---------------- 左：通り道 ----------------
const PATH_X = 10
const PATH_R = 242
const PATH_W = PATH_R - PATH_X
const PATH_CX = (PATH_X + PATH_R) / 2

const NET = { x: 46, y: 10, w: 160, h: 48 }
const EDGE = { x: PATH_X, y: 86, w: PATH_W, h: 138 }
const SHIELD = { x: 22, y: 120, w: 208, h: 44 }
const WAF = { x: 22, y: 172, w: 208, h: 44 }
const VPC = { x: PATH_X, y: 252, w: PATH_W, h: 236 }
/**
 * ネットワーク ACL は「サブネットの門番」なので、サブネットの点線の枠の上の辺にまたがる門として描く
 * （枠の上の辺は ACL の箱の後ろに隠れる。枠は ACL の箱より左右 4 ずつ内側。枠の線と箱の線が二重に見えないように。
 * ACL の箱の右の辺は、GuardDuty の点線の端の点〈VPC の枠の上〉から 5 あける）
 */
const NACL = { x: 20, y: 284, w: 212, h: 42 }
const SUBNET = { x: NACL.x + 4, y: NACL.y + NACL.h / 2, w: NACL.w - 8, h: 480 - (NACL.y + NACL.h / 2) }
const SG = { x: 36, y: 338, w: 180, h: 118 }
const EC2 = { x: 66, y: 384, w: 120, h: 48 }
const S3 = { x: 62, y: 524, w: 128, h: 62 }

// ---------------- 右：まわりの道具 ----------------
const TOOL_X = 268
const TOOL_W = 268
const TOOL_R = TOOL_X + TOOL_W
const BAR_H = 52
/** 見張る道具の結果を Security Hub へ集める線（右端の縦の線） */
const BUS_X = 548

interface Tool {
  name: string
  desc: string
  group: Group
  y: number
  /** 点線でつなぐ相手の点（通り道の側） */
  to?: { x: number; y: number }
  /** Security Hub に結果を送るか */
  report?: boolean
}

const TOOLS: Tool[] = [
  { name: 'AWS Certificate Manager', desc: 'HTTPS の証明書を発行・更新', group: 'key', y: 82, to: { x: EDGE.x + EDGE.w, y: EDGE.y + 19 } },
  { name: 'Amazon GuardDuty', desc: 'ログを分析して脅威を検出', group: 'watch', y: 262, to: { x: VPC.x + VPC.w, y: 288 }, report: true },
  { name: 'Amazon Inspector', desc: 'EC2 などの脆弱性を検査', group: 'watch', y: 322, to: { x: EC2.x + EC2.w, y: EC2.y + 14 }, report: true },
  { name: 'AWS Secrets Manager', desc: 'DB のパスワードなどを保管', group: 'key', y: 382, to: { x: EC2.x + EC2.w, y: EC2.y + 34 } },
  { name: 'Amazon Macie', desc: 'S3 の機密データを発見', group: 'watch', y: 500, to: { x: S3.x + S3.w - 6, y: S3.y + 20 }, report: true },
  { name: 'AWS KMS', desc: '暗号化の鍵を作って管理', group: 'key', y: 560, to: { x: S3.x + S3.w - 10, y: S3.y + 46 } },
]

/** 通り道と、集めて調べる部分の区切り線（見出しつき） */
const SEP_Y = 628
const HUB = { x: TOOL_X, y: SEP_Y + 18, w: BUS_X + 8 - TOOL_X, h: BAR_H }
const DETECTIVE = { x: PATH_X, y: HUB.y, w: 208, h: BAR_H }
const H = HUB.y + HUB.h + 10

/** 種類の札（「防ぐ」「見張る」「鍵」） */
function Tag({ x, y, group }: { x: number; y: number; group: Group }) {
  const tone = GROUP_TONE[group]
  const w = group === 'watch' ? 52 : 40
  return (
    <g>
      <rect x={x - w} y={y} width={w} height={20} rx={10} fill={C[tone]} />
      <Label x={x - w / 2} y={y + 14.5} size={12} weight={700} color={C.bg}>
        {GROUP_TEXT[group]}
      </Label>
    </g>
  )
}

/** 名前と一言の箱（右上に種類の札） */
function ToolBar({ x, y, w, name, desc, group, nameSize = 14 }: { x: number; y: number; w: number; name: string; desc: string; group: Group; nameSize?: number }) {
  const tone = GROUP_TONE[group]
  return (
    <g>
      <rect x={x} y={y} width={w} height={BAR_H} rx={8} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.8} />
      <Label x={x + 10} y={y + 21} size={nameSize} anchor="start" weight={700}>
        {name}
      </Label>
      <Label x={x + 10} y={y + 41} size={13} anchor="start">
        {desc}
      </Label>
      <Tag x={x + w - 6} y={y + 6} group={group} />
    </g>
  )
}

/** 通り道の中の「防ぐ」部品（名前と一言） */
function Guard({ x, y, w, h, name, desc }: { x: number; y: number; w: number; h: number; name: string; desc: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
      <Label x={x + 10} y={y + 19} size={14} anchor="start" weight={700}>
        {name}
      </Label>
      <Label x={x + 10} y={y + 37} size={13} anchor="start">
        {desc}
      </Label>
    </g>
  )
}

/** 枠（入口・VPC）の見出し */
function FrameTitle({ x, y, children, tag }: { x: number; y: number; children: ReactNode; tag?: { x: number; group: Group } }) {
  return (
    <g>
      <Label x={x} y={y} size={14} anchor="start" weight={700}>
        {children}
      </Label>
      {tag && <Tag x={tag.x} y={y - 14} group={tag.group} />}
    </g>
  )
}

/** 下向きの矢印（通り道） */
function Down({ y1, y2, x = PATH_CX }: { y1: number; y2: number; x?: number }) {
  return <line x1={x} y1={y1} x2={x} y2={y2 - 2} stroke={C.fg} strokeWidth={2.5} markerEnd="url(#arrow)" />
}

export default function SecurityServicesMap(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="AWS のセキュリティのサービスの地図：インターネットから入口（AWS Shield・AWS WAF）、VPC（ネットワーク ACL・セキュリティグループ）、Amazon EC2・Amazon S3 への通り道と、そのまわりの見張る道具・鍵の道具"
        minWidth={0}
      >
        {/* ---------- 凡例 ---------- */}
        {(['guard', 'watch', 'key'] as Group[]).map((g, i) => {
          const y = 8 + i * 22
          const text = g === 'guard' ? '通り道で攻撃を止める' : g === 'watch' ? '問題を見つける・調べる' : '暗号の鍵・秘密を守る'
          return (
            <g key={g}>
              <Tag x={TOOL_X + 52} y={y} group={g} />
              <Label x={TOOL_X + 62} y={y + 15} size={13} anchor="start">
                {text}
              </Label>
            </g>
          )
        })}

        {/* ---------- 通り道 ---------- */}
        <rect x={NET.x} y={NET.y} width={NET.w} height={NET.h} rx={24} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={PATH_CX} y={NET.y + 21} size={15} weight={700}>
          インターネット
        </Label>
        <Label x={PATH_CX} y={NET.y + 39} size={13}>
          利用者・攻撃者
        </Label>
        <Down y1={NET.y + NET.h} y2={EDGE.y} />

        {/* 入口（エッジ） */}
        <rect x={EDGE.x} y={EDGE.y} width={EDGE.w} height={EDGE.h} rx={12} fill="none" stroke={C.fg} strokeWidth={1.8} />
        <FrameTitle x={EDGE.x + 12} y={EDGE.y + 23} tag={{ x: EDGE.x + EDGE.w - 8, group: 'guard' }}>
          入口（エッジ）
        </FrameTitle>
        <Guard {...SHIELD} name="AWS Shield" desc="DDoS 攻撃から守る" />
        <Guard {...WAF} name="AWS WAF" desc="Web 攻撃を遮断する" />
        <Down y1={EDGE.y + EDGE.h} y2={VPC.y} />

        {/* VPC */}
        <rect x={VPC.x} y={VPC.y} width={VPC.w} height={VPC.h} rx={12} fill="none" stroke={C.fg} strokeWidth={1.8} />
        <FrameTitle x={VPC.x + 12} y={VPC.y + 23} tag={{ x: VPC.x + VPC.w - 8, group: 'guard' }}>
          VPC
        </FrameTitle>
        <rect x={SUBNET.x} y={SUBNET.y} width={SUBNET.w} height={SUBNET.h} rx={8} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 4" />
        {/* 枠の名前は右下に置く（左下は EC2 → S3 の線が通る） */}
        <Label x={SUBNET.x + SUBNET.w - 8} y={SUBNET.y + SUBNET.h - 8} size={12} anchor="end" color={C.muted}>
          サブネット
        </Label>
        <Guard {...NACL} name="ネットワーク ACL" desc="サブネットの門番" />
        <rect x={SG.x} y={SG.y} width={SG.w} height={SG.h} rx={12} fill="none" stroke={C.accent} strokeWidth={2.5} />
        <Label x={SG.x + SG.w / 2} y={SG.y + 19} size={14} weight={700}>
          セキュリティグループ
        </Label>
        <Label x={SG.x + SG.w / 2} y={SG.y + 37} size={13} color={C.fg}>
          インスタンスの門番
        </Label>
        <rect x={EC2.x} y={EC2.y} width={EC2.w} height={EC2.h} rx={8} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={EC2.x + EC2.w / 2} y={EC2.y + 21} size={14} weight={700}>
          Amazon EC2
        </Label>
        <Label x={EC2.x + EC2.w / 2} y={EC2.y + 39} size={13}>
          Web サーバー
        </Label>

        {/* EC2 → S3 */}
        <Down y1={EC2.y + EC2.h} y2={S3.y} x={EC2.x + 30} />
        <Label x={EC2.x + 40} y={VPC.y + VPC.h + 22} size={13} anchor="start">
          データを保存
        </Label>

        {/* S3（バケットの形。VPC の外） */}
        <path
          d={`M${S3.x} ${S3.y + 8}L${S3.x + 10} ${S3.y + S3.h}H${S3.x + S3.w - 10}L${S3.x + S3.w} ${S3.y + 8}`}
          fill={C.panel}
          stroke={C.fg}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <ellipse cx={S3.x + S3.w / 2} cy={S3.y + 8} rx={S3.w / 2} ry={8} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={S3.x + S3.w / 2} y={S3.y + 36} size={14} weight={700}>
          Amazon S3
        </Label>
        <Label x={S3.x + S3.w / 2} y={S3.y + 54} size={12.5} color={C.muted}>
          VPC の外
        </Label>

        {/* ---------- まわりの道具（点線で通り道とつなぐ） ---------- */}
        {TOOLS.map((t) => {
          const tone = GROUP_TONE[t.group]
          const cy = t.y + BAR_H / 2
          return (
            <g key={t.name}>
              {t.to && (
                <g>
                  <line x1={TOOL_X} y1={cy} x2={t.to.x} y2={t.to.y} stroke={C[tone]} strokeWidth={2} strokeDasharray="5 4" />
                  <circle cx={t.to.x} cy={t.to.y} r={4} fill={C[tone]} />
                </g>
              )}
              <ToolBar x={TOOL_X} y={t.y} w={TOOL_W} name={t.name} desc={t.desc} group={t.group} />
              {t.report && (
                <g>
                  <line x1={TOOL_R} y1={cy} x2={BUS_X} y2={cy} stroke={C.info} strokeWidth={2.5} />
                  <circle cx={BUS_X} cy={cy} r={3.5} fill={C.info} />
                </g>
              )}
            </g>
          )
        })}

        {/* 区切り：ここから下は通り道ではなく、見張る道具の結果を集めて調べる部分 */}
        <Label x={PATH_X} y={SEP_Y + 5} size={13} anchor="start" weight={700} color={C.info}>
          見張る道具の結果を集めて、調べる
        </Label>
        <line x1={PATH_X + 222} y1={SEP_Y} x2={BUS_X - 12} y2={SEP_Y} stroke={C.info} strokeWidth={1.5} strokeDasharray="6 5" />

        {/* 見張る道具の結果 → Security Hub */}
        <line x1={BUS_X} y1={TOOLS[1].y + BAR_H / 2} x2={BUS_X} y2={HUB.y - 2} stroke={C.info} strokeWidth={2.5} markerEnd="url(#arrow-info)" />
        <ToolBar x={HUB.x} y={HUB.y} w={HUB.w} name="AWS Security Hub" desc="検出結果を1か所に集約" group="watch" />

        {/* Security Hub → Detective */}
        <line x1={HUB.x - 2} y1={HUB.y + BAR_H / 2} x2={DETECTIVE.x + DETECTIVE.w + 2} y2={HUB.y + BAR_H / 2} stroke={C.info} strokeWidth={2.5} markerEnd="url(#arrow-info)" />
        <Label x={(HUB.x + DETECTIVE.x + DETECTIVE.w) / 2} y={HUB.y + BAR_H / 2 - 8} size={13} weight={700} color={C.info}>
          調べる
        </Label>
        <ToolBar x={DETECTIVE.x} y={DETECTIVE.y} w={DETECTIVE.w} name="Amazon Detective" desc="原因を詳しく調査" group="watch" />
      </Svg>
    </div>
  )
}
