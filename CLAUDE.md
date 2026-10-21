# KJ19-AWSLab プロジェクト憲章

AWS のインフラ知識を、**クラウドプラクティショナー（CLF）からソリューションアーキテクト – アソシエイト（SAA）まで一本の道（ロードマップ）**で学ぶ Web アプリ。
用語解説（レッスン・用語辞典）と問題集（演習・確認テスト・模擬試験）でできている。以後の作業はすべてこの憲章に従う。

## 1. 目的と前提

- 対象：AWS 認定 Cloud Practitioner（CLF-C02）と Solutions Architect – Associate（SAA-C03）を受ける人。インフラの知識がほとんど無い社会人（オーナー本人）が最初の読者
- 試験の版・形式・出題分野（ドメイン）と配点は `src/data/units.ts`（`EXAM_GUIDES`・`DOMAINS`）が正。根拠と出典は `docs/research.md`。改訂が告知されたら両方を更新する
- サーバー・ログイン不要。学習記録は端末の localStorage にだけ保存する
- **初回アクセス後は機内モード（飛行機の中など Wi-Fi・電波なし）でも全機能が動くこと**（PWA・全データをプリキャッシュ。仕組みは KJ17-SPI・KJ18-ITLab と同じ `src/pwa.ts`）。
  外部リソース（Web フォント・CDN・解析タグ）は使わない。実行時に通信が必要になる機能は足さない
- スマホ優先のレスポンシブ UI。UI 文言はすべて日本語
- **画面を左右に分けない**（オーナーの指示）。どの幅でも上から下への縦1列が基本。2 カラム・サイドバー・カードを横に並べる grid は使わず、一覧は横長のバーを縦に積む。
  横に並べてよいのは 1 行に収まる小さな部品（ボタン・チップ・数字のタイル）だけ。広い画面では幅・文字・余白を大きくしてよい（`CONTAINER`＝`max-w-6xl`〜`2xl:max-w-7xl`、1024px 以上は文字 17px）。図解は横幅いっぱいに大きく見せる
- ロードマップ（`/roadmap`）は「流れ図」：ステージ → 単元のバー（縦の線でつなぐ）→ 確認テスト → 次のステージ…と上から下へ。CLF の範囲の終わり・SAA の範囲の終わりにゴールの目印
- 公開先：**https://kj19-awslab.kajims.com/**（KJ17-SPI と同じ自前 VPS。エッジ Caddy の配下に、このアプリの Caddy コンテナを置く）。
  本番の更新は `npm run release`（検査・本番ビルドの結果を `release` ブランチへ 1 コミットで push）→ VPS の自動更新コンテナ（`deploy/vps/`）が約 5 分以内に取り込む。
  `release` ブランチは自動生成なので手で編集・push しない。VPS の初回セットアップ（DNS の A レコード・`./deploy/vps/setup.sh`）はオーナーが行う（このセッションからは VPS に届かない）。手順は `docs/deploy.md`

## 2. 技術スタック

- React 18 + TypeScript + Vite（rolldown の `codeSplitting` でデータを 1.5MB 前後のチャンクにまとめる）
- Tailwind CSS v4（`@tailwindcss/vite`。設定ファイルは置かず `src/index.css` で調整）
- vite-plugin-pwa（`registerType: 'autoUpdate'`。更新は解答中を避けて、画面を移ったときに適用する）
- react-router-dom v7（データルーター）、framer-motion（アニメ）、lucide-react（アイコン）
- Vitest（データ検証・ロジック）、Playwright（E2E：オフライン・更新）
- 画面・コードでルート直下の絶対パスを直書きしない。`import.meta.env.BASE_URL` を前に付ける（`BASE_PATH` でサブパス配信もできる）

### フォント（厳守）
- `<html lang="ja">`。`font-family` は日本語フォントを優先（`src/index.css`）。中国語フォントにフォールバックさせない
- 日本語の文章では日本語の字形・用字を使う（中国語の簡体字・繁体字を混ぜない。`npm run validate` が検査する）

## 3. ディレクトリとデータ

