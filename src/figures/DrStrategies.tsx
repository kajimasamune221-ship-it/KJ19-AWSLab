import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * 災害対策の 4 つの戦略（5コマ）。
 * 0 バックアップと復元 → 1 パイロットライト → 2 ウォームスタンバイ → 3 マルチサイト（アクティブ／アクティブ）
 * → 4 求められる RTO・RPO と費用のバランスで選ぶ
 *
 * 上に本番リージョン（EC2 3 台＋DB）の帯。その下に 4 本の横長のバーを縦に積み、各バーに
 * 「待機側（別リージョン）でふだん動いているもの」を同じ並び（EC2 3 台・DB・その他）の小さな部品で描く。
 * 実線＝ふだんから動いている、点線＝ふだんは無い・止めてある（災害時に用意する）。
 * 何もない（バックアップだけ）→ DB だけ → 小さな全体（EC2 1 台＋DB）→ 同じ規模の全体（EC2 3 台＋DB）。
 * 右側に「費用」と「RTO・RPO」の目盛り（■ の数＋「最小」「数時間〜」などの文字）。
 * コマ 0〜3 はそのバーを強調し、まだ説明していないバーは薄くする。コマ 4 は全部を同じ濃さにし、下に選び方のまとめ
 */
const W = 560
const BAR_X = 12
const BAR_R = W - 12
const PARTS_X = BAR_X + 14
/** 右側の目盛りの列の左端 */
const RIGHT_X = 372
const CELL_W = 36
const CELL_GAP = 6

/** 部品の大きさと位置（バーの左端からではなく、図の座標） */
const SRV_W = 44
const SRV_H = 30
const SRV_GAP = 6
const srvX = (i: number) => PARTS_X + i * (SRV_W + SRV_GAP)
const DB_X = srvX(3) + 8
const DB_W = 50
const EXTRA_X = DB_X + DB_W + 14

const PROD_Y = 38
const PROD_H = 68
const LEGEND_Y = 128
const LEGEND2_Y = 149
const BARS_TOP = 162
const BAR_H = 106
const BAR_GAP = 10
const barY = (i: number) => BARS_TOP + i * (BAR_H + BAR_GAP)
const PARTS_DY = 30
const NOTE_Y = barY(3) + BAR_H + 14
const NOTE_H = 60
const H = NOTE_Y + NOTE_H + 8

interface Strategy {
  name: string
  /** 待機側で動いている EC2 の台数（3 台のうち） */
  servers: number
  db: boolean
  extra: 'backup' | 'replica'
  standby: string
  disaster: string
  cost: number
  costWord: string
  rto: number
  rtoWord: string
}

const STRATEGIES: Strategy[] = [
  {
    name: '① バックアップと復元',
    servers: 0,
    db: false,
    extra: 'backup',
    standby: '待機側：バックアップだけ（サーバーも DB も無い）',
    disaster: '災害時：バックアップから一から作り直す',
    cost: 1,
    costWord: '最小',
    rto: 4,
    rtoWord: '数時間〜',
  },
  {
    name: '② パイロットライト',
    servers: 0,
    db: true,
    extra: 'replica',
    standby: '待機側：DB だけ動かす（サーバーは止めてある）',
    disaster: '災害時：サーバーを起動して、規模を広げる',
    cost: 2,
    costWord: '小さい',
    rto: 3,
    rtoWord: '数十分〜',
  },
  {
    name: '③ ウォームスタンバイ',
    servers: 1,
    db: true,
    extra: 'replica',
    standby: '待機側：全体を小さな規模で動かしておく',
    disaster: '災害時：規模を本番と同じまで広げる',
    cost: 3,
    costWord: '大きい',
    rto: 2,
    rtoWord: '数分〜',
  },
  {
    name: '④ マルチサイト（アクティブ／アクティブ）',
    servers: 3,
    db: true,
    extra: 'replica',
    standby: '待機側：本番と同じ規模で動かし、利用者も受ける',
    disaster: '災害時：残ったリージョンに利用者を向けるだけ',
    cost: 4,
    costWord: '最大',
    rto: 1,
    rtoWord: 'ほぼゼロ',
  },
]
const LAST = STRATEGIES.length // コマ 4（まとめ）

/** EC2 の四角。on＝ふだんから動いている（実線）、off＝無い・止めてある（点線） */
function Server({ x, y, on, hot }: { x: number; y: number; on: boolean; hot: boolean }) {
  const stroke = on ? (hot ? C.accent : C.fg) : C.line
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={SRV_W}
        height={SRV_H}
        rx={5}
        fill={on ? C.bg : 'none'}
        stroke={stroke}
        strokeWidth={on ? 2 : 1.4}
        strokeDasharray={on ? undefined : '4 3'}
      />
      <Label x={x + SRV_W / 2} y={y + SRV_H / 2 + 4.5} size={13} weight={on ? 700 : 400} color={on ? C.fg : C.muted}>
        EC2
      </Label>
    </g>
  )
}

