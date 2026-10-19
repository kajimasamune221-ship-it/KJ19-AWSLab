import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * ID フェデレーション（IAM Identity Center）の流れ（6コマ）。
 * 0 社員はふだん社内の IdP で業務システムにサインインしている
 * → 1 IdP に 1 回サインインすると、IdP が証明（SAML 2.0）を IAM Identity Center に渡す
 * → 2 AWS アクセスポータルに、使えるアカウントとアクセス許可セットの一覧が出る
 * → 3 開発用アカウントを選ぶと、アクセス許可セットから作られた IAM ロールで入る（一時的な認証情報）
 * → 4 本番用アカウントは読み取りだけ、のようにアカウントごとに違う権限
 * → 5 まとめ：サインインは IdP で 1 回。IAM ユーザーは作らず、ロールで入る
 *
 * 上から下への縦の流れ図：社員 → 社内の IdP → AWS IAM Identity Center（中に AWS アクセスポータルの小窓）
 * → 左の幹の線から 3 つの AWS アカウントのバー（開発用・本番用・監査用）へ。
 * いま動いている部品は太枠、済んだ部品は普通の枠、まだの部品は薄くする。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
type State = 'now' | 'done' | 'todo'

const W = 560
const X0 = 16
const X1 = W - X0
const CX = W / 2
const DIM = 0.3

// 社員
const PERSON_CY = 40
const PERSON_LABEL_Y = 72
// 社内の IdP
const IDP = { x: X0, y: 104, w: X1 - X0, h: 58 }
const IDP_B = IDP.y + IDP.h
// IdP の下：業務システム（左）と証明の紙（右）
const BIZ = [
  { x: 40, label: 'メール' },
  { x: 146, label: '勤怠' },
]
const BIZ_BOX = { y: 192, w: 96, h: 30 }
const BIZ_NOTE_Y = 241
const PAPER = { x: 298, y: 184, w: 28, h: 36 }
// AWS IAM Identity Center
const IDC = { x: X0, y: 258, w: X1 - X0, h: 162 }
const IDC_B = IDC.y + IDC.h
const PORTAL = { x: 32, y: IDC.y + 40, w: X1 - 32 - X0, h: 110 }
const PORTAL_BAR_H = 22
const COL1_X = PORTAL.x + 14
const COL2_X = PORTAL.x + 200
const TABLE_HEAD_Y = PORTAL.y + PORTAL_BAR_H + 16
const ROW_H = 20
const rowY = (i: number) => TABLE_HEAD_Y + 6 + i * ROW_H // 行の上端
// 幹の線とアカウントのバー
const TRUNK_X = 36
const HEAD_Y = 446
const BAR_X = 60
const BAR_W = X1 - BAR_X
const DEV = { y: 458, h: 116 }
const PROD = { y: DEV.y + DEV.h + 10, h: 74 }
const AUDIT = { y: PROD.y + PROD.h + 10, h: 74 }
const H = AUDIT.y + AUDIT.h + 10

const ACCOUNTS = [
  { key: 'dev', name: '開発用アカウント', perm: '開発者の権限', set: '開発者', r: DEV },
  { key: 'prod', name: '本番用アカウント', perm: '読み取り専用の権限', set: '読み取り専用', r: PROD },
  { key: 'audit', name: '監査用アカウント', perm: '監査の権限', set: '監査', r: AUDIT },
] as const

const OPACITY: Record<State, number> = { now: 1, done: 1, todo: DIM }

/** 状態に応じて薄くするまとまり */
function Part({ state, k, children }: { state: State; k: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: OPACITY[state] }} transition={{ duration: 0.35 * k }}>
      {children}
    </motion.g>
  )
}

/** 出たり消えたりする部品 */
function Fade({ on, k, delay = 0, children }: { on: boolean; k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.35 * k, delay: on ? delay * k : 0 }} style={{ pointerEvents: 'none' }}>
      {children}
    </motion.g>
  )
}

/** 人の形（頭と肩） */
function Person({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy - 12} r={10} fill={color} />
      <path d={`M${cx - 18} ${cy + 20}Q${cx - 18} ${cy} ${cx} ${cy}Q${cx + 18} ${cy} ${cx + 18} ${cy + 20}Z`} fill={color} />
    </g>
  )
}

