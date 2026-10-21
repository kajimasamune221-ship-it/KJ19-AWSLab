import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * VPC どうし・社内（オンプレミス）とつなぐ方法の比較（静的な図）。上から4つの小さな図を縦に並べる：
 * 1 VPC ピアリング（1対1。推移的ではない＝A–B–C で A から C へは行けない）
 * 2 AWS Transit Gateway（ハブ。多数の VPC とオンプレミスをまとめてつなぐ）
 * 3 AWS Site-to-Site VPN（インターネット上の暗号化トンネル。冗長化のため2本できる。すぐ使える）
 * 4 AWS Direct Connect（専用線。帯域が安定・開通に時間がかかる）
 * 各段の右上に「ひとことの特徴」の札、下に要点を2行。色だけで区別しないよう、行けない道は「✕」と文字で示す。
 * スマホでも横にスクロールしない幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const TOP = 8
/** 段の高さ。要点の 1 行目は、上の小さな図（箱・雲の下の辺〈段の上から 114〉）と字の上が 6 ほどあく位置（POINT_Y）に置く */
const PANEL_H = 160
const POINT_Y = 133
const GAP = 10
const H = TOP + PANEL_H * 4 + GAP * 3 + 8

const panelY = (i: number) => TOP + i * (PANEL_H + GAP)
/** 段の中の小さな図の上端 */
const diagY = (i: number) => panelY(i) + 42

/** 段（番号・名前・特徴の札・要点2行） */
function Panel({ i, title, tag, tagW, tone, points, children }: { i: number; title: string; tag: string; tagW: number; tone: Tone; points: [string, string]; children: ReactNode }) {
  const y = panelY(i)
  return (
    <g>
      <rect x={8} y={y} width={W - 16} height={PANEL_H} rx={12} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <circle cx={31} cy={y + 22} r={12.5} fill={C[tone]} />
      <Label x={31} y={y + 27} size={14} weight={700} color={C.bg}>
        {String(i + 1)}
      </Label>
      <Label x={51} y={y + 28} size={16} weight={700} anchor="start">
        {title}
      </Label>
      <rect x={W - 20 - tagW} y={y + 10} width={tagW} height={24} rx={12} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={W - 20 - tagW / 2} y={y + 26.5} size={13} weight={700}>
        {tag}
      </Label>
      {children}
      {points.map((p, k) => (
        <Label key={k} x={24} y={y + POINT_Y + k * 18} size={13} anchor="start">
          {`・${p}`}
        </Label>
      ))}
    </g>
  )
}

/** 小さな箱（名前と、あれば補足） */
function Bx({
  x,
  y,
  w,
  h,
  label,
  sub,
  subSize = 12,
  tone,
  strong = false,
}: {
  x: number
  y: number
  w: number
  h: number
  label: string
  sub?: string
  subSize?: number
  tone: Tone
  strong?: boolean
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={strong ? h / 2 : 7} fill={strong ? C[`${tone}Soft` as const] : C.panel} stroke={strong ? C[tone] : C.line} strokeWidth={strong ? 2.5 : 1.6} />
      <Label x={x + w / 2} y={sub ? y + h / 2 - 3 : y + h / 2 + 5} size={14} weight={700}>
        {label}
      </Label>
      {sub && (
        <Label x={x + w / 2} y={y + h / 2 + 14} size={subSize} color={C.fg}>
          {sub}
        </Label>
      )}
    </g>
  )
}

