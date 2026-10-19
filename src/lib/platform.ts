/**
 * 開いている環境の判定（機内モードの案内を出し分けるため。KJ17-SPI と同じ）。
 * 保存データ（問題のキャッシュ・学習記録）は「端末」ではなく、開いたブラウザ／ホーム画面のアプリごとに別々に持つ。
 */
export function isIOS(): boolean {
  const ua = navigator.userAgent
  // iPadOS は Mac として名乗るので、タッチ対応で見分ける
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
}

/** ホーム画面に追加したアプリとして開いているか */
export function isStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

/** LINE・Facebook・Instagram などのアプリ内ブラウザか（保存データがそのアプリに閉じ、消されやすい） */
export function inAppBrowserName(): string | null {
  const ua = navigator.userAgent
  if (/ Line\//i.test(ua)) return 'LINE'
  if (/FBAN|FBAV/.test(ua)) return 'Facebook'
  if (/Instagram/.test(ua)) return 'Instagram'
  return null
}
