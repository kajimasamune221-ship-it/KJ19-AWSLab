import { C, Label, Svg, textWidth as kitTextWidth, type FigureProps } from './kit'

/**
 * EBS のボリュームタイプ（静的な図）。
 * 4 本の横長のバーを上から積む（仕様の順）：汎用 SSD（gp3）／プロビジョンド IOPS SSD（io2 Block Express）／スループット最適化 HDD（st1）／Cold HDD（sc1）。
 * 上 2 本を括弧でくくって「SSD」、下 2 本を「HDD」。各バー：1 行目に名前と、起動ディスクに使えるかのチップ（○・× に文字を添える）。
 * 2 行目に IOPS の 4 段階の目盛り（■ の数＋文字）。3 行目に得意なこと、4 行目に用途。
 * 右側に下から上への細い矢印「容量あたりの料金」（下が安い・上が高い）。GB あたりの料金は sc1 < st1 < gp3 < io2 で、
 * 上の 2 本（gp3・io2）だけはバーの並びと逆になる。レッスン（u33）の本文が「矢印は文字の順に読む。バーの並び（上から gp3・io2）とは
 * 入れ替わっている」と説明しているので、バーは仕様の順のままにし、下の注記に文字の順と「io2 のほうが gp3 より高い」を書く。
 * IOPS・スループットの最大値などの数値は変わるので書かない。下に gp2 → gp3 の注記
 *
 * 1 行目は「名前（コード）」と右端の起動のチップが並ぶ。文字の幅を見積もって、チップにかかるとき（② の io2 Block Express）は
 * コードを名前の下の行に回し、そのバーだけ 1 行ぶん高くする
 */

interface Vol {
  name: string
  code: string
  boot: boolean
  /** IOPS の段階（1〜4） */
  iops: 1 | 2 | 3 | 4
  iopsWord: string
  good: string[]
  use: string
}

const VOLS: Vol[] = [
  {
    name: '① 汎用 SSD',
    code: 'gp3',
    boot: true,
    iops: 3,
    iopsWord: '高い',
    good: ['IOPS とスループットを、容量と別に指定できる'],
    use: '起動ディスク、ふつうのアプリ、小〜中規模の DB',
  },
  {
    name: '② プロビジョンド IOPS SSD',
    code: 'io2 Block Express',
    boot: true,
    iops: 4,
    iopsWord: '最も高い',
    good: ['遅れが小さく安定している', 'マルチアタッチ（同じ AZ の複数の EC2 に付ける）ができる'],
    use: 'IOPS をたくさん使う大事な DB',
  },
  {
    name: '③ スループット最適化 HDD',
    code: 'st1',
    boot: false,
    iops: 2,
    iopsWord: '低い',
    good: ['大きなファイルの連続した読み書き（スループット重視）'],
    use: 'ログ処理・ビッグデータ・データウェアハウス',
  },
  {
    name: '④ Cold HDD',
    code: 'sc1',
    boot: false,
    iops: 1,
    iopsWord: '最も低い',
    good: ['GB あたりの料金が最も安い'],
    use: 'めったに読まない大きなデータ',
  },
]

const W = 560
/** 左の括弧（SSD／HDD） */
const BRACE_X = 30
const BRACE_LABEL_X = 15
/** バー */
const BAR_X = 40
const BAR_R = 522
const TEXT_X = BAR_X + 14
const TEXT_R = BAR_R - 10
const BAR_GAP = 10
const BARS_TOP = 64
const LINE_H = 20
/** 右の料金の矢印 */
const PRICE_X = 538
const PRICE_TEXT_X = 552

const CHIP_SIZE = 12.5
const CHIP_H = 22
const CHIP_PAD = 7

/**
 * 文字の幅の見積もり。kit の textWidth に、丸数字（①〜④）と ○・× を全角（1em）として数える置きかえを足す
 * （実機の日本語フォントは、丸数字と × も全角の幅で描く）
 */
function textWidth(s: string, size: number, bold = false): number {
  return kitTextWidth(s.replace(/[\u2460-\u2473\u00d7]/g, '〇'), size, bold)
}

