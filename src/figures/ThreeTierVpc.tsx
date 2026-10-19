import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 3 層の VPC（静的な図）。上から下へ：インターネット → インターネットゲートウェイ → VPC（10.0.0.0/16）。
 * VPC の中に横長の帯を 3 段：パブリックサブネット（Web 層：ALB・NAT ゲートウェイ）／プライベートサブネット（アプリ層：EC2 の Auto Scaling グループ）
 * ／プライベートサブネット（データ層：RDS のプライマリとスタンバイ）。左半分が AZ-a、右半分が AZ-c（境目の縦の点線）。
 * 矢印は 2 種類：太い実線＝利用者のリクエスト（インターネット → ALB → EC2 → RDS）、
 * 細い実線＝内から外へ出るだけ（EC2 → 同じ AZ の NAT ゲートウェイ → インターネットゲートウェイ。VPC の外側の縁を通す）。
 * 各帯の下端にルートテーブルの札。VPC の下にセキュリティグループの規則を 3 枚積み、送信元の参照を曲がった矢印で示す。
 * 層は色に加えて帯の見出しの文字で区別する。スマホでも横にスクロールせずに見られる幅（600）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 600
const CX = W / 2

// ---------------- 上：インターネット・インターネットゲートウェイ ----------------
const NET = { x: 225, y: 8, w: 150, h: 30 }
const IGW = { x: 180, y: 62, w: 240, h: 32 }
const IGW_CY = IGW.y + IGW.h / 2

// ---------------- VPC と帯 ----------------
const VPC = { x: 8, y: 124, w: W - 16 }
const BAND_X = 24
const BAND_W = W - 48
const AZ_HEAD_Y = 144
/** VPC の外側の縁を通る細い線（NAT ゲートウェイ → インターネットゲートウェイ）の x */
const EDGE_L = 16
const EDGE_R = W - 16

const PUB = { y: 152, h: 144 }
const APP = { y: 306, h: 130 }
const DATA = { y: 446, h: 100 }
const VPC_B = DATA.y + DATA.h + 10

const ALB = { x: 60, y: 178, w: W - 120, h: 32 }
const NAT_Y = 222
const BOX_H = 38
const NAT_W = 80
const EC2_Y = 352
const ASG = { x: 28, y: 340, w: W - 56, h: 60 }
const RDS_Y = 472
const BOX_W = 130
/** 左右の AZ の箱の左端 */
const LEFT_X = 36
const RIGHT_X = W - 36 - BOX_W
const NAT_RIGHT_X = W - 36 - NAT_W

/** 利用者のリクエストの縦の線（ALB → EC2）の x と、EC2 → NAT ゲートウェイの線の x */
const REQ_L = 140
const REQ_R = W - 140
const NAT_L = 66
const NAT_R = W - 66
/** EC2 → RDS プライマリ */
const DB_L = 100
const DB_FROM_R = W - 100
const DB_IN_R = 140
const GAP_Y = APP.y + APP.h + 5

// ---------------- 下：セキュリティグループ ----------------
const SG_HEAD_Y = VPC_B + 24
const SG = { x: 24, w: 380, h: 26, gap: 12 }
const sgY = (i: number) => SG_HEAD_Y + 10 + i * (SG.h + SG.gap)
const SG_RULES: { name: string; rule: string; tone: Tone }[] = [
  { name: 'sg-alb', rule: 'HTTPS 443：0.0.0.0/0 から（どこからでも）', tone: 'accent' },
  { name: 'sg-app', rule: '8080：sg-alb から', tone: 'info' },
  { name: 'sg-db', rule: '3306（MySQL）：sg-app から', tone: 'amber' },
]
const NOTE_Y = sgY(2) + SG.h + 24
const H = NOTE_Y + 12

/** 太い実線（利用者のリクエスト）／細い実線（内から外へ出るだけ） */
function Wire({ d, thick = false, tone = 'accent' }: { d: string; thick?: boolean; tone?: 'accent' | 'info' }) {
  return <path d={d} fill="none" stroke={C[tone]} strokeWidth={thick ? 3.4 : 1.8} strokeLinejoin="round" markerEnd={`url(#arrow-${tone})`} />
}

