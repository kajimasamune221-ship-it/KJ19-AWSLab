/**
 * レッスンのアニメの steps を src/figures/specs.ts の steps に合わせる（specs のコマの説明を直したときに使う）。
 *   npx tsx scripts/sync-steps.ts          直す
 *   npx tsx scripts/sync-steps.ts --check  ずれがあれば一覧を出して終了コード 1
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FIGURE_SPECS, isFigureName } from '../src/figures/specs'
import type { Lesson } from '../src/lib/types'

const dir = join(fileURLToPath(new URL('.', import.meta.url)), '../src/data/lessons')
const check = process.argv.includes('--check')
const drift: string[] = []
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json')).sort()) {
  const path = join(dir, f)
  const lesson = JSON.parse(readFileSync(path, 'utf8')) as Lesson
  let changed = false
  lesson.blocks.forEach((b, i) => {
    if (b.type !== 'animation' || !isFigureName(b.component)) return
    const spec = FIGURE_SPECS[b.component]
    if (spec.kind !== 'animation' || JSON.stringify(b.steps) === JSON.stringify(spec.steps)) return
    drift.push(`${f} blocks[${i}] ${b.component}`)
    b.steps = [...spec.steps]
    changed = true
  })
  if (changed && !check) writeFileSync(path, JSON.stringify(lesson, null, 2) + '\n')
}
if (drift.length) console.log(`${check ? 'ずれ' : '直した'}：\n  ${drift.join('\n  ')}`)
else console.log('steps はすべて specs.ts と一致')
if (check && drift.length) process.exit(1)
