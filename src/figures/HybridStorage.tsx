import { Box, C, Label, Svg, type FigureProps } from './kit'

/**
 * AWS Storage Gateway の 3 種類（静的な図）。
 * 上に見出しの行「社内（オンプレミス）→ AWS Storage Gateway → AWS の保存先」（下の帯の 3 つの箱の列と位置をそろえる）。
 * その下に横長の帯を 3 本積む：① ファイルゲートウェイ ② ボリュームゲートウェイ ③ テープゲートウェイ。
 * 各帯は 1 行目に名前（太字）と「社内での見え方：…」のタグ、2 行目に「社内 → ゲートウェイ → AWS」の 3 つの箱と矢印、3 行目に説明。
 * ゲートウェイの列と AWS の列の間に 3 本の帯を貫く縦の点線（インターネット・VPN・AWS Direct Connect）。
 * 説明の文字は点線と重なる所があるので、帯の色のふちを付けて読めるようにしている
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

interface Gateway {
  name: string
  en: string
  tag: string
  /** 社内 → ゲートウェイ → AWS の 3 つの箱（名前と小さな補足） */
  boxes: [string, string?][]
  desc: string[]
  tone: Tone
}

const GATEWAYS: Gateway[] = [
  {
    name: 'ファイルゲートウェイ',
    en: 'Amazon S3 File Gateway',
    tag: '社内での見え方：共有フォルダ',
    boxes: [
      ['社内の PC', 'NFS・SMB'],
      ['ゲートウェイ'],
      ['Amazon S3', 'オブジェクト'],
    ],
    desc: ['共有フォルダ（NFS・SMB）に置いたファイル 1 つが、S3 のオブジェクト 1 つになる'],
    tone: 'info',
  },
  {
    name: 'ボリュームゲートウェイ',
    en: 'Volume Gateway',
    tag: '社内での見え方：ディスク',
    boxes: [
      ['社内のサーバー', 'iSCSI'],
      ['ゲートウェイ'],
      ['AWS に保存', 'EBS スナップショット'],
    ],
    desc: [
      'ディスク（iSCSI）のデータを AWS 側に保存・バックアップする',
      '（中身は自分の S3 バケットとしては見えない）',
      'ある時点の写しは EBS スナップショットになり、EBS ボリュームとして復元できる',
    ],
    tone: 'amber',
  },
  {
    name: 'テープゲートウェイ',
    en: 'Tape Gateway',
    tag: '社内での見え方：テープ',
    boxes: [
      ['バックアップソフト', 'iSCSI の仮想テープ'],
      ['ゲートウェイ'],
      ['Amazon S3', 'Glacier へアーカイブ'],
    ],
    desc: [
      '仮想テープ（iSCSI の仮想テープライブラリ）に書いたデータを S3 に置く',
      '長く保管するテープは S3 Glacier Flexible Retrieval／',
      'S3 Glacier Deep Archive へアーカイブする',
    ],
    tone: 'accent',
  },
]
const NUMS = ['①', '②', '③']

const W = 600
const BAND_X = 12
const BAND_R = W - 12
const COL_W = 150
const COL_X = [24, 225, 426]
const colC = (i: number) => COL_X[i] + COL_W / 2
/** ゲートウェイの列と AWS の列の間（縦の点線） */
const NET_X = (COL_X[1] + COL_W + COL_X[2]) / 2

const HEAD_Y = 24
const BAND_TOP = 80
const BAND_GAP = 12
const BOX_Y = 42
const BOX_H = 46
const DESC_Y = 108
const DESC_PITCH = 18
const bandH = (g: Gateway) => DESC_Y + (g.desc.length - 1) * DESC_PITCH + 14
const BAND_Y = GATEWAYS.reduce<number[]>((ys, _, i) => [...ys, i === 0 ? BAND_TOP : ys[i - 1] + bandH(GATEWAYS[i - 1]) + BAND_GAP], [])
const BANDS_BOTTOM = BAND_Y[GATEWAYS.length - 1] + bandH(GATEWAYS[GATEWAYS.length - 1])
const FOOT_Y = BANDS_BOTTOM + 28
const H = FOOT_Y + 12

const TAG_SIZE = 12.5
const TAG_H = 22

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

/** 帯の色のふちを付けた文字（縦の点線の上でも読める） */
function HaloText({ x, y, children }: { x: number; y: number; children: string }) {
  return (
    <text x={x} y={y} fontSize={13} fill={C.fg} stroke={C.panel} strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">
      {children}
    </text>
  )
}

/** 帯の背景（縦の点線はこの上、中身の下に描く） */
function BandBack({ g, i }: { g: Gateway; i: number }) {
  const y = BAND_Y[i]
  return <rect x={BAND_X} y={y} width={BAND_R - BAND_X} height={bandH(g)} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
}

