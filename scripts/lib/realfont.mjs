// 実機に近い字幅で画面を点検するための道具（scripts/figcheck.mjs・scripts/tablecheck.mjs から使う）
//
// 実機の日本語フォント（Mac・iPhone のヒラギノ、Android の Noto Sans CJK、Windows の游ゴシック・メイリオ）は、
// かな・漢字・全角の記号（（）：＝・「」など）を 1 文字＝文字の大きさ（1em）で描く。
// 開発用のコンテナに入っている IPA P ゴシックはかなや記号を詰めて描くので、そのまま点検すると実機でのあふれを見落とす。
// そこで Noto Sans JP（npm の @fontsource/noto-sans-jp。アプリの font-family の先頭）をページに読み込ませて点検する。
// フォントは初回だけ npm から取り出して node_modules/.cache/realfont/ に置く（アプリには入れない＝配信物は変わらない）。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'

const ROOT = new URL('../../', import.meta.url).pathname
const CACHE = join(ROOT, 'node_modules/.cache/realfont')
const PKG = '@fontsource/noto-sans-jp@5'

/** Noto Sans JP の @font-face（400・500・700）。URL は /__realfont/ で、page.route で返す */
export function realFontCss() {
  const dir = join(CACHE, 'package')
  if (!existsSync(join(dir, '400.css'))) {
    mkdirSync(CACHE, { recursive: true })
    console.log(`フォント（${PKG}）を取り出します（初回だけ・約 80MB）`)
    execFileSync('npm', ['pack', PKG, '--silent', '--pack-destination', CACHE], { stdio: 'inherit' })
    const tgz = readdirSync(CACHE).find((f) => f.endsWith('.tgz'))
    execFileSync('tar', ['-xzf', join(CACHE, tgz), '-C', CACHE])
  }
  const css = ['400', '500', '700'].map((w) => readFileSync(join(dir, `${w}.css`), 'utf8')).join('\n')
  return { css: css.replaceAll('./files/', '/__realfont/'), files: join(dir, 'files') }
}

/** ページにフォントを読み込ませる用意（page.goto の前に呼ぶ） */
export async function routeRealFont(page, files) {
  await page.route('**/__realfont/**', (route) => {
    const f = decodeURIComponent(new URL(route.request().url()).pathname.replace('/__realfont/', ''))
    route.fulfill({ path: join(files, f), contentType: f.endsWith('woff2') ? 'font/woff2' : 'font/woff' })
  })
}

/** 開発サーバー（vite）を空いているポートで立てる */
export async function startDevServer() {
  // 依存のキャッシュは、ふだんの開発サーバー（node_modules/.vite）と分ける（同時に動かしても作り直しが起きないように）
  const server = await createServer({ root: ROOT, logLevel: 'error', cacheDir: join(ROOT, 'node_modules/.cache/realfont-vite'), server: { port: 0, strictPort: false } })
  await server.listen()
  const url = (server.resolvedUrls?.local?.[0] ?? `http://localhost:${server.config.server.port}/`).replace(/\/$/, '')
  return { server, url }
}

/** Chromium（この環境に入っているものを優先） */
export async function launchBrowser() {
  const candidates = [process.env.PW_CHROMIUM_PATH, '/opt/pw-browsers/chromium'].filter(Boolean)
  const executablePath = candidates.find((p) => existsSync(p))
  return chromium.launch(executablePath ? { executablePath } : {})
}
