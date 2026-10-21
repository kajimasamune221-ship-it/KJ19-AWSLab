import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * データ転送の料金：どの線に料金がかかるか（静的な構成図。東京リージョン）。
 * 上から下へ：インターネットの利用者 → Amazon CloudFront → 東京リージョンの枠（VPC：AZ-a の帯・AZ-c の帯を上下に積む → Amazon S3）→ 大阪リージョン。
 * 線は 8 本：① インターネット → AWS（受信）無料／② EC2 → インターネット（送信）有料／③ S3・EC2 → CloudFront 無料／
 * ④ 同じ AZ の EC2 どうし（プライベート IP）無料／⑤ AZ-a ⇄ AZ-c 有料／⑥ EC2 → NAT ゲートウェイ → S3 有料（NAT の処理料金）／
 * ⑦ EC2 → ゲートウェイエンドポイント → S3 無料／⑧ 東京 → 大阪 有料。
 * 有料＝太い実線＋「有料」、無料＝細い点線＋「無料」（色は補助）。VPC の右に線の通り道を取り、線どうしが交差しないようにする。
 * ①② の EC2 はパブリックサブネットにあり、パブリック IP も持つ（箱に「パブリック IP あり」、箱の下に「パブリックサブネット」）。NAT の料金のチップは EC2 と重ならないよう AZ-c の帯の右に置く。
 * ④ の札は、EC2-1 と EC2-2 のあいだ（④ の矢印）の真上に置く（下は「パブリックサブネット」の文字と ⑤ の線で埋まっているため）。
 * 図の下に番号順の凡例 8 行とまとめ。料金の額は書かない。スマホでも横にスクロールしない幅（560）。PC では高さで縮むので、縦は 1000 を超えないように詰める
 */

const W = 560

/** 利用者・CloudFront */
const USER = { x: 20, y: 50, w: 520, h: 32 }
const CF = { x: 170, y: 104, w: 220, h: 34 }
/** ①②の縦の線の x */
const L1_X = 84
const L2_X = 124
/** CloudFront → 利用者の線の x */
const CF_UP_X = 280

/** 文字の幅（kit の広めの見積もり）。丸数字（①〜⑳）は実機では全角の幅なので、全角として数える */
const tw = (s: string, size: number, bold = false) => textWidth(s.replace(/[\u2460-\u2473]/g, '\u3000'), size, bold)
/** 等幅の文字（IP アドレス）の幅の見積もり。等幅フォントは 1 文字 0.6em なので、少し広めに 0.62em で数える */
const monoW = (s: string, size: number) => s.length * 0.62 * size
/** 箱の中の文字の左右の余白（枠の線の内側から） */
const PAD = 8

/** 東京リージョンの枠 */
const REGION = { x: 8, y: 152, w: 544, h: 380 }
/**
 * VPC・AZ の帯。AZ の帯の中は、帯の点線から箱まで 8 以上あける。
 * AZ-a の帯：左上に「AZ-a」の文字 → その下に EC2-1・EC2-2・パブリックサブネット（NAT ゲートウェイ）を横に並べ、下に ④⑤ の札
 */
const VPC = { x: 20, y: 180, w: 417, h: 270 }
const AZA = { x: 32, y: 208, w: 393, h: 120 }
const AZC = { x: 32, y: 340, w: 393, h: 96 }
/** EC2（幅・高さ）。幅は IP アドレス（等幅 12）の幅＋左右の余白＋枠の線 */
const EW = Math.ceil(monoW('10.0.1.20', 12) + 2 * PAD + 2)
const EH = 46
/**
 * EC2-1 はパブリック IP も持つので 3 行の箱。幅はいちばん長い「パブリック IP あり」（12.5・太字）で決める。
 * 上の辺は EC2-2 とそろえ（上に ④ の札を置く空きを作る）、高さは 3 行の上下に 5 以上の余白が残る 58
 */
