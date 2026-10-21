import { C, Label, Svg, type FigureProps } from './kit'

/**
 * NAT ゲートウェイを AZ ごとに置くか、1 台を共有するか（静的な図）。
 * 2 つの構成を上下に積み、それぞれの下に「可用性」「費用」を比べる行を付ける。
 * A：AZ ごとに NAT ゲートウェイ。VPC の中に AZ-a・AZ-c の帯を上下に積み、各帯のプライベートサブネットの EC2 から同じ AZ の
 *    パブリックサブネットの NAT へ短い矢印（ルートテーブルの札「0.0.0.0/0 → 同じ AZ の NAT」）、NAT からインターネットへ。
 * B：1 台を共有。NAT は AZ-a だけ。AZ-c の EC2 から AZ をまたいで AZ-a の NAT へ長い矢印（「AZ 間の転送：有料」のチップ）。
 *    AZ-a に障害の印（× と「AZ-a 停止」）を重ね、長い矢印が切れて AZ-c の EC2 も外へ出られなくなる様子を示す。
 * ○△× は記号に加えて文字で示す。最後に 4 つの補足。料金の額は書かない。スマホでも横にスクロールしない幅（560）。
 * PC では高さで縮むので、縦は 900 前後に詰める（帯の左の列に AZ の名前、その右にサブネットを並べる）
 */

const W = 560
const X = 8
const BW = W - X * 2

/** VPC の枠（右にインターネットへの矢印の分を空ける） */
const VPC_X = 20
const VPC_W = 420
const VPC_R = VPC_X + VPC_W
/** AZ の帯（左の列に AZ の名前、その右にサブネットを並べる） */
const BAND_X = 32
const BAND_W = VPC_W - 24
const BAND_H = 94
const BAND_GAP = 26
/** 帯の中：プライベートサブネット・EC2・ルートテーブルの札・パブリックサブネット・NAT */
const PRIV = { x: 90, w: 192 }
const EC2 = { x: 106, w: 90, h: 34 }
const PUB = { x: 290, w: 134 }
/** 「NAT ゲートウェイ」（13・太字）が詰めずに入る幅 */
const NAT = { x: 296, w: 122, h: 36 }
const NAT_CX = NAT.x + NAT.w / 2
/** 帯の上端からの位置（サブネットの枠・EC2 と NAT の中心・札） */
const SUB_TOP = 3
const SUB_H = 86
const MID = 42
const TAG_Y = 65
const TAG_H = 20

/** VPC の名前の行の高さ（その下に帯） */
const VPC_PAD_TOP = 22
const VPC_H = VPC_PAD_TOP + BAND_H * 2 + BAND_GAP + 8

/** 比べる行 */
const ROW_GAP = 6
const rowH = (lines: string[]) => (lines.length > 1 ? 52 : 36)

interface Row {
  label: string
  mark: '○' | '△' | '×'
  word: string
  lines: string[]
}
interface Config {
  letter: 'A' | 'B'
  title: string
  rows: Row[]
}

const CONFIGS: Config[] = [
  {
    letter: 'A',
    title: 'AZ ごとに NAT ゲートウェイ',
    rows: [
      { label: '可用性', mark: '○', word: '高い', lines: ['1 つの AZ が止まっても、ほかの AZ は外へ出られる'] },
      { label: '費用', mark: '△', word: '高め', lines: ['NAT の時間料金が AZ の数だけかかる。', 'AZ 間の転送料金はかからない'] },
    ],
  },
  {
    letter: 'B',
    title: '1 台を共有',
    rows: [
      { label: '可用性', mark: '×', word: '低い', lines: ['AZ-a が止まると全部出られない（単一障害点）'] },
      { label: '費用', mark: '○', word: '安い', lines: ['NAT の時間料金は 1 台分。', 'ただし AZ をまたぐ通信に転送料金がかかる'] },
    ],
  },
]

