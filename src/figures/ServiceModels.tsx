import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * クラウドの提供形態（4コマ）。
 * 0 オンプレミス（すべて自分）→ 1 IaaS（例：Amazon EC2。OS から上は自分）
 * → 2 PaaS（例：AWS Elastic Beanstalk。アプリケーションとデータだけ自分）→ 3 SaaS（アプリケーションまで提供。使うだけ）
 *
 * スマホでも横にスクロールせず、文字が小さくなりすぎないよう幅を抑える：
 * 層の名前は左の欄に置かず、各層の積み木の上に横いっぱいの1行で書く（補足〈サーバー・ストレージ・ネットワーク など〉も同じ行に入る）。
 * 積み木のマスには「自分」「提供」の文字を入れ、色だけで区別しない。
 * データ（中身・アクセス権限）は責任共有モデルではどの形態でも利用者に残るので、SaaS でも「自分」にし、最後のコマで注記する
 */

/** 下から上への層（index 0 が一番下）。sub は名前のあとに続ける補足 */
const LAYERS: { name: string; sub?: string }[] = [
  { name: 'データセンター', sub: '（建物・電源など）' },
  { name: 'ハードウェア', sub: '（サーバー・ストレージ・ネットワーク）' },
  { name: '仮想化' },
  { name: 'OS' },
  { name: '実行環境・ミドルウェア' },
  { name: 'アプリケーション' },
  { name: 'データ' },
]
const DATA = LAYERS.length - 1
const HARDWARE = 1

interface Model {
  name: string
  /** 下の注記（1行ずつ） */
  example: string[]
  /** 下から何層が提供されるか（データは常に自分） */
  provided: number
}

const MODELS: Model[] = [
  { name: 'オンプレミス', example: ['自社の', 'サーバー室'], provided: 0 },
  { name: 'IaaS', example: ['例：', 'Amazon EC2'], provided: 3 },
  { name: 'PaaS', example: ['例：', 'AWS Elastic', 'Beanstalk'], provided: 5 },
  { name: 'SaaS', example: ['例：メール、', 'オフィス', 'ソフト'], provided: 6 },
]

const W = 470
const X0 = 12
const COL_W = 106
const COL_GAP = 8
const LEGEND_Y = 24
const HEAD_Y = 46
const HEAD_H = 40
const TOP = HEAD_Y + HEAD_H + 10
/**
 * 1つの層：名前の行（LABEL_H）＋積み木のマス（CELL_H）＋次の層とのすき間（ROW_GAP）。
 * 名前（16）の字の上下と、上の層のマス・下のマスの枠の線のあいだが 6 ほどあく高さにする
 */
const LABEL_H = 26
const CELL_H = 30
const ROW_GAP = 5
/** 名前の行の上端から、名前の文字の基準線まで（字の上下のすき間がほぼ同じになる位置） */
const LABEL_BASE = 16.5
const PITCH = LABEL_H + CELL_H + ROW_GAP
const GRID_BOTTOM = TOP + (LAYERS.length - 1) * PITCH + LABEL_H + CELL_H
const CAPTION_Y = GRID_BOTTOM + 25
const CAPTION_LH = 20
const FRAME_BOTTOM = CAPTION_Y + CAPTION_LH * 2 + 11
const SUMMARY_Y = FRAME_BOTTOM + 28
const NOTE_Y = SUMMARY_Y + 46
const NOTE_LH = 22
const H = NOTE_Y + NOTE_LH + 12

const colX = (i: number) => X0 + i * (COL_W + COL_GAP)
const RIGHT = colX(MODELS.length - 1) + COL_W
/** 下から li 番目の層の、名前の行の上端 */
const rowY = (li: number) => TOP + (LAYERS.length - 1 - li) * PITCH
/** 下から li 番目の層の、積み木のマスの上端 */
const cellY = (li: number) => rowY(li) + LABEL_H
const isProvided = (m: Model, li: number) => li !== DATA && li < m.provided

