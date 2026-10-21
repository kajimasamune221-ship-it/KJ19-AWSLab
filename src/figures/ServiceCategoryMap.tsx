import { useLayoutEffect, useRef, useState } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * そのほかのサービスのカテゴリの地図（静的な図）。
 * 6 本の横長のバーを上から積む：① アプリケーション統合・② ビジネスアプリケーション・③ 開発者ツール・
 * ④ エンドユーザーコンピューティング・⑤ フロントエンドウェブとモバイル・⑥ IoT。
 * 各バーの上端に番号の丸とカテゴリの名前（太字・左端に色の帯）と一言、その下にサービスを 1 行に 1 つずつ「サービス名：何をするか」で並べる。
 * SAA の範囲にも入るサービスには、サービス名のすぐ後ろに「SAA」のチップを置く（名前との対応が一目で分かるように。
 * 名前の幅は描いたあとに実際の文字の長さを測って決め、フォントの読み込みが終わったらもう一度測る。測れないときは kit の textWidth〈広めの見積もり〉を使う）。
 * カテゴリの区別は色の帯だけでなく番号と名前の文字で示す。スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber' | 'fg'

interface Service {
  name: string
  desc: string
  /** SAA でも問われるサービス */
  saa?: boolean
  /** 旧称などの小さな補足（次の行に出す） */
  note?: string
}

interface Category {
  name: string
  hint: string
  tone: Tone
  services: Service[]
}

const CATEGORIES: Category[] = [
  {
    name: 'アプリケーション統合',
    hint: 'アプリどうしをつなぐ',
    tone: 'accent',
    services: [
      { name: 'Amazon SQS', desc: 'キュー＝順番待ちの箱', saa: true },
      { name: 'Amazon SNS', desc: 'トピック＝一斉通知', saa: true },
      { name: 'Amazon EventBridge', desc: 'イベントで処理をつなぐ', saa: true },
      { name: 'AWS Step Functions', desc: '処理の手順の流れを管理', saa: true },
    ],
  },
  {
    name: 'ビジネスアプリケーション',
    hint: '業務にそのまま使える',
    tone: 'info',
    services: [
      { name: 'Amazon Connect', desc: 'クラウドのコールセンター' },
      { name: 'Amazon SES', desc: 'メールの送信' },
    ],
  },
  {
    name: '開発者ツール',
    hint: '作って届ける作業を助ける',
    tone: 'amber',
    services: [
      { name: 'AWS CodeBuild', desc: 'ビルドとテスト' },
      { name: 'AWS CodePipeline', desc: 'リリースの流れを自動化' },
      { name: 'AWS X-Ray', desc: '処理の流れを追跡し、遅い所を見つける', saa: true },
    ],
  },
  {
    name: 'エンドユーザーコンピューティング',
    hint: '画面やアプリを手元に配信',
    tone: 'ok',
    services: [
      { name: 'Amazon WorkSpaces', desc: '仮想デスクトップ' },
      { name: 'Amazon WorkSpaces Applications', desc: 'アプリだけを配信', note: '旧称 Amazon AppStream 2.0' },
      { name: 'Amazon WorkSpaces Secure Browser', desc: '安全なブラウザー' },
    ],
  },
  {
    name: 'フロントエンドウェブとモバイル',
    hint: 'アプリの表側と入口',
    tone: 'warn',
    services: [
      { name: 'AWS Amplify', desc: 'Web・モバイルのアプリを作って公開', saa: true },
      { name: 'Amazon API Gateway', desc: 'API を公開する入口', saa: true },
    ],
  },
  {
    name: 'IoT',
    hint: '機器をクラウドにつなぐ',
    tone: 'fg',
    services: [{ name: 'AWS IoT Core', desc: 'たくさんの機器をクラウドにつなぐ' }],
  },
]

const W = 560
const PAD = 10
const BAR_X = PAD
const BAR_W = W - PAD * 2
const RIGHT = BAR_X + BAR_W
const TOP = 10
const GAP = 10
/** 見出しの行の高さ（バーの上端から最初のサービスの行まで） */
const HEAD_H = 44
const LINE_H = 24
const NOTE_H = 18
const BOTTOM_PAD = 8
const TEXT_X = 54
const NAME_SIZE = 17
const SVC_SIZE = 15
const CHIP_W = 42
const CHIP_H = 20
/** サービス名とチップのあいだ */
const CHIP_GAP = 8
/** チップと、後ろの「：何をするか」のあいだ（全角の「：」の字の箱とチップの枠の線を 4 以上離す） */
const CHIP_AFTER = 6

function barHeight(c: Category): number {
  const notes = c.services.filter((s) => s.note).length
  return HEAD_H + c.services.length * LINE_H + notes * NOTE_H + BOTTOM_PAD
}

const BAR_Y: number[] = []
{
  let y = TOP
  for (const c of CATEGORIES) {
    BAR_Y.push(y)
    y += barHeight(c) + GAP
  }
}
const FOOT_Y = BAR_Y[CATEGORIES.length - 1] + barHeight(CATEGORIES[CATEGORIES.length - 1]) + GAP + 14
const H = FOOT_Y + 16