/** 構成 1 つ分の高さ（見出し → VPC → 比べる行） */
const HEAD_H = 28
const configH = (c: Config) => HEAD_H + VPC_H + 8 + c.rows.reduce((a, r) => a + rowH(r.lines), 0) + ROW_GAP * (c.rows.length - 1)
const TOP = 8
const CONFIG_Y = [TOP, TOP + configH(CONFIGS[0]) + 20]
const NOTES_Y = CONFIG_Y[1] + configH(CONFIGS[1]) + 16
const NOTES = [
  'ここで比べたのは、AZ を 1 つ選んで作る NAT ゲートウェイ（ゾーン単位）。',
  '　1 つの AZ の中では冗長化されているが、AZ ごと止まると使えない',
  '本番は A、止まってもよい開発環境なら B でもよい',
  'S3・DynamoDB への通信はゲートウェイエンドポイントを通すと、',
  '　NAT の処理料金がかからない',
  'いまは、使う AZ に自動で広がる「リージョン単位の NAT ゲートウェイ」も選べる',
]
/** 前の行の続き（行頭の「・」を付けない） */
const NOTE_CONT = new Set([1, 4])
const NOTES_H = 12 + NOTES.length * 18
const H = NOTES_Y + NOTES_H + 6

const MARK_COLOR = { '○': C.ok, '△': C.amber, '×': C.warn } as const
const MARK_SOFT = { '○': C.okSoft, '△': C.amberSoft, '×': C.warnSoft } as const

/** ルートテーブルの札 */
function RouteTag({ cx, y, target }: { cx: number; y: number; target: string }) {
  const w = 180
  return (
    <g>
      <rect x={cx - w / 2} y={y} width={w} height={TAG_H} rx={5} fill={C.bg} stroke={C.line} strokeWidth={1.2} />
      <text x={cx} y={y + 14.5} textAnchor="middle" fontSize={12} fill={C.fg}>
        <tspan style={{ fontFamily: 'var(--font-mono)' }}>0.0.0.0/0</tspan>
        <tspan dx={4}>→ {target}</tspan>
      </text>
    </g>
  )
}

/** サブネットの枠（点線）と名前 */
function Subnet({ x, y, w, name }: { x: number; y: number; w: number; name: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={SUB_H} rx={8} fill="none" stroke={C.line} strokeWidth={1.2} strokeDasharray="4 3" />
      {/* 名前は枠の上の辺から少し離す（濁点・半濁点が点線に付かないように） */}
      <Label x={x + w / 2} y={y + 13.5} size={12} color={C.muted}>
        {name}
      </Label>
    </g>
  )
}

/**
 * AZ の帯。nat=false なら NAT（パブリックサブネット）を置かない。
 * down なら AZ が止まった状態：NAT に × を重ね（文字は下地を敷いて読めるように）、EC2 と NAT への矢印もうすくする
 */
