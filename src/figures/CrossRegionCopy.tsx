import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 東京リージョン → 大阪リージョンへの複製（静的な図）。
 * 4 本の横長のバーを、RPO が長いものから短いものへ上から積む（左端に下向きの矢印『下ほど失うデータが少ない』）。
 * 各バー：1 行目に名前と、右端に RPO の目安の札（大きめの文字）。2 行目に 東京 → 大阪 の小さな流れ（矢印の上に『非同期』、下に何を複製するか）。
 * 3 行目以降に説明。①②④ の矢印は一方向、③ DynamoDB グローバルテーブルだけ両向き（『両方で書ける・非同期』）にして区別する。
 * 数値は公式に書かれている目安（RTC の 15 分・99.99%、Aurora の 1 秒未満）だけ書く。スマホでも横にスクロールせずに見られる幅（560）
 */

interface Item {
  name: string
  /** RPO の目安（札の大きな文字） */
  rpo: string
  /** 矢印の上の文字 */
  arrowText: string
  /** 矢印の下の文字（何を複製するか） */
  what: string
  both?: boolean
  lines: string[]
}

const ITEMS: Item[] = [
  {
    name: '① AWS Backup のリージョン間コピー',
    rpo: '時間〜日',
    arrowText: '非同期',
    what: 'バックアップをコピー',
    lines: [
      'バックアッププランで、取ったバックアップを大阪のバックアップボールト',
      '（バックアップの保管場所）へコピーする。RPO ＝ バックアップを取る間隔',
      'EC2・EBS・RDS・DynamoDB・EFS などをまとめて扱える',
    ],
  },
  {
    name: '② S3 のレプリケーション（クロスリージョン）',
    rpo: '分',
    arrowText: '非同期',
    what: 'オブジェクトを複製',
    lines: [
      '新しいオブジェクトを自動で複製する。両方のバケットでバージョニングが必要',
      '前からあるオブジェクトは S3 バッチレプリケーションで複製する',
      'S3 Replication Time Control（RTC）を使うと SLA つきで、',
      '新しいオブジェクトの 99.99% を 15 分以内に複製する',
      'RTC が無いと、複製にかかる時間の保証は無い',
    ],
  },
  {
    name: '③ Amazon DynamoDB グローバルテーブル',
    rpo: '秒',
    arrowText: '両方で書ける・非同期',
    what: '変更を互いに複製',
    both: true,
    lines: ['両方のリージョンのテーブルに読み書きできる（マルチアクティブ）', '変更は自動でもう一方のリージョンへ複製される'],
  },
  {
    name: '④ Amazon Aurora Global Database',
    rpo: '秒',
    arrowText: '非同期',
    what: 'ストレージの層で複製',
    lines: ['ストレージの層で複製し、遅れは通常 1 秒未満', '大阪のクラスターはふだん読み取り専用。災害時に昇格させると書き込める'],
  },
]

const W = 560
/** 左の縦の矢印と、その文字 */
const AXIS_X = 14
const AXIS_TEXT_X = 30
/** バー */
const BAR_X = 46
const BAR_R = 550
const TEXT_X = BAR_X + 14
const TEXT_R = BAR_R - 14
const BAR_GAP = 10
const BARS_TOP = 62
/** 見出しの 2 行の左端。左の縦の矢印はバーの高さにしか無いので、見出しは左に寄せて横幅を広く使う
 * （2 行目は全角 37 文字ほど＝約 505。実機のかなは 1 文字＝1em） */
const HEAD_X = 12
/** 説明の行 */
const DESC_Y = 92
const DESC_LH = 18
/** RPO の札 */
const TAG = { w: 104, h: 44, dy: 8 }
/**
 * 2 行目の流れ：東京の箱 → 矢印 → 大阪の箱。大阪の箱は RPO の札の左に収める。
 * 矢印は、上の文字（③ の『両方で書ける・非同期』がいちばん長い）より両端の矢じりの分だけ長くとる
 */
const FLOW = { boxW: 98, boxH: 28, dy: 42, gap: 6 }
const FLOW_ARROW_L = TEXT_X + FLOW.boxW + FLOW.gap
const FLOW_BOX2_X = TEXT_R - TAG.w - FLOW.gap - FLOW.boxW
const FLOW_ARROW_R = FLOW_BOX2_X - FLOW.gap

const barH = (it: Item) => DESC_Y + DESC_LH * (it.lines.length - 1) + 12
const BAR_Y = ITEMS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? BARS_TOP : ys[i - 1] + barH(ITEMS[i - 1]) + BAR_GAP], [])
const BARS_BOT = BAR_Y[ITEMS.length - 1] + barH(ITEMS[ITEMS.length - 1])
const H = BARS_BOT + 12

