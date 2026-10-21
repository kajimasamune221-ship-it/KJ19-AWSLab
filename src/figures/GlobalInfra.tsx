import { motion, useReducedMotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'
import { C, Label, Svg, textWidth, type FigureProps } from './kit'

/**
 * AWS のグローバルインフラ（5コマ）。
 * 0 リージョン → 1 アベイラビリティーゾーン（AZ）→ 2 AZ どうしの専用回線・1つの AZ が止まっても動き続ける
 * → 3 エッジロケーション → 4 リージョンの選び方
 *
 * 上：簡略化した世界地図（日本を中央に置く太平洋中心の地図）。リージョンは四角、エッジロケーションは丸。
 * 下：そのコマの「拡大図」。0〜2 は東京リージョンの中（データセンター → AZ → 専用回線）、
 *     3 はエッジロケーションの役目（利用者 → 近くのエッジ ← 遠いリージョン）、4 はリージョンを選ぶときの観点。
 * 縦に積んで、スマホでも横にスクロールせずに見られる幅（560）にする
 */
type Tone = 'accent' | 'info' | 'warn' | 'ok' | 'amber'

const W = 560
const H = 640

// ---------------- 地図 ----------------
const MAP = { x: 8, y: 32, w: 544, h: 220 }
const MX0 = 10
const MW = 540
const MY0 = 36
const LAT_TOP = 74
const LAT_BOTTOM = -56
const MH = 210

/** 経度・緯度 → 図の座標（経度 -20°〈アフリカの西〉から東回りに 360°。日本が中央付近に来る） */
function proj(lon: number, lat: number): [number, number] {
  const l = (((lon + 20) % 360) + 360) % 360
  const la = Math.max(LAT_BOTTOM, Math.min(LAT_TOP, lat))
  return [MX0 + (l / 360) * MW, MY0 + ((LAT_TOP - la) / (LAT_TOP - LAT_BOTTOM)) * MH]
}

function poly(points: [number, number][]) {
  return points.map(([lon, lat], i) => {
    const [x, y] = proj(lon, lat)
    return `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
  }).join('') + 'Z'
}

/** 大陸の輪郭（とても大まかな形） */
const LANDS: [number, number][][] = [
  // 北アメリカ
  [[-166, 68], [-156, 71], [-140, 70], [-128, 70], [-115, 68], [-95, 72], [-82, 73], [-80, 63], [-94, 59], [-88, 56], [-80, 52], [-78, 59], [-70, 61], [-62, 58], [-56, 52], [-60, 47], [-67, 45], [-70, 42], [-76, 38], [-76, 35], [-81, 31], [-80, 26], [-82, 28], [-85, 30], [-90, 30], [-97, 28], [-97, 22], [-92, 19], [-88, 21], [-87, 16], [-84, 11], [-79, 9], [-80, 8], [-85, 10], [-92, 14], [-100, 17], [-106, 23], [-112, 30], [-115, 32], [-118, 34], [-121, 36], [-124, 41], [-124, 47], [-128, 51], [-134, 57], [-140, 60], [-150, 60], [-154, 57], [-160, 56], [-164, 60], [-166, 64]],
  // グリーンランド
  [[-60, 74], [-40, 74], [-23, 72], [-23, 70], [-30, 68], [-40, 65], [-43, 60], [-48, 61], [-52, 65], [-54, 69], [-58, 72]],
  // 南アメリカ
  [[-80, 9], [-77, 8], [-72, 12], [-64, 10], [-60, 8], [-52, 5], [-50, 0], [-44, -2], [-35, -5], [-35, -9], [-39, -14], [-40, -21], [-44, -23], [-48, -26], [-53, -34], [-58, -36], [-62, -39], [-65, -42], [-67, -46], [-69, -50], [-68, -53], [-72, -54], [-75, -50], [-74, -44], [-73, -37], [-71, -30], [-70, -18], [-76, -14], [-81, -6], [-80, -1], [-78, 2]],
  // ユーラシア
  [[-9, 37], [-9, 43], [-2, 43.5], [-1, 46], [-4, 48], [2, 51], [5, 53], [8, 54], [9, 57], [11, 58], [11, 59], [5, 59], [5, 62], [10, 64], [14, 67], [20, 70], [28, 71], [33, 70], [40, 67], [44, 68], [54, 69], [60, 70], [70, 73], [80, 73], [100, 74], [115, 73], [130, 72], [140, 72], [150, 71], [160, 70], [170, 69], [180, 67], [180, 65], [177, 62], [170, 60], [163, 58], [162, 55], [157, 51], [156, 57], [152, 59], [143, 59], [137, 54], [141, 52], [140, 48], [135, 43], [130, 42], [129, 39], [129, 35.5], [126.5, 34.5], [126, 37.5], [125, 39.5], [122, 39], [121.5, 40.8], [118, 39], [119.5, 37], [122.5, 37], [120, 34], [122, 30], [121, 28], [119, 25], [116, 22.8], [113, 22], [110, 21], [108, 21.5], [106, 20], [107, 17], [109, 12], [105, 9], [103, 10], [101, 13], [100, 13.5], [99, 10], [100, 6], [103, 3], [104, 1.5], [101, 2.5], [98.5, 8], [98, 15], [97, 17], [94, 19], [92, 22], [89, 22], [87, 21], [85, 19.5], [80, 15], [80, 10], [77, 8], [75, 12], [73, 17], [72.5, 21], [70, 22.5], [67, 24.5], [62, 25], [57, 25.5], [59, 22.5], [56, 18], [52, 16], [45, 13], [43, 13], [39, 21], [35, 28], [34, 31], [35, 33], [36, 36], [30, 36.5], [27, 37], [26, 40], [23, 40], [23, 37.5], [21, 38], [19.5, 41], [13, 45.6], [12.3, 44.2], [14, 42], [16, 41.5], [18.5, 40.2], [16, 38], [15.6, 38.3], [16, 39.5], [15, 40.2], [12, 41.8], [10.5, 43], [9, 44.3], [7.5, 43.8], [5, 43.3], [3, 43.3], [3.2, 42], [0, 40], [-0.5, 38.5], [-2, 36.7], [-5.5, 36]],
  // アフリカ
  [[-17, 21], [-16, 24], [-13, 27.5], [-10, 30], [-9.5, 32.5], [-6, 35.8], [-2, 35.1], [3, 36.8], [10, 37.3], [11, 34], [15, 32.3], [20, 30.5], [20, 32.3], [25, 31.8], [29, 31], [32.5, 31.3], [35, 27.5], [37, 21], [38.5, 18], [42, 14], [43.3, 12.5], [45, 10.5], [51, 11.8], [51, 10], [48, 5], [44, 0], [41, -2], [39.5, -5], [40, -10], [40.5, -15], [35, -20], [35.5, -24], [33, -26], [32.5, -28.5], [30, -31], [27, -33.5], [22, -34], [18.5, -34.2], [18, -31], [15, -26], [13.5, -21], [11.8, -17], [13.5, -12], [12, -5], [9, -1], [9.5, 3.5], [8, 4.5], [5, 5.8], [1, 6], [-2, 5], [-7.5, 4.4], [-11, 6.8], [-13.5, 9.5], [-15, 11], [-17, 14.5]],
  // マダガスカル
  [[44, -25], [47, -25], [50.5, -15.5], [49.5, -12], [44, -16.5], [43.5, -22]],
  // グレートブリテン島・アイルランド島
  [[-5.7, 50.1], [1.4, 51.2], [1.7, 52.7], [0, 53.5], [-1.5, 55], [-2, 57.6], [-3, 58.6], [-5, 58.6], [-6.2, 56.5], [-5, 55], [-3.2, 54.5], [-4.5, 53.3], [-3, 51.5], [-5.2, 51.7]],
  [[-6, 52], [-6, 54], [-7.5, 55.3], [-10, 54], [-10.2, 51.6]],
  // 東南アジアの島々
  [[95.3, 5.5], [98, 4], [103.8, -1], [106, -6], [104.5, -5.9], [101, -2], [98.6, 1.8]],
  [[105.5, -6], [114.5, -7.7], [114.5, -8.7], [106, -7.4]],
  [[109, 1.8], [111, 2], [113, 3.2], [116, 6.9], [119, 5], [118, 1], [116.3, -3.8], [114, -3.5], [110.2, -1.3]],
  [[120, 18.5], [122.3, 18.5], [121.6, 14], [124, 12.5], [126, 9.5], [125.4, 6], [122, 7], [123, 10], [120, 14.5]],
  [[131, -1], [135, -3.2], [138, -1.6], [141, -2.6], [145, -4.5], [148, -8], [150, -10.4], [146, -8.1], [143, -9.2], [141, -9.1], [138, -8.3], [137.8, -5.2], [132.6, -4]],
  // 日本（本州・九州・四国をまとめた形と北海道）
  [[130.2, 31.3], [131.4, 31.4], [132, 33.9], [133.5, 33.4], [135, 33.5], [136.9, 34.3], [139, 34.7], [140, 35], [140.8, 35.7], [141, 37], [141.5, 38.3], [142, 39.6], [141.4, 41.4], [140.6, 41.2], [140, 40.4], [139.7, 39], [138.5, 37.6], [137, 37], [136, 35.7], [133, 35.5], [130.9, 34.3], [129.6, 33.3]],
  [[140, 41.6], [141, 41.8], [143.3, 42], [145.6, 43.3], [145.3, 44.3], [142, 45.4], [141.5, 43.3]],
  // オーストラリア・ニュージーランド
  [[114, -22], [113.5, -26], [115, -33.5], [117.5, -35], [123, -34], [126, -32.2], [131, -31.5], [135, -34.8], [138, -35], [140, -38], [146, -39], [150, -37.5], [151.5, -33], [153.5, -28], [153, -25], [150, -22], [146, -19], [145.5, -15], [142.5, -10.7], [141.5, -13], [141.5, -17], [139.5, -17.5], [136, -15], [136.8, -12], [132.5, -11.2], [130, -13], [127, -14.3], [125, -15.5], [122, -18], [119, -20]],
  [[172.7, -34.5], [178.5, -37.7], [176.8, -40], [174.8, -41.5], [172.5, -40.8], [174.5, -37]],
  [[173, -41], [174.3, -41.8], [171, -44.5], [169, -46.7], [166.5, -46], [168, -44]],
]
const LAND_PATH = LANDS.map(poly).join('')

/** 地図に載せるリージョン（一部）。dx・dy は名前の位置、anchor は名前の寄せ方 */
interface Region {
  name: string
  at: [number, number]
  /** 名前の位置（四角の中心からのずれ） */
  dx: number
  dy: number
  anchor: 'start' | 'middle' | 'end'
}
const REGIONS: Region[] = [
  // オレゴンの名前は四角の上に置く（左に置くと「東京」の名前と同じ高さで続いて「東京 オレゴン」と読めてしまう）
  { name: 'オレゴン', at: proj(-120.5, 45.8), dx: 0, dy: -13, anchor: 'middle' },
  { name: 'バージニア北部', at: proj(-77.5, 38.9), dx: 0, dy: 22, anchor: 'middle' },
  { name: 'サンパウロ', at: proj(-46.6, -23.5), dx: -9, dy: 5, anchor: 'end' },
  { name: 'フランクフルト', at: proj(8.7, 50.1), dx: 9, dy: 5, anchor: 'start' },
  { name: 'シンガポール', at: proj(103.8, 1.3), dx: -9, dy: 5, anchor: 'end' },
  { name: 'シドニー', at: proj(151.2, -33.9), dx: 9, dy: 5, anchor: 'start' },
]
/** 東京と大阪は近すぎるので、四角を少し離して置き、名前は右へ引き出す */
const TOKYO = { name: '東京', at: [251, 96] as [number, number], label: [292, 84] as [number, number] }
const OSAKA = { name: '大阪', at: [241, 102] as [number, number], label: [292, 120] as [number, number] }
const JAPAN_C: [number, number] = [246, 96]
const JAPAN_R = 21
/** 「拡大」の矢印の折れ目（斜めに下りて x0 で横へ、x1 で下へ） */
const ZOOM_TURN = { x0: 296, x1: 386, y: 146 }

/** エッジロケーション（主な都市の一部。位置は目安） */
const EDGE_CITIES: [number, number][] = [
  [-0.1, 51.5], [2.3, 48.9], [-6.3, 53.3], [-3.7, 40.4], [18, 59.3], [12.5, 41.9], [21, 52.2], [23.7, 38], [31.2, 30], [28, -26.2], [18.4, -33.9],
  [3.4, 6.5], [36.8, -1.3], [55.3, 25.2], [72.9, 19], [77.2, 28.6], [80.3, 13], [106.8, -6.2], [114.2, 22.3], [121.5, 25], [121, 14.6],
  [127, 37.6], [116.4, 39.9], [100.5, 13.7], [145, -37.8], [115.9, -32], [174.8, -36.8], [-122.4, 37.8], [-118.2, 34], [-112, 33.4],
  [-96.8, 32.8], [-105, 39.7], [-86.8, 36.2], [-84.4, 33.7], [-87.6, 41.9], [-80.2, 25.8], [-73.6, 45.5], [-99.1, 19.4], [-74.1, 4.7],
  [-77, -12], [-70.7, -33.4], [-58.4, -34.6],
]
/**
 * 地図に描くエッジの点。リージョンの四角と見分けられるよう、四角の近く（中心どうし 15 未満。スマホの縮尺でも点と四角の間に
 * すき間が見える距離）の点は描かない（リージョンのある都市やその近くにもエッジはあるが、図では四角で代表させる）
 */
const SQUARE_CLEARANCE = 15
const REGION_SQUARES: [number, number][] = [...REGIONS.map((r) => r.at), TOKYO.at, OSAKA.at]
const EDGES: [number, number][] = EDGE_CITIES.map(([lon, lat]) => proj(lon, lat)).filter(([x, y]) =>
  REGION_SQUARES.every(([rx, ry]) => Math.hypot(x - rx, y - ry) >= SQUARE_CLEARANCE),
)
/** 「エッジ」の文字を添える点（ヨハネスブルク。南大西洋の上に文字を置く） */
const EDGE_CALLOUT = proj(28, -26.2)

// ---------------- 下の拡大図 ----------------
const PANEL = { x: 8, y: 282, w: 544, h: H - 282 - 6 }
const TITLE_Y = PANEL.y + 26
const REGION_BOX = { x: 20, y: PANEL.y + 40, w: 520, h: PANEL.h - 52 }
const AZ_W = 170
const AZ_H = 104
const AZS = [
  { name: 'AZ-a', x: 195, y: REGION_BOX.y + 14 },
  { name: 'AZ-b', x: 36, y: REGION_BOX.y + REGION_BOX.h - AZ_H - 12 },
  { name: 'AZ-c', x: 354, y: REGION_BOX.y + REGION_BOX.h - AZ_H - 12 },
]
/** AZ を結ぶ線の両端 */
const LINKS: [number, number, number, number][] = [
  [AZS[0].x + 30, AZS[0].y + AZ_H, AZS[1].x + AZ_W - 30, AZS[1].y],
  [AZS[0].x + AZ_W - 30, AZS[0].y + AZ_H, AZS[2].x + 30, AZS[2].y],
  [AZS[1].x + AZ_W, AZS[1].y + AZ_H / 2, AZS[2].x, AZS[2].y + AZ_H / 2],
]
/** 三角形のまん中（AZ の間の説明を書く場所） */
const MID = { x: 280, y: (AZS[0].y + AZ_H + AZS[1].y) / 2 }

/** 地図の上の文字。大陸の塗りの上でも読めるよう、背景色のふちを付ける */
function MapText({ x, y, children, size = 15, weight = 700, anchor = 'start', color = C.fg }: { x: number; y: number; children: ReactNode; size?: number; weight?: number; anchor?: 'start' | 'middle' | 'end'; color?: string }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight={weight} fill={color} stroke={C.bg} strokeWidth={4} strokeLinejoin="round" paintOrder="stroke">
      {children}
    </text>
  )
}

/**
 * 地名の下地の札（背景色）。リージョンの名前は大陸の輪郭（海岸線）の上に来るので、札で輪郭を隠して字を読みやすくする。
 * 幅は kit の textWidth（広めの見積もり）。リージョンの四角の側は 3 だけあけて、四角を隠さない
 */
function NamePlate({ x, y, text, size = 15, anchor }: { x: number; y: number; text: string; size?: number; anchor: 'start' | 'middle' | 'end' }) {
  const w = textWidth(text, size, true)
  const left = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2
  return <rect x={left - 3} y={y - size * 0.95 - 2} width={w + 6} height={size * 1.2 + 4} rx={4} fill={C.bg} />
}

/** データセンターの建物（窓のある四角） */
function Building({ x, y, color, fill }: { x: number; y: number; color: string; fill: string }) {
  return (
    <g>
      <rect x={x} y={y} width={30} height={30} rx={2} fill={fill} stroke={color} strokeWidth={1.6} />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => <rect key={`${r}-${c}`} x={x + 6 + c * 11} y={y + 5 + r * 8} width={7} height={4} rx={1} fill={color} />),
      )}
    </g>
  )
}

/** 丸角の札（文字は 14 の太字）の幅：文字の幅（textWidth）＋左右 12（丸い端でも字と線のあいだが 8 ほど残る） */
const pillW = (t: string) => textWidth(t, 14, true) + 24
const REGION_PILL_W = pillW('リージョン')
/** AZ の状態の札（「× 停止」「稼働中」で同じ幅。× は実機で全角の幅のこともあるので左右 14） */
const STATUS_PILL_W = Math.max(textWidth('× 停止', 14, true), textWidth('稼働中', 14, true)) + 28

/** 丸角の札（文字つき） */
function Pill({ x, y, w, tone, children }: { x: number; y: number; w: number; tone: Tone; children: ReactNode }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={24} rx={12} fill={C[`${tone}Soft` as const]} stroke={C[tone]} strokeWidth={1.5} />
      <Label x={x + w / 2} y={y + 16.5} size={14} weight={700} color={C.fg}>
        {children}
      </Label>
    </g>
  )
}

/** コマが変わったときにふわっと出す */
function Fade({ k, delay = 0, children }: { k: number; delay?: number; children: ReactNode }) {
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: delay * k }}>
      {children}
    </motion.g>
  )
}

function WorldMap({ step, k }: { step: number; k: number }) {
  const regionsOn = step === 0 || step === 4
  const zoom = step <= 2
  const edgesOn = step === 3
  const regionColor = regionsOn ? C.accent : C.muted
  return (
    <g>
      <Label x={14} y={21} size={16} weight={700} anchor="start">
        世界の AWS インフラ（簡略化した地図）
      </Label>
      <Label x={W - 14} y={21} size={14} anchor="end" color={C.muted}>
        位置は目安・一部だけ
      </Label>
      <rect x={MAP.x} y={MAP.y} width={MAP.w} height={MAP.h} rx={10} fill={C.infoSoft} fillOpacity={0.45} stroke={C.line} strokeWidth={1} />
      <path d={LAND_PATH} fill={C.line} fillOpacity={0.3} stroke={C.line} strokeWidth={1} strokeLinejoin="round" />

      {/* エッジロケーション（コマ3） */}
      {edgesOn && (
        <Fade k={k}>
          {EDGES.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={3.6} fill={C.info} stroke={C.bg} strokeWidth={1} />
          ))}
          <line x1={EDGE_CALLOUT[0] - 4} y1={EDGE_CALLOUT[1] + 3} x2={EDGE_CALLOUT[0] - 24} y2={EDGE_CALLOUT[1] + 18} stroke={C.info} strokeWidth={1.5} />
          <MapText x={EDGE_CALLOUT[0] - 26} y={EDGE_CALLOUT[1] + 34} size={15} color={C.info} anchor="middle">
            エッジ
          </MapText>
        </Fade>
      )}

      {/* リージョン */}
      {REGIONS.map((r) => (
        <g key={r.name}>
          <rect x={r.at[0] - 4.5} y={r.at[1] - 4.5} width={9} height={9} fill={regionColor} stroke={C.bg} strokeWidth={1} />
          {/* エッジのコマでは、点と重ならないようリージョンの名前を消す（四角は残す） */}
          {!edgesOn && (
            <>
              <NamePlate x={r.at[0] + r.dx} y={r.at[1] + r.dy} text={r.name} anchor={r.anchor} />
              <MapText x={r.at[0] + r.dx} y={r.at[1] + r.dy} anchor={r.anchor} color={regionsOn ? C.fg : C.muted} weight={regionsOn ? 700 : 400}>
                {r.name}
              </MapText>
            </>
          )}
        </g>
      ))}
      {[TOKYO, OSAKA].map((r) => (
        <g key={r.name}>
          <line x1={r.at[0]} y1={r.at[1]} x2={r.label[0] - 3} y2={r.label[1] - 5} stroke={regionsOn || zoom ? C.accent : C.muted} strokeWidth={1.2} />
          <rect x={r.at[0] - 4.5} y={r.at[1] - 4.5} width={9} height={9} fill={regionsOn || (zoom && r === TOKYO) ? C.accent : C.muted} stroke={C.bg} strokeWidth={1} />
          <MapText x={r.label[0]} y={r.label[1]} color={regionsOn || (zoom && r === TOKYO) ? C.fg : C.muted} weight={regionsOn || (zoom && r === TOKYO) ? 700 : 400}>
            {r.name}
          </MapText>
        </g>
      ))}

      {/* 東京リージョンを拡大（コマ0〜2）：日本を丸で囲み、下の拡大図へ矢印。
          矢印は太平洋の上を通す（大阪の名前の下を斜めに下り、横に進んでから下へ。縦の線はシドニーの名前より右）。
          「東京リージョンを拡大」の文字は、横の線の下・縦の線の左に置く */}
      {zoom && (
        <g>
          <circle cx={JAPAN_C[0]} cy={JAPAN_C[1]} r={JAPAN_R} fill="none" stroke={C.accent} strokeWidth={2.5} strokeDasharray="5 4" />
          <path
            d={`M${JAPAN_C[0] + 15} ${JAPAN_C[1] + 15}L${ZOOM_TURN.x0} ${ZOOM_TURN.y}H${ZOOM_TURN.x1}V${PANEL.y - 4}`}
            fill="none"
            stroke={C.accent}
            strokeWidth={2.5}
            strokeDasharray="5 4"
            markerEnd="url(#arrow-accent)"
          />
          <MapText x={ZOOM_TURN.x1 - 10} y={ZOOM_TURN.y + 25} color={C.accent} size={14} anchor="end">
            東京リージョン
          </MapText>
          <MapText x={ZOOM_TURN.x1 - 10} y={ZOOM_TURN.y + 43} color={C.accent} size={14} anchor="end">
            を拡大
          </MapText>
        </g>
      )}

      {/* 凡例 */}
      <g>
        <rect x={16} y={MAP.y + MAP.h + 9} width={11} height={11} fill={regionsOn ? C.accent : C.muted} />
        <Label x={32} y={MAP.y + MAP.h + 19} size={14} anchor="start" weight={700} color={C.fg}>
          リージョン
        </Label>
        {edgesOn && (
          <Fade k={k}>
            <circle cx={130} cy={MAP.y + MAP.h + 14} r={5.5} fill={C.info} />
            <Label x={141} y={MAP.y + MAP.h + 19} size={14} anchor="start" weight={700} color={C.fg}>
              エッジロケーション
            </Label>
          </Fade>
        )}
      </g>
    </g>
  )
}

/** コマ0〜2：東京リージョンの中 */
function TokyoZoom({ step, k }: { step: number; k: number }) {
  const showAz = step >= 1
  const showLinks = step >= 2
  const down = step === 2
  return (
    <g>
      <Label x={PANEL.x + 16} y={TITLE_Y} size={17} weight={700} anchor="start">
        東京リージョン（拡大図）
      </Label>
      {showAz && (
        <Label x={PANEL.x + PANEL.w - 14} y={TITLE_Y} size={15} anchor="end" color={C.muted}>
          AZ の数はリージョンで違う（図は 3 つ）
        </Label>
      )}
      <rect
        x={REGION_BOX.x}
        y={REGION_BOX.y}
        width={REGION_BOX.w}
        height={REGION_BOX.h}
        rx={14}
        fill="none"
        stroke={step === 0 ? C.accent : C.line}
        strokeWidth={step === 0 ? 3 : 1.5}
      />
      {step === 0 && (
        <Fade k={k}>
          <Pill x={REGION_BOX.x + 12} y={REGION_BOX.y + 10} w={REGION_PILL_W} tone="accent">
            リージョン
          </Pill>
        </Fade>
      )}

      {/* AZ どうしを結ぶ太い線（コマ2） */}
      {showLinks && (
        <Fade k={k}>
          {LINKS.map(([x1, y1, x2, y2], i) => (
            <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.accent} strokeWidth={7} strokeLinecap="round" />
          ))}
        </Fade>
      )}

      {AZS.map((az, i) => {
        const cx = az.x + AZ_W / 2
        const stopped = down && i === 0
        const tone: Tone = !showAz ? 'accent' : down ? (stopped ? 'warn' : 'ok') : 'accent'
        const bColor = stopped ? C.muted : step === 0 ? C.accent : C.fg
        return (
          <g key={az.name}>
            {showAz && (
              <Fade k={k}>
                <rect
                  x={az.x}
                  y={az.y}
                  width={AZ_W}
                  height={AZ_H}
                  rx={10}
                  fill={stopped ? C.warnSoft : C[`${tone}Soft` as const]}
                  stroke={C[tone]}
                  strokeWidth={step === 1 || down ? 3 : 1.5}
                  strokeDasharray={stopped ? '6 4' : undefined}
                />
                <Label x={az.x + 14} y={az.y + 26} size={18} weight={700} anchor="start">
                  {az.name}
                </Label>
              </Fade>
            )}
            {down && (
              <Fade k={k} delay={0.2}>
                <Pill x={az.x + AZ_W - 10 - STATUS_PILL_W} y={az.y + 9} w={STATUS_PILL_W} tone={stopped ? 'warn' : 'ok'}>
                  {stopped ? '× 停止' : '稼働中'}
                </Pill>
              </Fade>
            )}
            <Building x={cx - 38} y={az.y + 40} color={bColor} fill={C.panel} />
            <Building x={cx + 8} y={az.y + 40} color={bColor} fill={C.panel} />
            {stopped && (
              <g stroke={C.warn} strokeWidth={3} strokeLinecap="round">
                <line x1={cx - 44} y1={az.y + 36} x2={cx + 44} y2={az.y + 74} />
                <line x1={cx - 44} y1={az.y + 74} x2={cx + 44} y2={az.y + 36} />
              </g>
            )}
            <Label x={cx} y={az.y + 92} size={14} weight={down ? 700 : 400} color={down ? C[stopped ? 'warn' : 'ok'] : C.muted}>
              {down ? (stopped ? '停電・災害で止まった' : '動き続ける') : 'データセンター'}
            </Label>
          </g>
        )
      })}

      {/* 三角形のまん中の説明 */}
      <motion.g key={step} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 * k, delay: 0.15 * k }}>
        {step === 0 && (
          <>
            <Label x={MID.x} y={MID.y - 4} size={16} weight={700}>
              たくさんのデータセンター
            </Label>
            <Label x={MID.x} y={MID.y + 18} size={16} weight={700}>
              の集まり
            </Label>
          </>
        )}
        {step === 1 && (
          <>
            <Label x={MID.x} y={MID.y - 4} size={16} weight={700}>
              互いに何 km も離れ、
            </Label>
            <Label x={MID.x} y={MID.y + 18} size={16} weight={700}>
              電源・冷却も別々
            </Label>
          </>
        )}
        {step === 2 && (
          <>
            <Label x={MID.x} y={MID.y - 4} size={16} weight={700} color={C.accent}>
              高速・低遅延の
            </Label>
            <Label x={MID.x} y={MID.y + 18} size={16} weight={700} color={C.accent}>
              専用回線
            </Label>
          </>
        )}
      </motion.g>
    </g>
  )
}

/** コマ3：エッジロケーションの役目 */
function EdgeRole({ k }: { k: number }) {
  const top = PANEL.y + 46
  const bh = 76
  const boxes = [
    { x: 20, w: 120, label: '利用者', size: 18, sub: '（海外など）', tone: 'amber' as Tone },
    { x: 192, w: 168, label: 'エッジロケーション', size: 16, sub: '利用者の近く', tone: 'info' as Tone },
    { x: 412, w: 128, label: '東京リージョン', size: 16, sub: '（遠い）', tone: 'accent' as Tone },
  ]
  const yReq = top + 28
  const yRes = top + 50
  return (
    <Fade k={k}>
      <Label x={PANEL.x + 16} y={TITLE_Y} size={17} weight={700} anchor="start">
        エッジロケーション：利用者の近くの配信拠点
      </Label>
      {boxes.map((b) => (
        <g key={b.label}>
          <rect x={b.x} y={top} width={b.w} height={bh} rx={10} fill={C[`${b.tone}Soft` as const]} stroke={C[b.tone]} strokeWidth={2} />
          <Label x={b.x + b.w / 2} y={top + 32} size={b.size} weight={700}>
            {b.label}
          </Label>
          <Label x={b.x + b.w / 2} y={top + 56} size={14} color={C.muted}>
            {b.sub}
          </Label>
        </g>
      ))}
      {/* 利用者 ⇄ エッジ：近い */}
      <line x1={142} y1={yReq} x2={189} y2={yReq} stroke={C.info} strokeWidth={3} markerEnd="url(#arrow-info)" />
      <line x1={190} y1={yRes} x2={143} y2={yRes} stroke={C.info} strokeWidth={3} markerEnd="url(#arrow-info)" />
      <Label x={166} y={top + bh + 24} size={15} weight={700} color={C.info}>
        近い＝速い
      </Label>
      {/* エッジ ⇄ リージョン：必要なときだけ */}
      <line x1={362} y1={yReq} x2={409} y2={yReq} stroke={C.line} strokeWidth={2} strokeDasharray="6 5" markerEnd="url(#arrow)" />
      <line x1={410} y1={yRes} x2={363} y2={yRes} stroke={C.line} strokeWidth={2} strokeDasharray="6 5" markerEnd="url(#arrow)" />
      <Label x={386} y={top + bh + 24} size={15} color={C.muted}>
        必要なときだけ
      </Label>

      {/* 使うサービス */}
      {[
        { name: 'Amazon CloudFront', text: '：画像・動画などを近くのエッジから届ける' },
        { name: 'Amazon Route 53', text: '：DNS の問い合わせに近くのエッジで答える' },
      ].map((s, i) => {
        const y = top + bh + 46 + i * 54
        return (
          <g key={s.name}>
            <rect x={20} y={y} width={520} height={44} rx={8} fill={C.panel} stroke={C.info} strokeWidth={1.5} />
            <text x={34} y={y + 27.5} fontSize={15} fill={C.fg}>
              <tspan fontWeight={700}>{s.name}</tspan>
              <tspan>{s.text}</tspan>
            </text>
          </g>
        )
      })}
      <Label x={280} y={top + bh + 190} size={15}>
        エッジは世界の多くの都市にあり、リージョンよりずっと多い
      </Label>
    </Fade>
  )
}

/** コマ4：リージョンの選び方 */
function ChooseRegion({ k }: { k: number }) {
  const items = [
    { title: '法令とデータの所在', sub: 'データは選んだリージョンに置かれる（国内に置くなら東京・大阪）' },
    { title: '利用者との近さ', sub: '利用者に近いリージョンほど速い（遅延が小さい）' },
    { title: '使えるサービス', sub: '新しいサービス・機能は、リージョンによって使えないことがある' },
    { title: '料金', sub: '同じサービスでも、リージョンによって料金が違う' },
  ]
  const top = PANEL.y + 44
  const bh = 64
  const gap = 10
  return (
    <g>
      <Fade k={k}>
        <Label x={PANEL.x + 16} y={TITLE_Y} size={17} weight={700} anchor="start">
          リージョンを選ぶときに考えること
        </Label>
      </Fade>
      {items.map((it, i) => {
        const y = top + i * (bh + gap)
        return (
          <Fade key={it.title} k={k} delay={0.12 * i}>
            <rect x={20} y={y} width={520} height={bh} rx={10} fill={C.accentSoft} stroke={C.accent} strokeWidth={1.5} />
            <circle cx={46} cy={y + bh / 2} r={15} fill={C.accent} />
            <Label x={46} y={y + bh / 2 + 5.5} size={16} weight={700} color={C.bg}>
              {i + 1}
            </Label>
            <Label x={74} y={y + 27} size={16} weight={700} anchor="start">
              {it.title}
            </Label>
            <Label x={74} y={y + 50} size={14} anchor="start">
              {it.sub}
            </Label>
          </Fade>
        )
      })}
    </g>
  )
}

export default function GlobalInfra({ step }: FigureProps) {
  const k = useReducedMotionConfig() ? 0 : 1
  const s = Math.max(0, Math.min(4, step))
  return (
    <Svg
      w={W}
      h={H}
      minWidth={0}
      title="AWS のグローバルインフラ：世界の各地にリージョンがあり、リージョンの中には互いに離れた複数のアベイラビリティーゾーン（AZ）がある。利用者の近くにはエッジロケーションがある"
    >
      <WorldMap step={s} k={k} />
      <rect x={PANEL.x} y={PANEL.y} width={PANEL.w} height={PANEL.h} rx={12} fill={C.panel} fillOpacity={0.5} stroke={C.line} strokeWidth={1} />
      {s <= 2 && <TokyoZoom step={s} k={k} />}
      {s === 3 && <EdgeRole k={k} />}
      {s === 4 && <ChooseRegion k={k} />}
    </Svg>
  )
}