/** 層の名前の行の右端（広めの見積もり。補足は太字のときの幅で見積もる） */
const labelRight = (li: number) => X0 + 2 + textWidth(LAYERS[li].name, 16, true) + (LAYERS[li].sub ? textWidth(LAYERS[li].sub ?? '', 14, true) : 0)

/**
 * いま説明している列の枠（点線）の輪郭。層の名前の行は列をまたいで横に長いので、
 * 名前が枠の縦の線を横切る行では線を切り、文字に線がかからないようにする。
 * 切る範囲は名前の行の上下（上の層のマスの下から、下のマスの上の手前まで）。線の端と字の上下は 5 ほどあく
 */
function framePath(x0: number, x1: number, y0: number, y1: number, r: number) {
  const gaps = (x: number) =>
    LAYERS.map((_, li) => li)
      .filter((li) => X0 + 2 - 4 < x && labelRight(li) + 4 > x)
      .map((li) => [rowY(li) - 4, rowY(li) + LABEL_H - 1] as const)
      .sort((a, b) => a[0] - b[0])
  let d = `M${x0} ${y0 + r}A${r} ${r} 0 0 1 ${x0 + r} ${y0}H${x1 - r}A${r} ${r} 0 0 1 ${x1} ${y0 + r}`
  for (const [g0, g1] of gaps(x1)) d += `V${g0}M${x1} ${g1}`
  d += `V${y1 - r}A${r} ${r} 0 0 1 ${x1 - r} ${y1}H${x0 + r}A${r} ${r} 0 0 1 ${x0} ${y1 - r}`
  for (const [g0, g1] of gaps(x0).reverse()) d += `V${g1}M${x0} ${g0}`
  d += `V${y0 + r}`
  return d
}

function Column({ model, i, step, k }: { model: Model; i: number; step: number; k: number }) {
  const x = colX(i)
  const revealed = i <= step
  const current = i === step
  return (
    <motion.g initial={false} animate={{ opacity: revealed ? 1 : 0.4 }} transition={{ duration: 0.3 * k }}>
      {/* いま説明している列の枠（うすい塗りと、層の名前の行で切れる点線） */}
      {current && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
          <rect x={x - 4} y={HEAD_Y - 4} width={COL_W + 8} height={FRAME_BOTTOM - (HEAD_Y - 4)} rx={10} fill={C.accent} fillOpacity={0.06} />
          <path d={framePath(x - 4, x + COL_W + 4, HEAD_Y - 4, FRAME_BOTTOM, 10)} fill="none" stroke={C.accent} strokeWidth={2.5} strokeDasharray="7 4" />
        </motion.g>
      )}

      {/* 見出し */}
      <rect x={x} y={HEAD_Y} width={COL_W} height={HEAD_H} rx={8} fill={current ? C.accentSoft : C.panel} stroke={current ? C.accent : C.line} strokeWidth={current ? 2.5 : 1.5} />
      {/* 5 字以上（オンプレミス）は、見出しの枠の左右に 8 ほどあく大きさ（15）にする */}
      <Label x={x + COL_W / 2} y={HEAD_Y + HEAD_H / 2 + 6} size={model.name.length > 4 ? 15 : 18} weight={700}>
        {model.name}
      </Label>

      {/* 積み木 */}
      {LAYERS.map((_, li) => {
        const y = cellY(li)
        const provided = isProvided(model, li)
        return (
          <g key={li}>
            <rect x={x} y={y} width={COL_W} height={CELL_H} rx={6} fill={C.panel} stroke={C.line} strokeWidth={1.2} strokeDasharray={revealed ? undefined : '4 4'} />
            {revealed && (
              <motion.g
                initial={{ opacity: current ? 0 : 1 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 * k, delay: current ? li * 0.08 * k : 0 }}
              >
                <rect
                  x={x}
                  y={y}
                  width={COL_W}
                  height={CELL_H}
                  rx={6}
                  fill={provided ? C.panel : C.amberSoft}
                  stroke={provided ? C.line : C.amber}
                  strokeWidth={provided ? 1.2 : 2}
                />
                <Label x={x + COL_W / 2} y={y + CELL_H / 2 + 5.5} size={16} weight={provided ? 400 : 700} color={provided ? C.muted : C.fg}>
                  {provided ? '提供' : '自分'}
                </Label>
              </motion.g>
            )}
          </g>
        )
      })}

      {/* 例 */}
      {revealed &&
        model.example.map((line, j) => (
          <Label key={j} x={x + COL_W / 2} y={CAPTION_Y + j * CAPTION_LH} size={16} color={current ? C.fg : C.muted} weight={current ? 700 : 400}>
            {line}
          </Label>
        ))}
    </motion.g>
  )
}

