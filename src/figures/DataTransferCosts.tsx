import { C, Label, Svg, type FigureProps } from './kit'

/**
 * データ転送の料金：どの線に料金がかかるか（静的な構成図。東京リージョン）。
 * 上から下へ：インターネットの利用者 → Amazon CloudFront → 東京リージョンの枠（VPC：AZ-a の帯・AZ-c の帯を上下に積む → Amazon S3）→ 大阪リージョン。
 * 線は 8 本：① インターネット → AWS（受信）無料／② EC2 → インターネット（送信）有料／③ S3・EC2 → CloudFront 無料／
 * ④ 同じ AZ の EC2 どうし（プライベート IP）無料／⑤ AZ-a ⇄ AZ-c 有料／⑥ EC2 → NAT ゲートウェイ → S3 有料（NAT の処理料金）／
 * ⑦ EC2 → ゲートウェイエンドポイント → S3 無料／⑧ 東京 → 大阪 有料。
 * 有料＝太い実線＋「有料」、無料＝細い点線＋「無料」（色は補助）。VPC の右に線の通り道を取り、線どうしが交差しないようにする。
 * 図の下に番号順の凡例 8 行とまとめ。料金の額は書かない。スマホでも横にスクロールしない幅（560）
 */

const W = 560

/** 利用者・CloudFront */
const USER = { x: 20, y: 54, w: 520, h: 36 }
const CF = { x: 170, y: 112, w: 220, h: 40 }
/** ①②の縦の線の x */
const L1_X = 84
const L2_X = 124
/** CloudFront → 利用者の線の x */
const CF_UP_X = 280

/** 東京リージョンの枠 */
const REGION = { x: 8, y: 190, w: 544, h: 440 }
/** VPC・AZ の帯 */
const VPC = { x: 20, y: 214, w: 390, h: 312 }
const AZA = { x: 32, y: 244, w: 366, h: 106 }
const AZC = { x: 32, y: 366, w: 366, h: 130 }
/** EC2（幅・高さ） */
const EW = 84
const EH = 48
const EC2_1 = { x: 60, y: 272 }
const EC2_2 = { x: 186, y: 272 }
const EC2_3 = { x: 186, y: 404 }
/** パブリックサブネットと NAT ゲートウェイ */
const PUB = { x: 288, y: 254, w: 108, h: 90 }
const NAT = { x: 296, y: 280, w: 92, h: 46 }
/** NAT の料金のチップ（AZ-c の帯の右の空き） */
const NOTE = { x: 262, y: 380, w: 136, h: 86 }
/** ゲートウェイエンドポイントの口（VPC の下の辺にまたがる） */
const GEP = { x: 214, y: 514, w: 28, h: 24 }
/** S3 */
const S3 = { x: 20, y: 562, w: 390, h: 50 }
/** 大阪リージョン */
const OSAKA = { x: 8, y: 652, w: 544, h: 44 }

/** 線の通り道（VPC の右）：③ と ⑥ の縦の線の x */
const L3_X = 480
const L6_X = 440
/** ③ が VPC の上を横に走る y／⑥ が S3 に入る前に横に走る y */
const L3_Y = 232
const L6_Y = 542
/** ⑥ が S3 に入る x／⑧ が S3 から出る x */
const L6_IN_X = 380
const L8_X = 120

const mid = (b: { y: number; h: number }) => b.y + b.h / 2
const cx = (b: { x: number; w: number }) => b.x + b.w / 2
const ec2cx = (b: { x: number }) => b.x + EW / 2

/** 凡例 */
const BARS_TOP = OSAKA.y + OSAKA.h + 24
const BAR_X = 12
const BAR_R = W - 12
const BAR_H = 36
const BAR_GAP = 6

interface Row {
  num: string
  text: string
  paid: boolean
  /** チップの文字（既定は 無料／有料） */
  chip?: string
  note?: string
}
const ROWS: Row[] = [
  { num: '①', text: 'インターネット → AWS（受信：入ってくる）', paid: false },
  { num: '②', text: 'EC2 → インターネット（送信：出ていく）', paid: true },
  { num: '③', text: 'S3・EC2 → CloudFront', paid: false, note: 'CloudFront から利用者への送信は CloudFront の料金' },
  { num: '④', text: '同じ AZ の EC2 どうし（プライベート IP）', paid: false },
  { num: '⑤', text: 'AZ-a ⇄ AZ-c の EC2（行きも帰りも）', paid: true },
  { num: '⑥', text: 'EC2 → NAT ゲートウェイ → S3', paid: true, chip: '有料（NAT の処理料金）' },
  { num: '⑦', text: 'EC2 → ゲートウェイエンドポイント → S3（同じリージョン）', paid: false },
  { num: '⑧', text: '東京 → 大阪（リージョン間）', paid: true },
]
const rowH = (r: Row) => BAR_H + (r.note ? 20 : 0)
const ROW_Y = ROWS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? BARS_TOP : ys[i - 1] + rowH(ROWS[i - 1]) + BAR_GAP], [])
const SUMMARY_Y = ROW_Y[ROWS.length - 1] + rowH(ROWS[ROWS.length - 1]) + 28
const H = SUMMARY_Y + 44