const bootText = (ok: boolean) => (ok ? '○ 起動ディスクに使える' : '× 起動ディスクに使えない')
const chipW = (ok: boolean) => Math.ceil(textWidth(bootText(ok), CHIP_SIZE, true)) + CHIP_PAD * 2
/** 1 行目に「名前（コード）」とチップがすき間 10 をあけて並ぶか。並ばないときはコードを次の行へ */
const codeWraps = (v: Vol) => TEXT_X + textWidth(v.name, 15, true) + textWidth(`（${v.code}）`, 12) + 10 > TEXT_R - chipW(v.boot)
const CODE_LINE_H = 18
const extraH = (v: Vol) => (codeWraps(v) ? CODE_LINE_H : 0)
const barH = (v: Vol) => 46 + extraH(v) + LINE_H * (v.good.length + 1) + 14
const BAR_Y = VOLS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? BARS_TOP : ys[i - 1] + barH(VOLS[i - 1]) + BAR_GAP], [])
const BARS_BOT = BAR_Y[VOLS.length - 1] + barH(VOLS[VOLS.length - 1])
const NOTE_Y = BARS_BOT + 34
const H = NOTE_Y + 64

/** 起動ディスクに使えるかのチップ（右端にそろえる） */
function BootChip({ right, y, ok }: { right: number; y: number; ok: boolean }) {
  const text = bootText(ok)
  const w = chipW(ok)
  const x = right - w
  return (
    <g>
      <rect x={x} y={y} width={w} height={CHIP_H} rx={CHIP_H / 2} fill={ok ? C.okSoft : C.warnSoft} stroke={ok ? C.ok : C.warn} strokeWidth={1.3} />
      <Label x={x + w / 2} y={y + 15.5} size={CHIP_SIZE} weight={700} color={ok ? C.ok : C.warn}>
        {text}
      </Label>
    </g>
  )
}

/** IOPS の 4 段階の目盛り（■ の数＋文字） */
function IopsMeter({ x, y, level, word }: { x: number; y: number; level: number; word: string }) {
  const size = 14
  const gap = 5
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={x + i * (size + gap)}
          y={y - size + 2}
          width={size}
          height={size}
          rx={2}
          fill={i < level ? C.accent : C.bg}
          stroke={i < level ? C.accent : C.line}
          strokeWidth={1.3}
        />
      ))}
      <Label x={x + 4 * (size + gap) + 6} y={y} size={13} weight={700} anchor="start" color={C.accent}>
        {word}
      </Label>
    </g>
  )
}

/** 「見出し：本文」の行（見出しを太字に） */
function Row({ x, y, head, body }: { x: number; y: number; head: string; body: string }) {
  return (
    <text x={x} y={y} fontSize={13} fill={C.fg}>
      <tspan fontWeight={700}>{head}</tspan>
      {body}
    </text>
  )
}

function Bar({ v, i }: { v: Vol; i: number }) {
  const y = BAR_Y[i]
  const h = barH(v)
  const wrap = codeWraps(v)
  /** 2 行目以降の下げ幅（コードを次の行に回したとき） */
  const dy = extraH(v)
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_R - BAR_X} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 1 行目：名前と起動のチップ（チップにかかるときは、コードを名前の下の行へ） */}
      <text x={TEXT_X} y={y + 25} fontSize={15} fontWeight={700} fill={C.fg}>
        {v.name}
        {!wrap && (
          <tspan fontSize={12} fontWeight={400} fill={C.muted}>
            （{v.code}）
          </tspan>
        )}
      </text>
      {wrap && (
        <Label x={TEXT_X} y={y + 25 + CODE_LINE_H} size={12} anchor="start" color={C.muted}>
          {`（${v.code}）`}
        </Label>
      )}
      <BootChip right={TEXT_R} y={y + 9} ok={v.boot} />
      {/* 2 行目：IOPS */}
      <Label x={TEXT_X} y={y + 48 + dy} size={12.5} anchor="start">
        IOPS（小さな読み書きの回数）
      </Label>
      <IopsMeter x={TEXT_X + 210} y={y + 48 + dy} level={v.iops} word={v.iopsWord} />
      {/* 3 行目〜：得意なこと */}
      {v.good.map((t, li) => (
        <Row key={li} x={TEXT_X} y={y + 70 + dy + li * LINE_H} head={li === 0 ? '得意：' : '　　　'} body={t} />
      ))}
      {/* 用途 */}
      <Row x={TEXT_X} y={y + 70 + dy + v.good.length * LINE_H} head="用途：" body={v.use} />
    </g>
  )
}

