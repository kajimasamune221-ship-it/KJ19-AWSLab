#!/usr/bin/env bash
# 本番（kajims.com の VPS）の配信と自動更新を docker でローカルに再現して、最初から最後まで確かめる。
#   npm run rehearse:vps                 （ポート 18190・18543 と kj19reh- の名前を使うので、同時に 2 つ走らせない）
#   REH_SKIP_E2E=1 npm run rehearse:vps  Playwright を飛ばす（試行錯誤用。最終確認では使わない）
#   KEEP_REHEARSAL=1 npm run rehearse:vps  終わってもコンテナなどを消さない（調べる用）
#
# 再現するもの（docker の名前はすべて kj19reh- で始まり、終わったら消す）:
#   kj19reh-net   … edge ネットワークの代わり
#   kj19reh-git   … GitHub の代わり（sshd + git-shell。登録したデプロイキーだけを受け付ける。ホスト鍵は固定）
#   kj19reh-edge  … エッジ Caddy の代わり（local_certs で TLS。E2E 用に http の口も持つ。Caddyfile は 1 ファイルの bind）
#   kj19reh-web   … deploy/vps/setup.sh が立てる自動更新コンテナ（compose プロジェクト kj19reh-vps）
#   kj19reh-edge2 … Caddyfile を既定でない場所（--config /srv/edge/Caddyfile）から読むエッジ（setup.sh のエッジ検出用）
#   kj19reh-web2  … Caddy が起動できない Caddyfile を確かめる、2 台目の自動更新コンテナ
#   開発側の checkout（npm run release を走らせる）と VPS 側の checkout（setup.sh を走らせる）は別々の一時ディレクトリ
# ホストに ssh-keygen が無い環境でも動くように、ssh-keygen は alpine/git イメージのものを使う。
#
# 本番との違い: 土台のイメージ（apk が使えないので alpine/git + caddy のバイナリ。BASE_IMAGE）、GitHub のホスト鍵
# （リハーサルの git サーバーの鍵に差し替え）、DNS の確認（SKIP_DNS_CHECK=1）、証明書（Let's Encrypt ではなく local_certs）、
# 確認間隔（INTERVAL=3 秒）。
set -euo pipefail
cd "$(dirname "$0")/.."
REPO="$(pwd)"

P=kj19reh
NET="$P-net"
GIT_CT="$P-git"
EDGE_CT="$P-edge"
WEB_CT="$P-web"
PROJECT="$P-vps"
BASE_IMG="$P-base:latest"
VPS_IMG="$P-vps-auto-update"
GIT_IMG="${REH_GIT_IMAGE:-mirror.gcr.io/alpine/git:latest}"
CADDY_IMG="${REH_CADDY_IMAGE:-caddy:2.10-alpine}"
HTTP_PORT="${REH_HTTP_PORT:-18190}"
HTTPS_PORT="${REH_HTTPS_PORT:-18543}"
INTERVAL=3
KEEP=3
DOMAIN=kj19-awslab.kajims.com
REPO_URL="git@$GIT_CT:/srv/git/KJ19-AWSLab.git"

WORK="$(mktemp -d "${TMPDIR:-/tmp}/kj19reh.XXXXXX")"
DEV="$WORK/dev"          # 開発側（Claude のセッション）の checkout
VPSCO="$WORK/vps"        # VPS 側の checkout
BARE="$WORK/git/srv/KJ19-AWSLab.git"
KEY="$WORK/keys/deploy"  # 読み取り専用デプロイキーの代わり
CACERT="$WORK/edge/root.crt"
mkdir -p "$WORK/bin" "$WORK/keys" "$WORK/git/srv" "$WORK/git/hostkey" "$WORK/edge" "$WORK/trees" "$WORK/logs"

RESULTS=()
NG=0
say() { printf '\n\033[1m== %s ==\033[0m\n' "$*"; }
pass() {
  RESULTS+=("OK  $1")
  printf '\033[32mOK\033[0m  %s\n' "$1"
}
fail() {
  RESULTS+=("NG  $1${2:+（$2）}")
  printf '\033[31mNG\033[0m  %s%s\n' "$1" "${2:+（$2）}"
  NG=1
}
assert() {
  local name="$1"
  shift
  if "$@"; then pass "$name"; else fail "$name"; fi
}
abort() {
  fail "$1" "${2:-}"
  exit 1
}

