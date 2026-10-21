import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 脅威からサービスを引く対応表（静的な図）。
 * 見出し「この脅威には → このサービス」の下に横長のバーを 5 本積む。各バーは、1 行目に注意の三角の記号と脅威（太字）、
 * 2 行目に「→」とサービス名の角の丸い箱、3 行目以降に一言の説明。サービス名の行の右端に「入口で止める」（①②）／「見張って見つける」（③〜⑤）の札
 * （1 行目の脅威の名前は長いものがあり、右上に札を置くと実機の字幅で札にかかるため、横の空いているサービス名の行に置く）。
 * いちばん下に細いバー「見つけた結果をまとめる：AWS Security Hub／原因を深く調べる：Amazon Detective」。
 * グループの区別は札の文字で示し、色（入口で止める＝accent、見張って見つける＝info）は補助にする。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

type Group = 'guard' | 'watch'
const GROUP_TONE = { guard: 'accent', watch: 'info' } as const
const GROUP_TEXT: Record<Group, string> = { guard: '入口で止める', watch: '見張って見つける' }

interface Item {
  threat: string
  /** 脅威の補足（2 行目。無ければ省く） */
  sub?: string
  service: string
  desc: string[]
  /** 小さな注記（説明の下） */
  note?: string[]
  group: Group
}

const ITEMS: Item[] = [
  {
    threat: 'DDoS 攻撃',
    sub: '（大量の通信を送りつけて止めようとする）',
    service: 'AWS Shield',
    desc: ['Standard：すべてのお客様に自動で付く（追加料金なし）', 'Advanced：有料。より手厚い保護と、専門チームの支援'],
    group: 'guard',
  },
  {
    threat: 'SQL インジェクション・クロスサイトスクリプティング',
    sub: '（Web アプリへの攻撃）',
    service: 'AWS WAF',
    desc: ['HTTP(S) のリクエストを規則（ルール）で調べて遮断する'],
    group: 'guard',
  },
  {
    threat: '不審な API 呼び出し・不正アクセスの兆候',
    service: 'Amazon GuardDuty',
    desc: ['CloudTrail・VPC フローログ・DNS のログなどを分析して', '脅威を検出する'],
    note: ['※ CloudTrail は API の呼び出しを記録する係。', '　 脅威かどうかを見張って知らせるのは GuardDuty'],
    group: 'watch',
  },
  {
    threat: 'ソフトウェアの脆弱性',
    service: 'Amazon Inspector',
    desc: ['EC2・コンテナイメージ（Amazon ECR）・Lambda を自動で検査する'],
    group: 'watch',
  },
  {
    threat: '個人情報などの機密データの置きっぱなし',
    service: 'Amazon Macie',
    desc: ['S3 の中の機密データ（個人情報・認証情報など）を見つける'],
    group: 'watch',
  },
]

const W = 560
const X0 = 16
const X1 = W - X0
const BAR_W = X1 - X0
const HEAD_Y = 24
const BARS_Y = 44
const BAR_GAP = 10
const PAD = 12
const TEXT_X = X0 + 14
const TITLE_LH = 18
const SUB_LH = 18
const SVC_H = 28
const DESC_LH = 18
const NOTE_LH = 17
const CIRCLED = ['①', '②', '③', '④', '⑤']

/** バーの高さ */
const barH = (it: Item) =>
  PAD + TITLE_LH + (it.sub ? SUB_LH : 0) + 8 + SVC_H + 8 + it.desc.length * DESC_LH + (it.note ? 4 + it.note.length * NOTE_LH : 0) + PAD - 4
const barY = (i: number) => BARS_Y + ITEMS.slice(0, i).reduce((a, it) => a + barH(it) + BAR_GAP, 0)
const BARS_BOTTOM = barY(ITEMS.length) - BAR_GAP
const FOOT = { y: BARS_BOTTOM + 14, h: 50 }
const H = FOOT.y + FOOT.h + 8

