import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * データベースの移行の流れ（6コマ）。
 * 0 同じエンジンか違うエンジンかで手順が変わる（道具の場所は「？」）
 * → 1 同じエンジン：AWS DMS でデータを移す（移行先に行が流れ込む）
 * → 2 違うエンジン：まず AWS SCT でスキーマ（表の定義など）を変換する（移行先に空の表の枠）
 * → 3 変換した形に合わせて AWS DMS でデータを移す（空の表に行が埋まる）
 * → 4 元の DB は稼働中のまま。移行中の変更も DMS が続けて複製する
 * → 5 まとめ：同じエンジンは「DMS だけ」、違うエンジンは「SCT → DMS」
 *
 * 上段「同じエンジン」（MySQL → Amazon RDS for MySQL）と下段「違うエンジン」（Oracle → Amazon Aurora PostgreSQL）を縦に積む。
 * 各段は 元の DB（円柱）→ 道具の箱 → 移行先の DB（円柱）を 1 行に並べる。
 * 二重線の矢印＝スキーマ、太い実線の矢印＝データ（凡例を上に 1 行）。段の区別は見出しの文字とタグで示し、色は補助にする。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
const LEGEND_Y = 20
const BAND_X = 8
const BAND_W = W - BAND_X * 2
const BAND_H = 216
const A_Y = LEGEND_Y + 16
const B_Y = A_Y + BAND_H + 10
const H = B_Y + BAND_H + 8

/** 3 つの列：元の DB・道具・移行先の DB */
const SRC = { cx: 72, w: 96 }
const TOOL = { x: 166, w: 176 }
const TOOL_CX = TOOL.x + TOOL.w / 2
const DST = { cx: 481, w: 126 }
const CYL_H = 76
/** 道具の箱の高さ（16 の名前と 13 の補足が、箱の線から上下 4 以上あく高さ） */
const BOX_H = 46
/** 下段の 2 つの箱（SCT・DMS）のあいだ */
const BOX_GAP = 6
/** 帯の上端から道具の領域（下段の箱 2 つが入る高さ）の上端まで */
const AREA_DY = 70
const AREA_H = BOX_H * 2 + BOX_GAP

/** データベース（円柱）。中身は children で描く */
function Cyl({ cx, y, w, on, children }: { cx: number; y: number; w: number; on: boolean; children?: ReactNode }) {
  const ry = 8
  const x = cx - w / 2
  const fill = on ? C.accentSoft : C.panel
  const stroke = on ? C.accent : C.line
  return (
    <g>
      <path d={`M${x} ${y + ry}V${y + CYL_H - ry}a${w / 2} ${ry} 0 0 0 ${w} 0V${y + ry}`} fill={fill} stroke={stroke} strokeWidth={on ? 2.5 : 1.8} />
      <ellipse cx={cx} cy={y + ry} rx={w / 2} ry={ry} fill={fill} stroke={stroke} strokeWidth={on ? 2.5 : 1.8} />
      {children}
    </g>
  )
}

/** 札（社内／AWS・まとめのタグ） */
function Pill({ cx, cy, text, w, tone = 'line', bold = true, size = 13 }: { cx: number; cy: number; text: string; w: number; tone?: 'line' | 'accent'; bold?: boolean; size?: number }) {
  return (
    <g>
      <rect x={cx - w / 2} y={cy - 11} width={w} height={22} rx={11} fill={tone === 'accent' ? C.accentSoft : C.bg} stroke={tone === 'accent' ? C.accent : C.line} strokeWidth={1.5} />
      <Label x={cx} y={cy + 4.5} size={size} weight={bold ? 700 : 400}>
        {text}
      </Label>
    </g>
  )
}

/** 太い実線の矢印（データ）。label は線の上 */
function ThickArrow({ x1, x2, y, on, label }: { x1: number; x2: number; y: number; on: boolean; label?: string }) {
  return (
    <g>
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={on ? C.accent : C.line} strokeWidth={4} markerEnd={`url(#${on ? 'arrow-accent' : 'arrow'})`} />
      {label && (
        <Label x={(x1 + x2 - 8) / 2} y={y - 8} size={13} weight={700} color={on ? C.accent : C.fg}>
          {label}
        </Label>
      )}
    </g>
  )
}

