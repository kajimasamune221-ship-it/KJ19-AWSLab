import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * KMS のエンベロープ暗号化（5コマ）。
 * 0 AWS KMS の金庫の中に KMS キー（鍵を守る鍵）。KMS の外に出ない
 * → 1 アプリが KMS にデータキーを作ってもらう（GenerateDataKey）。平文のデータキーと、暗号化したデータキーの2つが返る
 * → 2 平文のデータキーでデータを暗号化し、平文のデータキーはすぐ消す
 * → 3 暗号化したデータと暗号化したデータキーを一緒に保存する（封筒に入れるイメージ）
 * → 4 復号：暗号化したデータキーを KMS に送って平文に戻してもらい（Decrypt）、それでデータを復号する。鍵を使った記録は CloudTrail に残る
 *
 * 左の列に AWS KMS（金庫の中に KMS キー）と AWS CloudTrail、右の列にアプリケーションと保存先（Amazon S3 など）。
 * あいだの帯に KMS とのやり取りの横の矢印と文字を置く。データキー（小さな鍵）・暗号化したデータキー（封筒に入った鍵）・
 * 暗号化したデータ（錠のかかった箱）・データ（平文の紙）は、絵に必ず名前の文字を添え、コマごとに位置を動かして流れを見せる。
 * スマホでも横にスクロールしない幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560

const KMS = { x: 8, y: 8, w: 142, h: 262 }
const SAFE = { x: 20, y: 42, w: 118, h: 124 }
const APP = { x: 270, y: 8, w: 282, h: 262 }
const LANE_L = KMS.x + KMS.w // 150
const LANE_R = APP.x // 270
const LANE_C = (LANE_L + LANE_R) / 2

const STORE = { x: 270, y: 306, w: 282, h: 190 }
const ENV = { x: 282, y: 344, w: 260, h: 140 }
const TRAIL = { x: 8, y: 306, w: 142, h: 190 }
const H = STORE.y + STORE.h + 8

/** 品物の置き場所（中心）。アプリの中は 2 列 × 2 行、保存先は封筒の中に 2 つ */
const COL1 = 340
const COL2 = 480
const ROW1 = 106
const ROW2 = 198
const ICON_DY = -10 // 絵の中心は置き場所より少し上
const ARROW_Y1 = ROW1 + ICON_DY
const ARROW_Y2 = ROW2 + ICON_DY
/** データ（平文）の紙の下端と、暗号化したデータの箱の上端。暗号化・復号の縦の矢印はこのあいだを通す（文字に刺さらないよう、データ（平文）の名前は紙の上に置く） */
const DATA_BOTTOM = ROW1 + ICON_DY + 17
const EDATA_TOP = ROW2 + ICON_DY - 12
const ST_Y = 410
const ST_X1 = 352
const ST_X2 = 478
const IN_KMS: [number, number] = [79, 104]
const SAVE_X = 415
/** 丸い札の幅：文字の幅（textWidth）＋左右 10（丸い端でも字と線のあいだが 8 ほど残る） */
const pillW = (t: string, size: number) => textWidth(t, size, true) + 20
const ERASE_W = pillW('使ったらすぐ消す', 12)
const DONE_W = pillW('○ 復号できた', 12)

/* ---------- 絵 ---------- */

/** 鍵（左が持ち手の輪）。s は大きさ */
function KeyShape({ color, s = 1 }: { color: string; s?: number }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.8 * Math.min(1, s + 0.2)} strokeLinecap="round" transform={`scale(${s})`}>
      <circle cx={-9} cy={0} r={7} />
      <line x1={-2} y1={0} x2={16} y2={0} />
      <line x1={9} y1={0} x2={9} y2={6} />
      <line x1={15} y1={0} x2={15} y2={6} />
    </g>
  )
}

/** 紙（平文のデータ） */
function DocShape() {
  return (
    <g>
      <path d="M-13 -17H6L13 -10V17H-13Z" fill={C.bg} stroke={C.fg} strokeWidth={2} strokeLinejoin="round" />
      <path d="M6 -17V-10H13" fill="none" stroke={C.fg} strokeWidth={1.6} strokeLinejoin="round" />
      {[-5, 1, 7].map((y) => (
        <line key={y} x1={-8} y1={y} x2={8} y2={y} stroke={C.muted} strokeWidth={1.8} strokeLinecap="round" />
      ))}
    </g>
  )
}

