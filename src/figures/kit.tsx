/**
 * 図解用の小さな SVG 部品。配色は index.css の --fig-* 変数（ダークモード対応）。
 * 色だけで意味を伝えないよう、部品には必ず文字ラベルを付ける。
 */
import { motion } from 'framer-motion'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

/**
 * 文字の幅の見積もり（SVG の座標で）。並べる位置を決めるときに使う。
 * 実機の日本語フォント（Mac・iPhone のヒラギノ、Android の Noto Sans CJK、Windows の游ゴシック・メイリオ）は、
 * かな・漢字・全角の記号（（）：＝・「」など）を 1 文字＝文字の大きさ（1em）で描く。英字・数字は 0.55〜0.7em。
 * 開発環境の IPA P ゴシックはかなや記号を詰めて描くので、画面で見て余裕があっても実機ではあふれることがある。
 * ここでは広めに見積もる（太字は英数字を 6% 広く）。隣の部品とのすき間は、この見積もりに加えて 8 以上あける
 */
export function textWidth(text: string, size: number, bold = false): number {
  let em = 0
  for (const ch of text) {
    const c = ch.codePointAt(0) ?? 0
    if (c >= 0x2e80 || (c >= 0x2010 && c <= 0x2027) || (c >= 0x2190 && c <= 0x23ff) || (c >= 0x25a0 && c <= 0x27bf)) em += 1
    else if (ch === ' ') em += 0.3
    else if ('.,:;\'|!ijl()[]'.includes(ch)) em += 0.32
    else if (/[A-Z]/.test(ch)) em += 0.7 * (bold ? 1.06 : 1)
    else if (/[0-9]/.test(ch)) em += 0.6 * (bold ? 1.06 : 1)
    else em += 0.6 * (bold ? 1.06 : 1)
  }
  return em * size
}

export interface FigureProps {
  /** StepPlayer の現在のコマ（0始まり）。対話型ツールでは使わない */
  step: number
}

export const C = {
  fg: 'var(--fig-fg)',
  muted: 'var(--fig-muted)',
  bg: 'var(--fig-bg)',
  panel: 'var(--fig-panel)',
  line: 'var(--fig-line)',
  accent: 'var(--fig-accent)',
  accentSoft: 'var(--fig-accent-soft)',
  warn: 'var(--fig-warn)',
  warnSoft: 'var(--fig-warn-soft)',
  info: 'var(--fig-info)',
  infoSoft: 'var(--fig-info-soft)',
  ok: 'var(--fig-ok)',
  okSoft: 'var(--fig-ok-soft)',
  amber: 'var(--fig-amber)',
  amberSoft: 'var(--fig-amber-soft)',
} as const

/**
 * 図全体の枠。viewBox の幅に合わせて横幅いっぱいに伸縮する。
 * スマホでは文字が小さくなりすぎないよう、最小幅（既定 560px）を保って図の中だけ横にスクロールさせる
 * PC（lg 以上）では画面の高さに収めるが、縦長の図が小さくなりすぎないよう、元の大きさの 1.1 倍の高さまでは縮めない
 * （そのぶん縦にスクロールする）。アニメは StepPlayer が画面に収める決まりで上書きする（コマ送りのボタンが見えるように）
 */
export function Svg({ w, h, title, children, minWidth = 560 }: { w: number; h: number; title: string; children: ReactNode; minWidth?: number }) {
  return (
    <div>
      <div className="overflow-x-auto overscroll-x-contain">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={title}
        className="block h-auto w-full select-none lg:max-h-[max(calc(100dvh-15rem),var(--fig-floor-h))]"
        style={{ color: C.fg, minWidth: Math.min(minWidth, w), ['--fig-floor-h' as string]: `${Math.round(h * 1.1)}px` }}
      >
        <title>{title}</title>
        <defs>
          {/* 矢印の先は線の太さに比例させず一定の大きさにする（強調で線を太くしても、先が大きくなって文字に重ならないように） */}
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.line} />
          </marker>
          <marker id="arrow-accent" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.accent} />
          </marker>
          <marker id="arrow-warn" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.warn} />
          </marker>
          <marker id="arrow-info" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.info} />
          </marker>
          <marker id="arrow-ok" viewBox="0 0 10 10" refX="9" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={C.ok} />
          </marker>
        </defs>
        {children}
      </svg>
      </div>
      <p className="mt-1 text-center text-[11px] text-slate-500 dark:text-slate-400 sm:hidden" aria-hidden>
        ← 図は横にスクロールできます →
      </p>
    </div>
  )
}