/** 注意の三角の記号（中に「!」） */
function WarnTriangle({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  const s = 9
  return (
    <g>
      <path d={`M${cx} ${cy - s}L${cx + s} ${cy + s - 1}H${cx - s}Z`} fill={color} strokeLinejoin="round" stroke={color} strokeWidth={2} />
      <line x1={cx} y1={cy - 3} x2={cx} y2={cy + 3} stroke={C.bg} strokeWidth={2} strokeLinecap="round" />
      <circle cx={cx} cy={cy + 6} r={1.2} fill={C.bg} />
    </g>
  )
}

/** グループの札（サービス名の行の右端。幅は kit の textWidth の見積もり＋左右 12） */
function Tag({ right, y, group }: { right: number; y: number; group: Group }) {
  const tone = GROUP_TONE[group]
  const w = Math.ceil(textWidth(GROUP_TEXT[group], 12, true)) + 24
  return (
    <g>
      <rect x={right - w} y={y} width={w} height={22} rx={11} fill={C[tone]} />
      <Label x={right - w / 2} y={y + 15.5} size={12} weight={700} color={C.bg}>
        {GROUP_TEXT[group]}
      </Label>
    </g>
  )
}

/** サービス名の角の丸い箱（文字の長さに合わせて幅を決める。kit の textWidth の見積もり＋左右 12） */
function ServiceBox({ x, y, name, group }: { x: number; y: number; name: string; group: Group }) {
  const tone = GROUP_TONE[group]
  const w = Math.ceil(textWidth(name, 14, true)) + 24
  return (
    <g>
      <rect x={x} y={y} width={w} height={SVC_H} rx={8} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={2} />
      <Label x={x + w / 2} y={y + SVC_H / 2 + 5} size={14} weight={700}>
        {name}
      </Label>
    </g>
  )
}

export default function ThreatToService(_: FigureProps) {
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="脅威からサービスを引く対応表：DDoS 攻撃には AWS Shield、Web アプリへの攻撃には AWS WAF（入口で止める）、不審な API 呼び出しには Amazon GuardDuty、ソフトウェアの脆弱性には Amazon Inspector、機密データの置きっぱなしには Amazon Macie（見張って見つける）。結果は AWS Security Hub にまとめ、原因は Amazon Detective で調べる"
        minWidth={0}
      >
        {/* 見出し */}
        <Label x={X0} y={HEAD_Y} size={16} anchor="start" weight={700}>
          この脅威には → このサービス
        </Label>

        {ITEMS.map((it, i) => {
          const y = barY(i)
          const h = barH(it)
          const tone = GROUP_TONE[it.group]
          const titleY = y + PAD + 13
          const svcTop = y + PAD + TITLE_LH + (it.sub ? SUB_LH : 0) + 8
          const descY0 = svcTop + SVC_H + 8 + 13
          const noteY0 = descY0 + it.desc.length * DESC_LH + 4
          return (
            <g key={it.service}>
              <rect x={X0} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={C[tone]} strokeWidth={1.8} />
              {/* 1 行目：脅威 */}
              <WarnTriangle cx={TEXT_X + 10} cy={titleY - 5} color={C.warn} />
              <Label x={TEXT_X + 28} y={titleY} size={14} anchor="start" weight={700}>
                {CIRCLED[i]} {it.threat}
              </Label>
              {it.sub && (
                <Label x={TEXT_X + 28} y={titleY + SUB_LH} size={12.5} anchor="start" color={C.fg}>
                  {it.sub}
                </Label>
              )}
              <Tag right={X1 - 12} y={svcTop + (SVC_H - 22) / 2} group={it.group} />
              {/* 2 行目：→ サービス */}
              <Label x={TEXT_X + 2} y={svcTop + SVC_H / 2 + 6} size={18} anchor="start" weight={700} color={C[tone]}>
                →
              </Label>
              <ServiceBox x={TEXT_X + 28} y={svcTop} name={it.service} group={it.group} />
              {/* 3 行目：一言の説明 */}
              {it.desc.map((d, j) => (
                <Label key={j} x={TEXT_X + 28} y={descY0 + j * DESC_LH} size={13} anchor="start">
                  {d}
                </Label>
              ))}
              {it.note?.map((n, j) => (
                <Label key={j} x={TEXT_X + 28} y={noteY0 + j * NOTE_LH} size={12} anchor="start" color={C.muted}>
                  {n}
                </Label>
              ))}
            </g>
          )
        })}

        {/* いちばん下：結果をまとめる・調べる */}
        <rect x={X0} y={FOOT.y} width={BAR_W} height={FOOT.h} rx={10} fill={C.bg} stroke={C.info} strokeWidth={1.6} strokeDasharray="6 4" />
        <Label x={TEXT_X} y={FOOT.y + 21} size={13} anchor="start">
          見つけた結果をまとめる：
          <tspan fontWeight={700}>AWS Security Hub</tspan>
        </Label>
        <Label x={TEXT_X} y={FOOT.y + 40} size={13} anchor="start">
          原因を深く調べる：
          <tspan fontWeight={700}>Amazon Detective</tspan>
        </Label>
      </Svg>
    </div>
  )
}
