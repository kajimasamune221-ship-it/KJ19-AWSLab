import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * キャッシュを置く場所（静的な図）。上から下へ：
 * 利用者 → Amazon CloudFront（エッジ）→ Application Load Balancer → アプリケーション（Amazon EC2）→ Amazon ElastiCache → Amazon RDS。
 * 右の列に、DynamoDB を使うときの DynamoDB Accelerator（DAX）→ Amazon DynamoDB。
 * キャッシュの層には「キャッシュ」の札を付け（色だけで区別しない）、各層に「何を速くするか」を一言ずつ書く。
 * ElastiCache は「アプリがまずキャッシュを見て、なければ DB から読み、読んだ結果をキャッシュに書き込む」使い方（遅延読み込み）が基本なので、
 * アプリ → ElastiCache（① 見る）、アプリ → RDS（② 読む、左の脇道）、アプリ → ElastiCache（③ 書き込む、細い点線）の3本の矢印で描く。
 * DAX は DynamoDB の手前に入る（なければ DAX が取りに行く）。
 * スマホでも横にスクロールせずに見られる幅（560）にする。そのぶん説明の文字は 14 にする
 */

const W = 560
const MX = 12
const MR = 352
const MW = MR - MX
const SX = 372
const SR = 548
const SW = SR - SX

/** 説明の行の文字の大きさと行の間隔 */
const LINE_SIZE = 14
const LINE_GAP = 19
/** 層の箱の高さ（名前の行＋説明の行の数） */
const layerH = (lines: number) => 40 + lines * LINE_GAP

/** 「利用者（ブラウザ・スマホ）」（太字 15・全角 13 文字＝約 195）が枠にかからない幅。中心は CX（182） */
const USER = { x: 72, y: 10, w: 220, h: 44 }
const CF = { x: MX, y: 82, w: MW, h: layerH(2) }
const ALB = { x: MX, y: CF.y + CF.h + 28, w: MW, h: layerH(2) }
const EC2 = { x: MX, y: ALB.y + ALB.h + 28, w: MW, h: layerH(3) }
const LANE_X = 34
/** 左に ② の脇道があるぶん幅が狭いので、説明は 3 行に分ける（実機のかなは 1 文字＝1em） */
const EC = { x: 58, y: EC2.y + EC2.h + 42, w: MR - 58, h: layerH(3) }
const RDS = { x: MX, y: EC.y + EC.h + 32, w: MW, h: 62 }
const DAX = { x: SX, y: EC.y, w: SW, h: EC.h }
const DDB = { x: SX, y: RDS.y, w: SW, h: 62 }
const NOTE_Y = RDS.y + RDS.h + 28
/** ①（見る）と ③（書き込む）の矢印の x */
const LOOK_X = 150
const WRITE_X = 270
const H = NOTE_Y + 14

const CX = (MX + MR) / 2

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * 「キャッシュ」の札（右上）。丸い端でも字の角と縁のあいだが 4 以上残るよう、幅は文字の幅（textWidth）＋左右 10。
 * 下の辺（r.y + 30）は、説明の 1 行目（字の上端 r.y + 34.7）から 4 以上離す
 */
const TAG_SIZE = 13
const TAG_W = Math.ceil(textWidth('キャッシュ', TAG_SIZE, true)) + 20
const TAG_H = 22
function CacheTag({ r }: { r: Rect }) {
  const x = r.x + r.w - TAG_W - 10
  const y = r.y + 8
  return (
    <g>
      <rect x={x} y={y} width={TAG_W} height={TAG_H} rx={TAG_H / 2} fill={C.accent} />
      <Label x={x + TAG_W / 2} y={y + TAG_H / 2 + TAG_SIZE * 0.38} size={TAG_SIZE} weight={700} color={C.bg}>
        キャッシュ
      </Label>
    </g>
  )
}

