import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 3 層の VPC（静的な図）。上から下へ：インターネット → インターネットゲートウェイ → VPC（10.0.0.0/16）。
 * VPC の中に横長の帯を 3 段：パブリックサブネット（Web 層：ALB・NAT ゲートウェイ）／プライベートサブネット（アプリ層：EC2 の Auto Scaling グループ）
 * ／プライベートサブネット（データ層：RDS のプライマリとスタンバイ）。左半分が AZ-a、右半分が AZ-c（境目の縦の点線）。
 * 矢印は 2 種類：太い実線＝利用者のリクエスト（インターネット → ALB → EC2 → RDS）、
 * 細い実線＝内から外へ出るだけ（EC2 → 同じ AZ の NAT ゲートウェイ → インターネットゲートウェイ。VPC の枠の外側を通す）。
 * 各帯の下端にルートテーブルの札。VPC の下にセキュリティグループの規則を 3 枚積み、送信元の参照を曲がった矢印で示す。
 * 層は色に加えて帯の見出しの文字で区別する。
 *
 * 線と文字を重ねないための約束：
 * - 帯の見出しは下地付きの札にして、線の通らない場所に置く（パブリックは左上＝中央をインターネットゲートウェイ → ALB の線が通るため。
 *   アプリ層・データ層は中央＝左右の箱へ向かう線のあいだ。AZ の境目の点線は札の下に隠れる）
 * - ルートテーブルの札は、帯を縦に通る線のあいだ（中央）に収める
 * スマホでも横にスクロールせずに見られる幅（560）にし、補足の文字も 12.5 以上にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const CX = W / 2

// ---------------- 上：インターネット・インターネットゲートウェイ ----------------
const NET = { x: CX - 75, y: 8, w: 150, h: 30 }
const IGW = { x: CX - 120, y: 62, w: 240, h: 32 }
const IGW_CY = IGW.y + IGW.h / 2

// ---------------- VPC と帯 ----------------
const VPC = { x: 18, y: 112, w: W - 36 }
const BAND_X = 30
const BAND_W = W - 60
const AZ_HEAD_Y = 134
/** VPC の枠の外側を通る細い線（NAT ゲートウェイ → インターネットゲートウェイ）の x */
const EDGE_L = 8
const EDGE_R = W - 8

const PUB = { y: 142, h: 158 }
const APP = { y: PUB.y + PUB.h + 10, h: 144 }
/** アプリ層とデータ層のあいだは広めにあけて、EC2 → RDS プライマリの横の線を帯の縁から離す */
const DATA = { y: APP.y + APP.h + 22, h: 114 }
const VPC_B = DATA.y + DATA.h + 10
/** ルートテーブルの札（帯の下端） */
const TAG_H = 22
const tagY = (b: { y: number; h: number }) => b.y + b.h - TAG_H - 8

const BOX_W = 120
const BOX_H = 40
const NAT_W = 80
const ALB = { x: 50, y: PUB.y + 34, w: W - 100, h: 32 }
const NAT_Y = ALB.y + ALB.h + 12
const ASG = { x: 34, y: APP.y + 44, w: W - 68, h: 64 }
const EC2_Y = ASG.y + 12
const RDS_Y = DATA.y + 36
/** 左右の AZ の箱の左端 */
const LEFT_X = 40
const RIGHT_X = W - 40 - BOX_W
const NAT_RIGHT_X = W - 40 - NAT_W

/** 利用者のリクエストの縦の線（ALB → EC2）の x と、EC2 → NAT ゲートウェイの線の x */
const REQ_L = 140
const REQ_R = W - 140
const NAT_L = 62
const NAT_R = W - 62
/** EC2 → RDS プライマリ（右の EC2 からは帯のあいだを横に通す） */
const DB_L = 84
const DB_FROM_R = W - 84
const DB_IN_R = 124
const GAP_Y = APP.y + APP.h + 11

// ---------------- 下：セキュリティグループ ----------------
const SG_HEAD_Y = VPC_B + 26
const SG = { x: 30, w: 340, h: 28, gap: 10 }
const sgY = (i: number) => SG_HEAD_Y + 10 + i * (SG.h + SG.gap)
const SG_RULES: { name: string; rule: string; tone: Tone }[] = [
  { name: 'sg-alb', rule: 'HTTPS 443：0.0.0.0/0 から（どこからでも）', tone: 'accent' },
  { name: 'sg-app', rule: '8080：sg-alb から', tone: 'info' },
  { name: 'sg-db', rule: '3306（MySQL）：sg-app から', tone: 'amber' },
]
const NOTE_Y = sgY(2) + SG.h + 26
const H = NOTE_Y + 12