function Band({ y, name, nat, route, down = false }: { y: number; name: string; nat: boolean; route: string; down?: boolean }) {
  const ec2cy = y + MID
  return (
    <g>
      <rect x={BAND_X} y={y} width={BAND_W} height={BAND_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.4} strokeDasharray="6 4" />
      <Label x={BAND_X + 12} y={y + 18} size={13} weight={700} anchor="start">
        {name}
      </Label>
      <Subnet x={PRIV.x} y={y + SUB_TOP} w={PRIV.w} name="プライベートサブネット" />
      <g opacity={down ? 0.4 : 1}>
        <rect x={EC2.x} y={ec2cy - EC2.h / 2} width={EC2.w} height={EC2.h} rx={8} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
        <Label x={EC2.x + EC2.w / 2} y={ec2cy + 5} size={14} weight={700}>
          EC2
        </Label>
      </g>
      <RouteTag cx={PRIV.x + PRIV.w / 2} y={y + TAG_Y} target={route} />
      {nat && (
        <g>
          <Subnet x={PUB.x} y={y + SUB_TOP} w={PUB.w} name="パブリックサブネット" />
          <rect x={NAT.x} y={ec2cy - NAT.h / 2} width={NAT.w} height={NAT.h} rx={8} fill={down ? C.warnSoft : C.panel} stroke={down ? C.warn : C.amber} strokeWidth={2} />
          {down && (
            <g stroke={C.warn} strokeWidth={4} strokeLinecap="round">
              <line x1={NAT.x + 6} y1={ec2cy - NAT.h / 2 + 4} x2={NAT.x + NAT.w - 6} y2={ec2cy + NAT.h / 2 - 4} />
              <line x1={NAT.x + NAT.w - 6} y1={ec2cy - NAT.h / 2 + 4} x2={NAT.x + 6} y2={ec2cy + NAT.h / 2 - 4} />
              <rect x={NAT_CX - 58} y={ec2cy - 10} width={116} height={20} rx={5} fill={C.bg} stroke="none" fillOpacity={0.92} />
            </g>
          )}
          <Label x={NAT_CX} y={ec2cy + 5} size={13} weight={700} color={down ? C.warn : C.fg}>
            NAT ゲートウェイ
          </Label>
          {/* EC2 → 同じ AZ の NAT（短い矢印。停止中はうすく） */}
          <line
            x1={EC2.x + EC2.w + 1}
            y1={ec2cy}
            x2={NAT.x - 2}
            y2={ec2cy}
            stroke={C.accent}
            strokeWidth={2.4}
            markerEnd="url(#arrow-accent)"
            opacity={down ? 0.4 : 1}
          />
          {/* NAT → インターネット（停止中はうすく） */}
          <g opacity={down ? 0.35 : 1}>
            <line x1={NAT.x + NAT.w + 1} y1={ec2cy} x2={VPC_R + 10} y2={ec2cy} stroke={C.line} strokeWidth={2} markerEnd="url(#arrow)" />
            <Label x={VPC_R + 14} y={ec2cy + 4.5} size={12.5} anchor="start" color={C.muted}>
              インターネットへ
            </Label>
          </g>
        </g>
      )}
      {down && (
        // 停止の札（AZ の名前の下。色に加えて文字で示す）
        <g>
          <rect x={BAND_X + 8} y={y + 26} width={46} height={22} rx={11} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.6} />
          <Label x={BAND_X + 31} y={y + 41.5} size={13} weight={700} color={C.warn}>
            停止
          </Label>
        </g>
      )}
    </g>
  )
}

/** 可用性・費用の行（記号と文字） */
function CompareRow({ y, r }: { y: number; r: Row }) {
  const h = rowH(r.lines)
  const mid = y + h / 2
  return (
    <g>
      <rect x={X} y={y} width={BW} height={h} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
      <Label x={X + 14} y={mid + 5} size={13} weight={700} anchor="start">
        {r.label}
      </Label>
      <circle cx={X + 76} cy={mid} r={11} fill={MARK_SOFT[r.mark]} stroke={MARK_COLOR[r.mark]} strokeWidth={1.8} />
      <Label x={X + 76} y={mid + 5} size={13} weight={700} color={MARK_COLOR[r.mark]}>
        {r.mark}
      </Label>
      <Label x={X + 94} y={mid + 5} size={13} weight={700} anchor="start" color={MARK_COLOR[r.mark]}>
        {r.word}
      </Label>
      {r.lines.map((t, i) => (
        <Label key={t} x={X + 140} y={r.lines.length > 1 ? mid - 3.5 + i * 17 : mid + 4.5} size={13} anchor="start">
          {t}
        </Label>
      ))}
    </g>
  )
}

