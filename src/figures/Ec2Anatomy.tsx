import { C, Label, Svg, type FigureProps } from './kit'

/**
 * EC2 インスタンスの部品（静的な図）。
 * 上から下へ：AMI（重ねた紙）→ 太い矢印「起動」→ AZ-a のサブネット（点線の大枠）の中に、
 * 二重線の囲い（セキュリティグループ）に包まれた EC2 インスタンス、その左に鍵の印（キーペア）、上端に小さな紙（ユーザーデータ）、
 * 下に線でつながる円柱（EBS ボリューム）。
 * 部品には起動のときに決める順の番号 ①〜⑥ を付け、図の中は短い名前だけにして、図の下に同じ番号の横長のバーを積んで 1 行ずつ説明する。
 * 部品の区別は形と番号と文字で示し、色は補助。スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560
const CX = W / 2

/**
 * ① AMI（重ねた紙）。幅は「Amazon マシンイメージ」（13）の見積もり（約 143）＋左右の余白。
 * 後ろに重ねた紙（右上へ 5・10 ずらす）の左の辺も文字から 8 以上離れるよう、余白を広めに取る
 */
const AMI = { x: CX - 88, y: 16, w: 176, h: 52 }
/** 起動の矢印 */
const ARROW = { y1: AMI.y + AMI.h + 6, y2: 120 }
/** サブネットの点線の大枠 */
const FRAME = { x: 14, y: 124, w: W - 28, h: 294 }
/** ④ セキュリティグループ（二重線の囲い） */
const SG = { x: 130, y: 166, w: 280, h: 148 }
const SG_GAP = 5
/** EC2 インスタンス */
const INST = { x: 150, y: 202, w: 240, h: 92 }
/**
 * ⑥ ユーザーデータ（インスタンスの上端にまたがる小さな紙）。インスタンスの右端に寄せて、
 * 中央の見出し「EC2 インスタンス」（右端は文字の幅の見積もりで約 347）と 8 以上離す
 */
const PAPER = { x: INST.x + INST.w - 36, y: INST.y - 16, w: 30, h: 32 }
/** ⑥ の番号と名前（セキュリティグループの右。名前の右端が大枠の右の線より 8 以上内側になる位置） */
const UD_LINE_X2 = SG.x + SG.w + 12
const UD_BADGE_X = UD_LINE_X2 + 10
const UD_TEXT_X = UD_BADGE_X + 14
/** ③ キーペア（鍵の印） */
const KEY = { x: 50, y: INST.y + 46 }
/** ⑤ EBS ボリューム（円柱） */
const CYL = { x: CX - 70, y: 338, w: 140, h: 64, ry: 8 }

/** 説明のバー */
interface Part {
  n: number
  name: string
  lines: string[]
}
const PARTS: Part[] = [
  // 1 行にすると見積もりで右端が約 544（バーの右端 550）になるので、2 行に分ける
  { n: 1, name: 'AMI（Amazon マシンイメージ）', lines: ['ひな形。OS と必要なソフトが', '入っている'] },
  { n: 2, name: 'インスタンスタイプ', lines: ['CPU とメモリの大きさ（例：m7g.large）'] },
  { n: 3, name: 'キーペア', lines: ['公開鍵はインスタンスに、秘密鍵は自分の手元に置いて', 'ログインに使う'] },
  { n: 4, name: 'セキュリティグループ', lines: ['通してよい通信を許可で決める', '（例：入ってくる HTTPS の 443 番を許可）'] },
  { n: 5, name: 'EBS ボリューム', lines: ['OS やデータを置くディスク（同じ AZ の中で使う）'] },
  { n: 6, name: 'ユーザーデータ', lines: ['最初の起動のときに動かす設定のスクリプト'] },
]
const BAR_X = 10
const BAR_W = W - 20
const BAR_GAP = 8
const NOTE_Y = FRAME.y + FRAME.h + 20
const BARS_Y = NOTE_Y + 12
const barH = (p: Part) => (p.lines.length === 1 ? 34 : 54)
const BAR_YS = PARTS.reduce<number[]>((ys, _p, i) => [...ys, i === 0 ? BARS_Y : ys[i - 1] + barH(PARTS[i - 1]) + BAR_GAP], [])
const H = BAR_YS[PARTS.length - 1] + barH(PARTS[PARTS.length - 1]) + 10

