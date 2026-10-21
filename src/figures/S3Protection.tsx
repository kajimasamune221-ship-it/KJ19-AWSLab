import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * S3 のデータを守る 5 つの門（静的な図）。
 * いちばん上に「リクエスト（利用者・アプリ・インターネット）」、いちばん下に S3 バケットとオブジェクト。
 * そのあいだに 5 本の横長のバーを門のように上から積む：
 * ① S3 パブリックアクセスのブロック → ② バケットポリシー → ③ 暗号化 → ④ バージョニング → ⑤ オブジェクトロック。
 * 各バーは 1 行目に名前、2 行目以降に「守るもの」。バーの左に括弧で 3 つのまとまり
 * （近づけない①②／読めない③／消させない④⑤）。⑤ から ④ へ「オブジェクトロックにはバージョニングが必要」の小さな矢印。
 * 上から下りてくるリクエストの矢印（左寄せ）に、① と ② で × になる例を添える。
 * ① の名前は用語カードと同じ「S3 パブリックアクセスのブロック」にし、コンソールの機能名「ブロックパブリックアクセス」を補足で添える。
 * スマホでも横にスクロールせずに見られる幅（560）にする。PC では高さの上限で縮むので、縦の間隔を詰めて高さを 700 台に収める
 */

const W = 560
/** 左の括弧とまとまりの文字の列 */
const GROUP_TX = 17
const BRACE_X = 48
const BAR_X = 56
const BAR_W = W - BAR_X - 8
const BAR_R = BAR_X + BAR_W
/** バーの中の文字の左端 */
const TX = BAR_X + 14
/** 下りてくるリクエストの矢印の x（左寄せ） */
const ARROW_X = BAR_X + 52
/** 止められる例の矢印の x */
const EX_X = 318
/** 本文の 1 行の高さ */
const LINE = 18
/** 上の段（名前）の高さ */
const HEAD_H = 30

// ---------------- 縦の配置 ----------------
const TOP_NOTE_Y = 18
const REQ = { y: 28, h: 40 }
const GAP_EX = 48 // 止められる例を添える間隔
const GAP = 22 // 矢印だけの間隔
const GAP_LOCK = 36 // ⑤ → ④ の矢印を添える間隔
const barH = (lines: number) => HEAD_H + LINE * lines + 10
const B1 = { y: REQ.y + REQ.h + GAP_EX, h: barH(2) }
const B2 = { y: B1.y + B1.h + GAP_EX, h: barH(3) }
const B3 = { y: B2.y + B2.h + GAP, h: barH(3) }
const B4 = { y: B3.y + B3.h + GAP, h: barH(3) }
const B5 = { y: B4.y + B4.h + GAP_LOCK, h: barH(3) }
const BUCKET = { y: B5.y + B5.h + GAP, h: 60 }
const H = BUCKET.y + BUCKET.h + 10

/** 横長のバー（上の段：番号と名前と補足／下の段：子要素） */
function Bar({ y, h, title, note, children }: { y: number; h: number; title: string; note?: string; children?: ReactNode }) {
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 名前と補足は 1 つの text にして、幅の見積もりに頼らず続けて置く */}
      <text x={TX} y={y + 21} fontSize={15} fontWeight={700} fill={C.fg}>
        {title}
        {note && (
          <tspan dx={4} fontSize={13} fontWeight={400} fill={C.muted}>
            {note}
          </tspan>
        )}
      </text>
      <line x1={TX} y1={y + HEAD_H} x2={BAR_R - 14} y2={y + HEAD_H} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />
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

/** 下りてくるリクエストの矢印（バーのあいだ） */
function Down({ y1, y2 }: { y1: number; y2: number }) {
  return <line x1={ARROW_X} y1={y1 + 2} x2={ARROW_X} y2={y2 - 3} stroke={C.fg} strokeWidth={2.2} markerEnd="url(#arrow)" />
}

/** × の印（止めたリクエスト） */
function Cross({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={9} fill={C.bg} stroke={C.warn} strokeWidth={2} />
      <path d={`M${x - 4.5} ${y - 4.5}l9 9M${x + 4.5} ${y - 4.5}l-9 9`} stroke={C.warn} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  )
}

/** 門で止められる例：点線の矢印 → × と「①が止める」などの文字（バーのすぐ上） */
function Blocked({ y1, y2, what, result }: { y1: number; y2: number; what: string; result: string }) {
  const cy = y2 - 10
  return (
    <g>
      <line x1={EX_X} y1={y1 + 2} x2={EX_X} y2={cy - 11} stroke={C.warn} strokeWidth={2} strokeDasharray="5 4" markerEnd="url(#arrow-warn)" />
      <Label x={EX_X + 14} y={y1 + 21} size={13} anchor="start" color={C.fg}>
        {what}
      </Label>
      <Cross x={EX_X} y={cy} />
      <Label x={EX_X + 14} y={cy + 4.5} size={13} anchor="start" weight={700} color={C.warn}>
        {result}
      </Label>
    </g>
  )
}