/** 構成 1 つ（見出し → VPC → 比べる行） */
function ConfigView({ y, c }: { y: number; c: Config }) {
  const vpcY = y + HEAD_H
  const bandA = vpcY + VPC_PAD_TOP
  const bandC = bandA + BAND_H + BAND_GAP
  const shared = c.letter === 'B'
  const ec2cCy = bandC + MID
  const natBottom = bandA + MID + NAT.h / 2
  /** B：AZ-a の停止で長い矢印が切れる位置（帯のすき間） */
  const cutY = bandA + BAND_H + BAND_GAP / 2
  let rowY = vpcY + VPC_H + 8
  return (
    <g>
      {/* 見出し */}
      <rect x={X} y={y} width={30} height={24} rx={6} fill={C.fg} />
      <Label x={X + 15} y={y + 17} size={14} weight={700} color={C.bg}>
        {c.letter}
      </Label>
      <Label x={X + 40} y={y + 17} size={15} weight={700} anchor="start">
        {c.title}
      </Label>

      {/* VPC */}
      <rect x={VPC_X} y={vpcY} width={VPC_W} height={VPC_H} rx={12} fill="none" stroke={C.fg} strokeWidth={1.6} />
      <Label x={VPC_X + 12} y={vpcY + 16} size={14} weight={700} anchor="start">
        VPC
      </Label>

      {/* B：長い矢印は帯より先に描いて、NAT の箱の後ろに入れる */}
      {shared && (
        <path d={`M${EC2.x + EC2.w + 1} ${ec2cCy}H${NAT_CX}V${natBottom + 2}`} fill="none" stroke={C.amber} strokeWidth={3} strokeLinejoin="round" markerEnd="url(#npa-arrow-amber)" />
      )}

      {shared && (
        // AZ-a の障害：帯を赤くうすく塗る（NAT の × と「停止」の札は Band が描く）
        <rect x={BAND_X} y={bandA} width={BAND_W} height={BAND_H} rx={10} fill={C.warn} fillOpacity={0.08} />
      )}
      <Band y={bandA} name="AZ-a" nat route={shared ? 'AZ-a の NAT' : '同じ AZ の NAT'} down={shared} />
      <Band y={bandC} name="AZ-c" nat={!shared} route={shared ? 'AZ-a の NAT' : '同じ AZ の NAT'} />

      {shared && (
        <g>
          {/* AZ 間の転送のチップ（長い矢印の縦の部分に重ねる） */}
          <rect x={NAT_CX - 60} y={bandC + 8} width={120} height={22} rx={11} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.5} />
          <Label x={NAT_CX} y={bandC + 23.5} size={12.5} weight={700}>
            AZ 間の転送：有料
          </Label>
          {/* NAT が無いことの説明（長い矢印の横の部分より下。縦の線とは重ならない） */}
          <Label x={NAT_CX} y={bandC + 66} size={12.5} color={C.muted}>
            NAT ゲートウェイなし
          </Label>
          <Label x={NAT_CX} y={bandC + 83} size={12.5} color={C.muted}>
            AZ-a の NAT を使う
          </Label>

          {/* 長い矢印が切れる印 */}
          <rect x={NAT_CX - 11} y={cutY - 11} width={22} height={22} rx={11} fill={C.bg} />
          <line x1={NAT_CX - 6.5} y1={cutY - 6.5} x2={NAT_CX + 6.5} y2={cutY + 6.5} stroke={C.warn} strokeWidth={3} strokeLinecap="round" />
          <line x1={NAT_CX + 6.5} y1={cutY - 6.5} x2={NAT_CX - 6.5} y2={cutY + 6.5} stroke={C.warn} strokeWidth={3} strokeLinecap="round" />
          <Label x={NAT_CX - 18} y={cutY + 4.5} size={13} weight={700} anchor="end" color={C.warn}>
            切れる：AZ-c の EC2 も外へ出られない
          </Label>
        </g>
      )}

      {/* 比べる行 */}
      {c.rows.map((r) => {
        const ry = rowY
        rowY += rowH(r.lines) + ROW_GAP
        return <CompareRow key={r.label} y={ry} r={r} />
      })}
    </g>
  )
}

export default function NatPerAz(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="NAT ゲートウェイを AZ ごとに置く構成 A と 1 台を共有する構成 B の比較。A は 1 つの AZ が止まってもほかの AZ は外へ出られるが NAT の時間料金が AZ の数だけかかる。B は NAT の時間料金が 1 台分で済むが、AZ をまたぐ通信に転送料金がかかり、AZ-a が止まると全部外へ出られなくなる単一障害点になる"
      >
        <defs>
          <marker id="npa-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.amber} />
          </marker>
        </defs>

        {CONFIGS.map((c, i) => (
          <ConfigView key={c.letter} y={CONFIG_Y[i]} c={c} />
        ))}

        {/* 補足 */}
        <rect x={X} y={NOTES_Y} width={BW} height={NOTES_H} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
        {NOTES.map((t, i) => (
          <Label key={t} x={X + 12} y={NOTES_Y + 21 + i * 18} size={12.5} anchor="start" weight={i === 2 ? 700 : 400}>
            {NOTE_CONT.has(i) ? t : `・${t}`}
          </Label>
        ))}
      </Svg>
    </div>
  )
}