/** 太い実線（利用者のリクエスト）／細い実線（内から外へ出るだけ） */
function Wire({ d, thick = false, tone = 'accent' }: { d: string; thick?: boolean; tone?: 'accent' | 'info' }) {
  return <path d={d} fill="none" stroke={C[tone]} strokeWidth={thick ? 3.4 : 1.8} strokeLinejoin="round" markerEnd={`url(#arrow-${tone})`} />
}

/** 横長の帯（サブネットの層）。見出しは線のあとに BandTitle で描く */
function Band({ y, h, tone, children }: { y: number; h: number; tone: Tone; children?: ReactNode }) {
  return (
    <g>
      <rect x={BAND_X} y={y} width={BAND_W} height={h} rx={10} fill={C[`${tone}Soft` as const]} fillOpacity={0.4} stroke={C[tone]} strokeWidth={1.6} />
      {children}
    </g>
  )
}

/** 帯の見出し（下地付きの札。後ろを通る点線を隠す） */
function BandTitle({ x, y, w, tone, anchor = 'middle', children }: { x: number; y: number; w: number; tone: Tone; anchor?: 'start' | 'middle'; children: string }) {
  const left = anchor === 'start' ? x - 8 : x - w / 2 - 8
  return (
    <g>
      <rect x={left} y={y - 14} width={w + 16} height={20} rx={10} fill={C.bg} stroke={C[tone]} strokeWidth={1.2} />
      <Label x={x} y={y} size={13} weight={700} anchor={anchor}>
        {children}
      </Label>
    </g>
  )
}

