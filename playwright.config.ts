import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

/**
 * E2E テスト（Playwright）。本番と同じビルド成果物を vite preview で配信して確かめる（KJ17-SPI と同じ）。
 *
 *   npm run test:e2e
 *     → npm run build してから vite preview（http://localhost:4173）を立ててテストする
 *
 *   E2E_BASE_URL=https://kj-18-it-lab.vercel.app npm run test:e2e
 *     → すでに公開しているサイトに対してテストする（このときはサーバーを立てない）
 */

const PREVIEW_PORT = 4173

// Service Worker が出す通信も context.route で扱えるようにする（初回の保存が途中で失敗する場面を再現するため）
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS ??= '1'

// この環境に入っている Chromium を優先して使う（無ければ Playwright の既定のブラウザ）
const DEFAULT_CHROMIUM = '/opt/pw-browsers/chromium'
const executablePath = process.env.PW_CHROMIUM_PATH || (existsSync(DEFAULT_CHROMIUM) ? DEFAULT_CHROMIUM : undefined)

const external = process.env.E2E_BASE_URL
const baseURL = (external ?? `http://localhost:${PREVIEW_PORT}`).replace(/\/?$/, '/')

export default defineConfig({
  testDir: './e2e',
  outputDir: './test-results',
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]] : 'list',
  use: {
    baseURL,
    locale: 'ja-JP',
    timezoneId: 'Asia/Tokyo',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      // スマホ優先のアプリなので、スマホの画面サイズで確かめる
      name: 'phone',
      use: {
        ...devices['Pixel 7'],
        browserName: 'chromium',
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        launchOptions: executablePath ? { executablePath } : {},
      },
    },
  ],
  webServer: external
    ? undefined
    : {
        command: `npm run build && npx vite preview --port ${PREVIEW_PORT} --strictPort`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
        stdout: 'ignore',
        stderr: 'pipe',
      },
})