/** 文字のおおよその幅（全角＝文字の大きさ、半角＝0.6 倍、空白＝0.3 倍） */
const textWidth = (s: string, size: number) =>
  [...s].reduce((a, ch) => a + (ch === ' ' ? size * 0.3 : ch.charCodeAt(0) > 0x2e7f ? size : size * 0.6), 0)

/** 無料の線：細い点線（緑）。d はパス */
function FreeLine({ d, both = false }: { d: string; both?: boolean }) {
  return (
    <path
      d={d}
      fill="none"
      stroke={C.ok}
      strokeWidth={1.8}
      strokeDasharray="2 4"
      strokeLinecap="round"
      strokeLinejoin="round"
      markerEnd="url(#arrow-ok)"
      markerStart={both ? 'url(#arrow-ok)' : undefined}
    />
  )
}

/** 有料の線：太い実線（橙） */
function PaidLine({ d, both = false }: { d: string; both?: boolean }) {
  return (
    <path d={d} fill="none" stroke={C.amber} strokeWidth={3.2} strokeLinejoin="round" markerEnd="url(#dtc-arrow-amber)" markerStart={both ? 'url(#dtc-arrow-amber)' : undefined} />
  )
}

/** 線に添える札（「① 無料」「② 有料」）。線の上に置けるよう下地つき */
function Pill({ x, y, num, paid, size = 13 }: { x: number; y: number; num: string; paid: boolean; size?: number }) {
  const text = `${num} ${paid ? '有料' : '無料'}`
  const w = Math.ceil(textWidth(text, size)) + 14
  const h = size + 9
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={paid ? C.amberSoft : C.okSoft} stroke={paid ? C.amber : C.ok} strokeWidth={1.5} />
      <Label x={x} y={y + size * 0.36} size={size} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 凡例の右端のチップ */
function Chip({ right, y, paid, text }: { right: number; y: number; paid: boolean; text: string }) {
  const w = Math.ceil(textWidth(text, 13)) + 20
  return (
    <g>
      <rect x={right - w} y={y} width={w} height={24} rx={12} fill={paid ? C.amberSoft : C.okSoft} stroke={paid ? C.amber : C.ok} strokeWidth={1.5} />
      <Label x={right - w / 2} y={y + 16.5} size={13} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 箱（1〜2 行の文字） */
function Node({ b, label, sub, size = 14, tone = 'plain' }: { b: { x: number; y: number; w: number; h: number }; label: string; sub?: string; size?: number; tone?: 'plain' | 'accent' | 'amber' }) {
  const stroke = tone === 'accent' ? C.accent : tone === 'amber' ? C.amber : C.line
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={8} fill={C.panel} stroke={stroke} strokeWidth={tone === 'plain' ? 1.5 : 2} />
      <Label x={cx(b)} y={mid(b) + (sub ? -3 : size * 0.36)} size={size} weight={700}>
        {label}
      </Label>
      {sub && (
        <Label x={cx(b)} y={mid(b) + 14} size={size - 2.5} color={C.muted} mono>
          {sub}
        </Label>
      )}
    </g>
  )
}

function Ec2({ b, ip }: { b: { x: number; y: number }; ip: string }) {
  return <Node b={{ x: b.x, y: b.y, w: EW, h: EH }} label="EC2" sub={ip} size={14} tone="accent" />
}

export default function DataTransferCosts(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="データ転送の料金：インターネットから AWS への受信、S3 や EC2 から CloudFront への転送、同じアベイラビリティーゾーンの中のプライベート IP どうしの通信、ゲートウェイエンドポイント経由の S3 への通信は無料。インターネットへの送信、アベイラビリティーゾーンをまたぐ通信、NAT ゲートウェイ経由の通信、リージョンをまたぐ通信には料金がかかる"
      >
        <defs>
          <marker id="dtc-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.amber} />
          </marker>
        </defs>

        {/* 見出しと線の凡例 */}
        <Label x={BAR_X} y={22} size={15} weight={700} anchor="start">
          データ転送の料金：どの線に料金がかかるか
        </Label>
        <path d={`M${BAR_X + 2} 38H${BAR_X + 40}`} stroke={C.ok} strokeWidth={1.8} strokeDasharray="2 4" strokeLinecap="round" />
        <Label x={BAR_X + 48} y={42} size={12.5} anchor="start">
          無料（細い点線）
        </Label>
        <path d="M180 38H218" stroke={C.amber} strokeWidth={3.2} />
        <Label x={226} y={42} size={12.5} anchor="start">
          有料（太い実線）
        </Label>
        <Label x={W - 12} y={42} size={12} anchor="end" color={C.muted}>
          料金の額は書かない
        </Label>

        {/* ---------- 利用者・CloudFront ---------- */}
        <rect x={USER.x} y={USER.y} width={USER.w} height={USER.h} rx={USER.h / 2} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
        <Label x={cx(USER)} y={mid(USER) + 5} size={15} weight={700}>
          インターネットの利用者
        </Label>
        <Node b={CF} label="Amazon CloudFront" size={14} />
        {/* CloudFront → 利用者（CloudFront の料金） */}
        <line x1={CF_UP_X} y1={CF.y} x2={CF_UP_X} y2={USER.y + USER.h + 2} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
        <Label x={CF_UP_X + 10} y={USER.y + USER.h + 15} size={11.5} anchor="start" color={C.muted}>
          利用者への送信は CloudFront の料金
        </Label>

        {/* ---------- 東京リージョン・VPC・AZ の枠 ---------- */}
        <rect x={REGION.x} y={REGION.y} width={REGION.w} height={REGION.h} rx={14} fill="none" stroke={C.fg} strokeWidth={1.6} />
        <Label x={L3_X - 14} y={REGION.y + 20} size={14} weight={700} anchor="end">
          東京リージョン
        </Label>
        <rect x={VPC.x} y={VPC.y} width={VPC.w} height={VPC.h} rx={12} fill="none" stroke={C.line} strokeWidth={1.6} />
        <Label x={VPC.x + 12} y={VPC.y + 18} size={14} weight={700} anchor="start">
          VPC
        </Label>
        <rect x={AZA.x} y={AZA.y} width={AZA.w} height={AZA.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="5 4" />
        <Label x={AZA.x + 12} y={AZA.y + 18} size={13} weight={700} anchor="start">
          AZ-a
        </Label>
        <rect x={AZC.x} y={AZC.y} width={AZC.w} height={AZC.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="5 4" />
        <Label x={AZC.x + 12} y={AZC.y + 18} size={13} weight={700} anchor="start">
          AZ-c
        </Label>
        {/* パブリックサブネット */}
        <rect x={PUB.x} y={PUB.y} width={PUB.w} height={PUB.h} rx={8} fill="none" stroke={C.line} strokeWidth={1.2} strokeDasharray="3 3" />
        <Label x={cx(PUB)} y={PUB.y + 15} size={11} color={C.muted}>
          パブリックサブネット
        </Label>

        {/* ---------- 線（箱より先に描いて、箱の後ろを通す） ---------- */}
        {/* ① 受信（下向き）・② 送信（上向き） */}
        <FreeLine d={`M${L1_X} ${USER.y + USER.h}V${EC2_1.y - 2}`} />
        <PaidLine d={`M${L2_X} ${EC2_1.y}V${USER.y + USER.h + 2}`} />
        <Pill x={L1_X} y={122} num="①" paid={false} />
        <Pill x={L2_X} y={170} num="②" paid />

        {/* ③ S3・EC2 → CloudFront（VPC の右の通り道を上がる） */}
        <FreeLine d={`M${S3.x + S3.w} ${mid(S3)}H${L3_X}V${CF.y + CF.h / 2}H${CF.x + CF.w + 2}`} />
        <path d={`M${ec2cx(EC2_2)} ${EC2_2.y}V${L3_Y}H${L3_X}`} fill="none" stroke={C.ok} strokeWidth={1.8} strokeDasharray="2 4" strokeLinecap="round" strokeLinejoin="round" />
        <Pill x={L3_X} y={420} num="③" paid={false} />

        {/* ④ 同じ AZ の中（EC2-1 ⇄ EC2-2） */}
        <FreeLine d={`M${EC2_1.x + EW + 1} ${EC2_1.y + EH / 2}H${EC2_2.x - 1}`} both />
        <Pill x={(EC2_1.x + EW + EC2_2.x) / 2} y={338} num="④" paid={false} size={12} />

        {/* ⑤ AZ をまたぐ（EC2-2 ⇄ EC2-3） */}
        <PaidLine d={`M${ec2cx(EC2_2)} ${EC2_2.y + EH + 1}V${EC2_3.y - 1}`} both />
        <Pill x={ec2cx(EC2_2) + 50} y={(EC2_2.y + EH + EC2_3.y) / 2} num="⑤" paid />

        {/* ⑥ EC2-2 → NAT ゲートウェイ → S3 */}
        <PaidLine d={`M${EC2_2.x + EW + 1} ${mid(NAT)}H${NAT.x - 2}`} />
        <PaidLine d={`M${NAT.x + NAT.w} ${mid(NAT)}H${L6_X}V${L6_Y}H${L6_IN_X}V${S3.y - 2}`} />
        <Pill x={L6_X} y={350} num="⑥" paid />

        {/* ⑦ EC2-3 → ゲートウェイエンドポイント → S3 */}
        <FreeLine d={`M${ec2cx(EC2_3)} ${EC2_3.y + EH}V${S3.y - 2}`} />
        <Pill x={ec2cx(EC2_3) - 50} y={476} num="⑦" paid={false} />

        {/* ⑧ 東京 → 大阪 */}
        <PaidLine d={`M${L8_X} ${S3.y + S3.h}V${OSAKA.y - 2}`} />
        <Pill x={L8_X + 50} y={(S3.y + S3.h + OSAKA.y) / 2} num="⑧" paid />

        {/* ---------- 箱 ---------- */}
        <Ec2 b={EC2_1} ip="10.0.1.10" />
        <Ec2 b={EC2_2} ip="10.0.1.20" />
        <Ec2 b={EC2_3} ip="10.0.2.10" />
        <Node b={NAT} label="NAT" sub="ゲートウェイ" size={13} tone="amber" />
        {/* NAT の料金のチップ */}
        <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={8} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.3} />
        {['NAT ゲートウェイ', '動いている時間と', '処理したデータ量で有料。', '付けたパブリック IPv4', 'アドレスも時間で有料'].map((t, i) => (
          <Label key={t} x={NOTE.x + 7} y={NOTE.y + 17 + i * 15} size={11} anchor="start" weight={i === 0 ? 700 : 400}>
            {t}
          </Label>
        ))}
        {/* ゲートウェイエンドポイントの口 */}
        <rect x={GEP.x} y={GEP.y} width={GEP.w} height={GEP.h} rx={4} fill={C.okSoft} stroke={C.ok} strokeWidth={1.8} />
        <Label x={GEP.x + GEP.w + 8} y={GEP.y + 10} size={11.5} anchor="start" weight={700}>
          ゲートウェイ
        </Label>
        <Label x={GEP.x + GEP.w + 8} y={GEP.y + 23} size={11.5} anchor="start" weight={700}>
          エンドポイント
        </Label>

        {/* S3 */}
        <rect x={S3.x} y={S3.y} width={S3.w} height={S3.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
        <Label x={S3.x + 16} y={mid(S3) + 5} size={15} weight={700} anchor="start">
          Amazon S3
        </Label>
        <Label x={S3.x + 110} y={mid(S3) + 5} size={12} anchor="start" color={C.muted}>
          （同じリージョン）
        </Label>

        {/* 大阪リージョン */}
        <rect x={OSAKA.x} y={OSAKA.y} width={OSAKA.w} height={OSAKA.h} rx={14} fill="none" stroke={C.fg} strokeWidth={1.6} />
        <Label x={OSAKA.x + 16} y={mid(OSAKA) + 5} size={14} weight={700} anchor="start">
          大阪リージョン
        </Label>
        <Label x={OSAKA.x + 130} y={mid(OSAKA) + 5} size={12} anchor="start" color={C.muted}>
          （ほかのリージョン。S3 のレプリケーションや EC2 どうしの通信など）
        </Label>

        {/* ---------- 凡例（番号順） ---------- */}
        {ROWS.map((r, i) => {
          const y = ROW_Y[i]
          return (
            <g key={r.num}>
              <rect x={BAR_X} y={y} width={BAR_R - BAR_X} height={rowH(r)} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
              <text x={BAR_X + 14} y={y + 23} fontSize={13} fill={C.fg}>
                <tspan fontWeight={700} fontSize={15}>
                  {r.num}
                </tspan>
                <tspan dx={6}>{r.text}</tspan>
              </text>
              <Chip right={BAR_R - 10} y={y + 6} paid={r.paid} text={r.chip ?? (r.paid ? '有料' : '無料')} />
              {r.note && (
                <Label x={BAR_X + 14} y={y + 44} size={12} anchor="start" color={C.muted}>
                  {r.note}
                </Label>
              )}
            </g>
          )
        })}

        <Label x={BAR_X} y={SUMMARY_Y} size={13.5} weight={700} anchor="start">
          受信と、同じ AZ の中のプライベートな通信は無料。
        </Label>
        <Label x={BAR_X} y={SUMMARY_Y + 20} size={13} anchor="start">
          AZ・リージョン・インターネットの境目を越える通信には、基本的に料金がかかる
        </Label>
        <Label x={BAR_X} y={SUMMARY_Y + 38} size={12.5} anchor="start" color={C.muted}>
          （③のような例外もある）
        </Label>
      </Svg>
    </div>
  )
}
