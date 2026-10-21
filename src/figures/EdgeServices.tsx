import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * Amazon CloudFront と AWS Global Accelerator のちがい（静的な図）。
 * 上から下へ：
 * ① Amazon CloudFront の区画：通り道を 1 行で（利用者 → エッジロケーション〈キャッシュの箱〉→ オリジン〈S3・ALB〉）
 * ② AWS Global Accelerator の区画：通り道を 1 行で（利用者 → エッジロケーション〈固定の IP アドレスの札〉→ AWS のネットワーク → エンドポイント）
 * ③ 比べる項目を 4 本の横長のバーで縦に積む（扱う通信・キャッシュ・IP アドレス・向いている用途）。
 *    各バーは見出しの下に「CloudFront：…」「Global Accelerator：…」の行を重ねる（3 列の表にはしない）
 * ④ 共通点（エッジロケーションと AWS のネットワーク、Shield Standard）
 * 2 つの通り道は同じ列の位置にそろえ、CloudFront のオリジンへの矢印は「キャッシュにないときだけ」と長く描く。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560
const SX = 8
const SW = W - SX * 2
const TX = SX + 14
const TR = SX + SW - 14

// ---- 通り道の列（2 つの区画で同じ位置。箱の間は 26 あけて、矢印の線が見えるようにする） ----
// 「AWS のネットワーク」（13 の太字）が左右に 8 以上の余白で収まるよう、真ん中の箱を広めにする
const COL_USER = { x: 14, w: 54 }
const COL_EDGE = { x: 94, w: 134 }
const COL_NET = { x: 254, w: 140 }
const COL_END = { x: 420, w: 124 }
const NODE_H = 68
/** 箱の中の札（キャッシュの箱・固定の IP アドレス）：上端・高さ・文字の基準線と、札の下の補足の基準線（札の枠と字の上下・箱の名前・補足は 4 以上あける） */
const TAG_Y = 24.5
const TAG_H = 22
const TAG_BASE = 40
const TAG_SUB_BASE = 61.5

// ---- 縦の配置 ----
const SEC_H = 112
const CF = { y: 8, h: SEC_H }
const GA = { y: CF.y + CF.h + 12, h: SEC_H }
const BARS_Y = GA.y + GA.h + 18
const LINE = 18
const BAR_GAP = 8

interface Part {
  t: string
  bold?: boolean
  color?: string
}
type Row = Part[]
interface Item {
  title: string
  rows: Row[]
}

const CF_P: Part = { t: 'CloudFront：', bold: true }
const GA_P: Part = { t: 'Global Accelerator：', bold: true }

/** 比べる項目（行の先頭が「CloudFront：」「Global Accelerator：」でない行は、前の行の続き） */
const ITEMS: Item[] = [
  {
    title: '扱う通信',
    rows: [
      [CF_P, { t: 'HTTP・HTTPS（WebSocket も）' }],
      [GA_P, { t: 'TCP・UDP（HTTP 以外の通信も）' }],
    ],
  },
  {
    title: 'キャッシュ',
    rows: [
      [CF_P, { t: '○ する', bold: true, color: C.ok }, { t: '（静的なコンテンツ。動的なコンテンツも速く届ける）' }],
      [GA_P, { t: '× しない', bold: true, color: C.warn }, { t: '（毎回エンドポイントまで届ける）' }],
    ],
  },
  {
    title: 'IP アドレス',
    rows: [
      [CF_P, { t: 'ふつうはドメイン名（xxx.cloudfront.net）で使う。' }],
      [{ t: 'IP アドレスは決まっていない（固定の IP は申請して使うオプション）' }],
      [GA_P, { t: '固定のエニーキャスト IP アドレス（IPv4 で 2 つ）。' }],
      [{ t: '相手のファイアウォールの許可リストに登録しやすい' }],
    ],
  },
  {
    title: '向いている用途',
    rows: [
      [CF_P, { t: 'Web サイト・画像・動画の配信、S3 の静的サイト（OAC）、' }],
      [{ t: 'エッジでの関数の実行（CloudFront Functions・Lambda@Edge）' }],
      [GA_P, { t: 'ゲーム・IoT・音声通話、IP アドレスを固定したいとき、' }],
      [{ t: 'リージョン間のすばやいフェイルオーバー（DNS のキャッシュに左右されない）' }],
    ],
  },
]

