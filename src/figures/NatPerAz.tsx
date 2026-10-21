import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * NAT ゲートウェイを AZ ごとに置くか、1 台を共有するか（静的な図）。
 * 2 つの構成を上下に積み、それぞれの下に「可用性」「費用」を比べる行を付ける。
 * A：AZ ごとに NAT ゲートウェイ。VPC の中に AZ-a・AZ-c の帯を上下に積み、各帯のプライベートサブネットの EC2 から同じ AZ の
 *    パブリックサブネットの NAT へ短い矢印（ルートテーブルの札「0.0.0.0/0 → 同じ AZ の NAT」）、NAT からインターネットへ。
 * B：1 台を共有。NAT は AZ-a だけ。AZ-c の EC2 から AZ をまたいで AZ-a の NAT へ長い矢印（「AZ 間の転送：有料」のチップ）。
 *    AZ-a に障害の印（× と「AZ-a 停止」）を重ね、長い矢印が切れて AZ-c の EC2 も外へ出られなくなる様子を示す。
 * ○△× は記号に加えて文字で示す。最後に 4 つの補足。料金の額は書かない。スマホでも横にスクロールしない幅（560）。
 * PC では高さで縮むので、縦は 950 前後に詰める（帯の左の列に AZ の名前、その右にサブネットを並べる）
 */

const W = 560
const X = 8
const BW = W - X * 2

/** 等幅の文字（0.0.0.0/0）の幅の見積もり。等幅フォントは 1 文字 0.6em なので、少し広めに 0.62em で数える */
const monoW = (s: string, size: number) => s.length * 0.62 * size

/**
 * VPC の枠（左は見出し・比べる行の左端にそろえる。右にインターネットへの矢印と「インターネット」の文字の分を空ける。
 * 文字（12.5）の右端が図の右端より 8 以上内側になる位置）
 */
const VPC_X = X
const VPC_R = W - 8 - Math.ceil(textWidth('インターネット', 12.5)) - 14
const VPC_W = VPC_R - VPC_X
/** AZ の帯（左の列に AZ の名前、その右にサブネットを並べる） */
const BAND_X = VPC_X + 12
const BAND_W = VPC_W - 24
/** 停止の札（AZ の名前の下） */
const DOWN_W = Math.ceil(textWidth('停止', 13, true)) + 18
/** ルートテーブルの札（0.0.0.0/0 は等幅 12、→ のあとは 12）。幅は文字の見積もり＋左右の余白 8 */
const routeTagW = (target: string) => Math.ceil(monoW('0.0.0.0/0', 12) + 4 + textWidth(`→ ${target}`, 12) + 16)
const TAG_W = Math.max(routeTagW('同じ AZ の NAT'), routeTagW('AZ-a の NAT'))
/**
 * 帯の中：プライベートサブネット・EC2・ルートテーブルの札・パブリックサブネット・NAT。
 * サブネットの枠は、帯の点線から上下 7・右 8 以上離す（点線が 2 本くっついて見えないように）
 */
const PRIV = { x: BAND_X + 8 + DOWN_W + 8, w: TAG_W + 12 }
const EC2 = { x: PRIV.x + 16, w: 90, h: 34 }
/** NAT ゲートウェイ（12.5・太字）。幅は文字の見積もり＋左右の余白 8＋枠の線 */
const NAT_SIZE = 12.5
const NAT_TEXT_W = textWidth('NAT ゲートウェイ', NAT_SIZE, true)
const NAT_W = Math.ceil(NAT_TEXT_W + 2 * 8 + 2)
/** パブリックサブネット：名前（12）と NAT の両方が、左右に余白を取って入る幅 */
const PUB = { x: PRIV.x + PRIV.w + 8, w: Math.max(Math.ceil(textWidth('パブリックサブネット', 12)) + 16, NAT_W + 12) }
const NAT = { x: PUB.x + (PUB.w - NAT_W) / 2, w: NAT_W, h: 34 }
const NAT_CX = NAT.x + NAT.w / 2
/** 帯の上端からの位置（サブネットの枠・名前・EC2 と NAT の中心・札） */
const SUB_TOP = 7
/** サブネットの名前（12）のベースライン。上の点線と字の上、字の下と EC2・NAT の箱の上の辺を、どちらも 4 以上あける */
const SUB_NAME_DY = 15.5
const MID = 46
const TAG_Y = 68
const TAG_H = 20
const SUB_H = TAG_Y + TAG_H + 6 - SUB_TOP
const BAND_H = SUB_TOP + SUB_H + 7
const BAND_GAP = 26

/** VPC の名前の行の高さ（その下に帯。名前と帯の上の線のあいだを 6 以上あける） */
const VPC_PAD_TOP = 26
const VPC_H = VPC_PAD_TOP + BAND_H * 2 + BAND_GAP + 8
/** B の「AZ 間の転送：有料」のチップの幅（丸い端でも字と枠のあいだが 4 以上残るよう、左右 12 ずつ） */
const XFER_W = Math.ceil(textWidth('AZ 間の転送：有料', 12.5, true)) + 24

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
  const w = TAG_W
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
      <Label x={x + w / 2} y={y + SUB_NAME_DY} size={12} color={C.muted}>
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
      <Label x={BAND_X + 10} y={y + 19} size={13} weight={700} anchor="start">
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
              <rect x={NAT_CX - NAT_TEXT_W / 2 - 5} y={ec2cy - 10} width={NAT_TEXT_W + 10} height={20} rx={5} fill={C.bg} stroke="none" fillOpacity={0.92} />
            </g>
          )}
          <Label x={NAT_CX} y={ec2cy + 4.5} size={NAT_SIZE} weight={700} color={down ? C.warn : C.fg}>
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
            {/* 矢印の先と「インターネット」の字のあいだを 4 以上あける */}
            <line x1={NAT.x + NAT.w + 1} y1={ec2cy} x2={VPC_R + 8} y2={ec2cy} stroke={C.line} strokeWidth={2} markerEnd="url(#arrow)" />
            <Label x={VPC_R + 14} y={ec2cy + 4.5} size={12.5} anchor="start" color={C.muted}>
              インターネット
            </Label>
          </g>
        </g>
      )}
      {down && (
        // 停止の札（AZ の名前の下。色に加えて文字で示す）
        <g>
          {/* 高さ 24・角の丸み 8（文字の上下左右に 4 以上） */}
          <rect x={BAND_X + 8} y={y + 27} width={DOWN_W} height={24} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.6} />
          <Label x={BAND_X + 8 + DOWN_W / 2} y={y + 43.7} size={13} weight={700} color={C.warn}>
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
      <Label x={VPC_X + 12} y={vpcY + 19} size={14} weight={700} anchor="start">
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
          <rect x={NAT_CX - XFER_W / 2} y={bandC + 7} width={XFER_W} height={24} rx={12} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.5} />
          <Label x={NAT_CX} y={bandC + 23.5} size={12.5} weight={700}>
            AZ 間の転送：有料
          </Label>
          {/* NAT が無いことの説明（長い矢印の横の部分より下。縦の線とは重ならない） */}
          <Label x={NAT_CX} y={bandC + 71} size={12.5} color={C.muted}>
            NAT ゲートウェイなし
          </Label>
          <Label x={NAT_CX} y={bandC + 88} size={12.5} color={C.muted}>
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
