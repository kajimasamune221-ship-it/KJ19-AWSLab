# 配信設計（kj19-awslab.kajims.com）

公開先は **https://kj19-awslab.kajims.com/**（サブドメイン直下）。本番デプロイは許可済みで、仕組み（release ブランチ＋VPS の自動更新コンテナ）はできている。
**オーナーが VPS で一度だけ「5. 本番に出す」の手順（`./deploy/vps/setup.sh`）を実行すると公開される**。それまでは URL を開いてもつながらない。
公開後は、main で `npm run release` するたびに約 5 分以内に自動で切り替わる。

## 1. 構成

```
ブラウザ ──HTTPS──▶ エッジ Caddy（80/443・TLS 終端。別プロジェクトで運用中）
                        │  docker ネットワーク "edge"
                        ▼
                  kj19-awslab-web（deploy/vps/ の自動更新コンテナ・:80。ホストにポートは出さない）
                        │  /live/current/site … release ブランチの site/（ビルド済みの静的ファイルのみ）
                        │
                        └─(5 分おきに確認・読み取り専用デプロイキー)──▶ GitHub の release ブランチ
                                                                         ▲
                                                 npm run release（main の検査・ビルド結果を 1 コミットで push）
```

- サーバー側の処理・API・DB はない。学習記録は端末の localStorage にだけ保存する
- KJ06-KSD（kj06-ksd.kajims.com）と同じく、アプリのコンテナはホストにポートを公開せず、エッジ Caddy から `edge` ネットワーク越しにだけ到達できる
- コンテナ内 Caddy の設定は `deploy/Caddyfile`。キャッシュ規則とセキュリティヘッダはここで決める（release ブランチに同梱され、変われば VPS で自動的に再読み込みされる）

### キャッシュ規則（`deploy/Caddyfile`）

| パス | Cache-Control | 理由 |
| --- | --- | --- |
| `/assets/*`（実在するファイル） | `public, max-age=31536000, immutable` | ファイル名にハッシュが付くので永続キャッシュしてよい |
| `/assets/*`（実在しない） | `no-store`・404 | 旧ハッシュに index.html を返すと HTML が JS の URL に1年残る事故になる |
| `/sw.js`・`/workbox-*.js`・`/registerSW.js`・`/manifest.webmanifest` | `no-cache` | 新しい版がすぐ端末に届くように |
| それ以外（画面の URL は index.html にフォールバック） | `no-cache` | デプロイ即反映 |

CSP は外部通信をしない前提で `default-src 'self'` に閉じている（外部フォント・解析タグは使わない）。

## 2. 公開 URL

**決定：`https://kj19-awslab.kajims.com/`（サブドメイン直下）**。KJ06-KSD（`kj06-ksd.kajims.com`）と同じ形。

- ビルドは既定のまま（`BASE_PATH=/`）。マニフェストの `start_url`・`scope`、Service Worker の範囲はすべて `/`
- エッジ Caddy に足す設定（TLS 証明書はエッジ Caddy が自動で取る。同じ内容を `deploy/edge-site.caddy` に置いてあり、`deploy/vps/setup.sh` がエッジの Caddyfile に足す）：

```
kj19-awslab.kajims.com {
	encode zstd gzip
	reverse_proxy kj19-awslab-web:80
}
```

- DNS：`kj19-awslab.kajims.com` の A（／AAAA）レコードを VPS に向ける（`kj06-ksd.kajims.com` と同じ向き先）
- 学習記録（localStorage）と保存データはオリジン `https://kj19-awslab.kajims.com` に結びつく。あとから URL を変えると端末側の保存は引き継がれないので、この URL で固定する

将来サブパスへ移す場合に備えて、`BASE_PATH` によるサブパス配信も動く状態を保っている（E2E でも確認し続ける）。

| 形 | ビルド | エッジ Caddy の設定例 |
| --- | --- | --- |
| サブドメイン（**採用**：`kj19-awslab.kajims.com`） | そのまま（`BASE_PATH=/`） | 上の設定 |
| サブパス（参考：`kajims.com/spi/`） | `BASE_PATH=/spi/`（Docker なら `--build-arg BASE_PATH=/spi/`） | `handle_path /spi/* { reverse_proxy kj19-awslab-web:80 }` と `redir /spi /spi/ 308` |

