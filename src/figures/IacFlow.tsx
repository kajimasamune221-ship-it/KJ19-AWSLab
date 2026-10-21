import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * CloudFormation（Infrastructure as Code、6コマ）。
 * 0 画面で 1 つずつ作ると抜け・ずれが起きやすい（人＋コンソール＋手順のメモ）
 * → 1 テンプレート：作りたいリソースと設定を JSON か YAML で書いた設計図（紙の形に YAML）
 * → 2 AWS CloudFormation に渡すとスタックができ、VPC → その中に EC2・RDS の順に自動で作る
 * → 3 スタック＝いっしょに作ったリソースのひとまとまり。まとめて更新・削除
 * → 4 同じテンプレートから検証用（別のリージョンでも可）のスタックをもう 1 つ
 * → 5 まとめ：速い・同じ・何度でも
 *
 * 上から下への縦の流れ図：手作業の行 → テンプレート（紙）→ CloudFormation の箱 → スタック（点線の枠）×2。
 * 右の列にそのコマの補足。テンプレート＝紙、スタック＝点線の枠、リソース＝四角、と形で区別し、今のコマの部品を太枠で強調する。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
/** 左の列（流れ図）と右の列（補足）の x */
const COL = { x: 20, w: 300 }
const COL_CX = COL.x + COL.w / 2
const RX = 344
/** 2 本目の矢印の通り道（列と補足の間） */
const LANE_X = 332

const ROW0 = { y: 8, h: 84 }
const PAPER = { x: COL.x, y: 114, w: COL.w, h: 172 }
const CFN = { x: COL.x, y: PAPER.y + PAPER.h + 30, w: COL.w, h: 48 }
const ST_H = 136
const ST1 = { x: COL.x, y: CFN.y + CFN.h + 30, w: COL.w, h: ST_H }
const ST2 = { x: COL.x, y: ST1.y + ST_H + 28, w: COL.w, h: ST_H }
const TAGS_Y = ST2.y + ST2.h + 34
const H = TAGS_Y + 26

const YAML: { text: string; bold?: boolean }[] = [
  { text: 'Resources:', bold: true },
  { text: '  AppVpc:' },
  { text: '    Type: AWS::EC2::VPC' },
  { text: '    Properties: …' },
  { text: '  WebServer:' },
  { text: '    Type: AWS::EC2::Instance' },
  { text: '    Properties: …' },
  { text: '  AppDb:' },
  { text: '    Type: AWS::RDS::DBInstance' },
  { text: '    Properties: …' },
]

type Tone = 'accent' | 'ok' | 'info' | 'amber' | 'warn'

/** そのコマから出す部品（あとのコマでも残す） */
function Fade({ show, k, delay = 0, children }: { show: boolean; k: number; delay?: number; children: ReactNode }) {
  if (!show) return null
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: delay * k }}>
      {children}
    </motion.g>
  )
}

/** うすくする（まだ説明していない／もう使わない部品） */
function Dim({ dim, k, children, to = 0.3 }: { dim: boolean; k: number; children: ReactNode; to?: number }) {
  return (
    <motion.g initial={false} animate={{ opacity: dim ? to : 1 }} transition={{ duration: 0.3 * k }}>
      {children}
    </motion.g>
  )
}

/** 札（角の丸い帯） */
function Pill({ x, cy, w, text, tone, size = 12.5 }: { x: number; cy: number; w: number; text: string; tone: Tone; size?: number }) {
  return (
    <g>
      <rect x={x} y={cy - 12} width={w} height={24} rx={12} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.8} />
      <Label x={x + w / 2} y={cy + 4.5} size={size} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 番号の丸（① ②：作る順番） */
function NumChip({ cx, cy, n }: { cx: number; cy: number; n: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={10} fill={C.fg} />
      <Label x={cx} y={cy + 4} size={11} weight={700} color={C.bg}>
        {n}
      </Label>
    </g>
  )
}

/** 人の形（頭と肩） */
function Person({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.2}>
      <circle cx={cx} cy={cy - 10} r={8} />
      <path d={`M${cx - 15} ${cy + 16}a15 13 0 0 1 30 0`} />
    </g>
  )
}

