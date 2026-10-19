/**
 * 新しい版を出したときの更新の扱い。
 *  - 新しい版が届いても、その場では読み込み直さない（帯を出す）。次に画面を移ったときに切り替わる
 *  - 演習・長文の画面にいる間（結果を見ている間を含む）は、その画面を離れるまで待つ
 *
 * dist を自前の小さなサーバーで配信し、sw.js の末尾に版の番号を足して「新しい版」を作る
 * （context.route では registration.update() の通信を差し替えられないため）。
 */
import { createServer, type Server } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Page } from '@playwright/test'
import { choiceButtons, expect, test, waitForServiceWorker } from './fixtures'

const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
}

let server: Server
let origin = ''
let version = 1

test.skip(!!process.env.E2E_BASE_URL, '公開中のサイトでは版を差し替えられないので、手元の配信だけで確かめる')

test.beforeAll(async () => {
  server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname)
    let file = join(DIST, path)
    try {
      if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
    } catch {
      if (path.startsWith('/assets/')) {
        res.writeHead(404).end()
        return
      }
      file = join(DIST, 'index.html') // SPA のフォールバック
    }
    let body = await readFile(file)
    if (path === '/sw.js') body = Buffer.concat([body, Buffer.from(`\n// v${version}\n`)])
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' })
    res.end(body)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const addr = server.address()
  origin = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`
})

test.afterAll(async () => {
  await new Promise((resolve) => server.close(resolve))
})

/** 新しい版を出して、更新の確認を起こす */
async function bump(page: Page) {
  version++
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r?.update()))
}

const banner = (page: Page) => page.getByRole('status').filter({ hasText: '新しい版があります' })
/** 読み込み直されたかを見分ける目印 */
const mark = (page: Page) => page.evaluate(() => ((window as unknown as { __marker: number }).__marker = 1))
/** 読み込み直しの最中（実行環境が入れ替わる瞬間）に調べたときは null を返し、expect.poll にもう一度調べさせる */
const marked = (page: Page) => page.evaluate(() => (window as unknown as { __marker?: number }).__marker === 1).catch(() => null)

/** 出題画面の問題を最後まで解く（選択肢は1つ目を選ぶ） */
async function answerAll(page: Page) {
  for (;;) {
    await choiceButtons(page).first().click()
    const next = page.getByRole('button', { name: /^(次の問題へ|結果を見る)$/ })
    const label = await next.textContent()
    await next.click()
    if (label?.includes('結果を見る')) return
  }
}

test('レッスンを読んでいる途中に新しい版が届いても読み込み直さず、次の画面に移ったときに切り替わる', async ({ page }) => {
  test.slow()
  await page.goto(`${origin}/lesson/c16-s1`)
  await waitForServiceWorker(page)
  await mark(page)
  await bump(page)
  await expect(banner(page)).toBeVisible()
  await page.waitForTimeout(1500)
  expect(await marked(page), 'レッスンの途中で読み込み直さない').toBe(true)

  await page.locator('nav a[href="/chapters"]').last().click()
  await expect(page).toHaveURL(/\/chapters$/)
  await expect.poll(() => marked(page), { message: '画面を移ると新しい版に切り替わる' }).toBe(false)
  await expect(page.getByRole('heading', { level: 1, name: '章一覧' })).toBeVisible()
  await expect(banner(page)).toHaveCount(0)
})

test('小テストの途中に新しい版が届いても、解き終えて結果を見ている間は読み込み直さず、画面を離れたときに切り替わる', async ({ page }) => {
  test.slow()
  await page.goto(`${origin}/quiz/lesson/c16-s1`)
  await waitForServiceWorker(page)
  await mark(page)
  await choiceButtons(page).first().click()
  await bump(page)
  await expect(banner(page)).toBeVisible()
  await page.getByRole('button', { name: /^(次の問題へ|結果を見る)$/ }).click()
  await answerAll(page)

  await expect(page.getByText(/正答率/)).toBeVisible()
  await page.waitForTimeout(1500)
  expect(await marked(page), '結果を見ている間は読み込み直さない').toBe(true)
  await expect(page.getByText(/正答率/)).toBeVisible()

  await page.getByRole('link', { name: 'レッスンに戻る' }).click()
  await expect(page).toHaveURL(/\/lesson\/c16-s1$/)
  await expect.poll(() => marked(page), { message: '画面を離れると新しい版に切り替わる' }).toBe(false)
  await expect(banner(page)).toHaveCount(0)
})

test('長文演習を解き終えても、解説と得点が消えない（読み込み直しは画面を離れたとき）', async ({ page }) => {
  test.slow()
  await page.goto(`${origin}/longform/c25-l2`)
  await waitForServiceWorker(page)
  await mark(page)
  await expect(choiceButtons(page).first()).toBeVisible()
  await bump(page)
  await expect(banner(page)).toBeVisible()
  // すべての設問に答える（まだ答えていない設問の最初の選択肢を押していく。答えた設問の選択肢は押せなくなる）
  const open = page.locator('main li > button:enabled')
  for (let i = 0; i < 10 && (await open.count()) > 0; i++) await open.first().click()
  await expect(page.getByText(/問正解/)).toBeVisible()
  await page.waitForTimeout(1500)
  expect(await marked(page), '解き終えた直後に読み込み直さない').toBe(true)
  await expect(page.getByText(/問正解/)).toBeVisible()

  await page.getByRole('link', { name: '長文演習', exact: true }).first().click()
  await expect.poll(() => marked(page), { message: '画面を離れると新しい版に切り替わる' }).toBe(false)
})
