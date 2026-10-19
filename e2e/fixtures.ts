import { test as base, expect, type BrowserContext, type Locator, type Page } from '@playwright/test'

export { expect }

/** 共通のテスト。各テストの終わりに、ページで例外が起きていないことを確かめる */
export const test = base.extend<{ pageProblems: string[] }>({
  pageProblems: [
    async ({ page }, use) => {
      const problems: string[] = []
      page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
      await use(problems)
      expect(problems, 'ページの例外').toEqual([])
    },
    { auto: true },
  ],
})

/** ヘッダー右上のオフライン表示（機内モードOK／オフライン準備中…／オフライン中） */
export function offlineBadge(page: Page, text: string): Locator {
  return page.locator('header').getByRole('status').filter({ hasText: text })
}

/** 出題画面の選択肢のボタン */
export function choiceButtons(page: Page): Locator {
  return page.locator('main li > button')
}

/**
 * いま表示している問題に答える。1 つ選ぶ問題は最初の選択肢を押すだけ。
 * 複数選ぶ問題（「Nつ選択」）は、押せる選択肢を上から選んでいき、「解答する」を押す
 */
export async function answerCurrent(page: Page) {
  const submit = page.getByRole('button', { name: '解答する', exact: true })
  const multi = (await page.locator('main [role=checkbox]').count()) > 0
  if (!multi) {
    await choiceButtons(page).first().click()
    return
  }
  for (let i = 0; i < 6 && !(await submit.isEnabled()); i++) {
    const open = page.locator('main [role=checkbox][aria-checked=false]:enabled')
    await open.first().click()
  }
  await submit.click()
}

/** Service Worker が有効になり、このページを制御する（＝全ファイルのプリキャッシュが済む）まで待つ */
export async function waitForServiceWorker(page: Page) {
  await page.evaluate(() =>
    Promise.race([
      navigator.serviceWorker.ready.then(() => true),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Service Worker が 60 秒以内に有効になりません')), 60_000)),
    ]),
  )
  const controlled = () => page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15_000 })
  try {
    await controlled()
  } catch {
    await page.reload()
    await controlled()
  }
}

/**
 * 機内モードにする。先にブラウザの HTTP キャッシュを消し、以後の読み込みがすべて Service Worker（プリキャッシュ）から
 * 返ることを確かめられるようにする（HTTP キャッシュに残ったファイルで「たまたま動く」のを防ぐ）。
 * 返り値の配列に、Service Worker 以外から返った・失敗した読み込みがたまる。
 */
export async function goOfflineStrict(page: Page, context: BrowserContext): Promise<string[]> {
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.clearBrowserCache')
  await cdp.detach()
  await context.setOffline(true)
  const leaks: string[] = []
  const watch = (p: Page) => {
    p.on('response', (r) => {
      const u = new URL(r.url())
      if (u.protocol.startsWith('http') && !r.fromServiceWorker()) leaks.push(`SW 以外から: ${u.pathname}${u.search}`)
    })
    p.on('requestfailed', (r) => {
      const u = new URL(r.url())
      // 画面を移ったときに中断された読み込みと、通信できないことを確かめるための読み込みは除く
      if (r.failure()?.errorText === 'net::ERR_ABORTED' || u.pathname.includes('__offline-probe')) return
      leaks.push(`失敗: ${u.pathname}${u.search} (${r.failure()?.errorText})`)
    })
  }
  watch(page)
  context.on('page', watch)
  return leaks
}
