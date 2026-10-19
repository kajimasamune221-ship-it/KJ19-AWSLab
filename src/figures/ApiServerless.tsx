import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * サーバーレスの API（静的な図）。上から下へ 4 つの箱を矢印でつなぐ：
 * クライアント（スマホ・ブラウザ）→ Amazon API Gateway（REST API。認証・キャッシュ）→ AWS Lambda（関数）→ Amazon DynamoDB（テーブル）。
 * API Gateway の認証の 3 方式は「認証：」の行のチップ、キャッシュは認証の一覧と取り違えないよう「機能：」の別の行に、別の色・形のチップで置く。
 * 矢印の横に「HTTPS のリクエスト」「イベントとして渡す」「読み書き」。
 * スロットリング（多すぎるリクエストを断ること）が起きる 3 か所を、門の印と番号（①②③）と「スロットリング」の文字で示し、
 * 箱の中にその説明を 1〜3 行。いちばん下に、サーバーの管理が要らないこと・料金・SQS を挟む案の注記。
 * 上限の具体的な値は書かない。スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
const CX = W / 2
const BAR_X = 10
const BAR_W = W - BAR_X * 2
const BAR_R = BAR_X + BAR_W
/** バーの中の文字の左端・右端 */
const TX = BAR_X + 14
const TR = BAR_R - 14
const LINE = 18
const HEAD_H = 32
const CHIP_SIZE = 12.5
const CHIP_H = 22
/** チップの行（認証・機能の 2 行）の高さ */
const CHIP_ROWS_H = (CHIP_H + 6) * 2

/** 文字の幅の見積もり（全角＝1em、半角＝0.56em、大文字＝0.68em、空白＝0.3em） */
function textWidth(s: string, size: number): number {
  let w = 0
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0
    if (code > 0x7f) w += size
    else if (ch === ' ') w += size * 0.3
    else if (/[A-Z]/.test(ch)) w += size * 0.68
    else w += size * 0.56
  }
  return w
}

// ---------------- 縦の配置 ----------------
const CLIENT = { y: 12, h: 46 }
const GAP = 36
const GAP_SQS = 44
const APIGW = { y: CLIENT.y + CLIENT.h + GAP, h: HEAD_H + CHIP_ROWS_H + LINE * 3 + 12 }
const LAMBDA = { y: APIGW.y + APIGW.h + GAP_SQS, h: HEAD_H + LINE * 3 + 12 }
const DDB = { y: LAMBDA.y + LAMBDA.h + GAP, h: HEAD_H + LINE * 3 + 12 }
const NOTE = { y: DDB.y + DDB.h + 16, h: LINE * 5 + 18 }
const H = NOTE.y + NOTE.h + 8

/** 門の印（遮断機：柱と横棒） */
function Gate({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g>
      <rect x={x} y={y + 2} width={3.5} height={16} rx={1} fill={color} />
      <rect x={x + 3.5} y={y + 4} width={16} height={5} rx={1.5} fill={color} />
      <rect x={x + 8} y={y + 4} width={2.5} height={5} fill={C.bg} />
      <rect x={x + 14} y={y + 4} width={2.5} height={5} fill={C.bg} />
    </g>
  )
}

/** スロットリングの札（門の印＋番号＋文字。バーの右上） */
function ThrottleTag({ y, n }: { y: number; n: string }) {
  const text = `${n} スロットリング`
  const w = Math.ceil(textWidth(text, 13)) + 44
  const x = TR - w
  return (
    <g>
      <rect x={x} y={y} width={w} height={24} rx={12} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.6} />
      <Gate x={x + 12} y={y + 2} color={C.amber} />
      <Label x={x + 36} y={y + 16.5} size={13} anchor="start" weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 認証の方式のチップ（丸い端）。feature は機能のチップ（角の丸い四角・別の色。認証の一覧と見分ける） */
function Chip({ x, y, text, feature }: { x: number; y: number; text: string; feature?: boolean }) {
  const w = chipW(text)
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={CHIP_H}
        rx={feature ? 5 : CHIP_H / 2}
        fill={feature ? C.infoSoft : C.accentSoft}
        stroke={feature ? C.info : C.accent}
        strokeWidth={1.4}
      />
      <Label x={x + w / 2} y={y + 15.5} size={CHIP_SIZE} weight={700} color={C.fg}>
        {text}
      </Label>
    </g>
  )
}
const chipW = (text: string) => Math.ceil(textWidth(text, CHIP_SIZE)) + 16

