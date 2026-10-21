// 本文の表の点検（実機に近い字幅で）
//
//   npm run tablecheck            … 全レッスン（u01〜）の表を、幅 375・768・1440 で調べる
//   npm run tablecheck -- u02     … 単元を指定
//
// 字幅：Noto Sans JP（scripts/lib/realfont.mjs）。アプリの中を移動して「フォントが最初からある」状態で表を描かせる。
// 調べること
//   詰まりすぎ：2 行以上に折り返していて、1 行に入る文字数が 4.5 文字未満のマス（「移／行を／決め／る前」のような折り返し）
//   はみ出し：表が枠より広く、横スクロールになる
// 表の描き方の決まり（列ごとの最小幅、入らない表は行ごとのカード）は src/components/Markdown.tsx。指摘があれば終了コード 1
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { UNITS } from '../src/data/units.ts'
import { launchBrowser, realFontCss, routeRealFont, startDevServer } from './lib/realfont.mjs'

const ROOT = new URL('../', import.meta.url).pathname
const OUT = join(ROOT, 'test-results', 'tablecheck') + '/'
mkdirSync(OUT, { recursive: true })
const units = process.argv.slice(2).length ? process.argv.slice(2) : UNITS.map((u) => u.id)
const { css, files } = realFontCss()
const { server, url } = await startDevServer()
const browser = await launchBrowser()
const report = {}
let total = 0
const go = (page, path) =>
  page.evaluate((p) => {
    history.pushState(null, '', p)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, path)
try {
  for (const w of [375, 768, 1440]) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' })
    await routeRealFont(page, files)
    await page.goto(`${url}/`, { waitUntil: 'networkidle' })
    await page.addStyleTag({ content: css })
    await page.waitForTimeout(300)
    for (const u of units) {
      await go(page, '/glossary')
      await page.waitForTimeout(300)
      await go(page, `/lesson/${u}`)
      await page.waitForTimeout(600)
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(200)
      const issues = await page.evaluate(() => {
        const out = []
        document.querySelectorAll('main table').forEach((t, ti) => {
          const head = [...t.querySelectorAll('th')].map((x) => x.textContent.trim()).join('｜').slice(0, 40)
          const wrap = t.parentElement
          if (wrap && wrap.scrollWidth > wrap.clientWidth + 1) out.push(`表 ${ti + 1}（${head}）：はみ出し ${wrap.scrollWidth}px／枠 ${wrap.clientWidth}px`)
          t.querySelectorAll('th, td').forEach((c) => {
            const cs = getComputedStyle(c)
            const fs = parseFloat(cs.fontSize)
            const cw = c.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
            const r = document.createRange()
            r.selectNodeContents(c)
            const tops = [...r.getClientRects()].filter((x) => x.width > 0).map((x) => x.top).sort((a, b) => a - b)
            let lines = tops.length ? 1 : 0
            for (let i = 1; i < tops.length; i++) if (tops[i] - tops[i - 1] > fs * 0.6) lines++
            if (lines >= 2 && cw / fs < 4.5) out.push(`表 ${ti + 1}（${head}）：「${c.textContent.trim().slice(0, 20)}」が ${lines} 行（1 行 ${(cw / fs).toFixed(1)} 文字分）`)
          })
        })
        return out
      })
      if (issues.length) {
        report[`${u}@${w}`] = issues
        total += issues.length
        console.log(`${u} ${w}px：\n  ${issues.join('\n  ')}`)
      }
    }
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 1))
console.log(`表の点検：${units.length} 単元 × 3 つの幅で ${total} 件（${OUT}report.json）`)
process.exit(total ? 1 : 0)
