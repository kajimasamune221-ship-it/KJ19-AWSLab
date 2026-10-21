import { C, Label, Svg, type FigureProps } from './kit'

/**
 * S3 の基本（静的な図）。上から下へ：
 * バケット（example-photos。名前は全体で 1 つ・リージョンを選ぶ）
 *   → 区画「画面での見え方」：フォルダの形の 2026/・10/・docs/ と、その中のファイル（字下げで入れ子を示す）
 *   → 区画「本当の中身（フラットな一覧）」：キーを等幅で書いた横長のバー 3 本。プレフィックス（2026/10/ など）に下線と吹き出し
 * → trip.jpg のバーから引き出し線で、オブジェクト 1 つの中身（キー・データ・メタデータ・バージョン ID）のカード
 * → 同じキーの版 1〜3 を少しずらして重ねたカード（バージョニング）
 * → URL（API）で出し入れする・初めは非公開、の 1 行と URL の例（バケット名・リージョン・キーの位置を示す）
 *
 * 等幅の文字は textLength で 1 文字の幅をそろえ、下線・吹き出しの位置を文字数から決める（端末のフォントが違っても合う）
 */

const W = 560
const M = 12
/** バケットの中身の左右の端 */
const IX0 = 30
const IX1 = 530

/** 等幅の文字 1 つの幅（文字の大きさ × 0.6。textLength でこの幅にそろえる） */
const cw = (size: number) => size * 0.6

// ---------------- バケット ----------------
const BK_Y = 6
const RIM = 9
const TAPER = 14
const HEAD_H = 92

// 区画 A：画面での見え方
const SA_Y = BK_Y + HEAD_H
const TREE_TOP = 38
const TREE_PITCH = 22
const TREE_INDENT = 26

interface Node {
  name: string
  kind: 'folder' | 'file'
  depth: number
  parent?: number
}
const TREE: Node[] = [
  { name: '2026/', kind: 'folder', depth: 0 },
  { name: '10/', kind: 'folder', depth: 1, parent: 0 },
  { name: 'trip.jpg', kind: 'file', depth: 2, parent: 1 },
  { name: 'menu.png', kind: 'file', depth: 2, parent: 1 },
  { name: 'docs/', kind: 'folder', depth: 0 },
  { name: 'manual.pdf', kind: 'file', depth: 1, parent: 4 },
]
const SA_H = TREE_TOP + TREE.length * TREE_PITCH + 8

// 区画 B：本当の中身
const SB_Y = SA_Y + SA_H + 10
const KEYS = [
  { prefix: '2026/10/', name: 'trip.jpg' },
  { prefix: '2026/10/', name: 'menu.png' },
  { prefix: 'docs/', name: 'manual.pdf' },
]
const BUBBLE_Y = SB_Y + 32
const BUBBLE_H = 26
const BAR_X0 = IX0 + 10
const BAR_X1 = IX1 - 72
const BAR_H = 30
const BAR_PITCH = 38
const BAR_Y0 = BUBBLE_Y + BUBBLE_H + 12
const KEY_SIZE = 14
const KEY_X = BAR_X0 + 12
const SB_H = BAR_Y0 + (KEYS.length - 1) * BAR_PITCH + BAR_H + 12 - SB_Y
const BK_B = SB_Y + SB_H + 14

// ---------------- 引き出し線とオブジェクトのカード ----------------
/** 引き出し線の縦の部分の x（バーの右の空きを通る） */
const LX = IX1 - 36
const CARD_Y = BK_B + 30
const ROW_H = 24
const ROW_PITCH = 30
const PARTS: { label: string; value: string; mono?: boolean }[] = [
  { label: 'キー（名前）', value: '2026/10/trip.jpg', mono: true },
  { label: 'データ（ファイルの本体）', value: '写真そのもの' },
  { label: 'メタデータ（種類・更新日時など）', value: 'image/jpeg・2026-10-03' },
  { label: 'バージョン ID', value: 'バージョニングが有効なとき' },
]
const CARD_H = 34 + PARTS.length * ROW_PITCH + 4

// ---------------- バージョンの重なり ----------------
const STACK_TOP = CARD_Y + CARD_H + 30
const V_OFF_X = 16
/** 後ろの版のカードが見える帯の高さ（13 の文字の上下に 4 以上のすき間を残す） */
const V_OFF_Y = 24
const V_W = 440
const V_H = 34
/** いちばん手前（版 3）のカードの上端 */
const VS_Y = STACK_TOP + V_OFF_Y * 2
const VER_LINE_Y = VS_Y + V_H + 24