/** 歯車の印 */
function Gear({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  const teeth = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    return <line key={i} x1={cx + Math.cos(a) * 8} y1={cy + Math.sin(a) * 8} x2={cx + Math.cos(a) * 12.5} y2={cy + Math.sin(a) * 12.5} />
  })
  return (
    <g fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
      <circle cx={cx} cy={cy} r={8} />
      <circle cx={cx} cy={cy} r={3} />
      {teeth}
    </g>
  )
}

/** 紙の形（右上の角を折る） */
function Paper({ x, y, w, h, on, tone = 'accent', dim }: { x: number; y: number; w: number; h: number; on: boolean; tone?: Tone; dim: boolean }) {
  const f = 16
  const stroke = on ? C[tone] : C.line
  return (
    <g>
      <path d={`M${x} ${y}H${x + w - f}L${x + w} ${y + f}V${y + h}H${x}Z`} fill={on ? C[`${tone}Soft` as const] : dim ? C.panel : C.bg} stroke={stroke} strokeWidth={on ? 3 : 1.5} strokeLinejoin="round" />
      <path d={`M${x + w - f} ${y}V${y + f}H${x + w}`} fill="none" stroke={stroke} strokeWidth={on ? 2 : 1.5} strokeLinejoin="round" />
    </g>
  )
}

/** 縦の矢印（列の中央） */
function Down({ y1, y2, on, label }: { y1: number; y2: number; on: boolean; label?: string }) {
  return (
    <g>
      <line x1={COL_CX} y1={y1} x2={COL_CX} y2={y2} stroke={on ? C.accent : C.line} strokeWidth={on ? 3 : 1.8} markerEnd={`url(#${on ? 'arrow-accent' : 'arrow'})`} />
      {label && (
        <Label x={COL_CX + 12} y={(y1 + y2) / 2 + 4.5} size={12.5} weight={on ? 700 : 400} anchor="start" color={on ? C.fg : C.muted}>
          {label}
        </Label>
      )}
    </g>
  )
}

/** スタック：点線の枠。中に VPC の箱、その中に EC2 と RDS の箱 */
function Stack({
  r,
  title,
  sub,
  on,
  tone = 'accent',
  showVpc,
  showInner,
  animate,
  k,
}: {
  r: { x: number; y: number; w: number; h: number }
  title: string
  sub?: string
  on: boolean
  tone?: Tone
  showVpc: boolean
  showInner: boolean
  animate: boolean
  k: number
}) {
  const vpc = { x: r.x + 12, y: r.y + 28, w: r.w - 24, h: 98 }
  const ec2 = { x: vpc.x + 18, y: vpc.y + 34, w: 116, h: 46 }
  const rds = { x: vpc.x + vpc.w - 18 - 116, y: vpc.y + 34, w: 116, h: 46 }
  const inner = (b: { x: number; y: number; w: number; h: number }, name: string, sub: string) => (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      {/* 文字は番号の丸（左端から 4〜24）を避けて右寄りに置く（丸と文字のあいだを 4 以上） */}
      <Label x={b.x + b.w / 2 + 9} y={b.y + 20} size={14} weight={700}>
        {name}
      </Label>
      <Label x={b.x + b.w / 2 + 9} y={b.y + 36} size={11.5} color={C.muted}>
        {sub}
      </Label>
      <NumChip cx={b.x + 14} cy={b.y + b.h / 2} n="②" />
    </g>
  )
  return (
    <g>
      <motion.rect x={r.x} y={r.y} width={r.w} height={r.h} rx={12} fill={on ? C[`${tone}Soft` as const] : 'none'} fillOpacity={0.45} stroke={on ? C[tone] : C.line} initial={false} animate={{ strokeWidth: on ? 3.5 : 1.8 }} strokeDasharray="7 5" />
      <text x={r.x + 14} y={r.y + 20} fontSize={14} fontWeight={700} fill={C.fg}>
        {title}
        {sub && (
          <tspan dx={6} fontSize={12} fontWeight={400}>
            {sub}
          </tspan>
        )}
      </text>
      {showVpc && (
        <motion.g initial={animate && k ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: 0.3 * k }}>
          <rect x={vpc.x} y={vpc.y} width={vpc.w} height={vpc.h} rx={8} fill={C.panel} stroke={C.info} strokeWidth={1.8} />
          <Label x={vpc.x + 32} y={vpc.y + 20} size={14} weight={700} anchor="start">
            VPC
          </Label>
          <Label x={vpc.x + 68} y={vpc.y + 20} size={11.5} anchor="start" color={C.muted}>
            ネットワーク（先に作る）
          </Label>
          <NumChip cx={vpc.x + 16} cy={vpc.y + 15} n="①" />
        </motion.g>
      )}
      {showInner && (
        <motion.g initial={animate && k ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: 1.0 * k }}>
          {inner(ec2, 'EC2', 'Web サーバー')}
          {inner(rds, 'RDS', 'データベース')}
        </motion.g>
      )}
    </g>
  )
}

