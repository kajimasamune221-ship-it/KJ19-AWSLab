# release ブランチ（自動生成）

自動生成ブランチ。手で編集しない。main の `npm run release` で更新する（毎回 1 コミットに置き換わる）。

- `site/` … 配信する静的ファイル（main の 04527d1 を BASE_PATH=/ でビルドしたもの）
- `Caddyfile` … コンテナ内 Caddy の配信設定（main の deploy/Caddyfile と同じ）
- `RELEASE.json` … 元のコミット・ビルド日時・問題数

VPS の自動更新コンテナ（main の deploy/vps/）がこのブランチを数分おきに確かめ、変わっていれば切り替える。
詳しくは main の docs/deploy.md を参照。
