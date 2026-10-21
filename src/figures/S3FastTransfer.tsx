import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * S3 の高速な転送（6コマ）。上から下へ：海外の拠点のパソコン（＋大きなファイル video.mp4）→（長い距離）→ 東京リージョンの S3 バケット。
 * 0 送り手とバケットだけ（あいだの距離が長い）
 * 1 1 本の細い矢印でまるごと送る → 途中で × 「切れた → 最初からやり直し」
 * 2 マルチパートアップロード：4 つのパート（1/4〜4/4）が並列に進む。1 本だけ × になり、その 1 本だけ再送
 * 3 「完了」の札が届き、バケットの中でパートが 1 つにくっつく（組み立て完了）
 * 4 S3 Transfer Acceleration：近くのエッジロケーションへ短い矢印 → AWS のネットワーク（最適化された経路。太い線）でバケットへ。
 *   比べるために公衆のインターネット（遠回り）の点線を薄く残す
 * 自動再生（1 コマ 3 秒、2 倍速で 1.5 秒）で最後まで見えるよう、各コマの動きは 2 秒前後で終える
 * 5 2 つの方法を 2 行の表（使う場面・何が速くなる）にまとめる
 * 失敗は色に加えて × と文字で示す。スマホでも横にスクロールせずに見られる幅（560）
 */
const W = 560
const CX = W / 2

/** 送り手（海外の拠点）の枠 */
const SENDER = { x: 100, y: 10, w: 360, h: 80 }
/** パソコンの絵の左端と、その右の文字の左端 */
const MONITOR_X = 110
const SENDER_TX = MONITOR_X + 54
const SENDER_SUB = '大きな動画を S3 へ送りたい'
/** ファイルの絵（パートはここから分かれて出る）。左の文字の幅を見積もって 10 あける */
const FILE = { x: Math.ceil(SENDER_TX + Math.max(textWidth('海外の拠点のパソコン', 14, true), textWidth(SENDER_SUB, 12)) + 10), y: 28, w: 34, h: 44 }
const FILE_C = { x: FILE.x + FILE.w / 2, y: FILE.y + FILE.h / 2 }
/** あいだの区間（矢印の上端と下端） */
const TOP_Y = SENDER.y + SENDER.h + 2
const BOT_Y = 434
/** 東京リージョンの枠とバケット */
const REGION = { x: 100, y: 426, w: 360, h: 146 }
/** バケットの下の段はバケットの名前の行（上の段の札・「組み立て完了」と分ける） */
const BUCKET = { top: 440, bottom: 546, l: 140, r: 420, slant: 14 }
/** バケットの中のパートの札の y と「完了」の札の y */
const IN_Y = 486
const DONE_Y = 456
const H = 580

/** 4 つのパートの列の x（バケットの中に着いた札が、台形の斜めの辺にかからない範囲） */
const COLS = [178, 246, 314, 382] as const
/** 失敗するパート（4/4） */
const FAIL = 3
/** 失敗した札が止まる y と × の y */
const FAIL_Y = 240
const CROSS_Y = 266

/** Transfer Acceleration の列の x とエッジロケーションの箱、公衆のインターネットの点線の x */
const EX = 150
const EDGE = { x: 18, y: 170, w: 294, h: 84 }
/** 公衆のインターネットの点線（右の文字が図の右端 560 から 8 以上内側に収まる x） */
const NET_X = 390
/** Transfer Acceleration の矢印の横の文字の x（動く札〈幅 72〉にかからない位置） */
const EX_LABEL = EX + 44
/** Transfer Acceleration の札が止まる y（東京リージョンの枠と矢印の先が見えるよう、枠の上で止める） */
const EX_STOP = 400

/** 組み立てたあとの札の文字（札の幅はこの文字の幅から決める） */
const JOINED = 'video.mp4（1 つのオブジェクト）'
/** 札（パート・ファイル名）の大きさ */
const PART_W = 44
const PART_H = 22
const FILE_W = 72
const FILE_H = 24

/** 縦の矢印 */
function VArrow({ x, y1, y2, tone = 'line', width, dashed = false }: { x: number; y1: number; y2: number; tone?: 'line' | 'accent'; width?: number; dashed?: boolean }) {
  const color = tone === 'line' ? C.line : C.accent
  return (
    <line
      x1={x}
      y1={y1}
      x2={x}
      y2={y2}
      stroke={color}
      strokeWidth={width ?? (tone === 'line' ? 1.8 : 2.4)}
      strokeDasharray={dashed ? '6 5' : undefined}
      markerEnd={`url(#${tone === 'line' ? 'arrow' : 'arrow-accent'})`}
    />
  )
}

