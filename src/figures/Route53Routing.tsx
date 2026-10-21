import { motion, useReducedMotionConfig } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * Amazon Route 53 のルーティングポリシー（5コマ）。
 * 0 利用者が www.example.com を問い合わせ、Route 53 がポリシーに従って答えを決める（東京の ALB）
 * → 1 加重：東京の ALB に 90、新しい版に 10 → 10 枚の札が 9 枚と 1 枚に分かれる
 * → 2 レイテンシー：日本・アメリカの 2 人の利用者に、それぞれ遅延の小さいリージョンの答え
 * → 3 フェイルオーバー：ヘルスチェックが東京（プライマリ）の異常を見つけ、大阪（セカンダリ）の答えに切り替わる
 * → 4 まとめ：TTL の間は前の答えを使い続ける。3 つのポリシーを表にまとめる
 *
 * 上から下へ：利用者（吹き出し）→ Amazon Route 53（電話帳の形。ポリシー名のチップ）→ 答えの候補のバー（横長。縦に積む）。
 * バーは「そのコマで使うもの」だけを 2 つの枡に出す（枡 0 は東京の ALB、枡 1 はコマごとに変わる）。
 * 返す答えは太枠＋左の通り道に「この答えを返す」の文字。最後のコマは枡 1 の場所に 3 行の表を出す。
 * 地図は使わず、スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560

// ---- 利用者 ----
const USER_Y = 10
const USER1_X = 110
/** 2 人目の人。1 人目の吹き出し（右端 約 312）と、胴の左の線のあいだを 10 ほどあける */
const USER2_X = 336
/** 人の名前（ベースライン USER_Y + 57）の字の下から 6 ほど下で矢印を始める */
const USER_NAME_Y = USER_Y + 57
const USER_ARROW_Y1 = USER_Y + 66
/** 吹き出しと補足文の左端（人の x から右へ。名前「利用者」と補足文がつながって読めないよう間をあける） */
const BUBBLE_DX = 30

// ---- Amazon Route 53（電話帳） ----
/** 見出し「Amazon Route 53 ＋説明」が右のページの端の線にかからない幅（中心は図の中央 280） */
const R53 = { x: 70, y: 118, w: 420, h: 86 }
const SPINE_W = 16
const R53_TX = R53.x + SPINE_W + 14

// ---- 答えへの通り道（左の縦の線と、バーへの枝） ----
const LANE_X = 30
/** 枝の上の文字（「この答えを返す」など）の左端。右のバーの左端と 8 以上あける */
const BRANCH_TX = LANE_X + 6
const TRUNK_X = 124
const LANE_TOP = R53.y + R53.h + 14
const BRANCH_DY = 34

// ---- 答えの候補のバー ----
const BAR_X = 140
const BAR_W = W - 12 - BAR_X
const BAR_H = 62
const SLOT_GAP = 14
const slotY = (i: number) => 238 + i * (BAR_H + SLOT_GAP)
const BAR_TX = BAR_X + 14
const BAR_TR = BAR_X + BAR_W - 14

// ---- 札（問い合わせ）----
const CARD_W = 22
const CARD_H = 22
const CARD_STEP = 26
const CARDS = Array.from({ length: 10 }, (_, i) => i)

// ---- 注記（コマ 1〜4）と、まとめの表（コマ 5） ----
const NOTE = { x: LANE_X, y: 394, w: W - 12 - LANE_X, h: 50 }
const TABLE_Y = slotY(1)
const TABLE_ROW = 27
const SUMMARY_Y = TABLE_Y + TABLE_ROW * 4 + 24
const H = SUMMARY_Y + 32

const POLICIES = ['加重', 'レイテンシー', 'フェイルオーバー']

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'


/** そのコマから出す部品（あとのコマでも残す） */
function Fade({ show, k, delay = 0, children }: { show: boolean; k: number; delay?: number; children: ReactNode }) {
  if (!show) return null
  return (
    <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: delay * k }}>
      {children}
    </motion.g>
  )
}

