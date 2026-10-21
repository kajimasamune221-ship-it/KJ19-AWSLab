import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, Token, type FigureProps } from './kit'

/**
 * ステートレスなセッション（6コマ）。
 * 0 ALB の後ろの EC2 2 台。A がサーバー 1 でログインし、セッション（名札のカード）はサーバー 1 のメモリに入る
 * → 1 スティッキーセッション：Cookie で A のリクエストはいつもサーバー 1 へ
 * → 2 サーバー 1 が消えると A はサーバー 2 へ。そこにセッションは無く、ログインが切れる（カードは消える）
 * → 3 改善：セッションを Amazon ElastiCache に置き、どのサーバーからも同じ場所で読む・書く
 * → 4 サーバー 1 が消えても、サーバー 2 が ElastiCache から A のセッションを読み、ログインしたまま
 * → 5 まとめ：サーバーに状態を持たせない（ステートレス）と、台数を自由に増減・入れ替えできる（3 台に増やして見せる）
 *
 * 上から下へ：見出しの帯（前半＝ステートフル／後半＝ステートレス）→ 利用者 A（人の形＋ A）と吹き出し → ALB → サーバーの列
 * （2 台。コマ 6 だけ 3 台）→ 下の枠（コマ 1〜3 はそのコマの要点の注記、コマ 4〜 は Amazon ElastiCache）。
 * コマ 6 のまとめは、コマ 3・5 の吹き出しと同じ場所（利用者 A の右）に枠で出す。図の下にまとめ用の帯を取らないので、
 * コマ 1〜5 でも図の下に空きが残らない。
 * セッションは名札の形のカード『A：ログイン中・カート 3 点』で描き、サーバー 1 → 消える → ElastiCache へと動かす。
 * 色だけに頼らず、「停止」「Cookie」「読む・書く」「非同期」などの文字を添える。スマホでも横にスクロールせずに見られる幅（560）
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const CX = W / 2

const HEAD = { x: 8, y: 6, w: W - 16, h: 34 }
/** 利用者 A（人の形の中心） */
const USER = { cx: CX, cy: 74 }
const BUBBLE = { x: 322, y: 52, w: 226, h: 48 }
/** 下の行「スティッキーセッション：Cookie を見て同じサーバーへ」（太字 12.5・約 324）が余裕をもって収まる幅 */
const ALB = { x: 90, y: 142, w: 380, h: 54 }
/** ALB からの線が左右に分かれる高さ */
const SPLIT_Y = 222
const SRV = { y: 262, h: 104 }
/** サーバーの置き場（コマ 1〜5 は 2 台、コマ 6 は 3 台） */
const TWO = [
  { x: 40, w: 220 },
  { x: 300, w: 220 },
]
const THREE = [
  { x: 16, w: 168 },
  { x: 196, w: 168 },
  { x: 376, w: 168 },
]
const SLOT = { w: 150, h: 54, dy: 38 }
const CARD = { w: 150, h: 48 }
/** 下の枠（注記／Amazon ElastiCache） */
const EC = { x: 70, y: 430, w: 420, h: 72 }
const CARD_IN_EC = { x: EC.x + EC.w - 16 - CARD.w, y: EC.y + 12 }
/** コマ 1〜3 の注記の枠（ElastiCache と同じ高さ。文が長いので横は広くとる） */
const NOTE = { x: 12, y: EC.y, w: W - 24, h: EC.h }
/** コマ 6 のまとめの枠（吹き出しと同じ場所。A の右） */
const SUM = { x: 316, y: 48, w: 236, h: 68 }
const H = EC.y + EC.h + 8

type SrvState = 'ok' | 'down'
interface SrvView {
  x: number
  w: number
  name: string
  state: SrvState
  /** 枠（点線）の中の文字。カードが入っているときは空 */
  slot?: { text: string; tone: Tone }
  /** ALB からの線を強調するか（このコマでリクエストが届く） */
  hot: boolean
  /** ALB からの線を点線にするか（送らない） */
  off: boolean
  /** ElastiCache への線（コマ 4〜） */
  cache?: { text: string; strong: boolean }
}

const slotX = (s: { x: number; w: number }) => s.x + (s.w - SLOT.w) / 2
const slotY = SRV.y + SLOT.dy
const srvCX = (s: { x: number; w: number }) => s.x + s.w / 2

