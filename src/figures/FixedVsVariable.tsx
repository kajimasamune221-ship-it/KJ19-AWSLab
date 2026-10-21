import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * 固定費と変動費（静的な図）。
 * 上段＝オンプレミス：1 月に設備投資（CapEx。斜線）でまとめて払い、2 月以降は保守・電力などの運用費（OpEx。無地）が毎月ほぼ同じ。
 * 下段＝クラウド：斜線は無く、使った分だけの運用費が利用量に合わせて月ごとに変わる。
 * 2 段は同じ縦の目盛り。金額の数字は書かず、縦軸は「多い／少ない」だけ。2 段の合計の大小は示さない。
 * スマホでも横にスクロールせずに見られる幅（560）
 */

const W = 560
/**
 * 縦軸の x と、棒の左端・間隔・太さ（12 本が 1 段に収まる）。
 * 縦軸の左の「少ない」（13px で 3 文字＝39）が段の枠（x=4）から 8 以上離れるよう、軸を右に寄せる
 */
const AX = 58
const BAR_X0 = 66
const PITCH = 39.5
const BAR_W = 26
/** グラフの高さ（2 段とも同じ目盛り） */
const PH = 150

/**
 * 凡例は 2 行（1 行に並べると、実機の字幅で 1 つ目の文字が 2 つ目の見本の四角にかかるため）。
 * 1 行目＝斜線（設備投資）、2 行目＝無地（運用費）
 */
const LEGEND_Y = 22
const LEGEND_Y2 = LEGEND_Y + 22
/** 上段（オンプレミス） */
const A_Y = LEGEND_Y2 + 14
const A_HEAD = A_Y + 24
const A_TOP = A_Y + 48
const A_BOT = A_TOP + PH
/** 下段（クラウド） */
const B_Y = A_BOT + 44
const B_HEAD = B_Y + 24
const B_TOP = B_Y + 48
const B_BOT = B_TOP + PH
/** 段の枠の高さ（見出し → グラフ → 月の目盛り） */
const BAND_H = 48 + PH + 30
/** 図の下のまとめ */
const SUMMARY_Y = B_Y + BAND_H + 26
const H = SUMMARY_Y + 12

/** 月ごとの棒の中心 x（0 始まり） */
const cx = (m: number) => BAR_X0 + PITCH * m + PITCH / 2

/** オンプレミス：毎月の運用費の高さ（0〜1）と、1 月の設備投資を含めた高さ */
const ONPREM_OPEX = 0.22
const ONPREM_JAN = 0.95
/** クラウド：利用量に合わせた月ごとの高さ（0〜1）。3 月・12 月が繁忙期、8 月が閑散期 */
const CLOUD = [0.34, 0.3, 0.72, 0.42, 0.38, 0.33, 0.4, 0.2, 0.36, 0.44, 0.5, 0.78]

/** 棒（無地＝運用費） */
function OpexBar({ m, top, bottom, v }: { m: number; top: number; bottom: number; v: number }) {
  const h = (bottom - top) * v
  return <rect x={cx(m) - BAR_W / 2} y={bottom - h} width={BAR_W} height={h} fill={C.infoSoft} stroke={C.info} strokeWidth={1.5} />
}

/** 軸（縦軸は「多い／少ない」の文字だけ。横軸は 1〜12 の数字と、端に「月」） */
function Axes({ top, bottom }: { top: number; bottom: number }) {
  return (
    <g>
      <line x1={AX} y1={bottom} x2={AX} y2={top - 6} stroke={C.line} strokeWidth={1.8} markerEnd="url(#arrow)" />
      <line x1={AX} y1={bottom} x2={W - 6} y2={bottom} stroke={C.line} strokeWidth={1.8} />
      <Label x={AX - 6} y={top + 6} size={13} anchor="end" color={C.muted}>
        多い
      </Label>
      <Label x={AX - 6} y={bottom - 2} size={13} anchor="end" color={C.muted}>
        少ない
      </Label>
      {CLOUD.map((_, m) => (
        <Label key={m} x={cx(m)} y={bottom + 18} size={13} color={C.muted}>
          {m + 1}
        </Label>
      ))}
      <Label x={W - 8} y={bottom + 18} size={13} anchor="end" color={C.muted}>
        月
      </Label>
    </g>
  )
}

/** 段の見出しとタグ（幅は kit の textWidth の見積もり。見出しとタグのあいだは 12） */
function Head({ y, title, tag }: { y: number; title: string; tag: string }) {
  const titleW = textWidth(title, 17, true)
  const tagW = Math.ceil(textWidth(tag, 13, true)) + 18
  return (
    <g>
      <Label x={16} y={y} size={17} anchor="start" weight={700}>
        {title}
      </Label>
      <rect x={16 + titleW + 12} y={y - 16} width={tagW} height={22} rx={11} fill={C.panel} stroke={C.line} strokeWidth={1.3} />
      <Label x={16 + titleW + 12 + tagW / 2} y={y - 0.5} size={13} weight={700}>
        {tag}
      </Label>
    </g>
  )
}

