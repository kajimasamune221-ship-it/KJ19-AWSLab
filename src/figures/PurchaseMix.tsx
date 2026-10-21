import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 1 日の負荷の形に合わせた購入オプションの組み合わせ（静的な面グラフ）。
 * 横軸＝1 日の時刻（0〜24 時、3 時間ごとの目盛り）、縦軸＝必要な台数。
 * 負荷：0〜6 時は低く、9 時から上がって 13 時ごろが山、19 時から下がる。1〜5 時には夜間のバッチの四角いかたまりが上に乗る。
 * 下から 3 つの層：① 1 日中ずっと必要な平らな帯＝Savings Plans（またはリザーブドインスタンス。無地）
 * ② 昼の山＝オンデマンド（斜線）③ 夜間のバッチ＝スポットインスタンス（点）。層は色に加えて模様と文字で区別する。
 * 土台の帯の上端に点線「約束の高さ＝いつも使う量に合わせる」と、高くしすぎたときの注記。グラフの下に同じ模様の凡例を縦に 3 行。
 * 割引率・料金の数値は書かない。スマホでも横にスクロールしない幅（560）
 */

const W = 560
/** グラフの左右の端（x）と幅 */
const PX = 48
const PR = 540
const PW = PR - PX
/** グラフの上端・高さ・下端 */
const P_TOP = 60
const PH = 250
const P_BOT = P_TOP + PH

/** 土台（いつも使う量）の高さ（0〜1） */
const BASE = 0.28
/** 昼の山の高さ（土台の上に足す分の最大） */
const HUMP = 0.44
/** 夜間のバッチのかたまり（時刻と高さ） */
const BATCH = { from: 1, to: 5, h: 0.24 }

const x = (t: number) => PX + (t / 24) * PW
const y = (v: number) => P_TOP + PH - v * PH

const smooth = (s: number) => {
  const c = Math.min(1, Math.max(0, s))
  return c * c * (3 - 2 * c)
}
/** 昼の山（0〜1）：9 時から上がり、13 時ごろが頂上、19 時から下がって 23 時に 0 */
const hump = (t: number) => {
  if (t <= 9) return 0
  if (t <= 13) return smooth((t - 9) / 4)
  if (t <= 19) return 1 - 0.12 * smooth((t - 13) / 6)
  if (t <= 23) return 0.88 * (1 - smooth((t - 19) / 4))
  return 0
}
const dayLoad = (t: number) => BASE + HUMP * hump(t)
const inBatch = (t: number) => t >= BATCH.from && t <= BATCH.to
const total = (t: number) => dayLoad(t) + (inBatch(t) ? BATCH.h : 0)

const range = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
const pt = (t: number, v: number) => `${x(t).toFixed(1)} ${y(v).toFixed(1)}`

/** 昼の山（土台の上端と負荷の線にはさまれた部分） */
const HUMP_PATH = 'M' + range(8, 24, 160).map((t) => pt(t, dayLoad(t))).join('L') + `L${pt(24, BASE)}L${pt(8, BASE)}Z`
/** 負荷の線（かたまりの縦の辺も含む） */
const LOAD_LINE =
  `M${pt(0, BASE)}L${pt(BATCH.from, BASE)}L${pt(BATCH.from, BASE + BATCH.h)}L${pt(BATCH.to, BASE + BATCH.h)}L${pt(BATCH.to, BASE)}` +
  'L' +
  range(BATCH.to, 24, 160)
    .map((t) => pt(t, total(t)))
    .join('L')

/** 凡例 */
const LEG_TOP = P_BOT + 58
const LEG_X = 12
const LEG_R = W - 12
const SWATCH_W = 44
const SWATCH_H = 26
const TEXT_X = LEG_X + 12 + SWATCH_W + 12

