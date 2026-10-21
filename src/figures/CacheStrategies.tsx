import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * キャッシュの 2 つの書き方（6 コマ）。上から下へ：アプリ（EC2）→ Amazon ElastiCache（メモリ・速い）→ Amazon RDS（ディスク・遅め）。
 * アプリ → キャッシュの矢印は短く、アプリ → DB の矢印は左のレーンを回って長く描く。データは札「商品 #42：在庫 5」。
 * 0 構成（キャッシュは小さめ＝置ける量は限られる）→ 1 遅延読み込み：ヒット（①ある？ ②ヒットで返す）
 * → 2 ミス（①ある？ × ②DB から読む ③キャッシュに書く）→ 3 弱点：DB を更新してもキャッシュは古いまま → TTL で消す
 * → 4 書き込みスルー：アプリ → DB とアプリ → キャッシュの 2 本を同時に（両方を更新）。読まれない札（未使用）も増える
 * → 5 まとめの表（いつキャッシュに入るか・弱点）。
 * 見出しの帯で「遅延読み込み」と「書き込みスルー」を文字で区別し、ヒット・ミスは色に加えて ✓・× と文字で示す
 */

type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'
type ArrowTone = 'accent' | 'info' | 'warn' | 'ok'

const W = 560
const HEAD = { x: 8, y: 8, w: W - 16, h: 34 }
const APP = { x: 100, y: 62, w: 360, h: 48 }
/** アプリ → DB の長い矢印が通る左のレーン */
const LANE_X = 130
/** アプリ ⇔ キャッシュの短い矢印（左：行き、右：戻り／書く） */
const REQ_X = 280
const RES_X = 390
/** キャッシュの箱（DB より小さめ。書き込みスルーのコマで札が 3 枚並んでも、右の辺まで 10 以上あく幅） */
const CACHE = { x: 172, y: 180, w: 332, h: 84 }
const TAG_Y = CACHE.y + 54
const DB = { x: 150, y: 320, w: 360, h: 104 }
const DB_CY = DB.y + DB.h / 2
const DB_TAG_Y = DB.y + 64
/** 下の注記・まとめの表 */
const NOTE_Y = DB.y + DB.h + 32
const TABLE = { x: 8, y: DB.y + DB.h + 22, w: W - 16, head: 22, row: 40 }
/** 列の区切り。1 列目は「書き込みスルー」（13・太字、x=28 から）の右に 20 ほどあける */
const COLS = [8, 140, 322, 552]
const SUMMARY_Y = TABLE.y + TABLE.head + TABLE.row * 2 + 22
/** コマ 0〜4 で下の余白に出す凡例の y */
const LEGEND_Y = NOTE_Y + 52
const H = SUMMARY_Y + 14

/** 出す・消すを opacity で（k=0 なら即時） */
function Fade({ show, k, delay = 0, children }: { show: boolean; k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={false} animate={{ opacity: show ? 1 : 0 }} transition={{ duration: 0.3 * k, delay: show ? delay * k : 0 }} style={{ pointerEvents: 'none' }}>
      {children}
    </motion.g>
  )
}

/** 矢印（両端の矢じりにもできる） */
function Arrow({ x1, y1, x2, y2, tone }: { x1: number; y1: number; x2: number; y2: number; tone: ArrowTone }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C[tone]} strokeWidth={2.6} markerEnd={`url(#arrow-${tone})`} />
}

/** 矢印の上に載せる番号の丸 */
function Num({ cx, cy, n, tone }: { cx: number; cy: number; n: string; tone: ArrowTone }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={11} fill={C.bg} stroke={C[tone]} strokeWidth={2} />
      <Label x={cx} y={cy + 4.5} size={13} weight={700}>
        {n}
      </Label>
    </g>
  )
}

/** データの札（左に小さな穴） */
function Tag({ x, y, text, tone = 'amber', grey = false, size = 12 }: { x: number; y: number; text: string; tone?: Tone; grey?: boolean; size?: number }) {
  const w = tagW(text, size)
  return (
    <g>
      <rect x={x} y={y} width={w} height={22} rx={4} fill={grey ? C.panel : C[`${tone}Soft` as const]} stroke={grey ? C.line : C[tone]} strokeWidth={1.5} />
      <circle cx={x + 7} cy={y + 11} r={2.5} fill={grey ? C.line : C[tone]} />
      <text x={x + 13} y={y + 15.5} fontSize={size} fontWeight={700} fill={grey ? C.muted : C.fg}>
        {text}
      </text>
    </g>
  )
}
/** 札の幅（文字は太字。kit の広めの見積もり＋左の穴の分 13 と右の余白 8） */
function tagW(text: string, size = 12) {
  return textWidth(text, size, true) + 21
}

