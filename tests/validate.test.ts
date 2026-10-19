/**
 * データ検証（npm run validate）。CLAUDE.md の「品質ルール」を機械的に確かめる。
 *  - ID の形式と重複、参照切れ（存在しない単元・問題・図）
 *  - single（4択で1つ）／multi（5〜6択で2〜3つ）の形、answer の範囲、問題文の「Nつ選択」と正答の数の一致
 *  - choiceNotes が全選択肢にあり、正答は「正しい」、誤答は「誤り」で始まる
 *  - 単元ごとの問題数・複数選択の数・正答位置の偏り、模試で各分野の割合どおりに出せる数
 *  - レッスンの形（小テスト5問・確認問題・用語カード・図の steps）
 *  - 日本語の表記（簡体字が混じらない・AWS 公式の表記）
 *
 * 単元を1つだけ確かめるとき：npx vitest run tests/validate.test.ts -t u05
 */
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Block, Lesson, Question, StageTest } from '../src/lib/types'
import { DOMAINS, EXAM_GUIDES, STAGES, UNITS, getUnit } from '../src/data/units'
import { FIGURE_SPECS, isFigureName } from '../src/figures/specs'
import { FIGURE_TITLES } from '../src/figures/titles'

const DATA = join(__dirname, '../src/data')
const FIG_DIR = join(__dirname, '../src/figures')

/** 単元ごとの最低の問題数（演習用。確認テスト専用の問題は数えない） */
const MIN_QUESTIONS = {
  /** CLF・SAA 共通の単元（ステージ1〜4）：CLF の問題・SAA の問題 */
  shared: { CLF: 15, SAA: 5 },
  /** SAA だけの単元（ステージ5〜8） */
  saaOnly: { SAA: 20 },
  /** 複数選択の問題 */
  multi: 2,
}
/** レッスンの最低の用語カード数・確認問題数 */
const MIN_TERMS = 6
const MIN_CHECKS = 3
/** 段階の確認テストの最低の問題数 */
const MIN_STAGE_TEST = 10

/** 読めなかった JSON（並行して書いている途中のファイルなど）。他のファイルの検査は続ける */
const parseErrors: string[] = []

function loadDir<T>(dir: string): { file: string; data: T }[] {
  if (!existsSync(join(DATA, dir))) return []
  return readdirSync(join(DATA, dir))
    .filter((f) => f.endsWith('.json'))
    .flatMap((f) => {
      try {
        return [{ file: `${dir}/${f}`, data: JSON.parse(readFileSync(join(DATA, dir, f), 'utf8')) as T }]
      } catch (e) {
        parseErrors.push(`${dir}/${f}: ${(e as Error).message}`)
        return []
      }
    })
}

const lessonFiles = loadDir<Lesson>('lessons')
const questionFiles = loadDir<Question[]>('questions')
const testFiles = loadDir<StageTest>('tests')

const lessons = lessonFiles.map((f) => f.data)
const questions = questionFiles.flatMap((f) => f.data)
const tests = testFiles.map((f) => f.data)
const questionMap = new Map(questions.map((q) => [q.id, q]))
const figureNames = new Set<string>(Object.keys(FIGURE_SPECS))
const domainIds = new Set(DOMAINS.map((d) => d.id))
const isStageTestQ = (q: Question) => q.id.startsWith('q-s')

/** 日本語では使わない簡体字（KJ17-SPI の validate と同じ一覧） */
const SIMPLIFIED = new Set([...'们这说对时间问题应该还过发现实际觉认为经济习书读听语话请让给东车门马鸟鱼长开关头买卖钱银铁错误选择确计处复杂单总结图样观边连运进远办动务师统层岁节约级线练组织细终绍续编缘罗聪职联肃脑药虽见规视览订讨训议讯记讲许论设访证评识诉试诗详诸谁调谈谢谱贝负贡财责贤败货质贩贪贫购贯贵贷费贺资赏赔赖赛赞赠趋跃轨轮软转轻较辅辆辈辉输达迁迈违迟适递逻遗邮郑释针钟钢铃铜链锁锅锻镇镜闪闭闲闷闹闻阀阅队阳阴阵阶陆陈险隐难雾韦页项顺须顾顿预领频额风飞饭饮饰饱饿馆驱驾验骑骗鲜鸡鸣鸭齐齿龙网络云库储码类环际档键权杀护盘测击员帐户亿'])

/**
 * AWS 公式の日本語表記にそろえる（左が誤り・揺れ、右が公式）。
 * 旧称を説明するとき（「旧称」「以前は」を同じ文に書く）は使ってよい
 */
