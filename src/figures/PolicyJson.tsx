import { C, Label, Svg, type FigureProps } from './kit'

/**
 * IAM ポリシーの JSON の読み方（静的な図）。
 * 上：ポリシーの JSON を等幅の文字で 1 項目 1 行で書く（インデント 2 文字）。Version・Effect・Action・Resource・Condition の行には
 *     左端に番号の丸（①〜⑤）と色の帯を付け、キーの文字を太字にする。
 * 下：同じ番号の横長のバーを 5 本積んで 1 項目ずつ読み方を説明し、いちばん下にポリシー全体を 1 文に訳したバーと注記 2 つ。
 * JSON の行と説明のバーは色だけでなく番号で結ぶ。
 * いちばん長い Resource の行（52 文字）が、等幅フォントの文字幅 0.62em でも枠に収まる文字の大きさ（14）にする。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const X0 = 16
const BOX_W = W - X0 * 2
const X1 = X0 + BOX_W

// ---------------- JSON の枠 ----------------
const HEAD_Y = 20
const JSON_Y = 30
const CODE_SIZE = 14
const CODE_LH = 22
const CODE_PAD = 12
/** 番号の丸の中心 x（左の余白）と、色の帯・文字の左端 */
const NUM_CX = X0 + 22
const BAND_X = X0 + 40
const CODE_X = BAND_X + 6

interface CodeLine {
  indent: number
  key?: string
  rest: string
  /** 番号（1〜5）。付く行には番号の丸と色の帯 */
  num?: number
}

const CODE: CodeLine[] = [
  { indent: 0, rest: '{' },
  { indent: 2, key: '"Version"', rest: ': "2012-10-17",', num: 1 },
  { indent: 2, key: '"Statement"', rest: ': [' },
  { indent: 4, rest: '{' },
  { indent: 6, key: '"Effect"', rest: ': "Allow",', num: 2 },
  { indent: 6, key: '"Action"', rest: ': "s3:GetObject",', num: 3 },
  { indent: 6, key: '"Resource"', rest: ': "arn:aws:s3:::example-reports/*",', num: 4 },
  { indent: 6, key: '"Condition"', rest: ': {', num: 5 },
  { indent: 8, key: '"IpAddress"', rest: ': {' },
  { indent: 10, key: '"aws:SourceIp"', rest: ': "203.0.113.0/24"' },
  { indent: 8, rest: '}' },
  { indent: 6, rest: '}' },
  { indent: 4, rest: '}' },
  { indent: 2, rest: ']' },
  { indent: 0, rest: '}' },
]
const JSON_H = CODE_PAD * 2 + CODE.length * CODE_LH
const JSON_BOTTOM = JSON_Y + JSON_H

/** 番号ごとの色（①〜⑤） */
const TONES: Tone[] = ['accent', 'ok', 'info', 'amber', 'warn']

// ---------------- 説明のバー ----------------
interface Item {
  title: string
  desc: string[]
}

const ITEMS: Item[] = [
  { title: 'Version＝ポリシーの文法の版', desc: ['いまの版は "2012-10-17"（作った日ではない）'] },
  { title: 'Effect＝許可（Allow）か拒否（Deny）か', desc: [] },
  { title: 'Action＝どの操作か', desc: ['「サービス名:操作名」で書く（s3:GetObject＝オブジェクトを読む）'] },
  { title: 'Resource＝どのリソースか', desc: ['ARN で書く。末尾の /* は「このバケットの中のすべてのオブジェクト」'] },
  { title: 'Condition＝どんな条件のときか', desc: ['この例：送信元の IP アドレスが 203.0.113.0/24 のとき', '（203.0.113.0/24＝社内のネットワークの範囲）'] },
]
const BAR_GAP = 8
const BAR_TEXT_X = X0 + 42
const DESC_LH = 18
const barH = (it: Item) => 12 + 16 + it.desc.length * DESC_LH + 10
const BARS_Y = JSON_BOTTOM + 14
const barY = (i: number) => BARS_Y + ITEMS.slice(0, i).reduce((a, it) => a + barH(it) + BAR_GAP, 0)
const BARS_BOTTOM = barY(ITEMS.length) - BAR_GAP

