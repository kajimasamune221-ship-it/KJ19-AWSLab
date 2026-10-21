import { useEffect, useState, type ReactNode } from 'react'
import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 垂直スケーリングと水平スケーリング（6コマ）。
 * 0 1 台では処理が追いつかない（両段とも 1 台＋太くなる「アクセス」の矢印）
 * → 1 垂直：1 台を大きいタイプに替える（替える間は点線の「停止中」）
 * → 2 垂直：いちばん大きなタイプで天井にぶつかる（これ以上は大きくできない）
 * → 3 水平：ロードバランサーの下に同じサーバーを足す（1 → 2 → 4 台、止めない）
 * → 4 水平：負荷が下がれば減らす（スケールイン。消える台は点線）
 * → 5 まとめ（両段を同じ濃さで。下段に「クラウド向き」のタグ）
 *
 * 上段＝垂直スケーリング、下段＝水平スケーリングの横長の帯を縦に積む。
 * 段の区別は見出しの文字とタグで示し、色は補助。スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
const PAD = 8

/** 帯の中の見出し・タグの行の高さ（見出しの行 → タグの行 → 中身） */
const HEAD_H = 72

/* ---------- 上段：垂直スケーリング ---------- */
const A_Y = 8
const A_TOP = A_Y + HEAD_H
/** 天井（いちばん大きなタイプ）の線 */
const CEIL_Y = A_TOP + 26
/** サーバーの四角の中心 x と、下端（下端をそろえて上へ大きくする） */
const SX = 160
const SIZES = {
  large: { w: 96, h: 56 },
  xlarge: { w: 130, h: 84 },
  '2xlarge': { w: 164, h: 112 },
} as const
type SizeName = keyof typeof SIZES
const BASE = CEIL_Y + 2 + SIZES['2xlarge'].h
const A_H = BASE + 14 - A_Y

/* ---------- 下段：水平スケーリング ---------- */
const B_Y = A_Y + A_H + 10
const B_TOP = B_Y + HEAD_H
/** ロードバランサーの箱 */
const LB_W = 240
const LB_H = 34
const LB_Y = B_TOP + 46
const LB_B = LB_Y + LB_H
/** サーバーの四角（最大 4 台を 1 行に） */
const SW = 100
const SH = 64
const SG = 20
const SRV_Y = LB_B + 44
/** 行の下の一言 */
const NOTE_Y = SRV_Y + SH + 24
const B_H = NOTE_Y + 10 - B_Y
const H = B_Y + B_H + 8

/** n 台を中央にそろえたときの i 台目の左端 */
const slotX = (n: number, i: number) => W / 2 - (n * SW + (n - 1) * SG) / 2 + i * (SW + SG)

/** コマの中で時間差に進める小さな段階（ミリ秒）。コマごとに別の配列 */
const PH_NONE: number[] = []
/** 2 コマ目：点線の「停止中」→ xlarge の実線 */
const PH_UP = [900]
/** 4 コマ目：1 → 2 → 4 台 */
const PH_OUT = [450, 900]
/** 5 コマ目：4 台 → 2 台を点線に */
const PH_IN = [700]

/**
 * コマの中の段階（0 → times.length）を時間差で進める。
 * 動きを減らす設定（k=0）では最後の段階から始める。コマが変わった直後の描画は段階 0 とみなす
 */
