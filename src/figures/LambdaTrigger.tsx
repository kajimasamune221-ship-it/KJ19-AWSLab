import { AnimatePresence, motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * AWS Lambda がイベントで動くしくみ（6コマ）。上から下への縦の流れ図：
 * 利用者（スマホ）→ S3 バケット uploads → 稲妻（イベント）→ Lambda 関数「縮小する関数」→ S3 バケット thumbnails
 * 0 利用者が画像を uploads にアップロード（ほかは薄く）
 * 1 S3 がイベントを通知し、関数が起動（稲妻が光り、箱が点線から実線に）
 * 2 関数が縮小した画像を別のバケット thumbnails に保存（同じバケットに書くとくり返すおそれの注記）
 * 3 処理が終わると関数は止まり、料金はかからない（箱が点線に戻る）
 * 4 画像が 3 枚届くと関数が 3 つ同時に動く（箱が 1 行に 3 つ）
 * 5 まとめ（イベントで起動・使った分だけ・1 回最大 15 分）
 *
 * 動いている部品は太枠（accent）で強調し、状態は「起動」「停止」などの文字でも示す。
 * 料金は「料金：かかる／かからない」の文字で切り替える（金額は出さない）。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
const CX = W / 2

const PHONE = { x: CX - 22, y: 14, w: 44, h: 72 }
/** S3 バケット（上のふち 12 を含む） */
const UP = { x: 170, y: 126, w: 220, h: 78 }
const UP_B = UP.y + UP.h
/** 稲妻の中心 */
const BOLT_Y = 224
/** 5 コマ目：3 つの関数へ分かれる線の高さ */
const FORK_Y = 246
/** 関数の箱 */
const FN = { y: 268, h: 60 }
const FN_B = FN.y + FN.h
/** 1 つのときの関数の箱。「処理中：縮小した画像を作る」（太字 13・約 169）が文字の左端 48 から右の枠まで 30 以上あく幅 */
const SINGLE = { x: 150, w: 260 }
const TRIPLE_W = 164
const TRIPLE_X = [26, 198, 370] as const
const tripleCx = (i: number) => TRIPLE_X[i] + TRIPLE_W / 2
/** 5 コマ目：3 つの関数から thumbnails へ集まる線の高さ */
const FORK2_Y = 350
/** 料金の表示（関数のすぐ下） */
const PRICE = { x: 112, y: 362, w: 156, h: 26 }
const TH = { x: 170, y: 410, w: 220, h: 78 }
const CAPTION_Y = 516
const TAG_Y = 532
const H = TAG_Y + 26 + 8

const LAST = 5

/** 関数の箱の見た目 */
type FnMode = 'idle' | 'running' | 'stopped' | 'plain'

interface Frame {
  fn: FnMode
  fnStatus: string
  /** 画像の枚数（1 or 3） */
  photos: 1 | 3
  /** thumbnails に画像があるか */
  thumbs: boolean
  price: 'on' | 'off' | 'usage'
  caption: string
}

const FRAMES: Frame[] = [
  { fn: 'idle', fnStatus: '待機（まだ動いていない）', photos: 1, thumbs: false, price: 'off', caption: '利用者が画像を S3 に置くだけ。関数はまだ動いていない' },
  { fn: 'running', fnStatus: '起動', photos: 1, thumbs: false, price: 'on', caption: 'サーバーを用意していなくても、イベントで関数が起動する' },
  { fn: 'running', fnStatus: '処理中：縮小した画像を作る', photos: 1, thumbs: true, price: 'on', caption: '元の画像を読む → 縮小する → 別のバケットに保存する' },
  { fn: 'stopped', fnStatus: '停止', photos: 1, thumbs: true, price: 'off', caption: '待っている間は料金がかからない（実行した時間と回数の分だけ）' },
  { fn: 'running', fnStatus: '処理中', photos: 3, thumbs: true, price: 'on', caption: '関数が並行して動く。サーバーの台数を決めておく必要はない' },
  { fn: 'plain', fnStatus: '起動 → 処理 → 停止', photos: 1, thumbs: true, price: 'usage', caption: 'サーバーレス：サーバーを用意せず、使った分だけ払う' },
]

const PRICE_TEXT = { on: '料金：かかる', off: '料金：かからない', usage: '料金：使った分だけ' } as const

/** 縦の矢印 */
function VArrow({ x, y1, y2, tone, width = 2.2 }: { x: number; y1: number; y2: number; tone: 'line' | 'accent'; width?: number }) {
  const color = tone === 'line' ? C.line : C.accent
  return <line x1={x} y1={y1} x2={x} y2={y2} stroke={color} strokeWidth={width} markerEnd={`url(#${tone === 'line' ? 'arrow' : 'arrow-accent'})`} />
}

/** 画像の印（山と太陽） */
function Photo({ x, y, w = 26, h = 20 }: { x: number; y: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={3} fill={C.bg} stroke={C.fg} strokeWidth={1.3} />
      <path
        d={`M${x + 3} ${y + h - 3.5}L${x + w * 0.35} ${y + h * 0.45}L${x + w * 0.52} ${y + h * 0.68}L${x + w * 0.68} ${y + h * 0.38}L${x + w - 3} ${y + h - 3.5}Z`}
        fill={C.line}
      />
      <circle cx={x + w - 7} cy={y + 6} r={w * 0.09} fill={C.amber} />
    </g>
  )
}

/** S3 バケット（バケツを横長にした形） */
function Bucket({ x, y, w, h, title, active, tone }: { x: number; y: number; w: number; h: number; title: string; active: boolean; tone: 'accent' | 'ok' }) {
  const stroke = active ? C[tone] : C.line
  const fill = active ? C[`${tone}Soft` as const] : C.panel
  return (
    <g>
      <path d={`M${x + 10} ${y + 12}H${x + w - 10}L${x + w - 24} ${y + h - 8}Q${x + w - 26} ${y + h} ${x + w - 34} ${y + h}H${x + 34}Q${x + 26} ${y + h} ${x + 24} ${y + h - 8}Z`} fill={fill} stroke={stroke} strokeWidth={active ? 3 : 1.6} />
      <rect x={x} y={y} width={w} height={12} rx={4} fill={C.bg} stroke={stroke} strokeWidth={active ? 3 : 1.6} />
      <Label x={x + w / 2} y={y + 33} size={14} weight={700}>
        {title}
      </Label>
    </g>
  )
}

/** 時計の印 */
function Clock({ x, y, r = 8, color }: { x: number; y: number; r?: number; color: string }) {
  return (
    <g stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y} r={r} />
      <path d={`M${x} ${y - r * 0.6} V${y} H${x + r * 0.55}`} />
    </g>
  )
}