/** 横長のバー（上の段：サービス名と補足、右にスロットリングの札／下の段：子要素） */
function Bar({ y, h, title, note, throttle, children }: { y: number; h: number; title: string; note?: string; throttle?: string; children?: ReactNode }) {
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 名前と補足は 1 つの text にして、幅の見積もりに頼らず続けて置く */}
      <text x={TX} y={y + 22} fontSize={15} fontWeight={700} fill={C.fg}>
        {title}
        {note && (
          <tspan dx={6} fontSize={13} fontWeight={400} fill={C.muted}>
            {note}
          </tspan>
        )}
      </text>
      {throttle && <ThrottleTag y={y + 5} n={throttle} />}
      <line x1={TX} y1={y + HEAD_H} x2={TR} y2={y + HEAD_H} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />
      {children}
    </g>
  )
}

/** 下の段の 1 行（先頭に太字の部分を付けられる） */
function Row({ y, text, bold, indent = 0 }: { y: number; text: string; bold?: string; indent?: number }) {
  return (
    <text x={TX + indent} y={y} fontSize={13} fill={C.fg}>
      {bold && <tspan fontWeight={700}>{bold}</tspan>}
      {text}
    </text>
  )
}

/** バーのあいだの下向きの矢印（中央）と、その左の文字 */
function Down({ y1, y2, label }: { y1: number; y2: number; label: string }) {
  return (
    <g>
      <line x1={CX} y1={y1 + 2} x2={CX} y2={y2 - 3} stroke={C.fg} strokeWidth={2.2} markerEnd="url(#arrow)" />
      <Label x={CX - 12} y={(y1 + y2) / 2 + 4.5} size={13} anchor="end" weight={700}>
        {label}
      </Label>
    </g>
  )
}

/** スマホの絵（左上が x, y） */
function Phone({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={14} height={24} rx={3} fill={C.bg} stroke={C.fg} strokeWidth={1.5} />
      <line x1={x + 5} y1={y + 20} x2={x + 9} y2={y + 20} stroke={C.fg} strokeWidth={1.5} strokeLinecap="round" />
    </g>
  )
}

/** ブラウザの絵（左上が x, y） */
function Browser({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width={30} height={22} rx={3} fill={C.bg} stroke={C.fg} strokeWidth={1.5} />
      <line x1={x} y1={y + 7} x2={x + 30} y2={y + 7} stroke={C.fg} strokeWidth={1.5} />
      <circle cx={x + 4.5} cy={y + 3.5} r={1.3} fill={C.fg} />
      <circle cx={x + 9} cy={y + 3.5} r={1.3} fill={C.fg} />
    </g>
  )
}