interface Row {
  no: string
  name: string
  where: string
  lines: string[]
  fill: string
  stroke: string
}
const ROWS: Row[] = [
  {
    no: '①',
    name: 'Savings Plans（またはリザーブドインスタンス）',
    where: '土台の帯',
    lines: ['1 年か 3 年の利用を約束して割引', '（Savings Plans は 1 時間あたりの利用額を約束する）'],
    fill: C.infoSoft,
    stroke: C.info,
  },
  { no: '②', name: 'オンデマンド', where: '昼の山', lines: ['Auto Scaling で増減。約束なし'], fill: 'url(#pm-hatch)', stroke: C.accent },
  {
    no: '③',
    name: 'スポットインスタンス',
    where: '夜間のバッチ',
    lines: ['大きな割引。中断（2 分前に通知）されてもやり直せる処理に'],
    fill: 'url(#pm-dots)',
    stroke: C.amber,
  },
]
const rowH = (r: Row) => 30 + r.lines.length * 18
const ROW_Y = ROWS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? LEG_TOP : ys[i - 1] + rowH(ROWS[i - 1]) + 8], [])
const H = ROW_Y[ROWS.length - 1] + rowH(ROWS[ROWS.length - 1]) + 10

/**
 * 縦書きの文字（1 文字ずつ上から積む）。
 * SVG の writing-mode はブラウザによって効かないことがあるので使わない
 */
function VText({ x: tx, cy, text, size, color }: { x: number; cy: number; text: string; size: number; color: string }) {
  const chars = [...text]
  const top = cy - (chars.length * size) / 2
  return (
    <g fill={color} fontSize={size}>
      {chars.map((ch, i) => (
        <text key={i} x={tx} y={top + (i + 0.5) * size + size * 0.36} textAnchor="middle">
          {ch}
        </text>
      ))}
    </g>
  )
}

/** 層の中の文字ラベル（模様の上でも読めるよう、うすい下地を敷く）。下地の幅は文字の幅（textWidth）＋左右の余白 pad */
function LayerLabel({ cx, cy, lines, pad = 10 }: { cx: number; cy: number; lines: { t: string; size: number; bold?: boolean }[]; pad?: number }) {
  const w = Math.max(...lines.map((l) => textWidth(l.t, l.size, l.bold !== false))) + pad * 2
  const lh = lines.map((l) => l.size + 5)
  const h = lh.reduce((a, b) => a + b, 0) + 6
  let cur = cy - h / 2 + 3
  return (
    <g>
      <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={6} fill={C.bg} fillOpacity={0.82} />
      {lines.map((l, i) => {
        const base = cur + lh[i] / 2 + l.size * 0.36
        cur += lh[i]
        return (
          <Label key={i} x={cx} y={base} size={l.size} weight={l.bold === false ? 400 : 700}>
            {l.t}
          </Label>
        )
      })}
    </g>
  )
}