/** 層の箱：名前（1行目）と「何を速くするか」（2・3行目） */
function Layer({ r, name, lines, cache = false, muted2 = false }: { r: Rect; name: ReactNode; lines: string[]; cache?: boolean; muted2?: boolean }) {
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={10} fill={cache ? C.accentSoft : C.panel} stroke={cache ? C.accent : C.line} strokeWidth={cache ? 2.5 : 1.8} />
      <text x={r.x + 12} y={r.y + 25} fontSize={15} fontWeight={700} fill={C.fg}>
        {name}
      </text>
      {lines.map((t, i) => (
        <Label key={i} x={r.x + 12} y={r.y + 47 + i * LINE_GAP} size={LINE_SIZE} anchor="start" color={muted2 && i === 1 ? C.muted : C.fg}>
          {t}
        </Label>
      ))}
      {cache && <CacheTag r={r} />}
    </g>
  )
}

/** データベース（円柱）：名前と一言 */
function Db({ r, name, line }: { r: Rect; name: string; line: string }) {
  const ry = 8
  return (
    <g>
      <path d={`M${r.x} ${r.y + ry}V${r.y + r.h - ry}a${r.w / 2} ${ry} 0 0 0 ${r.w} 0V${r.y + ry}`} fill={C.panel} stroke={C.line} strokeWidth={1.8} />
      <ellipse cx={r.x + r.w / 2} cy={r.y + ry} rx={r.w / 2} ry={ry} fill={C.panel} stroke={C.line} strokeWidth={1.8} />
      <Label x={r.x + r.w / 2} y={r.y + 34} size={15} weight={700}>
        {name}
      </Label>
      <Label x={r.x + r.w / 2} y={r.y + 53} size={LINE_SIZE}>
        {line}
      </Label>
    </g>
  )
}

/** 下向きの矢印 */
function Down({ x, y1, y2, tone = 'fg' }: { x: number; y1: number; y2: number; tone?: 'fg' | 'accent' }) {
  return <line x1={x} y1={y1} x2={x} y2={y2 - 2} stroke={tone === 'accent' ? C.accent : C.fg} strokeWidth={2.2} markerEnd={`url(#${tone === 'accent' ? 'arrow-accent' : 'arrow'})`} />
}

/** 番号の丸（矢印の上に載せる） */
function Num({ cx, cy, n }: { cx: number; cy: number; n: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={11} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
      <Label x={cx} y={cy + 4.5} size={13} weight={700}>
        {n}
      </Label>
    </g>
  )
}