/** DB の円柱。ふたの楕円は浅め（ry 4）にして、「DB」の字と ふたの手前の線・底の線のあいだを 4 以上あける */
function Db({ x, y, on, hot }: { x: number; y: number; on: boolean; hot: boolean }) {
  const stroke = on ? (hot ? C.accent : C.fg) : C.line
  const ry = 4
  const h = SRV_H + 2
  const dash = on ? undefined : '4 3'
  return (
    <g>
      <path
        d={`M${x} ${y + ry}a${DB_W / 2} ${ry} 0 0 1 ${DB_W} 0v${h - ry * 2}a${DB_W / 2} ${ry} 0 0 1 ${-DB_W} 0z`}
        fill={on ? C.bg : 'none'}
        stroke={stroke}
        strokeWidth={on ? 2 : 1.4}
        strokeDasharray={dash}
      />
      <path d={`M${x} ${y + ry}a${DB_W / 2} ${ry} 0 0 0 ${DB_W} 0`} fill="none" stroke={stroke} strokeWidth={on ? 2 : 1.4} strokeDasharray={dash} />
      <Label x={x + DB_W / 2} y={y + ry * 2 + (h - ry * 2) / 2 + 4.5} size={13} weight={on ? 700 : 400} color={on ? C.fg : C.muted}>
        DB
      </Label>
    </g>
  )
}

/** バックアップ（保管しているデータ）の箱 */
function Backup({ x, y, hot }: { x: number; y: number; hot: boolean }) {
  const w = 104
  const stroke = hot ? C.amber : C.fg
  return (
    <g>
      {/* 重ねた紙のように、後ろにもう 1 枚 */}
      <rect x={x + 4} y={y - 4} width={w} height={SRV_H} rx={5} fill={C.bg} stroke={stroke} strokeWidth={1.2} />
      <rect x={x} y={y} width={w} height={SRV_H} rx={5} fill={hot ? C.amberSoft : C.bg} stroke={stroke} strokeWidth={2} />
      <Label x={x + w / 2} y={y + SRV_H / 2 + 4.5} size={13} weight={700}>
        バックアップ
      </Label>
    </g>
  )
}

/** ■ の目盛り（4 つのうち n 個を塗る） */
function Meter({ x, y, n, hot }: { x: number; y: number; n: number; hot: boolean }) {
  return (
    <g>
      {[0, 1, 2, 3].map((i) => (
        <rect
          key={i}
          x={x + i * (CELL_W + CELL_GAP)}
          y={y}
          width={CELL_W}
          height={12}
          rx={3}
          fill={i < n ? (hot ? C.accent : C.muted) : 'none'}
          stroke={hot ? C.accent : C.line}
          strokeWidth={1.3}
        />
      ))}
    </g>
  )
}

function StrategyBar({ i, step, k }: { i: number; step: number; k: number }) {
  const s = STRATEGIES[i]
  const y = barY(i)
  const active = step === i
  const summary = step === LAST
  const future = step < i
  const hot = active || summary
  const py = y + PARTS_DY
  return (
    <motion.g initial={false} animate={{ opacity: future ? 0.38 : 1 }} transition={{ duration: 0.35 * k }}>
      <motion.rect
        x={BAR_X}
        y={y}
        width={BAR_R - BAR_X}
        height={BAR_H}
        rx={10}
        fill={active ? C.accentSoft : C.panel}
        stroke={active ? C.accent : C.line}
        initial={false}
        animate={{ strokeWidth: active ? 3 : 1.4 }}
        transition={{ duration: 0.3 * k }}
      />
      <Label x={PARTS_X} y={y + 21} size={15} weight={700} anchor="start">
        {s.name}
      </Label>

      {/* 待機側の部品：EC2 3 台・DB・その他 */}
      {[0, 1, 2].map((j) => (
        <Server key={j} x={srvX(j)} y={py} on={j < s.servers} hot={active} />
      ))}
      <Db x={DB_X} y={py - 1} on={s.db} hot={active} />
      {s.extra === 'backup' ? (
        <Backup x={EXTRA_X} y={py} hot={active} />
      ) : (
        <Label x={EXTRA_X} y={py + SRV_H / 2 + 4.5} size={13} anchor="start" color={active ? C.fg : C.muted}>
          ← 常に複製
        </Label>
      )}

      <Label x={PARTS_X} y={y + 80} size={13} anchor="start" weight={active ? 700 : 400}>
        {s.standby}
      </Label>
      <Label x={PARTS_X} y={y + 98} size={13} anchor="start" color={active ? C.fg : C.muted}>
        {s.disaster}
      </Label>

      {/* 右：費用と RTO・RPO の目盛り */}
      <text x={RIGHT_X} y={y + 24} fontSize={13} fill={C.muted}>
        費用：
        <tspan fontWeight={700} fill={C.fg}>
          {s.costWord}
        </tspan>
      </text>
      <Meter x={RIGHT_X} y={y + 31} n={s.cost} hot={hot} />
      <text x={RIGHT_X} y={y + 67} fontSize={13} fill={C.muted}>
        RTO・RPO：
        <tspan fontWeight={700} fill={C.fg}>
          {s.rtoWord}
        </tspan>
      </text>
      <Meter x={RIGHT_X} y={y + 74} n={s.rto} hot={hot} />
    </motion.g>
  )
}