/** 二重線の矢印（スキーマ）。先端は自分で描く */
function DoubleArrow({ x1, x2, y, on, label }: { x1: number; x2: number; y: number; on: boolean; label?: string }) {
  const color = on ? C.accent : C.line
  const tip = x2
  const base = tip - 10
  return (
    <g>
      <line x1={x1} y1={y - 2.5} x2={base} y2={y - 2.5} stroke={color} strokeWidth={1.6} />
      <line x1={x1} y1={y + 2.5} x2={base} y2={y + 2.5} stroke={color} strokeWidth={1.6} />
      <path d={`M${base} ${y - 5.5}L${tip} ${y}L${base} ${y + 5.5}Z`} fill={color} />
      {label && (
        <Label x={(x1 + x2 - 8) / 2} y={y - 9} size={13} weight={700} color={on ? C.accent : C.fg}>
          {label}
        </Label>
      )}
    </g>
  )
}

/** 流れ続ける点線の矢印（移行中の変更の複製） */
function FlowArrow({ x1, x2, y, k }: { x1: number; x2: number; y: number; k: number }) {
  const common = { x1, y1: y, x2, y2: y, stroke: C.accent, strokeWidth: 2, strokeDasharray: '7 5', markerEnd: 'url(#arrow-accent)' }
  if (!k) return <line {...common} />
  return <motion.line {...common} initial={{ strokeDashoffset: 0 }} animate={{ strokeDashoffset: -24 }} transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }} />
}

/** 円柱の中のデータ（行） */
function Rows({ cx, y, w, color, k, animate, delay = 0 }: { cx: number; y: number; w: number; color: string; k: number; animate: boolean; delay?: number }) {
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <motion.rect
          key={i}
          x={cx - w / 2}
          y={y + i * 9}
          width={w}
          height={6}
          rx={2}
          fill={color}
          initial={animate && k ? { opacity: 0, x: -28 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45 * k, delay: (delay + i * 0.28) * k }}
        />
      ))}
    </g>
  )
}

/** 空の表の枠（見出しだけで行なし） */
function TableFrame({ cx, y, w, k, animate }: { cx: number; y: number; w: number; k: number; animate: boolean }) {
  return (
    <motion.g initial={animate && k ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.5 * k }}>
      <rect x={cx - w / 2} y={y} width={w} height={9} rx={2} fill={C.accent} />
      <rect x={cx - w / 2} y={y + 11} width={w} height={34} rx={2} fill="none" stroke={C.accent} strokeWidth={1.3} />
    </motion.g>
  )
}

/**
 * 円を描く矢印＋「変更を続けて複製」。
 * 矢印の先（右上で右下を向く）は円より約 10 上まで出るので、DMS の箱の下端（boxBottom）から 32 下げた所に置く
 */
const REPLICATE_GAP = 32
function ReplicateNote({ cx, boxBottom, k }: { cx: number; boxBottom: number; k: number }) {
  const y = boxBottom + REPLICATE_GAP
  const r = 8
  const ix = cx - 62
  const iy = y - 4
  const a = -0.95
  return (
    <motion.g initial={k ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.3 * k }}>
      <path d={`M${ix + r} ${iy}A${r} ${r} 0 1 1 ${ix + r * Math.cos(a)} ${iy + r * Math.sin(a)}`} fill="none" stroke={C.accent} strokeWidth={2} markerEnd="url(#arrow-accent)" />
      <Label x={ix + r + 8} y={y} size={13} weight={700} anchor="start" color={C.accent}>
        変更を続けて複製
      </Label>
    </motion.g>
  )
}