- サブパスのときは、エッジでプレフィックスを外してからコンテナへ渡す（コンテナ側は常に `/` 直下で配信する）
- `BASE_PATH` を変えると、アセット・マニフェスト（`start_url`・`scope`）・Service Worker の範囲・画面のルーティングがすべてそのパスに合わせて出力される
- 公開 URL を途中で変えると、端末に入った PWA と学習記録（localStorage はオリジン単位）は引き継がれない。変える場合は学習記録の「書き出す／読み込む」で移してもらう

## 3. ローカルでの確認手順

```bash
npm ci
npm run validate && npm run verify   # 問題データの検査・検算
npm run build

# (a) いちばん手軽: Vite のプレビュー
npx vite preview                      # http://localhost:4173

# (b) 本番と同じ Caddy の規則で配信（caddy コマンドが必要）
npm run serve:caddy                   # http://localhost:8080

# (b') kajims.com と同じ形（ルート直下とサブパス /spi/ の両方）で E2E テスト（caddy コマンドが必要）
npm run test:e2e:caddy

# (c) 本番と同じコンテナで確認（Docker が必要）
docker compose up --build             # http://localhost:8080
BASE_PATH=/spi/ docker compose --profile subpath up --build   # http://localhost:8081/spi/（エッジ役つき）

# (d) VPS の構成（GitHub・エッジ Caddy・自動更新コンテナ）を docker で再現して、公開の流れを最初から最後まで確かめる
npm run rehearse:vps
```

`npm run rehearse:vps`（`scripts/rehearse-vps.sh`）は、`kj19reh-` で始まる名前のコンテナ・ネットワークを作って終わったら消す。
本物の `scripts/release.sh` と `deploy/vps/setup.sh`（2 回）を実行し、エッジ越しに Playwright の全テストを流したうえで、
自動の切り替え・古い assets の引き継ぎ・Caddyfile の再読み込み・受け付けないリリース・ロールバック・片付け・再起動・
healthcheck・ホスト鍵の固定を OK／NG で確かめる。本番との違いは、土台のイメージ（apk が使えない環境向けに alpine/git + caddy）、
GitHub の代わりの sshd、証明書（`local_certs`）、DNS の確認を飛ばすこと、確認間隔（3 秒）だけ。

オフライン動作の確認：一度ページを開いて Service Worker が有効になったあと、ブラウザの開発者ツールで「オフライン」にして再読み込みし、各分野の問題が開けることを確かめる（E2E テストでも自動で確認する）。

## 4. 機内モード（Wi-Fi・電波なし）で使うための設計

飛行機の中など、通信がまったく無い場所で全機能が動くことを必須要件にしている。

| 仕組み | 内容 |
| --- | --- |
| 全ファイルのプリキャッシュ | 画面・問題データ（全28カテゴリ・2,016問）・アイコン・マニフェストの計44ファイル（約3.8MB）を、初回アクセス時に Service Worker が端末へ保存する。実行時に取りに行くファイルは無い |
| 外部リソースを使わない | フォントは端末の日本語フォント、解析タグ・CDN は使わない（CSP も `'self'` に閉じている） |
| 画面の URL を直接開いても動く | Service Worker の `navigateFallback` で、オフラインでも `/history` などを直接開ける |
| 学習記録は端末内 | localStorage に保存。書き出し（JSON）・読み込みもオフラインで動く |
| 準備完了の表示 | ヘッダー右上に「機内モードOK」（保存済み）／「オフライン準備中…」／「オフライン中」を出す。乗る前に確かめられる |
| 保存の失敗からの回復 | 初回の保存が途中で切れる（空港の Wi-Fi など）とブラウザは Service Worker の登録ごと消すので、通信が戻ったら開いたまま登録し直す（15秒ごと・online・画面表示時） |
| 保存漏れの検査 | `npm run build` の最後に `scripts/check-precache.ts` が、配信ファイルがすべてプリキャッシュに入っているかを確かめる（Workbox はサイズ超過のファイルを黙って外すため） |
| 保存データの消去対策 | 準備完了時に `navigator.storage.persist()` で永続保存を申請し、空き容量不足でブラウザに消されにくくする |
| 更新の扱い | 通信できるときだけ更新を確かめる。解答中は更新の適用（再読み込み）を待つ |