const SPELLING: [RegExp, string][] = [
  [/アベイラビリティゾーン/, 'アベイラビリティーゾーン'],
  [/セキュリティーグループ/, 'セキュリティグループ'],
  [/Kinesis Data Firehose/, 'Amazon Data Firehose（旧称を説明するときは「旧称」と書く）'],
  [/AWS SSO|AWS Single Sign-On/, 'AWS IAM Identity Center（旧称を説明するときは「旧称」と書く）'],
  [/ElastiCache for Redis(?! OSS)/, 'ElastiCache (Redis OSS)（旧称を説明するときは「旧称」と書く）'],
]

function eachString(v: unknown, path: string, fn: (s: string, path: string) => void) {
  if (typeof v === 'string') fn(v, path)
  else if (Array.isArray(v)) v.forEach((x, i) => eachString(x, `${path}[${i}]`, fn))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) eachString(x, path ? `${path}.${k}` : k, fn)
}

/** 問題1つの形の検査。誤りの一覧を返す */
function questionProblems(q: Question): string[] {
  const errs: string[] = []
  const unit = getUnit(q.unit)
  if (!unit) errs.push(`unit ${q.unit} が units.ts にない`)
  const m = q.id.match(/^q-(u\d{2}|s\d)-\d{3}$/)
  if (!m) errs.push('id は q-uNN-NNN（演習）か q-sN-NNN（確認テスト）')
  else if (m[1].startsWith('u') && m[1] !== q.unit) errs.push(`id の単元 ${m[1]} と unit ${q.unit} が一致しない`)
  else if (m[1].startsWith('s') && unit && `s${unit.stage}` !== m[1]) errs.push(`確認テストの問題 ${q.id} の unit ${q.unit} がステージ ${m[1]} にない`)

  if (!Array.isArray(q.levels) || q.levels.length === 0 || q.levels.some((l) => l !== 'CLF' && l !== 'SAA')) errs.push('levels が不正')
  else if (unit && q.levels.some((l) => !unit.levels.includes(l))) errs.push(`levels ${q.levels} が単元の対象（${unit.levels}）の外`)
  if (!Array.isArray(q.domains) || q.domains.some((d) => !domainIds.has(d))) errs.push(`domains ${JSON.stringify(q.domains)} が不正`)
  // 模試の分野別の抽選のため、対象の各レベルにそのレベルの分野を1つだけ付ける
  for (const lv of q.levels ?? []) {
    const n = (q.domains ?? []).filter((d) => d.startsWith(`${lv}-`)).length
    if (n !== 1) errs.push(`${lv} の分野（${lv}-1〜4）がちょうど1つ必要（${n}個）`)
  }
  if ((q.domains ?? []).some((d) => !q.levels?.includes(d.split('-')[0] as 'CLF' | 'SAA'))) errs.push('domains に対象外のレベルの分野がある')

  if (!q.stem?.trim()) errs.push('stem が空')
  if (!q.explanation?.trim()) errs.push('explanation が空')
  if (![1, 2, 3].includes(q.difficulty)) errs.push('difficulty が不正')
  if (q.source !== 'original') errs.push('source は original')
  if (q.figure && !figureNames.has(q.figure)) errs.push(`figure ${q.figure} が specs.ts にない`)

  const n = q.choices?.length ?? 0
  if (new Set(q.choices).size !== n) errs.push('choices に重複がある')
  if (q.choices?.some((c) => !c.trim())) errs.push('空の選択肢がある')
  const answers: number[] = Array.isArray(q.answer) ? q.answer : [q.answer]
  if (q.format === 'single') {
    if (n !== 4) errs.push(`single の choices は4つ（${n}個）`)
    if (!Number.isInteger(q.answer) || (q.answer as number) < 0 || (q.answer as number) >= n) errs.push(`answer ${JSON.stringify(q.answer)} が範囲外`)
    if (/[2-3２-３二三]つ選/.test(q.stem)) errs.push('single なのに問題文に「Nつ選」がある')
  } else if (q.format === 'multi') {
    if (n < 5 || n > 6) errs.push(`multi の choices は5〜6個（${n}個）`)
    const a = q.answer
    if (!Array.isArray(a) || a.length < 2 || a.length > 3 || a.some((x) => !Number.isInteger(x) || x < 0 || x >= n)) errs.push(`multi の answer ${JSON.stringify(a)} は 2〜3 個の番号の配列`)
    else {
      if (a.some((x, i) => i > 0 && x <= a[i - 1])) errs.push('multi の answer は昇順・重複なし')
      const word = ['', '', '2', '3'][a.length]
      if (!new RegExp(`${word}つ選`).test(q.stem)) errs.push(`問題文に「${word}つ選択」など正答の数（${a.length}）を書く`)
    }
  } else errs.push(`format ${q.format} が不正`)

  if (q.choiceNotes?.length !== n || q.choiceNotes.some((x) => !x?.trim())) errs.push('choiceNotes が全選択肢にない')
  else
    q.choiceNotes.forEach((note, i) => {
      const ok = answers.includes(i)
      if (ok && !note.startsWith('正しい')) errs.push(`choiceNotes[${i}] は正答なのに「正しい」で始まらない`)
      if (!ok && !note.startsWith('誤り')) errs.push(`choiceNotes[${i}] は誤答なのに「誤り」で始まらない`)
    })
  return errs
}