/** 紙の形（右上の角を折る）と中の線 */
function Paper({ x, y, w, h, color, soft }: { x: number; y: number; w: number; h: number; color: string; soft: string }) {
  const f = 9
  return (
    <g>
      <path d={`M${x} ${y}H${x + w - f}L${x + w} ${y + f}V${y + h}H${x}Z`} fill={soft} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <path d={`M${x + w - f} ${y}V${y + f}H${x + w}`} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {[14, 20, 26].map((dy) => (
        <line key={dy} x1={x + 6} y1={y + dy} x2={x + w - 6} y2={y + dy} stroke={color} strokeWidth={1.6} />
      ))}
    </g>
  )
}

/** 鍵の形 */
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

/** 時計の形 */
function ClockIcon({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round">
      <circle cx={cx} cy={cy} r={8} />
      <path d={`M${cx} ${cy - 5}V${cy}H${cx + 4}`} />
    </g>
  )
}

/** 丸角の札 */
function Chip({ x, y, w, h = 24, tone, children, size = 12, solid = false }: { x: number; y: number; w: number; h?: number; tone: Tone; children: string; size?: number; solid?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={solid ? C[tone] : C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.6} />
      <Label x={x + w / 2} y={y + h / 2 + size * 0.36} size={size} weight={700} color={solid ? C.bg : C.fg}>
        {children}
      </Label>
    </g>
  )
}

/** 下向きの矢印（箱の間） */
function Down({ x, y1, y2, on }: { x: number; y1: number; y2: number; on: boolean }) {
  return <line x1={x} y1={y1} x2={x} y2={y2 - 2} stroke={on ? C.accent : C.line} strokeWidth={on ? 3 : 2} markerEnd={`url(#${on ? 'arrow-accent' : 'arrow'})`} />
}

/** 枠（箱・バー）。on で太枠と色 */
function Frame({ x, y, w, h, on, tone = 'accent', rx = 10 }: { x: number; y: number; w: number; h: number; on: boolean; tone?: Tone; rx?: number }) {
  return (
    <motion.rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={rx}
      initial={false}
      animate={{ strokeWidth: on ? 3 : 1.6 }}
      fill={on ? C[`${tone}Soft` as const] : C.panel}
      stroke={on ? C[tone] : C.line}
    />
  )
}