/** 番号の丸（①〜⑥） */
function Badge({ cx, cy, n }: { cx: number; cy: number; n: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={10} fill={C.fg} />
      <Label x={cx} y={cy + 4.5} size={13} weight={700} color={C.bg}>
        {String(n)}
      </Label>
    </g>
  )
}

/** 角の折れた紙の形 */
function Paper({ x, y, w, h, fill, stroke }: { x: number; y: number; w: number; h: number; fill: string; stroke: string }) {
  const f = 8
  return (
    <g>
      <path d={`M${x} ${y} h${w - f} l${f} ${f} v${h - f} h${-w} z`} fill={fill} stroke={stroke} strokeWidth={1.8} strokeLinejoin="round" />
      <path d={`M${x + w - f} ${y} v${f} h${f}`} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
    </g>
  )
}

/** 鍵の印 */
function KeyIcon({ x, y }: { x: number; y: number }) {
  return (
    <g stroke={C.fg} strokeWidth={2.2} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y} r={6.5} fill={C.bg} />
      <line x1={x + 6.5} y1={y} x2={x + 28} y2={y} />
      <line x1={x + 18} y1={y} x2={x + 18} y2={y + 6} />
      <line x1={x + 25} y1={y} x2={x + 25} y2={y + 7} />
    </g>
  )
}