// ---------------- URL ----------------
const BT_Y = VER_LINE_Y + 30
const URL_SIZE = 13
const URL1 = 'https://example-photos.s3.ap-northeast-1.amazonaws.com'
const URL2 = '/2026/10/trip.jpg'
const URL1_Y = BT_Y + 46
const URL2_Y = URL1_Y + 40
const H = URL2_Y + 26

/** 等幅の文字。textLength で 1 文字の幅をそろえる（下線などを文字数から置けるように） */
function Mono({ x, y, text, size = 14, color = C.fg, weight = 400, anchor = 'start' }: { x: number; y: number; text: string; size?: number; color?: string; weight?: number; anchor?: 'start' | 'end' }) {
  return (
    <text x={x} y={y} fontSize={size} fill={color} fontWeight={weight} textAnchor={anchor} textLength={text.length * cw(size)} lengthAdjust="spacing" style={{ fontFamily: 'var(--font-mono)' }}>
      {text}
    </text>
  )
}

/** フォルダの絵（タブつき）。(x, y) は中心 */
function FolderIcon({ x, y }: { x: number; y: number }) {
  return <path d={`M${x - 9} ${y - 6}h6l2-2h10v15h-18z`} fill={C.amberSoft} stroke={C.amber} strokeWidth={1.5} strokeLinejoin="round" />
}

/** ファイルの絵（角の折れた紙）。(x, y) は中心 */
function FileIcon({ x, y, stroke = C.line }: { x: number; y: number; stroke?: string }) {
  return (
    <g>
      <path d={`M${x - 6} ${y - 8}h8l4 4v12h-12z`} fill={C.bg} stroke={stroke} strokeWidth={1.5} strokeLinejoin="round" />
      <path d={`M${x + 2} ${y - 8}v4h4`} fill="none" stroke={stroke} strokeWidth={1.2} />
    </g>
  )
}

/** 区画の枠と見出し */
function Section({ y, h, title, right }: { y: number; h: number; title: string; right?: string }) {
  return (
    <g>
      <rect x={IX0} y={y} width={IX1 - IX0} height={h} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <Label x={IX0 + 14} y={y + 22} size={14} weight={700} anchor="start">
        {title}
      </Label>
      {right && (
        <Label x={IX1 - 14} y={y + 22} size={12.5} anchor="end" color={C.muted}>
          {right}
        </Label>
      )}
    </g>
  )
}

function Bucket() {
  const cx = W / 2
  const rx = (W - M * 2) / 2
  return (
    <g>
      {/* 胴（下がすこしすぼまる）と、ふちの楕円 */}
      <path d={`M${M} ${BK_Y + RIM}L${M + TAPER} ${BK_B}H${W - M - TAPER}L${W - M} ${BK_Y + RIM}`} fill={C.panel} stroke={C.accent} strokeWidth={2} strokeLinejoin="round" />
      <ellipse cx={cx} cy={BK_Y + RIM} rx={rx} ry={RIM} fill={C.panel} stroke={C.accent} strokeWidth={2} />
      <text x={IX0} y={BK_Y + 44} fontSize={16} fontWeight={700} fill={C.fg}>
        バケット：
        <tspan style={{ fontFamily: 'var(--font-mono)' }} fill={C.accent}>
          example-photos
        </tspan>
      </text>
      <Label x={IX0} y={BK_Y + 65} size={12.5} anchor="start" color={C.muted}>
        名前は全体で 1 つだけ（ほかのアカウントのバケットとも重ならない）
      </Label>
      <Label x={IX0} y={BK_Y + 83} size={12.5} anchor="start" color={C.muted}>
        作るときにリージョンを選ぶ
      </Label>
    </g>
  )
}

