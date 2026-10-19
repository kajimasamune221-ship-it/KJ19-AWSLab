import { Svg, Label, C } from './kit'

/** まだ作っていない図の仮表示 */
export default function Placeholder({ name }: { name: string }) {
  return (
    <Svg w={600} h={120} title={`${name}（準備中）`}>
      <rect x={4} y={4} width={592} height={112} rx={10} fill={C.panel} stroke={C.line} strokeDasharray="6 5" />
      <Label x={300} y={66} size={16} color={C.muted}>
        図「{name}」は準備中です
      </Label>
    </Svg>
  )
}
