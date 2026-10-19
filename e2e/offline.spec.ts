import { choiceButtons, expect, goOfflineStrict, offlineBadge, test, waitForServiceWorker } from './fixtures'

test('一度開いたあとは機内モードでも、レッスン・図解・問題・模試・トレーサ・SQL がすべて使える（全ファイルがプリキャッシュ済み）', async ({ page, context }) => {
  test.slow()

  await page.goto('./')
  await expect(page.getByRole('heading', { level: 1, name: 'IT国家試験 学習ラボ' })).toBeVisible()
  await waitForServiceWorker(page)

  const leaks = await goOfflineStrict(page, context)
  // 本当に通信できないこと（プリキャッシュに無い URL は取れない）を先に確かめる
  const probe = await page.evaluate(() => fetch(`./__offline-probe-${Date.now()}`, { cache: 'no-store' }).then(() => 'online', () => 'offline'))
  expect(probe).toBe('offline')

  // 読み込み直しても Service Worker から表示される（データも全部読める）
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'IT国家試験 学習ラボ' })).toBeVisible()
  await expect(offlineBadge(page, 'オフライン中')).toBeVisible()
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)

  // レッスンのアニメ（図は遅延読み込みのファイル）をコマ送りできる
  await page.goto('lesson/c16-s3')
  await expect(page.locator('main h1')).toContainText('通信プロトコル')
  const fig = page.locator('figure').first()
  await expect(fig.locator('svg[role=img]').first()).toBeVisible()
  await fig.getByRole('button', { name: '1コマ進む' }).click()
  await expect(fig.getByText(/^2\/\d+$/)).toBeVisible()

  // 演習で解答・採点できる
  await page.goto('quiz/practice/c16-s1')
  await choiceButtons(page).first().click()
  await expect(page.getByRole('button', { name: /次の問題へ|結果を見る/ })).toBeEnabled()

  // SQL の実行環境（sql.js の wasm）もオフラインで動く
  await page.goto('figures/SqlPlayground')
  const run = page.getByRole('button', { name: '実行', exact: true })
  await expect(run).toBeEnabled({ timeout: 30_000 })
  await run.click()
  await expect(page.locator('main table').first()).toBeVisible()

  // 擬似言語トレーサ
  await page.goto('tracer')
  await page.getByRole('button', { name: '最後まで実行' }).click()
  await expect(page.getByRole('region', { name: '変数の値' })).toBeVisible()

  // 模試を始められる
  await page.goto('mock')
  await page.getByRole('button', { name: 'この形式で受ける' }).first().click()
  await page.getByRole('button', { name: '開始する' }).click()
  await expect(page.getByLabel(/^残り時間/)).toBeVisible()
  await expect(choiceButtons(page).first()).toBeVisible()

  // そのほかの画面
  for (const [path, heading] of [
    ['chapters', '章一覧'],
    ['review', '復習'],
    ['records', '学習記録'],
    ['glossary', '用語辞典'],
    ['longform', '長文演習（応用情報レベル）'],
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
  for (const path of ['./', 'chapters', 'lesson/c22-s3', 'quiz/test/c16-test', 'figures/Dijkstra', 'tracer', 'records', 'glossary', 'review', 'longform/c25-l2', 'mock']) {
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
    await expect(page.getByRole('heading', { level: 1, name: 'IT国家試験 学習ラボ' })).toBeVisible()
    await expect(offlineBadge(page, 'オフライン準備中')).toBeVisible()
    await context.setOffline(true)
    await expect(offlineBadge(page, '保存前に圏外')).toBeVisible()
    await expect(offlineBadge(page, 'オフライン中')).toHaveCount(0)
  })
})
