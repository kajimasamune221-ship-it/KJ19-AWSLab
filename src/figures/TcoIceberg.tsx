import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 総所有コスト（TCO）の氷山（静的な図）。
 * 水面の上の小さな頭＝見える費用（サーバーの購入代）。水面の下の大きな本体＝見えにくい費用（電力・空調・建物・保守の人手・機器の更新）。
 * 上下の区別は「見える費用」「見えにくい費用」の見出しの文字で示し、色は補助。金額や割合の数字は書かない。
 * 氷は panel（ライトでは白に近い色。ダークでも水より暗くならない）、中のバーは bg で氷と見分ける。
 * 本体は横幅いっぱいに近い角の丸い台形にし、中のバーが 375px でも 1 行に収まるようにする（幅 560・横スクロールなし）
 */

const W = 560
/** 図の上の見出し */
const TITLE_Y = 26
/** 水面の y */
const WL = 166
/** 氷山の頭（水面の上）：頂上の高さ */
const PEAK = 122
/** 氷山の本体（水面の下）：高さと上下の幅 */
const BODY_H = 292
const BODY_TOP_L = 16
const BODY_TOP_R = W - 16
const BODY_BOT_L = 76
const BODY_BOT_R = W - 76
/** 水の下端と、図の下のまとめ */
const WATER_BOTTOM = WL + BODY_H + 16
const SUMMARY_Y = WATER_BOTTOM + 28
const H = SUMMARY_Y + 12

/** バー（頭も本体も同じ幅） */
const BAR_X = 100
const BAR_W = W - 2 * BAR_X
const BAR_H = 38
const BAR_GAP = 10
/** 本体のバーの 1 本目の上端 */
const BODY_BARS_Y = WL + 46

interface Item {
  icon: 'server' | 'bolt' | 'snow' | 'building' | 'person' | 'cycle'
  text: string
}
const HIDDEN: Item[] = [
  { icon: 'bolt', text: '電力（サーバーを動かす電気）' },
  { icon: 'snow', text: '空調（冷やすための電気と設備）' },
  { icon: 'building', text: '建物（場所・床・ラック・防犯）' },
  { icon: 'person', text: '保守の人手（監視・修理・パッチ適用の人件費）' },
  { icon: 'cycle', text: '機器の更新（数年ごとの買い替え）' },
]

/** 氷山の頭（水面の上の多角形）。底辺の両端は、水面の両端の「水面」の文字（x≈8〜36・524〜552）に斜めの辺が刺さらないよう内側に寄せる */
const headPath = (() => {
  const pts: [number, number][] = [
    [56, WL],
    [112, WL - 72],
    [215, WL - 110],
    [280, WL - PEAK],
    [345, WL - 110],
    [448, WL - 72],
    [504, WL],
  ]
  return 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L') + 'Z'
})()

/** 氷山の本体（角の丸い台形）。下の 2 つの角を丸める */
const bodyPath = (() => {
  const r = 18
  const bottom = WL + BODY_H
  // 右の斜め辺の向き（単位ベクトル）
  const len = Math.hypot(BODY_BOT_R - BODY_TOP_R, BODY_H)
  const ux = (BODY_BOT_R - BODY_TOP_R) / len
  const uy = BODY_H / len
  const rx = BODY_BOT_R - ux * r
  const ry = bottom - uy * r
  const lx = BODY_BOT_L + ux * r
  const ly = bottom - uy * r
  return `M${BODY_TOP_L} ${WL}H${BODY_TOP_R}L${rx.toFixed(1)} ${ry.toFixed(1)}Q${BODY_BOT_R} ${bottom} ${BODY_BOT_R - r} ${bottom}H${BODY_BOT_L + r}Q${BODY_BOT_L} ${bottom} ${lx.toFixed(1)} ${ly.toFixed(1)}Z`
})()

/** 水（水面より下）。上の 2 つの角は直角（角を丸めると波線の両端の下に切れ込みが見える）、下の 2 つの角だけ丸める */
const waterPath = (() => {
  const r = 10
  return `M0 ${WL}H${W}V${WATER_BOTTOM - r}Q${W} ${WATER_BOTTOM} ${W - r} ${WATER_BOTTOM}H${r}Q0 ${WATER_BOTTOM} 0 ${WATER_BOTTOM - r}Z`
})()

/** 水面の波線 */
const wavePath = (() => {
  let d = `M0 ${WL}`
  for (let x = 0; x < W; x += 20) d += `q5 -5 10 0 t10 0`
  return d
})()