/** 横長の帯（サブネットの層） */
function Band({ y, h, tone, title, children }: { y: number; h: number; tone: Tone; title: string; children: ReactNode }) {
  return (
    <g>
      <rect x={BAND_X} y={y} width={BAND_W} height={h} rx={10} fill={C[`${tone}Soft` as const]} fillOpacity={0.4} stroke={C[tone]} strokeWidth={1.6} />
      {children}
      <Label x={CX} y={y + 17} size={13} weight={700}>
        {title}
      </Label>
    </g>
  )
}

/** 機器の箱 */
function Node({ x, y, w = BOX_W, h = BOX_H, label, sub, tone = 'accent', labelSize = 13 }: { x: number; y: number; w?: number; h?: number; label: string; sub?: string; tone?: Tone; labelSize?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      <Label x={x + w / 2} y={y + (sub ? 16 : h / 2 + 4.5)} size={labelSize} weight={700}>
        {label}
      </Label>
      {sub && (
        <Label x={x + w / 2} y={y + 31} size={11.5} color={C.muted}>
          {sub}
        </Label>
      )}
    </g>
  )
}

/** ルートテーブルの札（帯の下端、1 行） */
function RouteTag({ y, w, children }: { y: number; w: number; children: string }) {
  return (
    <g>
      <rect x={CX - w / 2} y={y} width={w} height={20} rx={5} fill={C.bg} stroke={C.line} strokeWidth={1.2} />
      <Label x={CX} y={y + 14.5} size={11.5}>
        {children}
      </Label>
    </g>
  )
}

/** 文字の後ろの下地（点線や枠線の上に文字を置くとき） */
function Backed({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} fill={C.bg} />
      {children}
    </g>
  )
}