/** 小さなタグの幅（実機のかなは 1 文字＝1em で見積もる） */
const chipW = (text: string) => Math.ceil(textWidth(text, 13, true)) + 24
const CHIPS = ['イベントで起動', '使った分だけ', '1 回最大 15 分']
const CHIP_GAP = 12
/** タグを中央にそろえて並べたときの左端 */
const CHIP_X = (() => {
  const total = CHIPS.reduce((a, t) => a + chipW(t), 0) + CHIP_GAP * (CHIPS.length - 1)
  let x = CX - total / 2
  return CHIPS.map((t) => {
    const at = x
    x += chipW(t) + CHIP_GAP
    return at
  })
})()

/** 小さなタグ */
function Chip({ x, y, text }: { x: number; y: number; text: string }) {
  const w = chipW(text)
  return (
    <g>
      <rect x={x} y={y} width={w} height={26} rx={13} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} />
      <Label x={x + w / 2} y={y + 18} size={13} weight={700}>
        {text}
      </Label>
    </g>
  )
}

/** 関数の箱（x と幅は motion で切り替える） */
function FnBox({ x, w, mode, status, k, compact }: { x: number; w: number; mode: FnMode; status: string; k: number; compact: boolean }) {
  const running = mode === 'running'
  const stopped = mode === 'stopped'
  const stroke = running ? C.accent : stopped ? C.muted : C.line
  const fill = running ? C.accentSoft : C.panel
  const dashed = mode === 'idle' || stopped
  const tx = compact ? 44 : 48
  return (
    <g>
      <motion.rect
        initial={false}
        animate={{ x, width: w }}
        transition={{ duration: 0.5 * k }}
        y={FN.y}
        height={FN.h}
        rx={10}
        fill={fill}
        stroke={stroke}
        strokeWidth={running ? 3 : 1.6}
        strokeDasharray={dashed ? '7 5' : undefined}
      />
      <motion.g initial={false} animate={{ x }} transition={{ duration: 0.5 * k }}>
        <Label x={22} y={FN.y + 41} size={compact ? 24 : 28} weight={700} color={running ? C.accent : C.muted}>
          λ
        </Label>
        <Label x={tx} y={FN.y + 25} size={compact ? 14 : 15} weight={700} anchor="start">
          縮小する関数
        </Label>
        <Label x={tx} y={FN.y + 46} size={compact ? 12.5 : 13} weight={running || stopped ? 700 : 400} anchor="start" color={running ? C.accent : stopped ? C.muted : C.fg}>
          {status}
        </Label>
      </motion.g>
    </g>
  )
}

