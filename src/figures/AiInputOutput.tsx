import { C, Label, Line, Svg, textWidth, type FigureProps } from './kit'

/**
 * AI サービスの入力と出力（静的な図）。
 * 「何を入れて何が出るか」で引く表：上に見出しの行「入力 → 出力：サービス」、その下に横長のバーを 7 本積む。
 * 各バーの 1 行目は「入力のチップ → 出力のチップ」（チップは小さな形と文字で種類を示す：音声＝波形、文字＝「Aa」、
 * 画像・動画＝山の絵、文書＝角の折れた紙、ラベル＝札、表＝マス目、項目の一覧＝箇条書き、会話＝吹き出し・ロボット）、
 * 2 行目はサービス名（太字）と一言。取り違えやすい組（① と ②、③ と ④）のバーの右上に「②と取り違え注意」のように
 * 相手の番号を入れたタグを文字で付ける（タグはバーの上の縁にかかる位置。下の 1 行目のチップとは間を空ける）。
 * 図の下に 2 行の補足（自分でモデルを作る → Amazon SageMaker AI、生成 AI のアシスタント → Amazon Q）。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Kind = 'audio' | 'text' | 'image' | 'doc' | 'tag' | 'table' | 'list' | 'chat' | 'bot'

interface Chip {
  kind: Kind
  text: string
}

interface Row {
  input: Chip
  output: Chip
  name: string
  desc: string
  /** 取り違えやすい相手のバーの番号（1 始まり） */
  confusableWith?: number
}

const ROWS: Row[] = [
  { input: { kind: 'audio', text: '音声' }, output: { kind: 'text', text: '文字' }, name: 'Amazon Transcribe', desc: '文字起こし', confusableWith: 2 },
  { input: { kind: 'text', text: '文字' }, output: { kind: 'audio', text: '音声' }, name: 'Amazon Polly', desc: '読み上げ（音声合成）', confusableWith: 1 },
  {
    input: { kind: 'image', text: '画像・動画' },
    output: { kind: 'tag', text: 'ラベル' },
    name: 'Amazon Rekognition',
    desc: '写っている物・顔・文字などを見つける',
    confusableWith: 4,
  },
  {
    input: { kind: 'doc', text: '文書（スキャンした紙・PDF）' },
    output: { kind: 'table', text: '文字と表・フォームの項目' },
    name: 'Amazon Textract',
    desc: '文書から文字と項目を読み取る',
    confusableWith: 3,
  },
  { input: { kind: 'text', text: '文章' }, output: { kind: 'list', text: '感情・キーフレーズ・言語' }, name: 'Amazon Comprehend', desc: '自然言語処理（文章の意味を読み取る）' },
  { input: { kind: 'text', text: '文章' }, output: { kind: 'text', text: '別の言語の文章' }, name: 'Amazon Translate', desc: '翻訳' },
  { input: { kind: 'chat', text: '話しかけた言葉（声・文字）' }, output: { kind: 'bot', text: '会話のボットの応答' }, name: 'Amazon Lex', desc: '会話のボット（チャットボット）を作る' },
]

const W = 560
const PAD = 10
/** 番号の丸（半径 11）をバーの左端の縁に重ねるので、その分だけ左を空ける */
const BAR_X = 16
const BAR_W = W - BAR_X - PAD
const RIGHT = BAR_X + BAR_W
const HEAD_Y = 22
/** 1 本目のバーの上端（取り違え注意のタグが見出しの行に触れないように空ける） */
const TOP = 50
const BAR_H = 72
/** バーの間（取り違え注意のタグが上のバーに触れないように空ける） */
const GAP = 22
/** 1 行目（チップ）の中央・2 行目（サービス名）のベースライン。バーの上端から */
const ROW1_DY = 26
const ROW2_DY = 60
const CHIP_H = 26
const CHIP_TEXT = 13.5
const ICON = 18
const TEXT_X = BAR_X + 14
const TAG_H = 20
const TAG_TEXT = 12.5
/** タグの中央の高さ（バーの上端から。上へ出して、1 行目のチップと 7 以上離す） */
const TAG_DY = -4

const BARS_BOTTOM = TOP + ROWS.length * BAR_H + (ROWS.length - 1) * GAP
const FOOT_Y = BARS_BOTTOM + 14
const FOOT_H = 72
const H = FOOT_Y + FOOT_H + 10

const barY = (i: number) => TOP + i * (BAR_H + GAP)

/** 太字の文字の幅の見積もり（kit の textWidth。丸数字〈①〜⑦〉は実機の日本語フォントで全角なので全角として数える） */
const estimateWidth = (text: string, size: number) => textWidth(text.replace(/[\u2460-\u24ff]/g, '＿'), size, true)

/** 見出しの行：太字の見出しと、その右に続ける補足（見出しの幅を見積もって 10 あける） */
const HEAD = '入力 → 出力：サービス'
const HEAD_SIZE = 14
const HEAD_NOTE_X = TEXT_X + textWidth(HEAD, HEAD_SIZE, true) + 10