function serversOf(step: number): SrvView[] {
  const two = (a: Partial<SrvView>, b: Partial<SrvView>): SrvView[] => [
    { x: TWO[0].x, w: TWO[0].w, name: 'サーバー 1', state: 'ok', hot: false, off: false, ...a },
    { x: TWO[1].x, w: TWO[1].w, name: 'サーバー 2', state: 'ok', hot: false, off: false, ...b },
  ]
  switch (step) {
    case 0:
      return two({ hot: true }, { slot: { text: 'セッションなし', tone: 'info' } })
    case 1:
      return two({ hot: true }, { slot: { text: 'セッションなし', tone: 'info' } })
    case 2:
      return two({ state: 'down', off: true }, { hot: true, slot: { text: 'A のセッションが無い', tone: 'warn' } })
    case 3:
      return two(
        { slot: { text: '状態を持たない', tone: 'ok' }, cache: { text: '読む・書く', strong: false } },
        { slot: { text: '状態を持たない', tone: 'ok' }, cache: { text: '読む・書く', strong: false } },
      )
    case 4:
      return two(
        // 停止したサーバーからは ElastiCache への線を引かない（つながっているように見えないように）
        { state: 'down', off: true },
        { hot: true, slot: { text: 'ElastiCache から読む', tone: 'ok' }, cache: { text: 'A のセッションを読む', strong: true } },
      )
    default:
      return THREE.map((p, i) => ({
        x: p.x,
        w: p.w,
        name: `サーバー ${i + 1}`,
        state: 'ok' as SrvState,
        hot: true,
        off: false,
        slot: { text: '状態を持たない', tone: 'ok' as Tone },
        cache: { text: '読む・書く', strong: false },
      }))
  }
}

/** 段階的に出す要素（出るときにふわっと） */
function Show({ on, k, delay = 0, children }: { on: boolean; k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.35 * k, delay: on ? delay * k : 0 }} style={{ pointerEvents: 'none' }}>
      {children}
    </motion.g>
  )
}

/** 人の形（頭の丸と肩） */
function Person({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g fill={C.fg}>
      <circle cx={cx} cy={cy - 12} r={9} />
      <path d={`M${cx - 15} ${cy + 20}Q${cx - 15} ${cy} ${cx} ${cy}Q${cx + 15} ${cy} ${cx + 15} ${cy + 20}Z`} />
    </g>
  )
}

/** ×の印 */
function Cross({ cx, cy, r = 11 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={C.bg} stroke={C.warn} strokeWidth={2} />
      <path
        d={`M${cx - r * 0.45} ${cy - r * 0.45}l${r * 0.9} ${r * 0.9}M${cx + r * 0.45} ${cy - r * 0.45}l${-r * 0.9} ${r * 0.9}`}
        stroke={C.warn}
        strokeWidth={2.4}
        strokeLinecap="round"
      />
    </g>
  )
}

/** 名札の形のセッションのカード（上に留め具の帯と穴）。x・y・opacity を animate で動かす */
function SessionCard({ x, y, visible, k }: { x: number; y: number; visible: boolean; k: number }) {
  return (
    <motion.g initial={false} animate={{ x, y, opacity: visible ? 1 : 0 }} transition={{ duration: 0.8 * k, ease: 'easeInOut' }}>
      <rect width={CARD.w} height={CARD.h} rx={6} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.8} />
      <path d={`M0 6Q0 0 6 0H${CARD.w - 6}Q${CARD.w} 0 ${CARD.w} 6V10H0Z`} fill={C.accent} />
      <circle cx={CARD.w / 2} cy={5} r={2.5} fill={C.bg} />
      <Label x={CARD.w / 2} y={27} size={13} weight={700}>
        A：ログイン中
      </Label>
      <Label x={CARD.w / 2} y={43} size={12.5}>
        カート 3 点
      </Label>
    </motion.g>
  )
}

/** 吹き出し（左に利用者 A を指す先） */
function Bubble({ lines, tone }: { lines: [string, string]; tone: Tone }) {
  const { x, y, w, h } = BUBBLE
  // 先は A の札（右下）に触れないよう、少し上を指す
  const ty = USER.cy - 6
  return (
    <g>
      <path d={`M${x} ${ty - 8}L${x - 16} ${ty}L${x} ${ty + 8}Z`} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      <rect x={x} y={y} width={w} height={h} rx={8} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      <rect x={x - 1} y={ty - 6} width={4} height={12} fill={C.bg} />
      <Label x={x + w / 2} y={y + 20} size={13} weight={700} color={C[tone]}>
        {lines[0]}
      </Label>
      <Label x={x + w / 2} y={y + 38} size={12.5}>
        {lines[1]}
      </Label>
    </g>
  )
}