/** 人の形（頭と胴）。下に名前 */
function Person({ x, y, label, on }: { x: number; y: number; label: string; on: boolean }) {
  const color = on ? C.accent : C.fg
  return (
    <g>
      <circle cx={x} cy={y + 9} r={8} fill={C.bg} stroke={color} strokeWidth={2} />
      <path d={`M${x - 12} ${y + 40}v-9q0 -12 12 -12q12 0 12 12v9z`} fill={C.bg} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Label x={x} y={USER_NAME_Y - USER_Y + y} size={13} weight={700} color={on ? C.accent : C.fg}>
        {label}
      </Label>
    </g>
  )
}

/**
 * 吹き出し（角の丸い札）。x は左端、cy は中心。
 * 幅は textWidth ＋左右 15。「www.example.com」の太字の w・m は実機で textWidth の見積もり（0.64em）より広く、
 * 実測で約 10 はみ出す分を見込んで、左右の余白を多めにとる（実機でも字と線のあいだが 8 以上残る）
 */
function Bubble({ x, cy, text, on }: { x: number; cy: number; text: string; on: boolean }) {
  const w = Math.ceil(textWidth(text, 13, true)) + 30
  return (
    <g>
      <path d={`M${x} ${cy - 6}l-7 6l7 6z`} fill={on ? C.accentSoft : C.panel} stroke={on ? C.accent : C.line} strokeWidth={1.4} />
      <rect x={x} y={cy - 13} width={w} height={26} rx={8} fill={on ? C.accentSoft : C.panel} stroke={on ? C.accent : C.line} strokeWidth={on ? 1.8 : 1.2} />
      <Label x={x + w / 2} y={cy + 4.5} size={13} weight={700} color={on ? C.fg : C.muted}>
        {text}
      </Label>
    </g>
  )
}

/** チップ（ポリシー名・重み・遅延・プライマリなど）。right が true なら x は右端 */
function Chip({ x, y, text, active, tone = 'accent', right = false, muted = false }: { x: number; y: number; text: string; active: boolean; tone?: Tone; right?: boolean; muted?: boolean }) {
  const w = chipW(text)
  const x0 = right ? x - w : x
  return (
    <g>
      <rect x={x0} y={y} width={w} height={24} rx={12} fill={active ? C[`${tone}Soft` as const] : C.bg} stroke={active ? C[tone] : C.line} strokeWidth={active ? 1.8 : 1.2} />
      <Label x={x0 + w / 2} y={y + 16.5} size={13} weight={700} color={active || !muted ? C.fg : C.muted}>
        {text}
      </Label>
    </g>
  )
}
/** チップの幅：文字の見積もり＋左右 12 ずつ（丸い端でも字と枠のあいだが 4 以上残る） */
const chipW = (text: string) => Math.ceil(textWidth(text, 13, true)) + 24

/** ✓ か × の印 */
function Mark({ cx, cy, ok }: { cx: number; cy: number; ok: boolean }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill={ok ? C.okSoft : C.warnSoft} stroke={ok ? C.ok : C.warn} strokeWidth={2} />
      {ok ? (
        <path d={`M${cx - 4} ${cy}l3 3l5 -6`} fill="none" stroke={C.ok} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d={`M${cx - 4} ${cy - 4}l8 8M${cx + 4} ${cy - 4}l-8 8`} stroke={C.warn} strokeWidth={2.2} strokeLinecap="round" />
      )}
    </g>
  )
}

/** 時計の印 */
function Clock({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round">
      <circle cx={cx} cy={cy} r={8} />
      <path d={`M${cx} ${cy - 5}V${cy}H${cx + 4}`} />
    </g>
  )
}

/** 答えの候補のバー（横長）。answer＝この答えを返す（太枠）、bad＝異常 */
function Bar({ y, title, chip, chipTone = 'accent', answer, bad = false, children }: { y: number; title: string; chip?: string; chipTone?: Tone; answer: boolean; bad?: boolean; children?: ReactNode }) {
  const stroke = answer ? C.accent : bad ? C.warn : C.line
  const fill = answer ? C.accentSoft : bad ? C.warnSoft : C.panel
  return (
    <g>
      <motion.rect x={BAR_X} y={y} width={BAR_W} height={BAR_H} rx={10} fill={fill} stroke={stroke} initial={false} animate={{ strokeWidth: answer ? 3 : 1.5 }} transition={{ duration: 0.3 }} />
      <Label x={BAR_TX} y={y + 24} size={15} weight={700} anchor="start">
        {title}
      </Label>
      {chip && <Chip x={BAR_TR} y={y + 7} text={chip} active tone={chipTone} right />}
      {children}
    </g>
  )
}