export default function PurchaseMix(_: FigureProps) {
  const baseY = y(BASE)
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="1 日の負荷の形に合わせた購入オプションの組み合わせ：1 日中ずっと必要な土台の台数は Savings Plans かリザーブドインスタンスで約束して割引、昼の山は Auto Scaling で増減するオンデマンド、夜間のバッチはやり直せる処理なのでスポットインスタンス。約束の高さはいつも使う量に合わせ、高くしすぎると使わなかった分も料金がかかる"
      >
        <defs>
          {/* 斜線＝オンデマンド */}
          <pattern id="pm-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill={C.accentSoft} />
            <line x1="0" y1="0" x2="0" y2="8" stroke={C.accent} strokeWidth="2" />
          </pattern>
          {/* 点＝スポットインスタンス */}
          <pattern id="pm-dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill={C.amberSoft} />
            <circle cx="4" cy="4" r="1.7" fill={C.amber} />
          </pattern>
        </defs>

        <Label x={12} y={22} size={15} weight={700} anchor="start">
          1 日の負荷の形に合わせて、3 つの買い方を組み合わせる
        </Label>
        <Label x={12} y={42} size={12.5} anchor="start" color={C.muted}>
          土台は約束で安く、昼の山は約束なしで柔軟に、やり直せるバッチは余りの容量で安く
        </Label>

        {/* ---------- 層（下から順に） ---------- */}
        {/* ① 土台の帯（無地） */}
        <rect x={PX} y={baseY} width={PW} height={P_BOT - baseY} fill={C.infoSoft} />
        {/* ② 昼の山（斜線） */}
        <path d={HUMP_PATH} fill="url(#pm-hatch)" />
        {/* ③ 夜間のバッチ（点） */}
        <rect x={x(BATCH.from)} y={y(BASE + BATCH.h)} width={x(BATCH.to) - x(BATCH.from)} height={y(BASE) - y(BASE + BATCH.h)} fill="url(#pm-dots)" />
        {/* 負荷の線 */}
        <path d={LOAD_LINE} fill="none" stroke={C.fg} strokeWidth={2} strokeLinejoin="round" />
        {/* 土台の上端の点線＝約束の高さ */}
        <line x1={PX} y1={baseY} x2={PR} y2={baseY} stroke={C.info} strokeWidth={2.2} strokeDasharray="6 4" />

        {/* 層の中の文字 */}
        <LayerLabel
          cx={x(12)}
          cy={(baseY + P_BOT) / 2}
          lines={[
            { t: '① Savings Plans（またはリザーブドインスタンス）', size: 14 },
            { t: '1 日中ずっと必要な台数', size: 12.5, bold: false },
          ]}
        />
        <LayerLabel
          cx={x(15)}
          cy={y(BASE + HUMP * 0.5)}
          lines={[
            { t: '② オンデマンド', size: 14 },
            { t: 'Auto Scaling で増減', size: 12.5, bold: false },
          ]}
        />
        {/* かたまりの幅（約 82）に収まるよう「③ スポット」と短く書く（② の「オンデマンド」と同じ書き方。
            正式な名前「スポットインスタンス」は下の凡例に書く）。下地の幅は文字の幅＋左右 7＝約 78 */}
        <LayerLabel cx={x(3)} cy={y(BASE + BATCH.h / 2)} pad={7} lines={[{ t: '③ スポット', size: 13 }]} />
        <Label x={x(3)} y={y(BASE + BATCH.h) - 8} size={12.5} weight={700}>
          夜間のバッチ
        </Label>

        {/* 約束の高さの注記（グラフの上の空きに置き、矢印で点線を指す） */}
        <Label x={x(0.4)} y={P_TOP + 16} size={13} weight={700} anchor="start" color={C.info}>
          点線＝約束の高さ。いつも使う量に合わせる
        </Label>
        <Label x={x(0.4)} y={P_TOP + 34} size={12.5} anchor="start">
          約束を高くしすぎると、使わなかった分も料金がかかる
        </Label>
        <line x1={x(7)} y1={P_TOP + 42} x2={x(7)} y2={baseY - 3} stroke={C.info} strokeWidth={1.8} markerEnd="url(#arrow-info)" />

        {/* ---------- 軸 ---------- */}
        <line x1={PX} y1={P_BOT} x2={PX} y2={P_TOP - 6} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
        <line x1={PX} y1={P_BOT} x2={PR + 8} y2={P_BOT} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
        <VText x={PX - 22} cy={(P_TOP + P_BOT) / 2} text="必要な台数" size={14} color={C.muted} />
        {range(0, 24, 8).map((t) => (
          <g key={t}>
            <line x1={x(t)} y1={P_BOT} x2={x(t)} y2={P_BOT + 5} stroke={C.line} strokeWidth={1.5} />
            <Label x={x(t)} y={P_BOT + 20} size={12} color={C.muted}>
              {t}時
            </Label>
          </g>
        ))}
        <Label x={PR} y={P_BOT + 38} size={12.5} anchor="end" color={C.muted}>
          1 日の時刻 →
        </Label>

        {/* ---------- 凡例（縦に 3 行） ---------- */}
        {ROWS.map((r, i) => {
          const ry = ROW_Y[i]
          return (
            <g key={r.no}>
              <rect x={LEG_X} y={ry} width={LEG_R - LEG_X} height={rowH(r)} rx={8} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
              <rect x={LEG_X + 12} y={ry + 10} width={SWATCH_W} height={SWATCH_H} rx={4} fill={r.fill} stroke={r.stroke} strokeWidth={1.6} />
              <text x={TEXT_X} y={ry + 23} fontSize={14} fontWeight={700} fill={C.fg}>
                {r.no} {r.name}
                <tspan dx={8} fontSize={12.5} fontWeight={400} fill={C.muted}>
                  ＝{r.where}
                </tspan>
              </text>
              {r.lines.map((t, j) => (
                <Label key={t} x={TEXT_X} y={ry + 43 + j * 18} size={12.5} anchor="start">
                  {t}
                </Label>
              ))}
            </g>
          )
        })}
      </Svg>
    </div>
  )
}