function usePhase(step: number, times: number[], k: number) {
  const [st, setSt] = useState({ step, phase: k ? 0 : times.length })
  useEffect(() => {
    if (!k) {
      setSt({ step, phase: times.length })
      return
    }
    setSt({ step, phase: 0 })
    const timers = times.map((t, i) => window.setTimeout(() => setSt({ step, phase: i + 1 }), t))
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [step, times, k])
  return st.step === step ? st.phase : 0
}

/** 小さなタグ（角の丸い四角に文字） */
function Chip({ x, y, text, tone = 'line', anchor = 'start' }: { x: number; y: number; text: string; tone?: 'line' | 'ok' | 'warn'; anchor?: 'start' | 'end' }) {
  const w = text.length * 13 + 18
  const left = anchor === 'start' ? x : x - w
  const stroke = tone === 'line' ? C.line : C[tone]
  const fill = tone === 'line' ? C.panel : C[`${tone}Soft` as const]
  return (
    <g>
      <rect x={left} y={y} width={w} height={22} rx={11} fill={fill} stroke={stroke} strokeWidth={1.3} />
      <Label x={left + w / 2} y={y + 15.5} size={13} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/**
 * 上から太くなる「アクセス」の矢印（くさび形）。
 * 先端の y2 が変わるとき（サーバーへ直接 → ロードバランサーへ）は、形と文字の位置を補間して、ロードバランサーの出現と同じ時間で縮める
 */
function AccessWedge({ x, y1, y2, hot, k }: { x: number; y1: number; y2: number; hot: boolean; k: number }) {
  const d = `M${x - 3} ${y1} L${x + 3} ${y1} L${x + 9} ${y2 - 14} L${x + 17} ${y2 - 14} L${x} ${y2} L${x - 17} ${y2 - 14} L${x - 9} ${y2 - 14} Z`
  return (
    <g>
      <motion.path initial={false} animate={{ d }} transition={{ duration: 0.35 * k, ease: 'easeInOut' }} fill={hot ? C.warn : C.line} />
      <motion.text
        initial={false}
        animate={{ y: (y1 + y2) / 2 + 5 }}
        transition={{ duration: 0.35 * k, ease: 'easeInOut' }}
        x={x + 24}
        textAnchor="start"
        fontSize={14}
        fontWeight={700}
        fill={hot ? C.warn : C.muted}
      >
        アクセス{hot ? '（増える）' : ''}
      </motion.text>
    </g>
  )
}

/** 時計の印 */
function Clock({ x, y, r = 8, color }: { x: number; y: number; r?: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y} r={r} />
      <path d={`M${x} ${y - r * 0.6} V${y} H${x + r * 0.55}`} />
    </g>
  )
}

/**
 * 「！」の注意の印つきの一言。右の端は半円（半径 13）なので、文字の右端は半円の中心から 5 以内にとどめる
 * （文字の幅の見積もり＋右に 18。ヒラギノの字の広さを見込んでも、半円の線から 4 以上あく）
 */
function Alert({ x, y, text }: { x: number; y: number; text: string }) {
  const w = 32 + textWidth(text, 13, true) + 18
  return (
    <g>
      <rect x={x} y={y} width={w} height={26} rx={13} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.5} />
      <path d={`M${x + 16} ${y + 5} L${x + 25} ${y + 21} H${x + 7} Z`} fill={C.warn} />
      <Label x={x + 16} y={y + 19} size={11} weight={700} color={C.bg}>
        !
      </Label>
      <Label x={x + 32} y={y + 18} size={13} anchor="start" weight={700} color={C.warn}>
        {text}
      </Label>
    </g>
  )
}

/** 段階的に出す要素 */
function Show({ on, k, delay = 0, children }: { on: boolean; k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.35 * k, delay: on ? delay * k : 0 }} style={{ pointerEvents: 'none' }}>
      {children}
    </motion.g>
  )
}