/** バーの中の縦の位置：見出しの基準線・区切りの点線・1 行目の基準線（点線と字の上下は 5 ほどあける） */
const BAR_TITLE_Y = 19
const BAR_RULE_Y = 27
const BAR_ROW_Y = 44
const barH = (item: Item) => BAR_ROW_Y + LINE * (item.rows.length - 1) + 12

/** バーの上端の y を順に求める */
const BAR_Y: number[] = []
{
  let y = BARS_Y
  for (const it of ITEMS) {
    BAR_Y.push(y)
    y += barH(it) + BAR_GAP
  }
}
const COMMON_Y = BAR_Y[ITEMS.length - 1] + barH(ITEMS[ITEMS.length - 1]) + 16
const COMMON_H = 19 + 20 + LINE + 14
const H = COMMON_Y + COMMON_H + 8

/** 1 行の文字（先頭の太字・色つきの部分を混ぜられる） */
function TextRow({ x, y, parts, size = 13 }: { x: number; y: number; parts: Part[]; size?: number }) {
  return (
    <text x={x} y={y} fontSize={size} fill={C.fg}>
      {parts.map((p, i) => (
        <tspan key={i} fontWeight={p.bold ? 700 : 400} fill={p.color}>
          {p.t}
        </tspan>
      ))}
    </text>
  )
}

/** 人の形（頭と胴）。下に「利用者」 */
function Person({ cx, y }: { cx: number; y: number }) {
  return (
    <g>
      <circle cx={cx} cy={y + 14} r={8} fill={C.bg} stroke={C.fg} strokeWidth={2} />
      <path d={`M${cx - 12} ${y + 45}v-9q0 -12 12 -12q12 0 12 12v9z`} fill={C.bg} stroke={C.fg} strokeWidth={2} strokeLinejoin="round" />
      <Label x={cx} y={y + 61} size={12.5} weight={700}>
        利用者
      </Label>
    </g>
  )
}

/** 通り道の箱：名前＋（札か 2 行の補足） */
function Node({ col, y, title, tag, subs = [], tone = 'accent' }: { col: { x: number; w: number }; y: number; title: string; tag?: string; subs?: string[]; tone?: 'accent' | 'info' }) {
  const cx = col.x + col.w / 2
  return (
    <g>
      <rect x={col.x} y={y} width={col.w} height={NODE_H} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <Label x={cx} y={y + 18} size={13} weight={700}>
        {title}
      </Label>
      {tag && (
        <g>
          <rect x={col.x + 10} y={y + TAG_Y} width={col.w - 20} height={TAG_H} rx={5} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.4} />
          <Label x={cx} y={y + TAG_BASE} size={11.5} weight={700}>
            {tag}
          </Label>
        </g>
      )}
      {subs.map((s, i) => (
        <Label key={s} x={cx} y={y + (tag ? TAG_SUB_BASE : 38 + i * 17)} size={11.5} color={C.fg}>
          {s}
        </Label>
      ))}
    </g>
  )
}

/** 右向きの矢印（箱と箱のあいだ） */
function Right({ x1, x2, y, label, below }: { x1: number; x2: number; y: number; label?: string; below?: string }) {
  return (
    <g>
      <line x1={x1 + 2} y1={y} x2={x2 - 3} y2={y} stroke={C.fg} strokeWidth={2} markerEnd="url(#arrow)" />
      {label && (
        <Label x={(x1 + x2) / 2} y={y - 7} size={11.5} color={C.fg}>
          {label}
        </Label>
      )}
      {below && (
        <Label x={(x1 + x2) / 2} y={y + 16} size={11.5} color={C.muted}>
          {below}
        </Label>
      )}
    </g>
  )
}

/** 区画（見出しと 1 行の説明。中に通り道） */
function Section({ y, h, title, desc, children }: { y: number; h: number; title: string; desc: string; children: ReactNode }) {
  return (
    <g>
      <rect x={SX} y={y} width={SW} height={h} rx={10} fill={C.bg} stroke={C.accent} strokeWidth={2} />
      <text x={TX} y={y + 22} fontSize={15} fontWeight={700} fill={C.fg}>
        {title}
        <tspan dx={8} fontSize={12.5} fontWeight={400} fill={C.muted}>
          {desc}
        </tspan>
      </text>
      {children}
    </g>
  )
}

