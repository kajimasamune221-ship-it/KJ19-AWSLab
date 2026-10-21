import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth as kitTextWidth, type FigureProps } from './kit'

/**
 * S3 の暗号化の方式の比較（静的な図）。
 * 4 本の横長のバーを上から積む（左端に縦の矢印「下ほど自分で管理する範囲が広い」）：
 * ① SSE-S3 → ② SSE-KMS → ③ SSE-C → ④ クライアント側の暗号化。
 * 各バー：1 行目に方式の名前と鍵の持ち主のマーク（鍵の絵＋『S3』『KMS』『お客様』の文字）、
 * 2 行目に小さな流れ（データ → 錠の印 → S3）で錠がどこで掛かるか（①〜③は S3 の中、④はアプリの中）、
 * 3 行目からは『暗号化する場所』『鍵をだれが持つか』『鍵を使った記録（監査ログ）』『向いている場面』を 1 行ずつ。
 * 下に DSSE-KMS の注記。スマホでも横にスクロールせずに見られる幅にする
 */

const W = 580
/** 左端の縦の矢印 */
const AXIS_X = 30
const BAR_X = 44
const BAR_W = W - BAR_X - 12
const BAR_R = BAR_X + BAR_W
/** バーの中の文字の左端・右端 */
const TX = BAR_X + 12
const TR = BAR_R - 12
const LINE = 18
/** 1 行目（名前）と 2 行目（流れ）の高さ */
const HEAD_H = 34
const FLOW_H = 54
const BAR_GAP = 14
const TOP = 34

interface Row {
  /** 項目名（太字） */
  label: string
  /** 1 行目の値と、続きの行（字下げ） */
  lines: string[]
}
interface Method {
  name: string
  /** 名前の後ろに添える説明（細字） */
  note: string
  owner: 'S3' | 'KMS' | 'お客様'
  /** 錠が掛かる場所 */
  where: 's3' | 'app'
  rows: Row[]
}

const METHODS: Method[] = [
  {
    name: '① SSE-S3',
    note: 'S3 マネージドキー',
    owner: 'S3',
    where: 's3',
    rows: [
      { label: '暗号化する場所', lines: ['S3 が暗号化する（サーバー側）'] },
      { label: '鍵をだれが持つか', lines: ['S3 が管理する（利用者には見えない・触れない）'] },
      { label: '鍵を使った記録（監査ログ）', lines: ['残らない'] },
      { label: '向いている場面', lines: ['特に要件がないとき（既定：何も指定しなければこれ）'] },
    ],
  },
  {
    name: '② SSE-KMS',
    note: 'AWS KMS のキー',
    owner: 'KMS',
    where: 's3',
    rows: [
      { label: '暗号化する場所', lines: ['S3 が暗号化する（サーバー側）'] },
      {
        label: '鍵をだれが持つか',
        lines: ['AWS KMS のキー（AWS マネージドキーか、', 'カスタマーマネージドキー）。キーポリシーでだれが使えるかを決められる'],
      },
      { label: '鍵を使った記録（監査ログ）', lines: ['CloudTrail に残る（だれが・いつ使ったか）'] },
      { label: '向いている場面', lines: ['監査や、鍵の管理（使える人の制限など）が必要なとき'] },
    ],
  },
  {
    name: '③ SSE-C',
    note: 'お客様が用意する鍵',
    owner: 'お客様',
    where: 's3',
    rows: [
      { label: '暗号化する場所', lines: ['S3 が暗号化する（サーバー側）'] },
      { label: '鍵をだれが持つか', lines: ['お客様が用意し、リクエストのたびに HTTPS で渡す。', 'AWS は鍵を保存しない（なくすと読めなくなる）'] },
      { label: '鍵を使った記録（監査ログ）', lines: ['KMS の記録は無い'] },
      { label: '向いている場面', lines: ['自分で管理する鍵を使う決まりがあるとき'] },
    ],
  },
  {
    name: '④ クライアント側の暗号化',
    note: '送る前にアプリで',
    owner: 'お客様',
    where: 'app',
    rows: [
      { label: '暗号化する場所', lines: ['アップロードの前にアプリが暗号化する。', 'S3 は暗号文を保存するだけ'] },
      { label: '鍵をだれが持つか', lines: ['お客様（KMS を使うこともできる）'] },
      { label: '鍵を使った記録（監査ログ）', lines: ['自分の仕組みしだい'] },
      { label: '向いている場面', lines: ['AWS にも平文（暗号化する前のデータ）を見せたくないとき'] },
    ],
  },
]

const barH = (m: Method) => HEAD_H + FLOW_H + m.rows.reduce((n, r) => n + r.lines.length, 0) * LINE + 12
const BAR_Y = METHODS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? TOP : ys[i - 1] + barH(METHODS[i - 1]) + BAR_GAP], [])
const BARS_BOTTOM = BAR_Y[METHODS.length - 1] + barH(METHODS[METHODS.length - 1])
const NOTE_Y = BARS_BOTTOM + 14
const NOTE_H = 46
const H = NOTE_Y + NOTE_H + 8