const EC2_1_SUB = 'パブリック IP あり'
const EC2_1 = { x: AZA.x + 8, y: 244, w: Math.ceil(textWidth(EC2_1_SUB, 12.5, true) + 2 * PAD + 2), h: 58 }
/** EC2-1 と EC2-2 のあいだ（④ の両向きの矢印が入る） */
const EC2_2 = { x: EC2_1.x + EC2_1.w + 32, y: 244 }
const EC2_3 = { x: 160, y: 354 }
/** パブリックサブネットと NAT ゲートウェイ（名前は枠のすぐ上）。NAT の幅は「ゲートウェイ」（13・太字）＋余白 */
const NAT_W = Math.ceil(textWidth('ゲートウェイ', 13, true) + 2 * PAD + 2)
const PUB = { x: EC2_2.x + EW + 12, y: 235, w: NAT_W + 20, h: 64 }
const NAT = { x: PUB.x + 10, y: 245, w: NAT_W, h: 44 }
/** NAT の料金のチップ（AZ-c の帯の右の空き。EC2-3 より右）。幅はいちばん長い行＋余白 */
const NOTE_LINES = ['NAT ゲートウェイ', '時間とデータ量で有料', '付けたパブリック IPv4', 'アドレスも時間で有料']
const NOTE_W = Math.ceil(Math.max(...NOTE_LINES.map((t, i) => textWidth(t, 13, i === 0))) + 2 * PAD + 2)
const NOTE = { x: AZC.x + AZC.w - 8 - NOTE_W, y: 348, w: NOTE_W, h: 80 }
/** ゲートウェイエンドポイントの口（VPC の下の辺にまたがる） */
const GEP = { w: 24, h: 24 }
/** S3 */
const S3 = { x: 20, y: 476, w: 390, h: 44 }
/** 大阪リージョン（東京リージョンの枠とのあいだに ⑧ の札を置くので、札の上下に 7 ずつあける） */
const OSAKA = { x: 8, y: 568, w: 544, h: 38 }

/** 線の通り道（VPC の右）：③ と ⑥ の縦の線の x */
const L3_X = 514
const L6_X = 474
/** ③ が VPC の上を横に走る y */
const L3_Y = 194
/** ⑥ が S3 に入る y／③ が S3 から出る y（どちらも S3 の右の辺） */
const L6_IN_Y = S3.y + 14
const L3_OUT_Y = S3.y + 30
/** ⑤ の縦の線の x（EC2-2 と EC2-3 の両方の幅に入る位置。左の ④ の札と右の ⑤ の札のあいだ）／⑧ が S3 から出る x */
const L5_X = 226
const L8_X = 120
/** ④⑤⑥ の札の y（AZ-a の帯の下の辺の少し上） */
const PILL_Y = 309
/**
 * EC2-1 の置き場所の名前「パブリックサブネット」（12）。AZ-a の帯の点線と EC2-1 のあいだ・①② の線の通り道に、
 * 枠で囲むすき間がないので、EC2-1 の箱のすぐ下（左端をそろえる）に添える。
 * ④ の札は、④ の矢印（EC2-1 と EC2-2 のあいだ）の真上、AZ-a の帯の上の点線と箱の上の辺のまん中に置く
 */
const EC2_1_SUBNET = 'パブリックサブネット'
const PILL4_X = (EC2_1.x + EC2_1.w + EC2_2.x) / 2
const PILL4_Y = (AZA.y + EC2_2.y) / 2

const mid = (b: { y: number; h: number }) => b.y + b.h / 2
const cx = (b: { x: number; w: number }) => b.x + b.w / 2
const ec2cx = (b: { x: number }) => b.x + EW / 2
const ec2mid = (b: { y: number }) => b.y + EH / 2

/** 凡例 */
const BARS_TOP = OSAKA.y + OSAKA.h + 18
const BAR_X = 12
const BAR_R = W - 12
/** 凡例の行の高さ。右端のチップ（高さ 22）の上下に 4 ずつあけて、チップの枠と行の枠が二重に見えないようにする */
const BAR_H = 30
const BAR_GAP = 4

interface Row {
  num: string
  text: string
  paid: boolean
  /** チップの文字（既定は 無料／有料） */
  chip?: string
  /** 同じ行の後ろに添える補足 */
  note?: string
}
const ROWS: Row[] = [
  { num: '①', text: 'インターネット → AWS（受信：入ってくる）', paid: false },
  { num: '②', text: 'EC2 → インターネット（送信：出ていく）', paid: true },
  { num: '③', text: 'S3・EC2 → CloudFront', paid: false, note: '（利用者への送信は CloudFront の料金）' },
  { num: '④', text: '同じ AZ の EC2 どうし（プライベート IP）', paid: false },
  { num: '⑤', text: 'AZ-a と AZ-c のあいだの EC2（行きも帰りも）', paid: true },
  { num: '⑥', text: 'EC2 → NAT ゲートウェイ → S3', paid: true, chip: '有料（NAT の処理料金）' },
  { num: '⑦', text: 'EC2 → ゲートウェイエンドポイント → S3（同じリージョン）', paid: false },
  { num: '⑧', text: '東京 → 大阪（リージョン間）', paid: true },
]
const ROW_Y = ROWS.map((_, i) => BARS_TOP + i * (BAR_H + BAR_GAP))
const SUMMARY_Y = ROW_Y[ROWS.length - 1] + BAR_H + 22
const H = SUMMARY_Y + 86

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

