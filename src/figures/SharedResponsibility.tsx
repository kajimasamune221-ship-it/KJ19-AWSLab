import { motion, useReducedMotionConfig } from 'framer-motion'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 責任共有モデル（5コマ）。
 * 0 AWS の責任（クラウド「の」セキュリティ：物理・ハードウェア・ネットワーク・仮想化）
 * → 1 お客様の責任（クラウド「の中」のセキュリティ：データ・アクセス権限・設定・暗号化）
 * → 2 Amazon EC2 → 3 Amazon RDS → 4 AWS Lambda（境目の線が上がり、AWS の担当が広がる）
 *
 * 上の帯＝お客様、下の帯＝AWS。その間に層の積み木を3列（EC2・RDS・Lambda）並べ、
 * マスには「AWS」「お客様」の文字を入れて色だけで区別しない。境目は太い線で描く。
 * 層の名前は左に1回だけ書き（長い名前は2行に分けて 14 にそろえる）、スマホでも横にスクロールせずに見られる幅（560）にする。
 * スマホでは図が約 0.57 倍に縮むので、各コマの要点になるマスの補足も 13 にする。
 *
 * 層の分け方は AWS の説明（EC2＝ゲスト OS・ソフト・セキュリティグループの設定はお客様、
 * RDS などのマネージドサービス＝OS とデータベースソフトのパッチは AWS・ネットワーク設定はお客様、
 * Lambda＝OS・実行環境まで AWS、お客様はコード・データ・IAM）に合わせる。
 * RDS にはお客様のコードを置かないので、その層は「なし」とする。
 * Lambda のファイアウォールの設定は既定では AWS だが、VPC につなぐとセキュリティグループをお客様が設定するので、マスの補足でそう添える。
 * （AWS の図では「OS・ネットワーク・ファイアウォールの設定」が 1 つの層。ここでは境目を階段にするため、ファイアウォールの設定を別の層にしている）
 */

type Owner = 'aws' | 'cust' | 'none'

/** 下から上への層（index 0 が一番下）。1行は 8 文字まで（14 で幅 112 以内） */
const LAYERS: string[][] = [
  ['物理', '（建物・電源）'],
  ['ハードウェア・', 'ネットワーク'],
  ['仮想化'],
  ['OS'],
  ['DB ソフト・', '実行環境'],
  ['ファイアウォール', 'の設定'],
  ['アプリのコード'],
  ['データ・暗号化'],
  ['IAM', '（アクセス権限）'],
]
/** どのサービスでも AWS の層（下から3つ）と、お客様の層（上から2つ） */
const BASE_AWS = 3
const ALWAYS_CUST_FROM = 7

interface Service {
  name: string
  kind: string
  /** 下から何層を AWS が担うか（境目の高さ） */
  aws: number
  /** 層ごとの担当（index は LAYERS と同じ） */
  owners: Owner[]
  /** いま説明している列にだけ出す補足（層の index → 文字） */
  subs: Partial<Record<number, string>>
}

const own = (aws: number, none: number[] = []): Owner[] => LAYERS.map((_, i) => (none.includes(i) ? 'none' : i < aws ? 'aws' : 'cust'))

const SERVICES: Service[] = [
  { name: 'Amazon EC2', kind: 'IaaS', aws: 3, owners: own(3), subs: { 3: 'パッチ当て', 5: 'セキュリティグループ' } },
  { name: 'Amazon RDS', kind: 'マネージド', aws: 5, owners: own(5, [6]), subs: { 3: 'パッチ当て', 4: 'DB ソフトのパッチ', 5: 'ネットワーク設定', 6: 'コードは置かない' } },
  { name: 'AWS Lambda', kind: 'サーバーレス', aws: 6, owners: own(6), subs: { 4: '実行環境', 5: 'VPC 接続時はお客様', 6: '関数のコード' } },
]

