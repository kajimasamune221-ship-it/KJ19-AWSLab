import type { ReactNode } from 'react'
import { C, Label, Svg, type FigureProps } from './kit'

/**
 * WAF と Shield の守りの層（静的な図）。
 * 上から下へ 5 本の横長のバーを、守りの層として積む（上ほど外側＝利用者に近い）：
 * ① 利用者（正しい利用者と攻撃者）→ ② Amazon Route 53 → ③ Amazon CloudFront（エッジ。WAF・Shield Standard・ACM・OAC）
 * → ④ Application Load Balancer → ⑤ アプリ（プライベートサブネットの EC2）。
 * 各バーは 2 段：上の段に部品の名前と守りの道具のチップ、下の段に「ここで止めるもの・すること」。
 * ③ と ④ のあいだの矢印に、③ で止めた攻撃を × と文字で添える。いちばん下に Shield Advanced と Firewall Manager の補足。
 * スマホでも横にスクロールせずに見られる幅（560）にする
 */

const W = 560
const BAR_X = 10
const BAR_W = W - BAR_X * 2
/** バーの中の文字の左端・右端 */
const TX = BAR_X + 14
const TR = BAR_X + BAR_W - 14
/** バーのあいだをつなぐ矢印の x（左寄せ。右側に注記を書く） */
const ARROW_X = 60
/** 本文の 1 行の高さ */
const LINE = 18
/** 上の段（名前とチップ）の高さ */
const HEAD_H = 32

const CHIP_SIZE = 12.5
const CHIP_H = 22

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

// ---------------- 縦の配置 ----------------
const TOP_NOTE_Y = 20
const B1 = { y: 32, h: 72 }
const GAP1 = 30
const B2 = { y: B1.y + B1.h + GAP1, h: HEAD_H + LINE * 2 + 12 }
const GAP2 = 34
const B3 = { y: B2.y + B2.h + GAP2, h: HEAD_H + LINE * 8 + 12 }
const GAP3 = 82
const B4 = { y: B3.y + B3.h + GAP3, h: HEAD_H + LINE * 3 + 12 }
const GAP4 = 30
const B5 = { y: B4.y + B4.h + GAP4, h: HEAD_H + LINE * 3 + 12 }
const NOTE_Y = B5.y + B5.h + 16
const NOTE_H = LINE * 6 + 20
const H = NOTE_Y + NOTE_H + 8

/** 守りの道具のチップ（名前の右に並べる） */
function Chip({ x, y, text }: { x: number; y: number; text: string }) {
  const w = Math.ceil(textWidth(text, CHIP_SIZE)) + 16
  return (
    <g>
      <rect x={x} y={y} width={w} height={CHIP_H} rx={CHIP_H / 2} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.4} />
      <Label x={x + w / 2} y={y + 15.5} size={CHIP_SIZE} weight={700} color={C.fg}>
        {text}
      </Label>
    </g>
  )
}
const chipW = (text: string) => Math.ceil(textWidth(text, CHIP_SIZE)) + 16

/** 横長のバー（上の段：番号と名前とチップ／下の段：子要素） */
function Bar({ y, h, title, chips = [], children, active = false }: { y: number; h: number; title: string; chips?: string[]; children?: ReactNode; active?: boolean }) {
  let cx = TX + Math.ceil(textWidth(title, 15)) + 12
  return (
    <g>
      <rect x={BAR_X} y={y} width={BAR_W} height={h} rx={10} fill={C.panel} stroke={active ? C.accent : C.line} strokeWidth={active ? 2.2 : 1.5} />
      <Label x={TX} y={y + 22} size={15} anchor="start" weight={700}>
        {title}
      </Label>
      {chips.map((c) => {
        const x = cx
        cx += chipW(c) + 6
        return <Chip key={c} x={x} y={y + 6} text={c} />
      })}
      {children && <line x1={TX} y1={y + HEAD_H} x2={TR} y2={y + HEAD_H} stroke={C.line} strokeWidth={1} strokeDasharray="3 3" />}
      {children}
    </g>
  )
}

/** 下の段の 1 行（先頭に太字の部分を付けられる） */
function Row({ y, text, bold, indent = 0, color = C.fg }: { y: number; text: string; bold?: string; indent?: number; color?: string }) {
  return (
    <text x={TX + indent} y={y} fontSize={13} fill={color}>
      {bold && <tspan fontWeight={700}>{bold}</tspan>}
      {text}
    </text>
  )
}