export default function Ec2Anatomy(_: FigureProps) {
  const sgIn = { x: SG.x + SG_GAP, y: SG.y + SG_GAP, w: SG.w - SG_GAP * 2, h: SG.h - SG_GAP * 2 }
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="EC2 インスタンスの部品：AMI（ひな形）から起動したインスタンスに、インスタンスタイプ・キーペア・セキュリティグループ・EBS ボリューム・ユーザーデータが付く図（番号は起動のときに決める順の目安）"
      >
        {/* ---------- ① AMI（重ねた紙） ---------- */}
        {[10, 5].map((d) => (
          <rect key={d} x={AMI.x + d} y={AMI.y - d} width={AMI.w} height={AMI.h} rx={4} fill={C.infoSoft} stroke={C.info} strokeWidth={1.5} />
        ))}
        <rect x={AMI.x} y={AMI.y} width={AMI.w} height={AMI.h} rx={4} fill={C.infoSoft} stroke={C.info} strokeWidth={2} />
        <Badge cx={CX - 24} cy={AMI.y + 18} n={1} />
        <Label x={CX - 8} y={AMI.y + 24} size={16} weight={700} anchor="start">
          AMI
        </Label>
        <Label x={CX} y={AMI.y + 44} size={13}>
          Amazon マシンイメージ
        </Label>

        {/* ---------- 起動の矢印 ---------- */}
        <path
          d={`M${CX - 11} ${ARROW.y1} h22 V${ARROW.y2 - 16} h11 L${CX} ${ARROW.y2} L${CX - 22} ${ARROW.y2 - 16} h11 z`}
          fill={C.line}
          stroke={C.fg}
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
        <Label x={CX + 32} y={(ARROW.y1 + ARROW.y2) / 2 + 6} size={15} weight={700} anchor="start">
          起動
        </Label>

        {/* ---------- サブネットの大枠 ---------- */}
        <rect x={FRAME.x} y={FRAME.y} width={FRAME.w} height={FRAME.h} rx={12} fill="none" stroke={C.line} strokeWidth={1.8} strokeDasharray="7 5" />
        <Label x={FRAME.x + 12} y={FRAME.y + 20} size={14} weight={700} anchor="start" color={C.muted}>
          AZ-a のサブネット
        </Label>

        {/* ---------- ④ セキュリティグループ（二重線の囲い） ---------- */}
        <rect x={SG.x} y={SG.y} width={SG.w} height={SG.h} rx={12} fill="none" stroke={C.amber} strokeWidth={2} />
        <rect x={sgIn.x} y={sgIn.y} width={sgIn.w} height={sgIn.h} rx={8} fill="none" stroke={C.amber} strokeWidth={2} />
        <Badge cx={SG.x + 22} cy={SG.y + 20} n={4} />
        <Label x={SG.x + 38} y={SG.y + 25} size={14} weight={700} anchor="start">
          セキュリティグループ
        </Label>

        {/* ---------- EC2 インスタンス ---------- */}
        <rect x={INST.x} y={INST.y} width={INST.w} height={INST.h} rx={8} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
        <Label x={CX} y={INST.y + 28} size={16} weight={700}>
          EC2 インスタンス
        </Label>
        <Badge cx={CX - 58} cy={INST.y + 52} n={2} />
        <Label x={CX - 42} y={INST.y + 57} size={14} weight={700} anchor="start">
          インスタンスタイプ
        </Label>
        <Label x={CX} y={INST.y + 79} size={13} mono>
          例：m7g.large
        </Label>

        {/* ---------- ⑥ ユーザーデータ（上端の小さな紙） ---------- */}
        <Paper x={PAPER.x} y={PAPER.y} w={PAPER.w} h={PAPER.h} fill={C.panel} stroke={C.fg} />
        <line x1={PAPER.x + PAPER.w} y1={INST.y} x2={UD_LINE_X2} y2={INST.y} stroke={C.fg} strokeWidth={1.5} />
        <Badge cx={UD_BADGE_X} cy={INST.y} n={6} />
        <Label x={UD_TEXT_X} y={INST.y + 5} size={13} weight={700} anchor="start">
          ユーザーデータ
        </Label>

        {/* ---------- ③ キーペア（鍵の印から線） ---------- */}
        <line x1={KEY.x + 30} y1={KEY.y} x2={INST.x} y2={KEY.y} stroke={C.fg} strokeWidth={1.5} />
        <circle cx={INST.x} cy={KEY.y} r={3.5} fill={C.fg} />
        <KeyIcon x={KEY.x} y={KEY.y} />
        <Badge cx={KEY.x + 2} cy={KEY.y + 28} n={3} />
        <Label x={KEY.x + 16} y={KEY.y + 33} size={13} weight={700} anchor="start">
          キーペア
        </Label>

        {/* ---------- ⑤ EBS ボリューム（線でつながる円柱） ---------- */}
        <line x1={CX} y1={INST.y + INST.h} x2={CX} y2={CYL.y + CYL.ry} stroke={C.fg} strokeWidth={2} />
        <path
          d={`M${CYL.x} ${CYL.y + CYL.ry} V${CYL.y + CYL.h - CYL.ry} a${CYL.w / 2} ${CYL.ry} 0 0 0 ${CYL.w} 0 V${CYL.y + CYL.ry}`}
          fill={C.panel}
          stroke={C.fg}
          strokeWidth={1.8}
        />
        <ellipse cx={CX} cy={CYL.y + CYL.ry} rx={CYL.w / 2} ry={CYL.ry} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Badge cx={CX - 54} cy={CYL.y + 36} n={5} />
        <Label x={CX - 38} y={CYL.y + 41} size={14} weight={700} anchor="start">
          EBS ボリューム
        </Label>

        {/* ---------- 番号ごとの説明 ---------- */}
        <Label x={BAR_X + 2} y={NOTE_Y} size={13} anchor="start" color={C.muted}>
          ①〜⑥ ＝ 起動のときに決める順の目安
        </Label>
        {PARTS.map((p, i) => {
          const y = BAR_YS[i]
          const h = barH(p)
          return (
            <g key={p.n}>
              <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
              <Badge cx={BAR_X + 20} cy={y + 17} n={p.n} />
              <text x={BAR_X + 38} y={y + 22} fontSize={14} fill={C.fg}>
                <tspan fontWeight={700}>{p.name}</tspan>
                <tspan dx={2}>＝</tspan>
                <tspan dx={2}>{p.lines[0]}</tspan>
              </text>
              {p.lines[1] && (
                <Label x={BAR_X + 38} y={y + 42} size={14} anchor="start">
                  {p.lines[1]}
                </Label>
              )}
            </g>
          )
        })}
      </Svg>
    </div>
  )
}