/** 時計の印（TTL） */
function Clock({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={8} fill={C.bg} stroke={C.fg} strokeWidth={1.6} />
      <path d={`M${cx} ${cy - 5}V${cy}H${cx + 4}`} fill="none" stroke={C.fg} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  )
}

/** 稲妻の印（メモリ＝速い） */
function Bolt({ x, y }: { x: number; y: number }) {
  return <path d={`M${x + 6} ${y}L${x} ${y + 9}H${x + 5}L${x + 4} ${y + 16}L${x + 11} ${y + 6}H${x + 6}Z`} fill={C.amber} stroke={C.fg} strokeWidth={0.8} strokeLinejoin="round" />
}

/** 見出しの帯 */
const HEADS: { text: string; tone: Tone }[] = [
  { text: '構成：アプリ・キャッシュ・DB', tone: 'accent' },
  { text: '遅延読み込み（Lazy loading）：ヒット', tone: 'accent' },
  { text: '遅延読み込み（Lazy loading）：ミス', tone: 'accent' },
  { text: '遅延読み込み（Lazy loading）の弱点', tone: 'accent' },
  { text: '書き込みスルー（Write-through）', tone: 'info' },
  { text: 'まとめ：2 つを組み合わせる', tone: 'ok' },
]

/** 下の注記（コマ 0〜4） */
const NOTES: [string, string][] = [
  ['よく読むデータをキャッシュに置き、DB まで取りに行かずに返す', 'キャッシュ：メモリで速いが量に限りあり。DB：ディスクで遅めだが全部ある'],
  ['ヒット（✓）：キャッシュにあった → DB へ行かずにそのまま返す。速い', '前に読んだデータは、キャッシュに置いてある'],
  ['ミス（×）：初回はキャッシュに無い → DB から読み、キャッシュに書いてから返す', '読まれたデータだけがキャッシュに入る（必要なものだけ）'],
  ['弱点①：ミスのときは ①②③ の 3 回の通信で遅い', '弱点②：DB を更新してもキャッシュは古いまま → TTL（有効期限）で古いものを消す'],
  ['DB に書くたびにキャッシュも更新する → キャッシュはいつも新しい', '弱点：読まれないデータ（未使用）までキャッシュに入り、容量をむだにする'],
]

const DB_CYL_RY = 10

