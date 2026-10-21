import { C, Label, Svg, type FigureProps } from './kit'

/**
 * Amazon Aurora の構成（静的な図）。上から下へ 3 段：
 * 上段：アプリケーションと 2 つのエンドポイント（クラスターエンドポイント＝書き込み用、リーダーエンドポイント＝読み取り用）の横長のバー。
 * 中段：3 つの AZ（AZ-a にライター W、AZ-b・AZ-c にリーダー R）。クラスターエンドポイントからライターへ、リーダーエンドポイントからリーダーへ矢印。
 * 下段：3 つの AZ にまたがる共有のクラスターボリューム（コピー 1〜6）。ライターが書き込み、リーダーは同じボリュームから直接読む。
 * 最後に耐障害性とフェイルオーバーの注記。ライターとリーダーは色に加えて「W」「R」の文字で区別する。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

type Tone = 'accent' | 'info'

const W = 560
const APP = { x: 150, y: 12, w: 260, h: 40 }
/** クラスターエンドポイント（左に寄せて、下のライターへの線が右のバーをまたがないようにする） */
const BAR1 = { x: 8, y: 78, w: 412, h: 48 }
/** リーダーエンドポイント（右に寄せて、上のアプリからの線が左のバーをまたがないようにする） */
const BAR2 = { x: 150, y: 142, w: 402, h: 48 }
/** アプリ → リーダーエンドポイントの線が通る x */
const READ_LANE_X = 490

/** AZ の区画 */
const AZ_Y = 238
const AZ_H = 120
const AZ_W = 172
const AZS = [
  { name: 'AZ-a', x: 14 },
  { name: 'AZ-b', x: 194 },
  { name: 'AZ-c', x: 374 },
]
const azCx = (i: number) => AZS[i].x + AZ_W / 2
/** インスタンスの箱（区画の中。いちばん長い「プライマリインスタンス」が右の縁と 8 以上離れる幅） */
const BOX = { dx: 10, dy: 26, w: 152, h: 68 }
const BOX_TOP = AZ_Y + BOX.dy
const BOX_BOTTOM = BOX_TOP + BOX.h

/** 共有のクラスターボリューム */
const VOL = { x: 14, y: AZ_Y + AZ_H + 36, w: 532, h: 118 }
const DISK = { w: 64, h: 38 }

/** 注記 */
const LEGEND_Y = VOL.y + VOL.h + 22
const NOTE_H = 72
const NOTE1_Y = LEGEND_Y + 12
const NOTE2_Y = NOTE1_Y + NOTE_H + 8
const H = NOTE2_Y + NOTE_H + 8

/** 横長のバー：名前と一言 */
function Bar({ r, name, desc }: { r: { x: number; y: number; w: number; h: number }; name: string; desc: string }) {
  return (
    <g>
      <rect x={r.x} y={r.y} width={r.w} height={r.h} rx={r.h / 2} fill={C.panel} stroke={C.line} strokeWidth={1.5} />
      <Label x={r.x + 20} y={r.y + 20} size={14} weight={700} anchor="start">
        {name}
      </Label>
      <Label x={r.x + 20} y={r.y + 39} size={12.5} anchor="start">
        {desc}
      </Label>
    </g>
  )
}

