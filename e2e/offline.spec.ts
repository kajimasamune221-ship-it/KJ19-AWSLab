import { answerCurrent, expect, goOfflineStrict, offlineBadge, test, waitForServiceWorker } from './fixtures'

test('一度開いたあとは機内モードでも、ロードマップ・レッスン・図解・問題・模試・計算ツールがすべて使える（全ファイルがプリキャッシュ済み）', async ({ page, context }) => {
  test.slow()

  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'AWS 学習ラボ' })).toBeVisible()
  await waitForServiceWorker(page)

  const leaks = await goOfflineStrict(page, context)
  // 本当に通信できないこと（プリキャッシュに無い URL は取れない）を先に確かめる
  const probe = await page.evaluate(() => fetch(`./__offline-probe-${Date.now()}`, { cache: 'no-store' }).then(() => 'online', () => 'offline'))
  expect(probe).toBe('offline')

  // 読み込み直しても Service Worker から表示される（データも全部読める）
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'AWS 学習ラボ' })).toBeVisible()
  await expect(offlineBadge(page, 'オフライン中')).toBeVisible()
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  // ロードマップ（流れ図）が出る
  await page.goto('roadmap')
  await expect(page.getByRole('heading', { level: 2, name: /クラウドの基本/ })).toBeVisible()

  // レッスンのアニメ（図は遅延読み込みのファイル）をコマ送りできる
  await page.goto('lesson/u03')
  await expect(page.locator('main h1')).toContainText('グローバルインフラ')
  const fig = page.locator('figure').filter({ has: page.getByRole('button', { name: '1コマ進む' }) }).first()
  await expect(fig.locator('svg[role=img]').first()).toBeVisible()
  await fig.getByRole('button', { name: '1コマ進む' }).click()
  await expect(fig.getByText(/^2\/\d+$/)).toBeVisible()

  // 演習で解答・採点できる（1 つ選ぶ問題も、複数選ぶ問題も）
  await page.goto('quiz/practice/u17')
  await answerCurrent(page)
  await expect(page.getByRole('button', { name: /次の問題へ|結果を見る/ })).toBeEnabled()

  // 計算ツール（サブネット計算）もオフラインで動く
  await page.goto('figures/SubnetCalc')
  await expect(page.getByText(/251/).first()).toBeVisible()

  // 模試を始められる
  await page.goto('mock')
  await page.getByRole('button', { name: 'この形式で受ける' }).first().click()
  await page.getByRole('button', { name: '開始する' }).click()
  await expect(page.getByLabel(/^残り時間/)).toBeVisible()
  await expect(page.locator('main li > button').first()).toBeVisible()

  // そのほかの画面
  for (const [path, heading] of [
    ['review', '復習'],
    ['records', '学習記録'],
    ['glossary', '用語辞典'],
    ['figures', '図解ギャラリー'],
  ] as const) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: heading }), path).toBeVisible()
  }

  // すべてプリキャッシュから読めている（HTTP キャッシュ頼みのファイルが無い）
  expect(leaks).toEqual([])
})

test('機内モード：準備が済むと「機内モードOK」と出て、アプリを閉じたあと電波なしで開き直しても各画面の URL から直接使える', async ({ page, context }) => {
  test.slow()

  // 通信できる場所で一度開く → 全ファイルの保存が済むと「機内モードOK」
  await page.goto('./')
  await waitForServiceWorker(page)
  await expect(offlineBadge(page, '機内モードOK')).toBeVisible()
  await expect(page.getByText(/全レッスン・全問題・図解をこのブラウザに保存済みです/)).toBeVisible()

  // 機内モードにしてから、アプリ（タブ）を開き直す
  const leaks = await goOfflineStrict(page, context)
  await page.close()
  const p = await context.newPage()
  for (const path of ['./', 'roadmap', 'lesson/u27', 'quiz/test/s4-test', 'figures/VpcBasics', 'figures/TransferTimeCalc', 'records', 'glossary', 'review', 'mock']) {
    await p.goto(path)
    await expect(offlineBadge(p, 'オフライン中'), path).toBeVisible()
    await expect(p.locator('main h1').first(), path).toBeVisible()
    await expect(p.getByText('データを読み込めませんでした'), path).toHaveCount(0)
  }
  expect(leaks).toEqual([])

  // 電波が戻ると表示も戻る
  await context.setOffline(false)
  await expect(offlineBadge(p, '機内モードOK')).toBeVisible()
})

test('初回の保存が途中で失敗しても、通信が戻れば開いたまま保存し直して「機内モードOK」になる', async ({ page, context }) => {
  test.slow()
  // Service Worker の保存（プリキャッシュ）のうち、データのファイルの取得を失敗させる（空港の Wi-Fi が途中で切れたような状態）
  let fail = true
  let aborted = 0
  await context.route(/\/assets\/data-[^/]+\.js$/, (route) => {
    if (fail && route.request().serviceWorker()) {
      aborted++
      return route.abort('internetdisconnected')
    }
    return route.continue()
  })
  await page.goto('./')
  await expect(offlineBadge(page, 'オフライン準備中')).toBeVisible()
  // Service Worker の保存の通信を実際に止められたこと
  await expect.poll(() => aborted, { timeout: 30_000 }).toBeGreaterThan(0)
  // 保存に失敗すると、ブラウザは Service Worker の登録ごと消す
  // （waitForFunction は async の判定の Promise を待たないので、expect.poll で確かめる）
  await expect.poll(() => page.evaluate(async () => !(await navigator.serviceWorker.getRegistration())), { timeout: 30_000 }).toBe(true)
  await expect(offlineBadge(page, 'オフライン準備中')).toBeVisible()

  // 通信が戻る → 再読み込みしなくても保存し直して準備完了になる
  fail = false
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await expect(offlineBadge(page, '機内モードOK')).toBeVisible({ timeout: 60_000 })
})

test.describe('Service Worker を使えないとき', () => {
  test.use({ serviceWorkers: 'block' })

  test('保存が済む前に通信が切れると、ヘッダーに「保存前に圏外」と出る（「オフライン中」と区別する）', async ({ page, context }) => {
    await page.goto('./')
    await expect(page.getByRole('heading', { level: 1, name: 'AWS 学習ラボ' })).toBeVisible()
    await expect(offlineBadge(page, 'オフライン準備中')).toBeVisible()
    await context.setOffline(true)
    await expect(offlineBadge(page, '保存前に圏外')).toBeVisible()
    await expect(offlineBadge(page, 'オフライン中')).toHaveCount(0)
  })
})