/** 本番リージョンの帯（どの方式でも同じ） */
function Production() {
  const py = PROD_Y + PARTS_DY
  return (
    <g>
      <rect x={BAR_X} y={PROD_Y} width={BAR_R - BAR_X} height={PROD_H} rx={10} fill={C.bg} stroke={C.fg} strokeWidth={1.6} />
      <text x={PARTS_X} y={PROD_Y + 20} fontSize={14} fontWeight={700} fill={C.fg}>
        本番リージョン
        <tspan dx={8} fontSize={13} fontWeight={400} fill={C.muted}>
          ふだん利用者を受ける（どの方式も同じ）
        </tspan>
      </text>
      {[0, 1, 2].map((j) => (
        <Server key={j} x={srvX(j)} y={py} on hot={false} />
      ))}
      <Db x={DB_X} y={py - 1} on hot={false} />
      <Label x={RIGHT_X} y={PROD_Y + 40} size={13} anchor="start">
        災害で止まったら
      </Label>
      <Label x={RIGHT_X} y={PROD_Y + 58} size={13} anchor="start" weight={700}>
        ↓ 待機側に切り替える
      </Label>
    </g>
  )
}

function Legend() {
  return (
    <g>
      <rect x={BAR_X} y={LEGEND_Y - 12} width={24} height={15} rx={3} fill={C.bg} stroke={C.fg} strokeWidth={2} />
      <Label x={BAR_X + 30} y={LEGEND_Y} size={13} anchor="start">
        実線＝ふだんから動いている
      </Label>
      <rect x={BAR_X + 222} y={LEGEND_Y - 12} width={24} height={15} rx={3} fill="none" stroke={C.line} strokeWidth={1.4} strokeDasharray="4 3" />
      <Label x={BAR_X + 252} y={LEGEND_Y} size={13} anchor="start">
        点線＝ふだんは無い・止めてある
      </Label>
      <Label x={BAR_X} y={LEGEND2_Y} size={13} anchor="start" color={C.muted}>
        右の ■：多いほど費用が高い／RTO・RPO が長い（止まる時間・失うデータが大きい）
      </Label>
    </g>
  )
}

function Note({ step, k }: { step: number; k: number }) {
  if (step !== LAST)
    return (
      <Label x={BAR_X} y={NOTE_Y + 22} size={13} anchor="start" color={C.muted}>
        ↓ 下の方式ほど RTO・RPO は短くなるが、費用は大きくなる
      </Label>
    )
  return (
    <motion.g key="note" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
      <rect x={BAR_X} y={NOTE_Y} width={BAR_R - BAR_X} height={NOTE_H} rx={10} fill={C.infoSoft} stroke={C.info} strokeWidth={2.5} />
      <Label x={PARTS_X} y={NOTE_Y + 24} size={14} weight={700} anchor="start">
        求められる RTO・RPO を満たす方式のうち、費用の小さいものを選ぶ
      </Label>
      <Label x={PARTS_X} y={NOTE_Y + 45} size={13} anchor="start">
        ↓ 下の方式ほど RTO・RPO は短くなるが、費用は大きくなる
      </Label>
    </motion.g>
  )
}

export default function DrStrategies({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(LAST, step))
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="災害対策の 4 つの戦略：バックアップと復元（待機側はバックアップだけ。費用は最小、RTO・RPO は数時間〜）、パイロットライト（DB だけ常に複製）、ウォームスタンバイ（小さな規模で全体を動かす）、マルチサイト（本番と同じ規模を 2 つのリージョンで動かす。費用は最大、RTO・RPO はほぼゼロ）。求められる RTO・RPO と費用のバランスで選ぶ"
      >
        <Label x={BAR_X} y={24} size={15} weight={700} anchor="start">
          災害対策の 4 つの戦略：待機側（別リージョン）に何を用意するか
        </Label>
        <Production />
        <Legend />
        {STRATEGIES.map((st, i) => (
          <StrategyBar key={st.name} i={i} step={s} k={k} />
        ))}
        <Note step={s} k={k} />
      </Svg>
    </div>
  )
}