/** 文字の幅の見積もり（kit の textWidth。丸数字〈①〜④〉は実機の日本語フォントで全角なので全角として数える） */
const textWidth = (s: string, size: number, bold = false) => kitTextWidth(s.replace(/[\u2460-\u24ff]/g, '＿'), size, bold)

/** 鍵の絵（左向き。中心が x, y） */
function KeyIcon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round">
      <circle cx={-6} cy={0} r={4.5} fill={C.bg} />
      <line x1={-1.5} y1={0} x2={11} y2={0} />
      <line x1={7} y1={0} x2={7} y2={4} />
      <line x1={11} y1={0} x2={11} y2={4} />
    </g>
  )
}

/** 錠の絵（中心が x, y） */
function LockIcon({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={color} strokeWidth={1.8}>
      <path d="M-3.5 -1v-3.5a3.5 3.5 0 0 1 7 0v3.5" fill="none" />
      <rect x={-6} y={-1} width={12} height={9} rx={2} fill={C.bg} />
    </g>
  )
}

/** 鍵の持ち主の札（右上） */
function OwnerTag({ y, owner }: { y: number; owner: Method['owner'] }) {
  const text = `鍵の持ち主：${owner}`
  // 左 36（鍵の絵の分）＋右の余白 12
  const w = Math.ceil(textWidth(text, 12.5, true)) + 48
  const x = TR - w
  return (
    <g>
      <rect x={x} y={y} width={w} height={24} rx={12} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.5} />
      <KeyIcon x={x + 18} y={y + 12} color={C.amber} />
      <Label x={x + 36} y={y + 16.5} size={12.5} anchor="start" weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 流れの中の小さな箱 */
function Mini({ x, y, w, text, lock = false, tone = 'plain' }: { x: number; y: number; w: number; text: string; lock?: boolean; tone?: 'plain' | 'accent' }) {
  const h = 26
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={6} fill={tone === 'accent' ? C.accentSoft : C.bg} stroke={tone === 'accent' ? C.accent : C.line} strokeWidth={1.5} />
      {lock && <LockIcon x={x + 14} y={y + h / 2} color={C.accent} />}
      <Label x={x + (lock ? 24 : 0) + (w - (lock ? 24 : 0)) / 2} y={y + 17.5} size={12.5} weight={lock ? 700 : 400}>
        {text}
      </Label>
    </g>
  )
}

/** 流れの矢印（横） */
function RArrow({ x1, x2, y }: { x1: number; x2: number; y: number }) {
  return <line x1={x1} y1={y} x2={x2 - 2} y2={y} stroke={C.fg} strokeWidth={1.8} markerEnd="url(#arrow)" />
}

/**
 * 枠の見出し：枠の上の線に載せるタブ形の札（バーと同じ色の下地で線を隠す。fieldset の legend と同じ描き方）。
 * 字の中心を枠の線の高さ（y）にそろえる
 */
const LEGEND_SIZE = 12
const LEGEND_PAD = 10
const legendW = (text: string) => Math.ceil(textWidth(text, LEGEND_SIZE, true)) + LEGEND_PAD * 2
/** 枠の幅：中身の幅と「見出しの札（枠の左端から 8）＋右の角の丸みまで 14」の大きい方 */
const frameW = (content: number, legend: string) => Math.max(content, 8 + legendW(legend) + 14)

function FrameLegend({ x, y, text }: { x: number; y: number; text: string }) {
  const size = LEGEND_SIZE
  const pad = LEGEND_PAD
  const w = legendW(text)
  return (
    <g>
      <rect x={x} y={y - 10} width={w} height={20} fill={C.panel} />
      <Label x={x + pad} y={y + 4.5} size={size} anchor="start" weight={700} color={C.accent}>
        {text}
      </Label>
    </g>
  )
}