**保存先は「端末」ではなく「開いたブラウザ／ホーム画面のアプリ」ごと**。Safari と Chrome、Safari とホーム画面に追加したアプリ（iPhone）、LINE などのアプリ内ブラウザは、それぞれ別に保存する。準備したのと同じ方法で機内でも開く必要があるので、画面の案内でも常にそう伝える。

利用者向けの手順（ホーム画面にも、開いている環境に合わせて表示する）：
1. iPhone・iPad は、先に「共有」→「ホーム画面に追加」をして、そのアイコンから開く（Safari のタブのままだと、しばらく開かないと保存データが消えることがある）
2. 通信できる場所でページを開いたまま待ち、右上が「機内モードOK」になれば準備完了
3. 機内でも同じ方法（同じブラウザ・同じホーム画面のアイコン）で開く。乗る前にもう一度開いて「機内モードOK」を確かめると安心
4. LINE などのアプリ内ブラウザで開いたときは、Safari や Chrome で開き直してから準備する（共有する URL に `?openExternalBrowser=1` を付けると LINE は外部ブラウザで開く）
5. 学習記録を別のブラウザ・ホーム画面のアプリに移すときは「学習記録」→「書き出す／読み込む」

E2E テスト（`e2e/offline.spec.ts`）で次を確かめている：
- オフラインにする前にブラウザの HTTP キャッシュを消し、以後の読み込みがすべて Service Worker から返る（プリキャッシュ漏れを見逃さない）
- オフラインで再読み込みしても全分野の問題が読める／アプリを閉じてから電波なしで開き直し、各画面の URL を直接開いても使える
- ロゴでホームに戻ってから電波なしで読み込み直しても開ける（サブパス配信でも Service Worker の範囲内）
- 初回の保存が途中で失敗しても、通信が戻れば開いたまま保存し直して「機内モードOK」になる

## 5. 本番に出す（VPS で一度だけ）

ここはオーナーが VPS で行う（このリポジトリの Claude のセッションからは VPS にも kajims.com にも届かない）。
手元の Claude Code（VPS へ ssh できるもの）に「docs/deploy.md の手順で KJ19-AWSLab を本番に出して」と頼んでもよい。

### 5.1 先に DNS（A レコード）

DNS の管理画面で `kj19-awslab.kajims.com` の A レコードを、`kj06-ksd.kajims.com` と同じ IP アドレス（この VPS）に向ける
（`kj06-ksd.kajims.com` に AAAA があれば、AAAA も同じものを足す）。

**DNS を先に済ませる理由**：エッジ Caddy は設定を読み込んだ直後に Let's Encrypt へ証明書を取りに行く。そのとき DNS が
まだ VPS を向いていないと認証に失敗し、取り直しが少しずつ間を空けて繰り返される（失敗が続くと Let's Encrypt の回数制限にもかかる）。
`setup.sh` は DNS を確かめてからエッジに設定を足すので、反映前に実行しても途中で止まるだけで害はない（反映後に再実行する）。

### 5.2 VPS で実行する（コピーして貼り付け）

KJ06 と同じユーザー（docker を使えるユーザー）で実行する。

- **手元の Mac ではなく VPS で実行する**。先に `ssh` で VPS に入り、プロンプトが `〜@MacBook-Air` などではなく VPS の名前になっていることを確かめる
  （Mac で鍵を作って登録しても、VPS からは使えない）
- **(1)〜(4) は順番に 1 つずつ**。(1) と (3) をまとめて貼ると、(2) の GitHub への登録の前に clone が走って `Permission denied (publickey)` になる

```bash
# (1) 読み取り専用のデプロイキーを作る（この VPS が GitHub からこのリポジトリを読むためだけの鍵。パスフレーズなし）
mkdir -p ~/.ssh && chmod 700 ~/.ssh
ssh-keygen -t ed25519 -N '' -C "kj19-awslab-deploy@$(hostname)" -f ~/.ssh/kj19-awslab-deploy
cat ~/.ssh/kj19-awslab-deploy.pub    # ← この 1 行を次の (2) で GitHub に登録する
```