# ---- 後片付け（自分で作ったものだけ消す）-------------------------------------------------------
compose_vps() {
  (cd "$VPSCO" && DEPLOY_KEY_PATH="$KEY" COMPOSE_PROJECT_NAME="$PROJECT" KJ19_IMAGE="$VPS_IMG" \
    KJ19_CONTAINER="$WEB_CT" EDGE_NETWORK="$NET" docker compose -f deploy/vps/compose.yml "$@")
}
docker_cleanup() {
  local ids=() vols=()
  mapfile -t ids < <({
    docker ps -aq --filter "name=^$P-"
    docker ps -aq --filter "label=com.docker.compose.project=$PROJECT"
  } | sort -u)
  if ((${#ids[@]} > 0)); then
    # alpine/git の VOLUME /git のような匿名ボリュームも一緒に消す
    mapfile -t vols < <(docker inspect -f '{{range .Mounts}}{{if eq .Type "volume"}}{{.Name}}{{"\n"}}{{end}}{{end}}' "${ids[@]}" 2>/dev/null | grep -v '^$' | sort -u || true)
    docker rm -f -v "${ids[@]}" >/dev/null 2>&1 || true
    if ((${#vols[@]} > 0)); then docker volume rm "${vols[@]}" >/dev/null 2>&1 || true; fi
  fi
  docker volume ls -q --filter "label=com.docker.compose.project=$PROJECT" | xargs -r docker volume rm >/dev/null 2>&1 || true
  docker network rm "$NET" >/dev/null 2>&1 || true
  docker rmi "$VPS_IMG" "$P-vps-pinned-check" "$BASE_IMG" >/dev/null 2>&1 || true
}
cleanup() {
  local rc=$?
  if [[ "${KEEP_REHEARSAL:-0}" == "1" ]]; then
    echo "KEEP_REHEARSAL=1: コンテナと作業ディレクトリを残しました（$WORK）"
  else
    docker_cleanup
    rm -rf "$WORK"
  fi
  echo
  echo "== リハーサルの結果 =="
  printf '%s\n' "${RESULTS[@]}"
  if ((NG != 0 || rc != 0)); then
    echo "NG があります（または途中で止まりました: 終了コード $rc）"
    exit 1
  fi
  echo "すべて OK"
}
trap cleanup EXIT

# ---- 小道具 --------------------------------------------------------------------------------
http_code() { curl -s --noproxy '*' -o /dev/null -w '%{http_code}' --max-time 10 "http://127.0.0.1:$HTTP_PORT$1" || true; }
http_body() { curl -s --noproxy '*' --max-time 10 "http://127.0.0.1:$HTTP_PORT$1" || true; }
http_header() {
  curl -s --noproxy '*' -D - -o /dev/null --max-time 10 "http://127.0.0.1:$HTTP_PORT$1" | tr -d '\r' |
    awk -v h="$(printf '%s' "$2" | tr 'A-Z' 'a-z')" -F': ' 'tolower($1) == h { print substr($0, length($1) + 3) }' || true
}
https_curl() { curl -sS --noproxy '*' --max-time 10 --resolve "$DOMAIN:$HTTPS_PORT:127.0.0.1" --cacert "$CACERT" "$@"; }
vps_exec() { docker exec "$WEB_CT" "$@"; }
live_sha() { vps_exec sh -c 'readlink /live/current' 2>/dev/null | sed 's|.*/||' || true; }
state() { vps_exec sh -c "cat /live/state/$1 2>/dev/null" || true; }
now() { date +%s.%N; }
elapsed() { awk -v a="$1" -v b="$(now)" 'BEGIN { printf "%.1f", b - a }'; }
wait_for() { # wait_for 秒 コマンド...
  local limit="$1" start="$SECONDS"
  shift
  until "$@" >/dev/null 2>&1; do
    if ((SECONDS - start >= limit)); then return 1; fi
    sleep 0.5
  done
}
is_live() { [[ "$(live_sha)" == "$1" ]]; }
is_healthy() { [[ "$(docker inspect -f '{{.State.Health.Status}}' "$WEB_CT" 2>/dev/null)" == "healthy" ]]; }
# grep -q をパイプの後ろに置くと、先に終わった grep のせいで前のコマンドが SIGPIPE になり pipefail で失敗扱いになる。
# 出力をいったん受け取ってから調べる
has() { grep -q -- "$1" <<<"$2"; }
status_has() { has "$1" "$(vps_exec kj19-status 2>&1)"; }
logs_have() { has "$1" "$(docker logs "$WEB_CT" 2>&1)"; }
alias_count() { # edge ネットワークで kj19-awslab-web という名前を持つコンテナの数
  local n=0 cid cids=()
  mapfile -t cids < <(docker network inspect -f '{{range $id, $c := .Containers}}{{$id}}{{"\n"}}{{end}}' "$NET" | grep -v '^$')
  for cid in "${cids[@]}"; do
    if [[ " $(docker inspect -f "{{with index .NetworkSettings.Networks \"$NET\"}}{{range .Aliases}}{{.}} {{end}}{{end}}" "$cid") " == *" kj19-awslab-web "* ]]; then
      n=$((n + 1))
    fi
  done
  echo "$n"
}
is_code() { [[ "$(http_code "$1")" == "$2" ]]; }
is_rejected() { [[ "$(state rejected)" == "$1" ]]; }

# 公開ツリー（release ブランチの中身）を 1 コミットにして、release.sh と同じやり方で release ブランチへ push する
publish_tree() { # publish_tree ツリー 名前 → sha を出力
  local tree="$1" label="$2" g="$WORK/pub-$2" expected
  rm -rf "$g"
  cp -a "$tree" "$g"
  git -C "$g" init -q
  git -C "$g" symbolic-ref HEAD refs/heads/release
  git -C "$g" add -A
  git -C "$g" -c commit.gpgsign=false -c user.name=rehearsal -c user.email=rehearsal@example.invalid \
    commit -q -m "chore(release): rehearsal $label"
  expected="$(git ls-remote --heads "$BARE" refs/heads/release | cut -f1)"
  git -C "$g" -c push.negotiate=false push -q --force-with-lease="refs/heads/release:$expected" "$BARE" HEAD:refs/heads/release
  git -C "$g" rev-parse HEAD
}
derive_tree() { # derive_tree 元 新 → 元のコピーを作り、RELEASE.json の件名を変える
  rm -rf "$WORK/trees/$2"
  cp -a "$WORK/trees/$1" "$WORK/trees/$2"
  sed -i "s/^  \"source_subject\": .*/  \"source_subject\": \"rehearsal $2\",/" "$WORK/trees/$2/RELEASE.json"
}

# ---- 0. 前提 ---------------------------------------------------------------------------------
say "0. 前提（docker・イメージ）"
docker info >/dev/null 2>&1 || abort "docker が使える"
for img in "$CADDY_IMG" "$GIT_IMG"; do
  docker image inspect "$img" >/dev/null 2>&1 || docker pull -q "$img" >/dev/null || abort "イメージ $img がある"
done
docker_cleanup # 前回の途中で止まった残り
echo "作業ディレクトリ: $WORK"

# ssh-keygen（ホストに無いので alpine/git のものを使う）
cat >"$WORK/bin/ssh-keygen" <<EOF
#!/usr/bin/env bash
exec docker run --rm -v "$WORK:$WORK" -w "\$PWD" --entrypoint ssh-keygen "$GIT_IMG" "\$@"
EOF
chmod +x "$WORK/bin/ssh-keygen"
export PATH="$WORK/bin:$PATH"

# ---- 1. リハーサル用の土台イメージ（alpine/git + caddy）-------------------------------------------
say "1. 土台イメージ $BASE_IMG（alpine/git + caddy のバイナリ・mime.types・XDG の設定）"
mkdir -p "$WORK/base"
cat >"$WORK/base/Dockerfile" <<EOF
FROM $CADDY_IMG AS caddy
FROM $GIT_IMG
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
COPY --from=caddy /etc/mime.types /etc/mime.types
ENV XDG_CONFIG_HOME=/config XDG_DATA_HOME=/data
ENTRYPOINT []
CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
EOF
docker build -q -t "$BASE_IMG" "$WORK/base" >/dev/null || abort "土台イメージを作れる"
pass "土台イメージを作った（$BASE_IMG）"

# ---- 2. 鍵・「GitHub」・2 つの checkout ----------------------------------------------------------
say "2. デプロイキー・GitHub の代わり（bare リポジトリ + sshd）・開発側と VPS 側の checkout"
(cd "$WORK/keys" && ssh-keygen -q -t ed25519 -N '' -C kj19-awslab-deploy -f "$KEY") >/dev/null
(cd "$WORK/keys" && ssh-keygen -q -t ed25519 -N '' -C not-registered -f "$WORK/keys/other") >/dev/null
(cd "$WORK/git/hostkey" && ssh-keygen -q -t ed25519 -N '' -C kj19reh-git -f "$WORK/git/hostkey/ssh_host_ed25519_key") >/dev/null
# VPS では一般ユーザーが作った鍵（root 以外の持ち主・600）を、コンテナの root が読む
chown 1000:1000 "$KEY" && chmod 600 "$KEY"
[[ -s "$KEY" && -s "$KEY.pub" ]] || abort "デプロイキーを作れる"

# 開発側: 作業ツリーそのまま（コミット前の変更も含む）を 1 コミットにして main として push する
mkdir -p "$DEV"
git ls-files -co --exclude-standard -z | tar --null --ignore-failed-read -T - -cf - 2>/dev/null | tar -xf - -C "$DEV"
ln -s "$REPO/node_modules" "$DEV/node_modules"
git init -q --bare "$BARE"
git -C "$BARE" symbolic-ref HEAD refs/heads/main
git -C "$DEV" init -q
git -C "$DEV" symbolic-ref HEAD refs/heads/main
git -C "$DEV" add -A
git -C "$DEV" -c commit.gpgsign=false -c user.name=rehearsal -c user.email=rehearsal@example.invalid commit -q -m "rehearsal snapshot"
git -C "$DEV" remote add origin "$BARE"
git -C "$DEV" -c push.negotiate=false push -q origin main

# VPS 側: main を clone して、GitHub のホスト鍵だけをリハーサルの git サーバーの鍵に差し替える
git clone -q "$BARE" "$VPSCO"
{
  echo "# リハーサル用（scripts/rehearse-vps.sh が差し替えた）"
  echo "$GIT_CT $(cut -d' ' -f1-2 "$WORK/git/hostkey/ssh_host_ed25519_key.pub")"
} >"$VPSCO/deploy/vps/github_known_hosts"

docker network create "$NET" >/dev/null
docker run -d --name "$GIT_CT" --network "$NET" \
  -v "$WORK/git/srv:/srv/git:ro" -v "$WORK/git/hostkey:/hostkey:ro" -v "$KEY.pub:/deploy.pub:ro" \
  --entrypoint sh "$GIT_IMG" -c '
    set -e
    id git >/dev/null 2>&1 || adduser -D -h /home/git -s /usr/bin/git-shell git
    sed -i "s/^git:!/git:*/" /etc/shadow
    mkdir -p /home/git/.ssh
    printf "restrict %s\n" "$(cat /deploy.pub)" >/home/git/.ssh/authorized_keys
    chown -R git:git /home/git/.ssh && chmod 700 /home/git/.ssh && chmod 600 /home/git/.ssh/authorized_keys
    git config --system safe.directory "*"
    cp /hostkey/ssh_host_ed25519_key /etc/ssh/ && chmod 600 /etc/ssh/ssh_host_ed25519_key
    exec /usr/sbin/sshd -D -e -o HostKey=/etc/ssh/ssh_host_ed25519_key -o PasswordAuthentication=no \
      -o KbdInteractiveAuthentication=no -o AllowUsers=git
  ' >/dev/null
sleep 1
[[ "$(docker inspect -f '{{.State.Running}}' "$GIT_CT")" == "true" ]] || {
  docker logs "$GIT_CT" 2>&1 | tail -n 5
  abort "GitHub の代わり（sshd）が動く"
}
pass "GitHub の代わり（$GIT_CT: sshd + git-shell、デプロイキーだけを受け付ける）"

# ---- 3. 最初のリリース（本物の scripts/release.sh）-----------------------------------------------
say "3. 開発側で npm run release（本物の scripts/release.sh。E2E は 7 でエッジ越しに流す）"
if (cd "$DEV" && touch stray.txt && bash scripts/release.sh --skip-e2e >"$WORK/logs/release-dirty.log" 2>&1); then
  fail "release.sh は作業ツリーが汚れていると止まる"
else
  assert "release.sh は作業ツリーが汚れていると止まる" grep -q 'コミットしていない変更' "$WORK/logs/release-dirty.log"
fi
rm -f "$DEV/stray.txt"
if (cd "$DEV" && RELEASE_COMMIT_FOOTER="Rehearsal-Footer: yes" bash scripts/release.sh --skip-e2e >"$WORK/logs/release-v1.log" 2>&1); then
  pass "release.sh（npm run check → 本番ビルド → release ブランチへ push）が通る"
else
  tail -n 20 "$WORK/logs/release-v1.log"
  abort "release.sh（npm run check → 本番ビルド → release ブランチへ push）が通る"
fi
V1="$(git -C "$BARE" rev-parse refs/heads/release)"
DEV_HEAD="$(git -C "$DEV" rev-parse HEAD)"
release_shape_ok() {
  [[ "$(git -C "$BARE" rev-list --count release)" == 1 ]] &&
    [[ "$(git -C "$BARE" ls-tree --name-only release | tr '\n' ' ')" == "Caddyfile README.md RELEASE.json site " ]]
}
release_message_ok() {
  local m
  m="$(git -C "$BARE" log -1 --format=%B release)"
  grep -q '^chore(release): publish ' <<<"$m" && grep -qx "Source commit: $DEV_HEAD" <<<"$m" &&
    grep -qx 'Rehearsal-Footer: yes' <<<"$m"
}
release_json_ok() {
  # 問題数は、公開したコミットの src/data/questions/*.json の合計と一致すること
  git -C "$BARE" show release:RELEASE.json | DEV_HEAD="$DEV_HEAD" DEV="$DEV" node -e '
    const fs = require("fs")
    const r = JSON.parse(fs.readFileSync(0, "utf8"))
    const root = `${process.env.DEV}/src/data/questions`
    const files = fs.readdirSync(root).filter((f) => f.endsWith(".json"))
    const total = files.reduce((s, f) => s + JSON.parse(fs.readFileSync(`${root}/${f}`, "utf8")).length, 0)
    const ok = r.source_commit === process.env.DEV_HEAD && total > 0 && r.questions_total === total &&
      Object.keys(r.questions_by_unit).length === files.length && /^v\d+/.test(r.node_version) && !!r.built_at
    process.exit(ok ? 0 : 1)'
}
assert "release ブランチは 1 コミットだけ（site/・Caddyfile・RELEASE.json・README.md）" release_shape_ok
assert "リリースコミットの件名・元コミット・フッター" release_message_ok
assert "RELEASE.json に元コミット・問題数（単元ごと・合計）・ビルド日時・Node の版がある" release_json_ok
assert "release.sh は VPS と同じ検査を docker の $CADDY_IMG（VPS と同じ版の Caddy）で行う" \
  grep -q "リリースの検査: docker の $CADDY_IMG" "$WORK/logs/release-v1.log"
mkdir -p "$WORK/trees/v1"
git -C "$BARE" archive release | tar -x -C "$WORK/trees/v1"

say "3b. release.sh は VPS が受け付けない deploy/Caddyfile（snippet の import）を、push する前（npm run check より前）に止める"
cp "$DEV/deploy/Caddyfile" "$WORK/Caddyfile.orig"
{
  printf '(reh_headers) {\n\theader X-Reh "1"\n}\n\n'
  sed 's/^\tencode zstd gzip$/&\n\timport reh_headers/' "$WORK/Caddyfile.orig"
} >"$DEV/deploy/Caddyfile"
git -C "$DEV" -c commit.gpgsign=false -c user.name=rehearsal -c user.email=rehearsal@example.invalid \
  commit -qam "rehearsal: import a snippet in deploy/Caddyfile"
git -C "$DEV" -c push.negotiate=false push -q origin main
if (cd "$DEV" && bash scripts/release.sh --skip-e2e >"$WORK/logs/release-import.log" 2>&1); then
  fail "release.sh は import を使う deploy/Caddyfile を止める" "push してしまった"
else
  assert "release.sh は import を使う deploy/Caddyfile を止める（VPS と同じ理由を表示）" grep -q 'import は使えません' "$WORK/logs/release-import.log"
fi
assert "そのとき release ブランチは v1 のまま（push していない）" test "$(git -C "$BARE" rev-parse refs/heads/release)" = "$V1"
assert "npm run check より前に止まる" bash -c "! grep -q '==> npm run check' '$WORK/logs/release-import.log'"
git -C "$DEV" reset -q --hard "$DEV_HEAD"
git -C "$DEV" -c push.negotiate=false push -q -f origin main

# ---- 4. エッジ Caddy と、手動配信のコンテナ（置き換えられる側）--------------------------------------
say "4. エッジ Caddy（local_certs）と、すでに動いている手動配信のコンテナ"
cat >"$WORK/edge/Caddyfile" <<EOF
# リハーサル用のエッジ Caddy（kajims.com のエッジの代わり）。管理 API は既定（localhost:2019）のまま
{
	local_certs
}

# E2E 用の http の口（ホストの 127.0.0.1:$HTTP_PORT）
http://:8090 {
	reverse_proxy kj19-awslab-web:80
}

# 同じエッジに載っている別のアプリ（KJ06 の代わり）
other.kajims.test {
	respond "other app"
}
EOF
docker run -d --name "$EDGE_CT" --network "$NET" -p "127.0.0.1:$HTTP_PORT:8090" -p "127.0.0.1:$HTTPS_PORT:443" \
  -v "$WORK/edge/Caddyfile:/etc/caddy/Caddyfile" "$CADDY_IMG" >/dev/null
wait_for 30 docker exec "$EDGE_CT" test -f /data/caddy/pki/authorities/local/root.crt || abort "エッジ Caddy の local CA ができる"
docker cp -q "$EDGE_CT:/data/caddy/pki/authorities/local/root.crt" "$CACERT"
pass "エッジ Caddy（$EDGE_CT。http :$HTTP_PORT・https :$HTTPS_PORT・Caddyfile は 1 ファイルの bind）"

# 手動配信（リポジトリ直下の compose.yml + compose.prod.yml）を同じプロジェクト名で動かしておく。
# ビルド（npm ci）はここではできないので、イメージだけ素の caddy に差し替える
cat >"$WORK/manual-override.yml" <<EOF
services:
  web:
    build: !reset null
    image: $CADDY_IMG
networks:
  edge:
    name: $NET
    external: true
EOF
(cd "$VPSCO" && docker compose -p "$PROJECT" -f compose.yml -f compose.prod.yml -f "$WORK/manual-override.yml" \
  up -d --no-build web >"$WORK/logs/manual.log" 2>&1) || {
  tail -n 5 "$WORK/logs/manual.log"
  abort "手動配信のコンテナを起動できる"
}
wait_for 20 is_code / 200 || true
assert "（前提）手動配信のコンテナがエッジ経由で応答している" is_code / 200

# ---- 5. setup.sh（1 回目）----------------------------------------------------------------------
say "5. VPS 側の checkout で ./deploy/vps/setup.sh（1 回目）"
setup_env=(ASSUME_YES=1 SKIP_DNS_CHECK=1 SMOKE_RESOLVE_IP=127.0.0.1 SMOKE_HTTPS_PORT="$HTTPS_PORT" SMOKE_CACERT="$CACERT")
first_env=("${setup_env[@]}" EDGE_CONTAINER="$EDGE_CT" EDGE_CADDYFILE="$WORK/edge/Caddyfile" EDGE_NETWORK="$NET"
  REPO_URL="$REPO_URL" DEPLOY_KEY_PATH="$KEY" COMPOSE_PROJECT_NAME="$PROJECT" KJ19_CONTAINER="$WEB_CT"
  KJ19_IMAGE="$VPS_IMG" BASE_IMAGE="$BASE_IMG" INTERVAL="$INTERVAL" KEEP="$KEEP" HEALTH_INTERVAL=2s)
if (cd "$VPSCO" && env "${first_env[@]}" ./deploy/vps/setup.sh </dev/null >"$WORK/logs/setup-1.log" 2>&1); then
  grep -v '^#[0-9]' "$WORK/logs/setup-1.log" | sed 's/^/    | /'
  pass "setup.sh（1 回目）が最後まで通る（鍵の確認・.env・起動・healthy・エッジ追加・HTTPS の確認）"
else
  sed 's/^/    | /' "$WORK/logs/setup-1.log" | tail -n 40
  abort "setup.sh（1 回目）が最後まで通る"
fi
assert "setup.sh が手動配信のコンテナを見つけて置き換えると知らせた" grep -q '手動配信.*置き換えます' "$WORK/logs/setup-1.log"
replaced_ok() {
  [[ "$(alias_count)" == 1 ]] &&
    [[ "$(docker inspect -f '{{index .Config.Labels "org.kajims.kj19.mode"}}' "$WEB_CT" 2>/dev/null)" == auto-update ]]
}
assert "手動配信のコンテナは置き換わり、edge 上の kj19-awslab-web は自動更新コンテナ 1 つだけ" replaced_ok
assert "最初のリリース（v1）を取り込んでいる" is_live "$V1"
serves_v1_http() { [[ "$(http_body / | sha256sum)" == "$(sha256sum <"$WORK/trees/v1/site/index.html")" ]]; }
serves_https() { has '<div id="root">' "$(https_curl "https://$DOMAIN:$HTTPS_PORT/")"; }
assert "v1 がエッジ経由（http）で配信される（index.html がリリースと同じ）" serves_v1_http
assert "v1 がエッジ経由（https・deploy/edge-site.caddy のブロック・local_certs の証明書）で配信される" serves_https
edge_validates() { docker exec "$EDGE_CT" caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null 2>&1; }
assert "エッジの Caddyfile（deploy/edge-site.caddy を追加済み）が caddy validate に通る" edge_validates
edge_appended_ok() {
  grep -q '^kj19-awslab.kajims.com {' "$WORK/edge/Caddyfile" && grep -q '^other.kajims.test {' "$WORK/edge/Caddyfile" &&
    [[ "$(docker exec "$EDGE_CT" cat /etc/caddy/Caddyfile | sha256sum)" == "$(sha256sum <"$WORK/edge/Caddyfile")" ]]
}
serving_rules_ok() {
  [[ "$(http_header /sw.js Cache-Control)" == "no-cache" ]] && [[ -n "$(http_header / Content-Security-Policy)" ]] &&
    [[ "$(http_code /assets/__missing__.js)" == 404 ]]
}
admin_unreachable() { ! docker exec "$EDGE_CT" wget -q -T 3 -O /dev/null http://kj19-awslab-web:2019/config/ 2>/dev/null; }
assert "エッジの Caddyfile は同じファイルのまま追記された（既存のサイトも残り、コンテナからも同じ中身が見える）" edge_appended_ok
assert "配信の規則: sw.js は no-cache・CSP あり・存在しない assets は 404" serving_rules_ok
wait_for 30 is_healthy || true
assert "healthcheck が healthy" is_healthy
assert "ホストにポートを公開していない" test -z "$(docker port "$WEB_CT")"
assert "管理 API（:2019）は edge ネットワークから届かない" admin_unreachable

# ---- 6. setup.sh（2 回目）は何も変えない ------------------------------------------------------------
say "6. setup.sh（2 回目）: 設定は .env から読み、エッジは自動で見つけ、何も変えない"
edge_sum="$(sha256sum <"$WORK/edge/Caddyfile")"
env_sum="$(sha256sum <"$VPSCO/deploy/vps/.env")"
web_id="$(docker inspect -f '{{.Id}} {{.State.StartedAt}}' "$WEB_CT")"
second_env=("${setup_env[@]}")
if [[ "$(docker ps -q --filter "publish=$HTTPS_PORT" | wc -l)" != "1" ]]; then
  second_env+=(EDGE_CONTAINER="$EDGE_CT") # 同じポートを持つコンテナがほかにもあるので、自動検出は試さない
  echo "（ホストの $HTTPS_PORT 番を持つコンテナがほかにもあるので EDGE_CONTAINER を渡します）"
fi
if (cd "$VPSCO" && env "${second_env[@]}" ./deploy/vps/setup.sh </dev/null >"$WORK/logs/setup-2.log" 2>&1); then
  grep -v '^#[0-9]' "$WORK/logs/setup-2.log" | sed 's/^/    | /'
  pass "setup.sh（2 回目）が通る"
else
  sed 's/^/    /' "$WORK/logs/setup-2.log" | tail -n 30
  fail "setup.sh（2 回目）が通る"
fi
assert "setup.sh（2 回目）は「今回の変更: なし」" grep -q '^今回の変更: なし' "$WORK/logs/setup-2.log"
if [[ "${second_env[*]}" != *EDGE_CONTAINER=* ]]; then
  assert "setup.sh（2 回目）はエッジ Caddy のコンテナと Caddyfile を自動で見つけた" bash -c \
    "grep -q 'エッジ Caddy: $EDGE_CT（ホストの' '$WORK/logs/setup-2.log' && grep -q 'エッジの Caddyfile: $WORK/edge/Caddyfile' '$WORK/logs/setup-2.log'"
fi
assert "setup.sh（2 回目）でエッジの Caddyfile・.env・コンテナが変わらない" test \
  "$(sha256sum <"$WORK/edge/Caddyfile") $(sha256sum <"$VPSCO/deploy/vps/.env") $(docker inspect -f '{{.Id}} {{.State.StartedAt}}' "$WEB_CT")" = \
  "$edge_sum $env_sum $web_id"

# ---- 6b. 鍵の固定 -----------------------------------------------------------------------------
say "6b. ホスト鍵の固定とデプロイキー"
pinned_ok() { # 本物の github_known_hosts（GitHub の鍵だけ）を入れたイメージでは、リハーサルの git サーバーに接続しない
  docker build -q -t "$P-vps-pinned-check" --build-arg BASE_IMAGE="$BASE_IMG" "$DEV/deploy/vps" >/dev/null &&
    ! docker run --rm --network "$NET" -e REPO_URL="$REPO_URL" -v "$KEY:/run/secrets/deploy_key:ro" \
      --entrypoint kj19-update "$P-vps-pinned-check" --check >"$WORK/logs/pinned.log" 2>&1 &&
    grep -qi 'host key verification failed' "$WORK/logs/pinned.log"
}
assert "GitHub のホスト鍵だけを信用する（知らないホスト鍵の相手には接続しない）" pinned_ok
other_key_denied() {
  ! docker run --rm --network "$NET" -e REPO_URL="$REPO_URL" -v "$WORK/keys/other:/run/secrets/deploy_key:ro" \
    --entrypoint kj19-update "$VPS_IMG" --check >"$WORK/logs/otherkey.log" 2>&1 &&
    grep -qi 'permission denied' "$WORK/logs/otherkey.log"
}
assert "登録していない鍵では release ブランチを読めない" other_key_denied

# ---- 6c. 既定でない場所の Caddyfile を読むエッジ -------------------------------------------------------
say "6c. エッジが --config /srv/edge/Caddyfile で動いているとき: 違うファイルは触らず、読んでいるファイルにだけ足して再読み込みする"
E2="$P-edge2"
mkdir -p "$WORK/edge2/conf" "$WORK/edge2/copy"
printf '%s\n' '# リハーサル用の 2 台目のエッジ（エッジが Caddyfile を既定でない場所に置いている場合の代わり）' '{' \
  '	local_certs' '}' '' 'http://:8090 {' '	respond "edge2 other app"' '}' >"$WORK/edge2/conf/Caddyfile"
cp "$WORK/edge2/conf/Caddyfile" "$WORK/edge2/copy/Caddyfile"
docker run -d --name "$E2" --network "$NET" -v "$WORK/edge2/conf:/srv/edge" "$CADDY_IMG" \
  caddy run --config /srv/edge/Caddyfile --adapter caddyfile >/dev/null
e2_other_ok() { [[ "$(docker exec "$E2" wget -q -T 3 -O - http://127.0.0.1:8090/ 2>/dev/null)" == "edge2 other app" ]]; }
e2_config() { docker exec "$E2" wget -q -T 3 -O - http://localhost:2019/config/ 2>/dev/null || true; }
e2_has_kj19() { has "$DOMAIN" "$(e2_config)"; }
e2_no_welcome() { ! has '/usr/share/caddy' "$(e2_config)"; }
wait_for 20 e2_other_ok || abort "2 台目のエッジ（$E2）が動く"
e2_env=("${setup_env[@]}" EDGE_CONTAINER="$E2")
if (cd "$VPSCO" && env "${e2_env[@]}" EDGE_CADDYFILE="$WORK/edge2/copy/Caddyfile" ./deploy/vps/setup.sh </dev/null >"$WORK/logs/setup-e2-copy.log" 2>&1); then
  fail "EDGE_CADDYFILE がエッジの読んでいないファイル（中身は同じ写し）なら止まる" "最後まで進んだ"
else
  assert "EDGE_CADDYFILE がエッジの読んでいないファイル（中身は同じ写し）なら、足した内容が見えないので元に戻して止まる" \
    grep -q '見えません' "$WORK/logs/setup-e2-copy.log"
fi
assert "そのとき写しのファイルは元の中身に戻っている" cmp -s "$WORK/edge2/conf/Caddyfile" "$WORK/edge2/copy/Caddyfile"
e2_untouched() { e2_other_ok && ! e2_has_kj19 && e2_no_welcome; }
assert "エッジ（$E2）は既存のサイトを配信し続け、既定の Caddyfile（ようこそページ）に置き換わっていない" e2_untouched
if (cd "$VPSCO" && env "${e2_env[@]}" EDGE_CADDYFILE="$WORK/edge2/conf/Caddyfile" ./deploy/vps/setup.sh </dev/null >"$WORK/logs/setup-e2.log" 2>&1); then
  pass "EDGE_CADDYFILE にエッジが読んでいるファイルを指定すれば最後まで通る"
else
  sed 's/^/    | /' "$WORK/logs/setup-e2.log" | tail -n 30
  fail "EDGE_CADDYFILE にエッジが読んでいるファイルを指定すれば最後まで通る"
fi
assert "setup.sh はエッジの起動コマンドから、コンテナ内のパス（/srv/edge/Caddyfile）を読み取った" \
  grep -q "エッジの Caddyfile: $WORK/edge2/conf/Caddyfile（コンテナ $E2 の /srv/edge/Caddyfile）" "$WORK/logs/setup-e2.log"
e2_added() { e2_other_ok && e2_has_kj19 && e2_no_welcome; }
wait_for 10 e2_added || true
assert "エッジ（$E2）の動いている設定に $DOMAIN が加わり、既存のサイトもそのまま" e2_added
if (cd "$VPSCO" && env "${e2_env[@]}" ./deploy/vps/setup.sh </dev/null >"$WORK/logs/setup-e2-auto.log" 2>&1); then
  assert "EDGE_CADDYFILE なしでも（--config とマウントから）見つけ、2 回目は「設定済み」" bash -c \
    "grep -q 'エッジの Caddyfile: $WORK/edge2/conf/Caddyfile' '$WORK/logs/setup-e2-auto.log' && grep -q '設定済み（変更なし）' '$WORK/logs/setup-e2-auto.log'"
else
  sed 's/^/    | /' "$WORK/logs/setup-e2-auto.log" | tail -n 30
  fail "EDGE_CADDYFILE なしでも（--config とマウントから）見つけ、2 回目は「設定済み」"
fi
docker rm -f "$E2" >/dev/null 2>&1 || true

# ---- 7. Playwright（エッジの http の口に対して全テスト）----------------------------------------------
say "7. Playwright の全テストをエッジ経由（http://localhost:$HTTP_PORT/）で流す"
if [[ "${REH_SKIP_E2E:-0}" == "1" ]]; then
  fail "Playwright の全テストがエッジ経由で通る" "REH_SKIP_E2E=1 で飛ばした"
elif E2E_BASE_URL="http://localhost:$HTTP_PORT/" npx playwright test >"$WORK/logs/e2e.log" 2>&1; then
  pass "Playwright の全テストがエッジ経由で通る（$(grep -E '^ +[0-9]+ passed' "$WORK/logs/e2e.log" | tr -s ' ' | sed 's/^ //')）"
else
  tail -n 30 "$WORK/logs/e2e.log"
  fail "Playwright の全テストがエッジ経由で通る"
fi

# ---- 8. v2・v3: 自動で切り替わる／古い assets を 1 世代だけ引き継ぐ --------------------------------------
say "8. v2・v3（INTERVAL=$INTERVAL 秒で切り替わる・v1 の assets は v2 の後も残り、v3 で消える）"
X="$(cd "$WORK/trees/v1/site/assets" && ls | grep -v '^index-' | grep '\.js$' | sed -n 1p)"
derive_tree v1 v2
rm "$WORK/trees/v2/site/assets/$X"
echo "/* rehearsal v2 */" >"$WORK/trees/v2/site/assets/reh-v2-marker.js"
t0="$(now)"
V2="$(publish_tree "$WORK/trees/v2" v2)"
if wait_for 30 is_code /assets/reh-v2-marker.js 200; then
  secs="$(elapsed "$t0")"
  assert "v2 が push から INTERVAL（${INTERVAL} 秒）＋取り込み時間のうちに公開される（${secs} 秒）" \
    awk -v s="$secs" -v lim="$((INTERVAL + 10))" 'BEGIN { exit !(s <= lim) }'
else
  fail "v2 が自動で公開される" "30 秒待っても切り替わらない"
fi
assert "公開中は v2" is_live "$V2"
carried_ok() { is_code "/assets/$X" 200 && [[ "$(http_header "/assets/$X" Cache-Control)" == "public, max-age=31536000, immutable" ]]; }
assert "v1 にしか無い assets（$X）が v2 の後も配信される（引き継ぎ・immutable）" carried_ok
derive_tree v2 v3
rm "$WORK/trees/v3/site/assets/reh-v2-marker.js"
echo "/* rehearsal v3 */" >"$WORK/trees/v3/site/assets/reh-v3-marker.js"
V3="$(publish_tree "$WORK/trees/v3" v3)"
wait_for 30 is_live "$V3" || true
assert "v3 が公開される" is_live "$V3"
assert "v1 の assets（$X）は v3 では消える（引き継ぐのは 1 世代前の分だけ）" is_code "/assets/$X" 404
assert "v2 の assets（reh-v2-marker.js）は v3 の後も配信される" is_code /assets/reh-v2-marker.js 200

# ---- 9. Caddyfile の変更は再読み込みされる ---------------------------------------------------------
say "9. v4: Caddyfile の変更（ヘッダーを 1 つ足す）が反映される"
derive_tree v3 v4
sed -i 's/^\t\t-Server$/\t\tX-Kj19-Rehearsal "v4"\n\t\t-Server/' "$WORK/trees/v4/Caddyfile"
grep -q 'X-Kj19-Rehearsal' "$WORK/trees/v4/Caddyfile" || abort "v4 の Caddyfile を作れる"
V4="$(publish_tree "$WORK/trees/v4" v4)"
wait_for 30 is_live "$V4" || true
assert "v4 が公開される" is_live "$V4"
has_v4_header() { [[ "$(http_header / X-Kj19-Rehearsal)" == v4 ]]; }
wait_for 10 has_v4_header || true
assert "v4 の Caddyfile が再読み込みされ、足したヘッダーがエッジ越しに見える" has_v4_header
assert "再読み込みしたことがログに出る" logs_have 'Caddy に再読み込みさせました'

# ---- 10. 受け付けないリリース（公開中の v4 はそのまま）--------------------------------------------------
say "10. 受け付けないリリース（Caddyfile が壊れている・index.html が無い・中継の設定・シンボリックリンク）"
still_v4() { is_live "$V4" && is_code / 200 && has_v4_header; }
reject_case() { # reject_case 名前 説明
  local sha
  sha="$(publish_tree "$WORK/trees/$1" "$1")"
  if wait_for 30 is_rejected "$sha"; then
    assert "$2: 受け付けず、v4 のまま配信を続ける" still_v4
  else
    fail "$2: 受け付けない" "state/rejected が $(state rejected)"
  fi
}
derive_tree v4 bad-caddyfile
sed -i 's/^\troot \* {\$SITE_ROOT:\/srv}$/&\n\tthis_is_not_a_directive on/' "$WORK/trees/bad-caddyfile/Caddyfile"
reject_case bad-caddyfile "読めない Caddyfile（知らないディレクティブ）"
assert "受け付けなかった理由（Caddyfile を読めません）が kj19-status に出る" status_has 'Caddyfile を読めません'
derive_tree v4 bad-regexp
sed -i 's/^\troot \* {\$SITE_ROOT:\/srv}$/&\n\t@reh path_regexp reh ^\/(\n\theader @reh X-Reh "1"/' "$WORK/trees/bad-regexp/Caddyfile"
reject_case bad-regexp "読めても caddy validate に通らない Caddyfile（壊れた正規表現）"
assert "受け付けなかった理由（caddy validate）が kj19-status に出る" status_has 'caddy validate に通りません'
derive_tree v4 no-index
rm "$WORK/trees/no-index/site/index.html"
reject_case no-index "site/index.html が無いリリース"
web_before="$(docker inspect -f '{{.Id}} {{.State.StartedAt}}' "$WEB_CT")"
if (cd "$VPSCO" && env "${second_env[@]}" ./deploy/vps/setup.sh </dev/null >"$WORK/logs/setup-rejected.log" 2>&1); then
  fail "setup.sh は release ブランチの中身が検査に通らないと [2/9] で止まる" "最後まで進んだ"
else
  assert "setup.sh は release ブランチの中身が検査に通らないと [2/9] で止まる（clone と検査を試して理由を表示）" bash -c \
    "grep -q '受け付けません' '$WORK/logs/setup-rejected.log' && grep -q 'site/index.html がありません' '$WORK/logs/setup-rejected.log'"
fi
assert "そのとき動いている自動更新コンテナには触れない" test "$(docker inspect -f '{{.Id}} {{.State.StartedAt}}' "$WEB_CT")" = "$web_before"
derive_tree v4 traversal
sed -i 's|^\troot \* {\$SITE_ROOT:/srv}$|\troot * {$SITE_ROOT:/srv}/../../../../../../run/secrets|' "$WORK/trees/traversal/Caddyfile"
grep -q 'run/secrets' "$WORK/trees/traversal/Caddyfile" || abort "traversal の Caddyfile を作れる"
reject_case traversal "root が {\$SITE_ROOT}/../..（デプロイキーのある /run/secrets を指す）の Caddyfile"
assert "受け付けなかった理由（root）が kj19-status に出る" status_has 'root は {$SITE_ROOT} そのもの'
derive_tree v4 placeholder-root
sed -i 's|^\troot \* {\$SITE_ROOT:/srv}$|\troot * {$SITE_ROOT:/srv}/{query.d}|' "$WORK/trees/placeholder-root/Caddyfile"
reject_case placeholder-root "root にプレースホルダー（{\$SITE_ROOT}/{query.d}）を含む Caddyfile"
derive_tree v4 vars-key
sed -i 's|^\troot \* {\$SITE_ROOT:/srv}$|&\n\troute {\n\t\tvars {query.k} /run/secrets\n\t}|' "$WORK/trees/vars-key/Caddyfile"
reject_case vars-key "鍵がプレースホルダーの vars（リクエストから root を書き換えられる）を含む Caddyfile"
assert "受け付けなかった理由（vars）が kj19-status に出る" status_has 'vars は使えません'
derive_tree v4 proxy
sed -i 's/^\troot \* {\$SITE_ROOT:\/srv}$/&\n\thandle \/leak\/* {\n\t\treverse_proxy other.kajims.test:443\n\t}/' "$WORK/trees/proxy/Caddyfile"
reject_case proxy "reverse_proxy（edge ネットワークの別アプリへの中継）を含む Caddyfile"
derive_tree v4 symlink
ln -s /run/secrets/deploy_key "$WORK/trees/symlink/site/key.txt"
reject_case symlink "シンボリックリンク（デプロイキーを指す）を含むリリース"
no_reclone() {
  local n1 n2
  n1="$(docker logs "$WEB_CT" 2>&1 | grep -c '取り込みます' || true)"
  sleep "$((INTERVAL * 2 + 1))"
  n2="$(docker logs "$WEB_CT" 2>&1 | grep -c '取り込みます' || true)"
  [[ "$n1" == "$n2" ]]
}
assert "受け付けなかったリリースは何度も取り込み直さない（確認のたびの clone をしない）" no_reclone
# caddy validate には通るが、Caddy が実際に読み込むと失敗する Caddyfile（この環境に無いアドレスで待ち受ける）
derive_tree v4 reload-fail
printf '\n:8081 {\n\tbind 192.0.2.1\n\trespond "unreachable"\n}\n' >>"$WORK/trees/reload-fail/Caddyfile"
RF="$(publish_tree "$WORK/trees/reload-fail" reload-fail)"
is_skipped() { has "$1" "$(state skip)"; }
wait_for 30 is_skipped "$RF" || true
assert "Caddy が読み込めない Caddyfile（validate は通る）: v4 に戻して配信を続け、そのリリースは適用しない" is_skipped "$RF"
assert "Caddy が読み込めなかったあとも v4 のまま（ヘッダーも v4）" still_v4
assert "読み込めなかったことが kj19-status に出る" status_has '読み込めなかったので'

# ---- 11. ロールバック -----------------------------------------------------------------------------
say "11. ロールバック（戻したリリースは再適用しない・新しいリリースは適用する・--clear で解除）"
derive_tree v4 v7
echo "/* rehearsal v7 */" >"$WORK/trees/v7/site/assets/reh-v7-marker.js"
V7="$(publish_tree "$WORK/trees/v7" v7)"
wait_for 30 is_live "$V7" || true
assert "v7 が公開される" is_live "$V7"
assert "新しいリリースを公開したら、前に受け付けなかったリリースは kj19-status に残らない" status_has '受け付けなかったリリース: なし'
vps_exec kj19-rollback >"$WORK/logs/rollback-1.log" 2>&1 || cat "$WORK/logs/rollback-1.log"
assert "kj19-rollback で v4 に戻る" is_live "$V4"
assert "戻した後も v7 の assets は配信される（開いたままのタブ用に引き継ぐ）" is_code /assets/reh-v7-marker.js 200
sleep "$((INTERVAL * 3 + 2))"
assert "release ブランチが v7 のままでも、自動更新は v7 を再適用しない" is_live "$V4"
assert "kj19-status にロールバック中と出る" status_has 'ロールバック中'
assert "解除のコマンドは VPS のシェルにそのまま貼れる形（docker exec $WEB_CT kj19-rollback --clear）で案内する" \
  status_has "解除: docker exec $WEB_CT kj19-rollback --clear"
derive_tree v4 v8
echo "/* rehearsal v8 */" >"$WORK/trees/v8/site/assets/reh-v8-marker.js"
V8="$(publish_tree "$WORK/trees/v8" v8)"
wait_for 30 is_live "$V8" || true
assert "ロールバック中でも、新しいリリース（v8）は普通に適用される" is_live "$V8"
vps_exec kj19-rollback >"$WORK/logs/rollback-2.log" 2>&1 || cat "$WORK/logs/rollback-2.log"
assert "v8 から kj19-rollback すると 1 つ前（v4）に戻る" is_live "$V4"
vps_exec kj19-rollback --clear >"$WORK/logs/rollback-clear.log" 2>&1 || cat "$WORK/logs/rollback-clear.log"
wait_for 30 is_live "$V8" || true
assert "kj19-rollback --clear で解除すると、release ブランチの最新（v8）が再び適用される" is_live "$V8"

# ---- 12. 古いリリースの片付け ------------------------------------------------------------------------
say "12. KEEP=$KEEP（公開中・1 つ前を含めて $KEEP 件だけ残す）"
kept="$(vps_exec sh -c 'ls /live/releases' | tr '\n' ' ')"
assert "保存しているリリースは $KEEP 件（$kept）" test "$(vps_exec sh -c 'ls /live/releases | wc -l' | tr -d ' ')" = "$KEEP"
assert "公開中（v8）と 1 つ前（v4）は残っている" test "${kept/$V8/}" != "$kept" -a "${kept/$V4/}" != "$kept"
assert "取り込み途中の一時ディレクトリが残っていない" test -z "$(vps_exec sh -c 'ls -A /live/releases | grep "^\.incoming" || true')"

# ---- 13. 再起動（GitHub に届かなくてもすぐ配信）------------------------------------------------------
say "13. GitHub に届かない状態でコンテナを再起動しても、保存済みのリリースですぐ配信を再開する"
docker stop "$GIT_CT" >/dev/null
docker restart "$WEB_CT" >/dev/null
t0="$(now)"
if wait_for 20 is_code /assets/reh-v8-marker.js 200; then
  secs="$(elapsed "$t0")"
  assert "再起動から ${secs} 秒で v8 を配信（10 秒以内）" awk -v s="$secs" 'BEGIN { exit !(s <= 10) }'
else
  fail "再起動後に配信を再開する" "20 秒待っても応答しない"
fi
wait_for 40 is_healthy || true
assert "再起動後も healthy（GitHub に届かないのは記録だけ。配信と自動更新ループは動いている）" is_healthy
wait_for 20 status_has 'release ブランチを確認できません' || true
assert "GitHub に届かないことが kj19-status の直近のエラーに出る" status_has 'release ブランチを確認できません'
docker start "$GIT_CT" >/dev/null
up_to_date() { has '最新です' "$(vps_exec kj19-update 2>&1)"; }
wait_for 20 up_to_date || true
assert "GitHub に届くようになれば、また普通に確認できる" up_to_date

# ---- 14. ディスクがいっぱいのときのロールバック --------------------------------------------------------
say "14. ディスクがいっぱいのとき: kj19-rollback は状態を壊さずに止まり、空きができれば普通に戻せる"
cat >"$WORK/diskfull.sh" <<'DISKFULL'
set -u
A1=1111111111111111111111111111111111111111
A2=2222222222222222222222222222222222222222
A3=3333333333333333333333333333333333333333
mkdir -p /live/state /live/releases/$A1/site /live/releases/$A2/site
for a in $A1 $A2; do echo "# $a" >/live/releases/$a/Caddyfile; done
printf '%s\n%s\n' $A1 $A2 >/live/state/applied
ln -s releases/$A2 /live/current
dd if=/dev/zero of=/live/fill bs=4096 >/dev/null 2>&1
if kj19-rollback >/tmp/rb1.log 2>&1; then echo FULL_RC0; fi
grep -q '書き込めない' /tmp/rb1.log && echo FULL_MESSAGE
if [ "$(readlink /live/current)" = "releases/$A2" ] && [ "$(cat /live/state/applied)" = "$(printf '%s\n%s' $A1 $A2)" ] &&
	! grep -q . /live/state/skip 2>/dev/null; then echo FULL_UNCHANGED; fi
rm -f /live/fill
kj19-rollback >/tmp/rb2.log 2>&1 && echo FREED_RC0
if [ "$(readlink /live/current)" = "releases/$A1" ] && [ "$(cat /live/state/applied)" = "$A1" ] &&
	[ "$(cat /live/state/skip)" = "$A2" ]; then echo FREED_STATE; fi
# state/applied の最後が公開中でない（壊れた）ときは、古いリリースを 1 つも消さない
mkdir -p /live/releases/$A3/site
. /usr/local/bin/kj19-lib.sh
echo $A3 >/live/state/applied
prune_releases >/dev/null
: >/live/state/applied
prune_releases >/dev/null
[ "$(ls /live/releases | wc -l)" = 3 ] && echo PRUNE_GUARD
DISKFULL
df_out="$(docker run --rm --tmpfs /live:size=64k -v "$WORK/diskfull.sh:/t.sh:ro" --entrypoint sh "$VPS_IMG" /t.sh 2>&1 || true)"
full_failed() { has FULL_MESSAGE "$df_out" && ! has FULL_RC0 "$df_out"; }
freed_ok() { has FREED_RC0 "$df_out" && has FREED_STATE "$df_out"; }
assert "いっぱいのとき kj19-rollback は失敗で終わり、理由（書き込めない）を出す" full_failed
assert "いっぱいのとき、公開中・state/applied・state/skip は変わらない" has FULL_UNCHANGED "$df_out"
assert "空きができれば kj19-rollback は普通に戻せる（applied・skip も正しい）" freed_ok
assert "state/applied が公開中と合わないときは、古いリリースを消さない" has PRUNE_GUARD "$df_out"

# ---- 15. Caddy が起動できない Caddyfile（初回・再起動時）-------------------------------------------------
say "15. Caddy が起動できない Caddyfile: 初回でもコンテナは止まらず次のリリースを待ち、再起動時は 1 つ前に戻す"
W2="$P-web2"
W2VOL="$P-web2-live"
derive_tree v8 start-fail
printf '\n:8081 {\n\tbind 192.0.2.1\n\trespond "unreachable"\n}\n' >>"$WORK/trees/start-fail/Caddyfile"
SF="$(publish_tree "$WORK/trees/start-fail" start-fail)"
docker run -d --name "$W2" --init --restart unless-stopped --network "$NET" -e REPO_URL="$REPO_URL" -e INTERVAL="$INTERVAL" \
  -e KJ19_CONTAINER="$W2" -v "$KEY:/run/secrets/deploy_key:ro" -v "$W2VOL:/live" "$VPS_IMG" >/dev/null
w2_state() { docker exec "$W2" sh -c "cat /live/state/$1 2>/dev/null" || true; }
w2_logs_have() { has "$1" "$(docker logs "$W2" 2>&1)"; }
w2_up() { [[ "$(docker inspect -f '{{.State.Running}} {{.RestartCount}}' "$W2" 2>/dev/null)" == "true 0" ]]; }
w2_serves() { docker exec "$W2" wget -q -T 3 -O /dev/null "http://127.0.0.1/assets/$1" 2>/dev/null; }
w2_live() { [[ "$(docker exec "$W2" sh -c 'readlink /live/current' 2>/dev/null | sed 's|.*/||')" == "$1" ]]; }
wait_for 60 w2_logs_have '起動できませんでした' || true
sleep 3
assert "最初のリリースで Caddy が起動できなくても、コンテナは動き続ける（再起動を繰り返さない）" w2_up
w2_parked() { has "$SF" "$(w2_state skip)" && ! docker exec "$W2" test -e /live/current; }
assert "そのリリースは適用しない印が付き、公開中のリリースは外れる" w2_parked
assert "kj19-status の直近のエラーに、起動できなかったことが出る" has '起動できませんでした' "$(docker exec "$W2" kj19-status 2>&1)"
derive_tree v8 v9
echo "/* rehearsal v9 */" >"$WORK/trees/v9/site/assets/reh-v9-marker.js"
V9="$(publish_tree "$WORK/trees/v9" v9)"
wait_for 40 w2_serves reh-v9-marker.js || true
assert "直したリリース（v9）を出せば、そのまま取り込んで配信を始める" w2_serves reh-v9-marker.js
assert "その間もコンテナは一度も再起動していない" w2_up
t0="$(now)"
docker stop -t 10 "$W2" >/dev/null
secs="$(elapsed "$t0")"
assert "docker stop にすぐ応じる（Caddy を止めて終わる。${secs} 秒）" awk -v s="$secs" 'BEGIN { exit !(s < 8) }'
FAKE=fafafafafafafafafafafafafafafafafafafafa
docker run --rm -v "$W2VOL:/live" -e FAKE="$FAKE" --entrypoint sh "$VPS_IMG" -c '
  set -e
  . /usr/local/bin/kj19-lib.sh
  v="$(current_sha)"
  cp -a "$RELEASES/$v" "$RELEASES/$FAKE"
  printf "\n:8081 {\n\tbind 192.0.2.1\n\trespond \"unreachable\"\n}\n" >>"$RELEASES/$FAKE/Caddyfile"
  list_append applied "$FAKE"
  switch_current "$FAKE"
' || abort "再起動の前に、公開中を起動できないリリースに差し替えられる"
docker start "$W2" >/dev/null
w2_back() { w2_live "$V9" && w2_serves reh-v9-marker.js && has "$FAKE" "$(w2_state skip)" && [[ "$(w2_state applied | tail -n 1)" == "$V9" ]]; }
wait_for 30 w2_back || true
assert "再起動時に公開中のリリースで Caddy が起動できなければ、1 つ前（v9）に戻して配信し、そのリリースは適用しない" w2_back
assert "戻したことがログに出る" w2_logs_have '起動できなかったので'
docker rm -f -v "$W2" >/dev/null 2>&1 || true
docker volume rm "$W2VOL" >/dev/null 2>&1 || true

echo
docker exec "$WEB_CT" kj19-status || true