/** サーバー（EC2）の箱。置き場が変わるときは x・幅をなめらかに動かす */
function Server({ s, k }: { s: SrvView; k: number }) {
  const down = s.state === 'down'
  const sx = slotX(s)
  return (
    <motion.g initial={false} animate={{ opacity: down ? 0.6 : 1 }} transition={{ duration: 0.3 * k }}>
      <motion.rect
        initial={false}
        animate={{ x: s.x, width: s.w }}
        transition={{ duration: 0.5 * k }}
        y={SRV.y}
        height={SRV.h}
        rx={10}
        fill={down ? C.warnSoft : s.hot ? C.accentSoft : C.panel}
        stroke={down ? C.warn : s.hot ? C.accent : C.line}
        strokeWidth={down || s.hot ? 2.5 : 1.5}
        strokeDasharray={down ? '6 4' : undefined}
      />
      <motion.g initial={false} animate={{ x: s.x + s.w / 2 }} transition={{ duration: 0.5 * k }}>
        <text x={0} y={SRV.y + 24} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.fg}>
          {s.name}
          <tspan fontSize={12} fontWeight={400} fill={C.muted}>
            （EC2）
          </tspan>
        </text>
      </motion.g>
      <motion.g initial={false} animate={{ x: sx }} transition={{ duration: 0.5 * k }}>
        <rect x={0} y={slotY} width={SLOT.w} height={SLOT.h} rx={6} fill={C.bg} fillOpacity={down ? 0 : 1} stroke={down ? C.warn : C.line} strokeWidth={1.2} strokeDasharray="4 4" />
        {down ? (
          <g>
            <Label x={SLOT.w / 2} y={slotY + 23} size={14} weight={700} color={C.warn}>
              停止
            </Label>
            <Label x={SLOT.w / 2} y={slotY + 42} size={12.5} color={C.warn}>
              故障・スケールイン
            </Label>
          </g>
        ) : (
          s.slot && (
            <Label x={SLOT.w / 2} y={slotY + SLOT.h / 2 + 4.5} size={12.5} weight={s.slot.tone === 'warn' ? 700 : 400} color={s.slot.tone === 'warn' ? C.warn : C.fg}>
              {s.slot.text}
            </Label>
          )
        )}
      </motion.g>
      {down && <Cross cx={s.x + s.w - 4} cy={SRV.y + 2} />}
    </motion.g>
  )
}

/** 線の上を流れる丸（A のリクエスト） */
function Dot({ pts, delay, k }: { pts: [number, number][]; delay: number; k: number }) {
  if (!k) return null
  const seg = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]))
  const total = seg.reduce((a, b) => a + b, 0)
  let acc = 0
  const times = [0, ...seg.map((d) => (acc += d) / total)]
  const duration = 1.1
  return (
    <motion.g
      initial={{ x: pts[0][0], y: pts[0][1], opacity: 0 }}
      animate={{ x: pts.map((p) => p[0]), y: pts.map((p) => p[1]), opacity: [0, 1, 1, 0] }}
      transition={{
        x: { duration, delay, times, ease: 'linear' },
        y: { duration, delay, times, ease: 'linear' },
        opacity: { duration, delay, times: [0, 0.08, 0.9, 1] },
      }}
    >
      <circle r={9} fill={C.accent} stroke={C.bg} strokeWidth={1.5} />
      <text y={4.5} textAnchor="middle" fontSize={12} fontWeight={700} fill={C.bg}>
        A
      </text>
    </motion.g>
  )
}

/** 下の枠に出す注記（コマ 1〜3） */
function Note({ tone, title, body }: { tone: Tone; title: string; body: string }) {
  return (
    <g>
      <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={10} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.8} strokeDasharray="7 4" />
      <Label x={CX} y={NOTE.y + 29} size={14} weight={700}>
        {title}
      </Label>
      <Label x={CX} y={NOTE.y + 51} size={13}>
        {body}
      </Label>
    </g>
  )
}

const ALB_SUB = [
  'リクエストを振り分ける（今回はサーバー 1 へ）',
  'スティッキーセッション：Cookie を見て同じサーバーへ',
  'サーバー 1 が消えたので、サーバー 2 へ送る',
  'リクエストを振り分ける（どちらへ送ってもよい）',
  'サーバー 2 へ送る',
  'どのサーバーへ送っても同じ → 均等に振り分けられる',
]