/** 通り道の枝（左の縦の線からバーの左端へ）と、その上の文字 */
function Branch({ y, state }: { y: number; state: 'answer' | 'no' | 'wait' }) {
  const ly = y + BRANCH_DY
  const color = state === 'answer' ? C.accent : state === 'no' ? C.warn : C.line
  return (
    <g>
      <line
        x1={LANE_X}
        y1={ly}
        x2={BAR_X - 3}
        y2={ly}
        stroke={color}
        strokeWidth={state === 'answer' ? 3 : 1.8}
        strokeDasharray={state === 'answer' ? undefined : '6 5'}
        markerEnd={state === 'answer' ? 'url(#arrow-accent)' : undefined}
      />
      <Label x={BRANCH_TX} y={ly - 10} size={13} anchor="start" weight={700} color={state === 'answer' ? C.accent : state === 'no' ? C.warn : C.muted}>
        {state === 'answer' ? 'この答えを返す' : state === 'no' ? '× 返さない' : '待機'}
      </Label>
    </g>
  )
}

/** ヘルスチェックの行（バーの 2 行目） */
/** ヘルスチェックの行の部品の x（文字の幅を見積もって、それぞれ 8 以上あける） */
const HEALTH_MARK_X = BAR_TX + textWidth('ヘルスチェック：', 13) + 8 + 10
const HEALTH_STATE_X = HEALTH_MARK_X + 8 + 6

/**
 * 「正常／異常」と補足（after）は 1 つの text に続けて書く（言葉がばらけて見えないように）。
 * 補足が全角の「（」で始まるときは、字の左の空き（約半角）がそのまま間になるので dx を付けない。それ以外（→ など）は 8 あける
 */
function Health({ y, ok, after }: { y: number; ok: boolean; after?: string }) {
  const cy = y + 44
  return (
    <g>
      <Label x={BAR_TX} y={cy + 4.5} size={13} anchor="start">
        ヘルスチェック：
      </Label>
      <Mark cx={HEALTH_MARK_X} cy={cy} ok={ok} />
      <text x={HEALTH_STATE_X} y={cy + 4.5} fontSize={13} fontWeight={700} fill={ok ? C.ok : C.warn}>
        {ok ? '正常' : '異常'}
        {after && (
          <tspan dx={after.startsWith('（') ? 0 : 8} fontWeight={400} fill={C.fg}>
            {after}
          </tspan>
        )}
      </text>
    </g>
  )
}

/** コマ 1〜4 の注記（2 行） */
const NOTES: [string, string][] = [
  ['ルーティングポリシー＝「どの答えを返すか」の決まり', '次のコマから、加重・レイテンシー・フェイルオーバーの 3 つを見る'],
  ['問い合わせの回数が多いほど 9：1 に近づく（毎回ちょうどではない）', '使いどころ：新しい版を一部の利用者にだけ試す（カナリアリリース）'],
  ['決め手は測った遅延。地理的な距離そのものではない', '使いどころ：世界の利用者に、いちばん速く応答できるリージョンから返す'],
  ['ヘルスチェック：決めた間隔で応答を確かめ、続けて失敗すると異常と判定する', '異常のあいだはセカンダリの答えを返し、回復すればプライマリに戻る'],
]

/** まとめの表（コマ 5） */
const TABLE: [string, string][] = [
  ['加重', '割合（重み。例：90 対 10）'],
  ['レイテンシー', '遅延（応答が速いリージョン）'],
  ['フェイルオーバー', '正常かどうか（ヘルスチェック）'],
]