const toneColor = (tone: Tone) => (tone === 'fg' ? C.fg : C[tone])

/** 「SAA」のチップ（左端が x、中央の高さが cy） */
function SaaChip({ x, cy }: { x: number; cy: number }) {
  return (
    <g>
      <rect x={x} y={cy - CHIP_H / 2} width={CHIP_W} height={CHIP_H} rx={CHIP_H / 2} fill={C.infoSoft} stroke={C.info} strokeWidth={1.5} />
      <Label x={x + CHIP_W / 2} y={cy + 4.5} size={12.5} weight={700} color={C.fg}>
        SAA
      </Label>
    </g>
  )
}

/** サービスの 1 行。SAA のサービスは「サービス名［SAA］：何をするか」、それ以外は「サービス名：何をするか」 */
function ServiceRow({ s, y }: { s: Service; y: number }) {
  const nameRef = useRef<SVGTextElement>(null)
  const [nameW, setNameW] = useState(() => textWidth(s.name, SVC_SIZE, true))
  // 描いたあとに実際の長さを測る。フォントの読み込みで字幅が変わったときも測り直す（チップが名前にかからないように）
  useLayoutEffect(() => {
    if (!s.saa) return
    const measure = () => {
      const el = nameRef.current
      if (!el || typeof el.getComputedTextLength !== 'function') return
      const w = el.getComputedTextLength()
      if (w > 0) setNameW(w)
    }
    measure()
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined
    if (!fonts) return
    let alive = true
    fonts.ready.then(() => alive && measure())
    fonts.addEventListener('loadingdone', measure)
    return () => {
      alive = false
      fonts.removeEventListener('loadingdone', measure)
    }
  }, [s.saa, s.name])
  const chipX = TEXT_X + nameW + CHIP_GAP
  return (
    <g>
      {s.saa ? (
        <>
          <text ref={nameRef} x={TEXT_X} y={y} fontSize={SVC_SIZE} fontWeight={700} fill={C.fg}>
            {s.name}
          </text>
          <SaaChip x={chipX} cy={y - 5} />
          <text x={chipX + CHIP_W + CHIP_AFTER} y={y} fontSize={14} fill={C.fg}>
            {`：${s.desc}`}
          </text>
        </>
      ) : (
        <text x={TEXT_X} y={y} fontSize={SVC_SIZE} fill={C.fg}>
          <tspan fontWeight={700}>{s.name}</tspan>
          <tspan fontSize={14}>{`：${s.desc}`}</tspan>
        </text>
      )}
      {s.note && (
        <Label x={TEXT_X + 14} y={y + NOTE_H} size={13} anchor="start" color={C.muted}>
          {`（${s.note}）`}
        </Label>
      )}
    </g>
  )
}

/** 1 本のバー */
function CategoryBar({ c, index, y }: { c: Category; index: number; y: number }) {
  const color = toneColor(c.tone)
  const h = barHeight(c)
  const headY = y + 24
  let lineY = y + HEAD_H + 14
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={12} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      {/* 左端の色の帯 */}
      <rect x={BAR_X + 4} y={y + 8} width={5} height={h - 16} rx={2.5} fill={color} />
      {/* 番号の丸 */}
      <circle cx={36} cy={headY - 5} r={11} fill={color} />
      <Label x={36} y={headY - 0.5} size={13} weight={700} color={C.bg}>
        {index + 1}
      </Label>
      {/* カテゴリの名前と一言（1 つの text に続けて書く。端末の字幅が違っても間が空きすぎない） */}
      <text x={TEXT_X} y={headY} fill={C.fg}>
        <tspan fontSize={NAME_SIZE} fontWeight={700}>
          {c.name}
        </tspan>
        <tspan fontSize={13.5} fill={C.muted} dx={2}>
          {`（${c.hint}）`}
        </tspan>
      </text>
      {/* 見出しとサービスのあいだの区切り */}
      <line x1={TEXT_X} y1={y + HEAD_H - 8} x2={RIGHT - 12} y2={y + HEAD_H - 8} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />
      {/* サービスの行 */}
      {c.services.map((s) => {
        const el = <ServiceRow key={s.name} s={s} y={lineY} />
        lineY += LINE_H + (s.note ? NOTE_H : 0)
        return el
      })}
    </g>
  )
}

export default function ServiceCategoryMap(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="そのほかのサービスを 6 つのカテゴリ（アプリケーション統合・ビジネスアプリケーション・開発者ツール・エンドユーザーコンピューティング・フロントエンドウェブとモバイル・IoT）に分け、代表のサービスと一言を並べた地図。SAA でも問われるサービスには SAA のチップが付く"
      >
        {CATEGORIES.map((c, i) => (
          <CategoryBar key={c.name} c={c} index={i} y={BAR_Y[i]} />
        ))}
        {/* 図の下の 1 行 */}
        <SaaChip x={BAR_X + 4} cy={FOOT_Y - 4.5} />
        <Label x={BAR_X + 4 + CHIP_W + 8} y={FOOT_Y} size={13.5} anchor="start">
          どれも CLF の範囲。「SAA」のチップは SAA でも問われるサービス
        </Label>
      </Svg>
    </div>
  )
}