```
src/
  lib/types.ts            型（Level・Stage・Unit・Lesson・Block・Question・StageTest）
  lib/data.ts             データの読み込み（起動時に loadData()）
  lib/grading.ts          採点（single / multi）
  lib/mock.ts             模擬試験（分野の割合で抽選）
  lib/storage.ts          学習記録（localStorage。キーは kj19.*）
  data/units.ts           試験ガイド（版・問題数・時間・合格点）・分野（ドメイン）と配点・ステージ・単元（ロードマップ）
  data/lessons/uNN.json   レッスン（単元ごとに1つ）
  data/questions/uNN.json 単元の演習問題（q-uNN-NNN）
  data/questions/sN.json  ステージ N の確認テスト専用の問題（q-sN-NNN）
  data/tests/sN.json      ステージ N の確認テスト（id は sN-test）
  figures/specs.ts        図解・アニメ・ツールの仕様（名前・コマの説明・描く内容）。実体は figures/<名前>.tsx
  pages/                  ホーム・ロードマップ・レッスン・演習・模試・復習・記録・用語辞典・図解ギャラリー
tests/validate.test.ts    npm run validate（データ検証）
scripts/figcheck.mjs      npm run figcheck（図の重なり・すき間を実機の字幅で点検）／scripts/tablecheck.mjs：npm run tablecheck（本文の表）
docs/research.md          試験の調査記録（出典 URL と確度）
docs/deploy.md            kajims.com への配信（VPS）の設計と手順
deploy/                   コンテナ内 Caddy・エッジ Caddy のサイト設定・VPS の自動更新コンテナ
scripts/release.sh        npm run release／scripts/rehearse-vps.sh：npm run rehearse:vps
e2e/                      Playwright の E2E（オフライン・更新）
```

### 3.1 型（`src/lib/types.ts` が正）
- `Unit`：`id`（u01〜。並び順の番号＝学ぶ順）・`stage`・`levels`（`CLF`・`SAA`）・`domains`・`prerequisites`・`summary`
- `Lesson`：`id`（単元の id と同じ）・`title`（単元と同じ）・`levels`（単元と同じ）・`blocks`・`quizIds`（その単元の演習問題から5問）
- `Block`：`text`（Markdown）／`figure`・`animation`（`figures/specs.ts` の名前。animation の `steps` は specs と完全に同じ文字列）／`term`（用語カード。AWS のサービス名は `service: true`）／`check`（確認問題。その単元の演習問題）
- `Question`：`format` は `single`（4択で1つ）か `multi`（5〜6択から2〜3つ。問題文に「（2つ選択）」のように正答の数を書く）。
  `answer` は single なら番号、multi なら昇順の番号の配列。`choiceNotes` は全選択肢に必須で、正答は「正しい。」、誤答は「誤り。」で始める。
  `domains` には、`levels` の各レベルについてそのレベルの分野をちょうど1つ入れる（例 `levels: ["CLF","SAA"]` なら `["CLF-3","SAA-3"]`）。模試はこれで分野の割合どおりに抽選する
- `source` は `"original"` だけ

## 4. コンテンツ（最重要）

### 4.1 著作権と出典
- 問題・解説・用語の説明はすべて**オリジナル**で作る。試験の過去問・問題集・対策サイト・いわゆる「ダンプ」の問題文・選択肢を、そのまま、または一部改変して使うことは**禁止**
- 事実の根拠は **AWS 公式**（試験ガイド・ドキュメント・FAQ・料金ページ）。対策サイト・書籍は「出題形式・頻出テーマ」の確認にだけ使う
- 調べた URL は `docs/research.md` に記録する（問題文は書き写さない）。KJ17・KJ18 の問題データも流用しない

### 4.2 正確さ
- サービス名は**いまの正式名**で書く（例：Amazon Data Firehose〈旧称 Kinesis Data Firehose〉、AWS IAM Identity Center〈旧称 AWS SSO〉、Amazon ElastiCache (Redis OSS)）。旧称は「旧称」と書いて添える
- 数値（上限・期間・料金の傾向・SLA など）は公式で確かめられたものだけ書く。料金の具体額は変わるので問題にしない（「どちらが安いか」「何に料金がかかるか」は可）
- 終了・新規受付停止のサービスを正答にしない。調査で確かめてから扱う
- 日本語表記は AWS 公式に合わせる（アベイラビリティーゾーン、セキュリティグループ、ネットワーク ACL、責任共有モデル など。`tests/validate.test.ts` の `SPELLING`）

### 4.3 問題の品質基準
1. 試験と同じ形の**シナリオ問題**を中心にする（「ある企業が〜。最も費用対効果の高い方法はどれか」）。用語の定義を問う一問一答だけにしない
2. 全選択肢に `choiceNotes`（なぜ正しい／誤りか）。誤答は**典型的な取り違え**から作る（例：マルチ AZ とリードレプリカ、セキュリティグループとネットワーク ACL、CloudWatch と CloudTrail、ゲートウェイ型とインターフェイス型のエンドポイント、Savings Plans とリザーブドインスタンス）
3. 解説（`explanation`）は、決め手になる条件（「最も運用負荷が少ない」「既存のコードを変えずに」など）を拾って、なぜその答えになるかを書く
4. 単元ごとの最低の問題数（演習用）：CLF・SAA 共通の単元は CLF 15問以上・SAA 5問以上、SAA だけの単元は 20問以上。複数選択は単元ごとに2問以上。難易度 1〜3 を混ぜる
5. 正答の位置（A〜D）を偏らせない（単元ごとに各位置 10〜40%、レベル全体で 18〜32%）
6. 新しい問題は既存の問題と場面・条件を変える（言い回しだけ変えた焼き直しは不可）
7. 確認テスト（ステージごと 10問以上）は、そのステージの単元を横断する専用の問題（`q-sN-NNN`）で作る。演習問題を使い回さない