export default function EdgeServices(_: FigureProps) {
  const cfRow = CF.y + 34
  const gaRow = GA.y + 34
  const mid = NODE_H / 2
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Amazon CloudFront と AWS Global Accelerator のちがい：CloudFront は利用者 → エッジロケーションのキャッシュ → オリジン、Global Accelerator は利用者 → 固定の IP アドレスのエッジロケーション → AWS のネットワーク → エンドポイント。扱う通信・キャッシュ・IP アドレス・向いている用途を比べ、どちらもエッジロケーションと AWS のネットワークを使い Shield Standard が守る"
      >
        {/* ---------- ① Amazon CloudFront ---------- */}
        <Section y={CF.y} h={CF.h} title="Amazon CloudFront" desc="コンテンツ配信（CDN）：近くのエッジからキャッシュを返す">
          <Person cx={COL_USER.x + COL_USER.w / 2} y={cfRow} />
          <Right x1={COL_USER.x + COL_USER.w} x2={COL_EDGE.x} y={cfRow + mid} />
          <Node col={COL_EDGE} y={cfRow} title="エッジロケーション" tag="キャッシュの箱" subs={['ヒットならここで返す']} />
          <Right x1={COL_EDGE.x + COL_EDGE.w} x2={COL_END.x} y={cfRow + mid} label="キャッシュにないときだけ" below="（ヒットなら行かない）" />
          <Node col={COL_END} y={cfRow} title="オリジン" subs={['S3・ALB など', '元のデータの置き場']} />
        </Section>

        {/* ---------- ② AWS Global Accelerator ---------- */}
        <Section y={GA.y} h={GA.h} title="AWS Global Accelerator" desc="固定 IP の入口から、AWS のネットワークで近道">
          <Person cx={COL_USER.x + COL_USER.w / 2} y={gaRow} />
          <Right x1={COL_USER.x + COL_USER.w} x2={COL_EDGE.x} y={gaRow + mid} />
          <Node col={COL_EDGE} y={gaRow} title="エッジロケーション" tag="固定の IP アドレス" tone="info" subs={['いちばん近い入口']} />
          <Right x1={COL_EDGE.x + COL_EDGE.w} x2={COL_NET.x} y={gaRow + mid} />
          <Node col={COL_NET} y={gaRow} title="AWS のネットワーク" subs={['混雑した経路を避け', 'ここを通って近道']} />
          <Right x1={COL_NET.x + COL_NET.w} x2={COL_END.x} y={gaRow + mid} />
          <Node col={COL_END} y={gaRow} title="エンドポイント" subs={['ALB・NLB・EC2', 'Elastic IP アドレス']} />
        </Section>

        {/* ---------- ③ 比べる項目（横長のバー） ---------- */}
        {ITEMS.map((it, i) => {
          const y = BAR_Y[i]
          return (
            <g key={it.title}>
              <rect x={SX} y={y} width={SW} height={barH(it)} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
              <Label x={TX} y={y + BAR_TITLE_Y} size={13.5} anchor="start" weight={700} color={C.accent}>
                {it.title}
              </Label>
              <line x1={TX} y1={y + BAR_RULE_Y} x2={TR} y2={y + BAR_RULE_Y} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />
              {it.rows.map((row, ri) => (
                <TextRow key={ri} x={row[0].bold ? TX : TX + 13} y={y + BAR_ROW_Y + LINE * ri} parts={row} />
              ))}
            </g>
          )
        })}

        {/* ---------- ④ 共通点 ---------- */}
        <rect x={SX} y={COMMON_Y} width={SW} height={COMMON_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="6 4" />
        <Label x={TX} y={COMMON_Y + 19} size={13.5} anchor="start" weight={700}>
          共通点
        </Label>
        <Label x={TX} y={COMMON_Y + 39} size={13} anchor="start">
          どちらもエッジロケーションと AWS のネットワークを使って、利用者の近くで受ける
        </Label>
        <Label x={TX} y={COMMON_Y + 39 + LINE} size={13} anchor="start">
          どちらも AWS Shield Standard が DDoS 攻撃から守る（追加料金なし）
        </Label>
      </Svg>
    </div>
  )
}
