import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * EFS と FSx の選び方（静的な流れ図）。
 * 上から下へ質問のバー（Q1〜Q4。両端をとがらせた「ひし形」風の形）を積み、各バーの下の行に「はい →」と答えの箱
 * （サービス名＋一言＋プロトコル・OS のチップ）、バーとバーの間は左の「いいえ ↓」の矢印でつなぐ。
 * Q1 NetApp の NAS を移す／SMB と NFS の両方 → Amazon FSx for NetApp ONTAP／Q2 Windows のサーバーから使う → Amazon FSx for Windows File Server／
 * （ここから Linux から使う）Q3 HPC・機械学習で速い並列の読み書き・S3 をそのまま処理 → Amazon FSx for Lustre／
 * Q4 既存の ZFS から移す → Amazon FSx for OpenZFS／いいえ（ふつうの共有）→ Amazon EFS（横幅いっぱいの箱）。
 * 最後に一言：EFS と FSx for Lustre は Linux 用。Windows から使うなら FSx for Windows File Server か FSx for NetApp ONTAP。
 * はい・いいえは矢印の向きと文字で区別し、色は補助にする。スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
const X = 8
const BW = W - X * 2
/** 質問のバーの両端のとがり（ひし形風） */
const TIP = 16
/** 質問の 1 行の高さと上下の余白 */
const Q_LINE = 19
const Q_PAD = 9
/** 「いいえ ↓」の縦の矢印の x */
const NO_X = 40
/** 「はい」の文字の中心 x と、答えの箱の左端（箱の中のいちばん長い一言が右の縁と 8 以上離れる幅） */
const YES_CX = 100
const ANS_X = 146
const ANS_W = W - X - ANS_X
/** 答えの箱の高さ（名前・一言・チップの 3 行） */
const ANS_H = 76
/** バー → 答えの行 ／ 答えの行 → 次のバー のすき間 */
const GAP_A = 10
const GAP_B = 12
/** 「ここから Linux から使う」の見出しの高さ */
const HEAD_H = 28
const TOP = 8

interface Q {
  no: string
  /** 質問の行（上から順に。1 行目が太字） */
  lines: string[]
  /** この質問の前に出す見出し */
  heading?: string
  answer: Answer
}
interface Answer {
  name: string
  desc: string
  chips: string[]
}

const QUESTIONS: Q[] = [
  {
    no: 'Q1',
    lines: ['既存の NetApp の NAS をそのまま移したい？', 'または Windows と Linux の両方から同じデータを使う', '（SMB と NFS の両方のプロトコルで）？'],
    answer: { name: 'Amazon FSx for NetApp ONTAP', desc: 'NetApp の機能そのまま。複数のプロトコルで同じデータを使える', chips: ['NFS・SMB・iSCSI', 'Linux・Windows'] },
  },
  {
    no: 'Q2',
    lines: ['Windows のサーバーから使う？', '（SMB・Active Directory との連携・NTFS の権限）'],
    answer: { name: 'Amazon FSx for Windows File Server', desc: 'Windows のファイルサーバーをそのまま AWS で', chips: ['SMB', 'Windows'] },
  },
  {
    no: 'Q3',
    heading: 'ここから「Linux から使う」',
    lines: ['HPC・機械学習で、とても速い並列の読み書きが要る？', 'または S3 のデータをそのまま処理する？'],
    answer: { name: 'Amazon FSx for Lustre', desc: '高性能の並列ファイルシステム。S3 とつなげる', chips: ['Lustre クライアント', 'Linux'] },
  },
  {
    no: 'Q4',
    lines: ['既存の ZFS のファイルサーバーから移す？', '（ZFS のスナップショットなどの機能をそのまま使う）'],
    answer: { name: 'Amazon FSx for OpenZFS', desc: 'OpenZFS の機能をそのまま。NFS で使う', chips: ['NFS', '主に Linux'] },
  },
]

const EFS: Answer = { name: 'Amazon EFS', desc: '容量が自動で増減する。複数の AZ から同時に使える', chips: ['NFS', 'Linux'] }

const qHeight = (q: Q) => Q_PAD * 2 + q.lines.length * Q_LINE