/** 小さな記号（意味は必ず隣の文字で書く） */
function Icon({ kind, x, y }: { kind: Item['icon']; x: number; y: number }) {
  const s = { stroke: C.fg, strokeWidth: 1.8, fill: 'none' as const, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (kind) {
    case 'server':
      return (
        <g {...s}>
          <rect x={x - 9} y={y - 9} width={18} height={8} rx={1.5} />
          <rect x={x - 9} y={y + 1} width={18} height={8} rx={1.5} />
          <circle cx={x + 5} cy={y - 5} r={1.3} fill={C.ok} stroke="none" />
          <circle cx={x + 5} cy={y + 5} r={1.3} fill={C.ok} stroke="none" />
        </g>
      )
    case 'bolt':
      return <path d={`M${x + 2} ${y - 9} L${x - 5} ${y + 1} H${x} L${x - 2} ${y + 9} L${x + 5} ${y - 1} H${x} Z`} fill={C.amber} stroke={C.amber} strokeWidth={1} strokeLinejoin="round" />
    case 'snow':
      return (
        <g {...s} stroke={C.info}>
          {[0, 60, 120].map((a) => (
            <line key={a} x1={x} y1={y - 9} x2={x} y2={y + 9} transform={`rotate(${a} ${x} ${y})`} />
          ))}
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d={`M${x - 3} ${y - 5} L${x} ${y - 8} L${x + 3} ${y - 5}`} transform={`rotate(${a} ${x} ${y})`} />
          ))}
        </g>
      )
    case 'building':
      return (
        <g {...s}>
          <rect x={x - 8} y={y - 9} width={16} height={18} rx={1.5} />
          {[-4, 2].map((dx) => [-5, 0].map((dy) => <rect key={`${dx}${dy}`} x={x + dx} y={y + dy} width={3} height={3} fill={C.fg} stroke="none" />))}
          <line x1={x - 2} y1={y + 9} x2={x - 2} y2={y + 5} />
          <line x1={x + 2} y1={y + 9} x2={x + 2} y2={y + 5} />
        </g>
      )
    case 'person':
      return (
        <g {...s}>
          <circle cx={x} cy={y - 5} r={4} />
          <path d={`M${x - 8} ${y + 9} q0 -8 8 -8 q8 0 8 8`} />
        </g>
      )
    case 'cycle':
      return (
        <g {...s}>
          <path d={`M${x + 8} ${y - 1} A8 8 0 1 0 ${x + 5.5} ${y + 5.5}`} />
          <path d={`M${x + 8} ${y - 7} V${y - 1} H${x + 2}`} />
        </g>
      )
  }
}

/** 氷山の中の横長のバー */
function Bar({ y, item }: { y: number; item: Item }) {
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={8} fill={C.bg} stroke={C.line} strokeWidth={1.3} />
      <Icon kind={item.icon} x={BAR_X + 20} y={y + BAR_H / 2} />
      <Label x={BAR_X + 38} y={y + BAR_H / 2 + 5} size={13.5} anchor="start" weight={700}>
        {item.text}
      </Label>
    </g>
  )
}

export default function TcoIceberg(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="総所有コスト（TCO）の氷山：水面の上の見える費用はサーバーの購入代だけで、水面の下に電力・空調・建物・保守の人手・機器の更新という見えにくい費用が大きく隠れている図"
        minWidth={0}
      >
        {/* 見出し */}
        <Label x={W / 2} y={TITLE_Y} size={15.5} weight={700}>
          総所有コスト（TCO）＝水面の上＋水面の下のすべて
        </Label>

        {/* 水（水面より下） */}
        <path d={waterPath} fill={C.infoSoft} />

        {/* 氷山の本体（水面の下） */}
        <path d={bodyPath} fill={C.panel} stroke={C.line} strokeWidth={1.8} strokeLinejoin="round" />
        {/* 氷山の頭（水面の上） */}
        <path d={headPath} fill={C.panel} stroke={C.line} strokeWidth={1.8} strokeLinejoin="round" />

        {/* 水面の線 */}
        <path d={wavePath} fill="none" stroke={C.info} strokeWidth={2.2} />
        <Label x={W - 8} y={WL - 7} size={13} anchor="end" weight={700} color={C.info}>
          水面
        </Label>
        <Label x={8} y={WL - 7} size={13} anchor="start" weight={700} color={C.info}>
          水面
        </Label>

        {/* 頭：見える費用 */}
        <Label x={W / 2} y={WL - 60} size={14.5} weight={700}>
          見える費用
        </Label>
        <Bar y={WL - 46} item={{ icon: 'server', text: 'サーバーの購入代（ハードウェア）' }} />

        {/* 本体：見えにくい費用 */}
        <Label x={W / 2} y={WL + 30} size={14.5} weight={700}>
          見えにくい費用（見積りで見落としやすい）
        </Label>
        {HIDDEN.map((item, i) => (
          <Bar key={item.text} y={BODY_BARS_Y + i * (BAR_H + BAR_GAP)} item={item} />
        ))}

        {/* まとめ */}
        <Label x={W / 2} y={SUMMARY_Y} size={14} weight={700}>
          オンプレミスとクラウドは、水面の下まで含めた TCO で比べる
        </Label>
      </Svg>
    </div>
  )
}