export default function Route53Routing({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(4, step))

  // フェイルオーバーのコマ：少し待ってから東京のヘルスチェックが × になる
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (s !== 3) {
      setFailed(false)
      return
    }
    if (!k) {
      setFailed(true)
      return
    }
    const t = setTimeout(() => setFailed(true), 900)
    return () => clearTimeout(t)
  }, [s, k])

  const twoBars = s >= 1 && s <= 3
  const trunk = `M${TRUNK_X} ${R53.y + R53.h}V${LANE_TOP}H${LANE_X}V${slotY(twoBars ? 1 : 0) + BRANCH_DY}`
  const activePolicy = twoBars ? s - 1 : -1

  // 枡 0（東京の ALB）の状態
  const tokyoAnswer = s === 3 ? !failed : true
  const tokyoChip = s === 1 ? '重み 90' : s === 2 ? '遅延：小' : s === 3 ? 'プライマリ' : undefined
  const tokyoBranch: 'answer' | 'no' = tokyoAnswer ? 'answer' : 'no'

  // ポリシー名のチップの x（「ポリシー：」の右に並べる）
  const policyX0 = R53_TX + Math.ceil(textWidth('ポリシー：', 13, true)) + 10

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Amazon Route 53 のルーティングポリシー：利用者が www.example.com を問い合わせると、加重・レイテンシー・フェイルオーバーの決まりに従って、東京の ALB・東京の新しい版・バージニア北部の ALB・大阪の ALB のどの答えを返すかが変わる。答えは TTL の間キャッシュされる"
      >
        {/* ---------- 利用者 ---------- */}
        <Person x={USER1_X} y={USER_Y} label={s === 2 ? '日本の利用者' : '利用者'} on={s === 0 || s === 2} />
        <Bubble x={USER1_X + BUBBLE_DX} cy={USER_Y + 20} text="www.example.com は？" on={s === 0 || s === 2} />
        <line
          x1={USER1_X}
          y1={USER_ARROW_Y1}
          x2={USER1_X}
          y2={R53.y - 3}
          stroke={s === 0 || s === 2 ? C.accent : C.line}
          strokeWidth={s === 0 || s === 2 ? 3 : 1.8}
          markerEnd={`url(#${s === 0 || s === 2 ? 'arrow-accent' : 'arrow'})`}
        />
        {s === 2 && (
          <Fade show k={k}>
            <Person x={USER2_X} y={USER_Y} label="アメリカの利用者" on />
            <Bubble x={USER2_X + BUBBLE_DX} cy={USER_Y + 20} text="www.example.com は？" on />
            <line x1={USER2_X} y1={USER_ARROW_Y1} x2={USER2_X} y2={R53.y - 3} stroke={C.accent} strokeWidth={3} markerEnd="url(#arrow-accent)" />
          </Fade>
        )}
        {s !== 2 && (
          <Label x={USER1_X + BUBBLE_DX} y={USER_NAME_Y} size={12.5} anchor="start" color={C.muted}>
            {s === 1 ? '同じ名前を 10 回問い合わせる' : '名前（ドメイン名）を問い合わせる'}
          </Label>
        )}

        {/* ---------- Amazon Route 53（電話帳の形） ---------- */}
        <rect x={R53.x} y={R53.y} width={R53.w} height={R53.h} rx={8} fill={s === 0 ? C.accentSoft : C.panel} stroke={s === 0 ? C.accent : C.line} strokeWidth={s === 0 ? 3 : 1.5} />
        {/* 背表紙 */}
        <path d={`M${R53.x + 8} ${R53.y}h${SPINE_W - 8}v${R53.h}h${-(SPINE_W - 8)}a8 8 0 0 1 -8 -8v${-(R53.h - 16)}a8 8 0 0 1 8 -8z`} fill={s === 0 ? C.accent : C.line} />
        {/* ページの端（右側の細い線） */}
        {[0, 1, 2].map((i) => (
          <line key={i} x1={R53.x + R53.w - 9 + i * 3} y1={R53.y + 6} x2={R53.x + R53.w - 9 + i * 3} y2={R53.y + R53.h - 6} stroke={C.line} strokeWidth={1} />
        ))}
        <text x={R53_TX} y={R53.y + 27} fontSize={15} fontWeight={700} fill={C.fg}>
          Amazon Route 53
          <tspan dx={8} fontSize={12.5} fontWeight={400} fill={C.muted}>
            名前を聞かれて、答えを返す（DNS）
          </tspan>
        </text>
        <Label x={R53_TX} y={R53.y + 69} size={13} anchor="start" weight={700}>
          ポリシー：
        </Label>
        {POLICIES.map((p, i) => {
          const x = policyX0 + POLICIES.slice(0, i).reduce((a, q) => a + chipW(q) + 6, 0)
          const active = i === activePolicy || s === 4
          return <Chip key={p} x={x} y={R53.y + 52} text={p} active={active} muted={!active} />
        })}

        {/* ---------- 通り道（左の縦の線） ---------- */}
        <motion.path d={trunk} fill="none" stroke={C.line} strokeWidth={1.8} strokeLinejoin="round" initial={false} animate={{ d: trunk }} transition={{ duration: 0.3 * k }} />
        {/* 通り道の横の線（LANE_TOP）の下に、字の上を 4 以上あけて置く */}
        <Label x={LANE_X + 8} y={LANE_TOP + 15} size={11} anchor="start" color={C.muted}>
          答え
        </Label>

        {/* ---------- 枡 0：東京リージョンの ALB ---------- */}
        <Branch y={slotY(0)} state={tokyoBranch} />
        <Bar y={slotY(0)} title="東京リージョンの ALB" chip={tokyoChip} chipTone={s === 3 ? 'info' : 'accent'} answer={tokyoAnswer} bad={s === 3 && failed}>
          {s === 0 && (
            <Label x={BAR_TX} y={slotY(0) + 49} size={13} anchor="start">
              答え：この ALB のアドレス（エイリアスレコード）
            </Label>
          )}
          {s === 1 && (
            <Fade show k={k} delay={0.8}>
              <Label x={BAR_TX + 9 * CARD_STEP + 6} y={slotY(0) + 49} size={13} anchor="start" weight={700}>
                → 9 枚（約 9 割）
              </Label>
            </Fade>
          )}
          {s === 2 && (
            <Label x={BAR_TX} y={slotY(0) + 49} size={13} anchor="start">
              日本の利用者に返す（東京のほうが遅延が小さい）
            </Label>
          )}
          {s === 3 && <Health y={slotY(0)} ok={!failed} after={failed ? '（応答が返らない）' : undefined} />}
          {s === 4 && (
            <g>
              <Clock cx={BAR_TX + 9} cy={slotY(0) + 44} color={C.amber} />
              <Label x={BAR_TX + 24} y={slotY(0) + 49} size={13} anchor="start" weight={700}>
                TTL の間は前の答えを使い続ける
              </Label>
            </g>
          )}
        </Bar>

        {/* ---------- 枡 1：コマごとに変わる ---------- */}
        {s === 0 && (
          <g>
            <rect x={BAR_X} y={slotY(1)} width={BAR_W} height={BAR_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="6 4" />
            <Label x={BAR_TX} y={slotY(1) + 28} size={13} anchor="start" color={C.muted}>
              ほかの答えの候補（新しい版・ほかのリージョン など）
            </Label>
            <Label x={BAR_TX} y={slotY(1) + 48} size={12.5} anchor="start" color={C.muted}>
              どれを返すかは、ポリシーで決まる
            </Label>
          </g>
        )}
        {s === 1 && (
          <Fade key="weighted" show k={k}>
            <Branch y={slotY(1)} state="answer" />
            <Bar y={slotY(1)} title="東京の新しい版" chip="重み 10" answer>
              <Fade show k={k} delay={0.8}>
                <Label x={BAR_TX + CARD_STEP + 6} y={slotY(1) + 49} size={13} anchor="start" weight={700}>
                  → 1 枚（約 1 割）
                </Label>
              </Fade>
            </Bar>
          </Fade>
        )}
        {s === 2 && (
          <Fade key="latency" show k={k}>
            <Branch y={slotY(1)} state="answer" />
            <Bar y={slotY(1)} title="バージニア北部リージョンの ALB" chip="遅延：小" answer>
              <Label x={BAR_TX} y={slotY(1) + 49} size={13} anchor="start">
                アメリカの利用者に返す（バージニアのほうが遅延が小さい）
              </Label>
            </Bar>
          </Fade>
        )}
        {s === 3 && (
          <Fade key="failover" show k={k}>
            <Branch y={slotY(1)} state={failed ? 'answer' : 'wait'} />
            <Bar y={slotY(1)} title="大阪リージョンの ALB" chip="セカンダリ" chipTone="info" answer={failed}>
              <Health y={slotY(1)} ok after={failed ? '→ こちらの答えに切り替わる' : undefined} />
            </Bar>
          </Fade>
        )}

        {/* ---------- 札（問い合わせ 10 枚）：Route 53 から 2 つのバーへ ---------- */}
        {CARDS.map((i) => {
          const home = { x: R53.x + R53.w / 2, y: R53.y + R53.h / 2 }
          const target = s === 1 ? (i < 9 ? { x: BAR_TX + CARD_W / 2 + i * CARD_STEP, y: slotY(0) + 44 } : { x: BAR_TX + CARD_W / 2, y: slotY(1) + 44 }) : home
          const visible = s === 1
          return (
            <motion.g
              key={i}
              initial={false}
              animate={{ x: target.x - CARD_W / 2, y: target.y - CARD_H / 2, opacity: visible ? 1 : 0 }}
              transition={{ duration: 0.6 * k, delay: visible ? (0.1 + i * 0.05) * k : 0, ease: 'easeInOut' }}
            >
              <rect width={CARD_W} height={CARD_H} rx={4} fill={C.accent} />
              <text x={CARD_W / 2} y={CARD_H / 2 + 4.5} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.bg}>
                問
              </text>
            </motion.g>
          )
        })}

        {/* ---------- 注記（コマ 1〜4） ---------- */}
        {s <= 3 && (
          <Fade key={`note-${s}`} show k={k} delay={0.3}>
            <rect x={NOTE.x} y={NOTE.y} width={NOTE.w} height={NOTE.h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
            <Label x={NOTE.x + 14} y={NOTE.y + 21} size={12.5} anchor="start" weight={700}>
              {NOTES[s][0]}
            </Label>
            <Label x={NOTE.x + 14} y={NOTE.y + 40} size={12.5} anchor="start" color={C.fg}>
              {NOTES[s][1]}
            </Label>
          </Fade>
        )}

        {/* ---------- まとめの表（コマ 5） ---------- */}
        {s === 4 && (
          <Fade key="summary" show k={k} delay={0.3}>
            <rect x={BAR_X} y={TABLE_Y} width={BAR_W} height={TABLE_ROW * 4} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
            <Label x={BAR_TX} y={TABLE_Y + 19} size={12.5} anchor="start" color={C.muted}>
              ポリシー
            </Label>
            <Label x={BAR_TX + 160} y={TABLE_Y + 19} size={12.5} anchor="start" color={C.muted}>
              何で決めるか
            </Label>
            <line x1={BAR_X + 8} y1={TABLE_Y + TABLE_ROW} x2={BAR_X + BAR_W - 8} y2={TABLE_Y + TABLE_ROW} stroke={C.line} strokeWidth={1} />
            {TABLE.map(([p, how], i) => (
              <g key={p}>
                <Label x={BAR_TX} y={TABLE_Y + TABLE_ROW * (i + 1) + 19} size={13} anchor="start" weight={700}>
                  {p}
                </Label>
                <Label x={BAR_TX + 160} y={TABLE_Y + TABLE_ROW * (i + 1) + 19} size={13} anchor="start">
                  {how}
                </Label>
              </g>
            ))}
            <Label x={LANE_X} y={SUMMARY_Y} size={13} anchor="start" weight={700}>
              名前は同じでも、ポリシーで答えが変わる
            </Label>
            <Label x={LANE_X} y={SUMMARY_Y + 20} size={12.5} anchor="start">
              答えは TTL の間キャッシュされるので、切り替えは少し遅れて広がる
            </Label>
          </Fade>
        )}
      </Svg>
    </div>
  )
}