(2) ブラウザで **https://github.com/kajimasamune221-ship-it/KJ19-AWSLab/settings/keys/new** を開き、
Title に `kajims.com VPS（自動更新・読み取り専用）`、Key に上の `.pub` の 1 行を貼る。
**「Allow write access」はオフのまま**「Add key」。（秘密鍵 `~/.ssh/kj19-awslab-deploy` はどこにも貼らない・送らない）

```bash
# (3) GitHub のホスト鍵を固定して clone する（deploy/vps/github_known_hosts と同じ鍵。指紋は
#     SHA256:+DiY3wvvV6TuJJhbpZisF/zLDA0zPMSvHdkr4UvCOqU。https://docs.github.com/ja/authentication/keeping-your-account-and-data-secure/githubs-ssh-key-fingerprints で確認できる）
echo 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl' > ~/.ssh/kj19-awslab-known_hosts
export GIT_SSH_COMMAND="ssh -i $HOME/.ssh/kj19-awslab-deploy -o IdentitiesOnly=yes -o UserKnownHostsFile=$HOME/.ssh/kj19-awslab-known_hosts -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519"
git clone git@github.com:kajimasamune221-ship-it/KJ19-AWSLab.git ~/kj19-awslab
cd ~/kj19-awslab
git config core.sshCommand "$GIT_SSH_COMMAND"    # 以後の git pull も同じ鍵・同じホスト鍵で

# (4) セットアップ（何度実行してもよい。済んだ手順は「変更なし」で飛ばす）
./deploy/vps/setup.sh
```

release ブランチがまだ無いと (4) は「release ブランチを読めません」で止まる。その場合は Claude に「`npm run release` して」と頼み、終わったら (4) をもう一度実行する。

### 5.3 setup.sh がすること

| 段階 | 内容 |
| --- | --- |
| 1. 事前確認 | docker・docker compose・curl・`edge` ネットワークがあるか |
| 2. デプロイキー | `~/.ssh/kj19-awslab-deploy`（`DEPLOY_KEY_PATH` で変更可）があるか、権限 600 か。コンテナのイメージを作り、その中から固定したホスト鍵で release ブランチを一時ディレクトリへ clone して、取り込むときと同じ検査（`kj19-check-release`）まで試す。ここで止まったときは、動いている配信（手動配信のコンテナなど）には触れていない |
| 3. 設定 | `deploy/vps/.env`（鍵のパス・取得元・確認間隔など。git には入れない）を書く。同じなら書かない |
| 4. 同名のコンテナ | `edge` 上の `kj19-awslab-web` を調べる。手動配信（5.8）のコンテナなら置き換えると知らせて確認（置き換えてから新しいコンテナが配信を始めるまで、ふつう 1 分以内は止まる）、別のプロジェクトのものなら止める |
| 5. 起動 | `docker compose -f deploy/vps/compose.yml up -d --build`（プロジェクト名 `kj19-awslab`・コンテナ名 `kj19-awslab-web`） |
| 6. healthy | 最初のリリースを取り込み、配信と自動更新ループが動くまで待つ。healthy にならず、4 で手動配信のコンテナを置き換えていたときは、手動配信に戻すコマンドを表示する |
| 7. エッジから届くか | エッジ Caddy（ホストの 443 番を持つコンテナ）の中から `http://kj19-awslab-web/` |
| 8. DNS | `kj19-awslab.kajims.com` が `kj06-ksd.kajims.com` と同じアドレスか。違えば DNS の指示を出して止まる |
| 9. エッジの設定 | エッジが起動時に読んだ Caddyfile（起動コマンドの `--config`。無ければ `caddy run` の既定）と、そのホスト側のマウント元を調べ、エッジの中から見た中身とホストのファイルが同じか確かめる（違えば何も触らずに止まる）。`kj19-awslab.kajims.com` が無ければ、`deploy/edge-site.caddy` を見せて確認し、バックアップ（`deploy/vps/backups/`）を取ってから末尾に `>>` で足す（ファイルを置き換えないので 1 ファイルだけのマウントでもそのまま見える）→ 足した中身がエッジの中から見えるか → エッジ内で同じファイルを `caddy validate` → `caddy reload`。どこかで失敗したら中身を元に戻して止まる |
| 確認 | 証明書が取れるのを待ち、`curl --resolve kj19-awslab.kajims.com:443:127.0.0.1` で、トップが 200（`<div id="root">`）・`sw.js` が `Cache-Control: no-cache`・CSP あり・`/assets/__missing__.js` が 404・証明書が有効、を確かめる |