const W = 560
/** 層の名前の右端（いちばん長い行「ファイアウォール」「（アクセス権限）」が 14 で 112） */
const NAME_R = 124
const COL_X0 = 132
/** 列の幅（いちばん長い補足「セキュリティグループ」が 13 で 130） */
const COL_W = 136
const COL_GAP = 6
const BAND_X = 8
const BAND_W = W - 16
const TOP_BAND_Y = 8
const BAND_H = 50
const HEAD_Y = TOP_BAND_Y + BAND_H + 12
const HEAD_H = 48
const TOP = HEAD_Y + HEAD_H + 10
const ROW_H = 40
const ROW_GAP = 4
const GRID_BOTTOM = TOP + LAYERS.length * (ROW_H + ROW_GAP) - ROW_GAP
const BOTTOM_BAND_Y = GRID_BOTTOM + 12
/** 下の帯の下の1行：境目の線の凡例（3・4コマ目）→ まとめ（最後のコマ）。1・2コマ目に大きな空きを残さないよう1行だけ */
const LEGEND_Y = BOTTOM_BAND_Y + BAND_H + 26
const H = LEGEND_Y + 12
const LEGEND_X = 12
/** 凡例の文字の左端（見本の線の右） */
const LEGEND_TEXT_X = LEGEND_X + 52
const SUMMARY_TEXT = '＝境目は右の列ほど上がる（AWS の担当が広い）'
/** まとめの右向きの矢印の始まり（まとめの文字の幅の見積もり＋すき間 10 の右） */
const SUMMARY_ARROW_X = LEGEND_TEXT_X + textWidth(SUMMARY_TEXT, 14, true) + 10
/** 1コマ目の「ここはサービスによって変わる」の 2 行 */
const VARY_TITLE = 'ここはサービスによって変わる'
const VARY_SUB = '（次のコマから EC2・RDS・Lambda の順に見る）'

const colX = (i: number) => COL_X0 + i * (COL_W + COL_GAP)
/** 下から li 番目の層の上端 */
const rowY = (li: number) => TOP + (LAYERS.length - 1 - li) * (ROW_H + ROW_GAP)
/** 下から n 層を AWS が担うときの境目の y（層のすき間の中央） */
const boundaryY = (n: number) => rowY(n - 1) - ROW_GAP / 2

const OWNER_TEXT: Record<Owner, string> = { aws: 'AWS', cust: 'お客様', none: 'なし' }

function Cell({
  x,
  y,
  owner,
  shown,
  active,
  sub,
  unknown,
  delay,
  k,
}: {
  x: number
  y: number
  owner: Owner
  shown: boolean
  active: boolean
  sub?: string
  unknown: boolean
  delay: number
  k: number
}) {
  const tone = owner === 'aws' ? 'info' : 'amber'
  const fill = owner === 'none' ? C.panel : C[`${tone}Soft` as const]
  const stroke = owner === 'none' ? C.line : C[tone]
  return (
    <g>
      <rect x={x} y={y} width={COL_W} height={ROW_H} rx={6} fill={C.panel} stroke={C.line} strokeWidth={1.2} strokeDasharray="4 4" />
      {!shown && unknown && (
        <Label x={x + COL_W / 2} y={y + ROW_H / 2 + 5} size={14} color={C.muted}>
          ？
        </Label>
      )}
      {shown && (
        <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 * k, delay: delay * k }}>
          <rect
            x={x}
            y={y}
            width={COL_W}
            height={ROW_H}
            rx={6}
            fill={fill}
            stroke={stroke}
            strokeWidth={active ? 2.4 : 1.4}
            strokeDasharray={owner === 'none' ? '4 4' : undefined}
          />
          {sub ? (
            <>
              <Label x={x + COL_W / 2} y={y + 17} size={14} weight={700} color={owner === 'none' ? C.muted : C.fg}>
                {OWNER_TEXT[owner]}
              </Label>
              {/* 補足はマスの線から左右 8 以上あける（長い「セキュリティグループ」は 12 にする） */}
              <Label x={x + COL_W / 2} y={y + 34} size={textWidth(sub, 13) > COL_W - 16 ? 12 : 13} color={C.fg}>
                {sub}
              </Label>
            </>
          ) : (
            <Label x={x + COL_W / 2} y={y + ROW_H / 2 + 5} size={14} weight={active ? 700 : 400} color={owner === 'none' ? C.muted : C.fg}>
              {OWNER_TEXT[owner]}
            </Label>
          )}
        </motion.g>
      )}
    </g>
  )
}