export default function ScaleOutVsUp({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const phase = usePhase(step, step === 1 ? PH_UP : step === 3 ? PH_OUT : step === 4 ? PH_IN : PH_NONE, k)

  const upActive = step === 1 || step === 2
  const outActive = step === 3 || step === 4
  const upDim = outActive
  const outDim = upActive

  /* 上段のサーバーの大きさと状態 */
  const size: SizeName = step === 0 ? 'large' : step === 1 ? 'xlarge' : '2xlarge'
  const stopping = step === 1 && phase === 0
  const box = SIZES[size]
  const bx = SX - box.w / 2
  const by = BASE - box.h
  const hitCeiling = step >= 2

  /* 下段のサーバーの台数と状態 */
  const count = step <= 2 ? 1 : step === 3 ? (phase === 0 ? 1 : phase === 1 ? 2 : 4) : step === 4 ? 4 : 2
  const lbShown = step >= 3
  /** 4 台中の i 台目が見えるか・点線（減らす）か・「新」か */
  const srv = (i: number) => {
    const visible = i < count
    const removing = step === 4 && phase >= 1 && i >= 2
    const fresh = step === 3 && i >= 1 && visible
    /** 左端 x。隠れている台は「現れるときの並び」の位置に先に置いておく（滑ってきて重ならないように） */
    const n = step === 4 ? 4 : count
    const x = visible ? slotX(n, i) : slotX(i === 0 ? 1 : i === 1 ? 2 : 4, i)
    return { visible, removing, fresh, x }
  }

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="垂直スケーリング（1 台を大きなタイプに替える。止まる時間と上限がある）と、水平スケーリング（ロードバランサーの下に同じサーバーを足して台数で伸び縮みさせる。止めずに増減できる）を上下に並べて比べる図"
        minWidth={0}
      >
        {/* ---------- 上段：垂直スケーリング ---------- */}
        <motion.g initial={false} animate={{ opacity: upDim ? 0.35 : 1 }} transition={{ duration: 0.35 * k }}>
          <rect
            x={PAD / 2}
            y={A_Y}
            width={W - PAD}
            height={A_H}
            rx={12}
            fill="none"
            stroke={upActive ? C.accent : C.line}
            strokeWidth={upActive ? 2.5 : 1.5}
            strokeDasharray={upDim ? '6 5' : undefined}
          />
          <Label x={18} y={A_Y + 26} size={16} anchor="start" weight={700}>
            垂直：1 台を大きく（スケールアップ）
          </Label>
          <Chip x={18} y={A_Y + 40} text="止まる時間：あり" tone={step === 1 ? 'warn' : 'line'} />
          <Chip x={18 + 8 * 13 + 18 + 8} y={A_Y + 40} text="上限：あり" tone={step === 2 ? 'warn' : 'line'} />

          {/* 1 コマ目：アクセスが増えて処理が追いつかない */}
          <Show on={step === 0} k={k}>
            <AccessWedge x={SX} y1={A_TOP + 6} y2={BASE - SIZES.large.h - 6} hot k={k} />
            <Alert x={SX + SIZES.large.w / 2 + 16} y={BASE - SIZES.large.h / 2 - 13} text="処理が追いつかない" />
          </Show>

          {/* 天井：いちばん大きなタイプ（2 コマ目から） */}
          <Show on={step >= 1} k={k}>
            <line x1={40} y1={CEIL_Y} x2={300} y2={CEIL_Y} stroke={hitCeiling ? C.warn : C.fg} strokeWidth={4} strokeLinecap="round" />
            <Label x={40} y={CEIL_Y - 8} size={13} anchor="start" weight={700} color={hitCeiling ? C.warn : C.fg}>
              上限（いちばん大きなタイプ。図のサイズは例）
            </Label>
          </Show>

          {/* サーバー 1 台（下端をそろえて上へ大きくなる） */}
          <motion.rect
            initial={false}
            animate={{ x: bx, y: by, width: box.w, height: box.h, fillOpacity: stopping ? 0 : 1 }}
            transition={{ duration: 0.5 * k, ease: 'easeInOut' }}
            rx={8}
            fill={upActive ? C.accentSoft : C.panel}
            stroke={stopping ? C.muted : upActive ? C.accent : C.line}
            strokeWidth={upActive && !stopping ? 2.5 : 1.6}
            strokeDasharray={stopping ? '7 5' : undefined}
          />
          {stopping ? (
            <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
              <Clock x={SX - 30} y={by + box.h / 2 + 1} r={9} color={C.muted} />
              <Label x={SX - 14} y={by + box.h / 2 + 6} size={14} anchor="start" weight={700} color={C.muted}>
                停止中
              </Label>
            </motion.g>
          ) : (
            <motion.g key={size} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.3 * k }}>
              <Label x={SX} y={by + box.h / 2 - 4} size={13} color={C.muted}>
                サーバー
              </Label>
              <Label x={SX} y={by + box.h / 2 + 14} size={15} weight={700}>
                {size}
              </Label>
            </motion.g>
          )}

          {/* 2 コマ目：切り替えのあとの一言 */}
          <Show on={step === 1 && phase >= 1} k={k}>
            <Clock x={SX + SIZES.xlarge.w / 2 + 24} y={BASE - SIZES.xlarge.h / 2 - 8} r={9} color={C.fg} />
            <Label x={SX + SIZES.xlarge.w / 2 + 40} y={BASE - SIZES.xlarge.h / 2 - 11} size={14} anchor="start" weight={700}>
              大きいタイプに替える間は
            </Label>
            <Label x={SX + SIZES.xlarge.w / 2 + 40} y={BASE - SIZES.xlarge.h / 2 + 7} size={14} anchor="start" weight={700}>
              インスタンスが止まる
            </Label>
            <Label x={SX + SIZES.xlarge.w / 2 + 40} y={BASE - SIZES.xlarge.h / 2 + 27} size={13} anchor="start" color={C.muted}>
              large → xlarge
            </Label>
          </Show>

          {/* 3 コマ目：天井にぶつかる吹き出し */}
          <Show on={step === 2} k={k} delay={0.4}>
            {(() => {
              const x = SX + SIZES['2xlarge'].w / 2 + 22
              const y = CEIL_Y + 18
              const w = W - 12 - x
              return (
                <g>
                  <path d={`M${x} ${y + 14} L${x - 12} ${y + 20} L${x} ${y + 26} Z`} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.5} />
                  <rect x={x} y={y} width={w} height={40} rx={10} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.5} />
                  <Label x={x + w / 2} y={y + 25} size={14} weight={700} color={C.warn}>
                    これ以上は大きくできない
                  </Label>
                </g>
              )
            })()}
          </Show>
        </motion.g>

        {/* ---------- 下段：水平スケーリング ---------- */}
        <motion.g initial={false} animate={{ opacity: outDim ? 0.35 : 1 }} transition={{ duration: 0.35 * k }}>
          <rect
            x={PAD / 2}
            y={B_Y}
            width={W - PAD}
            height={B_H}
            rx={12}
            fill="none"
            stroke={outActive ? C.accent : C.line}
            strokeWidth={outActive ? 2.5 : 1.5}
            strokeDasharray={outDim ? '6 5' : undefined}
          />
          <Label x={18} y={B_Y + 26} size={16} anchor="start" weight={700}>
            水平：台数を増やす（スケールアウト／スケールイン）
          </Label>
          <Chip x={18} y={B_Y + 40} text="止まる時間：なし" tone={step === 3 ? 'ok' : 'line'} />
          <Chip x={18 + 8 * 13 + 18 + 8} y={B_Y + 40} text="台数で伸び縮み" tone={step === 4 ? 'ok' : 'line'} />
          <Show on={step === 5} k={k} delay={0.4}>
            <Chip x={W - 14} y={B_Y + 40} text="クラウド向き" tone="ok" anchor="end" />
          </Show>

          {/* アクセスの矢印：1〜3 コマ目はサーバーへ直接、4 コマ目からはロードバランサーへ */}
          <AccessWedge x={W / 2} y1={B_TOP + 6} y2={lbShown ? LB_Y - 6 : SRV_Y - 6} hot={step === 0} k={k} />
          <Show on={step === 0} k={k}>
            <Alert x={W / 2 + SW / 2 + 14} y={SRV_Y + SH / 2 - 13} text="処理が追いつかない" />
          </Show>

          {/* ロードバランサー（矢印が縮み始めてから出す。縮む途中の矢印と文字が箱に重ならないように） */}
          <Show on={lbShown} k={k} delay={0.15}>
            <rect x={W / 2 - LB_W / 2} y={LB_Y} width={LB_W} height={LB_H} rx={8} fill={outActive ? C.accentSoft : C.panel} stroke={outActive ? C.accent : C.line} strokeWidth={outActive ? 2.5 : 1.6} />
            <Label x={W / 2} y={LB_Y + LB_H / 2 + 5} size={13.5} weight={700}>
              ロードバランサー（振り分け）
            </Label>
          </Show>

          {/* ロードバランサーから各台への矢印 */}
          {[0, 1, 2, 3].map((i) => {
            const s = srv(i)
            const on = lbShown && s.visible
            return (
              <motion.line
                key={`arrow-${i}`}
                initial={false}
                animate={{ x2: s.x + SW / 2, opacity: on ? (s.removing ? 0.35 : 1) : 0 }}
                transition={{ x2: { duration: s.visible ? 0.4 * k : 0 }, opacity: { duration: 0.4 * k } }}
                x1={W / 2}
                y1={LB_B + 2}
                y2={SRV_Y - 3}
                stroke={outActive && !s.removing ? C.accent : C.line}
                strokeWidth={outActive && !s.removing ? 2.4 : 1.8}
                strokeDasharray={s.removing ? '5 4' : undefined}
                markerEnd={outActive && !s.removing ? 'url(#arrow-accent)' : 'url(#arrow)'}
              />
            )
          })}

          {/* サーバー（最大 4 台） */}
          {[0, 1, 2, 3].map((i) => {
            const s = srv(i)
            const stroke = s.removing ? C.muted : outActive ? C.accent : C.line
            return (
              <motion.g
                key={`srv-${i}`}
                initial={false}
                animate={{ x: s.x, opacity: s.visible ? 1 : 0 }}
                transition={{ x: { duration: s.visible ? 0.4 * k : 0 }, opacity: { duration: 0.4 * k } }}
              >
                <rect
                  x={0}
                  y={SRV_Y}
                  width={SW}
                  height={SH}
                  rx={8}
                  fill={outActive && !s.removing ? C.accentSoft : C.panel}
                  fillOpacity={s.removing ? 0 : 1}
                  stroke={stroke}
                  strokeWidth={outActive && !s.removing ? 2.5 : 1.6}
                  strokeDasharray={s.removing ? '7 5' : undefined}
                />
                <Label x={SW / 2} y={SRV_Y + 26} size={13.5} weight={700} color={s.removing ? C.muted : C.fg}>
                  サーバー
                </Label>
                <Label x={SW / 2} y={SRV_Y + 47} size={13} weight={700} color={s.removing ? C.muted : C.ok}>
                  {s.removing ? '減らす' : '稼働中'}
                </Label>
                {s.fresh && (
                  <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
                    <rect x={SW - 30} y={SRV_Y - 10} width={28} height={22} rx={6} fill={C.accent} />
                    <Label x={SW - 16} y={SRV_Y + 6} size={13} weight={700} color={C.bg}>
                      新
                    </Label>
                  </motion.g>
                )}
              </motion.g>
            )
          })}

          {/* 行の下の一言 */}
          <Show on={step === 3} k={k}>
            <Label x={W / 2} y={NOTE_Y} size={14} weight={700} color={C.accent}>
              スケールアウト：同じサーバーを足す（1 → 2 → 4 台）。止めずに増やせる
            </Label>
          </Show>
          <Show on={step === 4} k={k}>
            <Label x={W / 2} y={NOTE_Y} size={14} weight={700} color={C.accent}>
              スケールイン：4 → 2 台に減らす。余った分の費用を払わずに済む
            </Label>
          </Show>
          <Show on={step === 5} k={k}>
            <Label x={W / 2} y={NOTE_Y} size={14} weight={700}>
              必要な台数だけ動かす：止めずに増やせて、上限も台数で越えられる
            </Label>
          </Show>
        </motion.g>
      </Svg>
    </div>
  )
}