export default function ServiceModels({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const last = step === MODELS.length - 1
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg w={W} h={H} title="オンプレミス・IaaS・PaaS・SaaS で、自分が管理する層と提供される層を比べる積み木の図" minWidth={0}>
        {/* 凡例 */}
        <rect x={X0} y={LEGEND_Y - 13} width={30} height={18} rx={4} fill={C.amberSoft} stroke={C.amber} strokeWidth={2} />
        <Label x={X0 + 38} y={LEGEND_Y + 1} size={15} anchor="start">
          自分が管理
        </Label>
        <rect x={146} y={LEGEND_Y - 13} width={30} height={18} rx={4} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
        <Label x={184} y={LEGEND_Y + 1} size={15} anchor="start">
          提供される（クラウド事業者が管理）
        </Label>

        {MODELS.map((m, i) => (
          <Column key={m.name} model={m} i={i} step={step} k={k} />
        ))}

        {/* 層の名前（各層の積み木の上に1行。列の枠の点線はこの行で切ってある。念のため背景色のふちも付ける） */}
        {LAYERS.map((layer, li) => {
          const strong = li === HARDWARE && step === 1
          return (
            <text
              key={li}
              x={X0 + 2}
              y={rowY(li) + LABEL_BASE}
              fontSize={16}
              fill={C.fg}
              stroke={C.bg}
              strokeWidth={5}
              strokeLinejoin="round"
              paintOrder="stroke"
            >
              <tspan fontWeight={700}>{layer.name}</tspan>
              {layer.sub && (
                <tspan fontSize={14} fill={strong ? C.fg : C.muted} fontWeight={strong ? 700 : 400}>
                  {layer.sub}
                </tspan>
              )}
            </text>
          )
        })}

        {/* まとめ：矢印は最初から薄く出し、最後のコマで濃くする */}
        <motion.g initial={false} animate={{ opacity: last ? 1 : 0.28 }} transition={{ duration: 0.4 * k, delay: last ? 0.7 * k : 0 }}>
          <Label x={(X0 + RIGHT) / 2} y={SUMMARY_Y} size={16} weight={700} color={C.info}>
            右ほど、提供される範囲が広い
          </Label>
          <line x1={X0} y1={SUMMARY_Y + 14} x2={RIGHT} y2={SUMMARY_Y + 14} stroke={C.info} strokeWidth={2.5} markerEnd="url(#arrow-info)" />
        </motion.g>
        <motion.g initial={false} animate={{ opacity: last ? 1 : 0 }} transition={{ duration: 0.4 * k, delay: last ? 0.9 * k : 0 }}>
          <Label x={(X0 + RIGHT) / 2} y={NOTE_Y} size={16} weight={700}>
            ※ データ（中身やアクセス権限）は、
          </Label>
          <Label x={(X0 + RIGHT) / 2} y={NOTE_Y + NOTE_LH} size={16} weight={700}>
            どの形態でも自分が管理する
          </Label>
        </motion.g>
      </Svg>
    </div>
  )
}