/** 封筒に入った鍵（暗号化したデータキー） */
function EnvelopeShape() {
  return (
    <g>
      <rect x={-22} y={-15} width={44} height={30} rx={3} fill={C.infoSoft} stroke={C.info} strokeWidth={2} />
      <path d="M-22 -15L0 3L22 -15" fill="none" stroke={C.info} strokeWidth={2} strokeLinejoin="round" />
      <g transform="translate(2 9)">
        <KeyShape color={C.info} s={0.55} />
      </g>
    </g>
  )
}

/** 錠のかかった箱（暗号化したデータ） */
function LockedBoxShape() {
  return (
    <g>
      <rect x={-20} y={-12} width={40} height={28} rx={3} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
      <path d="M-6 -2V-8A6 6 0 0 1 6 -8V-2" fill="none" stroke={C.fg} strokeWidth={2.2} />
      <rect x={-9} y={-2} width={18} height={13} rx={2} fill={C.fg} />
      <circle cx={0} cy={4} r={2} fill={C.bg} />
    </g>
  )
}

type ItemKind = 'data' | 'pkey' | 'ekey' | 'edata'
const ITEM_LABEL: Record<ItemKind, string> = {
  data: 'データ（平文）',
  pkey: 'データキー（平文）',
  ekey: '暗号化したデータキー',
  edata: '暗号化したデータ',
}

/** 動く品物（絵＋名前）。pos はコマごとの置き場所。labelAbove で名前を絵の上に置く（下から矢印が来る品物） */
function Item({ kind, pos, visible, on, k, labelAbove = false }: { kind: ItemKind; pos: [number, number]; visible: boolean; on: boolean; k: number; labelAbove?: boolean }) {
  return (
    <motion.g initial={false} animate={{ x: pos[0], y: pos[1], opacity: visible ? 1 : 0 }} transition={{ duration: 0.8 * k, ease: 'easeInOut' }}>
      <g transform={`translate(0 ${ICON_DY})`}>
        {kind === 'data' && <DocShape />}
        {kind === 'pkey' && <KeyShape color={C.amber} s={1.1} />}
        {kind === 'ekey' && <EnvelopeShape />}
        {kind === 'edata' && <LockedBoxShape />}
      </g>
      <Label x={0} y={labelAbove ? -36 : 30} size={12} weight={on ? 700 : 400}>
        {ITEM_LABEL[kind]}
      </Label>
    </motion.g>
  )
}

/** うすくする・出す・消すをまとめて動かす */
function Fade({ show, k, children }: { show: boolean; k: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: show ? 1 : 0 }} transition={{ duration: 0.4 * k }}>
      {children}
    </motion.g>
  )
}

/** 矢印 */
function Arrow({ d, tone, dashed = false }: { d: string; tone: 'accent' | 'info' | 'ok' | 'warn'; dashed?: boolean }) {
  return <path d={d} fill="none" stroke={C[tone]} strokeWidth={2.8} strokeDasharray={dashed ? '7 5' : undefined} strokeLinejoin="round" markerEnd={`url(#arrow-${tone})`} />
}

/** 枠（KMS・アプリ・保存先・CloudTrail） */
function Frame({ r, title, on, tone = 'accent', dashed = false }: { r: { x: number; y: number; w: number; h: number }; title: string; on: boolean; tone?: Tone; dashed?: boolean }) {
  return (
    <g>
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        rx={12}
        fill={on ? C[`${tone}Soft` as const] : C.panel}
        stroke={on ? C[tone] : C.line}
        strokeWidth={on ? 2.6 : 1.6}
        strokeDasharray={dashed ? '6 4' : undefined}
        fillOpacity={on ? 0.55 : 1}
      />
      <Label x={r.x + 12} y={r.y + 23} size={15} weight={700} anchor="start">
        {title}
      </Label>
    </g>
  )
}