/** 1. VPC ピアリング：A–B、B–C はつながるが、A から C へは行けない */
function Peering() {
  const d = diagY(0)
  const by = d + 4
  const bh = 34
  const cy = by + bh / 2
  const A = { x: 40, w: 100 }
  const B = { x: 230, w: 100 }
  const Cc = { x: 420, w: 100 }
  const ny = d + 58 // 「行けない」の道の高さ
  return (
    <g>
      {/* 行けない道（A の下から C の下へ。真ん中に札を載せる） */}
      <path d={`M${A.x + A.w / 2} ${by + bh}V${ny}H${Cc.x + Cc.w / 2}V${by + bh + 3}`} fill="none" stroke={C.warn} strokeWidth={2} strokeDasharray="6 4" markerEnd="url(#arrow-warn)" />
      {/* 札の高さは 24（13 の太字の上下と枠の線が 4 以上あく）。字は上下の真ん中に置く */}
      <rect x={132} y={ny - 12} width={296} height={24} rx={12} fill={C.bg} stroke={C.warn} strokeWidth={1.5} />
      <Label x={280} y={ny + 5} size={13} weight={700} color={C.warn}>
        ✕ A から C へは行けない（推移的ではない）
      </Label>

      {/* ピアリングの線 */}
      {[
        [A.x + A.w, B.x],
        [B.x + B.w, Cc.x],
      ].map(([x1, x2]) => (
        <g key={x1}>
          <line x1={x1} y1={cy} x2={x2} y2={cy} stroke={C.accent} strokeWidth={3} />
          <Label x={(x1 + x2) / 2} y={cy - 8} size={12} weight={700} color={C.accent}>
            ピアリング
          </Label>
        </g>
      ))}
      <Bx x={A.x} y={by} w={A.w} h={bh} label="VPC A" tone="accent" />
      <Bx x={B.x} y={by} w={B.w} h={bh} label="VPC B" tone="accent" />
      <Bx x={Cc.x} y={by} w={Cc.w} h={bh} label="VPC C" tone="accent" />
    </g>
  )
}

/** 2. Transit Gateway：ハブ1つに VPC とオンプレミスをまとめる */
function TransitGateway() {
  const d = diagY(1)
  const hub = { x: 200, y: d + 20, w: 160, h: 34 }
  const hy = hub.y + hub.h / 2
  const spokes = [
    { x: 40, y: d + 2, label: 'VPC A', left: true },
    { x: 40, y: d + 42, label: 'VPC B', left: true },
    { x: 420, y: d + 2, label: 'VPC C', left: false },
    { x: 420, y: d + 42, label: 'オンプレミス', left: false },
  ]
  const sw = 100
  const sh = 30
  return (
    <g>
      {spokes.map((s) => (
        <line
          key={s.label}
          x1={s.left ? hub.x : hub.x + hub.w}
          y1={hy}
          x2={s.left ? s.x + sw : s.x}
          y2={s.y + sh / 2}
          stroke={C.info}
          strokeWidth={2.5}
        />
      ))}
      <Label x={280} y={d + 12} size={12} color={C.muted}>
        つなぐ先が増えてもハブは1つ
      </Label>
      <Bx x={hub.x} y={hub.y} w={hub.w} h={hub.h} label="Transit Gateway" tone="info" strong />
      {spokes.map((s) => (
        <Bx key={s.label} x={s.x} y={s.y} w={sw} h={sh} label={s.label} tone="info" />
      ))}
    </g>
  )
}

/** 3. Site-to-Site VPN：インターネットの中に暗号化したトンネル（2本。片方が切れてももう片方で通る） */
function SiteToSiteVpn() {
  const d = diagY(2)
  // 箱の補足は 11（「仮想プライベートゲートウェイ」は全角 14 文字＝約 154）。箱と雲の間は 8 ずつあける
  const cloud = { x: 168, y: d, w: 196, h: 72 } // 下の札「暗号化トンネル 2本（IPsec）」（約 172）が角の点線にかからない幅
  const left = { x: 16, y: d + 8, w: 144, h: 54 }
  const right = { x: 372, y: d + 8, w: 172, h: 54 }
  const ty = d + 35
  return (
    <g>
      <rect x={cloud.x} y={cloud.y} width={cloud.w} height={cloud.h} rx={28} fill="none" stroke={C.line} strokeWidth={1.6} strokeDasharray="5 4" />
      {/* 「インターネット」は雲の上の線と上の管のあいだ、「暗号化トンネル」は下の管と雲の下の線のあいだに、字の上下が 4 以上あく位置で置く */}
      <Label x={cloud.x + cloud.w / 2} y={d + 15.5} size={12} color={C.muted}>
        インターネット
      </Label>
      {/* トンネル（管）。冗長化のため2本 */}
      {[ty - 13, ty + 1].map((y) => (
        <rect key={y} x={left.x + left.w} y={y} width={right.x - left.x - left.w} height={10} rx={5} fill={C.amberSoft} stroke={C.amber} strokeWidth={2} />
      ))}
      <Label x={cloud.x + cloud.w / 2} y={d + 62} size={12} weight={700}>
        暗号化トンネル 2本（IPsec）
      </Label>
      <Bx x={left.x} y={left.y} w={left.w} h={left.h} label="オンプレミス" sub="カスタマーゲートウェイ" subSize={11} tone="amber" />
      <Bx x={right.x} y={right.y} w={right.w} h={right.h} label="VPC" sub="仮想プライベートゲートウェイ" subSize={11} tone="amber" />
    </g>
  )
}