/** レッスン1つの形の検査 */
function lessonProblems(l: Lesson): string[] {
  const errs: string[] = []
  const unit = getUnit(l.id)
  if (!unit) return [`id ${l.id} が units.ts の単元にない`]
  if (l.title !== unit.title) errs.push(`title「${l.title}」が units.ts の「${unit.title}」と一致しない`)
  if (JSON.stringify(l.levels) !== JSON.stringify(unit.levels)) errs.push(`levels が units.ts と一致しない`)
  const own = (id: string) => {
    const q = questionMap.get(id)
    return !!q && q.unit === l.id && !isStageTestQ(q)
  }
  if (l.quizIds?.length !== 5) errs.push(`小テストが5問でない（${l.quizIds?.length}問）`)
  for (const id of l.quizIds ?? []) if (!own(id)) errs.push(`quizIds の ${id} がこの単元の演習問題にない`)
  if (new Set(l.quizIds).size !== l.quizIds.length) errs.push('quizIds が重複')
  let checks = 0
  let terms = 0
  const termNames = new Set<string>()
  l.blocks.forEach((b: Block, i) => {
    if (b.type === 'check') {
      checks++
      if (!own(b.questionId)) errs.push(`blocks[${i}] の ${b.questionId} がこの単元の演習問題にない`)
    }
    if (b.type === 'term') {
      terms++
      if (!b.term.trim() || !b.desc.trim()) errs.push(`blocks[${i}] の用語カードが空`)
      if (termNames.has(b.term)) errs.push(`blocks[${i}] の用語「${b.term}」が同じレッスンで重複`)
      termNames.add(b.term)
    }
    if ((b.type === 'figure' || b.type === 'animation') && !figureNames.has(b.component)) errs.push(`blocks[${i}] の ${b.component} が specs.ts にない`)
    if ((b.type === 'figure' || b.type === 'animation') && isFigureName(b.component)) {
      const spec = FIGURE_SPECS[b.component]
      if (spec.kind === 'animation') {
        if (b.type !== 'animation') errs.push(`blocks[${i}] の ${b.component} はアニメなので type: animation にする`)
        else if (JSON.stringify(b.steps) !== JSON.stringify(spec.steps)) errs.push(`blocks[${i}] の ${b.component} の steps が specs.ts と一致しない`)
      } else if (b.type === 'animation') errs.push(`blocks[${i}] の ${b.component} はツール／静的な図なので type: figure にする`)
    }
    if (b.type === 'text' && !b.md.trim()) errs.push(`blocks[${i}] の本文が空`)
  })
  if (checks < MIN_CHECKS) errs.push(`確認問題（check）が${MIN_CHECKS}つ未満（${checks}）`)
  if (terms < MIN_TERMS) errs.push(`用語カードが${MIN_TERMS}つ未満（${terms}）`)
  return errs
}

/** 単元の演習問題の数・形式のバランス */
function unitBalanceProblems(unitId: string): string[] {
  const unit = getUnit(unitId)!
  const qs = questions.filter((q) => q.unit === unitId && !isStageTestQ(q))
  const errs: string[] = []
  const mins: Partial<Record<'CLF' | 'SAA', number>> = unit.levels.includes('CLF') ? MIN_QUESTIONS.shared : MIN_QUESTIONS.saaOnly
  for (const [lv, min] of Object.entries(mins)) {
    const n = qs.filter((q) => q.levels.includes(lv as 'CLF' | 'SAA')).length
    if (n < (min ?? 0)) errs.push(`${lv} の問題が ${n}問（${min}問以上）`)
  }
  const multi = qs.filter((q) => q.format === 'multi').length
  if (multi < MIN_QUESTIONS.multi) errs.push(`複数選択の問題が ${multi}問（${MIN_QUESTIONS.multi}問以上）`)
  // 正答位置（A〜D）の偏り：1つの位置に 4 割を超えて集まらない、どの位置も 1 割以上
  const single = qs.filter((q) => q.format === 'single')
  if (single.length >= 12) {
    const counts = [0, 0, 0, 0]
    for (const q of single) counts[q.answer as number]++
    counts.forEach((c, i) => {
      const r = c / single.length
      if (r < 0.1 || r > 0.4) errs.push(`正答位置 ${'ABCD'[i]} が ${c}/${single.length}`)
    })
  }
  // 難易度は 1〜3 を混ぜる
  for (const d of [1, 2, 3]) if (qs.length >= 12 && !qs.some((q) => q.difficulty === d)) errs.push(`難易度 ${d} の問題がない`)
  return errs
}