/** 機器の箱 */
function Node({ x, y, w = BOX_W, h = BOX_H, label, sub, tone = 'accent' }: { x: number; y: number; w?: number; h?: number; label: string; sub?: string; tone?: Tone }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={7} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      <Label x={x + w / 2} y={y + (sub ? 17 : h / 2 + 4.5)} size={13} weight={700}>
        {label}
      </Label>
      {sub && (
        <Label x={x + w / 2} y={y + 33} size={12.5} color={C.muted}>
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
      <rect x={CX - w / 2} y={y} width={w} height={TAG_H} rx={5} fill={C.bg} stroke={C.line} strokeWidth={1.2} />
      <Label x={CX} y={y + 15.5} size={12.5}>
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
        {/* 細い線の説明（左上。左の細い線がインターネットゲートウェイへ入る場所の上） */}
        <Label x={12} y={22} size={13} weight={700} anchor="start" color={C.info}>
          細い線：内から外へ出るだけ。
        </Label>
        <Label x={12} y={40} size={12.5} anchor="start" color={C.info}>
          外から接続を始めることはできない
        </Label>
        <rect x={NET.x} y={NET.y} width={NET.w} height={NET.h} rx={15} fill={C.panel} stroke={C.line} strokeWidth={1.6} />
        <Label x={CX} y={NET.y + 20} size={14} weight={700}>
          インターネット
        </Label>
        <Wire d={`M${CX} ${NET.y + NET.h}V${IGW.y - 2}`} thick />
        <Label x={CX + 10} y={(NET.y + NET.h + IGW.y) / 2 + 4.5} size={13} weight={700} anchor="start" color={C.accent}>
          利用者のリクエスト（太い線）
        </Label>
        <rect x={IGW.x} y={IGW.y} width={IGW.w} height={IGW.h} rx={8} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={CX} y={IGW_CY + 4.5} size={13} weight={700}>
          インターネットゲートウェイ
        </Label>

        {/* ---------- VPC の枠と AZ の見出し ---------- */}
        <rect x={VPC.x} y={VPC.y} width={VPC.w} height={VPC_B - VPC.y} rx={6} fill="none" stroke={C.fg} strokeWidth={1.8} />
        {/* AZ の境目の縦の点線（3 段すべてに通す。箱・札より先に描き、文字の後ろに隠す） */}
        <line x1={CX} y1={PUB.y} x2={CX} y2={DATA.y + DATA.h} stroke={C.muted} strokeWidth={1.4} strokeDasharray="3 5" />

        {/* ---------- 帯 ---------- */}
        <Band y={PUB.y} h={PUB.h} tone="accent">
          <RouteTag y={tagY(PUB)} w={262}>
            ルート：0.0.0.0/0 → インターネットゲートウェイ
          </RouteTag>
        </Band>
        <Band y={APP.y} h={APP.h} tone="info">
          <RouteTag y={tagY(APP)} w={334}>
            ルート（AZ ごと）：0.0.0.0/0 → 同じ AZ の NAT ゲートウェイ
          </RouteTag>
        </Band>
        <Band y={DATA.y} h={DATA.h} tone="amber">
          <RouteTag y={tagY(DATA)} w={174}>
            ルート：VPC の中（local）だけ
          </RouteTag>
        </Band>

        {/* Auto Scaling グループ（2 つの AZ の EC2 を囲む点線） */}
        <rect x={ASG.x} y={ASG.y} width={ASG.w} height={ASG.h} rx={9} fill="none" stroke={C.info} strokeWidth={1.6} strokeDasharray="6 4" />
        <Backed x={CX - 72} y={ASG.y - 10} w={144} h={20}>
          <Label x={CX} y={ASG.y + 4.5} size={12.5} weight={700} color={C.info}>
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
        {/* 細い実線：EC2 → 同じ AZ の NAT ゲートウェイ → インターネットゲートウェイ（VPC の枠を横切って外へ出て、枠の外側を上がる） */}
        <Wire d={`M${NAT_L} ${EC2_Y}V${NAT_Y + BOX_H + 2}`} tone="info" />
        <Wire d={`M${NAT_R} ${EC2_Y}V${NAT_Y + BOX_H + 2}`} tone="info" />
        <Wire d={`M${LEFT_X} ${natCy}H${EDGE_L}V${IGW_CY}H${IGW.x - 2}`} tone="info" />
        <Wire d={`M${NAT_RIGHT_X + NAT_W} ${natCy}H${EDGE_R}V${IGW_CY}H${IGW.x + IGW.w + 2}`} tone="info" />
        {/* 同期：プライマリ → スタンバイ */}
        <Wire d={`M${LEFT_X + BOX_W} ${rdsCy}H${RIGHT_X - 2}`} tone="info" />
        <Backed x={CX - 72} y={rdsCy - 23} w={144} h={19}>
          <Label x={CX} y={rdsCy - 9} size={12.5} weight={700} color={C.info}>
            同期（同じデータを保つ）
          </Label>
        </Backed>

        {/* ---------- 見出し（線のあとに描く。どの線の通り道にも置かない） ---------- */}
        <Backed x={VPC.x + 8} y={VPC.y - 10} w={120} h={20}>
          <Label x={VPC.x + 16} y={VPC.y + 4.5} size={13} weight={700} anchor="start">
            VPC 10.0.0.0/16
          </Label>
        </Backed>
        <Label x={(BAND_X + CX) / 2} y={AZ_HEAD_Y} size={13} weight={700}>
          AZ-a
        </Label>
        <Label x={(CX + BAND_X + BAND_W) / 2} y={AZ_HEAD_Y} size={13} weight={700}>
          AZ-c
        </Label>
        <BandTitle x={BAND_X + 16} y={PUB.y + 21} w={166} tone="accent" anchor="start">
          パブリックサブネット（Web 層）
        </BandTitle>
        <BandTitle x={CX} y={APP.y + 21} w={181} tone="info">
          プライベートサブネット（アプリ層）
        </BandTitle>
        <BandTitle x={CX} y={DATA.y + 21} w={183} tone="amber">
          プライベートサブネット（データ層）
        </BandTitle>

        {/* ---------- 箱 ---------- */}
        {/* パブリック：ALB と NAT ゲートウェイ */}
        <rect x={ALB.x} y={ALB.y} width={ALB.w} height={ALB.h} rx={7} fill={C.bg} stroke={C.accent} strokeWidth={2} />
        <Label x={CX} y={ALB.y + 21} size={13} weight={700}>
          Application Load Balancer（ALB）
        </Label>
        <rect x={ALB.x + ALB.w - 70} y={ALB.y + 6} width={60} height={20} rx={10} fill={C.accent} />
        <Label x={ALB.x + ALB.w - 40} y={ALB.y + 20.5} size={12.5} weight={700} color={C.bg}>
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
            <rect x={SG.x + 6} y={sgY(i) + 4} width={62} height={SG.h - 8} rx={10} fill={C[r.tone]} />
            <Label x={SG.x + 37} y={sgY(i) + SG.h / 2 + 4.5} size={12.5} weight={700} color={C.bg}>
              {r.name}
            </Label>
            <Label x={SG.x + 78} y={sgY(i) + SG.h / 2 + 4.5} size={13} anchor="start">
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
        <Label x={SG.x + SG.w + 46} y={sgY(1) + SG.h / 2 - 3} size={13} weight={700} anchor="start" color={C.accent}>
          送信元にセキュリティ
        </Label>
        <Label x={SG.x + SG.w + 46} y={sgY(1) + SG.h / 2 + 14} size={13} weight={700} anchor="start" color={C.accent}>
          グループを指定（参照）
        </Label>
        <Label x={CX} y={NOTE_Y} size={13} weight={700}>
          IP アドレスではなくグループを指定するので、EC2 が増えても入れ替わっても規則はそのまま
        </Label>
      </Svg>
    </div>
  )
}