/** チップの幅：左 8 ＋しるし 18 ＋ 6 ＋文字＋右 13（右端は半円なので、字の端の上下が丸みの線に近づかないよう広めにあける） */
const chipWidth = (c: Chip) => 8 + ICON + 6 + estimateWidth(c.text, CHIP_TEXT) + 13

/** 番号の丸数字（タグの文字に使う） */
const circled = (n: number) => String.fromCodePoint(0x245f + n)

/** 種類のしるし（18×18 の中に簡単な形で描く） */
function KindIcon({ x, y, kind, color }: { x: number; y: number; kind: Kind; color: string }) {
  const line = { stroke: color, strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' }
  switch (kind) {
    case 'audio':
      // 波形
      return (
        <g>
          {[
            [1.5, 6],
            [5, 12],
            [8.5, 18],
            [12, 10],
            [15.5, 7],
          ].map(([dx, h], i) => (
            <rect key={i} x={x + dx} y={y + 9 - h / 2} width={2.4} height={h} rx={1.2} fill={color} />
          ))}
        </g>
      )
    case 'text':
      return (
        <text x={x + 9} y={y + 14} textAnchor="middle" fontSize={13} fontWeight={700} fill={color}>
          Aa
        </text>
      )
    case 'image':
      // 山の絵の四角
      return (
        <g>
          <rect x={x + 1} y={y + 2} width={16} height={14} rx={2} {...line} />
          <path d={`M${x + 2} ${y + 14}L${x + 7} ${y + 8}L${x + 10} ${y + 11}L${x + 13} ${y + 7}L${x + 17} ${y + 13}`} {...line} strokeWidth={1.6} />
          <circle cx={x + 12.5} cy={y + 5.5} r={1.4} fill={color} />
        </g>
      )
    case 'doc':
      // 角の折れた紙
      return (
        <g>
          <path d={`M${x + 3} ${y + 1}H${x + 11}L${x + 15} ${y + 5}V${y + 17}H${x + 3}Z`} {...line} />
          <path d={`M${x + 11} ${y + 1}V${y + 5}H${x + 15}`} {...line} strokeWidth={1.4} />
          <path d={`M${x + 6} ${y + 9.5}H${x + 12}M${x + 6} ${y + 13}H${x + 12}`} {...line} strokeWidth={1.6} />
        </g>
      )
    case 'tag':
      // 札（ラベル）
      return (
        <g>
          <path d={`M${x + 1} ${y + 3}H${x + 9}L${x + 17} ${y + 9}L${x + 9} ${y + 15}H${x + 1}Z`} {...line} />
          <circle cx={x + 5} cy={y + 9} r={1.5} fill={color} />
        </g>
      )
    case 'table':
      // 表（マス目）
      return (
        <g>
          <rect x={x + 1} y={y + 2} width={16} height={14} rx={2} {...line} />
          <path d={`M${x + 1} ${y + 7}H${x + 17}M${x + 1} ${y + 11.5}H${x + 17}M${x + 7} ${y + 2}V${y + 16}`} {...line} strokeWidth={1.4} />
        </g>
      )
    case 'list':
      // 箇条書き
      return (
        <g>
          {[4, 9, 14].map((dy) => (
            <g key={dy}>
              <circle cx={x + 3} cy={y + dy} r={1.6} fill={color} />
              <path d={`M${x + 7} ${y + dy}H${x + 16}`} {...line} strokeWidth={2} />
            </g>
          ))}
        </g>
      )
    case 'chat':
      // 吹き出し
      return (
        <g>
          <rect x={x + 1} y={y + 2} width={16} height={11} rx={3.5} {...line} />
          <path d={`M${x + 5} ${y + 13}L${x + 4} ${y + 17}L${x + 9} ${y + 13}`} fill={color} stroke={color} strokeWidth={1} strokeLinejoin="round" />
          <path d={`M${x + 5} ${y + 7.5}H${x + 13}`} {...line} strokeWidth={1.6} />
        </g>
      )
    case 'bot':
      // ロボットの顔（ボットの応答）
      return (
        <g>
          <rect x={x + 2} y={y + 6} width={14} height={11} rx={2.5} {...line} />
          <path d={`M${x + 9} ${y + 6}V${y + 2.5}`} {...line} strokeWidth={1.6} />
          <circle cx={x + 9} cy={y + 2} r={1.3} fill={color} />
          <circle cx={x + 6} cy={y + 11} r={1.5} fill={color} />
          <circle cx={x + 12} cy={y + 11} r={1.5} fill={color} />
          <path d={`M${x + 6.5} ${y + 14.5}H${x + 11.5}`} {...line} strokeWidth={1.4} />
        </g>
      )
  }
}

/** 入力・出力のチップ（左端が x、中央の高さが cy） */
function ChipBox({ x, cy, chip, role }: { x: number; cy: number; chip: Chip; role: 'in' | 'out' }) {
  const w = chipWidth(chip)
  const stroke = role === 'in' ? C.fg : C.accent
  const fill = role === 'in' ? C.bg : C.accentSoft
  return (
    <g>
      <rect x={x} y={cy - CHIP_H / 2} width={w} height={CHIP_H} rx={CHIP_H / 2} fill={fill} stroke={stroke} strokeWidth={1.6} />
      <KindIcon x={x + 8} y={cy - ICON / 2} kind={chip.kind} color={stroke} />
      <Label x={x + 8 + ICON + 6} y={cy + 4.5} size={CHIP_TEXT} weight={700} anchor="start">
        {chip.text}
      </Label>
    </g>
  )
}

/** 取り違え注意のタグ（右端は RIGHT − 14、y はバーの上端） */
function ConfuseTag({ y, text }: { y: number; text: string }) {
  const w = estimateWidth(text, TAG_TEXT) + 18
  const x = RIGHT - 14 - w
  const cy = y + TAG_DY
  return (
    <g>
      <rect x={x} y={cy - TAG_H / 2} width={w} height={TAG_H} rx={TAG_H / 2} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.5} />
      <Label x={x + w / 2} y={cy + 4.5} size={TAG_TEXT} weight={700} color={C.fg}>
        {text}
      </Label>
    </g>
  )
}

