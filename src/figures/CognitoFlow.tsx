import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * Amazon Cognito の流れ（6コマ）。
 * 0 スマホアプリの利用者が自分の写真を S3 に保存したい（長期のアクセスキーは埋め込まない）
 * → 1 ユーザープールでサインイン（パスワードや Google の ID）。成功するとトークンが返る
 * → 2 トークンを ID プールに渡す。ID プールはトークンを確かめ、IAM ロールを選ぶ
 * → 3 ID プールが AWS STS を使って、有効期限つきの一時的な認証情報を返す
 * → 4 一時的な認証情報で S3 に直接アクセス。できるのはロールの許可ポリシーの範囲（自分のフォルダ）だけ
 * → 5 まとめ：ユーザープール＝認証（だれか）、ID プール＝認可（何をしてよいか）
 *
 * 上から下への縦の流れ：利用者（スマホ）→ ユーザープール（名簿）→ トークン（札）→ ID プール（引き換え窓口）→ AWS STS
 * → 一時的な認証情報（鍵＋時計）→ S3 バケット（自分のフォルダとほかの人のフォルダ）。
 * 部品はコマに合わせて上から順に出し、今の矢印を太く強調する。右側には 1 行の短いラベルだけを置く。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
/**
 * 流れの列（箱の左端・幅・中心）。いちばん長い名前（Amazon Cognito ユーザープール）と、
 * S3 の 2 つのフォルダ（「○ 開く（保存できる）」が入る幅）が収まる幅にし、S3 の箱もこの列にそろえる（上からの矢印が箱の中央に着く）
 */
const COL = { x: 38, w: 310 }
const CX = COL.x + COL.w / 2
/** 右側の短いラベルの左端・幅 */
const RX = COL.x + COL.w + 14
const RW = W - RX - 8

const USER = { y: 8, h: 52 }
const UP = { y: 94, h: 54 }
const TOKEN = { y: 182, h: 44, x: CX - 110, w: 220 }
const IDP = { y: 260, h: 54 }
const STS = { y: 346, h: 44, x: CX - 110, w: 220 }
const CRED = { y: 424, h: 48 }
/** S3 バケットの箱（2 つのフォルダを並べる。流れの列と同じ幅・同じ中心） */
const S3 = { y: 506, h: 92, x: COL.x, w: COL.w }
const FOLDER_W = (S3.w - 16 - 6) / 2
/** 下の注記（13・太字）のベースライン。字の上端と S3 の箱の下の辺のあいだを 12 ほどあける */
const NOTE_Y = S3.y + S3.h + 24
const H = NOTE_Y + 10

const bottom = (b: { y: number; h: number }) => b.y + b.h

/** 出たり消えたりする部品 */
function Fade({ on, k, delay = 0, dim = false, children }: { on: boolean; k: number; delay?: number; dim?: boolean; children: ReactNode }) {
  return (
    <motion.g
      initial={false}
      animate={{ opacity: on ? (dim ? 0.45 : 1) : 0 }}
      transition={{ duration: 0.35 * k, delay: on ? delay * k : 0 }}
      style={{ pointerEvents: 'none' }}
    >
      {children}
    </motion.g>
  )
}

/** 下向きの矢印（箱の間）。now は太く強調 */
function Down({ y1, y2, now, x = CX, dashed = false, tone = 'accent' }: { y1: number; y2: number; now: boolean; x?: number; dashed?: boolean; tone?: 'accent' | 'warn' | 'ok' }) {
  return (
    <line
      x1={x}
      y1={y1}
      x2={x}
      y2={y2 - 2}
      stroke={now ? C[tone] : C.line}
      strokeWidth={now ? 3.2 : 1.8}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd={`url(#${now ? `arrow-${tone}` : 'arrow'})`}
    />
  )
}

/** 矢印の横の文字（矢印の右） */
function ArrowLabel({ y1, y2, now, children }: { y1: number; y2: number; now: boolean; children: string }) {
  return (
    <Label x={CX + 10} y={(y1 + y2) / 2 + 4.5} size={13} weight={now ? 700 : 400} anchor="start" color={now ? C.accent : C.muted}>
      {children}
    </Label>
  )
}