/** 各質問の（見出しを含む）上端 y と、バーの上端 y を順に決める */
const Q_TOP: number[] = []
const Q_Y: number[] = []
{
  let y = TOP
  for (const q of QUESTIONS) {
    Q_TOP.push(y)
    if (q.heading) y += HEAD_H
    Q_Y.push(y)
    y += qHeight(q) + GAP_A + ANS_H + GAP_B
  }
}
const LAST = QUESTIONS.length - 1
const Q4_END = Q_Y[LAST] + qHeight(QUESTIONS[LAST])
/** 最後の「いいえ」→ EFS の箱（横幅いっぱい） */
const EFS_Y = Q4_END + GAP_A + ANS_H + 46
const EFS_H = 94
const NOTE_Y = EFS_Y + EFS_H + 24
const H = NOTE_Y + 28

/** 「ここから Linux から使う」の見出しの文字の左端と大きさ（右の点線は、文字の幅を見積もった先から引く） */
const HEADING_X = NO_X + 22
const HEADING_SIZE = 13

/** 質問のバー（両端をとがらせた形。左に番号のチップ） */
function QBar({ y, q }: { y: number; q: Q }) {
  const h = qHeight(q)
  const l = X
  const r = X + BW
  const pts = `${l + TIP},${y} ${r - TIP},${y} ${r},${y + h / 2} ${r - TIP},${y + h} ${l + TIP},${y + h} ${l},${y + h / 2}`
  return (
    <g>
      <polygon points={pts} fill={C.panel} stroke={C.line} strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={l + TIP + 8} y={y + h / 2 - 13} width={36} height={26} rx={13} fill={C.fg} />
      <Label x={l + TIP + 26} y={y + h / 2 + 4.5} size={13} weight={700} color={C.bg}>
        {q.no}
      </Label>
      {q.lines.map((t, i) => (
        <Label key={t} x={l + TIP + 56} y={y + Q_PAD + 14 + i * Q_LINE} size={i === 0 ? 14 : 13} weight={i === 0 ? 700 : 400} anchor="start" color={i === 0 ? C.fg : C.muted}>
          {t}
        </Label>
      ))}
    </g>
  )
}

/**
 * 「はい →」：右向きの矢印（答えの箱の左端へ）と、その上に「はい」の文字。
 * 文字を矢印の左に置くと、すぐ下の行の「いいえ」と角で接して階段状に見えるので、矢印の上に載せる
 */
function Yes({ y }: { y: number }) {
  const x1 = YES_CX - 4
  return (
    <g>
      <Label x={(x1 + ANS_X - 3) / 2} y={y - 8} size={13} weight={700} color={C.accent}>
        はい
      </Label>
      <line x1={x1} y1={y} x2={ANS_X - 3} y2={y} stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
    </g>
  )
}

/** 「いいえ ↓」：バーの下端から次のバーの上端への縦の矢印と文字 */
function No({ y1, y2, lines = ['いいえ'], textY }: { y1: number; y2: number; lines?: string[]; textY?: number }) {
  const mid = textY ?? (y1 + y2) / 2
  return (
    <g>
      <line x1={NO_X} y1={y1} x2={NO_X} y2={y2} stroke={C.line} strokeWidth={2.2} markerEnd="url(#arrow)" />
      {lines.map((t, i) => (
        <Label key={t} x={NO_X + 10} y={mid + 4.5 + (i - (lines.length - 1) / 2) * 17} size={13} weight={i === 0 ? 700 : 400} anchor="start" color={i === 0 ? C.fg : C.muted}>
          {t}
        </Label>
      ))}
    </g>
  )
}

/** チップの高さ（11.5 の字の上下に 4 以上あく） */
const CHIP_H = 22
/** プロトコル・OS のチップ（文字つき）。左から順に並べる */
function Chips({ x, y, items }: { x: number; y: number; items: string[] }) {
  let cx = x
  return (
    <g>
      {items.map((t) => {
        // 両端が丸いので、文字の左右は 10 ずつあける（実機で字の間隔が少し広くても丸みにかからないよう、1 文字 0.35 の余裕も足す）
        const w = Math.ceil(textWidth(t, 11.5, true) + [...t].length * 0.35) + 20
        const node = (
          <g key={t}>
            <rect x={cx} y={y} width={w} height={CHIP_H} rx={CHIP_H / 2} fill={C.bg} stroke={C.line} strokeWidth={1.2} />
            <Label x={cx + w / 2} y={y + CHIP_H / 2 + 4.6} size={11.5} weight={700}>
              {t}
            </Label>
          </g>
        )
        cx += w + 6
        return node
      })}
    </g>
  )
}

