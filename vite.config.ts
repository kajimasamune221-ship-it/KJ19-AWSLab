/// <reference types="vitest/config" />
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// 公開先の URL パス。kajims.com のサブドメイン直下なら '/'（既定）、
// サブパスで出すなら BASE_PATH=/aws/ のように付けてビルドする（KJ17-SPI と同じ）
const base = normalizeBase(process.env.BASE_PATH ?? '/')

function normalizeBase(p: string): string {
  const withLead = p.startsWith('/') ? p : `/${p}`
  return withLead.endsWith('/') ? withLead : `${withLead}/`
}

// 公開 URL（末尾は /）。URL を貼ったときのカード表示（OGP）と canonical に使う。
//   BASE_PATH が '/'（本番の kj19-awslab.kajims.com）… SITE_URL を付けなければ https://kj19-awslab.kajims.com/
//   サブパスで出す… SITE_URL=https://example.com/aws/ のように公開 URL を渡す。渡さなければ絶対 URL のタグは出さない
const PRODUCTION_URL = 'https://kj19-awslab.kajims.com/'
const siteUrl = resolveSiteUrl(process.env.SITE_URL, base)

function resolveSiteUrl(env: string | undefined, base: string): string | null {
  const raw = env?.trim()
  if (!raw) return base === '/' ? PRODUCTION_URL : null
  const url = new URL(raw)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error(`SITE_URL は http(s):// で始める: ${raw}`)
  if (url.pathname !== base) throw new Error(`SITE_URL のパス（${url.pathname}）が BASE_PATH（${base}）と一致しない`)
  return url.href
}

const TITLE = 'AWS 学習ラボ（KJ19-AWSLab）'
const DESCRIPTION = 'AWS 認定クラウドプラクティショナー（CLF）からソリューションアーキテクト – アソシエイト（SAA）まで。ロードマップの順に、用語・構成図・試験形式の問題で学ぶ。機内モードでも使える'

/** URL を貼ったときのカード表示（og:*）と canonical */
function shareMetaTags(siteUrl: string | null): Plugin {
  const meta = (property: string, content: string): HtmlTagDescriptor => ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' })
  const tags: HtmlTagDescriptor[] = [meta('og:type', 'website'), meta('og:locale', 'ja_JP'), meta('og:title', TITLE), meta('og:description', DESCRIPTION)]
  if (siteUrl) tags.push(meta('og:url', siteUrl), { tag: 'link', attrs: { rel: 'canonical', href: siteUrl }, injectTo: 'head' })
  return { name: 'kj19-share-meta', transformIndexHtml: () => tags }
}

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    shareMetaTags(siteUrl),
    VitePWA({
      registerType: 'autoUpdate',
      // アイコンは globPatterns（svg・png）で入るので、二重に登録しない
      includeManifestIcons: false,
      manifest: {
        name: TITLE,
        short_name: 'AWSLab',
        description: 'AWS（CLF〜SAA）の用語・構成図・問題集をオフラインで',
        lang: 'ja',
        id: base,
        start_url: base,
        scope: base,
        display: 'standalone',
        background_color: '#f8fafc',
        theme_color: '#0c4a6e',
        // ホーム画面に追加したときのアイコン（Android は PNG の 192・512 が要る。maskable は円などに切り抜かれる端末向け）
        icons: [
          { src: `${base}icon-192.png`, sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: `${base}icon-512.png`, sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: `${base}icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: `${base}favicon.svg`, sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
      workbox: {
        // 問題データ・図解（SVG はコンポーネント内）を含め、すべてプリキャッシュして機内モードでも動かす
        globPatterns: ['**/*.{js,css,html,svg,png,ico,json}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // 共有用の URL に付くパラメータ（LINE の ?openExternalBrowser=1、utm_*・fbclid）があっても、機内モードで同じ画面を返す
        ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^openExternalBrowser$/],
      },
    }),
  ],
  build: {
    // データのファイル（最大 1.5MB 前後）は意図して大きいので、警告の目安をそれに合わせる
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          // 問題・レッスンの JSON は本体から切り離し、1.5MB 前後のファイル数個にまとめる（プリキャッシュの上限 4MB に収める）
          groups: [{ name: 'data', test: /src[\\/]data[\\/](lessons|questions|tests)[\\/]/, maxSize: 1_500_000 }],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
