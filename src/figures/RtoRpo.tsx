import { C, Label, Svg, type FigureProps } from './kit'

/**
 * RTO と RPO（静的な図）。
 * 時間軸を左から右へ：「最後のバックアップ」→「障害の発生」→「復旧（再開）」。例の時刻（9:00・10:00・14:00）を添える。
 * 最後のバックアップから障害までの幅を RPO（失うデータの量）、障害から復旧までの幅を RTO（止まっている時間）として、
 * 帯の中の文字と、両向きの矢印＋大きな「RPO」「RTO」の文字で示す。
 * その下に RPO・RTO の説明の箱を縦に 2 つ積み（日本語名・英語名・意味・例）、最後に覚え方と「ゼロに近づけるほど費用がかかる」。
 * RPO は amber、RTO は warn の色を補助に使うが、区別は必ず文字で書く
 */
const W = 560
const L = 20 // 時間軸の左端
const R = 552 // 時間軸の右端（矢印の先）
const XB = 120 // 最後のバックアップ
const XF = 300 // 障害の発生
const XR = 470 // 復旧
const XD = 536 // 再開の帯の右端

const LABEL_Y = 58
const TIME_Y = 78
const ICON_CY = 106
const BAND_Y = 136
const BAND_H = 26
const BAND_CY = BAND_Y + BAND_H / 2
const BRACKET_Y = 180
const BIG_Y = 206
const SUB_Y = 225
const EX_Y = 243

const CARD_X = 12
const CARD_W = W - 24
const CARD_H = 84
const CARD1_Y = 258
const CARD2_Y = CARD1_Y + CARD_H + 10
const FOOT_Y = CARD2_Y + CARD_H + 26
const H = FOOT_Y + 50

/** 最後のバックアップの印（小さな円柱） */
function BackupIcon({ x, y }: { x: number; y: number }) {
  const w = 26
  const h = 24
  const ry = 4
  const x0 = x - w / 2
  const y0 = y - h / 2
  return (
    <g fill={C.infoSoft} stroke={C.info} strokeWidth={2}>
      <path d={`M${x0} ${y0 + ry}a${w / 2} ${ry} 0 0 1 ${w} 0v${h - ry * 2}a${w / 2} ${ry} 0 0 1 ${-w} 0z`} />
      <path d={`M${x0} ${y0 + ry}a${w / 2} ${ry} 0 0 0 ${w} 0`} fill="none" />
      <path d={`M${x0} ${y0 + h / 2}a${w / 2} ${ry} 0 0 0 ${w} 0`} fill="none" strokeWidth={1.4} />
    </g>
  )
}

/** 障害の印（稲妻） */
function FailIcon({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={15} fill={C.warnSoft} stroke={C.warn} strokeWidth={2} />
      <path d={`M${x + 2} ${y - 10}l-8 12h6l-3 9l9-13h-6z`} fill={C.warn} stroke={C.warn} strokeWidth={1} strokeLinejoin="round" />
    </g>
  )
}