/** 1 本のバー */
function RowBar({ row, index }: { row: Row; index: number }) {
  const y = barY(index)
  const cy = y + ROW1_DY
  const inW = chipWidth(row.input)
  const arrowX1 = TEXT_X + inW + 6
  const arrowX2 = arrowX1 + 26
  const outX = arrowX2 + 6
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={12} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 番号の丸（バーの左端の縁に重ねる） */}
      <circle cx={BAR_X} cy={y + BAR_H / 2} r={11} fill={C.fg} />
      <Label x={BAR_X} y={y + BAR_H / 2 + 4.5} size={13} weight={700} color={C.bg}>
        {index + 1}
      </Label>
      {/* 1 行目：入力 → 出力 */}
      <ChipBox x={TEXT_X} cy={cy} chip={row.input} role="in" />
      <Line x1={arrowX1} y1={cy} x2={arrowX2} y2={cy} active arrow tone="accent" />
      <ChipBox x={outX} cy={cy} chip={row.output} role="out" />
      {/* 2 行目：サービス名と一言 */}
      <text x={TEXT_X} y={y + ROW2_DY} fontSize={15} fill={C.fg}>
        <tspan fontWeight={700}>{row.name}</tspan>
        <tspan fontSize={14}>{`：${row.desc}`}</tspan>
      </text>
      {/* 取り違え注意のタグ（バーの右上の縁にかける。相手の番号を入れる） */}
      {row.confusableWith && <ConfuseTag y={y} text={`${circled(row.confusableWith)}と取り違え注意`} />}
    </g>
  )
}

export default function AiInputOutput(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="AI サービスを「何を入れて何が出るか」で引く表：音声 → 文字は Amazon Transcribe、文字 → 音声は Amazon Polly、画像・動画 → ラベルは Amazon Rekognition、文書 → 文字と表は Amazon Textract、文章 → 感情・キーフレーズ・言語は Amazon Comprehend、文章 → 別の言語は Amazon Translate、話しかけた言葉 → ボットの応答は Amazon Lex。自分でモデルを作るなら Amazon SageMaker AI、生成 AI のアシスタントは Amazon Q"
      >
        {/* 見出しの行 */}
        <Label x={TEXT_X} y={HEAD_Y} size={HEAD_SIZE} weight={700} anchor="start">
          {HEAD}
        </Label>
        <Label x={HEAD_NOTE_X} y={HEAD_Y} size={13} anchor="start" color={C.muted}>
          （1 行目が入力 → 出力、2 行目がサービス名と一言）
        </Label>

        {ROWS.map((r, i) => (
          <RowBar key={r.name} row={r} index={i} />
        ))}

        {/* 図の下の補足 */}
        <rect x={BAR_X} y={FOOT_Y} width={BAR_W} height={FOOT_H} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.5} strokeDasharray="5 4" />
        <text x={TEXT_X} y={FOOT_Y + 24} fontSize={14} fill={C.fg}>
          自分でモデルを作って学習させる → <tspan fontWeight={700}>Amazon SageMaker AI</tspan>
        </text>
        <text x={TEXT_X} y={FOOT_Y + 46} fontSize={14} fill={C.fg}>
          仕事を手伝う生成 AI のアシスタント → <tspan fontWeight={700}>Amazon Q</tspan>
        </text>
        <Label x={TEXT_X + 14} y={FOOT_Y + 64} size={13} anchor="start" color={C.muted}>
          （例：開発を手伝う Amazon Q Developer）
        </Label>
      </Svg>
    </div>
  )
}