// ---------------- 全体の訳と注記 ----------------
const SUM = { y: BARS_BOTTOM + 14, h: 82 }
const NOTE_Y0 = SUM.y + SUM.h + 22
const NOTE_LH = 17
const NOTES = [
  '※ Principal（だれが）はここに書かない：ユーザー・グループ・ロールに付けると、',
  '　 付けた相手が主体になる（バケットポリシーなど、リソースに付けるポリシーでは書く）',
  '※ 書いていない操作は許可されない（デフォルトは拒否）',
]
const H = NOTE_Y0 + (NOTES.length - 1) * NOTE_LH + 10

/** 番号の丸 */
function NumCircle({ cx, cy, n }: { cx: number; cy: number; n: number }) {
  const tone = TONES[n - 1]
  return (
    <g>
      <circle cx={cx} cy={cy} r={11} fill={C[tone]} />
      <Label x={cx} y={cy + 4.5} size={13} weight={700} color={C.bg}>
        {n}
      </Label>
    </g>
  )
}

export default function PolicyJson(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="IAM ポリシーの JSON の読み方：Version・Effect・Action・Resource・Condition の 5 つの項目に番号を付け、下の同じ番号のバーで意味を説明する図。例は、社内の IP アドレスから来たときだけ example-reports バケットのオブジェクトの読み取りを許可するポリシー"
        minWidth={0}
      >
        <Label x={X0} y={HEAD_Y} size={14} anchor="start" weight={700}>
          ポリシーの例（JSON の文書）
        </Label>

        {/* ---------- JSON ---------- */}
        <rect x={X0} y={JSON_Y} width={BOX_W} height={JSON_H} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
        {CODE.map((l, i) => {
          const top = JSON_Y + CODE_PAD + i * CODE_LH
          const base = top + 16
          const tone = l.num ? TONES[l.num - 1] : undefined
          return (
            <g key={i}>
              {tone && <rect x={BAND_X} y={top} width={X1 - 8 - BAND_X} height={CODE_LH} rx={5} fill={C[`${tone}Soft` as const]} />}
              {l.num && <NumCircle cx={NUM_CX} cy={top + CODE_LH / 2} n={l.num} />}
              <text x={CODE_X} y={base} fontSize={CODE_SIZE} fill={C.fg} style={{ fontFamily: 'var(--font-mono)', whiteSpace: 'pre' }}>
                <tspan>{' '.repeat(l.indent)}</tspan>
                {l.key && (
                  <tspan fontWeight={700} fill={tone ? C[tone] : C.fg}>
                    {l.key}
                  </tspan>
                )}
                <tspan>{l.rest}</tspan>
              </text>
            </g>
          )
        })}

        {/* ---------- 読み方のバー ---------- */}
        {ITEMS.map((it, i) => {
          const y = barY(i)
          const h = barH(it)
          const tone = TONES[i]
          return (
            <g key={it.title}>
              <rect x={X0} y={y} width={BOX_W} height={h} rx={10} fill={C.panel} stroke={C[tone]} strokeWidth={1.8} />
              <NumCircle cx={NUM_CX} cy={y + 12 + 7} n={i + 1} />
              <Label x={BAR_TEXT_X} y={y + 12 + 12} size={14} anchor="start" weight={700}>
                {it.title}
              </Label>
              {it.desc.map((d, j) => (
                <Label key={j} x={BAR_TEXT_X} y={y + 12 + 16 + (j + 1) * DESC_LH - 3} size={13} anchor="start">
                  {d}
                </Label>
              ))}
            </g>
          )
        })}

        {/* ---------- 全体を 1 文で ---------- */}
        <rect x={X0} y={SUM.y} width={BOX_W} height={SUM.h} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
        <Label x={X0 + 14} y={SUM.y + 22} size={13} anchor="start" weight={700} color={C.accent}>
          ポリシー全体を 1 文で言うと
        </Label>
        <Label x={X0 + 14} y={SUM.y + 46} size={14} anchor="start" weight={700}>
          社内の IP アドレスから来たときだけ、
        </Label>
        <Label x={X0 + 14} y={SUM.y + 68} size={14} anchor="start" weight={700}>
          example-reports バケットのオブジェクトの読み取りを許可する
        </Label>

        {/* ---------- 注記 ---------- */}
        {NOTES.map((n, i) => (
          <Label key={i} x={X0} y={NOTE_Y0 + i * NOTE_LH} size={12} anchor="start" color={C.fg}>
            {n}
          </Label>
        ))}
      </Svg>
    </div>
  )
}