/** 区画 A：フォルダのように見える入れ子 */
function TreeView() {
  const rowMid = (i: number) => SA_Y + TREE_TOP + i * TREE_PITCH + TREE_PITCH / 2
  const iconX = (depth: number) => IX0 + 24 + depth * TREE_INDENT
  return (
    <g>
      <Section y={SA_Y} h={SA_H} title="画面での見え方" right="フォルダのように見える" />
      {TREE.map((n, i) =>
        n.parent === undefined ? null : (
          <path
            key={`c-${i}`}
            d={`M${iconX(TREE[n.parent].depth)} ${rowMid(n.parent) + 9}V${rowMid(i)}H${iconX(n.depth) - 11}`}
            fill="none"
            stroke={C.line}
            strokeWidth={1.4}
          />
        ),
      )}
      {TREE.map((n, i) => (
        <g key={n.name}>
          {n.kind === 'folder' ? <FolderIcon x={iconX(n.depth)} y={rowMid(i)} /> : <FileIcon x={iconX(n.depth)} y={rowMid(i)} stroke={n.name === 'trip.jpg' ? C.accent : C.line} />}
          <Mono x={iconX(n.depth) + 16} y={rowMid(i) + 5} text={n.name} size={14} weight={n.kind === 'folder' ? 700 : 400} />
        </g>
      ))}
    </g>
  )
}

/** 区画 B：キーのフラットな一覧 */
function FlatList() {
  const pointerX = KEY_X + 4 * cw(KEY_SIZE) // 「2026/10/」のまん中
  return (
    <g>
      <Section y={SB_Y} h={SB_H} title="本当の中身（フラットな一覧）" right="1 行 ＝ オブジェクト 1 つ" />
      {/* 吹き出し：プレフィックス */}
      <rect x={BAR_X0} y={BUBBLE_Y} width={IX1 - 10 - BAR_X0} height={BUBBLE_H} rx={8} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} />
      <path d={`M${pointerX - 7} ${BUBBLE_Y + BUBBLE_H - 0.5}h14l-7 9z`} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} strokeLinejoin="round" />
      <rect x={pointerX - 6} y={BUBBLE_Y + BUBBLE_H - 2} width={12} height={3} fill={C.accentSoft} />
      <Label x={(BAR_X0 + IX1 - 10) / 2} y={BUBBLE_Y + 18} size={13} weight={700}>
        プレフィックス：フォルダのように見えるが、キー（名前）の一部
      </Label>

      {KEYS.map((k, i) => {
        const y = BAR_Y0 + i * BAR_PITCH
        const zoom = i === 0
        const pw = k.prefix.length * cw(KEY_SIZE)
        return (
          <g key={k.prefix + k.name}>
            <rect x={BAR_X0} y={y} width={BAR_X1 - BAR_X0} height={BAR_H} rx={7} fill={C.panel} stroke={zoom ? C.accent : C.line} strokeWidth={zoom ? 2.5 : 1.5} />
            {/* プレフィックスの下線（強調の印。字の下から 2 以上離す） */}
            <rect x={KEY_X} y={y + 24} width={pw} height={2.5} rx={1} fill={C.accent} />
            <Mono x={KEY_X} y={y + 20} text={k.prefix + k.name} size={KEY_SIZE} />
            <FileIcon x={BAR_X1 - 18} y={y + BAR_H / 2} stroke={zoom ? C.accent : C.line} />
          </g>
        )
      })}
    </g>
  )
}

/** trip.jpg のバーから、下のカードへの引き出し線 */
function Leader() {
  const y = BAR_Y0 + BAR_H / 2
  return (
    <g>
      <path d={`M${BAR_X1} ${y}H${LX}V${CARD_Y - 3}`} fill="none" stroke={C.accent} strokeWidth={2} markerEnd="url(#arrow-accent)" />
      <Label x={LX - 8} y={BK_B + 20} size={12.5} anchor="end" weight={700} color={C.accent}>
        この 1 つを拡大
      </Label>
    </g>
  )
}

/** オブジェクト 1 つの中身 */
function ObjectCard() {
  return (
    <g>
      <rect x={IX0} y={CARD_Y} width={IX1 - IX0} height={CARD_H} rx={10} fill={C.bg} stroke={C.accent} strokeWidth={2} />
      <Label x={IX0 + 14} y={CARD_Y + 22} size={14} weight={700} anchor="start">
        オブジェクト 1 つの中身
      </Label>
      <Mono x={IX1 - 14} y={CARD_Y + 22} text="2026/10/trip.jpg" size={13} color={C.muted} anchor="end" />
      {PARTS.map((p, i) => {
        const y = CARD_Y + 34 + i * ROW_PITCH
        const x0 = IX0 + 12
        const x1 = IX1 - 12
        return (
          <g key={p.label}>
            <rect x={x0} y={y} width={x1 - x0} height={ROW_H} rx={6} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
            <Label x={x0 + 10} y={y + 17} size={13} weight={700} anchor="start">
              {p.label}
            </Label>
            {p.mono ? (
              <Mono x={x1 - 10} y={y + 17} text={p.value} size={12.5} color={C.muted} anchor="end" />
            ) : (
              <Label x={x1 - 10} y={y + 17} size={12.5} anchor="end" color={C.muted}>
                {p.value}
              </Label>
            )}
          </g>
        )
      })}
    </g>
  )
}

