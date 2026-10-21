import { C, Label, Svg, type FigureProps } from './kit'

/**
 * データベースを選ぶ流れ図（静的な図）。
 * 上から下へ質問のバー（Q1〜Q4）を積み、各バーの下の行に「はい →」と答えの箱（サービス名＋一言・太枠）、
 * バーとバーの間は左の「いいえ ↓」の矢印でつなぐ。
 * Q1 集計・分析 → Amazon Redshift／Q2 表と SQL → Amazon RDS・Amazon Aurora／Q3 キーで速く → Amazon DynamoDB／
 * Q4 特別な形 → Amazon DocumentDB・Amazon Neptune・Amazon Keyspaces（3 つの小さな箱を縦に積む）。
 * 最後に点線の枠で追加の質問 Q5（何度も読む → Amazon ElastiCache を前に足す）。
 * はい・いいえは矢印の向きと文字で区別し、色は補助にする。スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
const X = 8
const BW = W - X * 2
/** 質問のバーの高さ（質問＋例の 2 行） */
const QH = 56
/** 「いいえ ↓」の縦の矢印の x */
const NO_X = 34
/** 「はい」の文字の中心 x と、答えの箱の左端 */
const YES_CX = 106
const ANS_X = 158
const ANS_W = W - X - ANS_X
/** バー → 答えの行 ／ 答えの行 → 次のバー のすき間 */
const GAP_A = 10
const GAP_B = 16
const TOP = 8

interface Answer {
  name: string
  desc: string
}
interface Q {
  no: string
  text: string
  example: string
  /** 大きな箱に入れる答え（複数なら 1 つの箱を区切る） */
  answers?: Answer[]
  /** 小さな箱（1 行ずつ縦に積む） */
  small?: Answer[]
}

const QUESTIONS: Q[] = [
  {
    no: 'Q1',
    text: '大量のデータを集計・分析したい？',
    example: '（売上を何年分も集計する など）',
    answers: [{ name: 'Amazon Redshift', desc: 'データウェアハウス' }],
  },
  {
    no: 'Q2',
    text: '表と SQL（結合・トランザクション）が要る？',
    example: '（注文や会員の管理 など）',
    answers: [
      { name: 'Amazon RDS', desc: 'MySQL・PostgreSQL などのエンジンを選ぶ' },
      { name: 'Amazon Aurora', desc: 'MySQL・PostgreSQL と互換の高性能版' },
    ],
  },
  {
    no: 'Q3',
    text: 'キーを指定して、大量のアクセスを速く読み書きしたい？',
    example: '（ゲームの得点・買い物かご など）',
    answers: [{ name: 'Amazon DynamoDB', desc: 'キーバリュー。どんな規模でも 1 桁ミリ秒・サーバーレス' }],
  },
  {
    no: 'Q4',
    text: '特別な形のデータ？',
    example: '（JSON の文書・ものどうしのつながり など）',
    small: [
      { name: 'Amazon DocumentDB', desc: 'JSON の文書' },
      { name: 'Amazon Neptune', desc: 'つながり＝グラフ' },
      { name: 'Amazon Keyspaces', desc: 'Apache Cassandra 互換' },
    ],
  },
]

/** 大きな答えの箱：1 つの答えにつき 44 */
const ENTRY_H = 44
/** 小さな箱の高さとすき間 */
const SMALL_H = 30
const SMALL_GAP = 6

const answerHeight = (q: Q) => (q.answers ? q.answers.length * ENTRY_H : q.small!.length * (SMALL_H + SMALL_GAP) - SMALL_GAP)

/** 各質問のバーの上端 y を順に決める */
const Q_Y: number[] = []
{
  let y = TOP
  for (const q of QUESTIONS) {
    Q_Y.push(y)
    y += QH + GAP_A + answerHeight(q) + GAP_B
  }
}
const Q4_END = Q_Y[3] + QH + GAP_A + answerHeight(QUESTIONS[3])

/**
 * 追加の質問（点線の枠）。Q4 の答えから「どれを選んでも ↓」の矢印でつなぐ。
 * 枠の中の Q5 のバーと答えの箱は、枠の左右の線から INSET 内側に置く（線が二重に見えないように）
 */