/** バーのあいだの下向きの矢印（左寄せ）と、その右の注記 */
function Down({ y1, y2, note, dashed = false }: { y1: number; y2: number; note?: string; dashed?: boolean }) {
  return (
    <g>
      <line x1={ARROW_X} y1={y1 + 2} x2={ARROW_X} y2={y2 - 3} stroke={C.fg} strokeWidth={2.2} strokeDasharray={dashed ? '6 5' : undefined} markerEnd="url(#arrow)" />
      {note && (
        <Label x={ARROW_X + 14} y={(y1 + y2) / 2 + 4.5} size={12.5} anchor="start" color={C.muted}>
          {note}
        </Label>
      )}
    </g>
  )
}

/** 人の形（頭と胴）。攻撃者は「！」の印と文字を添える */
function Person({ x, y, label, attacker = false }: { x: number; y: number; label: string; attacker?: boolean }) {
  const color = attacker ? C.warn : C.fg
  return (
    <g>
      <circle cx={x} cy={y + 8} r={7} fill={C.bg} stroke={color} strokeWidth={2} />
      <path d={`M${x - 11} ${y + 36}v-8q0 -11 11 -11q11 0 11 11v8z`} fill={C.bg} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      {attacker && (
        <g>
          <circle cx={x + 11} cy={y + 2} r={8} fill={C.warn} />
          <Label x={x + 11} y={y + 6.5} size={12} weight={700} color={C.bg}>
            ！
          </Label>
        </g>
      )}
      <Label x={x + 20} y={y + 26} size={13.5} anchor="start" weight={700} color={color}>
        {label}
      </Label>
    </g>
  )
}

/** × の印（止めた攻撃） */
function Cross({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={8} fill={C.bg} stroke={C.warn} strokeWidth={2} />
      <path d={`M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`} stroke={C.warn} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  )
}

/** ③ で止めた攻撃（③ と ④ のあいだ） */
const BLOCKED = ['SYN フラッド → Shield Standard が吸収', 'SQL インジェクション → WAF が遮断', '大量のリクエスト → WAF が遮断']

