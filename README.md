# KJ19-AWSLab（AWS 学習ラボ）

AWS 認定 **クラウドプラクティショナー（CLF-C02）からソリューションアーキテクト – アソシエイト（SAA-C03）まで**を、
一本のロードマップ（流れ図）に沿って、用語解説・構成図・試験形式の問題で学ぶ学習アプリ。仕様は [CLAUDE.md](CLAUDE.md)。

**公開 URL：https://kj19-awslab.kajims.com/**（自前 VPS。`npm run release` で約 5 分以内に反映。初回のセットアップ手順は [docs/deploy.md](docs/deploy.md)）

- サーバ・ログイン不要。学習記録は端末の localStorage にだけ保存する
- 初回表示後は機内モードでも全機能が動く（PWA。レッスン・問題・図解をすべてプリキャッシュ）
- スマホ優先の縦1列の画面。ライト／ダーク両対応、動きを減らす設定（prefers-reduced-motion）ではコマ送り表示

## 開発

```bash
npm install
npm run dev          # 開発サーバー
npm run check        # 単体テスト（データ検証を含む）＋本番ビルド
npm run test:e2e     # E2E（オフライン・更新）
npm run release      # 本番へ公開（main で実行）
```