/** 同じキーの版を 3 枚重ねたカード */
function VersionStack() {
  const cards = ['版 1', '版 2', '版 3（最新）']
  return (
    <g>
      <line x1={W / 2} y1={CARD_Y + CARD_H} x2={W / 2} y2={STACK_TOP - 3} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
      <Label x={W / 2 + 10} y={STACK_TOP - 10} size={12} anchor="start" color={C.muted}>
        同じキーに上書きするたびに版が増える
      </Label>
      {cards.map((name, i) => {
        const front = i === cards.length - 1
        const x = IX0 + V_OFF_X * (cards.length - 1 - i)
        const y = STACK_TOP + V_OFF_Y * i
        return (
          <g key={name}>
            <rect x={x} y={y} width={V_W} height={V_H} rx={7} fill={front ? C.accentSoft : C.panel} stroke={front ? C.accent : C.line} strokeWidth={front ? 2 : 1.5} />
            <Label x={x + V_W - 10} y={front ? y + 22 : y + 17} size={13} weight={700} anchor="end" color={front ? C.fg : C.muted}>
              {name}
            </Label>
            {front && (
              <g>
                <Mono x={x + 12} y={y + 22} text="2026/10/trip.jpg" size={13} />
                <Label x={x + 12 + 16 * cw(13) + 6} y={y + 22} size={12.5} anchor="start" color={C.muted}>
                  （同じキー）
                </Label>
              </g>
            )}
          </g>
        )
      })}
      <Label x={IX0} y={VER_LINE_Y} size={13} anchor="start">
        <tspan fontWeight={700}>バージョニング（有効にしたとき）：</tspan>上書きや削除をしても、前の版に戻せる
      </Label>
    </g>
  )
}

/** URL の中の範囲（文字の位置 from〜to）に下線と名前を付ける */
function UrlPart({ x, y, from, to, label }: { x: number; y: number; from: number; to: number; label: string }) {
  const c = cw(URL_SIZE)
  const x1 = x + from * c
  const x2 = x + to * c
  return (
    <g>
      <rect x={x1} y={y + 4} width={x2 - x1} height={2.5} rx={1} fill={C.accent} />
      <Label x={(x1 + x2) / 2} y={y + 20} size={11.5} color={C.accent} weight={700}>
        {label}
      </Label>
    </g>
  )
}

function UrlNote() {
  return (
    <g>
      <Label x={IX0} y={BT_Y} size={13} anchor="start">
        <tspan fontWeight={700}>オブジェクトは URL（API）で出し入れする。</tspan>
      </Label>
      <Label x={IX0} y={BT_Y + 20} size={13} anchor="start">
        読めるのは許可された人だけ（新しいバケットは初めは非公開）
      </Label>
      <Mono x={IX0} y={URL1_Y} text={URL1} size={URL_SIZE} />
      <UrlPart x={IX0} y={URL1_Y} from={8} to={22} label="バケット名" />
      <UrlPart x={IX0} y={URL1_Y} from={26} to={40} label="リージョン" />
      <Mono x={IX0} y={URL2_Y} text={URL2} size={URL_SIZE} />
      <UrlPart x={IX0} y={URL2_Y} from={1} to={URL2.length} label="キー（オブジェクトの名前）" />
    </g>
  )
}

export default function S3Basics(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="S3 の基本：バケット（名前は全体で 1 つ・リージョンを選ぶ）の中は、画面ではフォルダのように見えるが本当はキーのフラットな一覧で、プレフィックスはキーの一部。オブジェクトはキー・データ・メタデータ・バージョン ID でできていて、バージョニングを有効にすると前の版に戻せる。出し入れは URL（API）で、新しいバケットは初めは非公開"
      >
        <Bucket />
        <TreeView />
        <FlatList />
        <Leader />
        <ObjectCard />
        <VersionStack />
        <UrlNote />
      </Svg>
    </div>
  )
}