/** 左の括弧（上から first〜last 番目のバーをくくる）と、回した文字 */
function Brace({ first, last, label }: { first: number; last: number; label: string }) {
  const top = BAR_Y[first] + 4
  const bot = BAR_Y[last] + barH(VOLS[last]) - 4
  const cy = (top + bot) / 2
  return (
    <g>
      <path d={`M${BRACE_X + 6} ${top}H${BRACE_X}V${bot}H${BRACE_X + 6}`} fill="none" stroke={C.fg} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <text x={BRACE_LABEL_X} y={cy} fontSize={14} fontWeight={700} fill={C.fg} textAnchor="middle" transform={`rotate(-90 ${BRACE_LABEL_X} ${cy})`} dy={5}>
        {label}
      </text>
    </g>
  )
}

/**
 * 縦書きの文字（1文字ずつ上から積む）。
 * SVG の writing-mode はブラウザによって効かないことがあるので使わない
 */
function VText({ x, cy, text, size, color }: { x: number; cy: number; text: string; size: number; color: string }) {
  const chars = [...text]
  const top = cy - (chars.length * size) / 2
  return (
    <g fill={color} fontSize={size} fontWeight={700}>
      {chars.map((ch, i) => (
        <text key={i} x={x} y={top + (i + 0.5) * size + size * 0.36} textAnchor="middle">
          {ch}
        </text>
      ))}
    </g>
  )
}

export default function EbsVolumeTypes(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="EBS のボリュームタイプの比べ方：SSD の汎用 SSD（gp3）とプロビジョンド IOPS SSD（io2 Block Express）は起動ディスクに使え IOPS が高い（io2 が最も高い）。HDD のスループット最適化 HDD（st1）と Cold HDD（sc1）は起動ディスクに使えず IOPS が低いが安い。GB あたりの料金は sc1、st1、gp3、io2 の順に高くなり、SSD の 2 本はバーの並びと逆で io2 のほうが高い"
      >
        <Label x={BAR_X} y={24} size={16} weight={700} anchor="start">
          EBS ボリュームタイプの比べ方
        </Label>
        <Label x={BAR_X} y={45} size={12.5} anchor="start" color={C.muted}>
          ■ の数 ＝ IOPS の高さ。最大値などの数値は変わるので書かない
        </Label>

        <Brace first={0} last={1} label="SSD" />
        <Brace first={2} last={3} label="HDD" />

        {VOLS.map((v, i) => (
          <Bar key={v.code} v={v} i={i} />
        ))}

        {/* 右：容量あたりの料金（下が安い、上が高い） */}
        <line x1={PRICE_X} y1={BARS_BOT} x2={PRICE_X} y2={BARS_TOP + 3} stroke={C.info} strokeWidth={2} markerEnd="url(#arrow-info)" />
        <Label x={PRICE_X + 4} y={BARS_TOP - 7} size={12.5} weight={700} color={C.info}>
          高い
        </Label>
        <Label x={PRICE_X + 4} y={BARS_BOT + 16} size={12.5} weight={700} color={C.info}>
          安い
        </Label>
        <VText x={PRICE_TEXT_X} cy={(BARS_TOP + BARS_BOT) / 2} text="容量あたりの料金" size={13} color={C.info} />

        {/* 下の注記 */}
        <Label x={BAR_X} y={NOTE_Y} size={13} weight={700} anchor="start" color={C.info}>
          GB あたりの料金：安い順に sc1 → st1 → gp3 → io2（右の矢印）
        </Label>
        <Label x={BAR_X} y={NOTE_Y + 20} size={12.5} anchor="start" color={C.info}>
          矢印は文字の順に読む。SSD の 2 本はバーの並びと逆で、io2 のほうが高い
        </Label>
        <Label x={BAR_X} y={NOTE_Y + 40} size={12.5} anchor="start" color={C.muted}>
          ※ gp2（前の世代の汎用 SSD）は、容量に比例して IOPS が決まる。
        </Label>
        <Label x={BAR_X} y={NOTE_Y + 58} size={12.5} anchor="start" color={C.muted}>
          　gp3 に移すと、IOPS を容量と別に決められる
        </Label>
      </Svg>
    </div>
  )
}