export default function StatelessSession({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(5, step))
  const stateful = s <= 2
  const servers = serversOf(s)
  const cacheOn = s >= 3

  // カードの位置：コマ 1〜2 はサーバー 1 の中、コマ 3 で消え、コマ 4〜 は ElastiCache の中
  const card =
    s <= 2
      ? { x: slotX(TWO[0]), y: slotY + 3, visible: s < 2 }
      : { x: CARD_IN_EC.x, y: CARD_IN_EC.y, visible: true }

  const albPath = (cx: number) => `M${CX} ${ALB.y + ALB.h}V${SPLIT_Y}H${cx}V${SRV.y - 3}`
  const dotPts = (cx: number): [number, number][] => [
    [CX, USER.cy + 24],
    [CX, ALB.y],
    [CX, ALB.y + ALB.h],
    [CX, SPLIT_Y],
    [cx, SPLIT_Y],
    [cx, SRV.y - 6],
  ]

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="セッションをサーバーの中に持つと、そのサーバーが消えたときにログインが切れる。セッションを Amazon ElastiCache に出すと、どのサーバーからも同じ場所で読めるので、サーバーを増減・入れ替えしてもログインしたまま続けられる"
      >
        {/* ---------- 見出しの帯 ---------- */}
        <rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} rx={10} fill={stateful ? C.amberSoft : C.okSoft} stroke={stateful ? C.amber : C.ok} strokeWidth={1.8} />
        <Label x={CX} y={HEAD.y + 23} size={15} weight={700}>
          {stateful ? '前半：セッションをサーバーに持つ（ステートフル）' : '後半：セッションを外に出す（ステートレス）'}
        </Label>

        {/* ---------- 利用者 A ---------- */}
        <Person cx={USER.cx} cy={USER.cy} />
        <circle cx={USER.cx + 17} cy={USER.cy + 14} r={10} fill={C.accent} />
        <Label x={USER.cx + 17} y={USER.cy + 18.5} size={12} weight={700} color={C.bg}>
          A
        </Label>
        <Label x={USER.cx - 26} y={USER.cy + 8} size={14} weight={700} anchor="end">
          利用者 A
        </Label>
        <Label x={USER.cx - 26} y={USER.cy + 26} size={12.5} anchor="end" color={C.muted}>
          {s === 0 ? 'ログインする' : 'リクエストを送る'}
        </Label>
        <line x1={CX} y1={USER.cy + 24} x2={CX} y2={ALB.y - 3} stroke={C.fg} strokeWidth={2} markerEnd="url(#arrow)" />

        {/* 吹き出し（コマ 3・5） */}
        {s === 2 && (
          <motion.g key="b2" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 1.0 * k }}>
            <Bubble lines={['ログインし直してください', 'サーバー 2 に A のセッションが無い']} tone="warn" />
          </motion.g>
        )}
        {s === 4 && (
          <motion.g key="b4" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 1.0 * k }}>
            <Bubble lines={['ログインのまま', 'カートの中身もそのまま']} tone="ok" />
          </motion.g>
        )}

        {/* ---------- ALB ---------- */}
        <rect x={ALB.x} y={ALB.y} width={ALB.w} height={ALB.h} rx={10} fill={s === 1 ? C.amberSoft : C.panel} stroke={s === 1 ? C.amber : C.line} strokeWidth={s === 1 ? 2.5 : 1.5} />
        <Label x={CX} y={ALB.y + 22} size={15} weight={700}>
          Application Load Balancer（ALB）
        </Label>
        <Label x={CX} y={ALB.y + 42} size={12.5} weight={s === 1 || s === 5 ? 700 : 400}>
          {ALB_SUB[s]}
        </Label>

        {/* ---------- ALB からサーバーへの線 ---------- */}
        {servers.map((sv) => {
          const cx = srvCX(sv)
          return (
            <motion.path
              key={`${servers.length}-${sv.name}`}
              d={albPath(cx)}
              fill="none"
              stroke={sv.hot ? C.accent : C.line}
              strokeWidth={sv.hot ? 3 : 1.8}
              strokeDasharray={sv.off ? '5 4' : undefined}
              markerEnd={sv.off ? undefined : `url(#${sv.hot ? 'arrow-accent' : 'arrow'})`}
              initial={{ opacity: k ? 0 : 1 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3 * k }}
            />
          )
        })}
        {/* コマ 2：Cookie の印と「いつも同じサーバーへ」。
            線の上に載せる札なので、半透明で残らないよう、このコマだけ描く（動きを減らす設定では、ふわっと出さずにすぐ出す） */}
        {s === 1 && (
          <motion.g key="cookie" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k }}>
            <Token x={(CX + srvCX(TWO[0])) / 2} y={SPLIT_Y} label="Cookie" tone="amber" w={60} h={22} />
          </motion.g>
        )}
        <Show on={s === 1} k={k} delay={0.4}>
          <Label x={srvCX(TWO[0]) - 9} y={SRV.y - 12} size={13} weight={700} anchor="end" color={C.amber}>
            いつも同じサーバーへ
          </Label>
        </Show>

        {/* ---------- サーバー ---------- */}
        {servers.map((sv) => (
          <Server key={sv.name} s={sv} k={k} />
        ))}

        {/* ---------- サーバー → ElastiCache の線 ---------- */}
        {cacheOn &&
          servers.map((sv) => {
            if (!sv.cache) return null
            const cx = srvCX(sv)
            const dead = sv.state === 'down'
            return (
              <motion.g key={`c-${servers.length}-${sv.name}`} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: dead ? 0.5 : 1 }} transition={{ duration: 0.3 * k, delay: 0.3 * k }}>
                <line
                  x1={cx}
                  y1={SRV.y + SRV.h}
                  x2={cx}
                  y2={EC.y - 3}
                  stroke={sv.cache.strong ? C.accent : dead ? C.line : C.info}
                  strokeWidth={sv.cache.strong ? 3.5 : 1.8}
                  strokeDasharray={sv.cache.strong ? undefined : '6 4'}
                  markerEnd={dead ? undefined : `url(#${sv.cache.strong ? 'arrow-accent' : 'arrow-info'})`}
                  markerStart={dead || sv.cache.strong ? undefined : 'url(#arrow-info)'}
                />
                {sv.cache.text && (
                  <Label x={cx + 8} y={(SRV.y + SRV.h + EC.y) / 2 + 4} size={12.5} anchor="start" weight={sv.cache.strong ? 700 : 400} color={sv.cache.strong ? C.accent : C.info}>
                    {sv.cache.text}
                  </Label>
                )}
              </motion.g>
            )
          })}

        {/* ---------- 下の枠：注記（コマ 1〜3）／Amazon ElastiCache（コマ 4〜） ---------- */}
        {s === 0 && <Note tone="info" title="セッション ＝ 利用者ごとの一時的な情報（ログイン状態・カートの中身など）" body="ここではサーバー 1 のメモリの中にだけある" />}
        {s === 1 && <Note tone="amber" title="スティッキーセッション：同じ利用者を同じサーバーへ" body="ALB が Cookie で利用者を見分ける。負荷が偏ることがある" />}
        {s === 2 && <Note tone="warn" title="問題：セッションがサーバー 1 の中にしか無かった" body="サーバーが消えると、セッションもいっしょに消える" />}
        <Show on={cacheOn} k={k}>
          <rect x={EC.x} y={EC.y} width={EC.w} height={EC.h} rx={10} fill={s === 3 ? C.accentSoft : C.panel} stroke={s >= 3 ? C.accent : C.line} strokeWidth={s === 3 || s === 4 ? 3 : 1.8} />
          <Label x={EC.x + 16} y={EC.y + 24} size={14} weight={700} anchor="start">
            Amazon ElastiCache
          </Label>
          <Label x={EC.x + 16} y={EC.y + 43} size={12.5} anchor="start">
            セッションの置き場所（外に出す）
          </Label>
          <Label x={EC.x + 16} y={EC.y + 61} size={12.5} anchor="start" color={C.muted}>
            Amazon DynamoDB でもよい
          </Label>
        </Show>

        {/* ---------- セッションのカード ---------- */}
        <SessionCard x={card.x} y={card.y} visible={card.visible} k={k} />

        {/* ---------- 流れる丸（A のリクエスト） ---------- */}
        {s !== 3 && (
          <g key={`dots-${s}`}>
            {servers
              .filter((sv) => sv.hot)
              .map((sv, i) => (
                <Dot key={sv.name} pts={dotPts(srvCX(sv))} delay={0.2 + i * 0.3} k={k} />
              ))}
          </g>
        )}

        {/* ---------- まとめ（最後のコマ） ---------- */}
        <Show on={s === 5} k={k} delay={0.6}>
          <rect x={SUM.x} y={SUM.y} width={SUM.w} height={SUM.h} rx={10} fill={C.okSoft} stroke={C.ok} strokeWidth={2} />
          <Label x={SUM.x + SUM.w / 2} y={SUM.y + 21} size={14} weight={700}>
            まとめ：状態を持たせない
          </Label>
          <Label x={SUM.x + SUM.w / 2} y={SUM.y + 41} size={13}>
            台数を自由に増減・入れ替えできる
          </Label>
          <Label x={SUM.x + SUM.w / 2} y={SUM.y + 59} size={13}>
            負荷も均等に分かれる
          </Label>
        </Show>
      </Svg>
    </div>
  )
}