describe('JSON', () => {
  it('src/data の JSON がすべて読める', () => {
    expect(parseErrors).toEqual([])
  })
})

describe('ID', () => {
  it('問題IDが重複しない', () => {
    const seen = new Set<string>()
    const dup = questions.map((q) => q.id).filter((id) => (seen.has(id) ? true : (seen.add(id), false)))
    expect(dup).toEqual([])
  })
  it('ファイル名と中身が一致する（lessons/uNN.json・questions/uNN.json・questions/sN.json・tests/sN.json）', () => {
    const bad: string[] = []
    for (const f of lessonFiles) if (f.file !== `lessons/${f.data.id}.json`) bad.push(f.file)
    for (const f of questionFiles) {
      const m = f.file.match(/^questions\/(u\d{2}|s\d)\.json$/)
      if (!m || !Array.isArray(f.data)) bad.push(f.file)
      else for (const q of f.data) if (!q.id.startsWith(`q-${m[1]}-`)) bad.push(`${f.file}: ${q.id}`)
    }
    for (const f of testFiles) if (f.file !== `tests/s${f.data.stage}.json` || f.data.id !== `s${f.data.stage}-test`) bad.push(f.file)
    expect(bad).toEqual([])
  })
})

describe('単元の定義（units.ts）', () => {
  it('id・ステージ・前提の単元・分野が正しい', () => {
    const bad: string[] = []
    const ids = UNITS.map((u) => u.id)
    if (new Set(ids).size !== ids.length) bad.push('id が重複')
    UNITS.forEach((u, i) => {
      if (u.id !== `u${String(i + 1).padStart(2, '0')}`) bad.push(`${u.id} は u${String(i + 1).padStart(2, '0')} にする（並び順の番号）`)
      if (!STAGES.some((s) => s.no === u.stage)) bad.push(`${u.id} の stage ${u.stage} がない`)
      for (const p of u.prerequisites) if (!ids.slice(0, i).includes(p)) bad.push(`${u.id} の前提 ${p} は先に並ぶ単元にする`)
      for (const d of u.domains) if (!domainIds.has(d)) bad.push(`${u.id} の分野 ${d} がない`)
      if (i > 0 && u.stage < UNITS[i - 1].stage) bad.push(`${u.id} のステージが前の単元より小さい`)
    })
    for (const lv of ['CLF', 'SAA'] as const) {
      const sum = DOMAINS.filter((d) => d.level === lv).reduce((s, d) => s + d.weight, 0)
      if (sum !== 100) bad.push(`${lv} の分野の割合の合計が ${sum}%`)
    }
    expect(bad).toEqual([])
  })
})

describe('問題', () => {
  if (!questions.length) it.todo('問題がまだない')
  for (const q of questions) {
    it(`${q.unit} ${q.id}`, () => {
      expect(questionProblems(q)).toEqual([])
    })
  }
})

describe('図', () => {
  it('specs.ts の全部の図に日本語の名前がある（titles.ts）', () => {
    expect(Object.keys(FIGURE_SPECS).filter((n) => !FIGURE_TITLES[n])).toEqual([])
  })
  it('データが参照する図はすべて src/figures/<名前>.tsx に実装されている', () => {
    const used = new Set<string>()
    for (const l of lessons) for (const b of l.blocks) if (b.type === 'figure' || b.type === 'animation') used.add(b.component)
    for (const q of questions) if (q.figure) used.add(q.figure)
    const missing = [...used].filter((n) => !existsSync(join(FIG_DIR, `${n}.tsx`)))
    expect(missing).toEqual([])
  })
})

describe('レッスン', () => {
  if (!lessons.length) it.todo('レッスンがまだない')
  for (const l of lessons) {
    it(`${l.id} レッスン`, () => {
      expect(lessonProblems(l)).toEqual([])
    })
  }
})