/** 上下の帯（お客様／AWS の責任の名前） */
function Band({ y, tone, title, sub, active, dim, k }: { y: number; tone: 'amber' | 'info'; title: string; sub: string; active: boolean; dim: boolean; k: number }) {
  return (
    <motion.g initial={false} animate={{ opacity: dim ? 0.4 : 1 }} transition={{ duration: 0.3 * k }}>
      <rect x={BAND_X} y={y} width={BAND_W} height={BAND_H} rx={10} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={active ? 3 : 1.5} />
      <Label x={W / 2} y={y + 22} size={16} weight={700}>
        {title}
      </Label>
      <Label x={W / 2} y={y + 41} size={13}>
        {sub}
      </Label>
    </motion.g>
  )
}

export default function SharedResponsibility({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  /** いま説明しているサービスの列（0〜2）。0・1 コマ目は -1 */
  const cur = step - 2
  const revealedCols = SERVICES.filter((_, i) => i <= cur)

  // 境目の線：見せた列ごとに横線、列の間は縦線でつなぐ（右へ行くほど上がる）
  let boundary = ''
  revealedCols.forEach((s, i) => {
    const y = boundaryY(s.aws)
    const x1 = colX(i) - 4
    const x2 = colX(i) + COL_W + (i < revealedCols.length - 1 ? COL_GAP / 2 : 4)
    boundary += i === 0 ? `M${x1} ${y}H${x2}` : `V${y}H${x2}`
  })

  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="責任共有モデル：下の帯が AWS の責任、上の帯がお客様の責任。Amazon EC2・Amazon RDS・AWS Lambda の順に境目が上がり、AWS の担当が広がる図"
        minWidth={0}
      >
        <Band
          y={TOP_BAND_Y}
          tone="amber"
          title="お客様の責任：クラウド「の中」のセキュリティ"
          sub="データ・アクセス権限（IAM）・設定・暗号化 など"
          active={step === 1}
          dim={step === 0}
          k={k}
        />

        {/* サービスの見出し */}
        {SERVICES.map((s, i) => {
          const x = colX(i)
          const current = i === cur
          const dim = cur >= 0 ? i > cur : false
          return (
            <motion.g key={s.name} initial={false} animate={{ opacity: dim ? 0.4 : 1 }} transition={{ duration: 0.3 * k }}>
              <rect x={x} y={HEAD_Y} width={COL_W} height={HEAD_H} rx={8} fill={current ? C.accentSoft : C.panel} stroke={current ? C.accent : C.line} strokeWidth={current ? 2.5 : 1.5} />
              <Label x={x + COL_W / 2} y={HEAD_Y + 21} size={15} weight={700}>
                {s.name}
              </Label>
              <Label x={x + COL_W / 2} y={HEAD_Y + 39} size={13} color={current ? C.fg : C.muted}>
                {s.kind}
              </Label>
            </motion.g>
          )
        })}

        {/* 層の名前（左に1回だけ） */}
        {LAYERS.map((name, li) => {
          const y = rowY(li) + ROW_H / 2
          const hot = (step === 0 && li < BASE_AWS) || (step === 1 && li >= ALWAYS_CUST_FROM)
          return name.length === 1 ? (
            <Label key={li} x={NAME_R} y={y + 5} size={14} anchor="end" weight={700} color={hot || step >= 2 ? C.fg : C.muted}>
              {name[0]}
            </Label>
          ) : (
            <g key={li}>
              <Label x={NAME_R} y={y - 3} size={14} anchor="end" weight={700} color={hot || step >= 2 ? C.fg : C.muted}>
                {name[0]}
              </Label>
              <Label x={NAME_R} y={y + 14} size={14} anchor="end" weight={700} color={hot || step >= 2 ? C.fg : C.muted}>
                {name[1]}
              </Label>
            </g>
          )
        })}

        {/* 積み木のマス */}
        {SERVICES.map((s, i) =>
          LAYERS.map((_, li) => {
            const base = li < BASE_AWS
            const top = li >= ALWAYS_CUST_FROM
            const revealed = i <= cur
            const shown = revealed || base || (top && step >= 1)
            const current = i === cur
            const active = (step === 0 && base) || (step === 1 && top) || current
            const delay = current && !base && !top ? 0.15 + (li - BASE_AWS) * 0.08 : 0
            return (
              <Cell
                key={`${i}-${li}`}
                x={colX(i)}
                y={rowY(li)}
                owner={s.owners[li]}
                shown={shown}
                active={active}
                sub={current ? s.subs[li] : undefined}
                unknown={step >= 2}
                delay={delay}
                k={k}
              />
            )
          }),
        )}

        {/* 1コマ目：真ん中の層はサービスによって変わる */}
        {step === 1 && (
          <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 * k, delay: 0.3 * k }}>
            <rect
              x={colX(0) - 2}
              y={rowY(ALWAYS_CUST_FROM - 1) - 2}
              width={colX(2) + COL_W - colX(0) + 4}
              height={rowY(BASE_AWS) + ROW_H - rowY(ALWAYS_CUST_FROM - 1) + 4}
              rx={10}
              fill={C.bg}
              fillOpacity={0.85}
              stroke={C.accent}
              strokeWidth={2}
              strokeDasharray="7 4"
            />
            {/* 文字の下に不透明な下地（半透明の枠ごしに、後ろのマスの点線が文字に透けないように） */}
            {(() => {
              const cx = colX(0) + (colX(2) + COL_W - colX(0)) / 2
              const cy = (rowY(ALWAYS_CUST_FROM - 1) + rowY(BASE_AWS) + ROW_H) / 2
              const w = Math.max(textWidth(VARY_TITLE, 17, true), textWidth(VARY_SUB, 13)) + 20
              return (
                <>
                  <rect x={cx - w / 2} y={cy - 24} width={w} height={54} rx={8} fill={C.bg} />
                  <Label x={cx} y={cy - 4} size={17} weight={700}>
                    {VARY_TITLE}
                  </Label>
                  <Label x={cx} y={cy + 20} size={13} color={C.fg}>
                    {VARY_SUB}
                  </Label>
                </>
              )
            })()}
          </motion.g>
        )}

        {/* いま説明している列の枠 */}
        {cur >= 0 && (
          <motion.rect
            key={`frame-${cur}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 * k }}
            x={colX(cur) - 3}
            y={HEAD_Y - 4}
            width={COL_W + 6}
            height={GRID_BOTTOM + 4 - (HEAD_Y - 4)}
            rx={10}
            fill="none"
            stroke={C.accent}
            strokeWidth={2.5}
            strokeDasharray="7 4"
          />
        )}

        {/* 境目の線 */}
        {boundary && (
          <motion.path
            key={`line-${cur}`}
            d={boundary}
            fill="none"
            stroke={C.fg}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: cur === 0 ? 0 : 1, opacity: cur === 0 ? 1 : 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.6 * k, delay: 0.5 * k }}
          />
        )}

        <Band
          y={BOTTOM_BAND_Y}
          tone="info"
          title="AWS の責任：クラウド「の」セキュリティ"
          sub="データセンターの建物・ハードウェア・ネットワーク・仮想化の基盤"
          active={step === 0}
          dim={step === 1}
          k={k}
        />

        {/* 下の帯の下の1行：境目の線の見本（3コマ目から） */}
        <motion.g initial={false} animate={{ opacity: step >= 2 ? 1 : 0 }} transition={{ duration: 0.3 * k }}>
          <line x1={LEGEND_X} y1={LEGEND_Y - 5} x2={LEGEND_X + 40} y2={LEGEND_Y - 5} stroke={C.fg} strokeWidth={4.5} strokeLinecap="round" />
        </motion.g>
        {/* 凡例（3・4コマ目） */}
        <motion.g initial={false} animate={{ opacity: step === 2 || step === 3 ? 1 : 0 }} transition={{ duration: 0.3 * k }}>
          <Label x={LEGEND_TEXT_X} y={LEGEND_Y} size={14} anchor="start">
            ＝境目（線より上がお客様、下が AWS）
          </Label>
        </motion.g>
        {/* まとめ（最後のコマ）：凡例と入れかえて、右へ向かう矢印を添える */}
        <motion.g initial={false} animate={{ opacity: step === 4 ? 1 : 0 }} transition={{ duration: 0.4 * k, delay: step === 4 ? 0.9 * k : 0 }}>
          <Label x={LEGEND_TEXT_X} y={LEGEND_Y} size={14} anchor="start" weight={700} color={C.info}>
            {SUMMARY_TEXT}
          </Label>
          <line x1={SUMMARY_ARROW_X} y1={LEGEND_Y - 5} x2={colX(2) + COL_W} y2={LEGEND_Y - 5} stroke={C.info} strokeWidth={2.5} markerEnd="url(#arrow-info)" />
        </motion.g>
      </Svg>
    </div>
  )
}