/** 線に沿って流れる小さな丸（動きを減らす設定では描かない） */
function Flow({ y1, y2, tone, delay = 0 }: { y1: number; y2: number; tone: Tone; delay?: number }) {
  const tr = { duration: Math.max(0.7, Math.abs(y2 - y1) / 90), delay, ease: 'linear' as const, repeat: Infinity, repeatDelay: 0.6 }
  return <motion.circle r={6} fill={C[tone]} stroke={C.bg} strokeWidth={2} cx={CX} initial={{ cy: y1 }} animate={{ cy: y2 }} transition={{ cy: tr }} />
}

/** 丸角の札の幅：太字の文字幅の見積もり＋左右の余白 10 ずつ */
const chipW = (text: string, size = 12) => Math.ceil(textWidth(text, size, true)) + 20

/** 丸角の札（右側の短いラベル） */
function Chip({ x, y, tone, children, size = 12, h = 24 }: { x: number; y: number; tone: Tone; children: string; size?: number; h?: number }) {
  const w = chipW(children, size)
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.6} />
      <Label x={x + w / 2} y={y + h / 2 + size * 0.36} size={size} weight={700}>
        {children}
      </Label>
    </g>
  )
}

/**
 * 右側の「アプリが受け取る」。利用者の箱と同じスマホの小さな印を付け、受け取るコマ（now）では太字・強調色にする
 * （縦 1 列の流れのまま、STS が S3 へ直接渡すのではなく、いったんアプリへ戻ることを示す）
 */
function ToApp({ y, now }: { y: number; now: boolean }) {
  const color = now ? C.accent : C.muted
  return (
    <g>
      <g fill="none" stroke={color} strokeWidth={now ? 2.2 : 1.8} strokeLinecap="round">
        <rect x={RX} y={y - 10} width={12} height={20} rx={2.5} />
        <line x1={RX + 4} y1={y + 5} x2={RX + 8} y2={y + 5} />
      </g>
      <Label x={RX + 19} y={y + 4.5} size={13} weight={now ? 700 : 400} anchor="start" color={color}>
        アプリが受け取る
      </Label>
    </g>
  )
}

/** 箱（サービス）。now は太枠で強調 */
function Service({ x = COL.x, w = COL.w, y, h, now, tone = 'accent', children }: { x?: number; w?: number; y: number; h: number; now: boolean; tone?: Tone; children: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={now ? C[`${tone}Soft` as const] : C.panel} stroke={now ? C[tone] : C.line} strokeWidth={now ? 3 : 1.6} />
      {children}
    </g>
  )
}

// ---------------- 形 ----------------
/** スマホ */
function PhoneIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
      <rect x={cx - 9} y={cy - 15} width={18} height={30} rx={3} />
      <line x1={cx - 4} y1={cy + 10} x2={cx + 4} y2={cy + 10} />
    </g>
  )
}

/** 名簿（人の印と行） */
function RosterIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <rect x={cx - 11} y={cy - 14} width={22} height={28} rx={3} />
      <circle cx={cx - 4} cy={cy - 6} r={2.5} />
      <line x1={cx + 1} y1={cy - 6} x2={cx + 7} y2={cy - 6} />
      <line x1={cx - 7} y1={cy + 2} x2={cx + 7} y2={cy + 2} />
      <line x1={cx - 7} y1={cy + 8} x2={cx + 7} y2={cy + 8} />
    </g>
  )
}

/** 札（左の角を切り、穴をあけた形） */
function TagShape({ x, y, w, h, now }: { x: number; y: number; w: number; h: number; now: boolean }) {
  const c = 14
  return (
    <g>
      <path
        d={`M${x + c} ${y}H${x + w}V${y + h}H${x + c}L${x} ${y + h / 2}Z`}
        fill={now ? C.amberSoft : C.panel}
        stroke={now ? C.amber : C.line}
        strokeWidth={now ? 3 : 1.6}
        strokeLinejoin="round"
      />
      <circle cx={x + c + 2} cy={y + h / 2} r={3.5} fill={C.bg} stroke={now ? C.amber : C.line} strokeWidth={1.6} />
    </g>
  )
}