/** ラベル付きの箱（機器・サーバなど）。active で強調する */
export function Box({
  x,
  y,
  w,
  h,
  label,
  sub,
  active = false,
  tone = 'accent',
  dim = false,
  rx = 8,
  fontSize = 13,
}: {
  x: number
  y: number
  w: number
  h: number
  label: string
  sub?: string
  active?: boolean
  tone?: 'accent' | 'info' | 'warn' | 'ok' | 'amber'
  dim?: boolean
  rx?: number
  fontSize?: number
}) {
  const stroke = active ? C[tone] : C.line
  const fill = active ? C[`${tone}Soft` as const] : C.panel
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.35 : 1 }} transition={{ duration: 0.3 }}>
      <motion.rect x={x} y={y} width={w} height={h} rx={rx} fill={fill} stroke={stroke} initial={false} animate={{ strokeWidth: active ? 3 : 1.5 }} />
      <text x={x + w / 2} y={y + h / 2 + (sub ? -3 : fontSize * 0.36)} textAnchor="middle" fontSize={fontSize} fontWeight={700} fill={C.fg}>
        {label}
      </text>
      {sub && (
        <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" fontSize={fontSize - 3} fill={active ? C.fg : C.muted} fillOpacity={active ? 0.8 : 1}>
          {sub}
        </text>
      )}
    </motion.g>
  )
}

/** 線（矢印）。active で強調色 */
export function Line({
  x1,
  y1,
  x2,
  y2,
  active = false,
  arrow = false,
  dashed = false,
  tone = 'accent',
}: {
  x1: number
  y1: number
  x2: number
  y2: number
  active?: boolean
  arrow?: boolean
  dashed?: boolean
  tone?: 'accent' | 'warn'
}) {
  const color = active ? C[tone] : C.line
  const marker = arrow ? `url(#${active ? `arrow-${tone}` : 'arrow'})` : undefined
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke={color}
      strokeWidth={active ? 3 : 1.8}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd={marker}
    />
  )
}

/**
 * 文字（中央寄せが既定）。
 * maxWidth を渡すと、描いたあとに実際の幅を測り、超えたときだけ横に詰めて maxWidth に収める
 * （端末のフォントが想定より広くても、隣の部品や枠にかからないための安全策。ふだんは詰めずに済む幅で並べる）
 */
export function Label({
  x,
  y,
  children,
  size = 12,
  anchor = 'middle',
  color = C.fg,
  weight = 400,
  mono = false,
  maxWidth,
}: {
  x: number
  y: number
  children: ReactNode
  size?: number
  anchor?: 'start' | 'middle' | 'end'
  color?: string
  weight?: number
  mono?: boolean
  maxWidth?: number
}) {
  const ref = useRef<SVGTextElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !maxWidth) return
    el.removeAttribute('textLength')
    el.removeAttribute('lengthAdjust')
    if (el.getComputedTextLength() > maxWidth) {
      el.setAttribute('textLength', String(maxWidth))
      el.setAttribute('lengthAdjust', 'spacingAndGlyphs')
    }
  })
  return (
    <text ref={ref} x={x} y={y} textAnchor={anchor} fontSize={size} fill={color} fontWeight={weight} style={mono ? { fontFamily: 'var(--font-mono)' } : undefined}>
      {children}
    </text>
  )
}

/** 移動するデータ（封筒・パケット）。番号や文字のラベル付き */
export function Token({
  x,
  y,
  label,
  tone = 'accent',
  w = 34,
  h = 22,
  visible = true,
}: {
  x: number
  y: number
  label: string
  tone?: 'accent' | 'warn' | 'info' | 'ok' | 'amber'
  w?: number
  h?: number
  visible?: boolean
}) {
  return (
    <motion.g
      initial={false}
      animate={{ x: x - w / 2, y: y - h / 2, opacity: visible ? 1 : 0 }}
      transition={{ duration: 0.9, ease: 'easeInOut' }}
    >
      <rect width={w} height={h} rx={5} fill={C[tone]} />
      <text x={w / 2} y={h / 2 + 4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        {label}
      </text>
    </motion.g>
  )
}