/** 道具の場所の「？」 */
function Unknown({ y }: { y: number }) {
  return (
    <g>
      <rect x={TOOL.x} y={y} width={TOOL.w} height={AREA_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 5" />
      <Label x={TOOL_CX} y={y + AREA_H / 2 + 2} size={30} weight={700} color={C.muted}>
        ？
      </Label>
      <Label x={TOOL_CX} y={y + AREA_H / 2 + 28} size={13} color={C.fg}>
        どの道具を使う？
      </Label>
    </g>
  )
}

interface BandProps {
  y: number
  title: string
  tag: string
  tagW: number
  showTag: boolean
  now: boolean
  dim: boolean
  srcName: string
  dstName: [string, string]
  running: boolean
  k: number
  children: ReactNode
}

/** 段の枠・見出し・元の DB と移行先の DB（道具と矢印は children） */
function Band({ y, title, tag, tagW, showTag, now, dim, srcName, dstName, running, k, children }: BandProps) {
  const titleW = [...title].length * 16
  const cylY = y + AREA_DY + (AREA_H - CYL_H) / 2
  const nameY = cylY + CYL_H + 18
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.35 : 1 }} transition={{ duration: 0.35 * k }}>
      <rect x={BAND_X} y={y} width={BAND_W} height={BAND_H} rx={14} fill={C.bg} stroke={now ? C.accent : C.line} strokeWidth={now ? 2.5 : 1.2} />
      <Label x={BAND_X + 14} y={y + 25} size={16} weight={700} anchor="start">
        {title}
      </Label>
      {showTag && (
        <motion.g initial={k ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.3 * k }}>
          <Pill cx={BAND_X + 14 + titleW + 12 + tagW / 2} cy={y + 20} text={tag} w={tagW} tone="accent" size={13} />
        </motion.g>
      )}

      {/* 元の DB */}
      <Pill cx={SRC.cx} cy={y + 52} text="社内" w={48} />
      <Cyl cx={SRC.cx} y={cylY} w={SRC.w} on={false}>
        <Rows cx={SRC.cx} y={cylY + 22} w={SRC.w - 30} color={C.line} k={k} animate={false} />
        {running && (
          <motion.g initial={k ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
            <Label x={SRC.cx} y={cylY + 66} size={13} weight={700} color={C.ok}>
              稼働中
            </Label>
          </motion.g>
        )}
      </Cyl>
      <Label x={SRC.cx} y={nameY} size={14} weight={700}>
        {srcName}
      </Label>

      {/* 移行先の DB */}
      <Pill cx={DST.cx} cy={y + 52} text="AWS" w={48} />
      <Cyl cx={DST.cx} y={cylY} w={DST.w} on={false}>
        {children}
      </Cyl>
      <Label x={DST.cx} y={nameY} size={13} weight={700}>
        {dstName[0]}
      </Label>
      <Label x={DST.cx} y={nameY + 16} size={13} weight={700}>
        {dstName[1]}
      </Label>
    </motion.g>
  )
}