### 4.4 レッスン（用語解説）の書き方
- 読者は**インフラ初心者**。文は短く、むずかしい言葉は出てきたその場で言いかえる。身近なたとえ → 仕組み → AWS のサービス → 試験での問われ方、の順
- 専門用語は初出で「日本語名（英語名）」を添える。AWS のサービスは用語カード（`term`、`service: true`）にし、「何をするものか」「いつ使うか」「似たサービスとの違い」を書く
- 1つの text ブロックは 3〜6 文。長くなったら図・用語カード・確認問題で区切る。見出し（`###`）で節を分ける
- 構成：導入（この単元で分かるようになること）→ 節ごとに〔説明 → 用語カード → 図 → 確認問題〕→ まとめ（試験で狙われる取り違え）
- 用語カードは 1 レッスン 6 個以上、確認問題は 3 問以上

### 4.5 図解・アニメ
- 図はすべて自作の SVG（`src/figures/`。外部画像は使わない＝機内モードでも出る）。部品は `figures/kit.tsx`、色は `--fig-*`（ダークモード対応）
- AWS の公式アイコンは使わない（自作の簡単な形＋文字ラベル）。色だけで意味を伝えない
- アニメは `StepPlayer`（再生・一時停止・コマ送り）。`prefers-reduced-motion` ではコマ送り表示
- 図を足したら 375px と 1440px で描画を見て、文字の重なり・はみ出しが無いことを確かめる
- **実機の字幅で作る**：Mac・iPhone のヒラギノ、Android の Noto Sans CJK などは、かな・漢字・全角の記号を 1 文字＝全角の幅で描く（開発用のコンテナの IPA P ゴシックはそれより狭い）。
  位置や箱の幅は `figures/kit.tsx` の `textWidth`（広めの見積もり）で決め、手書きの幅・独自の見積もりは使わない。文字と隣の部品・枠の線のすき間は 8 以上（箱の中は上下左右 4 以上）。
  横に詰まる所の `Label` には `maxWidth`（実際の幅を測り、超えたときだけ詰める安全策）を付けてよい
- 図を足したり直したりしたら `npm run figcheck` と `npm run figcheck:stress` を通す（Noto Sans JP の字幅で全コマを調べる。文字の重なり・線や枠との重なり・はみ出し・枠の中の余白・線との近さ・枠どうしのくっつき。
  意図した取り消し線などは `scripts/figcheck-allow.json` に理由と一緒に登録する）。本文の表を足したら `npm run tablecheck`

## 5. 機能

- ロードマップ：ステージ → 単元 → 確認テストの流れ図。目標（CLF／SAA）で範囲を切り替える（CLF のときは SAA の範囲を最後にたたむ）
- レッスン：用語カード・図・アニメ・確認問題。末尾に小テスト（5問）と、レベル別の演習
- 演習・確認テスト：即時採点、全選択肢に解説、誤答は復習キューへ（1日→3日→7日→14日）
- 模擬試験：本番と同じ問題数・時間（CLF 65問 90分、SAA 65問 130分）、分野の割合で抽選、見直しフラグ・問題一覧・中断再開。結果に分野別の成績
- 用語辞典：レッスンの用語カードを検索（サービス／用語で絞り込み）。用語からレッスンへ戻れる
- 学習記録：分野別の正答率（レーダー）、単元別、学習時間、模試の履歴、JSON で書き出し／読み込み

## 6. 作業ルール

- 機能単位で小さくコミットする。メッセージは日本語で、type は `feat:` `fix:` `content:` `docs:` `test:` `chore:`（例：`content: 単元 u14 VPC の設計のレッスンと問題`）。コンテンツとコードのコミットは分ける
- 変更したら `npm run check`（`npm test` ＋ `npm run build`）を通してからコミットする。画面・配信まわりを変えたら `npm run test:e2e`
- 単元を1つだけ検証するとき：`npx vitest run tests/validate.test.ts -t u05`
- main に push して check（＋E2E）に通ったら、`npm run release` で本番に出す
- `deploy/vps/`・`deploy/Caddyfile`・`scripts/release.sh` を変えたら `npm run rehearse:vps`。`deploy/vps/` の変更はオーナーに VPS で `git pull` → `./deploy/vps/setup.sh` の再実行を頼む
- 報告は日本語。作った問題数を単元別に載せる