/** AZ の点線の枠（名前は左上） */
function AzFrame({ x, name }: { x: number; name: string }) {
  return (
    <g>
      <rect x={x} y={AZ_Y} width={AZ_W} height={AZ_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 5" />
      <Label x={x + 10} y={AZ_Y + 17} size={13} weight={700} anchor="start" color={C.muted}>
        {name}
      </Label>
    </g>
  )
}

/** DB インスタンスの箱：文字の丸（W／R）＋役割＋できること＋種類 */
function Instance({ i, letter, role, can, kind, tone }: { i: number; letter: string; role: string; can: string; kind: string; tone: Tone }) {
  const x = AZS[i].x + BOX.dx
  const y = BOX_TOP
  return (
    <g>
      <rect x={x} y={y} width={BOX.w} height={BOX.h} rx={8} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={2.5} />
      <circle cx={x + 22} cy={y + 22} r={13} fill={C[tone]} />
      <Label x={x + 22} y={y + 27} size={14} weight={700} color={C.bg}>
        {letter}
      </Label>
      <Label x={x + 42} y={y + 27} size={14} weight={700} anchor="start">
        {role}
      </Label>
      <Label x={x + 12} y={y + 46} size={12.5} weight={700} anchor="start">
        {can}
      </Label>
      <Label x={x + 12} y={y + 61} size={11.5} anchor="start" color={C.muted}>
        {kind}
      </Label>
    </g>
  )
}

/** ディスク（円柱） */
function Disk({ cx, y, label }: { cx: number; y: number; label: string }) {
  const ry = 5
  const x = cx - DISK.w / 2
  const h = DISK.h
  return (
    <g>
      <path d={`M${x} ${y + ry}V${y + h - ry}a${DISK.w / 2} ${ry} 0 0 0 ${DISK.w} 0V${y + ry}`} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <ellipse cx={cx} cy={y + ry} rx={DISK.w / 2} ry={ry} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
      <Label x={cx} y={y + h / 2 + 7} size={12} weight={700}>
        {label}
      </Label>
    </g>
  )
}

/** 注記の枠：見出し＋ 2 行 */
function Note({ y, title, lines, tone }: { y: number; title: string; lines: [string, string]; tone: Tone }) {
  return (
    <g>
      <rect x={8} y={y} width={W - 16} height={NOTE_H} rx={10} fill={C.panel} stroke={C.line} strokeWidth={1.2} />
      <rect x={18} y={y + 9} width={4} height={NOTE_H - 18} rx={2} fill={C[tone]} />
      <Label x={32} y={y + 22} size={13} weight={700} anchor="start">
        {title}
      </Label>
      <Label x={32} y={y + 42} size={12.5} anchor="start">
        {lines[0]}
      </Label>
      <Label x={32} y={y + 59} size={12.5} anchor="start">
        {lines[1]}
      </Label>
    </g>
  )
}

export default function AuroraArchitecture(_: FigureProps) {
  const appCy = APP.y + APP.h / 2
  const wX = azCx(0)
  const rX = [azCx(1), azCx(2)]
  const gapLabelY = AZ_Y + AZ_H - 9
  const pillW = 150
  const pillCx = (rX[0] + rX[1]) / 2
  const pillCy = (AZ_Y + AZ_H + VOL.y) / 2
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="Amazon Aurora の構成：アプリはクラスターエンドポイント（書き込み用）でライターに、リーダーエンドポイント（読み取り用）でリーダーにつながる。ライター 1 台と最大 15 台のリーダーが 3 つのアベイラビリティーゾーンに置かれ、6 つのコピーを持つ共有のクラスターボリュームを使う。2 つのコピーを失っても書き込め、ライターが故障するとリーダーの 1 つが昇格する"
      >
        {/* ---------- 上段：アプリとエンドポイント ---------- */}
        <rect x={APP.x} y={APP.y} width={APP.w} height={APP.h} rx={8} fill={C.bg} stroke={C.fg} strokeWidth={1.8} />
        <Label x={APP.x + APP.w / 2} y={appCy + 5} size={15} weight={700}>
          アプリケーション
        </Label>

        {/* アプリ → クラスターエンドポイント（書き込み） */}
        <line x1={200} y1={APP.y + APP.h} x2={200} y2={BAR1.y - 2} stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
        <Label x={208} y={APP.y + APP.h + 16} size={12.5} weight={700} anchor="start" color={C.accent}>
          書き込み
        </Label>
        {/* アプリ → リーダーエンドポイント（読み取り）：右を回る */}
        <path d={`M${APP.x + APP.w} ${appCy}H${READ_LANE_X}V${BAR2.y - 2}`} fill="none" stroke={C.info} strokeWidth={2.2} markerEnd="url(#arrow-info)" />
        <Label x={READ_LANE_X + 8} y={(appCy + BAR2.y) / 2 + 5} size={12.5} weight={700} anchor="start" color={C.info}>
          読み取り
        </Label>

        <Bar r={BAR1} name="クラスターエンドポイント" desc="書き込み用。いまのライターにつながる" />
        <Bar r={BAR2} name="リーダーエンドポイント" desc="読み取り用。接続をリーダーに振り分ける" />

        {/* エンドポイント → インスタンス */}
        <line x1={wX} y1={BAR1.y + BAR1.h} x2={wX} y2={BOX_TOP - 2} stroke={C.accent} strokeWidth={2.2} markerEnd="url(#arrow-accent)" />
        <Label x={wX + 8} y={AZ_Y - 16} size={12.5} weight={700} anchor="start" color={C.accent}>
          書き込み
        </Label>
        {rX.map((x) => (
          <g key={x}>
            <line x1={x} y1={BAR2.y + BAR2.h} x2={x} y2={BOX_TOP - 2} stroke={C.info} strokeWidth={2.2} markerEnd="url(#arrow-info)" />
            <Label x={x + 8} y={AZ_Y - 16} size={12.5} weight={700} anchor="start" color={C.info}>
              読み取り
            </Label>
          </g>
        ))}

        {/* ---------- 中段：3 つの AZ ---------- */}
        {AZS.map((az) => (
          <AzFrame key={az.name} x={az.x} name={az.name} />
        ))}
        <Instance i={0} letter="W" role="ライター" can="読み書き" kind="プライマリインスタンス" tone="accent" />
        <Instance i={1} letter="R" role="リーダー" can="読み取り専用" kind="Aurora レプリカ" tone="info" />
        <Instance i={2} letter="R" role="リーダー" can="読み取り専用" kind="Aurora レプリカ" tone="info" />

        {/* ライター → ボリューム（書き込み） */}
        <line x1={wX} y1={BOX_BOTTOM} x2={wX} y2={VOL.y - 2} stroke={C.accent} strokeWidth={2.4} markerEnd="url(#arrow-accent)" />
        <Label x={wX + 8} y={gapLabelY} size={12.5} weight={700} anchor="start" color={C.accent}>
          書き込み
        </Label>
        {/* ボリューム → リーダー（直接読む） */}
        {rX.map((x) => (
          <g key={x}>
            <line x1={x} y1={VOL.y} x2={x} y2={BOX_BOTTOM + 2} stroke={C.info} strokeWidth={2.2} strokeDasharray="6 5" markerEnd="url(#arrow-info)" />
            <Label x={x + 8} y={gapLabelY} size={12.5} weight={700} anchor="start" color={C.info}>
              読み取り
            </Label>
          </g>
        ))}
        {/* リーダーの上限（区画の外） */}
        <rect x={pillCx - pillW / 2} y={pillCy - 12} width={pillW} height={24} rx={12} fill={C.bg} stroke={C.info} strokeWidth={1.5} />
        <Label x={pillCx} y={pillCy + 4.5} size={12} weight={700}>
          リーダーは最大 15 台
        </Label>

        {/* ---------- 下段：共有のクラスターボリューム ---------- */}
        <rect x={VOL.x} y={VOL.y} width={VOL.w} height={VOL.h} rx={12} fill={C.panel} stroke={C.fg} strokeWidth={1.8} />
        <Label x={W / 2} y={VOL.y + 22} size={14} weight={700}>
          共有のクラスターボリューム（ストレージ）
        </Label>
        {AZS.map((az, i) => {
          const cx = azCx(i)
          return (
            <g key={az.name}>
              <Disk cx={cx - 36} y={VOL.y + 36} label={`コピー ${i * 2 + 1}`} />
              <Disk cx={cx + 36} y={VOL.y + 36} label={`コピー ${i * 2 + 2}`} />
              <Label x={cx} y={VOL.y + 92} size={12} color={C.muted}>
                {az.name} に 2 つ
              </Label>
            </g>
          )
        })}
        <Label x={W / 2} y={VOL.y + 110} size={12.5} weight={700}>
          ライターもリーダーも同じストレージを共有 → 複製の遅れが小さい
        </Label>

        {/* ---------- 注記 ---------- */}
        <Label x={14} y={LEGEND_Y} size={11.5} anchor="start" color={C.muted}>
          AZ＝アベイラビリティーゾーン。W＝ライター、R＝リーダー
        </Label>
        <Note
          y={NOTE1_Y}
          tone="accent"
          title="ストレージの耐障害性"
          lines={['6 つのコピーのうち 2 つを失っても書き込め、3 つを失っても読める', '1 つの AZ が丸ごと止まっても（コピー 2 つ）書き込みを続けられる']}
        />
        <Note
          y={NOTE2_Y}
          tone="info"
          title="フェイルオーバー（ライターの故障）"
          lines={['ライターが故障すると、リーダーの 1 つがライターに昇格する', 'クラスターエンドポイントの名前は変わらない（アプリの設定はそのまま）']}
        />
      </Svg>
    </div>
  )
}