/** 答えの箱（太枠）：名前・一言・チップ */
function AnswerBox({ x, y, w, h, a, tone = 'accent', extra }: { x: number; y: number; w: number; h: number; a: Answer; tone?: 'accent' | 'info'; extra?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={C.bg} stroke={C[tone]} strokeWidth={2.6} />
      <Label x={x + 14} y={y + 21} size={15} weight={700} anchor="start">
        {a.name}
      </Label>
      <Label x={x + 14} y={y + 40} size={12.5} anchor="start">
        {a.desc}
      </Label>
      {extra && (
        <Label x={x + 14} y={y + 58} size={12.5} anchor="start" color={C.muted}>
          {extra}
        </Label>
      )}
      <Chips x={x + 14} y={y + h - CHIP_H - 7} items={a.chips} />
    </g>
  )
}

export default function FileSystemChooser(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="共有ファイルシステムを選ぶ流れ図：NetApp の NAS を移す・SMB と NFS の両方で使うなら Amazon FSx for NetApp ONTAP、Windows のサーバーから使うなら Amazon FSx for Windows File Server、Linux で HPC・機械学習の速い並列の読み書きなら Amazon FSx for Lustre、既存の ZFS から移すなら Amazon FSx for OpenZFS、ふつうの共有なら Amazon EFS"
      >
        {QUESTIONS.map((q, i) => {
          const y = Q_Y[i]
          const qh = qHeight(q)
          const ansY = y + qh + GAP_A
          const nextTop = i < LAST ? Q_TOP[i + 1] : EFS_Y
          return (
            <g key={q.no}>
              {q.heading && (
                <g>
                  {/* 点線は文字の右から引く（文字を横切らない） */}
                  <line
                    x1={HEADING_X + Math.ceil(textWidth(q.heading, HEADING_SIZE, true)) + 10}
                    y1={Q_TOP[i] + 14}
                    x2={X + BW}
                    y2={Q_TOP[i] + 14}
                    stroke={C.line}
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                  <Label x={HEADING_X} y={Q_TOP[i] + 18} size={HEADING_SIZE} weight={700} anchor="start" color={C.info}>
                    {q.heading}
                  </Label>
                </g>
              )}
              <QBar y={y} q={q} />
              <Yes y={ansY + 21} />
              <AnswerBox x={ANS_X} y={ansY} w={ANS_W} h={ANS_H} a={q.answer} />
              {i < LAST ? (
                // 次の質問に見出しがあるときも、矢印は見出しの左を通して次のバーの直前まで伸ばす（文字の位置はほかの「いいえ」とそろえる）
                <No y1={y + qh + 2} y2={Q_Y[i + 1] - 3} textY={(y + qh + 2 + nextTop - 3) / 2} />
              ) : (
                // 最後の「いいえ」の文字は、答えの箱と EFS の箱のあいだに置く
                <No y1={y + qh + 2} y2={nextTop - 3} textY={(ansY + ANS_H + nextTop) / 2} lines={['いいえ（ふつうの共有）', 'Web のコンテンツ・ホームディレクトリ・コンテナの共有']} />
              )}
            </g>
          )
        })}

        {/* いいえ（ふつうの共有）→ Amazon EFS：横幅いっぱいの箱 */}
        <AnswerBox x={X} y={EFS_Y} w={BW} h={EFS_H} a={EFS} tone="info" extra="複数の EC2・コンテナから同じファイルを共有する、いちばんふつうの選択" />

        {/* 一言 */}
        <Label x={W / 2} y={NOTE_Y} size={13} weight={700}>
          EFS と FSx for Lustre は Linux 用。
        </Label>
        <Label x={W / 2} y={NOTE_Y + 19} size={13}>
          Windows から使うなら FSx for Windows File Server か FSx for NetApp ONTAP
        </Label>
      </Svg>
    </div>
  )
}