最後に公開 URL と運用のコマンドを表示する。2 回目以降は「今回の変更: なし」になる。
確認なしで進めるときは `ASSUME_YES=1 ./deploy/vps/setup.sh`。エッジを自動で見つけられないときは `EDGE_CONTAINER=名前`・`EDGE_CADDYFILE=ホスト側のパス` で指定する
（エッジが読んでいるファイルのコンテナ内のパスを起動コマンドから読み取れないときは、`EDGE_CADDYFILE_IN=コンテナ内のパス` も。
`docker inspect -f '{{.Path}} {{.Args}}' <エッジのコンテナ>` の `--config` の値）。

**注意**：エッジの Caddyfile は VPS の `/home/ubuntu/KJ01-stockgame/Caddyfile`（KJ01 のリポジトリの `Caddyfile`。コンテナ
`kj01-stockgame-caddy-1` が `/etc/caddy/Caddyfile` として読む）。KJ01 を rsync などで配るときにこのファイルを丸ごと上書きすると、
kj19-awslab.kajims.com の設定が消える（消えたら `setup.sh` を再実行すれば戻る）。KJ01 のリポジトリの `Caddyfile` にも同じブロック
（`deploy/edge-site.caddy`）を入れておき、rsync では `--exclude Caddyfile` にする（KJ01 の Caddyfile の冒頭の注意書きと同じ）。

### 5.4 更新のしかた（公開後）

1. main で変更をコミットし、`npm run check`（画面・配信まわりなら E2E も）に通して push する
2. `npm run release`：前提（main・作業ツリーがきれい・origin/main と一致・`BASE_PATH` なし）→ `deploy/Caddyfile` を VPS と同じ検査に
   かける → `npm run check` → E2E（`caddy` があれば `test:e2e:caddy`）→ `dist` を作り直す → `site/`・`Caddyfile`・`RELEASE.json`・`README.md`
   だけの公開ツリーを組み立て、もう一度 VPS と同じ検査にかける → 1 コミットにして release ブランチへ `--force-with-lease` で push
   （毎回置き換えるのでリポジトリは大きくならない）
   - VPS と同じ検査：`deploy/vps/bin/kj19-check-release` を、VPS と同じ版の Caddy（`deploy/vps/Dockerfile` の `BASE_IMAGE` を docker で）で動かす。
     docker が使えなければ `CADDY`（または `caddy` コマンド）で動かし、どちらも無ければ公開しない
   - `--dry-run`：push だけしない（組み立てたツリーの場所を表示）。`--skip-e2e`：非常時だけ（大きな警告が出る）
3. VPS の自動更新コンテナが 5 分以内に気づいて取り込み、検査に通れば切り替える。端末の PWA は次に開いたときに更新される

release ブランチは自動生成。手で編集・push しない。

### 5.5 運用のコマンド（VPS で）

| したいこと | コマンド |
| --- | --- |
| 状態を見る（公開中のリリース・最後の確認・エラー・保存しているリリース） | `docker exec kj19-awslab-web kj19-status` |
| いますぐ更新を確かめる | `docker exec kj19-awslab-web kj19-update` |
| 1 つ前のリリースに戻す | `docker exec kj19-awslab-web kj19-rollback` |
| 戻したのを解除する（release ブランチの最新を再び適用） | `docker exec kj19-awslab-web kj19-rollback --clear` |
| 受け付けなかったリリースをもう一度試す | `docker exec kj19-awslab-web kj19-update --retry` |
| ログ | `docker logs -f kj19-awslab-web` |
| 止める（公開データはボリュームに残る） | `cd ~/kj19-awslab && docker compose -f deploy/vps/compose.yml down` |
| deploy/vps/ を更新する | `cd ~/kj19-awslab && git pull && ./deploy/vps/setup.sh` |

`kj19-rollback` で戻したリリースは、release ブランチがそれのままでも自動更新で再適用しない。新しいリリースを出せば普通に適用する。