export default function WafShieldLayers(_: FigureProps) {
  const body = (b: { y: number }, i: number) => b.y + HEAD_H + 16 + LINE * i
  const gap3Top = B3.y + B3.h
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        minWidth={0}
        title="WAF と Shield の守りの層：利用者 → Amazon Route 53 → Amazon CloudFront（AWS WAF・AWS Shield Standard・ACM の証明書・OAC）→ Application Load Balancer → プライベートサブネットのアプリ。外側の層で攻撃を止める"
      >
        <Label x={BAR_X} y={TOP_NOTE_Y} size={12.5} anchor="start" color={C.muted}>
          上ほど外側（利用者に近い）、下ほど内側（アプリに近い）。攻撃は外側の層で止める
        </Label>

        {/* ---------- ① 利用者 ---------- */}
        <Bar y={B1.y} h={B1.h} title="① 利用者">
          <Person x={126} y={B1.y + 14} label="正しい利用者" />
          <Person x={262} y={B1.y + 14} label="攻撃者" attacker />
          <Label x={352} y={B1.y + 32} size={13} anchor="start">
            どちらも同じ道で
          </Label>
          <Label x={352} y={B1.y + 50} size={13} anchor="start">
            アプリへ向かう
          </Label>
        </Bar>
        <Down y1={B1.y + B1.h} y2={B2.y} note="名前（ドメイン名）の問い合わせ" />

        {/* ---------- ② Route 53 ---------- */}
        <Bar y={B2.y} h={B2.h} title="② Amazon Route 53" chips={['Shield Standard']}>
          <Row y={body(B2, 0)} text="名前の問い合わせに答え、行き先（CloudFront）を教える" />
          <Row y={body(B2, 1)} text="Shield Standard が、DNS への DDoS 攻撃から守る" />
        </Bar>
        <Down y1={B2.y + B2.h} y2={B3.y} note="リクエストの本体は Route 53 を通らず、③へ直接届く" dashed />

        {/* ---------- ③ CloudFront ---------- */}
        <Bar y={B3.y} h={B3.h} title="③ Amazon CloudFront（エッジ）" chips={['WAF', 'Shield', 'ACM', 'OAC']} active>
          <Row y={body(B3, 0)} bold="・AWS WAF のウェブ ACL" text="：SQL インジェクション・XSS を止める" />
          <Row y={body(B3, 1)} indent={13} text="マネージドルール、特定の国からのアクセスの遮断、レートベースのルール" />
          <Row y={body(B3, 2)} indent={13} text="（同じ IP アドレスからの多すぎるリクエストを止める）" />
          <Row y={body(B3, 3)} bold="・AWS Shield Standard" text="：自動・追加料金なし。SYN フラッドなど、" />
          <Row y={body(B3, 4)} indent={13} text="ネットワーク層・トランスポート層の DDoS 攻撃を防ぐ" />
          <Row y={body(B3, 5)} bold="・ACM" text="（AWS Certificate Manager）の証明書で HTTPS にする" />
          <Row y={body(B3, 6)} bold="・OAC" text="（オリジンアクセスコントロール）：S3 をオリジンにするときは、" />
          <Row y={body(B3, 7)} indent={13} text="CloudFront を通してだけ読ませ、S3 を直接見せない" />
        </Bar>

        {/* ③ と ④ のあいだ：止めた攻撃 */}
        <Down y1={gap3Top} y2={B4.y} />
        <Label x={ARROW_X + 14} y={gap3Top + 17} size={12.5} anchor="start" color={C.muted}>
          ③ で止めた攻撃（先へは進まない）
        </Label>
        {BLOCKED.map((t, i) => {
          const y = gap3Top + 36 + i * LINE
          return (
            <g key={t}>
              <Cross x={ARROW_X + 24} y={y - 4.5} />
              <Label x={ARROW_X + 40} y={y} size={13} anchor="start" weight={700} color={C.warn}>
                {t}
              </Label>
            </g>
          )
        })}

        {/* ---------- ④ ALB ---------- */}
        <Bar y={B4.y} h={B4.h} title="④ Application Load Balancer" chips={['WAF', 'セキュリティグループ']}>
          <Row y={body(B4, 0)} bold="・WAF" text=" はここにも付けられる（CloudFront を通さない経路の守り）" />
          <Row y={body(B4, 1)} bold="・セキュリティグループ" text="の送信元に CloudFront 用のマネージド" />
          <Row y={body(B4, 2)} indent={13} text="プレフィックスリストを指定し、CloudFront からの通信だけを受ける" />
        </Bar>
        <Down y1={B4.y + B4.h} y2={B5.y} note="CloudFront を通ったリクエストだけが届く" />

        {/* ---------- ⑤ アプリ ---------- */}
        <Bar y={B5.y} h={B5.h} title="⑤ アプリ（プライベートサブネットの EC2）" chips={['Secrets Manager']}>
          <Row y={body(B5, 0)} text="・インターネットから直接は届かない（ALB を通してだけ）" />
          <Row y={body(B5, 1)} bold="・DB のパスワード" text="は AWS Secrets Manager に置き、" />
          <Row y={body(B5, 2)} indent={13} text="自動でローテーション（定期的に取り替え）する" />
        </Bar>

        {/* ---------- 補足：Shield Advanced・Firewall Manager ---------- */}
        <rect x={BAR_X} y={NOTE_Y} width={BAR_W} height={NOTE_H} rx={10} fill="none" stroke={C.line} strokeWidth={1.3} strokeDasharray="6 4" />
        <Label x={TX} y={NOTE_Y + 20} size={13} anchor="start" weight={700}>
          AWS Shield Advanced（有料）
        </Label>
        <Label x={TX + 13} y={NOTE_Y + 20 + LINE} size={12.5} anchor="start">
          大規模な DDoS 攻撃に、Shield Response Team（SRT）の支援と、
        </Label>
        <Label x={TX + 13} y={NOTE_Y + 20 + LINE * 2} size={12.5} anchor="start">
          攻撃で増えた利用料金の補償。CloudFront・Route 53・Global Accelerator・
        </Label>
        <Label x={TX + 13} y={NOTE_Y + 20 + LINE * 3} size={12.5} anchor="start">
          ALB・Elastic IP アドレスなどに付ける
        </Label>
        <Label x={TX} y={NOTE_Y + 20 + LINE * 4 + 4} size={13} anchor="start" weight={700}>
          AWS Firewall Manager
        </Label>
        <Label x={TX + 13} y={NOTE_Y + 20 + LINE * 5 + 4} size={12.5} anchor="start">
          WAF や Shield Advanced などの設定を、組織の複数のアカウントにまとめて配る
        </Label>
      </Svg>
    </div>
  )
}