/**
 * 線に添える札（「① 無料」「② 有料」）。線の上に置けるよう下地つき。
 * 文字と枠のあいだを上下左右とも 4 以上あける（左右は丸い端の分まで見込んで 10 ずつ、高さは 24）
 */
function Pill({ x, y, num, paid, size = 13 }: { x: number; y: number; num: string; paid: boolean; size?: number }) {
  const text = `${num} ${paid ? '有料' : '無料'}`
  const w = Math.ceil(tw(text, size, true)) + 20
  const h = size + 11
  return (
    <g>
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} fill={paid ? C.amberSoft : C.okSoft} stroke={paid ? C.amber : C.ok} strokeWidth={1.5} />
      <Label x={x} y={y + size * 0.36} size={size} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 凡例の右端のチップ（高さ 22。文字 12.5 の上下左右に 4 以上の余白） */
function Chip({ right, y, paid, text }: { right: number; y: number; paid: boolean; text: string }) {
  const w = Math.ceil(tw(text, 12.5, true)) + 22
  return (
    <g>
      <rect x={right - w} y={y} width={w} height={22} rx={11} fill={paid ? C.amberSoft : C.okSoft} stroke={paid ? C.amber : C.ok} strokeWidth={1.5} />
      <Label x={right - w / 2} y={y + 15.5} size={12.5} weight={700}>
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
        <Label x={cx(b)} y={mid(b) + 14} size={12} color={C.muted} mono>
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
        <Label x={BAR_X} y={20} size={15} weight={700} anchor="start">
          データ転送の料金：どの線に料金がかかるか
        </Label>
        <path d={`M${BAR_X + 2} 36H${BAR_X + 40}`} stroke={C.ok} strokeWidth={1.8} strokeDasharray="2 4" strokeLinecap="round" />
        <Label x={BAR_X + 48} y={40} size={13} anchor="start">
          無料（細い点線）
        </Label>
        <path d="M186 36H224" stroke={C.amber} strokeWidth={3.2} />
        <Label x={232} y={40} size={13} anchor="start">
          有料（太い実線）
        </Label>

        {/* ---------- 利用者・CloudFront ---------- */}
        <rect x={USER.x} y={USER.y} width={USER.w} height={USER.h} rx={USER.h / 2} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
        <Label x={cx(USER)} y={mid(USER) + 5} size={15} weight={700}>
          インターネットの利用者
        </Label>
        <Node b={CF} label="Amazon CloudFront" size={14} />
        {/* CloudFront → 利用者（CloudFront の料金） */}
        <line x1={CF_UP_X} y1={CF.y} x2={CF_UP_X} y2={USER.y + USER.h + 2} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
        {/* 利用者の枠（下の辺 82）と CloudFront の箱（上の辺 104）のまん中に置き、上下とも 4 以上あける */}
        <Label x={CF_UP_X + 10} y={CF.y - 6.5} size={12} anchor="start" color={C.muted}>
          利用者への送信は CloudFront の料金
        </Label>

        {/* ---------- 東京リージョン・VPC・AZ の枠 ---------- */}
        <rect x={REGION.x} y={REGION.y} width={REGION.w} height={REGION.h} rx={14} fill="none" stroke={C.fg} strokeWidth={1.6} />
        <Label x={L3_X - 14} y={REGION.y + 19} size={14} weight={700} anchor="end">
          東京リージョン
        </Label>
        <rect x={VPC.x} y={VPC.y} width={VPC.w} height={VPC.h} rx={12} fill="none" stroke={C.line} strokeWidth={1.6} />
        <Label x={VPC.x + 12} y={VPC.y + 19} size={14} weight={700} anchor="start">
          VPC
        </Label>
        <rect x={AZA.x} y={AZA.y} width={AZA.w} height={AZA.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="5 4" />
        <Label x={AZA.x + 12} y={AZA.y + 17} size={13} weight={700} anchor="start">
          AZ-a
        </Label>
        <rect x={AZC.x} y={AZC.y} width={AZC.w} height={AZC.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="5 4" />
        <Label x={AZC.x + 12} y={AZC.y + 17} size={13} weight={700} anchor="start">
          AZ-c
        </Label>
        {/* パブリックサブネット（名前は枠のすぐ上に置く） */}
        <rect x={PUB.x} y={PUB.y} width={PUB.w} height={PUB.h} rx={8} fill="none" stroke={C.line} strokeWidth={1.2} strokeDasharray="3 3" />
        <Label x={PUB.x + PUB.w} y={PUB.y - 7} size={12.5} anchor="end" color={C.muted}>
          パブリックサブネット
        </Label>

        {/* ---------- 線（箱より先に描いて、箱の後ろを通す） ---------- */}
        {/* ① 受信（下向き）・② 送信（上向き） */}
        <FreeLine d={`M${L1_X} ${USER.y + USER.h}V${EC2_1.y - 2}`} />
        <PaidLine d={`M${L2_X} ${EC2_1.y}V${USER.y + USER.h + 2}`} />
        <Pill x={L1_X} y={104} num="①" paid={false} />
        <Pill x={L2_X} y={134} num="②" paid />

        {/* ③ S3・EC2 → CloudFront（VPC の右の通り道を上がる） */}
        <FreeLine d={`M${S3.x + S3.w} ${L3_OUT_Y}H${L3_X}V${mid(CF)}H${CF.x + CF.w + 2}`} />
        <path d={`M${ec2cx(EC2_2)} ${EC2_2.y}V${L3_Y}H${L3_X}`} fill="none" stroke={C.ok} strokeWidth={1.8} strokeDasharray="2 4" strokeLinecap="round" strokeLinejoin="round" />
        <Pill x={L3_X} y={410} num="③" paid={false} />

        {/* ④ 同じ AZ の中（EC2-1 ⇄ EC2-2） */}
        <FreeLine d={`M${EC2_1.x + EC2_1.w + 1} ${ec2mid(EC2_2)}H${EC2_2.x - 1}`} both />
        <Pill x={PILL4_X} y={PILL4_Y} num="④" paid={false} />

        {/* ⑤ AZ をまたぐ（EC2-2 ⇄ EC2-3） */}
        <PaidLine d={`M${L5_X} ${EC2_2.y + EH + 1}V${EC2_3.y - 1}`} both />
        <Pill x={L5_X + 38} y={PILL_Y} num="⑤" paid />

        {/* ⑥ EC2-2 → NAT ゲートウェイ → S3（S3 の右の辺に入る） */}
        <PaidLine d={`M${EC2_2.x + EW + 1} ${ec2mid(EC2_2)}H${NAT.x - 2}`} />
        <PaidLine d={`M${NAT.x + NAT.w} ${mid(NAT)}H${L6_X}V${L6_IN_Y}H${S3.x + S3.w + 2}`} />
        <Pill x={L6_X} y={PILL_Y} num="⑥" paid />

        {/* ⑦ EC2-3 → ゲートウェイエンドポイント → S3 */}
        <FreeLine d={`M${ec2cx(EC2_3)} ${EC2_3.y + EH}V${S3.y - 2}`} />
        <Pill x={ec2cx(EC2_3) - 44} y={418} num="⑦" paid={false} />

        {/* ⑧ 東京 → 大阪 */}
        <PaidLine d={`M${L8_X} ${S3.y + S3.h}V${OSAKA.y - 2}`} />
        <Pill x={L8_X + 50} y={(REGION.y + REGION.h + OSAKA.y) / 2} num="⑧" paid />

        {/* ---------- 箱 ---------- */}
        {/* EC2-1：プライベート IP に加えてパブリック IP も持つ（①② でインターネットと直接やりとりする） */}
        <rect x={EC2_1.x} y={EC2_1.y} width={EC2_1.w} height={EC2_1.h} rx={8} fill={C.panel} stroke={C.accent} strokeWidth={2} />
        <Label x={cx(EC2_1)} y={EC2_1.y + 19} size={14} weight={700}>
          EC2
        </Label>
        <Label x={cx(EC2_1)} y={EC2_1.y + 34} size={12} color={C.muted} mono>
          10.0.0.10
        </Label>
        <Label x={cx(EC2_1)} y={EC2_1.y + 50} size={12.5} weight={700}>
          {EC2_1_SUB}
        </Label>
        {/* EC2-1 はパブリックサブネットにある（下のまとめの「①② の EC2 はパブリックサブネットに置き」と合わせる） */}
        <Label x={EC2_1.x} y={EC2_1.y + EC2_1.h + 17} size={12} anchor="start" color={C.muted}>
          {EC2_1_SUBNET}
        </Label>
        <Ec2 b={EC2_2} ip="10.0.1.20" />
        <Ec2 b={EC2_3} ip="10.0.2.10" />
        {/* NAT ゲートウェイ（2 行とも 13 以上） */}
        <rect x={NAT.x} y={NAT.y} width={NAT.w} height={NAT.h} rx={8} fill={C.panel} stroke={C.amber} strokeWidth={2} />
        <Label x={cx(NAT)} y={NAT.y + 19} size={14} weight={700}>
          NAT
        </Label>
        <Label x={cx(NAT)} y={NAT.y + 36} size={13} weight={700}>
          ゲートウェイ
        </Label>
        {/* NAT の料金のチップ */}
        <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={8} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.3} />
        {NOTE_LINES.map((t, i) => (
          <Label key={t} x={NOTE.x + PAD + 1} y={NOTE.y + 19 + i * 17} size={13} anchor="start" weight={i === 0 ? 700 : 400}>
            {t}
          </Label>
        ))}
        {/* ゲートウェイエンドポイントの口（VPC の下の辺にまたがる）。名前は VPC の枠の外（下）に 1 行で */}
        <rect x={ec2cx(EC2_3) - GEP.w / 2} y={VPC.y + VPC.h - GEP.h / 2} width={GEP.w} height={GEP.h} rx={4} fill={C.okSoft} stroke={C.ok} strokeWidth={1.8} />
        <Label x={ec2cx(EC2_3) + GEP.w / 2 + 6} y={VPC.y + VPC.h + 17} size={12.5} anchor="start" weight={700}>
          ゲートウェイエンドポイント
        </Label>

        {/* S3 */}
        <rect x={S3.x} y={S3.y} width={S3.w} height={S3.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
        <text x={S3.x + 16} y={mid(S3) + 5} fontSize={15} fontWeight={700} fill={C.fg}>
          Amazon S3
          <tspan dx={8} fontSize={13} fontWeight={400} fill={C.muted}>
            （同じリージョン）
          </tspan>
        </text>

        {/* 大阪リージョン */}
        <rect x={OSAKA.x} y={OSAKA.y} width={OSAKA.w} height={OSAKA.h} rx={14} fill="none" stroke={C.fg} strokeWidth={1.6} />
        <text x={OSAKA.x + 16} y={mid(OSAKA) + 5} fontSize={14} fontWeight={700} fill={C.fg}>
          大阪リージョン
          <tspan dx={8} fontSize={12.5} fontWeight={400} fill={C.muted}>
            （ほかのリージョン：S3 のレプリケーション・EC2 間の通信など）
          </tspan>
        </text>

        {/* ---------- 凡例（番号順） ---------- */}
        {ROWS.map((r, i) => {
          const y = ROW_Y[i]
          return (
            <g key={r.num}>
              <rect x={BAR_X} y={y} width={BAR_R - BAR_X} height={BAR_H} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
              <text x={BAR_X + 12} y={y + 20} fontSize={13} fill={C.fg}>
                <tspan fontWeight={700} fontSize={15}>
                  {r.num}
                </tspan>
                <tspan dx={6}>{r.text}</tspan>
                {r.note && (
                  <tspan dx={4} fontSize={12.5} fill={C.muted}>
                    {r.note}
                  </tspan>
                )}
              </text>
              <Chip right={BAR_R - 8} y={y + 4} paid={r.paid} text={r.chip ?? (r.paid ? '有料' : '無料')} />
            </g>
          )
        })}

        <Label x={BAR_X} y={SUMMARY_Y} size={13.5} weight={700} anchor="start">
          受信と、同じ AZ の中のプライベートな通信は無料。
        </Label>
        <Label x={BAR_X} y={SUMMARY_Y + 19} size={13} anchor="start">
          AZ・リージョン・インターネットの境目を越える通信には、基本的に料金がかかる
        </Label>
        <Label x={BAR_X} y={SUMMARY_Y + 37} size={13} anchor="start" color={C.muted}>
          （③のような例外もある）
        </Label>
        <Label x={BAR_X} y={SUMMARY_Y + 59} size={13} anchor="start">
          ①② の EC2 はパブリックサブネットに置き、パブリック IP を持つ
        </Label>
        <Label x={BAR_X} y={SUMMARY_Y + 77} size={13} anchor="start" color={C.muted}>
          （ほかの EC2 はプライベートサブネットにあり、外へは NAT ゲートウェイを通る）
        </Label>
      </Svg>
    </div>
  )
}