/** パソコン（モニター）の絵 */
function Monitor({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round">
      <rect x={x} y={y} width={44} height={28} rx={3} fill={C.bg} />
      <line x1={x + 22} y1={y + 28} x2={x + 22} y2={y + 36} />
      <line x1={x + 10} y1={y + 37} x2={x + 34} y2={y + 37} strokeLinecap="round" />
    </g>
  )
}

/** ファイル（角の折れた書類）の絵 */
function FileIcon({ x, y, w, h, color }: { x: number; y: number; w: number; h: number; color: string }) {
  const f = 11
  return (
    <g fill={C.bg} stroke={color} strokeWidth={2} strokeLinejoin="round">
      <path d={`M${x} ${y}h${w - f}l${f} ${f}v${h - f}h${-w}z`} />
      <path d={`M${x + w - f} ${y}v${f}h${f}`} fill="none" />
      <line x1={x + 7} y1={y + 22} x2={x + w - 7} y2={y + 22} />
      <line x1={x + 7} y1={y + 30} x2={x + w - 7} y2={y + 30} />
    </g>
  )
}

/** × の印（失敗） */
function Cross({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} fill={C.bg} stroke={C.warn} strokeWidth={2.4} />
      <path d={`M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10`} stroke={C.warn} strokeWidth={2.6} strokeLinecap="round" />
    </g>
  )
}

/** 札（中心座標で置く）。motion の値は呼び出し側で渡す */
function Tag({ w, h, label, tone = 'accent', mono = false }: { w: number; h: number; label: string; tone?: 'accent' | 'warn' | 'ok' | 'info'; mono?: boolean }) {
  return (
    <g>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={5} fill={C[tone]} />
      <text x={0} y={4.5} textAnchor="middle" fontSize={mono ? 11.5 : 12.5} fontWeight={700} fill={C.bg} style={mono ? { fontFamily: 'var(--font-mono)' } : undefined}>
        {label}
      </text>
    </g>
  )
}

/** まとめの表の行 */
const ROWS = [
  { name: ['マルチパート', 'アップロード'], when: ['大きいファイル', '（目安：100 MB 以上）'], fast: ['パートを並列に送る。', '失敗したパートだけ再送'] },
  { name: ['S3 Transfer', 'Acceleration'], when: ['遠い場所から送る', '（海外の拠点など）'], fast: ['近くのエッジから', 'AWS のネットワークで運ぶ'] },
] as const
const TBL = { x: 12, y: 118, headH: 28, rowH: 66, cols: [0, 168, 352, 536] as const }