export default function ApiServerless(_: FigureProps) {
  const body = (b: { y: number }, i: number, extra = 0) => b.y + HEAD_H + 16 + extra + LINE * i
  const chipY = APIGW.y + HEAD_H + 8
  const chipY2 = chipY + CHIP_H + 6
  const chips = ['Cognito ユーザープール', 'IAM', 'Lambda オーソライザー']
  const chipX0 = TX + Math.ceil(textWidth('認証：', 13)) + 4
  let cx = chipX0
  const chipXs = chips.map((c) => {
    const x = cx
    cx += chipW(c) + 6
    return x
  })
  const sqsBoxX = CX + 14
  const sqsBoxW = BAR_R - sqsBoxX
  const sqsY = APIGW.y + APIGW.h + 9

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="サーバーレスの API：クライアント → Amazon API Gateway → AWS Lambda → Amazon DynamoDB を上から下へ矢印でつなぐ。スロットリング（多すぎるリクエストを断ること）が起きる場所は、API Gateway のレートとバースト、Lambda の同時実行の上限、DynamoDB のプロビジョンドキャパシティの 3 か所"
      >
        {/* ---------- クライアント ---------- */}
        <rect x={BAR_X} y={CLIENT.y} width={BAR_W} height={CLIENT.h} rx={CLIENT.h / 2} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
        <Phone x={CX - 118} y={CLIENT.y + 11} />
        <Browser x={CX - 96} y={CLIENT.y + 12} />
        <text x={CX - 54} y={CLIENT.y + 28} fontSize={15} fontWeight={700} fill={C.fg}>
          クライアント
          <tspan fontSize={13} fontWeight={400} fill={C.muted}>
            （スマホ・ブラウザ）
          </tspan>
        </text>
        <Down y1={CLIENT.y + CLIENT.h} y2={APIGW.y} label="HTTPS のリクエスト" />

        {/* ---------- ① Amazon API Gateway ---------- */}
        <Bar y={APIGW.y} h={APIGW.h} title="Amazon API Gateway" note="（REST API）" throttle="①">
          <Label x={TX} y={chipY + 15.5} size={13} anchor="start">
            認証：
          </Label>
          {chips.map((c, i) => (
            <Chip key={c} x={chipXs[i]} y={chipY} text={c} />
          ))}
          {/* キャッシュは認証の方式ではないので、別の行（機能：）に別の色・形で置く */}
          <Label x={TX} y={chipY2 + 15.5} size={13} anchor="start">
            機能：
          </Label>
          <Chip x={chipX0} y={chipY2} text="キャッシュ" feature />
          <Label x={chipX0 + chipW('キャッシュ') + 8} y={chipY2 + 15.5} size={12.5} anchor="start" color={C.muted}>
            応答を一時保存して、Lambda の呼び出しを減らす
          </Label>
          <Row y={body(APIGW, 0, CHIP_ROWS_H)} text="1 秒あたりのリクエスト数（レート）と、一時的な急増（バースト）に上限がある" />
          <Row y={body(APIGW, 1, CHIP_ROWS_H)} text="使用量プランで、API キーごとにも絞れる" />
          <Row y={body(APIGW, 2, CHIP_ROWS_H)} bold="超えると 429 Too Many Requests" text=" を返す（断られたリクエスト）" />
        </Bar>

        {/* ① → ②：イベントとして渡す。右に SQS を挟む案 */}
        <Down y1={APIGW.y + APIGW.h} y2={LAMBDA.y} label="イベントとして渡す" />
        <rect x={sqsBoxX} y={sqsY} width={sqsBoxW} height={28} rx={8} fill="none" stroke={C.info} strokeWidth={1.4} strokeDasharray="5 4" />
        <Label x={sqsBoxX + sqsBoxW / 2} y={sqsY + 18.5} size={12.5} weight={700} color={C.info}>
          任意：Amazon SQS のキューを挟める
        </Label>

        {/* ---------- ② AWS Lambda ---------- */}
        <Bar y={LAMBDA.y} h={LAMBDA.h} title="AWS Lambda" note="（関数）" throttle="②">
          <Row y={body(LAMBDA, 0)} text="同時実行の上限を超えた呼び出しは、スロットリングされる" />
          <Row y={body(LAMBDA, 1)} bold="予約済み同時実行" text="で、関数ごとの枠を確保できる" />
          <Row y={body(LAMBDA, 2)} indent={13} text="（確保した数が、その関数の上限にもなる）" />
        </Bar>
        <Down y1={LAMBDA.y + LAMBDA.h} y2={DDB.y} label="読み書き" />

        {/* ---------- ③ Amazon DynamoDB ---------- */}
        <Bar y={DDB.y} h={DDB.h} title="Amazon DynamoDB" note="（テーブル）" throttle="③">
          <Row y={body(DDB, 0)} bold="プロビジョンドキャパシティモード" text="：決めた容量を超えた読み書きが" />
          <Row y={body(DDB, 1)} indent={13} text="スロットリングされる（SDK が自動で再試行する）" />
          <Row y={body(DDB, 2)} bold="オンデマンドキャパシティモード" text="：容量を前もって決めなくてよい" />
        </Bar>

        {/* ---------- 注記 ---------- */}
        <rect x={BAR_X} y={NOTE.y} width={BAR_W} height={NOTE.h} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="6 4" />
        <Label x={TX} y={NOTE.y + 20} size={13} anchor="start" weight={700}>
          ・どの部品もサーバーの管理が要らない
        </Label>
        <Label x={TX + 13} y={NOTE.y + 20 + LINE} size={12.5} anchor="start">
          料金は主に、リクエストの数・実行時間・読み書きの量で決まる
        </Label>
        <Label x={TX + 13} y={NOTE.y + 20 + LINE * 2} size={12.5} anchor="start">
          （DynamoDB のプロビジョンドキャパシティモードは、決めた容量の分）
        </Label>
        <Label x={TX} y={NOTE.y + 20 + LINE * 3 + 4} size={13} anchor="start" weight={700}>
          ・急な増加を受け止めたいなら、API Gateway と Lambda のあいだに
        </Label>
        <Label x={TX + 13} y={NOTE.y + 20 + LINE * 4 + 4} size={12.5} anchor="start">
          SQS のキューを挟む（応答は「受け付けた」だけになる＝非同期）
        </Label>
      </Svg>
    </div>
  )
}