export default function CacheStrategies({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(5, step))
  const head = HEADS[s]
  const hit = s === 1
  const miss = s === 2
  const stale = s === 3
  const wt = s >= 4
  const summary = s === 5
  const dbText = s >= 3 ? '商品 #42：在庫 3' : '商品 #42：在庫 5'
  const cacheText = wt ? '商品 #42：在庫 3 ✓' : '商品 #42：在庫 5'
  const cacheTagX = CACHE.x + 10
  const cacheTagEnd = cacheTagX + tagW(cacheText)
  const dbTagX = DB.x + 16
  const dbTagEnd = dbTagX + tagW(dbText)
  const midY = (APP.y + APP.h + CACHE.y) / 2
  const laneMidY = (CACHE.y + CACHE.h + DB.y) / 2

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="キャッシュの 2 つの書き方：遅延読み込みはまずキャッシュを見て、あればそのまま返し（ヒット）、無ければ DB から読んでキャッシュに書く（ミス）。DB を更新してもキャッシュは古いままなので TTL で消す。書き込みスルーは DB に書くたびにキャッシュも更新するので、いつも新しいが読まれないデータまで入る。実際は 2 つを組み合わせて TTL を付ける"
      >
        {/* ---------- 見出しの帯 ---------- */}
        <rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} rx={8} fill={C[`${head.tone}Soft` as const]} stroke={C[head.tone]} strokeWidth={2} />
        <Label x={W / 2} y={HEAD.y + 22.5} size={15} weight={700}>
          {head.text}
        </Label>

        {/* ---------- アプリ ---------- */}
        <rect x={APP.x} y={APP.y} width={APP.w} height={APP.h} rx={8} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
        <Label x={APP.x + APP.w / 2} y={APP.y + 29} size={15} weight={700}>
          アプリ（Amazon EC2）
        </Label>

        {/* ---------- キャッシュ（小さめ） ---------- */}
        <rect x={CACHE.x} y={CACHE.y} width={CACHE.w} height={CACHE.h} rx={10} fill={C.panel} stroke={hit || miss || wt ? C.accent : C.line} strokeWidth={hit || miss || wt ? 2.5 : 1.8} />
        <Label x={CACHE.x + 10} y={CACHE.y + 21} size={14} weight={700} anchor="start">
          Amazon ElastiCache
        </Label>
        <Bolt x={CACHE.x + 10} y={CACHE.y + 28} />
        <text x={CACHE.x + 26} y={CACHE.y + 41} fontSize={12.5} fontWeight={700} fill={C.fg}>
          メモリ・速い
          <tspan dx={8} fontWeight={400} fill={C.muted} fontSize={12}>
            置ける量は限られる
          </tspan>
        </text>
        {/* キャッシュの札：ヒットのときはある、ミスのときは ③ で入る、弱点では古い、書き込みスルーでは新しい */}
        <Fade show={s === 1 || s >= 3} k={k}>
          <motion.g initial={false} animate={{ opacity: stale ? 0.3 : 1 }} transition={{ duration: 0.6 * k, delay: stale ? 1.4 * k : 0 }}>
            <Tag x={cacheTagX} y={TAG_Y} text={cacheText} tone={wt ? 'ok' : 'amber'} />
          </motion.g>
        </Fade>
        <Fade show={miss} k={k} delay={0.9}>
          <Tag x={cacheTagX} y={TAG_Y} text="商品 #42：在庫 5" />
        </Fade>
        {/* ヒット：札の右に ✓ */}
        <Fade show={hit} k={k} delay={0.5}>
          <Label x={cacheTagEnd + 10} y={TAG_Y + 16} size={13} weight={700} anchor="start" color={C.ok}>
            ✓ あった（ヒット）
          </Label>
        </Fade>
        {/* ミス：札がまだ無い（札は ③ のあとで入る） */}
        <Fade show={miss} k={k} delay={0.3}>
          <Label x={cacheTagEnd + 10} y={TAG_Y + 16} size={13} weight={700} anchor="start" color={C.warn}>
            × 無かった（ミス）
          </Label>
        </Fade>
        {/* 古い札と TTL の時計 */}
        <Fade show={stale} k={k} delay={0.4}>
          <Label x={cacheTagEnd + 8} y={TAG_Y + 16} size={13} weight={700} anchor="start" color={C.warn}>
            × 古い
          </Label>
          <Clock cx={cacheTagEnd + 68} cy={TAG_Y + 11} />
          <Label x={cacheTagEnd + 80} y={TAG_Y + 16} size={12.5} weight={700} anchor="start">
            TTL で消す
          </Label>
        </Fade>
        {/* 書き込みスルー：読まれない札（未使用） */}
        <Fade show={wt} k={k} delay={0.8}>
          <Tag x={cacheTagEnd + 8} y={TAG_Y} text="#7 未使用" grey size={11.5} />
          <Tag x={cacheTagEnd + 8 + tagW('#7 未使用', 11.5) + 6} y={TAG_Y} text="#99 未使用" grey size={11.5} />
        </Fade>

        {/* ---------- DB（円柱） ---------- */}
        <path
          d={`M${DB.x} ${DB.y + DB_CYL_RY}V${DB.y + DB.h - DB_CYL_RY}a${DB.w / 2} ${DB_CYL_RY} 0 0 0 ${DB.w} 0V${DB.y + DB_CYL_RY}`}
          fill={C.panel}
          stroke={C.line}
          strokeWidth={1.8}
        />
        <ellipse cx={DB.x + DB.w / 2} cy={DB.y + DB_CYL_RY} rx={DB.w / 2} ry={DB_CYL_RY} fill={C.panel} stroke={C.line} strokeWidth={1.8} />
        {/* 円柱の上の楕円（下の縁は DB.y + 20）に字がかからないよう、少し下げて置く */}
        <Label x={DB.x + DB.w / 2} y={DB.y + 38} size={15} weight={700}>
          Amazon RDS
        </Label>
        <Label x={DB.x + DB.w / 2} y={DB.y + 56} size={12.5}>
          ディスク・遅め（元のデータは全部ここ）
        </Label>
        <Tag x={dbTagX} y={DB_TAG_Y} text={dbText} />
        <Fade show={stale} k={k}>
          <Label x={dbTagEnd + 10} y={DB_TAG_Y + 16} size={13} weight={700} anchor="start" color={C.warn}>
            更新した：在庫 5 → 3
          </Label>
        </Fade>
        <Fade show={wt} k={k} delay={0.6}>
          <Label x={dbTagEnd + 10} y={DB_TAG_Y + 16} size={13} weight={700} anchor="start" color={C.ok}>
            ✓ 新しい
          </Label>
        </Fade>

        {/* ---------- 矢印：遅延読み込み（ヒット） ---------- */}
        <Fade show={hit} k={k}>
          <Arrow x1={REQ_X} y1={APP.y + APP.h} x2={REQ_X} y2={CACHE.y - 2} tone="accent" />
          <Num cx={REQ_X} cy={midY} n="1" tone="accent" />
          <Label x={REQ_X - 16} y={midY + 5} size={13} weight={700} anchor="end">
            ある？
          </Label>
        </Fade>
        <Fade show={hit} k={k} delay={0.5}>
          <Arrow x1={RES_X} y1={CACHE.y} x2={RES_X} y2={APP.y + APP.h + 2} tone="ok" />
          <Num cx={RES_X} cy={midY} n="2" tone="ok" />
          <Label x={RES_X + 16} y={midY + 5} size={13} weight={700} anchor="start" color={C.ok}>
            ✓ ヒット：返す
          </Label>
        </Fade>

        {/* ---------- 矢印：遅延読み込み（ミス）。弱点のコマでもうすく残す ---------- */}
        <Fade show={miss || stale} k={k}>
          <g opacity={stale ? 0.4 : 1}>
            <Arrow x1={REQ_X} y1={APP.y + APP.h} x2={REQ_X} y2={CACHE.y - 2} tone="accent" />
            <Num cx={REQ_X} cy={midY} n="1" tone="accent" />
            <Label x={REQ_X - 16} y={midY + 5} size={13} weight={700} anchor="end">
              ある？
            </Label>
          </g>
        </Fade>
        <Fade show={miss || stale} k={k} delay={0.5}>
          <g opacity={stale ? 0.4 : 1}>
            <path d={`M${LANE_X} ${APP.y + APP.h}V${DB_CY}H${DB.x - 3}`} fill="none" stroke={C.accent} strokeWidth={2.6} markerEnd="url(#arrow-accent)" markerStart="url(#arrow-accent)" />
            <Num cx={LANE_X} cy={laneMidY} n="2" tone="accent" />
            <Label x={LANE_X + 16} y={laneMidY + 5} size={13} weight={700} anchor="start">
              DB から読む（遠い）
            </Label>
          </g>
        </Fade>
        <Fade show={miss || stale} k={k} delay={0.8}>
          <g opacity={stale ? 0.4 : 1}>
            <Arrow x1={RES_X} y1={APP.y + APP.h} x2={RES_X} y2={CACHE.y - 2} tone="accent" />
            <Num cx={RES_X} cy={midY} n="3" tone="accent" />
            <Label x={RES_X + 16} y={midY + 5} size={13} weight={700} anchor="start">
              キャッシュに書く
            </Label>
          </g>
        </Fade>

        {/* ---------- 矢印：書き込みスルー（2 本同時） ---------- */}
        <Fade show={wt} k={k}>
          <g opacity={summary ? 0.4 : 1}>
            <Arrow x1={REQ_X} y1={APP.y + APP.h} x2={REQ_X} y2={CACHE.y - 2} tone="info" />
            <Label x={REQ_X - 12} y={midY + 5} size={13} weight={700} anchor="end" color={C.info}>
              書き込み
            </Label>
            <path d={`M${LANE_X} ${APP.y + APP.h}V${DB_CY}H${DB.x - 3}`} fill="none" stroke={C.info} strokeWidth={2.6} markerEnd="url(#arrow-info)" />
            <Label x={LANE_X + 12} y={laneMidY + 5} size={13} weight={700} anchor="start" color={C.info}>
              書き込み
            </Label>
            <rect x={RES_X - 30} y={midY - 12} width={118} height={24} rx={12} fill={C.bg} stroke={C.info} strokeWidth={1.8} />
            <Label x={RES_X + 29} y={midY + 5} size={12.5} weight={700}>
              同時に両方を更新
            </Label>
          </g>
        </Fade>

        {/* ---------- 下：注記（コマ 0〜4）／まとめの表（コマ 5） ---------- */}
        {!summary && (
          <motion.g key={`note-${s}`} initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: 0.2 * k }}>
            <Label x={W / 2} y={NOTE_Y} size={13} weight={700}>
              {NOTES[s][0]}
            </Label>
            <Label x={W / 2} y={NOTE_Y + 19} size={12.5}>
              {NOTES[s][1]}
            </Label>
            {/* 凡例は 2 行に分け、スマホで縮んでも読める大きさ（13）にする */}
            <Label x={W / 2} y={LEGEND_Y} size={13} color={C.muted}>
              凡例：✓ ヒット＝キャッシュにあった　× ミス＝無かった
            </Label>
            <Label x={W / 2} y={LEGEND_Y + 19} size={13} color={C.muted}>
              TTL＝有効期限（時間が来たら消す）
            </Label>
          </motion.g>
        )}
        {summary && (
          <motion.g key="table" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.2 * k }}>
            <rect x={TABLE.x} y={TABLE.y} width={TABLE.w} height={TABLE.head + TABLE.row * 2} rx={8} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
            {/* 見出しの行の地（上の角だけ丸める。継ぎ目の四角を重ねないので、見出しの字に縁がかからない） */}
            <path
              d={`M${TABLE.x} ${TABLE.y + TABLE.head}V${TABLE.y + 8}a8 8 0 0 1 8 -8H${TABLE.x + TABLE.w - 8}a8 8 0 0 1 8 8V${TABLE.y + TABLE.head}Z`}
              fill={C.panel}
            />
            <line x1={TABLE.x} y1={TABLE.y + TABLE.head} x2={TABLE.x + TABLE.w} y2={TABLE.y + TABLE.head} stroke={C.line} strokeWidth={1.2} />
            <line x1={TABLE.x} y1={TABLE.y + TABLE.head + TABLE.row} x2={TABLE.x + TABLE.w} y2={TABLE.y + TABLE.head + TABLE.row} stroke={C.line} strokeWidth={1} />
            {[COLS[1], COLS[2]].map((x) => (
              <line key={x} x1={x} y1={TABLE.y} x2={x} y2={TABLE.y + TABLE.head + TABLE.row * 2} stroke={C.line} strokeWidth={1} />
            ))}
            {['方式', 'いつキャッシュに入るか', '弱点'].map((t, i) => (
              <Label key={t} x={(COLS[i] + COLS[i + 1]) / 2} y={TABLE.y + 15.5} size={12.5} weight={700} color={C.muted}>
                {t}
              </Label>
            ))}
            {[
              { name: '遅延読み込み', when: ['読まれたとき', '（ミスの後に書く）'], weak: ['ミスは 3 回の通信で遅い', '古くなる → TTL で消す'], tone: 'accent' as Tone },
              { name: '書き込みスルー', when: ['DB に書くとき', '（毎回）'], weak: ['読まれないデータも', 'キャッシュに入る'], tone: 'info' as Tone },
            ].map((r, i) => {
              const y = TABLE.y + TABLE.head + TABLE.row * i
              return (
                <g key={r.name}>
                  <rect x={COLS[0] + 8} y={y + 10} width={4} height={TABLE.row - 20} rx={2} fill={C[r.tone]} />
                  <Label x={COLS[0] + 20} y={y + 24.5} size={13} weight={700} anchor="start">
                    {r.name}
                  </Label>
                  {r.when.map((t, j) => (
                    <Label key={t} x={COLS[1] + 10} y={y + 17 + j * 16} size={12.5} anchor="start">
                      {t}
                    </Label>
                  ))}
                  {r.weak.map((t, j) => (
                    <Label key={t} x={COLS[2] + 10} y={y + 17 + j * 16} size={12.5} anchor="start">
                      {t}
                    </Label>
                  ))}
                </g>
              )
            })}
            <Label x={W / 2} y={SUMMARY_Y} size={13} weight={700}>
              実際は 2 つを組み合わせて TTL を付ける。読み取りが多いほど効果が大きい
            </Label>
          </motion.g>
        )}
      </Svg>
    </div>
  )
}
