import { C, Label, Svg, type FigureProps } from './kit'

/**
 * AWS Well-Architected フレームワークの6つの柱（静的な図）。
 * 屋根＝ワークロード、それを6本の柱が支える。柱の名前は柱の中に縦書き、各柱の下に一言（横書き・1行5字まで）。
 * 柱は横に6本並べるしかないので、スマホでも読めるよう幅を抑え、文字は大きめにして横スクロールなしで見せる。
 * 一言は試験で「目的から柱を選ぶ」ときの手がかりにする（パフォーマンス効率＝速く、コスト最適化＝むだな費用、持続可能性＝環境）。
 * 縦書きは SVG の writing-mode に頼らず、1文字ずつ積む（iOS Safari・Firefox でも同じに見えるように）
 */

interface Pillar {
  name: string
  /** 柱の下の一言（1行ずつ） */
  note: string[]
}

const PILLARS: Pillar[] = [
  { name: '運用上の優秀性', note: ['運用を', '自動化し', '改善する'] },
  { name: 'セキュリティ', note: ['データと', 'システムを', '守る'] },
  { name: '信頼性', note: ['障害から', '自動で', '回復する'] },
  { name: 'パフォーマンス効率', note: ['速く', '効率よく', '動かす'] },
  { name: 'コスト最適化', note: ['むだな', '費用を', 'なくす'] },
  { name: '持続可能性', note: ['環境への', '影響を', '減らす'] },
]

const W = 560
const LEFT = 10
const RIGHT = W - 10
const PITCH = (RIGHT - LEFT) / PILLARS.length
const cx = (i: number) => LEFT + PITCH / 2 + i * PITCH

/** 屋根（三角） */
const ROOF_TOP = 8
const ROOF_BOTTOM = 106
/** 梁（屋根の下の横木） */
const BEAM_BOTTOM = ROOF_BOTTOM + 36
/** 柱の頭・柱・柱の足 */
const CAP_H = 10
const CAP_W = 72
const SHAFT_W = 54
const SHAFT_TOP = BEAM_BOTTOM + CAP_H
const SHAFT_BOTTOM = SHAFT_TOP + 176
const FOOT_BOTTOM = SHAFT_BOTTOM + CAP_H
/** 土台（2段） */
const STEP1_BOTTOM = FOOT_BOTTOM + 14
const STEP2_BOTTOM = STEP1_BOTTOM + 14
/** 柱の下の一言 */
const NOTE_Y = STEP2_BOTTOM + 30
const NOTE_LH = 21
const H = NOTE_Y + NOTE_LH * 2 + 14

/** 縦書きで向きや位置が変わる文字：長音は90度回し、小さい仮名は右上に寄せる */
const SMALL_KANA = new Set([...'ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ'])

/** 縦書きの文字（1文字ずつ上から積む）。cy は文字の列のまん中 */
function VText({ x, cy, text, size }: { x: number; cy: number; text: string; size: number }) {
  const chars = [...text]
  const top = cy - (chars.length * size) / 2
  return (
    <g fill={C.fg} fontSize={size} fontWeight={700}>
      {chars.map((ch, i) => {
        const mid = top + (i + 0.5) * size
        const base = mid + size * 0.36
        if (ch === 'ー')
          return (
            <text key={i} x={x} y={base} textAnchor="middle" transform={`rotate(90 ${x} ${mid})`}>
              {ch}
            </text>
          )
        const small = SMALL_KANA.has(ch)
        return (
          <text key={i} x={x + (small ? size * 0.12 : 0)} y={base - (small ? size * 0.05 : 0)} textAnchor="middle">
            {ch}
          </text>
        )
      })}
    </g>
  )
}

export default function WellArchitected(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="AWS Well-Architected フレームワークの6つの柱（運用上の優秀性・セキュリティ・信頼性・パフォーマンス効率・コスト最適化・持続可能性）が、屋根のワークロードを支える図"
        minWidth={0}
      >
        {/* 屋根：ワークロード */}
        <path
          d={`M${W / 2} ${ROOF_TOP} L${RIGHT} ${ROOF_BOTTOM} L${LEFT} ${ROOF_BOTTOM} Z`}
          fill={C.infoSoft}
          stroke={C.info}
          strokeWidth={2.5}
          strokeLinejoin="round"
        />
        <Label x={W / 2} y={ROOF_TOP + 60} size={22} weight={700}>
          ワークロード
        </Label>
        <Label x={W / 2} y={ROOF_TOP + 88} size={18}>
          アプリと、それを動かすしくみ全体
        </Label>

        {/* 梁：フレームワークの名前 */}
        <rect x={LEFT} y={ROOF_BOTTOM} width={RIGHT - LEFT} height={BEAM_BOTTOM - ROOF_BOTTOM} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
        <Label x={W / 2} y={ROOF_BOTTOM + 24} size={16} weight={700}>
          AWS Well-Architected フレームワーク：6つの柱
        </Label>

        {/* 6本の柱 */}
        {PILLARS.map((p, i) => {
          const x = cx(i)
          return (
            <g key={p.name}>
              <rect x={x - CAP_W / 2} y={BEAM_BOTTOM} width={CAP_W} height={CAP_H} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} />
              <rect x={x - SHAFT_W / 2} y={SHAFT_TOP} width={SHAFT_W} height={SHAFT_BOTTOM - SHAFT_TOP} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
              <rect x={x - CAP_W / 2} y={SHAFT_BOTTOM} width={CAP_W} height={CAP_H} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} />
              {/* 柱の名前（縦書き） */}
              <VText x={x} cy={(SHAFT_TOP + SHAFT_BOTTOM) / 2} text={p.name} size={18} />
              {/* 柱の下の一言 */}
              {p.note.map((line, j) => (
                <Label key={j} x={x} y={NOTE_Y + j * NOTE_LH} size={16}>
                  {line}
                </Label>
              ))}
            </g>
          )
        })}

        {/* 土台 */}
        <rect x={LEFT + 6} y={FOOT_BOTTOM} width={RIGHT - LEFT - 12} height={STEP1_BOTTOM - FOOT_BOTTOM} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
        <rect x={LEFT - 4} y={STEP1_BOTTOM} width={RIGHT - LEFT + 8} height={STEP2_BOTTOM - STEP1_BOTTOM} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      </Svg>
    </div>
  )
}