/** 2 行目の流れ：データ → 錠 → S3。枠で「どこで錠が掛かるか」を示す（枠の見出しは上の線に載せる） */
function FlowRow({ y, where }: { y: number; where: Method['where'] }) {
  const frameY = y + 4
  const frameH = 45
  /** 小さな箱の上端（見出しの字の下から 6 ほどあける）。箱の下から枠の下の線までは 4.5 */
  const by = frameY + 13
  const cy = by + 13
  if (where === 's3') {
    // データ → ［S3 の中：錠 暗号化 → 保存］。「S3 に保存」は枠の右の縁から 10 内側にそろえる
    const legend = 'S3 の中で暗号化（サーバー側）'
    const fx = 140
    const fw = frameW(212, legend)
    return (
      <g>
        <Mini x={TX} y={by} w={56} text="データ" />
        <RArrow x1={TX + 56} x2={fx} y={cy} />
        <rect x={fx} y={frameY} width={fw} height={frameH} rx={8} fill="none" stroke={C.accent} strokeWidth={1.5} strokeDasharray="5 4" />
        <FrameLegend x={fx + 8} y={frameY} text={legend} />
        <Mini x={fx + 10} y={by} w={78} text="暗号化" lock tone="accent" />
        <RArrow x1={fx + 88} x2={fx + fw - 100} y={cy} />
        <Mini x={fx + fw - 100} y={by} w={90} text="S3 に保存" />
      </g>
    )
  }
  // ［アプリの中：データ → 錠 暗号化］ → S3：暗号文を保存（枠の幅は、上の見出しの札と「→ 暗号文」が右の縁と 8 以上離れる幅）
  const legend = 'アプリの中で暗号化（クライアント側）'
  const fx = TX
  const fw = frameW(246, legend)
  return (
    <g>
      <rect x={fx} y={frameY} width={fw} height={frameH} rx={8} fill="none" stroke={C.accent} strokeWidth={1.5} strokeDasharray="5 4" />
      <FrameLegend x={fx + 8} y={frameY} text={legend} />
      <Mini x={fx + 10} y={by} w={56} text="データ" />
      <RArrow x1={fx + 66} x2={fx + 90} y={cy} />
      <Mini x={fx + 90} y={by} w={78} text="暗号化" lock tone="accent" />
      <Label x={fx + 178} y={by + 17.5} size={12} anchor="start" color={C.muted}>
        → 暗号文
      </Label>
      <RArrow x1={fx + fw} x2={fx + fw + 26} y={cy} />
      <Mini x={fx + fw + 26} y={by} w={130} text="S3：暗号文を保存" />
    </g>
  )
}

function Bar({ m, y }: { m: Method; y: number }) {
  const h = barH(m)
  const nameW = Math.ceil(textWidth(m.name, 15, true))
  const lines: ReactNode[] = []
  // 1 行目の字の上端を、上の点線（区切り）から 6 ほど離す
  let ly = y + HEAD_H + FLOW_H + 20
  for (const r of m.rows) {
    r.lines.forEach((t, i) => {
      lines.push(
        <text key={`${r.label}-${i}`} x={TX + (i === 0 ? 0 : 13)} y={ly} fontSize={13} fill={C.fg}>
          {i === 0 && <tspan fontWeight={700}>{r.label}：</tspan>}
          {t}
        </text>,
      )
      ly += LINE
    })
  }
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <Label x={TX} y={y + 23} size={15} anchor="start" weight={700}>
        {m.name}
      </Label>
      <Label x={TX + nameW + 10} y={y + 23} size={13} anchor="start" color={C.muted}>
        {m.note}
      </Label>
      <OwnerTag y={y + 6} owner={m.owner} />
      <FlowRow y={y + HEAD_H} where={m.where} />
      <line x1={TX} y1={y + HEAD_H + FLOW_H + 2} x2={TR} y2={y + HEAD_H + FLOW_H + 2} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />
      {lines}
    </g>
  )
}

export default function SseComparison(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="S3 の暗号化の方式の比較：SSE-S3、SSE-KMS、SSE-C、クライアント側の暗号化を、暗号化する場所・鍵をだれが持つか・鍵を使った記録・向いている場面で比べる。下ほど自分で管理する範囲が広い"
      >
        <Label x={BAR_X} y={20} size={12.5} anchor="start" color={C.muted}>
          鍵をだれが持つかの順に並べた。2 行目の流れで、錠（暗号化）がどこで掛かるかを見る
        </Label>

        {/* 左端の縦の矢印 */}
        <line x1={AXIS_X} y1={TOP + 4} x2={AXIS_X} y2={BARS_BOTTOM - 4} stroke={C.fg} strokeWidth={2} markerEnd="url(#arrow)" />
        <text x={AXIS_X - 16} y={(TOP + BARS_BOTTOM) / 2} textAnchor="middle" fontSize={13} fontWeight={700} fill={C.fg} style={{ writingMode: 'vertical-rl' }}>
          下ほど自分で管理する範囲が広い
        </text>

        {METHODS.map((m, i) => (
          <Bar key={m.name} m={m} y={BAR_Y[i]} />
        ))}

        {/* 注記：DSSE-KMS */}
        <rect x={BAR_X} y={NOTE_Y} width={BAR_W} height={NOTE_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="6 4" />
        <text x={TX} y={NOTE_Y + 19} fontSize={12.5} fill={C.fg}>
          <tspan fontWeight={700}>DSSE-KMS</tspan>＝KMS のキーで 2 層に暗号化する方式（サーバー側）
        </text>
        <Label x={TX} y={NOTE_Y + 37} size={12.5} anchor="start">
          決まりで 2 層の暗号化が求められるときに使う。鍵の持ち主と記録は SSE-KMS と同じ
        </Label>
      </Svg>
    </div>
  )
}