export default function CachingLayers(_: FigureProps) {
  const ec2Mid = EC2.y + EC2.h / 2
  const daxX = SX + SW / 2
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="キャッシュを置く場所：利用者から Amazon CloudFront（エッジ）、Application Load Balancer、アプリケーション（Amazon EC2）、Amazon ElastiCache、Amazon RDS へ。DynamoDB を使うときは DynamoDB Accelerator（DAX）を手前に置く。CloudFront・ElastiCache・DAX がキャッシュの層"
      >
        {/* ---------- 利用者 ---------- */}
        <rect x={USER.x} y={USER.y} width={USER.w} height={USER.h} rx={USER.h / 2} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
        <Label x={USER.x + USER.w / 2} y={USER.y + 28} size={15} weight={700}>
          利用者（ブラウザ・スマホ）
        </Label>
        <Down x={CX} y1={USER.y + USER.h} y2={CF.y} />

        {/* ---------- CloudFront ---------- */}
        <Layer
          r={CF}
          name="Amazon CloudFront"
          lines={['利用者の近くのエッジロケーションから返す', '静的・動的なコンテンツをキャッシュして配信']}
          cache
        />
        {/* ヒットならエッジで返す（右の戻り道） */}
        <path d={`M${MR + 2} ${CF.y + 24}H${SX - 2}V${USER.y + USER.h / 2}H${USER.x + USER.w + 4}`} fill="none" stroke={C.accent} strokeWidth={2.5} markerEnd="url(#arrow-accent)" />
        <Label x={SX + 10} y={USER.y + USER.h / 2 + 30} size={LINE_SIZE} weight={700} anchor="start" color={C.accent}>
          ヒットなら
        </Label>
        <Label x={SX + 10} y={USER.y + USER.h / 2 + 49} size={LINE_SIZE} weight={700} anchor="start" color={C.accent}>
          エッジで返す
        </Label>
        <Down x={CX} y1={CF.y + CF.h} y2={ALB.y} />
        <Label x={CX + 12} y={(CF.y + CF.h + ALB.y) / 2 + 5} size={LINE_SIZE} anchor="start" color={C.fg}>
          ミスのときだけ先へ
        </Label>

        {/* ---------- ALB ---------- */}
        <Layer r={ALB} name="Application Load Balancer（ALB）" lines={['複数の EC2 に振り分けて、混雑を防ぐ', '※ キャッシュはしない（台数で速さを保つ）']} muted2 />
        <Down x={CX} y1={ALB.y + ALB.h} y2={EC2.y} />

        {/* ---------- アプリケーション（EC2） ---------- */}
        <Layer
          r={EC2}
          name={
            <>
              アプリケーション
              <tspan fontSize={14}>（Amazon EC2）</tspan>
            </>
          }
          lines={['① まずキャッシュを見る（ヒットならすぐ返す）', '② なければ DB から読む', '③ 読んだ結果をキャッシュに書き込む']}
        />

        {/* ① EC2 → ElastiCache（見る） */}
        <Down x={LOOK_X} y1={EC2.y + EC2.h} y2={EC.y} tone="accent" />
        <Num cx={LOOK_X - 22} cy={(EC2.y + EC2.h + EC.y) / 2} n="1" />

        {/* ③ EC2 → ElastiCache（読んだ結果を書き込む：細い点線） */}
        <line x1={WRITE_X} y1={EC2.y + EC2.h} x2={WRITE_X} y2={EC.y - 2} stroke={C.accent} strokeWidth={1.8} strokeDasharray="5 4" markerEnd="url(#arrow-accent)" />
        <Num cx={WRITE_X + 22} cy={(EC2.y + EC2.h + EC.y) / 2} n="3" />

        {/* ② EC2 → RDS（左の脇道） */}
        <Down x={LANE_X} y1={EC2.y + EC2.h} y2={RDS.y} />
        <Num cx={LANE_X} cy={EC.y + EC.h / 2} n="2" />

        {/* ---------- ElastiCache ---------- */}
        <Layer r={EC} name="Amazon ElastiCache" lines={['DB の結果をメモリに置き、', 'ミリ秒未満で返す。エンジンは', 'Valkey・Redis OSS・Memcached']} cache />

        {/* ---------- RDS ---------- */}
        <Db r={RDS} name="Amazon RDS" line="元のデータ。読み取りが減り、負荷が下がる" />

        {/* ---------- 右の列：DynamoDB を使うとき ---------- */}
        <path d={`M${MR + 2} ${ec2Mid}H${daxX}V${DAX.y - 2}`} fill="none" stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
        <Label x={MR + 10} y={ec2Mid - 10} size={LINE_SIZE} weight={700} anchor="start" color={C.fg}>
          DynamoDB なら
        </Label>
        <Layer r={DAX} name="DAX" lines={['DynamoDB Accelerator', '読み取りをマイクロ秒に', '（DynamoDB 専用）']} cache />
        <Down x={daxX} y1={DAX.y + DAX.h} y2={DDB.y} />
        <Label x={daxX + 10} y={(DAX.y + DAX.h + DDB.y) / 2 + 5} size={LINE_SIZE} anchor="start" color={C.fg}>
          なければ
        </Label>
        <Db r={DDB} name="Amazon DynamoDB" line="元のデータ" />

        {/* ---------- まとめ ---------- */}
        <Label x={W / 2} y={NOTE_Y} size={LINE_SIZE} weight={700}>
          キャッシュ＝よく読むデータを手前に置き、遠く・遅い所まで取りに行かない
        </Label>
      </Svg>
    </div>
  )
}