自動更新の中身（`deploy/vps/bin/kj19-update`）：`git ls-remote` で release ブランチを確かめ、変わっていれば浅く clone →
`.git` を消す → 検査（`deploy/vps/bin/kj19-check-release`。`site/index.html`・`site/sw.js`・`site/manifest.webmanifest`・`Caddyfile` がある、
通常のファイルだけ、Caddyfile の決まり、`caddy validate`）→ 1 つ前のリリース自身の `site/assets/*` のうち新しい方に無いものを引き継ぐ
（開いたままの古いタブが古いハッシュのファイルを読みに来ても 404 にしない。引き継ぐのは 1 世代だけなので溜まらない）→
`/live/releases/<sha>` へ移す → `current` のシンボリックリンクを不可分に置き換える → Caddyfile が変わったときだけ `caddy reload`
（失敗したら元に戻し、そのリリースは適用しない）→ 公開中・1 つ前を含めて 3 件まで残して片付ける。
状態は `/live/state/`、ログは 1 行ずつ日本時間つきで `docker logs` に出る。
Caddy はコンテナの起動処理（`kj19-entrypoint`）が見張っていて、公開中のリリースの Caddyfile で起動できない（`caddy validate` は通るが
待ち受けられないなど）ときは、そのリリースを適用しない印を付けて 1 つ前に戻す。戻せるものが無い（初回など）ときは配信を止めたまま、
自動更新ループが次のリリースを取り込むのを待つ（直したリリースを出せば、次の確認で取り込んで配信を始める）。

### 5.6 安全のための設計

- **VPS は静的ファイルを取り込むだけ**：release ブランチの中身（ビルド済みの HTML・JS・JSON と Caddyfile）を置き換えて、
  Caddy に再読み込みさせるだけ。VPS では npm install・ビルド・リポジトリのスクリプトを一切実行しない
- **入ってくる鍵を置かない**：VPS が GitHub を読みに行く（pull）だけなので、GitHub にもこのリポジトリの Claude のセッションにも、
  VPS に入るための鍵・パスワードは置かない。VPS 側の鍵は**このリポジトリだけを読める読み取り専用デプロイキー**で、
  GitHub のホスト鍵は 1 本に固定している（`deploy/vps/github_known_hosts`・`StrictHostKeyChecking=yes`）
- **リリースの検査**：シンボリックリンクなど通常のファイル以外を含むもの、Caddyfile で `import`・`reverse_proxy` などの中継
  （edge ネットワークの別アプリに届いてしまう）・`{file.*}`・`{$SITE_ROOT}` そのもの以外の `root`（`..` やプレースホルダーで外へ出るもの）・
  root を書き換える `vars`・外に開いた管理 API を使うものは受け付けない。同じ検査（`kj19-check-release`）を `npm run release` も push の前に行う。
  release ブランチで自動反映される設定は `Caddyfile`（静的配信の規則）だけ
- **コンテナの制限**：ホストにポートを公開しない（edge ネットワークの中だけ）、ルートファイルシステムは読み取り専用、権限は
  80 番での待ち受けとデプロイキーの読み取りの分だけ（`cap_drop: ALL` ＋ `NET_BIND_SERVICE`・`DAC_OVERRIDE`）、
  `no-new-privileges`、メモリ 192MB・プロセス 128 まで。Caddy の管理 API はコンテナ内の localhost だけ。KJ06 のコンテナやデータには触れない
- **インフラは自動で変えない**：`deploy/vps/`（Dockerfile・compose.yml・更新スクリプト）の変更は自動では反映されない。
  VPS で `git pull` → `./deploy/vps/setup.sh` を手で実行したときだけ変わる（その前に `npm run rehearse:vps` で確かめる）
- 公開できるのは main（と release）へ push できる人（オーナーと Claude）だけ

### 5.7 困ったとき