export default function IacFlow({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(5, step))
  const done = s === 5

  const paperOn = s === 1 || done
  const cfnOn = s === 2
  const st1On = s === 3 || done
  const st2On = s === 4 || done
  const tone: Tone = done ? 'ok' : 'accent'

  // 手順のメモの項目（× と「抜け」「ずれ」を付けるので位置を決めておく）。
  // 幅は textWidth の見積もり（① などの丸数字は全角＝1em で描かれるので、全角の字に置きかえて測る）
  // コンソールの画面とメモは、となりの部品・外の枠から 8 ずつ離す（重ねない）
  const consoleBox = { x: COL.x + 56, w: 166 }
  const memoX = consoleBox.x + consoleBox.w + 8
  const memo = { x: memoX, y: ROW0.y, w: W - 8 - 8 - memoX, h: ROW0.h }
  const itemW = (t: string) => textWidth(t.replace(/[①-⑳]/g, '○'), 12.5, true)
  // 項目のあいだは 18（②を囲む点線の枠〈文字の左右に 8〉と、となりの項目のあいだも 10 あく）
  const items: { t: string; x: number }[] = []
  for (const t of ['① VPC', '② サブネット', '③ EC2', '④ RDS']) {
    const prev = items[items.length - 1]
    items.push({ t, x: prev ? prev.x + itemW(prev.t) + 18 : memo.x + 12 })
  }
  const itemY = memo.y + 48
  /** 抜けた手順（②）を囲む点線の枠。文字に線を重ねないよう、文字の外側を左右 8・下 5 あけて囲む（上は見出し「手順のメモ」とのあいだも 4 ほど残す） */
  const miss = { x: items[1].x - 8, y: itemY - 15.5, w: itemW(items[1].t) + 16, h: 22.5 }
  /** 「× 抜け」「設定がずれ」の行（点線の枠・下線から 4 以上下げる） */
  const noteY = itemY + 22.5

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="CloudFormation（Infrastructure as Code）：画面で 1 つずつ作ると抜けやずれが起きやすい。作りたいリソースと設定を JSON か YAML のテンプレートに書き、AWS CloudFormation に渡すとスタックとして必要な順番で自動で作られる。同じテンプレートから検証用や別のリージョンにも同じ環境を、速く・同じに・何度でも作れる"
      >
        {/* ---------- 0 手作業：人・コンソール・手順のメモ ---------- */}
        <Dim dim={s >= 1} k={k} to={0.35}>
          <rect x={COL.x} y={ROW0.y} width={W - 8 - COL.x} height={ROW0.h} rx={12} fill={s === 0 ? C.warnSoft : C.panel} fillOpacity={s === 0 ? 0.5 : 1} stroke={s === 0 ? C.warn : C.line} strokeWidth={s === 0 ? 2.5 : 1.5} />
          <Person cx={COL.x + 30} cy={ROW0.y + 36} color={C.fg} />
          <Label x={COL.x + 30} y={ROW0.y + 72} size={11.5} weight={700}>
            手作業
          </Label>
          {/* マネジメントコンソールの画面（ボタンの絵） */}
          <rect x={consoleBox.x} y={ROW0.y + 12} width={consoleBox.w} height={60} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
          {/* 題名の帯（高さ 20。文字 11 の上下に 4 ずつ） */}
          <rect x={consoleBox.x} y={ROW0.y + 12} width={consoleBox.w} height={20} rx={6} fill={C.fg} />
          <Label x={consoleBox.x + consoleBox.w / 2} y={ROW0.y + 26.5} size={11} weight={700} color={C.bg}>
            マネジメントコンソール
          </Label>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <rect x={consoleBox.x + 10 + i * 52} y={ROW0.y + 38} width={44} height={22} rx={4} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
              <Label x={consoleBox.x + 32 + i * 52} y={ROW0.y + 53} size={11.5}>
                作成
              </Label>
            </g>
          ))}
          {/* 手順のメモ */}
          {/* メモの紙は外の枠から上下 6 内側（下の「× 抜け」「設定がずれ」の下に 4 以上の余白を取る） */}
          <rect x={memo.x} y={memo.y + 6} width={memo.w} height={memo.h - 12} rx={6} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
          <Label x={memo.x + 14} y={memo.y + 26} size={12.5} weight={700} anchor="start">
            手順のメモ
          </Label>
          <Label x={memo.x + memo.w - 12} y={memo.y + 26} size={11.5} anchor="end" color={C.muted}>
            1 つずつ画面で作る
          </Label>
          {items.map((it, i) => (
            <Label key={it.t} x={it.x} y={itemY} size={12.5} weight={700} anchor="start" color={i === 1 ? C.muted : C.fg}>
              {it.t}
            </Label>
          ))}
          {/* ② は点線の枠で囲み、下に「× 抜け」。④ に「ずれ」 */}
          <rect x={miss.x} y={miss.y} width={miss.w} height={miss.h} rx={4} fill="none" stroke={C.warn} strokeWidth={1.8} strokeDasharray="4 3" />
          <Label x={miss.x + miss.w / 2} y={noteY} size={12} weight={700} color={C.warn}>
            × 抜け
          </Label>
          {/* ④ の下の点線（ずれの印）。字の下から 3 ほど離す */}
          <line x1={items[3].x} y1={itemY + 5.5} x2={items[3].x + itemW(items[3].t)} y2={itemY + 5.5} stroke={C.warn} strokeWidth={2} strokeDasharray="3 2" />
          <Label x={items[3].x + itemW(items[3].t) / 2} y={noteY} size={12} weight={700} color={C.warn}>
            設定がずれ
          </Label>
        </Dim>

        {/* ---------- 1 テンプレート（紙に YAML） ---------- */}
        <Dim dim={s === 0} k={k}>
          <Paper x={PAPER.x} y={PAPER.y} w={PAPER.w} h={PAPER.h} on={paperOn} tone={tone} dim={s === 0} />
          {YAML.map((l, i) => (
            <text key={i} x={PAPER.x + 16} y={PAPER.y + 24 + i * 15.5} fontSize={13} fontWeight={l.bold ? 700 : 400} fill={C.fg} style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'pre' }}>
              {l.text}
            </text>
          ))}
          {/* 紙の右下。1 行上の「Type: AWS::RDS::DBInstance」の右端の下に来るので、紙の下の辺に寄せて上下のすき間を取る */}
          <Label x={PAPER.x + PAPER.w - 14} y={PAPER.y + PAPER.h - 7} size={11.5} anchor="end" color={C.muted}>
            YAML の例
          </Label>
        </Dim>
        <Fade show={s >= 1} k={k}>
          <Label x={RX} y={PAPER.y + 22} size={14} weight={700} anchor="start" color={paperOn ? C[tone] : C.fg}>
            テンプレート
          </Label>
          <Label x={RX} y={PAPER.y + 42} size={12.5} anchor="start">
            ＝設計図。作りたいリソース
          </Label>
          <Label x={RX} y={PAPER.y + 60} size={12.5} anchor="start">
            （VPC・EC2・RDS）と設定を
          </Label>
          <Label x={RX} y={PAPER.y + 78} size={12.5} anchor="start">
            JSON か YAML の文字で書く
          </Label>
        </Fade>

        {/* ---------- 2 CloudFormation → スタック ---------- */}
        <Dim dim={s < 2} k={k}>
          <Down y1={PAPER.y + PAPER.h + 3} y2={CFN.y - 3} on={cfnOn} label="渡す" />
          <rect x={CFN.x} y={CFN.y} width={CFN.w} height={CFN.h} rx={10} fill={cfnOn ? C.accentSoft : C.panel} stroke={cfnOn ? C.accent : C.line} strokeWidth={cfnOn ? 3 : 1.5} />
          <Gear cx={CFN.x + 28} cy={CFN.y + CFN.h / 2} color={cfnOn ? C.accent : C.fg} />
          <Label x={CFN.x + 52} y={CFN.y + 21} size={15} weight={700} anchor="start">
            AWS CloudFormation
          </Label>
          <Label x={CFN.x + 52} y={CFN.y + 38} size={11.5} anchor="start" color={C.muted}>
            テンプレートどおりに作る
          </Label>
          <Down y1={CFN.y + CFN.h + 3} y2={ST1.y - 3} on={cfnOn} label="スタックを作る" />
          <Stack r={ST1} title="スタック：本番用" on={st1On} tone={tone} showVpc={s >= 2} showInner={s >= 2} animate={s === 2} k={k} />
        </Dim>
        <Fade show={s >= 2} k={k}>
          <Label x={RX} y={CFN.y + 18} size={12.5} anchor="start" weight={cfnOn ? 700 : 400}>
            テンプレートを渡すと
          </Label>
          <Label x={RX} y={CFN.y + 36} size={12.5} anchor="start" weight={cfnOn ? 700 : 400}>
            必要な順番で自動で作る
          </Label>
          <Label x={RX} y={ST1.y + 50} size={12.5} anchor="start" color={cfnOn ? C.fg : C.muted}>
            ① VPC を先に作り
          </Label>
          <Label x={RX} y={ST1.y + 68} size={12.5} anchor="start" color={cfnOn ? C.fg : C.muted}>
            ② その中に EC2 と RDS
          </Label>
        </Fade>

        {/* ---------- 3 スタック＝ひとまとまり ---------- */}
        <Fade show={s >= 3} k={k} delay={s === 3 ? 0.3 : 0}>
          <Pill x={RX} cy={ST1.y + 20} w={150} text="まとめて更新・削除" tone={s === 3 ? 'accent' : done ? 'ok' : 'amber'} />
          <Label x={RX} y={ST1.y + 100} size={12.5} anchor="start" weight={s === 3 ? 700 : 400}>
            いっしょに作ったリソース
          </Label>
          <Label x={RX} y={ST1.y + 118} size={12.5} anchor="start" weight={s === 3 ? 700 : 400}>
            のひとまとまり＝スタック
          </Label>
        </Fade>

        {/* ---------- 4 同じテンプレートからもう 1 つ ---------- */}
        <Fade show={s >= 4} k={k}>
          <path
            d={`M${PAPER.x + PAPER.w + 2} ${PAPER.y + PAPER.h - 28}H${LANE_X}V${ST2.y + 20}H${ST2.x + ST2.w + 4}`}
            fill="none"
            stroke={s === 4 ? C.accent : done ? C.ok : C.line}
            strokeWidth={s === 4 || done ? 3 : 1.8}
            strokeLinejoin="round"
            markerEnd={`url(#${s === 4 ? 'arrow-accent' : done ? 'arrow-ok' : 'arrow'})`}
          />
          <Label x={LANE_X + 10} y={ST1.y + ST1.h + 20} size={12.5} anchor="start" weight={s === 4 ? 700 : 400} color={s === 4 ? C.fg : C.muted}>
            同じテンプレートから
          </Label>
        </Fade>
        <Fade show={s >= 4} k={k} delay={s === 4 ? 0.35 : 0}>
          <Stack r={ST2} title="スタック：検証用" sub="（別のリージョンでも可）" on={st2On} tone={tone} showVpc showInner animate={false} k={k} />
          <Label x={RX} y={ST2.y + 50} size={12.5} anchor="start" weight={s === 4 ? 700 : 400}>
            同じ構成の環境を
          </Label>
          <Label x={RX} y={ST2.y + 68} size={12.5} anchor="start" weight={s === 4 ? 700 : 400}>
            もう 1 つ作れる
          </Label>
          <Label x={RX} y={ST2.y + 90} size={11.5} anchor="start" color={C.muted}>
            （検証用・別のリージョン）
          </Label>
        </Fade>

        {/* ---------- 5 まとめ ---------- */}
        <Fade show={done} k={k} delay={0.4}>
          <Label x={COL.x} y={TAGS_Y + 4.5} size={13} weight={700} anchor="start" color={C.ok}>
            IaC（インフラをコードで管理）
          </Label>
          {['速い', '同じ', '何度でも'].map((t, i) => (
            <Pill key={t} x={232 + i * 108} cy={TAGS_Y} w={96} text={t} tone="ok" size={13} />
          ))}
        </Fade>
      </Svg>
    </div>
  )
}