/** 復旧の印（丸にチェック） */
function OkIcon({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={15} fill={C.okSoft} stroke={C.ok} strokeWidth={2} />
      <path d={`M${x - 7} ${y}l5 5l9-10`} fill="none" stroke={C.ok} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

/** 時点の見出し・例の時刻・印・帯までの縦線 */
function Point({ x, label, time, icon }: { x: number; label: string; time: string; icon: 'backup' | 'fail' | 'ok' }) {
  return (
    <g>
      <Label x={x} y={LABEL_Y} size={14} weight={700}>
        {label}
      </Label>
      <Label x={x} y={TIME_Y} size={13} color={C.muted}>
        {time}
      </Label>
      {icon === 'backup' ? <BackupIcon x={x} y={ICON_CY} /> : icon === 'fail' ? <FailIcon x={x} y={ICON_CY} /> : <OkIcon x={x} y={ICON_CY} />}
      <line x1={x} y1={ICON_CY + 16} x2={x} y2={BAND_Y + BAND_H + 6} stroke={C.fg} strokeWidth={2} />
    </g>
  )
}

/** 両向きの矢印（幅を示す） */
function Span({ x1, x2, color, marker }: { x1: number; x2: number; color: string; marker: string }) {
  return (
    <g>
      <line x1={x1 + 3} y1={BRACKET_Y} x2={x2 - 3} y2={BRACKET_Y} stroke={color} strokeWidth={2.5} markerStart={`url(#${marker})`} markerEnd={`url(#${marker})`} />
      <line x1={x1} y1={BRACKET_Y - 9} x2={x1} y2={BRACKET_Y + 9} stroke={color} strokeWidth={2} />
      <line x1={x2} y1={BRACKET_Y - 9} x2={x2} y2={BRACKET_Y + 9} stroke={color} strokeWidth={2} />
    </g>
  )
}

/** 説明の箱 */
function Card({ y, tone, toneSoft, head, en, meaning, example }: { y: number; tone: string; toneSoft: string; head: string; en: string; meaning: string; example: string }) {
  return (
    <g>
      <rect x={CARD_X} y={y} width={CARD_W} height={CARD_H} rx={10} fill={C.panel} stroke={tone} strokeWidth={2} />
      <rect x={CARD_X} y={y} width={8} height={CARD_H} rx={4} fill={tone} />
      <text x={CARD_X + 20} y={y + 24} fontSize={15} fontWeight={700} fill={C.fg}>
        {head}
        <tspan dx={6} fontSize={13} fontWeight={400} fill={C.muted}>
          {en}
        </tspan>
      </text>
      <Label x={CARD_X + 20} y={y + 48} size={14} anchor="start" weight={700} color={C.fg}>
        {meaning}
      </Label>
      <rect x={CARD_X + 20} y={y + 57} width={30} height={18} rx={4} fill={toneSoft} stroke={tone} strokeWidth={1} />
      <Label x={CARD_X + 35} y={y + 70.5} size={12} weight={700}>
        例
      </Label>
      <Label x={CARD_X + 58} y={y + 71} size={13} anchor="start">
        {example}
      </Label>
    </g>
  )
}

export default function RtoRpo(_props: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="RPO と RTO の時間軸：最後のバックアップから障害の発生までの幅が RPO（どこまでさかのぼってデータを失ってよいか＝失うデータの量）、障害の発生から復旧までの幅が RTO（どれだけの時間止まってよいか）"
      >
        <Label x={12} y={24} size={15} weight={700} anchor="start">
          RPO と RTO：障害の「前」と「後」の 2 つの幅
        </Label>

        {/* ---------- 時間軸 ---------- */}
        <line x1={L} y1={BAND_CY} x2={R} y2={BAND_CY} stroke={C.line} strokeWidth={2.5} markerEnd="url(#arrow)" />
        <Label x={R} y={BRACKET_Y + 4} size={13} anchor="end" color={C.muted}>
          時間
        </Label>
        <Label x={(L + XB) / 2} y={BRACKET_Y + 4} size={13} color={C.muted}>
          ふだんの運用
        </Label>

        {/* 最後のバックアップ → 障害：失うデータ */}
        <rect x={XB} y={BAND_Y} width={XF - XB} height={BAND_H} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.6} />
        <Label x={(XB + XF) / 2} y={BAND_CY + 5} size={13} weight={700}>
          この間のデータは失う
        </Label>
        {/* 障害 → 復旧：止まっている */}
        <defs>
          {/* RPO の矢印の先（kit には amber の矢印が無いので、この図の中で定める） */}
          <marker id="rtorpo-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.amber} />
          </marker>
          <pattern id="rtorpo-stop" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill={C.warnSoft} />
            <line x1="0" y1="0" x2="0" y2="8" stroke={C.warn} strokeWidth="2" strokeOpacity="0.35" />
          </pattern>
        </defs>
        <rect x={XF} y={BAND_Y} width={XR - XF} height={BAND_H} fill="url(#rtorpo-stop)" stroke={C.warn} strokeWidth={1.6} />
        <rect x={(XF + XR) / 2 - 52} y={BAND_CY - 10} width={104} height={20} rx={4} fill={C.bg} fillOpacity={0.9} />
        <Label x={(XF + XR) / 2} y={BAND_CY + 5} size={13} weight={700}>
          止まっている
        </Label>
        {/* 復旧のあと：再開 */}
        <rect x={XR} y={BAND_Y} width={XD - XR} height={BAND_H} fill={C.okSoft} stroke={C.ok} strokeWidth={1.6} />
        <Label x={(XR + XD) / 2} y={BAND_CY + 5} size={13} weight={700}>
          再開
        </Label>

        <Point x={XB} label="最後のバックアップ" time="例 9:00" icon="backup" />
        <Point x={XF} label="障害の発生" time="例 10:00" icon="fail" />
        <Point x={XR} label="復旧（再開）" time="例 14:00" icon="ok" />

        {/* ---------- 幅：RPO と RTO ---------- */}
        <Span x1={XB} x2={XF} color={C.amber} marker="rtorpo-arrow-amber" />
        <Label x={(XB + XF) / 2} y={BIG_Y} size={20} weight={700}>
          RPO
        </Label>
        <Label x={(XB + XF) / 2} y={SUB_Y} size={13} weight={700}>
          失うデータの量
        </Label>
        <Label x={(XB + XF) / 2} y={EX_Y} size={13} color={C.muted}>
          例では 1 時間分
        </Label>

        <Span x1={XF} x2={XR} color={C.warn} marker="arrow-warn" />
        <Label x={(XF + XR) / 2} y={BIG_Y} size={20} weight={700}>
          RTO
        </Label>
        <Label x={(XF + XR) / 2} y={SUB_Y} size={13} weight={700}>
          止まっている時間
        </Label>
        <Label x={(XF + XR) / 2} y={EX_Y} size={13} color={C.muted}>
          例では 4 時間
        </Label>

        {/* ---------- 説明の箱 ---------- */}
        <Card
          y={CARD1_Y}
          tone={C.amber}
          toneSoft={C.amberSoft}
          head="RPO＝目標復旧時点"
          en="Recovery Point Objective"
          meaning="どこまでさかのぼってデータを失ってよいか（失うデータの量）"
          example="RPO 1 時間 → 少なくとも 1 時間ごとにバックアップ・複製をとる"
        />
        <Card
          y={CARD2_Y}
          tone={C.warn}
          toneSoft={C.warnSoft}
          head="RTO＝目標復旧時間"
          en="Recovery Time Objective"
          meaning="障害が起きてから、どれだけの時間止まっていてよいか"
          example="RTO 4 時間 → 障害から 4 時間以内に再開できる仕組みを用意する"
        />

        {/* ---------- 覚え方とまとめ ---------- */}
        <text x={12} y={FOOT_Y} fontSize={13} fill={C.fg}>
          <tspan fontWeight={700}>覚え方：</tspan>RPO の P は Point（時点）、RTO の T は Time（時間）
        </text>
        <Label x={12} y={FOOT_Y + 22} size={13} anchor="start" color={C.muted}>
          どちらもゼロに近づけるほど費用がかかる → 求められる値に合う災害対策の戦略を選ぶ
        </Label>
      </Svg>
    </div>
  )
}