| 症状 | 見るところ・直し方 |
| --- | --- |
| setup.sh が [2/9] で「release ブランチを読めません」 | 公開鍵を GitHub に登録したか（5.2 の (2)・Allow write access はオフ）、release ブランチがあるか（Claude に `npm run release` を頼む）、VPS から github.com の 22 番に出られるか |
| setup.sh が [2/9] で「受け付けません」（検査に通りません） | release ブランチの中身を VPS の検査が受け付けない。表示された理由を Claude に伝えて直してもらい（`npm run release` し直す）、setup.sh を再実行する。動いている配信には触れていない |
| [6/9] で healthy にならない | `docker logs kj19-awslab-web`・`docker exec kj19-awslab-web kj19-status`。最初のリリースを取り込めるまで 30 秒おきにやり直している。Caddy が起動できないリリースだったときは、それを適用しない印を付けて次のリリースを待っている（直したリリースを出せば取り込む）。手動配信から置き換えていたなら、setup.sh が表示する手動配信に戻すコマンドで先に戻しておける |
| [8/9] で DNS の指示が出て止まる | 5.1 の A レコードを足し、反映されたら再実行（`getent ahostsv4 kj19-awslab.kajims.com` で確認できる） |
| [9/9] でエッジの Caddyfile が見つからない・中身が一致しない・書けない | `EDGE_CONTAINER=名前 EDGE_CADDYFILE=ホスト側のパス ./deploy/vps/setup.sh`（エッジが起動時に読んだファイル。コンテナ内のパスを読み取れないときは `EDGE_CADDYFILE_IN=コンテナ内のパス` も）。書き込めなければ `sudo` で再実行するか、表示されたブロックを手で足して `docker exec <エッジのコンテナ> caddy reload --config <エッジのコンテナ内の Caddyfile のパス> --adapter caddyfile` |
| 証明書が取れない（確認で HTTPS につながらない） | DNS の反映を待つ。`docker logs <エッジ> 2>&1 \| grep kj19-awslab` で Let's Encrypt のエラーを見る。時間をおいて setup.sh を再実行 |
| release したのに切り替わらない | `docker exec kj19-awslab-web kj19-status` の「受け付けなかったリリース」「直近のエラー」「適用しない（ロールバック中）」。すぐ確かめるなら `docker exec kj19-awslab-web kj19-update` |
| 公開後に不具合が見つかった | まず `docker exec kj19-awslab-web kj19-rollback`（すぐ 1 つ前に戻る）。直したら `npm run release`（新しいリリースは普通に適用される） |
| `kj19-rollback` が「状態を書き込めない」で止まる | VPS のディスクがいっぱい（`df -h`）。何も変えずに止まっているので、空きを作ってからもう一度 `docker exec kj19-awslab-web kj19-rollback` |
| `npm run release` が「deploy/Caddyfile を VPS が受け付けません」で止まる | push する前に止まっている（本番は変わらない）。表示された理由（`deploy/vps/bin/kj19-check-release` の決まり）に合わせて `deploy/Caddyfile` を直す |
| GitHub のホスト鍵が変わった | GitHub の公式ページで新しい指紋を確かめ、`deploy/vps/github_known_hosts` と VPS の `~/.ssh/kj19-awslab-known_hosts` を更新 → `git pull` → `setup.sh` |
| KJ01 などのデプロイ後に kj19-awslab.kajims.com がつながらない | エッジの Caddyfile（`/home/ubuntu/KJ01-stockgame/Caddyfile`）が上書きされて kj19 のブロックが消えた。setup.sh を再実行し、KJ01 のリポジトリの Caddyfile にもブロックを足す |

### 5.8 手動配信（予備）

自動更新を使わずに、VPS でビルドして配信することもできる（リポジトリ直下の `Dockerfile`・`compose.yml` + `compose.prod.yml`。
同じプロジェクト名 `kj19-awslab` の同じ `web` サービスなので、どちらかで up するとコンテナが置き換わる）。VPS でビルド（npm ci）を
実行することになるので、ふだんは使わない。

```bash
cd ~/kj19-awslab
docker compose -f deploy/vps/compose.yml down                                   # 自動更新を止める（公開データは残る）
docker compose -p kj19-awslab -f compose.yml -f compose.prod.yml up -d --build      # 手動配信（BASE_PATH は指定しない）
# 自動更新に戻す（setup.sh が手動配信のコンテナを見つけて置き換える）
./deploy/vps/setup.sh
```

本番 URL に対して E2E を流す（機内モードのテストを含む）：`E2E_BASE_URL=https://kj19-awslab.kajims.com/ npm run test:e2e`

`vercel.json` は Vercel に置く場合の SPA リライト設定として残してある（kajims.com で自前配信するなら使わない）。