/** 左の括弧（くさびが左を向く）と、まとまりの文字（縦書き） */
function Brace({ y1, y2, text }: { y1: number; y2: number; text: string }) {
  const x0 = BRACE_X
  const mid = (y1 + y2) / 2
  const d = `M${x0} ${y1}Q${x0 - 8} ${y1} ${x0 - 8} ${y1 + 8}V${mid - 8}Q${x0 - 8} ${mid} ${x0 - 16} ${mid}Q${x0 - 8} ${mid} ${x0 - 8} ${mid + 8}V${y2 - 8}Q${x0 - 8} ${y2} ${x0} ${y2}`
  return (
    <g>
      <path d={d} fill="none" stroke={C.fg} strokeWidth={1.8} />
      <text x={GROUP_TX} y={mid} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.fg} style={{ writingMode: 'vertical-rl' }}>
        {text}
      </text>
    </g>
  )
}

/** S3 バケット（バケツを横長にした形。左上が x, y） */
function BucketIcon({ x, y }: { x: number; y: number }) {
  const w = 44
  const h = 36
  return (
    <g>
      <path d={`M${x + 4} ${y + 8}H${x + w - 4}L${x + w - 10} ${y + h - 4}Q${x + w - 11} ${y + h} ${x + w - 15} ${y + h}H${x + 15}Q${x + 11} ${y + h} ${x + 10} ${y + h - 4}Z`} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
      <rect x={x} y={y} width={w} height={8} rx={3} fill={C.bg} stroke={C.accent} strokeWidth={2} />
    </g>
  )
}

/** オブジェクト（角の折れた紙。左上が x, y） */
function ObjectIcon({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <path d={`M${x} ${y}h14l7 7v19h-21z`} fill={C.bg} stroke={C.fg} strokeWidth={1.6} strokeLinejoin="round" />
      <path d={`M${x + 14} ${y}v7h7`} fill="none" stroke={C.fg} strokeWidth={1.4} />
      <path d={`M${x + 4} ${y + 13}h13M${x + 4} ${y + 19}h13`} stroke={C.muted} strokeWidth={1.3} />
    </g>
  )
}

/**
 * いちばん下のバーの右端の、オブジェクトの紙の印（3 枚）の左端と名前。
 * 名前は紙の印の左に右寄せで置く（textWidth の見積もりで 263 から。「S3 バケット」〈〜213〉とのあいだは 50）
 */
const OBJ_ICON_X = BAR_R - 14 - (28 * 2 + 21)
const OBJ_LABEL = 'オブジェクト（保存したデータ）'