export default function S3FastTransfer({ step }: FigureProps) {
  const reduced = useReducedMotionConfig() ?? false
  const k = reduced ? 0 : 1
  const s = Math.max(0, Math.min(5, step))
  const summary = s === 5
  const endsActive = !summary

  const senderStroke = endsActive ? C.accent : C.line
  const bucketStroke = endsActive ? C.accent : C.line

  return (
    // 横にスクロールしない大きさ（幅 560）なので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="S3 の高速な転送：海外の拠点から東京リージョンの S3 バケットへ大きなファイルを送るとき、マルチパートアップロードはファイルをパートに分けて並列に送り、失敗したパートだけ送り直す。S3 Transfer Acceleration は近くのエッジロケーションに送り、そこから AWS のネットワークでバケットへ運ぶ。2 つは組み合わせて使える"
      >
        {/* ---------- 送り手（海外の拠点） ---------- */}
        <motion.g initial={false} animate={{ opacity: summary ? 0.45 : 1 }} transition={{ duration: 0.3 }}>
          <rect x={SENDER.x} y={SENDER.y} width={SENDER.w} height={SENDER.h} rx={10} fill={C.panel} stroke={senderStroke} strokeWidth={endsActive ? 2.4 : 1.5} />
          <Monitor x={MONITOR_X} y={28} color={endsActive ? C.accent : C.muted} />
          <Label x={SENDER_TX} y={42} size={14} weight={700} anchor="start">
            海外の拠点のパソコン
          </Label>
          <Label x={SENDER_TX} y={62} size={12} anchor="start" color={C.muted}>
            {SENDER_SUB}
          </Label>
          <FileIcon x={FILE.x} y={FILE.y} w={FILE.w} h={FILE.h} color={endsActive ? C.accent : C.muted} />
          <Label x={FILE.x + FILE.w + 8} y={48} size={11.5} weight={700} anchor="start" mono>
            video.mp4
          </Label>
          <Label x={FILE.x + FILE.w + 8} y={66} size={11} anchor="start" color={C.muted}>
            大きなファイル
          </Label>
        </motion.g>

        {/* ---------- 東京リージョンの S3 バケット ---------- */}
        <motion.g initial={false} animate={{ opacity: summary ? 0.45 : 1 }} transition={{ duration: 0.3 }}>
          <rect x={REGION.x} y={REGION.y} width={REGION.w} height={REGION.h} rx={12} fill="none" stroke={C.line} strokeWidth={1.5} strokeDasharray="6 4" />
          {/* リージョンの名前は、矢印が通らない枠の右下に置く */}
          <Label x={REGION.x + REGION.w - 14} y={REGION.y + REGION.h - 9} size={12} weight={700} anchor="end" color={C.muted}>
            東京リージョン
          </Label>
          <polygon
            points={`${BUCKET.l},${BUCKET.top} ${BUCKET.r},${BUCKET.top} ${BUCKET.r - BUCKET.slant},${BUCKET.bottom} ${BUCKET.l + BUCKET.slant},${BUCKET.bottom}`}
            fill={C.panel}
            stroke={bucketStroke}
            strokeWidth={endsActive ? 2.4 : 1.5}
            strokeLinejoin="round"
          />
          {/* バケットの名前は、上から降りてくる札の通り道にかからない左下の段に置く */}
          <Label x={BUCKET.l + 22} y={BUCKET.bottom - 10} size={13} weight={700} anchor="start">
            S3 バケット
          </Label>
        </motion.g>

        {/* ---------- 0：距離が長い ---------- */}
        {s === 0 && (
          <g key="s0">
            <line x1={CX} y1={TOP_Y} x2={CX} y2={BOT_Y} stroke={C.line} strokeWidth={1.8} strokeDasharray="4 8" />
            <Label x={CX + 12} y={258} size={13} weight={700} anchor="start">
              遠い（通信に時間がかかる）
            </Label>
            <Label x={CX + 12} y={277} size={12} anchor="start" color={C.muted}>
              海外から東京まで距離が長い
            </Label>
          </g>
        )}

        {/* ---------- 1：1 本の通信でまるごと ---------- */}
        {s === 1 && (
          <g key="s1">
            <VArrow x={CX} y1={TOP_Y} y2={BOT_Y} tone="line" width={1.5} />
            {/* 文字は、動く札（幅 72）が通る場所の左に置く */}
            <Label x={CX - FILE_W / 2 - 10} y={160} size={13} weight={700} anchor="end">
              1 本の通信で
            </Label>
            <Label x={CX - FILE_W / 2 - 10} y={178} size={13} anchor="end">
              まるごと送る
            </Label>
            <motion.g initial={{ x: CX, y: TOP_Y + 20 }} animate={{ x: CX, y: FAIL_Y }} transition={{ duration: 0.9 * k, ease: 'linear' }}>
              <Tag w={FILE_W} h={FILE_H} label="video.mp4" mono />
            </motion.g>
            <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 * k, duration: 0.3 * k }}>
              <Cross x={CX} y={CROSS_Y} />
              <Label x={CX + 18} y={CROSS_Y + 4.5} size={13} weight={700} anchor="start" color={C.warn}>
                切れた → 最初からやり直し
              </Label>
              <Label x={CX + 18} y={CROSS_Y + 23} size={12} anchor="start" color={C.muted}>
                送れた分もむだになる
              </Label>
            </motion.g>
          </g>
        )}

        {/* ---------- 2：マルチパートアップロード ---------- */}
        {s === 2 && (
          <g key="s2">
            {COLS.map((x) => (
              <VArrow key={x} x={x} y1={TOP_Y} y2={BOT_Y} tone="accent" width={1.8} />
            ))}
            <Label x={COLS[0] - 30} y={160} size={13} weight={700} anchor="end">
              4 つのパートに
            </Label>
            <Label x={COLS[0] - 30} y={178} size={13} anchor="end">
              分けて並列に送る
            </Label>
            {COLS.map((x, i) => {
              const fail = i === FAIL
              return (
                <motion.g
                  key={i}
                  initial={{ x: FILE_C.x, y: FILE_C.y, opacity: k ? 0 : 1 }}
                  animate={{ x: [FILE_C.x, x, x], y: [FILE_C.y, TOP_Y + 20, fail ? FAIL_Y : IN_Y], opacity: 1 }}
                  transition={{ duration: (fail ? 0.7 : 1.1) * k, times: [0, fail ? 0.4 : 0.27, 1], ease: 'easeInOut' }}
                >
                  <Tag w={PART_W} h={PART_H} label={`${i + 1}/4`} />
                </motion.g>
              )
            })}
            {/* 失敗した 1 本だけ再送 */}
            <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 * k, duration: 0.2 * k }}>
              <Cross x={COLS[FAIL]} y={CROSS_Y} />
              <Label x={COLS[FAIL] + 18} y={CROSS_Y + 4.5} size={13} weight={700} anchor="start" color={C.warn}>
                失敗
              </Label>
              <Label x={COLS[FAIL] + 18} y={CROSS_Y + 23} size={12.5} weight={700} anchor="start">
                この 1 本だけ再送
              </Label>
            </motion.g>
            <motion.g
              initial={{ x: COLS[FAIL], y: TOP_Y + 20, opacity: 0 }}
              animate={{ x: COLS[FAIL], y: [TOP_Y + 20, TOP_Y + 20, IN_Y], opacity: [0, 1, 1] }}
              transition={{ delay: 0.8 * k, duration: 0.6 * k, times: [0, 0.15, 1], ease: 'easeInOut' }}
            >
              <Tag w={PART_W} h={PART_H} label="4/4" tone="ok" />
            </motion.g>
          </g>
        )}

        {/* ---------- 3：完了 → 組み立て ---------- */}
        {s === 3 && (
          <g key="s3">
            <VArrow x={CX} y1={TOP_Y} y2={BOT_Y} tone="line" width={1.5} />
            {/* 文字は、動く「完了」の札（幅 44）が通る場所の右に置く */}
            <Label x={CX + 32} y={196} size={12.5} anchor="start">
              全部のパートを送ったら
            </Label>
            <Label x={CX + 32} y={215} size={13} weight={700} anchor="start">
              「完了」を伝える
            </Label>
            <Label x={CX + 32} y={234} size={12} anchor="start" color={C.muted}>
              （100 MB 以上のファイルで勧められる）
            </Label>
            <motion.g initial={{ x: CX, y: TOP_Y + 20 }} animate={{ x: CX, y: DONE_Y }} transition={{ duration: 0.6 * k, ease: 'easeInOut' }}>
              <Tag w={44} h={22} label="完了" tone="ok" />
            </motion.g>
            {COLS.map((x, i) => (
              <motion.g
                key={i}
                initial={{ x, y: IN_Y, opacity: 1 }}
                animate={{ x: [x, x, CX + (i - 1.5) * (PART_W + 2), CX + (i - 1.5) * (PART_W + 2)], y: IN_Y, opacity: [1, 1, 1, 0] }}
                transition={{ duration: 1.2 * k, times: [0, 0.5, 0.8, 1], ease: 'easeInOut' }}
              >
                <Tag w={PART_W} h={PART_H} label={`${i + 1}/4`} />
              </motion.g>
            ))}
            <motion.g initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: [0, 0, 1] }} transition={{ duration: 1.4 * k, times: [0, 0.86, 1] }}>
              <g transform={`translate(${CX} ${IN_Y})`}>
                <Tag w={Math.max(PART_W * 4 + 6, Math.ceil(textWidth(JOINED, 12.5, true)) + 18)} h={PART_H} label={JOINED} />
              </g>
              <Label x={CX} y={IN_Y + 28} size={12.5} weight={700} color={C.ok}>
                組み立て完了
              </Label>
            </motion.g>
          </g>
        )}

        {/* ---------- 4：Transfer Acceleration ---------- */}
        {s === 4 && (
          <g key="s4">
            {/* 比べるための遠回り（公衆のインターネット） */}
            <g opacity={0.6}>
              <VArrow x={NET_X} y1={TOP_Y} y2={BOT_Y} tone="line" dashed />
              <Label x={NET_X + 10} y={250} size={12} anchor="start" color={C.muted}>
                公衆のインターネット
              </Label>
              <Label x={NET_X + 10} y={268} size={12} anchor="start" color={C.muted}>
                （遠回り。使わない場合）
              </Label>
            </g>
            {/* 送り手 → エッジ（短い） */}
            <VArrow x={EX} y1={TOP_Y} y2={EDGE.y - 3} tone="accent" />
            <Label x={EX_LABEL} y={134} size={13} weight={700} anchor="start">
              近いので短い
            </Label>
            <rect x={EDGE.x} y={EDGE.y} width={EDGE.w} height={EDGE.h} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={2.4} />
            <Label x={EDGE.x + EDGE.w / 2} y={EDGE.y + 24} size={14} weight={700}>
              エッジロケーション
            </Label>
            <Label x={EDGE.x + EDGE.w / 2} y={EDGE.y + 44} size={12}>
              送り手に近い AWS の拠点に送る
            </Label>
            <Label x={EDGE.x + EDGE.w / 2} y={EDGE.y + 68} size={11} mono color={C.muted}>
              {'<バケット名>.s3-accelerate.amazonaws.com'}
            </Label>
            {/* エッジ → バケット（AWS のネットワーク。太い線） */}
            <VArrow x={EX} y1={EDGE.y + EDGE.h} y2={BOT_Y} tone="accent" width={6} />
            {/* 利用者専用の回線（Direct Connect）ではなく、AWS のグローバルなネットワークの最適化された経路 */}
            <Label x={EX_LABEL} y={335} size={13} weight={700} anchor="start">
              AWS のネットワーク
            </Label>
            <Label x={EX_LABEL} y={353} size={12} anchor="start" color={C.muted}>
              （最適化された経路で運ぶ）
            </Label>
            <motion.g
              initial={{ x: EX, y: TOP_Y + 20 }}
              animate={{ x: EX, y: [TOP_Y + 20, EDGE.y - 16, EDGE.y + EDGE.h + 14, EX_STOP] }}
              transition={{ duration: 2.0 * k, times: [0, 0.3, 0.45, 1], ease: 'easeInOut' }}
            >
              <Tag w={FILE_W} h={FILE_H} label="video.mp4" mono />
            </motion.g>
          </g>
        )}

        {/* ---------- 5：まとめの表 ---------- */}
        {summary && (
          <motion.g key="s5" initial={{ opacity: k ? 0 : 1 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k }}>
            {(() => {
              const { x, y, headH, rowH, cols } = TBL
              const w = cols[3]
              const h = headH + rowH * ROWS.length
              const heads = ['方法', '使う場面', '何が速くなる']
              return (
                <g>
                  <rect x={x} y={y} width={w} height={h} rx={10} fill={C.bg} stroke={C.line} strokeWidth={1.5} />
                  {/* 見出しの行の塗り（上の角だけ丸い 1 つの形。四角を重ねると、その縁が見出しの文字にかかる） */}
                  <path d={`M${x} ${y + headH}V${y + 10}a10 10 0 0 1 10 -10H${x + w - 10}a10 10 0 0 1 10 10V${y + headH}Z`} fill={C.panel} />
                  <line x1={x} y1={y + headH} x2={x + w} y2={y + headH} stroke={C.line} strokeWidth={1.2} />
                  {ROWS.map((_, i) => i > 0 && <line key={i} x1={x} y1={y + headH + rowH * i} x2={x + w} y2={y + headH + rowH * i} stroke={C.line} strokeWidth={1} />)}
                  {cols.slice(1, 3).map((cx) => (
                    <line key={cx} x1={x + cx} y1={y} x2={x + cx} y2={y + h} stroke={C.line} strokeWidth={1} />
                  ))}
                  {heads.map((t, c) => (
                    <Label key={t} x={x + (cols[c] + cols[c + 1]) / 2} y={y + headH / 2 + 4.5} size={12.5} weight={700}>
                      {t}
                    </Label>
                  ))}
                  {ROWS.map((r, i) => {
                    const ry = y + headH + rowH * i
                    const cells = [r.name, r.when, r.fast] as const
                    return cells.map((lines, c) => (
                      <g key={c}>
                        {lines.map((t, j) => (
                          <Label key={t} x={x + cols[c] + 12} y={ry + 27 + j * 19} size={c === 0 ? 13 : 12.5} weight={c === 0 ? 700 : 400} anchor="start">
                            {t}
                          </Label>
                        ))}
                      </g>
                    ))
                  })}
                </g>
              )
            })()}
            <Label x={CX} y={TBL.y + TBL.headH + TBL.rowH * 2 + 36} size={13} weight={700}>
              2 つは組み合わせて使える
            </Label>
            <Label x={CX} y={TBL.y + TBL.headH + TBL.rowH * 2 + 56} size={12.5}>
              大きいファイルを遠くから送る → マルチパート＋Transfer Acceleration
            </Label>
            <Label x={CX} y={TBL.y + TBL.headH + TBL.rowH * 2 + 76} size={12} color={C.muted}>
              （Transfer Acceleration はバケットごとに有効にする。転送量に応じた追加の料金がかかる）
            </Label>
          </motion.g>
        )}
      </Svg>
    </div>
  )
}