export default function DbMigrationFlow({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = step

  // ---- 上段（同じエンジン）----
  const aArea = A_Y + AREA_DY
  const aCylY = A_Y + AREA_DY + (AREA_H - CYL_H) / 2
  const aBoxY = aArea + (AREA_H - BOX_H) / 2
  const aMid = aArea + AREA_H / 2
  const aShowDms = s >= 1
  const aDmsActive = s === 1 || s === 4
  const aDim = s === 2 || s === 3

  // ---- 下段（違うエンジン）----
  const bArea = B_Y + AREA_DY
  const bCylY = B_Y + AREA_DY + (AREA_H - CYL_H) / 2
  const bSctY = bArea
  const bDmsY = bArea + BOX_H + BOX_GAP
  const bSchemaY = bSctY + BOX_H / 2
  const bDataY = bDmsY + BOX_H / 2
  const bShowSct = s >= 2
  const bSctActive = s === 2
  const bShowDms = s >= 3
  const bDmsActive = s === 3 || s === 4
  const bDim = s === 1

  const running = s >= 4
  const srcR = SRC.cx + SRC.w / 2 + 2
  const dstL = DST.cx - DST.w / 2 - 2
  const toolL = TOOL.x - 2
  const toolR = TOOL.x + TOOL.w + 2

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="データベースの移行：同じエンジンなら AWS DMS だけでデータを移し、違うエンジンなら AWS SCT でスキーマを変換してから AWS DMS でデータを移す流れ。どちらも元の DB を止めずに移せる"
        minWidth={0}
      >
        {/* 凡例（線の種類は文字でも示す） */}
        <g>
          <line x1={66} y1={LEGEND_Y - 7} x2={96} y2={LEGEND_Y - 7} stroke={C.fg} strokeWidth={1.6} />
          <line x1={66} y1={LEGEND_Y - 2} x2={96} y2={LEGEND_Y - 2} stroke={C.fg} strokeWidth={1.6} />
          <Label x={102} y={LEGEND_Y} size={13} anchor="start">
            ＝スキーマ（表の定義・DB の中のプログラム）
          </Label>
          <line x1={398} y1={LEGEND_Y - 4.5} x2={428} y2={LEGEND_Y - 4.5} stroke={C.fg} strokeWidth={4} />
          <Label x={434} y={LEGEND_Y} size={13} anchor="start">
            ＝データ
          </Label>
        </g>

        {/* ---------------- 上段：同じエンジン ---------------- */}
        <Band
          y={A_Y}
          title="同じエンジン"
          tag="DMS だけ"
          tagW={78}
          showTag={s === 5}
          now={s === 1 || s >= 4}
          dim={aDim}
          srcName="MySQL"
          dstName={['Amazon RDS', 'for MySQL']}
          running={running}
          k={k}
        >
          {aShowDms && <Rows cx={DST.cx} y={aCylY + 22} w={DST.w - 34} color={C.accent} k={k} animate={s === 1} delay={0.5} />}
        </Band>
        <motion.g initial={false} animate={{ opacity: aDim ? 0.35 : 1 }} transition={{ duration: 0.35 * k }}>
          {!aShowDms && <Unknown y={aArea} />}
          {aShowDms && (
            <motion.g initial={k && s === 1 ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
              <Box x={TOOL.x} y={aBoxY} w={TOOL.w} h={BOX_H} label="AWS DMS" sub="データを移す" fontSize={16} active={aDmsActive} />
              <ThickArrow x1={srcR} x2={toolL} y={aMid} on={aDmsActive} />
              <ThickArrow x1={toolR} x2={dstL} y={aMid} on={aDmsActive} label="データ" />
            </motion.g>
          )}
          {running && (
            <>
              <FlowArrow x1={srcR} x2={toolL} y={aMid - 12} k={k} />
              <ReplicateNote cx={TOOL_CX} boxBottom={aBoxY + BOX_H} k={k} />
            </>
          )}
        </motion.g>

        {/* ---------------- 下段：違うエンジン ---------------- */}
        <Band
          y={B_Y}
          title="違うエンジン"
          tag="SCT → DMS"
          tagW={96}
          showTag={s === 5}
          now={s === 2 || s === 3 || s >= 4}
          dim={bDim}
          srcName="Oracle"
          dstName={['Amazon Aurora', 'PostgreSQL']}
          running={running}
          k={k}
        >
          {bShowSct && <TableFrame cx={DST.cx} y={bCylY + 20} w={DST.w - 30} k={k} animate={s === 2} />}
          {bShowDms && <Rows cx={DST.cx} y={bCylY + 36} w={DST.w - 42} color={C.accent} k={k} animate={s === 3} delay={0.5} />}
        </Band>
        <motion.g initial={false} animate={{ opacity: bDim ? 0.35 : 1 }} transition={{ duration: 0.35 * k }}>
          {!bShowSct && <Unknown y={bArea} />}
          {bShowSct && (
            <motion.g initial={k && s === 2 ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
              <Box x={TOOL.x} y={bSctY} w={TOOL.w} h={BOX_H} label="AWS SCT" sub="形を変換" fontSize={16} active={bSctActive} />
              <DoubleArrow x1={srcR} x2={toolL} y={bSchemaY} on={bSctActive} />
              <DoubleArrow x1={toolR} x2={dstL} y={bSchemaY} on={bSctActive} label="スキーマ" />
              {/* DMS の箱は SCT のコマでは薄く出し、次のコマで矢印とともに強調する */}
              <Box x={TOOL.x} y={bDmsY} w={TOOL.w} h={BOX_H} label="AWS DMS" sub="データを移す" fontSize={16} active={bDmsActive} dim={!bShowDms} />
            </motion.g>
          )}
          {bShowDms && (
            <motion.g initial={k && s === 3 ? { opacity: 0 } : false} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
              <ThickArrow x1={srcR} x2={toolL} y={bDataY} on={bDmsActive} />
              <ThickArrow x1={toolR} x2={dstL} y={bDataY} on={bDmsActive} label="データ" />
            </motion.g>
          )}
          {running && (
            <>
              <FlowArrow x1={srcR} x2={toolL} y={bDataY - 12} k={k} />
              {/* 下段は DMS の箱が道具の領域の下端まであるので、上段より下に来る（どちらも箱の下端から同じ間隔） */}
              <ReplicateNote cx={TOOL_CX} boxBottom={bDmsY + BOX_H} k={k} />
            </>
          )}
        </motion.g>
      </Svg>
    </div>
  )
}