export default function FederationFlow({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const last = step >= 5

  // 各部品の状態
  const personSt: State = step <= 1 ? 'now' : 'done'
  const idpSt: State = step <= 1 ? 'now' : 'done'
  const bizSt: State = step === 0 ? 'now' : last ? 'done' : 'todo'
  const idcSt: State = step === 0 ? 'todo' : step === 2 ? 'now' : 'done'
  const accSt = (i: number): State => {
    if (last) return 'done'
    if (step < 3) return 'todo'
    const cur = step - 3 // 3 → 開発用、4 → 本番用
    return i === cur ? 'now' : i < cur ? 'done' : 'todo'
  }
  const arrowOn = (i: number) => (last ? true : step - 3 >= i)
  const tableOn = step >= 2
  const selectedRow = step === 3 ? 0 : step === 4 ? 1 : -1

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="ID フェデレーションの流れ：社員が社内の ID プロバイダーに 1 回サインインすると、証明（SAML 2.0）が AWS IAM Identity Center に渡り、アクセスポータルから開発用・本番用・監査用のアカウントに、アクセス許可セットに合った IAM ロールの一時的な認証情報で入る図"
      >
        {/* ---------- 社員 ---------- */}
        <Part state={personSt} k={k}>
          <Person cx={CX} cy={PERSON_CY} color={step <= 1 ? C.accent : C.muted} />
          <Label x={CX} y={PERSON_LABEL_Y} size={14} weight={700}>
            社員
          </Label>
        </Part>

        {/* 社員 → IdP */}
        <Down x={CX} y1={PERSON_LABEL_Y + 6} y2={IDP.y} on={step <= 1} />
        <Fade on={step >= 1} k={k}>
          <Label x={CX + 12} y={PERSON_LABEL_Y + 20} size={13} anchor="start" weight={700} color={step === 1 ? C.accent : C.fg}>
            サインイン（1 回）
          </Label>
        </Fade>

        {/* ---------- 社内の IdP ---------- */}
        <Part state={idpSt} k={k}>
          <Frame {...IDP} on={step <= 1} />
          <Label x={IDP.x + 16} y={IDP.y + 25} size={15} anchor="start" weight={700}>
            社内の ID プロバイダー（IdP）
          </Label>
          <Label x={IDP.x + 16} y={IDP.y + 45} size={12.5} anchor="start">
            例：Microsoft Entra ID。社員の名前とパスワードを持つ
          </Label>
        </Part>
        <Fade on={last} k={k} delay={0.2}>
          <Chip x={X1 - 150} y={IDP.y + 17} w={136} tone="accent" solid>
            サインインは 1 回
          </Chip>
        </Fade>

        {/* IdP の下（左）：ふだんの行き先の業務システム */}
        <Part state={bizSt} k={k}>
          {BIZ.map((b) => {
            const bx = b.x + BIZ_BOX.w / 2
            return (
              <g key={b.label}>
                <line x1={bx} y1={IDP_B} x2={bx} y2={BIZ_BOX.y - 2} stroke={step === 0 ? C.accent : C.line} strokeWidth={step === 0 ? 2.5 : 1.6} markerEnd={`url(#${step === 0 ? 'arrow-accent' : 'arrow'})`} />
                <rect x={b.x} y={BIZ_BOX.y} width={BIZ_BOX.w} height={BIZ_BOX.h} rx={7} fill={step === 0 ? C.accentSoft : C.panel} stroke={step === 0 ? C.accent : C.line} strokeWidth={step === 0 ? 2 : 1.4} />
                <Label x={bx} y={BIZ_BOX.y + BIZ_BOX.h / 2 + 4.5} size={13} weight={700}>
                  {b.label}
                </Label>
              </g>
            )
          })}
          <Label x={(BIZ[0].x + BIZ[1].x + BIZ_BOX.w) / 2} y={BIZ_NOTE_Y} size={12} color={step === 0 ? C.fg : C.muted}>
            ふだんの行き先（業務システム）
          </Label>
        </Part>

        {/* IdP → Identity Center（証明の紙を添える） */}
        <Part state={step === 0 ? 'todo' : 'done'} k={k}>
          <Down x={CX} y1={IDP_B} y2={IDC.y} on={step === 1} />
        </Part>
        <Fade on={step >= 1} k={k} delay={0.25}>
          <Paper {...PAPER} color={step === 1 ? C.accent : C.line} soft={step === 1 ? C.accentSoft : C.bg} />
          <Label x={PAPER.x + PAPER.w + 8} y={PAPER.y + 17} size={13} anchor="start" weight={700} color={step === 1 ? C.accent : C.fg}>
            証明（SAML 2.0）
          </Label>
          <Label x={PAPER.x + PAPER.w + 8} y={PAPER.y + 33} size={11.5} anchor="start" color={C.fg}>
            「この人は本人です」
          </Label>
        </Fade>

        {/* ---------- AWS IAM Identity Center ---------- */}
        <Part state={idcSt} k={k}>
          <Frame {...IDC} on={step === 2} />
          <Label x={IDC.x + 16} y={IDC.y + 25} size={15} anchor="start" weight={700}>
            AWS IAM Identity Center
          </Label>
          <Label x={IDC.x + 232} y={IDC.y + 25} size={12} anchor="start" color={C.muted}>
            （旧称 AWS SSO）
          </Label>
          {/* アクセスポータルの小窓 */}
          <rect x={PORTAL.x} y={PORTAL.y} width={PORTAL.w} height={PORTAL.h} rx={8} fill={C.bg} stroke={step === 2 ? C.accent : C.line} strokeWidth={1.6} />
          <path d={`M${PORTAL.x} ${PORTAL.y + PORTAL_BAR_H}H${PORTAL.x + PORTAL.w}`} stroke={step === 2 ? C.accent : C.line} strokeWidth={1.2} />
          <Label x={PORTAL.x + 12} y={PORTAL.y + 16} size={13} anchor="start" weight={700}>
            AWS アクセスポータル
          </Label>
          <Label x={PORTAL.x + PORTAL.w - 12} y={PORTAL.y + 16} size={11.5} anchor="end" color={C.muted}>
            使えるアカウントの一覧
          </Label>
          {/* まだ一覧が無いとき */}
          <Fade on={!tableOn} k={k}>
            <Label x={PORTAL.x + PORTAL.w / 2} y={PORTAL.y + PORTAL_BAR_H + 50} size={13} color={C.muted}>
              （サインインすると、ここに一覧が出る）
            </Label>
          </Fade>
          {/* 一覧の表 */}
          <Fade on={tableOn} k={k} delay={0.2}>
            <Label x={COL1_X} y={TABLE_HEAD_Y} size={12} anchor="start" weight={700} color={C.muted}>
              アカウント
            </Label>
            <Label x={COL2_X} y={TABLE_HEAD_Y} size={12} anchor="start" weight={700} color={C.muted}>
              アクセス許可セット
            </Label>
            <line x1={PORTAL.x + 8} y1={TABLE_HEAD_Y + 5} x2={PORTAL.x + PORTAL.w - 8} y2={TABLE_HEAD_Y + 5} stroke={C.line} strokeWidth={1} />
            {ACCOUNTS.map((a, i) => {
              const y = rowY(i)
              const sel = selectedRow === i
              return (
                <g key={a.key}>
                  {sel && <rect x={PORTAL.x + 8} y={y} width={PORTAL.w - 16} height={ROW_H} rx={5} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} />}
                  <Label x={COL1_X} y={y + 14.5} size={13} anchor="start" weight={sel ? 700 : 400}>
                    {a.name}
                  </Label>
                  <Label x={COL2_X} y={y + 14.5} size={13} anchor="start" weight={sel ? 700 : 400}>
                    {a.set}
                  </Label>
                  {sel && (
                    <Label x={PORTAL.x + PORTAL.w - 16} y={y + 14.5} size={12} anchor="end" weight={700} color={C.accent}>
                      選ぶ →
                    </Label>
                  )}
                </g>
              )
            })}
          </Fade>
        </Part>

        {/* ---------- 幹の線とアカウントのバー ---------- */}
        <Part state={step < 3 && !last ? 'todo' : 'done'} k={k}>
          <line x1={TRUNK_X} y1={IDC_B} x2={TRUNK_X} y2={AUDIT.y + AUDIT.h / 2} stroke={C.line} strokeWidth={2} />
          <Label x={BAR_X} y={HEAD_Y} size={14} anchor="start" weight={700}>
            AWS アカウント
          </Label>
        </Part>
        <Fade on={last} k={k} delay={0.3}>
          <Chip x={BAR_X + 118} y={HEAD_Y - 17} w={108} tone="accent" solid>
            ロールで入る
          </Chip>
          <Chip x={BAR_X + 236} y={HEAD_Y - 17} w={128} tone="accent" solid>
            IAM ユーザーなし
          </Chip>
        </Fade>

        {ACCOUNTS.map((a, i) => {
          const st = accSt(i)
          const on = st === 'now'
          const cy = a.r.y + a.r.h / 2
          const arrow = arrowOn(i)
          return (
            <g key={a.key}>
              <Part state={st} k={k}>
                {/* 幹からバーへの矢印 */}
                <Fade on={arrow} k={k}>
                  <line x1={TRUNK_X} y1={cy} x2={BAR_X - 2} y2={cy} stroke={on ? C.accent : C.line} strokeWidth={on ? 3 : 2} markerEnd={`url(#${on ? 'arrow-accent' : 'arrow'})`} />
                </Fade>
                <Frame x={BAR_X} y={a.r.y} w={BAR_W} h={a.r.h} on={on} />
                <Label x={BAR_X + 16} y={a.r.y + 25} size={15} anchor="start" weight={700}>
                  {a.name}
                </Label>
                <Label x={BAR_X + 16} y={a.r.y + 46} size={13} anchor="start">
                  {a.perm}
                </Label>
                <Chip x={X1 - 148} y={a.key === 'prod' ? a.r.y + 40 : a.r.y + 12} w={134} tone="info" size={11.5}>
                  IAM ユーザー：なし
                </Chip>
              </Part>
              {/* 開発用：IAM ロールの札と一時的な認証情報 */}
              {a.key === 'dev' && (
                <Fade on={step >= 3} k={k} delay={0.3}>
                  <Chip x={BAR_X + 16} y={a.r.y + 58} w={302} tone="ok" size={12}>
                    IAM ロール（アクセス許可セットから作られる）
                  </Chip>
                  <KeyIcon cx={BAR_X + 30} cy={a.r.y + 97} color={C.ok} />
                  <ClockIcon cx={BAR_X + 60} cy={a.r.y + 97} color={C.ok} />
                  <Label x={BAR_X + 78} y={a.r.y + 101.5} size={12.5} anchor="start" weight={700} color={C.ok}>
                    一時的な認証情報（有効期限つき）
                  </Label>
                </Fade>
              )}
              {/* 本番用：読み取りのみのタグ */}
              {a.key === 'prod' && (
                <Fade on={step >= 4} k={k} delay={0.3}>
                  <Chip x={X1 - 148} y={a.r.y + 10} w={134} tone="amber" size={12}>
                    読み取りのみ
                  </Chip>
                </Fade>
              )}
            </g>
          )
        })}
      </Svg>
    </div>
  )
}