/** 引き換え窓口（カウンターとアーチの窓） */
function CounterIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${cx - 10} ${cy + 4}V${cy - 4}A10 10 0 0 1 ${cx + 10} ${cy - 4}V${cy + 4}`} />
      <rect x={cx - 14} y={cy + 4} width={28} height={10} rx={2} />
      <circle cx={cx} cy={cy - 3} r={2.5} />
    </g>
  )
}

/** 鍵 */
function KeyIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
      <circle cx={cx - 6} cy={cy} r={5} />
      <line x1={cx - 1} y1={cy} x2={cx + 12} y2={cy} />
      <line x1={cx + 8} y1={cy} x2={cx + 8} y2={cy + 4} />
      <line x1={cx + 12} y1={cy} x2={cx + 12} y2={cy + 4} />
    </g>
  )
}

/** 時計 */
function ClockIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
      <circle cx={cx} cy={cy} r={8} />
      <path d={`M${cx} ${cy - 5}V${cy}H${cx + 4}`} />
    </g>
  )
}

/** バケツ */
function BucketIcon({ cx, cy, color, soft }: { cx: number; cy: number; color: string; soft: string }) {
  return (
    <g>
      <path d={`M${cx - 12} ${cy - 9}L${cx - 9} ${cy + 11}H${cx + 9}L${cx + 12} ${cy - 9}Z`} fill={soft} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <ellipse cx={cx} cy={cy - 9} rx={12} ry={3.5} fill={soft} stroke={color} strokeWidth={2} />
    </g>
  )
}

/** 錠（閉じている） */
function LockIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <path d={`M${cx - 4} ${cy - 2}V${cy - 6}A4 4 0 0 1 ${cx + 4} ${cy - 6}V${cy - 2}`} />
      <rect x={cx - 7} y={cy - 2} width={14} height={10} rx={2} fill={color} fillOpacity={0.25} />
    </g>
  )
}

/** フォルダ（S3 の中）。state：closed＝閉じている／open＝開く／denied＝拒否 */
function Folder({ x, y, w, h, name, state }: { x: number; y: number; w: number; h: number; name: string; state: 'closed' | 'open' | 'denied' }) {
  const tone: Tone | null = state === 'open' ? 'ok' : state === 'denied' ? 'warn' : null
  const color = tone ? C[tone] : C.line
  const fill = tone ? C[`${tone}Soft` as const] : C.bg
  const tab = 34
  return (
    <g>
      <path d={`M${x} ${y + 8}V${y + 2}Q${x} ${y} ${x + 2} ${y}H${x + tab - 6}L${x + tab} ${y + 6}H${x + w - 2}Q${x + w} ${y + 6} ${x + w} ${y + 8}V${y + h}H${x}Z`} fill={fill} stroke={color} strokeWidth={tone ? 2.4 : 1.5} strokeLinejoin="round" />
      <Label x={x + 8} y={y + 24} size={12} anchor="start" weight={700}>
        {name}
      </Label>
      {state === 'closed' && (
        <g>
          <LockIcon cx={x + 14} cy={y + 39} color={C.muted} />
          <Label x={x + 26} y={y + 43} size={11.5} anchor="start" color={C.muted}>
            閉じている
          </Label>
        </g>
      )}
      {state === 'open' && (
        <Label x={x + 8} y={y + 43} size={12} anchor="start" weight={700} color={C.ok}>
          ○ 開く（保存できる）
        </Label>
      )}
      {state === 'denied' && (
        <g>
          <LockIcon cx={x + 14} cy={y + 39} color={C.warn} />
          <Label x={x + 26} y={y + 43} size={12} anchor="start" weight={700} color={C.warn}>
            × 拒否
          </Label>
        </g>
      )}
    </g>
  )
}

export default function CognitoFlow({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(5, step))
  const shown = (from: number) => s >= from
  const final = s === 5
  const credNow = s === 3 || s === 4
  const s3Now = s === 0 || s === 4

  // 矢印の区間
  const A1 = { y1: bottom(USER), y2: UP.y }
  const A2 = { y1: bottom(UP), y2: TOKEN.y }
  const A3 = { y1: bottom(TOKEN), y2: IDP.y }
  const A4 = { y1: bottom(IDP), y2: STS.y }
  const A5 = { y1: bottom(STS), y2: CRED.y }
  const A6 = { y1: bottom(CRED), y2: S3.y }

  const folderState = (own: boolean) => (s >= 4 ? (own ? 'open' : 'denied') : 'closed')

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Amazon Cognito の流れ：スマホアプリの利用者がユーザープールでサインインしてトークンを受け取り、ID プールがトークンを確かめて IAM ロールを選び、AWS STS の一時的な認証情報を返す。アプリはその認証情報で S3 の自分のフォルダだけにアクセスする。ユーザープール＝認証、ID プール＝認可"
      >
        {/* ---------- コマ 1：利用者 → S3 への「保存したい」（まだ道がない） ---------- */}
        <Fade on={s === 0} k={k}>
          <Down y1={A1.y1} y2={S3.y} now dashed tone="warn" />
          <Label x={CX + 10} y={(A1.y1 + S3.y) / 2 - 4} size={13} weight={700} anchor="start" color={C.warn}>
            自分の写真を保存したい
          </Label>
          <Label x={CX + 10} y={(A1.y1 + S3.y) / 2 + 14} size={12} anchor="start" color={C.muted}>
            AWS を使う権限をどう渡す？
          </Label>
        </Fade>

        {/* ---------- 矢印（箱より先に描く） ---------- */}
        <Fade on={shown(1)} k={k}>
          <Down y1={A1.y1} y2={A1.y2} now={s === 1} />
          <ArrowLabel y1={A1.y1} y2={A1.y2} now={s === 1}>
            ① サインイン
          </ArrowLabel>
          <Down y1={A2.y1} y2={A2.y2} now={s === 1} />
          <ArrowLabel y1={A2.y1} y2={A2.y2} now={s === 1}>
            トークンが返る
          </ArrowLabel>
        </Fade>
        <Fade on={shown(2)} k={k}>
          <Down y1={A3.y1} y2={A3.y2} now={s === 2} />
          <ArrowLabel y1={A3.y1} y2={A3.y2} now={s === 2}>
            ② トークンを渡す
          </ArrowLabel>
        </Fade>
        <Fade on={shown(3)} k={k}>
          <Down y1={A4.y1} y2={A4.y2} now={s === 3} />
          <ArrowLabel y1={A4.y1} y2={A4.y2} now={s === 3}>
            ③ 引き換えを頼む
          </ArrowLabel>
          <Down y1={A5.y1} y2={A5.y2} now={s === 3} />
          <ArrowLabel y1={A5.y1} y2={A5.y2} now={s === 3}>
            鍵（一時的な認証情報）が返る
          </ArrowLabel>
        </Fade>
        <Fade on={shown(4)} k={k}>
          <Down y1={A6.y1} y2={A6.y2} now={s === 4} tone={s === 4 ? 'ok' : 'accent'} />
          <ArrowLabel y1={A6.y1} y2={A6.y2} now={s === 4}>
            ④ S3 に直接アクセス
          </ArrowLabel>
        </Fade>

        {/* 流れる丸（いまのコマの矢印だけ） */}
        {!reduced && (
          <g key={s}>
            {s === 1 && (
              <>
                <Flow y1={A1.y1} y2={A1.y2} tone="accent" />
                <Flow y1={A2.y1} y2={A2.y2} tone="amber" delay={0.6} />
              </>
            )}
            {s === 2 && <Flow y1={A3.y1} y2={A3.y2} tone="amber" />}
            {s === 3 && (
              <>
                <Flow y1={A4.y1} y2={A4.y2} tone="accent" />
                <Flow y1={A5.y1} y2={A5.y2} tone="info" delay={0.6} />
              </>
            )}
            {s === 4 && <Flow y1={A6.y1} y2={A6.y2} tone="ok" />}
          </g>
        )}

        {/* ---------- 利用者（スマホアプリ） ---------- */}
        <Service y={USER.y} h={USER.h} now={s === 0 || s === 1}>
          <PhoneIcon cx={COL.x + 24} cy={USER.y + USER.h / 2} color={C.accent} />
          <Label x={COL.x + 46} y={USER.y + 22} size={14} weight={700} anchor="start">
            利用者（スマホアプリ）
          </Label>
          <Label x={COL.x + 46} y={USER.y + 41} size={12} anchor="start" color={C.muted}>
            自分の写真を S3 に保存したい
          </Label>
        </Service>
        {/* 悪い例：アプリに長期のアクセスキーを埋め込む */}
        <Fade on dim={s > 0} k={k}>
          <rect x={RX} y={USER.y} width={RW} height={USER.h} rx={8} fill={C.warnSoft} stroke={C.warn} strokeWidth={1.6} strokeDasharray="5 4" />
          <KeyIcon cx={RX + 18} cy={USER.y + 17} color={C.warn} />
          <Label x={RX + 36} y={USER.y + 21} size={12} anchor="start">
            長期のアクセスキー
          </Label>
          <Label x={RX + 10} y={USER.y + 42} size={13} weight={700} anchor="start" color={C.warn}>
            × アプリに埋め込まない
          </Label>
        </Fade>

        {/* ---------- ユーザープール ---------- */}
        <Fade on={shown(1)} k={k}>
          <Service y={UP.y} h={UP.h} now={s === 1 || final}>
            <RosterIcon cx={COL.x + 24} cy={UP.y + UP.h / 2} color={C.accent} />
            <Label x={COL.x + 46} y={UP.y + 23} size={14} weight={700} anchor="start">
              Amazon Cognito ユーザープール
            </Label>
            <Label x={COL.x + 46} y={UP.y + 42} size={12} anchor="start" color={C.muted}>
              サインイン（利用者の名簿）
            </Label>
          </Service>
          <Chip x={RX} y={UP.y + 5} tone="accent">
            パスワード
          </Chip>
          <Chip x={RX + chipW('パスワード') + 6} y={UP.y + 5} tone="accent">
            Google など
          </Chip>
        </Fade>
        <Fade on={final} k={k}>
          <Label x={RX} y={UP.y + 47} size={13} weight={700} anchor="start" color={C.accent}>
            認証（だれか）
          </Label>
        </Fade>

        {/* ---------- トークン（札） ---------- */}
        <motion.g initial={false} animate={{ opacity: shown(1) ? 1 : 0, y: shown(1) ? 0 : -16 }} transition={{ duration: 0.45 * k, delay: shown(1) ? 0.5 * k : 0 }} style={{ pointerEvents: 'none' }}>
          <TagShape x={TOKEN.x} y={TOKEN.y} w={TOKEN.w} h={TOKEN.h} now={s === 1 || s === 2} />
          <Label x={TOKEN.x + 28} y={TOKEN.y + 19} size={14} weight={700} anchor="start">
            トークン
          </Label>
          <Label x={TOKEN.x + 28} y={TOKEN.y + 36} size={12} anchor="start" color={C.muted}>
            ID トークン・アクセストークン
          </Label>
          <ToApp y={TOKEN.y + TOKEN.h / 2} now={s === 1} />
        </motion.g>

        {/* ---------- ID プール ---------- */}
        <Fade on={shown(2)} k={k}>
          <Service y={IDP.y} h={IDP.h} now={s === 2 || final} tone="info">
            <CounterIcon cx={COL.x + 24} cy={IDP.y + IDP.h / 2} color={C.info} />
            <Label x={COL.x + 46} y={IDP.y + 23} size={14} weight={700} anchor="start">
              Amazon Cognito ID プール
            </Label>
            <Label x={COL.x + 46} y={IDP.y + 42} size={12} anchor="start" color={C.muted}>
              トークンを認証情報に引き換える窓口
            </Label>
          </Service>
          <Chip x={RX} y={IDP.y + 5} tone="info">
            IAM ロールを選ぶ
          </Chip>
        </Fade>
        <Fade on={final} k={k}>
          <Label x={RX} y={IDP.y + 47} size={13} weight={700} anchor="start" color={C.info}>
            認可（何をしてよいか）
          </Label>
        </Fade>

        {/* ---------- AWS STS ---------- */}
        <Fade on={shown(3)} k={k}>
          <Service x={STS.x} w={STS.w} y={STS.y} h={STS.h} now={s === 3}>
            <Label x={CX} y={STS.y + 19} size={14} weight={700}>
              AWS STS
            </Label>
            <Label x={CX} y={STS.y + 36} size={12} color={C.muted}>
              一時的な認証情報を発行する
            </Label>
          </Service>
        </Fade>

        {/* ---------- 一時的な認証情報（鍵＋時計） ---------- */}
        <motion.g initial={false} animate={{ opacity: shown(3) ? 1 : 0, y: shown(3) ? 0 : -16 }} transition={{ duration: 0.45 * k, delay: shown(3) ? 0.6 * k : 0 }} style={{ pointerEvents: 'none' }}>
          <Service y={CRED.y} h={CRED.h} now={credNow} tone="info">
            <KeyIcon cx={COL.x + 24} cy={CRED.y + 17} color={C.info} />
            <Label x={COL.x + 46} y={CRED.y + 21} size={14} weight={700} anchor="start">
              一時的な認証情報
            </Label>
            <ClockIcon cx={COL.x + 24} cy={CRED.y + 36} color={C.amber} />
            <Label x={COL.x + 46} y={CRED.y + 40} size={12} weight={700} anchor="start">
              有効期限つき
            </Label>
            <Label x={COL.x + 134} y={CRED.y + 40} size={12} anchor="start" color={C.muted}>
              （切れたら使えない）
            </Label>
          </Service>
          <ToApp y={CRED.y + CRED.h / 2} now={s === 3} />
        </motion.g>

        {/* ---------- S3 バケット ---------- */}
        <Service x={S3.x} w={S3.w} y={S3.y} h={S3.h} now={s3Now} tone={s === 4 ? 'ok' : 'accent'}>
          <BucketIcon cx={S3.x + 24} cy={S3.y + 18} color={s === 4 ? C.ok : C.accent} soft={C.bg} />
          <Label x={S3.x + 46} y={S3.y + 22} size={14} weight={700} anchor="start">
            Amazon S3 バケット
          </Label>
          <Folder x={S3.x + 8} y={S3.y + 32} w={FOLDER_W} h={52} name="users/自分の ID/" state={folderState(true)} />
          <Folder x={S3.x + 8 + FOLDER_W + 6} y={S3.y + 32} w={FOLDER_W} h={52} name="users/ほかの人/" state={folderState(false)} />
        </Service>
        <Fade on={shown(4)} k={k} delay={0.5}>
          <Label x={RX} y={S3.y + 52} size={12} anchor="start" weight={700} color={C.ok}>
            ロールのポリシーで
          </Label>
          <Label x={RX} y={S3.y + 69} size={12} anchor="start" weight={700} color={C.ok}>
            自分の ID のフォルダだけを許可
          </Label>
        </Fade>

        {/* ---------- まとめ ---------- */}
        <Fade on={final} k={k} delay={0.3}>
          <Label x={W / 2} y={NOTE_Y} size={13} weight={700}>
            ユーザープールが「だれか」を確かめ、ID プールが AWS を使う一時的な権限を渡す
          </Label>
        </Fade>
        <Fade on={s === 4} k={k}>
          <Label x={W / 2} y={NOTE_Y} size={13} weight={700}>
            できるのは、選ばれた IAM ロールの許可ポリシーの範囲だけ
          </Label>
        </Fade>
      </Svg>
    </div>
  )
}