describe('単元の問題数とバランス', () => {
  if (!questionFiles.some((f) => f.file.startsWith('questions/u'))) it.todo('問題がまだない')
  for (const u of UNITS) {
    // 問題ファイルがまだ無い単元は「すべての単元」でまとめて報告する
    if (!questionFiles.some((f) => f.file === `questions/${u.id}.json`)) continue
    it(`${u.id} 問題数とバランス`, () => {
      expect(unitBalanceProblems(u.id)).toEqual([])
    })
  }
})

describe('確認テスト', () => {
  if (!tests.length) it.todo('確認テストがまだない')
  for (const t of tests) {
    it(`s${t.stage} 確認テスト`, () => {
      const errs: string[] = []
      if (!STAGES.some((s) => s.no === t.stage)) errs.push(`stage ${t.stage} がない`)
      if (t.questionIds.length < MIN_STAGE_TEST) errs.push(`${t.questionIds.length}問（${MIN_STAGE_TEST}問以上）`)
      if (new Set(t.questionIds).size !== t.questionIds.length) errs.push('questionIds が重複')
      for (const id of t.questionIds) {
        const q = questionMap.get(id)
        if (!q) errs.push(`${id} が存在しない`)
        else if (!id.startsWith(`q-s${t.stage}-`)) errs.push(`${id} は確認テスト専用の問題（q-s${t.stage}-NNN）にする`)
      }
      const own = questions.filter((q) => q.id.startsWith(`q-s${t.stage}-`)).map((q) => q.id)
      const unused = own.filter((id) => !t.questionIds.includes(id))
      if (unused.length) errs.push(`使われていない確認テストの問題：${unused.join(', ')}`)
      expect(errs).toEqual([])
    })
  }
})

describe('すべての単元', () => {
  it('全単元にレッスンと問題がある', () => {
    const missing = UNITS.filter((u) => !lessons.some((l) => l.id === u.id) || !questions.some((q) => q.unit === u.id && !isStageTestQ(q))).map((u) => u.id)
    expect(missing).toEqual([])
  })
  it('全ステージに確認テストがある', () => {
    expect(STAGES.filter((s) => !tests.some((t) => t.stage === s.no)).map((s) => s.no)).toEqual([])
  })
  it('模試を分野の割合どおりに出せる（各分野の問題が 65問×割合 以上）', () => {
    const bad: string[] = []
    for (const d of DOMAINS) {
      const need = Math.ceil((EXAM_GUIDES[d.level].count * d.weight) / 100)
      const n = questions.filter((q) => q.levels.includes(d.level) && q.domains.includes(d.id)).length
      if (n < need) bad.push(`${d.id} ${d.title}: ${n}問（${need}問以上）`)
    }
    expect(bad).toEqual([])
  })
  it('正答位置（A〜D）がレベル全体で偏らない（各位置 18%〜32%）', () => {
    const bad: string[] = []
    for (const lv of ['CLF', 'SAA'] as const) {
      const single = questions.filter((q) => q.format === 'single' && q.levels.includes(lv))
      if (single.length < 40) continue
      const counts = [0, 0, 0, 0]
      for (const q of single) counts[q.answer as number]++
      counts.forEach((c, i) => {
        const r = c / single.length
        if (r < 0.18 || r > 0.32) bad.push(`${lv} ${'ABCD'[i]}: ${c}/${single.length}`)
      })
    }
    expect(bad).toEqual([])
  })
})

describe('表記', () => {
  it('中国語の字形（簡体字）が混じっていない', () => {
    const bad: string[] = []
    for (const f of [...lessonFiles, ...questionFiles, ...testFiles])
      eachString(f.data, '', (s, path) => {
        const hit = [...new Set([...s].filter((ch) => SIMPLIFIED.has(ch)))]
        if (hit.length) bad.push(`${f.file} ${path}: ${hit.join('')}`)
      })
    expect(bad).toEqual([])
  })
  it('AWS 公式の日本語表記・現在のサービス名を使う', () => {
    const bad: string[] = []
    for (const f of [...lessonFiles, ...questionFiles, ...testFiles])
      eachString(f.data, '', (s, path) => {
        for (const [re, right] of SPELLING) {
          // 旧称の説明（同じ文に「旧称」「以前は」「改称」がある）は許す
          const sentences = s.split(/(?<=[。\n])/)
          if (sentences.some((x) => re.test(x) && !/旧称|以前は|改称|名称変更/.test(x))) bad.push(`${f.file} ${path}: ${re.source} → ${right}`)
        }
      })
    expect(bad).toEqual([])
  })
})