export default function EnvelopeEncryption({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1

  // 品物の置き場所（コマごと）
  const pkeyPos: [number, number] = step === 0 ? IN_KMS : [COL1, ROW2]
  const ekeyPos: [number, number] = step <= 0 ? IN_KMS : step <= 2 ? [COL1, ROW1] : [ST_X1, ST_Y]
  const edataPos: [number, number] = step <= 1 ? [COL2, ROW1] : step === 2 ? [COL2, ROW2] : [ST_X2, ST_Y]
  // コマ4（復号）で使う写し：保存先から読み出した2つと、KMS が平文に戻したデータキー
  const ekey2Pos: [number, number] = step === 4 ? [COL1, ROW1] : [ST_X1, ST_Y]
  const edata2Pos: [number, number] = step === 4 ? [COL2, ROW2] : [ST_X2, ST_Y]
  const pkey2Pos: [number, number] = step === 4 ? [COL1, ROW2] : [IN_KMS[0], ROW2]

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="KMS のエンベロープ暗号化：KMS キーで守られたデータキーをアプリが受け取り、平文のデータキーでデータを暗号化して消し、暗号化したデータと暗号化したデータキーを一緒に保存する。復号は暗号化したデータキーを KMS で平文に戻して行い、鍵を使った記録は CloudTrail に残る"
      >
        {/* ---------- 枠 ---------- */}
        <Frame r={KMS} title="AWS KMS" on={step === 0} />
        <Frame r={APP} title="アプリケーション" on={step === 1 || step === 2} tone="info" />
        <Frame r={STORE} title="保存先（Amazon S3 など）" on={step === 3} tone="info" />
        <Fade show={step === 4} k={k}>
          <Frame r={TRAIL} title="" on tone="amber" />
          <Label x={TRAIL.x + TRAIL.w / 2} y={TRAIL.y + 23} size={14} weight={700}>
            AWS CloudTrail
          </Label>
          <Label x={TRAIL.x + TRAIL.w / 2} y={TRAIL.y + 42} size={12}>
            鍵を使った記録
          </Label>
          {[
            { op: 'GenerateDataKey', y: TRAIL.y + 54, at: 'app-role・10:00' },
            { op: 'Decrypt', y: TRAIL.y + 102, at: 'app-role・15:30' },
          ].map((r) => (
            <g key={r.op}>
              <rect x={TRAIL.x + 10} y={r.y} width={TRAIL.w - 20} height={42} rx={6} fill={C.bg} stroke={C.amber} strokeWidth={1.4} />
              <Label x={TRAIL.x + 18} y={r.y + 17} size={11} weight={700} anchor="start" mono>
                {r.op}
              </Label>
              <Label x={TRAIL.x + 18} y={r.y + 34} size={11} anchor="start" mono>
                {r.at}
              </Label>
            </g>
          ))}
          <Label x={TRAIL.x + TRAIL.w / 2} y={TRAIL.y + 174} size={12} weight={700}>
            だれが・いつ使ったか
          </Label>
        </Fade>

        {/* ---------- KMS の金庫と KMS キー ---------- */}
        <rect x={SAFE.x} y={SAFE.y} width={SAFE.w} height={SAFE.h} rx={8} fill={C.bg} stroke={C.fg} strokeWidth={2.6} />
        <rect x={SAFE.x + 7} y={SAFE.y + 7} width={SAFE.w - 14} height={SAFE.h - 14} rx={5} fill="none" stroke={C.line} strokeWidth={1.4} />
        <circle cx={SAFE.x + SAFE.w - 20} cy={SAFE.y + 20} r={6} fill="none" stroke={C.fg} strokeWidth={2} />
        <line x1={SAFE.x + SAFE.w - 20} y1={SAFE.y + 20} x2={SAFE.x + SAFE.w - 20} y2={SAFE.y + 15} stroke={C.fg} strokeWidth={2} />
        <g transform={`translate(${SAFE.x + SAFE.w / 2 - 2} ${SAFE.y + 52})`}>
          <KeyShape color={C.accent} s={1.5} />
        </g>
        <Label x={SAFE.x + SAFE.w / 2} y={SAFE.y + 88} size={14} weight={700}>
          KMS キー
        </Label>
        <Label x={SAFE.x + SAFE.w / 2} y={SAFE.y + 106} size={12}>
          鍵を守る鍵
        </Label>
        <Label x={KMS.x + KMS.w / 2} y={SAFE.y + SAFE.h + 46} size={13} weight={700} color={step === 0 ? C.accent : C.fg}>
          KMS キーは
        </Label>
        <Label x={KMS.x + KMS.w / 2} y={SAFE.y + SAFE.h + 65} size={13} weight={700} color={step === 0 ? C.accent : C.fg}>
          KMS の外に出ない
        </Label>

        {/* ---------- 矢印（コマごとに入れ替える） ---------- */}
        {/* コマ1：データキーを作ってもらう → 2つ返る */}
        <Fade show={step === 1} k={k}>
          <Arrow d={`M${LANE_R} 46H${LANE_L + 3}`} tone="accent" />
          <Label x={LANE_C} y={36} size={12} weight={700}>
            データキーを作って
          </Label>
          <Label x={LANE_C} y={62} size={11} mono>
            GenerateDataKey
          </Label>
          <Arrow d={`M${LANE_L} ${ARROW_Y1}H${COL1 - 27}`} tone="info" />
          <Label x={LANE_C} y={ARROW_Y1 - 8} size={12} weight={700}>
            暗号化した鍵
          </Label>
          <Arrow d={`M${LANE_L} ${ARROW_Y2}H${COL1 - 27}`} tone="info" />
          <Label x={LANE_C} y={ARROW_Y2 - 8} size={12} weight={700}>
            平文の鍵
          </Label>
        </Fade>

        {/* コマ2：平文のデータキーでデータを暗号化し、平文のデータキーは消す */}
        <Fade show={step === 2} k={k}>
          <Arrow d={`M${COL2} ${DATA_BOTTOM + 5}V${EDATA_TOP - 4}`} tone="accent" />
          <Arrow d={`M${COL1 + 26} ${ARROW_Y2}H${COL2 - 25}`} tone="accent" />
          <Label x={(COL1 + COL2) / 2} y={ARROW_Y2 - 8} size={13} weight={700}>
            暗号化
          </Label>
          {/* 使い終わった平文のデータキーに ✕ */}
          <g stroke={C.warn} strokeWidth={3} strokeLinecap="round">
            <line x1={COL1 - 22} y1={ARROW_Y2 - 14} x2={COL1 + 22} y2={ARROW_Y2 + 14} />
            <line x1={COL1 - 22} y1={ARROW_Y2 + 14} x2={COL1 + 22} y2={ARROW_Y2 - 14} />
          </g>
          <rect x={COL1 - ERASE_W / 2} y={ROW2 + 38} width={ERASE_W} height={22} rx={11} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.6} />
          <Label x={COL1} y={ROW2 + 53.5} size={12} weight={700}>
            使ったらすぐ消す
          </Label>
        </Fade>

        {/* コマ3：一緒に保存。アプリケーションの枠が空になる理由も一言添える */}
        <Fade show={step === 3} k={k}>
          <Arrow d={`M${SAVE_X} ${APP.y + APP.h}V${STORE.y - 3}`} tone="info" />
          <Label x={SAVE_X + 8} y={(APP.y + APP.h + STORE.y) / 2 + 5} size={13} weight={700} anchor="start">
            一緒に保存
          </Label>
          <Label x={APP.x + APP.w / 2} y={ROW1 + 40} size={12}>
            暗号化がすんだので、
          </Label>
          <Label x={APP.x + APP.w / 2} y={ROW1 + 58} size={12}>
            平文のデータは手元に残さない
          </Label>
        </Fade>

        {/* コマ4：① 読み出す → ② 暗号化した鍵を KMS に送る → ③ 平文に戻す → ④ 復号。矢印が6本同時に出るので、順番を ①〜④ の番号で示す */}
        <Fade show={step === 4} k={k}>
          <Arrow d={`M${SAVE_X} ${STORE.y}V${APP.y + APP.h + 3}`} tone="info" />
          <Label x={SAVE_X + 8} y={(APP.y + APP.h + STORE.y) / 2 + 5} size={13} weight={700} anchor="start">
            ① 読み出す
          </Label>
          <Arrow d={`M${COL1 - 27} ${ARROW_Y1}H${LANE_L + 3}`} tone="info" />
          <Label x={LANE_C} y={ARROW_Y1 - 24} size={12} weight={700}>
            ② 暗号化した
          </Label>
          <Label x={LANE_C} y={ARROW_Y1 - 8} size={12} weight={700}>
            鍵を送る
          </Label>
          <Label x={LANE_C} y={ARROW_Y1 + 16} size={11} mono>
            Decrypt
          </Label>
          <Arrow d={`M${LANE_L} ${ARROW_Y2}H${COL1 - 27}`} tone="accent" />
          <Label x={LANE_C} y={ARROW_Y2 - 8} size={12} weight={700}>
            ③ 平文に戻す
          </Label>
          <Arrow d={`M${COL1 + 26} ${ARROW_Y2}H${COL2 - 25}`} tone="ok" />
          <Label x={(COL1 + COL2) / 2} y={ARROW_Y2 - 8} size={13} weight={700}>
            ④ 復号
          </Label>
          <Arrow d={`M${COL2} ${EDATA_TOP - 4}V${DATA_BOTTOM + 5}`} tone="ok" />
          <Arrow d={`M${KMS.x + KMS.w / 2} ${KMS.y + KMS.h}V${TRAIL.y - 3}`} tone="accent" dashed />
          <Label x={KMS.x + KMS.w / 2 + 8} y={(KMS.y + KMS.h + TRAIL.y) / 2 + 5} size={13} weight={700} anchor="start">
            自動で記録
          </Label>
        </Fade>

        {/* ---------- 封筒（コマ3〜） ---------- */}
        <Fade show={step >= 3} k={k}>
          <rect x={ENV.x} y={ENV.y} width={ENV.w} height={ENV.h} rx={6} fill={C.bg} stroke={C.info} strokeWidth={step === 3 ? 2.6 : 1.8} />
          <path d={`M${ENV.x} ${ENV.y}L${ENV.x + ENV.w / 2} ${ENV.y + 26}L${ENV.x + ENV.w} ${ENV.y}`} fill="none" stroke={C.info} strokeWidth={step === 3 ? 2.6 : 1.8} strokeLinejoin="round" />
          <Label x={ENV.x + ENV.w / 2} y={ENV.y + ENV.h - 12} size={12} weight={700}>
            封筒に入れるイメージ＝エンベロープ暗号化
          </Label>
        </Fade>

        {/* ---------- 品物 ---------- */}
        <Item kind="data" pos={[COL2, ROW1]} visible={step <= 2 || step === 4} on={step === 2 || step === 4} k={k} labelAbove />
        <Item kind="pkey" pos={pkeyPos} visible={step === 1 || step === 2} on={step === 1 || step === 2} k={k} />
        <Item kind="ekey" pos={ekeyPos} visible={step >= 1} on={step === 1 || step === 3} k={k} />
        <Item kind="edata" pos={edataPos} visible={step >= 2} on={step === 2 || step === 3} k={k} />
        <Item kind="ekey" pos={ekey2Pos} visible={step === 4} on k={k} />
        <Item kind="edata" pos={edata2Pos} visible={step === 4} on k={k} />
        <Item kind="pkey" pos={pkey2Pos} visible={step === 4} on k={k} />

        {/* コマ4：復号できたデータに印 */}
        <Fade show={step === 4} k={k}>
          <rect x={COL2 - DONE_W / 2} y={ROW1 - 76} width={DONE_W} height={22} rx={11} fill={C.okSoft} stroke={C.ok} strokeWidth={1.6} />
          <Label x={COL2} y={ROW1 - 60.5} size={12} weight={700}>
            ○ 復号できた
          </Label>
        </Fade>
      </Svg>
    </div>
  )
}