/**
 * 縦書きの文字（1文字ずつ上から積む）。長音「ー」などは 90° 回して縦にする。
 * SVG の writing-mode はブラウザによって効かないことがあるので使わない
 */
function VText({ x, cy, text, size, color }: { x: number; cy: number; text: string; size: number; color: string }) {
  const chars = [...text]
  const top = cy - (chars.length * size) / 2
  return (
    <g fill={color} fontSize={size} fontWeight={700}>
      {chars.map((ch, i) => {
        const y = top + (i + 0.5) * size + size * 0.36
        const turn = 'ー〜（）'.includes(ch) ? `rotate(90 ${x} ${y - size * 0.36})` : undefined
        return (
          <text key={i} x={x} y={y} textAnchor="middle" transform={turn}>
            {ch}
          </text>
        )
      })}
    </g>
  )
}

function Bar({ it, i }: { it: Item; i: number }) {
  const y = BAR_Y[i]
  const h = barH(it)
  const fy = y + FLOW.dy
  const ay = fy + FLOW.boxH / 2
  const tagX = TEXT_R - TAG.w
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_R - BAR_X} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 1 行目：名前 */}
      <Label x={TEXT_X} y={y + 25} size={15} weight={700} anchor="start">
        {it.name}
      </Label>
      {/* RPO の札（右端） */}
      <rect x={tagX} y={y + TAG.dy} width={TAG.w} height={TAG.h} rx={8} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} />
      <Label x={tagX + TAG.w / 2} y={y + TAG.dy + 15} size={12} color={C.fg}>
        RPO の目安
      </Label>
      <Label x={tagX + TAG.w / 2} y={y + TAG.dy + 36} size={18} weight={700} color={C.accent}>
        {it.rpo}
      </Label>
      {/* 2 行目：東京 → 大阪 */}
      <rect x={TEXT_X} y={fy} width={FLOW.boxW} height={FLOW.boxH} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1.3} />
      <Label x={TEXT_X + FLOW.boxW / 2} y={fy + 18.5} size={12.5} weight={700}>
        東京リージョン
      </Label>
      <line
        x1={FLOW_ARROW_L + (it.both ? 2 : 0)}
        y1={ay}
        x2={FLOW_ARROW_R - 2}
        y2={ay}
        stroke={it.both ? C.info : C.accent}
        strokeWidth={2.2}
        markerEnd={`url(#${it.both ? 'arrow-info' : 'arrow-accent'})`}
        markerStart={it.both ? 'url(#arrow-info)' : undefined}
      />
      <Label x={(FLOW_ARROW_L + FLOW_ARROW_R) / 2} y={ay - 8} size={12} weight={700} color={it.both ? C.info : C.accent}>
        {it.arrowText}
      </Label>
      <Label x={(FLOW_ARROW_L + FLOW_ARROW_R) / 2} y={ay + 17} size={12} color={C.muted}>
        {it.what}
      </Label>
      <rect x={FLOW_BOX2_X} y={fy} width={FLOW.boxW} height={FLOW.boxH} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1.3} />
      <Label x={FLOW_BOX2_X + FLOW.boxW / 2} y={fy + 18.5} size={12.5} weight={700}>
        大阪リージョン
      </Label>
      {/* 3 行目以降：説明 */}
      {it.lines.map((t, li) => (
        <Label key={li} x={TEXT_X} y={y + DESC_Y + li * DESC_LH} size={13} anchor="start">
          {t}
        </Label>
      ))}
    </g>
  )
}

export default function CrossRegionCopy(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="東京リージョンから大阪リージョンへの複製の方法を、RPO が長いものから短いものへ上から並べた図：AWS Backup のリージョン間コピー（時間〜日）、S3 のクロスリージョンレプリケーション（分）、Amazon DynamoDB グローバルテーブル（秒・両方で書ける）、Amazon Aurora Global Database（秒）"
      >
        <Label x={HEAD_X} y={24} size={16} weight={700} anchor="start">
          東京リージョン → 大阪リージョンへの複製
        </Label>
        <Label x={HEAD_X} y={45} size={12.5} anchor="start" color={C.muted}>
          RPO（目標復旧時点）＝ 災害のとき、どれだけ前までのデータを失うか。札の時間は目安
        </Label>

        {/* 左の縦の矢印：下ほど RPO が短い */}
        <line x1={AXIS_X} y1={BARS_TOP + 2} x2={AXIS_X} y2={BARS_BOT - 2} stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
        <VText x={AXIS_TEXT_X} cy={(BARS_TOP + BARS_BOT) / 2} text="下ほど失うデータが少ない" size={13} color={C.accent} />

        {ITEMS.map((it, i) => (
          <Bar key={it.name} it={it} i={i} />
        ))}
      </Svg>
    </div>
  )
}