const FRAME_Y = Q4_END + 40
const FRAME_PAD = 10
const INSET = 12
const Q5_Y = FRAME_Y + FRAME_PAD + 12
const Q5_ANS_H = 70
const Q5_ANS_W = W - X - INSET - ANS_X
const FRAME_H = FRAME_PAD + 12 + QH + GAP_A + Q5_ANS_H + FRAME_PAD
const NOTE_Y = FRAME_Y + FRAME_H + 22
const H = NOTE_Y + 20

/** 質問のバー（左に番号のチップ）。x・w を渡すと枠の中に小さく置ける */
function QBar({ y, q, dashed = false, x = X, w = BW }: { y: number; q: Pick<Q, 'no' | 'text' | 'example'>; dashed?: boolean; x?: number; w?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={QH} rx={QH / 2} fill={C.panel} stroke={C.line} strokeWidth={1.5} strokeDasharray={dashed ? '6 4' : undefined} />
      <rect x={x + 12} y={y + QH / 2 - 13} width={36} height={26} rx={13} fill={C.fg} />
      <Label x={x + 30} y={y + QH / 2 + 4.5} size={13} weight={700} color={C.bg}>
        {q.no}
      </Label>
      <Label x={x + 60} y={y + 24} size={15} weight={700} anchor="start">
        {q.text}
      </Label>
      <Label x={x + 60} y={y + 44} size={12.5} anchor="start" color={C.muted}>
        {q.example}
      </Label>
    </g>
  )
}

/** 「はい →」：文字と右向きの矢印（答えの箱の左端へ） */
function Yes({ y }: { y: number }) {
  return (
    <g>
      <Label x={YES_CX} y={y + 4.5} size={13} weight={700} color={C.accent}>
        はい
      </Label>
      {/* 線は「はい」の字の右端（約 YES_CX + 13）から 6 ほど離して始める */}
      <line x1={YES_CX + 20} y1={y} x2={ANS_X - 3} y2={y} stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
    </g>
  )
}

/** 「いいえ ↓」：バーの下端から次のバーの上端への縦の矢印と文字 */
function No({ y1, y2, text = 'いいえ', dashed = false }: { y1: number; y2: number; text?: string; dashed?: boolean }) {
  return (
    <g>
      <line x1={NO_X} y1={y1} x2={NO_X} y2={y2} stroke={C.line} strokeWidth={2.2} strokeDasharray={dashed ? '6 4' : undefined} markerEnd="url(#arrow)" />
      <Label x={NO_X + 10} y={(y1 + y2) / 2 + 4.5} size={13} weight={700} anchor="start">
        {text}
      </Label>
    </g>
  )
}

/** 答えの箱（太枠）。複数の答えは細い線で区切る */
function AnswerBox({ y, answers, tone = 'accent' }: { y: number; answers: Answer[]; tone?: 'accent' | 'info' }) {
  const h = answers.length * ENTRY_H
  return (
    <g>
      <rect x={ANS_X} y={y} width={ANS_W} height={h} rx={10} fill={C.bg} stroke={C[tone]} strokeWidth={2.6} />
      {answers.map((a, i) => {
        const ty = y + i * ENTRY_H
        return (
          <g key={a.name}>
            {i > 0 && <line x1={ANS_X + 12} y1={ty} x2={ANS_X + ANS_W - 12} y2={ty} stroke={C.line} strokeWidth={1} />}
            <Label x={ANS_X + 14} y={ty + 19} size={15} weight={700} anchor="start">
              {a.name}
            </Label>
            <Label x={ANS_X + 14} y={ty + 36} size={12.5} anchor="start">
              {a.desc}
            </Label>
          </g>
        )
      })}
    </g>
  )
}

/** 小さな箱（名前＋一言を 1 行に）。縦に積む */
function SmallBoxes({ y, items }: { y: number; items: Answer[] }) {
  return (
    <g>
      {items.map((a, i) => {
        const by = y + i * (SMALL_H + SMALL_GAP)
        return (
          <g key={a.name}>
            <rect x={ANS_X} y={by} width={ANS_W} height={SMALL_H} rx={8} fill={C.bg} stroke={C.accent} strokeWidth={2.2} />
            <text x={ANS_X + 14} y={by + 20} fontSize={13.5} fontWeight={700} fill={C.fg}>
              {a.name}
              <tspan dx={10} fontSize={12.5} fontWeight={400}>
                {a.desc}
              </tspan>
            </text>
          </g>
        )
      })}
    </g>
  )
}