export default function S3Protection(_: FigureProps) {
  const body = (b: { y: number }, i: number) => b.y + HEAD_H + 16 + LINE * i
  const lockArrowX = BAR_R - 70
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="S3 のデータを守る 5 つの門：上から下りてくるリクエストが、S3 パブリックアクセスのブロック（ブロックパブリックアクセス）、バケットポリシー、暗号化、バージョニング、オブジェクトロックの順に門を通って S3 バケットへ届く。①②で近づけない、③で読めない、④⑤で消させない"
      >
        {/* 1 行が長い（実機の字幅で 12.5px・約 520）ので、バーの左端からではなく図の中央に置く */}
        <Label x={W / 2} y={TOP_NOTE_Y} size={12.5} color={C.muted}>
          リクエストは上から順に門（ルール）を通る。どこかで止まれば、S3 のデータには届かない
        </Label>

        {/* ---------- いちばん上：リクエスト ---------- */}
        <rect x={BAR_X} y={REQ.y} width={BAR_W} height={REQ.h} rx={REQ.h / 2} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
        <text x={BAR_X + BAR_W / 2} y={REQ.y + 25} textAnchor="middle" fontSize={15} fontWeight={700} fill={C.fg}>
          リクエスト
          <tspan fontSize={13} fontWeight={400} fill={C.muted}>
            （利用者・アプリ・インターネット）
          </tspan>
        </text>

        {/* リクエスト → ①：公開する設定は ① が止める */}
        <Down y1={REQ.y + REQ.h} y2={B1.y} />
        <Blocked y1={REQ.y + REQ.h} y2={B1.y} what="公開する設定（うっかり公開）" result="①が止める" />

        {/* ---------- ① S3 パブリックアクセスのブロック ---------- */}
        <Bar y={B1.y} h={B1.h} title="① S3 パブリックアクセスのブロック" note="（ブロックパブリックアクセス）">
          <Row y={body(B1, 0)} text="うっかり公開する設定（公開の ACL・ポリシー）を上から止める" />
          <Row y={body(B1, 1)} text="アカウントとバケットの単位で設定。新しいバケットでは最初から有効" />
        </Bar>

        {/* ① → ②：HTTP のリクエストは ② が拒否 */}
        <Down y1={B1.y + B1.h} y2={B2.y} />
        <Blocked y1={B1.y + B1.h} y2={B2.y} what="HTTP（暗号化なし）のリクエスト" result="②が拒否" />

        {/* ---------- ② バケットポリシー ---------- */}
        <Bar y={B2.y} h={B2.h} title="② バケットポリシー">
          <Row y={body(B2, 0)} text="だれが・どの条件で使えるかを決める（バケットに付けるルール）" />
          <Row y={body(B2, 1)} bold="例：" text="HTTPS のときだけ／特定の VPC エンドポイントからだけ" />
          <Row y={body(B2, 2)} text="IAM ポリシーと合わせて評価される（両方の結果で決まる）" />
        </Bar>
        <Down y1={B2.y + B2.h} y2={B3.y} />

        {/* ---------- ③ 暗号化 ---------- */}
        <Bar y={B3.y} h={B3.h} title="③ 暗号化">
          <Row y={body(B3, 0)} text="盗まれても読めない（保存するときに暗号化しておく）" />
          <Row y={body(B3, 1)} bold="既定は SSE-S3" text="。鍵の管理や監査の記録が要るなら SSE-KMS" />
          <Row y={body(B3, 2)} text="通信の途中は HTTPS で守る（② で HTTPS だけに制限できる）" />
        </Bar>
        <Down y1={B3.y + B3.h} y2={B4.y} />

        {/* ---------- ④ バージョニング ---------- */}
        <Bar y={B4.y} h={B4.h} title="④ バージョニング">
          <Row y={body(B4, 0)} text="上書き・削除しても前の版が残り、戻せる" />
          <Row y={body(B4, 1)} bold="MFA 削除" text="を有効にすると、版の完全な削除に MFA が要る" />
          <Row y={body(B4, 2)} text="（MFA 削除を有効にできるのはルートユーザーだけ）" />
        </Bar>

        {/* ④ ⇄ ⑤：下りる矢印と、⑤ → ④ の「バージョニングが必要」の矢印 */}
        <Down y1={B4.y + B4.h} y2={B5.y} />
        <line x1={lockArrowX} y1={B5.y - 2} x2={lockArrowX} y2={B4.y + B4.h + 3} stroke={C.info} strokeWidth={2} markerEnd="url(#arrow-info)" />
        <Label x={lockArrowX - 12} y={(B4.y + B4.h + B5.y) / 2 + 4.5} size={12.5} anchor="end" weight={700} color={C.info}>
          オブジェクトロックにはバージョニングが必要
        </Label>

        {/* ---------- ⑤ オブジェクトロック ---------- */}
        <Bar y={B5.y} h={B5.h} title="⑤ オブジェクトロック">
          <Row y={body(B5, 0)} text="決めた期間は削除・上書きさせない（WORM＝一度書いたら変えられない）" />
          <Row y={body(B5, 1)} bold="コンプライアンスモード" text="：ルートユーザーでも消せない" />
          <Row y={body(B5, 2)} bold="ガバナンスモード" text="：特別な権限があれば解除できる" />
        </Bar>
        <Down y1={B5.y + B5.h} y2={BUCKET.y} />

        {/* ---------- いちばん下：S3 バケットとオブジェクト ---------- */}
        <rect x={BAR_X} y={BUCKET.y} width={BAR_W} height={BUCKET.h} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={2} />
        <BucketIcon x={TX} y={BUCKET.y + 12} />
        <Label x={TX + 58} y={BUCKET.y + 27} size={15} anchor="start" weight={700}>
          S3 バケット
        </Label>
        <Label x={TX + 58} y={BUCKET.y + 46} size={12.5} anchor="start" color={C.muted}>
          門をすべて通ったリクエストだけが届く
        </Label>
        {/* オブジェクト：右端に紙の印を 3 枚、その左に名前（1 行目。2 行目の「門をすべて通った…」と横に並ばないように） */}
        {[0, 1, 2].map((i) => (
          <ObjectIcon key={i} x={OBJ_ICON_X + i * 28} y={BUCKET.y + 11} />
        ))}
        <Label x={OBJ_ICON_X - 10} y={BUCKET.y + 27} size={12.5} anchor="end" weight={700}>
          {OBJ_LABEL}
        </Label>

        {/* ---------- 左の括弧：3 つのまとまり ---------- */}
        <Brace y1={B1.y} y2={B2.y + B2.h} text="近づけない（①②）" />
        <Brace y1={B3.y} y2={B3.y + B3.h} text="読めない（③）" />
        <Brace y1={B4.y} y2={B5.y + B5.h} text="消させない（④⑤）" />
      </Svg>
    </div>
  )
}