/** 帯の中身 */
function Band({ g, i }: { g: Gateway; i: number }) {
  const y = BAND_Y[i]
  const h = bandH(g)
  const tagW = Math.ceil(textWidth(g.tag, TAG_SIZE)) + 18
  const tagX = BAND_R - 12 - tagW
  const by = y + BOX_Y
  return (
    <g>
      {/* 左端の色の帯（補助） */}
      <rect x={BAND_X + 3} y={y + 8} width={5} height={h - 16} rx={2.5} fill={C[g.tone]} />
      {/* 1 行目：名前とタグ */}
      <text x={COL_X[0]} y={y + 26} fontSize={15} fontWeight={700} fill={C.fg}>
        {NUMS[i]} {g.name}
        <tspan fontSize={13} fontWeight={400} fill={C.muted}>
          （{g.en}）
        </tspan>
      </text>
      <rect x={tagX} y={y + 10} width={tagW} height={TAG_H} rx={TAG_H / 2} fill={C[`${g.tone}Soft` as const]} stroke={C[g.tone]} strokeWidth={1.3} />
      <Label x={tagX + tagW / 2} y={y + 10 + 15.5} size={TAG_SIZE} weight={700}>
        {g.tag}
      </Label>
      {/* 2 行目：社内 → ゲートウェイ → AWS */}
      {g.boxes.map(([label, sub], j) => (
        <Box key={label} x={COL_X[j]} y={by} w={COL_W} h={BOX_H} label={label} sub={sub} active={j === 1} tone={g.tone} fontSize={13} />
      ))}
      {[0, 1].map((j) => (
        <line
          key={j}
          x1={COL_X[j] + COL_W + 3}
          y1={by + BOX_H / 2}
          x2={COL_X[j + 1] - 3}
          y2={by + BOX_H / 2}
          stroke={C[g.tone]}
          strokeWidth={2.2}
          markerEnd={`url(#arrow-${g.tone})`}
        />
      ))}
      {/* 3 行目：説明 */}
      {g.desc.map((d, j) => (
        <HaloText key={d} x={COL_X[0]} y={y + DESC_Y + j * DESC_PITCH}>
          {d}
        </HaloText>
      ))}
    </g>
  )
}

export default function HybridStorage(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="AWS Storage Gateway の 3 種類：ファイルゲートウェイは共有フォルダのファイルを S3 のオブジェクトに、ボリュームゲートウェイはディスク（iSCSI）のデータを AWS に保存・バックアップ、テープゲートウェイは仮想テープを S3 に置いて Glacier へアーカイブする。社内のアプリを変えずに AWS のストレージを使う入口"
      >
        {/* 見出しの行（帯の 3 つの箱の列と位置をそろえる） */}
        <Label x={colC(0)} y={HEAD_Y} size={13} weight={700}>
          社内（オンプレミス）
        </Label>
        <Label x={colC(1)} y={HEAD_Y} size={13} weight={700}>
          AWS Storage Gateway
        </Label>
        <Label x={colC(2)} y={HEAD_Y} size={13} weight={700}>
          AWS の保存先
        </Label>
        {[0, 1].map((j) => (
          <Label key={j} x={(COL_X[j] + COL_W + COL_X[j + 1]) / 2} y={HEAD_Y} size={14} weight={700} color={C.muted}>
            →
          </Label>
        ))}
        {/* ゲートウェイの列の上の補足 */}
        <Label x={colC(1)} y={HEAD_Y + 22} size={12} color={C.muted}>
          ふつうは社内に置く仮想マシン
        </Label>
        <Label x={colC(1)} y={HEAD_Y + 38} size={12} color={C.muted}>
          よく使うデータは手元にキャッシュ
        </Label>

        {/* 帯の背景 → 縦の点線 → 帯の中身、の順に重ねる（点線は箱・タグ・文字の下） */}
        {GATEWAYS.map((g, i) => (
          <BandBack key={g.name} g={g} i={i} />
        ))}
        {/* ゲートウェイの列と AWS の列の間を貫く縦の点線 */}
        <line x1={NET_X} y1={HEAD_Y + 46} x2={NET_X} y2={BANDS_BOTTOM + 4} stroke={C.info} strokeWidth={2} strokeDasharray="5 5" />
        {GATEWAYS.map((g, i) => (
          <Band key={g.name} g={g} i={i} />
        ))}
        <Label x={NET_X + 9} y={HEAD_Y + 22} size={12} anchor="start" weight={700} color={C.info}>
          インターネット・VPN・
        </Label>
        <Label x={NET_X + 9} y={HEAD_Y + 38} size={12} anchor="start" weight={700} color={C.info}>
          AWS Direct Connect
        </Label>

        <Label x={W / 2} y={FOOT_Y} size={13.5} weight={700}>
          社内のアプリを変えずに、AWS のストレージを使う入口（ハイブリッド）
        </Label>
      </Svg>
    </div>
  )
}