export default function DbDecisionTree(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="データベースを選ぶ流れ図：集計・分析なら Amazon Redshift、表と SQL なら Amazon RDS か Amazon Aurora、キーで速く読み書きなら Amazon DynamoDB、特別な形のデータなら Amazon DocumentDB・Amazon Neptune・Amazon Keyspaces。同じデータを何度も読むなら Amazon ElastiCache を前に足す"
      >
        {QUESTIONS.map((q, i) => {
          const y = Q_Y[i]
          const ansY = y + QH + GAP_A
          const ansH = answerHeight(q)
          const next = i < QUESTIONS.length - 1 ? Q_Y[i + 1] : FRAME_Y
          return (
            <g key={q.no}>
              <QBar y={y} q={q} />
              {/* 「はい →」は答えの箱の最初の行の高さに合わせる */}
              <Yes y={ansY + (q.answers ? ENTRY_H / 2 : SMALL_H / 2)} />
              {q.answers ? <AnswerBox y={ansY} answers={q.answers} /> : <SmallBoxes y={ansY} items={q.small!} />}
              {i < QUESTIONS.length - 1 ? (
                <No y1={y + QH + 2} y2={next - 3} />
              ) : (
                <No y1={ansY + ansH + 2} y2={next - 3} text="どれを選んでも" dashed />
              )}
            </g>
          )
        })}

        {/* 追加の質問（点線の枠） */}
        <rect x={X} y={FRAME_Y} width={BW} height={FRAME_H} rx={14} fill="none" stroke={C.info} strokeWidth={1.8} strokeDasharray="7 5" />
        {/* 枠の名札は右上に置く（左上は「どれを選んでも」の矢印が通る） */}
        {/* 名札は枠の上の線に載せたタブ（下地で線を隠す）。高さ 24 で、文字の上下に 4 以上 */}
        <rect x={X + BW - 16 - 96} y={FRAME_Y - 12} width={96} height={24} rx={12} fill={C.infoSoft} stroke={C.info} strokeWidth={1.5} />
        <Label x={X + BW - 16 - 48} y={FRAME_Y + 4.5} size={12.5} weight={700}>
          追加の質問
        </Label>
        <QBar y={Q5_Y} x={X + INSET} w={BW - INSET * 2} q={{ no: 'Q5', text: '同じデータを何度も読む。もっと速く返したい？', example: '（人気の商品の一覧・ランキング など）' }} dashed />
        <Yes y={Q5_Y + QH + GAP_A + ENTRY_H / 2} />
        <g>
          <rect x={ANS_X} y={Q5_Y + QH + GAP_A} width={Q5_ANS_W} height={Q5_ANS_H} rx={10} fill={C.bg} stroke={C.info} strokeWidth={2.6} />
          <Label x={ANS_X + 14} y={Q5_Y + QH + GAP_A + 19} size={15} weight={700} anchor="start">
            Amazon ElastiCache
          </Label>
          <Label x={ANS_X + 14} y={Q5_Y + QH + GAP_A + 38} size={12.5} anchor="start">
            上で選んだデータベースの前に足す（メモリのキャッシュ）
          </Label>
          <Label x={ANS_X + 14} y={Q5_Y + QH + GAP_A + 56} size={12.5} anchor="start" color={C.muted}>
            ふつうはデータの置き場の本体ではなく、前に置いて速くする
          </Label>
        </g>

        {/* 補足 */}
        <Label x={W / 2} y={NOTE_Y} size={12} color={C.muted}>
          マネージドを使わず EC2 に自分でデータベースを入れると、
        </Label>
        <Label x={W / 2} y={NOTE_Y + 17} size={12} color={C.muted}>
          OS・パッチ・バックアップも自分で管理する
        </Label>
      </Svg>
    </div>
  )
}