export default function FixedVsVariable(_: FigureProps) {
  /** 1 月の棒：下が運用費（無地）、上が設備投資（斜線） */
  const janOpexTop = A_BOT - PH * ONPREM_OPEX
  const janCapexTop = A_BOT - PH * ONPREM_JAN
  return (
    // 横にスクロールしない大きさなので、kit の「横にスクロールできます」の案内は隠す
    <div className="[&_p]:hidden">
      <Svg
        w={W}
        h={H}
        title="オンプレミスは 1 月にサーバーの購入（設備投資）をまとめて払い、2 月以降は保守・電力などが毎月ほぼ同じ固定費。クラウドは使った分だけの変動費で、利用量に合わせて月ごとに変わることを比べる 2 段の棒グラフ"
        minWidth={0}
      >
        <defs>
          {/* 斜線の模様＝設備投資（CapEx） */}
          <pattern id="fv-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill={C.amberSoft} />
            <line x1="0" y1="0" x2="0" y2="7" stroke={C.amber} strokeWidth="2.2" />
          </pattern>
        </defs>

        {/* 凡例（2 行） */}
        <g>
          <rect x={16} y={LEGEND_Y - 13} width={24} height={16} fill="url(#fv-hatch)" stroke={C.amber} strokeWidth={1.3} />
          <Label x={48} y={LEGEND_Y} size={13} anchor="start">
            斜線＝設備投資（CapEx：先にまとめて買う）
          </Label>
          <rect x={16} y={LEGEND_Y2 - 13} width={24} height={16} fill={C.infoSoft} stroke={C.info} strokeWidth={1.3} />
          <Label x={48} y={LEGEND_Y2} size={13} anchor="start">
            無地＝運用費（OpEx：毎月の支払い）
          </Label>
        </g>

        {/* ---------- 上段：オンプレミス ---------- */}
        <rect x={4} y={A_Y} width={W - 8} height={BAND_H} rx={12} fill="none" stroke={C.line} strokeWidth={1.5} />
        <Head y={A_HEAD} title="オンプレミス" tag="固定費：使っても使わなくても払う" />
        <Axes top={A_TOP} bottom={A_BOT} />
        {/* 1 月：下が運用費、上が設備投資（斜線） */}
        <OpexBar m={0} top={A_TOP} bottom={A_BOT} v={ONPREM_OPEX} />
        <rect x={cx(0) - BAR_W / 2} y={janCapexTop} width={BAR_W} height={janOpexTop - janCapexTop} fill="url(#fv-hatch)" stroke={C.amber} strokeWidth={1.5} />
        {/* 2 月以降：同じ高さの運用費 */}
        {CLOUD.map((_, m) => m > 0 && <OpexBar key={m} m={m} top={A_TOP} bottom={A_BOT} v={ONPREM_OPEX} />)}
        {/* 説明の文字 */}
        <line x1={cx(0) + BAR_W / 2 + 2} y1={(janCapexTop + janOpexTop) / 2} x2={cx(0) + BAR_W / 2 + 14} y2={(janCapexTop + janOpexTop) / 2} stroke={C.amber} strokeWidth={1.5} />
        <Label x={cx(0) + BAR_W / 2 + 18} y={(janCapexTop + janOpexTop) / 2 - 4} size={13.5} anchor="start" weight={700} color={C.amber}>
          サーバーの購入＝設備投資（CapEx）
        </Label>
        <Label x={cx(0) + BAR_W / 2 + 18} y={(janCapexTop + janOpexTop) / 2 + 14} size={13} anchor="start" color={C.muted}>
          1 月に先にまとめて払う
        </Label>
        <Label x={W - 14} y={janOpexTop - 10} size={13} anchor="end" weight={700} color={C.info}>
          保守・電力など：毎月ほぼ同じ
        </Label>

        {/* ---------- 下段：クラウド ---------- */}
        <rect x={4} y={B_Y} width={W - 8} height={BAND_H} rx={12} fill="none" stroke={C.line} strokeWidth={1.5} />
        <Head y={B_HEAD} title="クラウド" tag="変動費：使った分だけ払う" />
        <Axes top={B_TOP} bottom={B_BOT} />
        {CLOUD.map((v, m) => (
          <OpexBar key={m} m={m} top={B_TOP} bottom={B_BOT} v={v} />
        ))}
        {/* 繁忙期・閑散期 */}
        {[2, 11].map((m) => (
          <Label key={m} x={cx(m)} y={B_BOT - PH * CLOUD[m] - 8} size={13} weight={700} color={C.info}>
            繁忙期
          </Label>
        ))}
        <Label x={cx(7)} y={B_BOT - PH * CLOUD[7] - 8} size={13} weight={700} color={C.info}>
          閑散期
        </Label>
        <Label x={cx(5)} y={B_TOP + 14} size={13} weight={700} color={C.info}>
          利用量に合わせて月ごとに変わる
        </Label>

        {/* まとめ */}
        <Label x={W / 2} y={SUMMARY_Y} size={13.5} weight={700}>
          クラウドでは、先にまとめて払う設備投資が、使った分だけ払う変動費に変わる
        </Label>
      </Svg>
    </div>
  )
}
