import { C, Label, Svg, type FigureProps } from './kit'

/**
 * そのほかのサービスのカテゴリの地図（静的な図）。
 * 6 本の横長のバーを上から積む：① アプリケーション統合・② ビジネスアプリケーション・③ 開発者ツール・
 * ④ エンドユーザーコンピューティング・⑤ フロントエンドウェブとモバイル・⑥ IoT。
 * 各バーの上端に番号の丸とカテゴリの名前（太字・左端に色の帯）と一言、その下にサービスを 1 行に 1 つずつ「サービス名：何をするか」で並べる。
 * SAA の範囲にも入るサービスには、行の右端に「SAA」のチップを置く（右端にそろえると、どれが SAA かを縦に見て拾える）。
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
const NOTE_H = 17
const BOTTOM_PAD = 8
const TEXT_X = 54
const NAME_SIZE = 17
const CHIP_W = 40
const CHIP_H = 19

/** 日本語の文字は全角（font-size と同じ幅）、英数字は約 0.62 倍として幅を見積もる（見出しの一言の位置に使う） */
function estimateWidth(text: string, size: number): number {
  let w = 0
  for (const ch of text) w += /[ -~]/.test(ch) ? size * 0.62 : size
  return w
}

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

/** 「SAA」のチップ（右端が x） */
function SaaChip({ x, cy }: { x: number; cy: number }) {
  return (
    <g>
      <rect x={x - CHIP_W} y={cy - CHIP_H / 2} width={CHIP_W} height={CHIP_H} rx={CHIP_H / 2} fill={C.infoSoft} stroke={C.info} strokeWidth={1.5} />
      <Label x={x - CHIP_W / 2} y={cy + 4} size={11.5} weight={700} color={C.fg}>
        SAA
      </Label>
    </g>
  )
}

/** 1 本のバー */
function CategoryBar({ c, index, y }: { c: Category; index: number; y: number }) {
  const color = toneColor(c.tone)
  const h = barHeight(c)
  const headY = y + 24
  const nameW = estimateWidth(c.name, NAME_SIZE)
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
      {/* カテゴリの名前と一言 */}
      <Label x={TEXT_X} y={headY} size={NAME_SIZE} weight={700} anchor="start">
        {c.name}
      </Label>
      <Label x={TEXT_X + nameW + 2} y={headY} size={13.5} anchor="start" color={C.muted}>
        {`（${c.hint}）`}
      </Label>
      {/* 見出しとサービスのあいだの区切り */}
      <line x1={TEXT_X} y1={y + HEAD_H - 8} x2={RIGHT - 12} y2={y + HEAD_H - 8} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />
      {/* サービスの行 */}
      {c.services.map((s) => {
        const cy = lineY - 5
        const el = (
          <g key={s.name}>
            <text x={TEXT_X} y={lineY} fontSize={15} fill={C.fg}>
              <tspan fontWeight={700}>{s.name}</tspan>
              <tspan fontSize={14}>{`：${s.desc}`}</tspan>
            </text>
            {s.saa && <SaaChip x={RIGHT - 10} cy={cy} />}
            {s.note && (
              <Label x={TEXT_X + 14} y={lineY + NOTE_H} size={12} anchor="start" color={C.muted}>
                {`（${s.note}）`}
              </Label>
            )}
          </g>
        )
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
        <SaaChip x={BAR_X + 4 + CHIP_W} cy={FOOT_Y - 4} />
        <Label x={BAR_X + 4 + CHIP_W + 8} y={FOOT_Y} size={13.5} anchor="start">
          どれも CLF の範囲。「SAA」のチップは SAA でも問われるサービス
        </Label>
      </Svg>
    </div>
  )
}