export default function ThreeTierVpc(_props: FigureProps) {
  const natCy = NAT_Y + BOX_H / 2
  const rdsCy = RDS_Y + BOX_H / 2
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="3 層の VPC：インターネットゲートウェイの下の VPC（10.0.0.0/16）に、AZ-a と AZ-c をまたぐ 3 段のサブネット（パブリック＝ALB と NAT ゲートウェイ、プライベートのアプリ層＝Auto Scaling グループの EC2、プライベートのデータ層＝RDS のプライマリとスタンバイ）。利用者のリクエストはインターネット → ALB → EC2 → RDS、EC2 からの外向きの通信は同じ AZ の NAT ゲートウェイ → インターネットゲートウェイ。帯ごとのルートテーブルと、送信元にセキュリティグループを参照する 3 つの規則"
      >
        {/* ---------- 上：インターネット・インターネットゲートウェイ ---------- */}
        <rect x={NET.x} y={NET.y} width={NET.w} height={NET.h} rx={15} fill={C.panel} stroke={C.line} strokeWidth={1.6} />
        <Label x={CX} y={NET.y + 20} size={14} weight={700}>
          インターネット
        </Label>
        <Wire d={`M${CX} ${NET.y + NET.h}V${IGW.y - 2}`} thick />
        <Label x={CX + 10} y={(NET.y + NET.h + IGW.y) / 2 + 4.5} size={12.5} weight={700} anchor="start" color={C.accent}>
          利用者のリクエスト（太い線）
        </Label>
        <rect x={IGW.x} y={IGW.y} width={IGW.w} height={IGW.h} rx={8} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={CX} y={IGW_CY + 4.5} size={13} weight={700}>
          インターネットゲートウェイ
        </Label>
        {/* 細い線の説明（左の NAT ゲートウェイの線の下） */}
        <Label x={30} y={100} size={11.5} weight={700} anchor="start" color={C.info}>
          細い線：内から外へ出るだけ。
        </Label>
        <Label x={30} y={113} size={11} anchor="start" color={C.info}>
          外から接続を始めることはできない
        </Label>

        {/* ---------- VPC の枠と AZ の見出し ---------- */}
        <rect x={VPC.x} y={VPC.y} width={VPC.w} height={VPC_B - VPC.y} rx={6} fill="none" stroke={C.fg} strokeWidth={1.8} />
        <Label x={BAND_X} y={AZ_HEAD_Y} size={12.5} weight={700} anchor="start">
          VPC 10.0.0.0/16
        </Label>
        <Label x={180} y={AZ_HEAD_Y} size={13} weight={700}>
          AZ-a
        </Label>
        <Label x={W - 180} y={AZ_HEAD_Y} size={13} weight={700}>
          AZ-c
        </Label>
        {/* AZ の境目の縦の点線（3 段すべてに通す。箱や線より先に描く） */}
        <line x1={CX} y1={PUB.y} x2={CX} y2={DATA.y + DATA.h} stroke={C.muted} strokeWidth={1.4} strokeDasharray="3 5" />

        {/* ---------- 帯 ---------- */}
        <Band y={PUB.y} h={PUB.h} tone="accent" title="パブリックサブネット（Web 層）">
          <RouteTag y={PUB.y + PUB.h - 28} w={272}>
            ルート：0.0.0.0/0 → インターネットゲートウェイ
          </RouteTag>
        </Band>
        <Band y={APP.y} h={APP.h} tone="info" title="プライベートサブネット（アプリ層）">
          <RouteTag y={APP.y + APP.h - 28} w={356}>
            ルート（AZ ごと）：0.0.0.0/0 → 同じ AZ の NAT ゲートウェイ
          </RouteTag>
        </Band>
        <Band y={DATA.y} h={DATA.h} tone="amber" title="プライベートサブネット（データ層）">
          <RouteTag y={DATA.y + DATA.h - 28} w={186}>
            ルート：VPC の中（local）だけ
          </RouteTag>
        </Band>

        {/* Auto Scaling グループ（2 つの AZ の EC2 を囲む点線） */}
        <rect x={ASG.x} y={ASG.y} width={ASG.w} height={ASG.h} rx={9} fill="none" stroke={C.info} strokeWidth={1.6} strokeDasharray="6 4" />
        <Backed x={CX - 72} y={ASG.y - 9} w={144} h={18}>
          <Label x={CX} y={ASG.y + 4.5} size={12} weight={700} color={C.info}>
            Auto Scaling グループ
          </Label>
        </Backed>

        {/* ---------- 線（箱より先に描く） ---------- */}
        {/* 太い実線：利用者のリクエスト */}
        <Wire d={`M${CX} ${IGW.y + IGW.h}V${ALB.y - 2}`} thick />
        <Wire d={`M${REQ_L} ${ALB.y + ALB.h}V${EC2_Y - 2}`} thick />
        <Wire d={`M${REQ_R} ${ALB.y + ALB.h}V${EC2_Y - 2}`} thick />
        <Wire d={`M${DB_L} ${EC2_Y + BOX_H}V${RDS_Y - 2}`} thick />
        <Wire d={`M${DB_FROM_R} ${EC2_Y + BOX_H}V${GAP_Y}H${DB_IN_R}V${RDS_Y - 2}`} thick />
        {/* 細い実線：EC2 → 同じ AZ の NAT ゲートウェイ → インターネットゲートウェイ（VPC の外側の縁を通る） */}
        <Wire d={`M${NAT_L} ${EC2_Y}V${NAT_Y + BOX_H + 2}`} tone="info" />
        <Wire d={`M${NAT_R} ${EC2_Y}V${NAT_Y + BOX_H + 2}`} tone="info" />
        <Wire d={`M${LEFT_X} ${natCy}H${EDGE_L}V${IGW_CY}H${IGW.x - 2}`} tone="info" />
        <Wire d={`M${NAT_RIGHT_X + NAT_W} ${natCy}H${EDGE_R}V${IGW_CY}H${IGW.x + IGW.w + 2}`} tone="info" />
        {/* 同期：プライマリ → スタンバイ */}
        <Wire d={`M${LEFT_X + BOX_W} ${rdsCy}H${RIGHT_X - 2}`} tone="info" />
        <Backed x={CX - 62} y={rdsCy - 22} w={124} h={18}>
          <Label x={CX} y={rdsCy - 8} size={12} weight={700} color={C.info}>
            同期（同じデータを保つ）
          </Label>
        </Backed>

        {/* ---------- 箱 ---------- */}
        {/* パブリック：ALB と NAT ゲートウェイ */}
        <rect x={ALB.x} y={ALB.y} width={ALB.w} height={ALB.h} rx={7} fill={C.bg} stroke={C.accent} strokeWidth={2} />
        <Label x={CX} y={ALB.y + 21} size={13} weight={700}>
          Application Load Balancer（ALB）
        </Label>
        <rect x={ALB.x + ALB.w - 68} y={ALB.y + 6} width={58} height={20} rx={10} fill={C.accent} />
        <Label x={ALB.x + ALB.w - 39} y={ALB.y + 20} size={11.5} weight={700} color={C.bg}>
          sg-alb
        </Label>
        <Node x={LEFT_X} y={NAT_Y} w={NAT_W} label="NAT" sub="ゲートウェイ" />
        <Node x={NAT_RIGHT_X} y={NAT_Y} w={NAT_W} label="NAT" sub="ゲートウェイ" />

        {/* アプリ層：EC2 */}
        <Node x={LEFT_X} y={EC2_Y} label="EC2（アプリ）" sub="sg-app" tone="info" />
        <Node x={RIGHT_X} y={EC2_Y} label="EC2（アプリ）" sub="sg-app" tone="info" />

        {/* データ層：RDS */}
        <Node x={LEFT_X} y={RDS_Y} label="RDS プライマリ" sub="sg-db" tone="amber" />
        <Node x={RIGHT_X} y={RDS_Y} label="RDS スタンバイ" sub="sg-db" tone="amber" />

        {/* ---------- セキュリティグループの規則 ---------- */}
        <Label x={SG.x} y={SG_HEAD_Y} size={13} weight={700} anchor="start">
          セキュリティグループの規則（インバウンド）
        </Label>
        {SG_RULES.map((r, i) => (
          <g key={r.name}>
            <rect x={SG.x} y={sgY(i)} width={SG.w} height={SG.h} rx={6} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
            <rect x={SG.x + 6} y={sgY(i) + 4} width={58} height={SG.h - 8} rx={9} fill={C[r.tone]} />
            <Label x={SG.x + 35} y={sgY(i) + SG.h / 2 + 4} size={11.5} weight={700} color={C.bg}>
              {r.name}
            </Label>
            <Label x={SG.x + 74} y={sgY(i) + SG.h / 2 + 4.5} size={12.5} anchor="start">
              {r.rule}
            </Label>
          </g>
        ))}
        {/* 送信元の参照：1 つ上の札へ曲がった矢印 */}
        {[1, 2].map((i) => {
          const from = sgY(i) + SG.h / 2 + 5
          const to = sgY(i - 1) + SG.h / 2 + (i === 1 ? 0 : -5)
          const r = SG.x + SG.w
          return <path key={i} d={`M${r} ${from}C${r + 40} ${from} ${r + 40} ${to} ${r + 4} ${to}`} fill="none" stroke={C.accent} strokeWidth={2} markerEnd="url(#arrow-accent)" />
        })}
        <Label x={SG.x + SG.w + 50} y={sgY(1) + SG.h / 2 - 2} size={11.5} weight={700} anchor="start" color={C.accent}>
          送信元にセキュリティ
        </Label>
        <Label x={SG.x + SG.w + 50} y={sgY(1) + SG.h / 2 + 12} size={11.5} weight={700} anchor="start" color={C.accent}>
          グループを指定（参照）
        </Label>
        <Label x={CX} y={NOTE_Y} size={12.5} weight={700}>
          IP アドレスではなくグループを指定するので、EC2 が増えても入れ替わっても規則はそのまま
        </Label>
      </Svg>
    </div>
  )
}