export default function LambdaTrigger({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(LAST, step))
  const f = FRAMES[s]
  const triple = f.photos === 3
  const fade = (dim: boolean) => ({ opacity: dim ? 0.35 : 1 })
  const tr = { duration: 0.3 * k }

  const dimAfterBucket = s === 0
  const dimThumbs = s <= 1
  const boltHot = s === 1
  const fnActive = f.fn === 'running'
  const saveActive = s === 2
  const showNote = s === 2 || s === 3

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="AWS Lambda がイベントで動くしくみ：利用者が画像を S3 バケット uploads にアップロードすると、S3 のイベントで縮小する関数が起動し、サムネイルを別のバケット thumbnails に保存して止まる。料金は実行した分だけで、画像が多く届けば関数が同時にいくつも動く"
      >
        {/* ---------- 利用者（スマホ） ---------- */}
        <g>
          <rect x={PHONE.x} y={PHONE.y} width={PHONE.w} height={PHONE.h} rx={8} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
          <rect x={PHONE.x + 4} y={PHONE.y + 10} width={PHONE.w - 8} height={PHONE.h - 22} rx={2} fill={C.panel} stroke={C.line} strokeWidth={1} />
          <circle cx={CX} cy={PHONE.y + PHONE.h - 6.5} r={2.8} fill={C.line} />
          <circle cx={CX} cy={PHONE.y + 5.5} r={1.6} fill={C.line} />
          <Photo x={CX - 9} y={PHONE.y + 29} w={18} h={14} />
        </g>
        <Label x={PHONE.x - 14} y={PHONE.y + 36} size={15} weight={700} anchor="end">
          利用者
        </Label>
        <Label x={PHONE.x - 14} y={PHONE.y + 56} size={13} anchor="end" color={C.muted}>
          写真の投稿アプリ
        </Label>
        <Label x={PHONE.x + PHONE.w + 14} y={PHONE.y + 46} size={13} anchor="start" color={C.muted}>
          撮った画像を投稿する
        </Label>

        {/* ---------- アップロード ---------- */}
        <VArrow x={CX} y1={PHONE.y + PHONE.h + 4} y2={UP.y - 4} tone={s === 0 ? 'accent' : 'line'} width={s === 0 ? 3 : 2.2} />
        <Label x={CX + 12} y={PHONE.y + PHONE.h + 26} size={13} weight={s === 0 ? 700 : 400} anchor="start" color={s === 0 ? C.accent : C.muted}>
          アップロード
        </Label>

        {/* ---------- S3 バケット uploads ---------- */}
        <Bucket x={UP.x} y={UP.y} w={UP.w} h={UP.h} title="S3 バケット：uploads" active={s === 0 || s === 4} tone="accent" />
        <AnimatePresence initial={false}>
          {triple ? (
            <motion.g key="up3" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tr}>
              {[0, 1, 2].map((i) => (
                <Photo key={i} x={CX - 80 + i * 32} y={UP.y + 44} />
              ))}
              <Label x={CX + 18} y={UP.y + 59} size={13} weight={700} anchor="start">
                3 枚届いた
              </Label>
            </motion.g>
          ) : (
            <motion.g key="up1" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tr}>
              <Photo x={CX - 46} y={UP.y + 44} />
              <Label x={CX - 12} y={UP.y + 59} size={13} anchor="start" mono>
                photo.jpg
              </Label>
            </motion.g>
          )}
        </AnimatePresence>

        {/* ---------- イベント（稲妻）と関数への線 ---------- */}
        <motion.g initial={false} animate={fade(dimAfterBucket)} transition={tr}>
          {/* 1 つの関数へ */}
          <motion.g initial={false} animate={{ opacity: triple ? 0 : 1 }} transition={tr}>
            <VArrow x={CX} y1={UP_B + 4} y2={FN.y - 4} tone={boltHot ? 'accent' : 'line'} width={boltHot ? 3 : 2.2} />
          </motion.g>
          {/* 3 つの関数へ分かれる */}
          <motion.g initial={false} animate={{ opacity: triple ? 1 : 0 }} transition={tr}>
            <line x1={CX} y1={UP_B + 4} x2={CX} y2={FORK_Y} stroke={C.accent} strokeWidth={2.6} />
            <line x1={tripleCx(0)} y1={FORK_Y} x2={tripleCx(2)} y2={FORK_Y} stroke={C.accent} strokeWidth={2.6} />
            {[0, 1, 2].map((i) => (
              <VArrow key={i} x={tripleCx(i)} y1={FORK_Y} y2={FN.y - 4} tone="accent" width={2.6} />
            ))}
          </motion.g>
          {/* 稲妻 */}
          <motion.circle cx={CX} cy={BOLT_Y} r={18} initial={false} animate={{ opacity: boltHot ? 1 : 0 }} transition={tr} fill={C.amberSoft} stroke={C.amber} strokeWidth={2} />
          <path
            d={`M${CX + 4} ${BOLT_Y - 15}L${CX - 7} ${BOLT_Y + 2}H${CX}L${CX - 4} ${BOLT_Y + 15}L${CX + 8} ${BOLT_Y - 3}H${CX + 1}L${CX + 6} ${BOLT_Y - 15}Z`}
            fill={boltHot ? C.amber : C.panel}
            stroke={boltHot ? C.fg : C.line}
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <Label x={CX + 28} y={BOLT_Y + 5} size={14} weight={boltHot ? 700 : 400} anchor="start" color={boltHot ? C.fg : C.muted}>
            イベント：「画像が置かれた」
          </Label>
          {/* AWS Lambda の見出し（3 つのときは分かれる線の上の左に短く） */}
          {triple ? (
            <Label x={TRIPLE_X[0]} y={FORK_Y - 8} size={12.5} weight={700} anchor="start" color={C.accent}>
              3 つ同時に起動（並行処理）
            </Label>
          ) : (
            <Label x={SINGLE.x} y={FN.y - 8} size={12.5} weight={700} anchor="start" color={fnActive ? C.accent : C.muted}>
              AWS Lambda
            </Label>
          )}
        </motion.g>

        {/* ---------- 関数の箱 ---------- */}
        <motion.g initial={false} animate={fade(dimAfterBucket)} transition={tr}>
          <AnimatePresence initial={false}>
            {triple &&
              [0, 2].map((i) => (
                <motion.g key={`side-${i}`} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={tr}>
                  <FnBox x={TRIPLE_X[i]} w={TRIPLE_W} mode="running" status={f.fnStatus} k={k} compact />
                </motion.g>
              ))}
          </AnimatePresence>
          <FnBox x={triple ? TRIPLE_X[1] : SINGLE.x} w={triple ? TRIPLE_W : SINGLE.w} mode={f.fn} status={f.fnStatus} k={k} compact={triple} />
        </motion.g>

        {/* ---------- 保存（関数 → thumbnails） ---------- */}
        <motion.g initial={false} animate={fade(dimThumbs)} transition={tr}>
          <motion.g initial={false} animate={{ opacity: triple ? 0 : 1 }} transition={tr}>
            <VArrow x={CX} y1={FN_B + 4} y2={TH.y - 4} tone={saveActive ? 'accent' : 'line'} width={saveActive ? 3 : 2.2} />
          </motion.g>
          <motion.g initial={false} animate={{ opacity: triple ? 1 : 0 }} transition={tr}>
            {[0, 1, 2].map((i) => (
              <line key={i} x1={tripleCx(i)} y1={FN_B + 4} x2={tripleCx(i)} y2={FORK2_Y} stroke={C.accent} strokeWidth={2.6} />
            ))}
            <line x1={tripleCx(0)} y1={FORK2_Y} x2={tripleCx(2)} y2={FORK2_Y} stroke={C.accent} strokeWidth={2.6} />
            <VArrow x={CX} y1={FORK2_Y} y2={TH.y - 4} tone="accent" width={2.6} />
          </motion.g>
          {/* 保存の注記（3・4 コマ目）／まとめでは 1 行だけ */}
          <motion.g initial={false} animate={{ opacity: showNote || s === LAST ? 1 : 0 }} transition={tr}>
            <Label x={CX + 16} y={FN_B + 28} size={13} weight={700} anchor="start" color={saveActive ? C.accent : C.fg}>
              縮小した画像を別のバケットに保存
            </Label>
            {showNote && (
              <g>
                <Label x={CX + 16} y={FN_B + 46} size={12} anchor="start" color={C.muted}>
                  （同じバケットに書くと、また関数が
                </Label>
                <Label x={CX + 16} y={FN_B + 62} size={12} anchor="start" color={C.muted}>
                  起動してくり返すおそれがある）
                </Label>
              </g>
            )}
          </motion.g>
        </motion.g>

        {/* ---------- 料金の表示 ---------- */}
        <motion.g initial={false} animate={fade(dimAfterBucket)} transition={tr}>
          <rect
            x={PRICE.x}
            y={PRICE.y}
            width={PRICE.w}
            height={PRICE.h}
            rx={13}
            fill={f.price === 'on' ? C.amberSoft : f.price === 'off' ? C.okSoft : C.panel}
            stroke={f.price === 'on' ? C.amber : f.price === 'off' ? C.ok : C.line}
            strokeWidth={s === 3 ? 2.4 : 1.5}
          />
          <Clock x={PRICE.x + 16} y={PRICE.y + 13} r={7.5} color={C.fg} />
          <Label x={PRICE.x + 30} y={PRICE.y + 18} size={13} weight={700} anchor="start">
            {PRICE_TEXT[f.price]}
          </Label>
        </motion.g>

        {/* ---------- S3 バケット thumbnails ---------- */}
        <motion.g initial={false} animate={fade(dimThumbs)} transition={tr}>
          <Bucket x={TH.x} y={TH.y} w={TH.w} h={TH.h} title="S3 バケット：thumbnails" active={saveActive || s === 4} tone="ok" />
          <AnimatePresence initial={false}>
            {f.thumbs && triple && (
              <motion.g key="th3" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ ...tr, delay: 0.4 * k }}>
                {[0, 1, 2].map((i) => (
                  <Photo key={i} x={CX - 72 + i * 24} y={TH.y + 47} w={18} h={14} />
                ))}
                <Label x={CX + 10} y={TH.y + 59} size={13} weight={700} anchor="start">
                  3 枚できた
                </Label>
              </motion.g>
            )}
            {f.thumbs && !triple && (
              <motion.g key="th1" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ ...tr, delay: s === 2 ? 0.5 * k : 0 }}>
                <Photo x={CX - 66} y={TH.y + 47} w={18} h={14} />
                <Label x={CX - 42} y={TH.y + 59} size={13} anchor="start" mono>
                  photo-small.jpg
                </Label>
              </motion.g>
            )}
          </AnimatePresence>
          {!f.thumbs && (
            <Label x={CX} y={TH.y + 59} size={13} color={C.muted}>
              （まだ空）
            </Label>
          )}
        </motion.g>

        {/* ---------- まとめ ---------- */}
        <Label x={CX} y={CAPTION_Y} size={14} weight={700}>
          {f.caption}
        </Label>
        <motion.g initial={false} animate={{ opacity: s === LAST ? 1 : 0 }} transition={{ duration: 0.4 * k, delay: s === LAST ? 0.4 * k : 0 }}>
          {CHIPS.map((t, i) => (
            <Chip key={t} x={CHIP_X[i]} y={TAG_Y} text={t} />
          ))}
        </motion.g>
      </Svg>
    </div>
  )
}