/** 4. Direct Connect：専用線で AWS へ（インターネットを通らない） */
function DirectConnect() {
  const d = diagY(3)
  const left = { x: 24, y: d + 6, w: 112, h: 36 }
  const loc = { x: 196, y: d, w: 168, h: 48 }
  const right = { x: 424, y: d + 6, w: 112, h: 36 }
  const ly = d + 24
  return (
    <g>
      <line x1={left.x + left.w} y1={ly} x2={loc.x} y2={ly} stroke={C.ok} strokeWidth={6} />
      <line x1={loc.x + loc.w} y1={ly} x2={right.x} y2={ly} stroke={C.ok} strokeWidth={6} />
      <Label x={(left.x + left.w + loc.x) / 2} y={ly - 10} size={13} weight={700}>
        専用線
      </Label>
      <Bx x={left.x} y={left.y} w={left.w} h={left.h} label="オンプレミス" tone="ok" />
      <Bx x={loc.x} y={loc.y} w={loc.w} h={loc.h} label="Direct Connect" sub="ロケーション（接続拠点）" tone="ok" />
      <Bx x={right.x} y={right.y} w={right.w} h={right.h} label="AWS（VPC）" tone="ok" />
      <Label x={280} y={d + 67} size={13} weight={700} color={C.ok}>
        インターネットを通らない
      </Label>
    </g>
  )
}

export default function VpcConnectivity(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="VPC どうし・社内とつなぐ方法の比較：VPC ピアリング（1対1、推移的ではない）、AWS Transit Gateway（ハブで多数の VPC とオンプレミスをまとめる）、AWS Site-to-Site VPN（インターネット上の暗号化トンネル2本、すぐ使える）、AWS Direct Connect（専用線、帯域が安定、開通に時間がかかる）"
      >
        <Panel
          i={0}
          title="VPC ピアリング"
          tag="1対1・推移的ではない"
          tagW={152}
          tone="accent"
          points={['2つの VPC を1対1で直接つなぐ（別のアカウント・リージョンとも可）', 'A から C へも通したいなら、A–C のピアリングも別に作る']}
        >
          <Peering />
        </Panel>
        <Panel
          i={1}
          title="AWS Transit Gateway"
          tag="ハブでまとめる"
          tagW={124}
          tone="info"
          points={['多数の VPC とオンプレミスを、ハブ1つにまとめてつなぐ', 'つないだ先どうしはハブを通って行き来できる（A から C へも行ける）']}
        >
          <TransitGateway />
        </Panel>
        <Panel
          i={2}
          title="AWS Site-to-Site VPN"
          tag="暗号化・すぐ使える"
          tagW={150}
          tone="amber"
          points={['インターネットの上に暗号化トンネルを2本作る（冗長化）。すぐ使えて安い', '速さ・遅れはインターネットの混み具合しだい（安定しにくい）']}
        >
          <SiteToSiteVpn />
        </Panel>
        <Panel
          i={3}
          title="AWS Direct Connect"
          tag="専用線・帯域が安定"
          tagW={150}
          tone="ok"
          points={['社内と AWS を専用線でつなぐ。帯域が安定し、遅れも一定', '開通まで時間がかかる。そのままでは暗号化されない（VPN を重ねる など）']}
        >
          <DirectConnect />
        </Panel>
      </Svg>
    </div>
  )
}
