#!/usr/bin/env bash
# KJ19-AWSLab を VPS で公開する（自動更新つき）。VPS 上のこのリポジトリの checkout で実行する:
#   ./deploy/vps/setup.sh
# 何度実行してもよい（済んでいる手順は「変更なし」で飛ばす）。deploy/vps/ を git pull したあとも再実行する。
# 前提（docs/deploy.md「5. 本番に出す」）: DNS の A レコード、読み取り専用デプロイキー（GitHub に登録済み）。
#
# 環境変数（ふつうは不要。指定した値は deploy/vps/.env に書き、次回からはそこから読む）:
#   DEPLOY_KEY_PATH   デプロイキー（秘密鍵）のパス（既定: ~/.ssh/kj19-awslab-deploy）
#   REPO_URL / INTERVAL / KEEP / EDGE_NETWORK
#   ASSUME_YES=1      確認を聞かずに進める
#   EDGE_CONTAINER / EDGE_CADDYFILE   エッジ Caddy のコンテナ名／ホスト側の Caddyfile（自動で見つからないとき）
#   REF_DOMAIN        DNS の確認で比べる相手（すでにこの VPS を向いているホスト名）。無ければ、引けたアドレスを目で確かめる
#   EDGE_CADDYFILE_IN エッジのコンテナの中で読んでいる Caddyfile のパス（既定: エッジの起動コマンドの --config から読む）
#   SMOKE_HTTPS_PORT  エッジ Caddy が HTTPS を受けるホスト側のポート（既定: 443。エッジの自動検出と確認に使う）
# リハーサル（scripts/rehearse-vps.sh）用: SKIP_DNS_CHECK=1・SMOKE_RESOLVE_IP・SMOKE_CACERT・
#   BASE_IMAGE・KJ19_IMAGE・KJ19_CONTAINER・HEALTH_INTERVAL・COMPOSE_PROJECT_NAME
set -euo pipefail
cd "$(dirname "$0")/../.."
ROOT="$(pwd)"
VPS_DIR="$ROOT/deploy/vps"
CFILE="$VPS_DIR/compose.yml"
ENV_FILE="$VPS_DIR/.env"
EDGE_SITE="$ROOT/deploy/edge-site.caddy"
DOMAIN="kj19-awslab.kajims.com"
REF_DOMAIN="${REF_DOMAIN:-}"
ALIAS="kj19-awslab-web"
KEY_URL="https://github.com/kajimasamune221-ship-it/KJ19-AWSLab/settings/keys/new"
CHANGES=()

step() { printf '\n\033[1m[%s] %s\033[0m\n' "$1" "$2"; }
info() { printf '  %s\n' "$*"; }
ok() { printf '  \033[32mOK\033[0m %s\n' "$*"; }
warn() { printf '  \033[33m注意:\033[0m %s\n' "$*"; }
die() {
  printf '\n\033[31msetup: %s\033[0m\n' "$*" >&2
  exit 1
}
confirm() {
  if [[ "${ASSUME_YES:-0}" == "1" ]]; then
    info "$1 → はい（ASSUME_YES=1）"
    return 0
  fi
  local a=""
  read -r -p "  $1 [y/N] " a || true
  [[ "$a" == [yY]* ]]
}
dc() { docker compose -f "$CFILE" "$@"; }

# ---- 設定値: 環境変数 → 前回の deploy/vps/.env → 既定値 -----------------------------------------
ENV_KEYS=(DEPLOY_KEY_PATH REPO_URL BRANCH INTERVAL KEEP EDGE_NETWORK BASE_IMAGE KJ19_IMAGE KJ19_CONTAINER HEALTH_INTERVAL COMPOSE_PROJECT_NAME)
if [[ -f "$ENV_FILE" ]]; then
  while IFS='=' read -r k v; do
    for known in "${ENV_KEYS[@]}"; do
      if [[ "$k" == "$known" && -z "${!k:-}" ]]; then printf -v "$k" '%s' "$v"; fi
    done
  done <"$ENV_FILE"
fi
DEPLOY_KEY_PATH="${DEPLOY_KEY_PATH:-$HOME/.ssh/kj19-awslab-deploy}"
if [[ "$DEPLOY_KEY_PATH" != /* ]]; then DEPLOY_KEY_PATH="$ROOT/$DEPLOY_KEY_PATH"; fi
REPO_URL="${REPO_URL:-git@github.com:kajimasamune221-ship-it/KJ19-AWSLab.git}"
INTERVAL="${INTERVAL:-300}"
KEEP="${KEEP:-3}"
EDGE_NETWORK="${EDGE_NETWORK:-edge}"
CONTAINER="${KJ19_CONTAINER:-kj19-awslab-web}"
IMAGE="${KJ19_IMAGE:-kj19-awslab-auto-update}"
PROJECT="${COMPOSE_PROJECT_NAME:-kj19-awslab}"
for k in "${ENV_KEYS[@]}"; do
  if [[ -n "${!k:-}" ]]; then export "${k?}"; fi
done
[[ "$INTERVAL" =~ ^[0-9]+$ && "$INTERVAL" -ge 1 ]] || die "INTERVAL は 1 以上の整数（秒）にしてください: $INTERVAL"
[[ "$KEEP" =~ ^[0-9]+$ && "$KEEP" -ge 2 ]] || die "KEEP は 2 以上の整数にしてください: $KEEP"

echo "KJ19-AWSLab を https://$DOMAIN/ に公開します（自動更新つき）"

# ---- 1. 事前確認 ------------------------------------------------------------------------------
step 1/9 "事前確認（docker・compose・curl・edge ネットワーク）"
command -v docker >/dev/null 2>&1 || die "docker がありません"
docker info >/dev/null 2>&1 || die "docker を使えません（docker グループに入っているか確認。だめなら sudo で実行）"
docker compose version >/dev/null 2>&1 || die "docker compose（v2）がありません"
command -v curl >/dev/null 2>&1 || die "curl がありません（例: sudo apt install curl）"
docker network inspect "$EDGE_NETWORK" >/dev/null 2>&1 ||
  die "docker ネットワーク $EDGE_NETWORK がありません。エッジ Caddy（KJ06 と同じ環境）が動いている VPS で実行してください（名前が違うなら EDGE_NETWORK=名前 ./deploy/vps/setup.sh）"
ok "docker・compose・curl・ネットワーク $EDGE_NETWORK"

# ---- 2. デプロイキー --------------------------------------------------------------------------
step 2/9 "デプロイキーで release ブランチが見えるか"
[[ -f "$DEPLOY_KEY_PATH" ]] ||
  die "デプロイキーがありません: $DEPLOY_KEY_PATH（docs/deploy.md 5.2 の手順で作る。別の場所なら DEPLOY_KEY_PATH=パス）"
[[ -r "$DEPLOY_KEY_PATH" ]] || die "デプロイキーを読めません: $DEPLOY_KEY_PATH（鍵を作ったユーザーで実行する）"
grep -q 'PRIVATE KEY' "$DEPLOY_KEY_PATH" ||
  die "秘密鍵ではないようです（.pub の方を指定していないか確認）: $DEPLOY_KEY_PATH"
perm="$(stat -c %a "$DEPLOY_KEY_PATH")"
if (((8#$perm & 8#077) != 0)); then
  chmod 600 "$DEPLOY_KEY_PATH"
  CHANGES+=("デプロイキーの権限を 600 にした")
  info "デプロイキーの権限を $perm → 600 にしました"
fi
info "コンテナのイメージを用意します（docker compose build）"
dc build web
# 見えるかだけでなく、本番と同じ clone と検査を一時ディレクトリで試す（動いている配信には触れない）。
# ここで止まれば、手動配信のコンテナなど、いま動いているものは置き換えない
check_out="$(dc run --rm --no-deps -T --entrypoint kj19-update web --check --deep 2>&1 || true)"
check_line="$(printf '%s\n' "$check_out" | grep -E '^(OK|NG) ' | tail -n 1 || true)"
if [[ "$check_line" == "NG 検査に通りません"* ]]; then
  printf '    %s\n' "${check_line#NG }"
  die "release ブランチのリリースを、この VPS の自動更新コンテナが受け付けません（理由は上）。いま動いている配信には何も触れていません。
  Claude に「VPS の setup.sh が release を受け付けない: <上の理由>」と伝えて直してもらい（npm run release し直す）、
  そのあと ./deploy/vps/setup.sh をもう一度実行してください"
fi
if [[ "$check_line" != OK* ]]; then
  printf '%s\n' "${check_line:-$check_out}" | tail -n 5 | sed 's/^/    /'
  die "デプロイキーで $REPO_URL の release ブランチを読めません。次を確認してください:
  1. 公開鍵（${DEPLOY_KEY_PATH}.pub）を $KEY_URL に登録したか（Allow write access はオフ）
  2. release ブランチがあるか（まだなら Claude に「npm run release して」と頼む）
  3. この VPS から github.com の 22 番ポートへ出られるか"
fi
ok "release ブランチ: ${check_line#OK }（取り込みと検査を試して通りました）"

# ---- 3. deploy/vps/.env -----------------------------------------------------------------------
step 3/9 "設定ファイル（deploy/vps/.env）"
desired="# ./deploy/vps/setup.sh が書いた設定。直したら setup.sh を再実行する（git には入れない）
DEPLOY_KEY_PATH=$DEPLOY_KEY_PATH
REPO_URL=$REPO_URL
INTERVAL=$INTERVAL
KEEP=$KEEP
EDGE_NETWORK=$EDGE_NETWORK"
for k in BRANCH BASE_IMAGE KJ19_IMAGE KJ19_CONTAINER HEALTH_INTERVAL COMPOSE_PROJECT_NAME; do
  if [[ -n "${!k:-}" ]]; then desired+=$'\n'"$k=${!k}"; fi
done
if [[ -f "$ENV_FILE" && "$(cat "$ENV_FILE")" == "$desired" ]]; then
  ok "変更なし"
else
  printf '%s\n' "$desired" >"$ENV_FILE"
  CHANGES+=("deploy/vps/.env を書いた")
  ok "書きました: $ENV_FILE"
fi

# ---- 4. 同じ名前（kj19-awslab-web）で動いているコンテナ -------------------------------------------
step 4/9 "edge ネットワーク上の $ALIAS"
MANUAL_CT=""
mapfile -t cids < <(docker network inspect -f '{{range $id, $c := .Containers}}{{$id}}{{"\n"}}{{end}}' "$EDGE_NETWORK" | grep -v '^$' || true)
for cid in "${cids[@]}"; do
  aliases="$(docker inspect -f "{{with index .NetworkSettings.Networks \"$EDGE_NETWORK\"}}{{range .Aliases}}{{.}} {{end}}{{end}}" "$cid" 2>/dev/null || true)"
  [[ " $aliases " == *" $ALIAS "* ]] || continue
  name="$(docker inspect -f '{{.Name}}' "$cid")"
  name="${name#/}"
  mode="$(docker inspect -f '{{index .Config.Labels "org.kajims.kj19.mode"}}' "$cid")"
  proj="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project"}}' "$cid")"
  svc="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.service"}}' "$cid")"
  if [[ "$proj" == "$PROJECT" && "$svc" == "web" ]]; then
    if [[ "$mode" == "auto-update" ]]; then
      ok "自動更新コンテナ $name が動いています"
    else
      warn "手動配信（compose.yml + compose.prod.yml）のコンテナ $name が動いています。自動更新コンテナに置き換えます（置き換えてから、新しいコンテナが最初のリリースを取り込んで配信を始めるまで、配信が止まります。ふつうは 1 分以内）"
      confirm "置き換えますか" || die "やめました（何も変えていません）"
      MANUAL_CT="$name"
    fi
  else
    die "edge ネットワークに $ALIAS という名前のコンテナ $name（プロジェクト ${proj:-なし}）が別にあります。2 つあると交互に応答してしまうので、止めてから再実行してください:
  docker stop $name && docker rm $name"
  fi
done
ok "確認しました"

# ---- 5. 起動 --------------------------------------------------------------------------------
step 5/9 "自動更新コンテナを起動（docker compose up -d --build）"
before_id="$(docker inspect -f '{{.Id}}' "$CONTAINER" 2>/dev/null || true)"
dc up -d --build
after_id="$(docker inspect -f '{{.Id}}' "$CONTAINER" 2>/dev/null || true)"
if [[ -n "$before_id" && "$before_id" == "$after_id" ]]; then
  ok "変更なし（$CONTAINER はそのまま動いています）"
else
  CHANGES+=("コンテナ $CONTAINER を作成した")
  ok "$CONTAINER を起動しました"
fi

# ---- 6. healthy になるまで待つ -----------------------------------------------------------------
step 6/9 "コンテナが healthy になるまで待つ（初回は最初のリリースの取り込みを含む）"
status=""
for _ in $(seq 1 120); do
  status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$CONTAINER" 2>/dev/null || true)"
  [[ "$status" == "healthy" ]] && break
  if [[ "$(docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null || true)" != "true" ]]; then break; fi
  sleep 3
done
if [[ "$status" != "healthy" ]]; then
  docker logs --tail 20 "$CONTAINER" 2>&1 | grep -v '^{' | sed 's/^/    /' || true
  if [[ -n "$MANUAL_CT" ]]; then
    warn "手動配信のコンテナ（$MANUAL_CT）を置き換えたので、いまは配信が止まっています。原因を調べる間、手動配信に戻すには:"
    info "  cd $ROOT"
    info "  docker compose -p $PROJECT -f deploy/vps/compose.yml down"
    info "  docker compose -p $PROJECT -f compose.yml -f compose.prod.yml up -d --build"
  fi
  die "$CONTAINER が healthy になりません（いま: ${status:-不明}）。上のログと docker exec $CONTAINER kj19-status を確認してください"
fi
ok "healthy"
docker exec "$CONTAINER" kj19-status | sed -n '2,3p' | sed 's/^/  /'

# ---- 7. エッジ Caddy から届くか -----------------------------------------------------------------
step 7/9 "エッジ Caddy から http://$ALIAS/ に届くか"
EDGE="${EDGE_CONTAINER:-}"
if [[ -z "$EDGE" ]]; then
  # ホストの 443 番（リハーサルでは SMOKE_HTTPS_PORT）を持っているコンテナがエッジ Caddy
  edge_port="${SMOKE_HTTPS_PORT:-443}"
  mapfile -t cands < <(docker ps --filter "publish=$edge_port" --format '{{.Names}}')
  if ((${#cands[@]} == 1)); then
    EDGE="${cands[0]}"
    ok "エッジ Caddy: $EDGE（ホストの $edge_port 番を持っているコンテナ）"
  else
    warn "エッジ Caddy のコンテナを特定できません（ホストの $edge_port 番を持っているコンテナ: ${cands[*]:-なし}）。EDGE_CONTAINER=名前 で指定できます"
  fi
else
  ok "エッジ Caddy: $EDGE（EDGE_CONTAINER）"
fi
if [[ -n "$EDGE" ]]; then
  docker inspect "$EDGE" >/dev/null 2>&1 || die "コンテナ $EDGE がありません"
  nets="$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$EDGE")"
  [[ " $nets " == *" $EDGE_NETWORK "* ]] || die "$EDGE は $EDGE_NETWORK ネットワークにつながっていません（つながっているのは: $nets）"
  if docker exec "$EDGE" sh -c 'command -v wget' >/dev/null 2>&1; then
    docker exec "$EDGE" wget -q -T 10 -O /dev/null "http://$ALIAS/" ||
      die "$EDGE から http://$ALIAS/ に届きません"
    ok "$EDGE の中から http://$ALIAS/ が応答しました"
  else
    docker run --rm --network "$EDGE_NETWORK" --entrypoint wget "$IMAGE" -q -T 10 -O /dev/null "http://$ALIAS/" ||
      die "$EDGE_NETWORK ネットワークから http://$ALIAS/ に届きません"
    ok "$EDGE_NETWORK ネットワークから http://$ALIAS/ が応答しました（$EDGE に wget が無いので別のコンテナから確認）"
  fi
fi

# ---- 8. DNS ---------------------------------------------------------------------------------
step 8/9 "DNS（$DOMAIN がこの VPS を向いているか）"
dns_help() {
  info "DNS の管理画面で、次のレコードを足してください（この VPS の向き先${REF_DOMAIN:+。$REF_DOMAIN と同じ}）:"
  info "  $DOMAIN  A  ${ref4:-<VPS の IPv4 アドレス>}"
  if [[ -n "$ref6" ]]; then info "  $DOMAIN  AAAA  $ref6"; fi
  info "反映されたら（数分〜1時間）、もう一度 ./deploy/vps/setup.sh を実行してください。"
  info "先に DNS を済ませるのは、エッジ Caddy が設定を読んだ直後に証明書（Let's Encrypt）を取りに行き、"
  info "DNS がまだだと失敗して、しばらく取り直しが待たされるためです。"
}
resolve() { getent "$1" "$2" 2>/dev/null | awk '{print $1}' | sort -u | tr '\n' ' ' | sed 's/ $//' || true; }
ref4=""
ref6=""
if [[ "${SKIP_DNS_CHECK:-0}" == "1" ]]; then
  warn "DNS の確認を飛ばします（SKIP_DNS_CHECK=1）"
else
  command -v getent >/dev/null 2>&1 || die "getent がありません（DNS を手で確かめたら SKIP_DNS_CHECK=1 で再実行）"
  mine4="$(resolve ahostsv4 "$DOMAIN")"
  mine6="$(getent ahostsv6 "$DOMAIN" 2>/dev/null | awk '$1 !~ /^::ffff:/ {print $1}' | sort -u | tr '\n' ' ' | sed 's/ $//' || true)"
  if [[ -z "$mine4" ]]; then
    warn "$DOMAIN がまだ引けません"
    dns_help
    exit 1
  fi
  if [[ -z "$REF_DOMAIN" ]]; then
    # 比べる相手の指定が無いときは、引けたアドレスを見せて確かめてもらう
    info "$DOMAIN → $mine4${mine6:+ / $mine6}（比べる相手 REF_DOMAIN の指定が無いので、目で確かめます）"
    confirm "$mine4${mine6:+ と $mine6} はこの VPS のアドレスですか" || {
      dns_help
      exit 1
    }
    ok "$DOMAIN → $mine4${mine6:+ / $mine6}"
  else
    ref4="$(resolve ahostsv4 "$REF_DOMAIN")"
    ref6="$(getent ahostsv6 "$REF_DOMAIN" 2>/dev/null | awk '$1 !~ /^::ffff:/ {print $1}' | sort -u | tr '\n' ' ' | sed 's/ $//' || true)"
    if [[ -z "$ref4" ]]; then
      warn "$REF_DOMAIN が引けないので比べられません（$DOMAIN → $mine4）"
      confirm "$mine4 はこの VPS のアドレスですか" || {
        dns_help
        exit 1
      }
    elif [[ "$mine4" != "$ref4" ]]; then
      warn "$DOMAIN → $mine4 ですが、$REF_DOMAIN → $ref4 です"
      dns_help
      exit 1
    fi
    if [[ -n "$mine6" && "$mine6" != "$ref6" ]]; then
      warn "$DOMAIN の AAAA（$mine6）が $REF_DOMAIN（${ref6:-なし}）と違います"
      dns_help
      exit 1
    fi
    ok "$DOMAIN → $mine4${mine6:+ / $mine6}（$REF_DOMAIN と同じ）"
  fi
fi

# ---- 9. エッジ Caddy の設定 -------------------------------------------------------------------
step 9/9 "エッジ Caddy に $DOMAIN を追加"
edge_manual_help() {
  info "エッジ Caddy が読んでいる Caddyfile に、次のブロックを足して再読み込みしてください（deploy/edge-site.caddy と同じ）:"
  sed 's/^/    /' "$EDGE_SITE"
  info "例: docker exec ${EDGE:-<エッジのコンテナ>} caddy reload --config ${EDGE_CF_IN:-<エッジのコンテナ内の Caddyfile のパス>} --adapter caddyfile"
  info "（--config には、エッジが起動時に読んだファイルのコンテナ内のパスを書く。docker inspect -f '{{.Path}} {{.Args}}' <エッジのコンテナ> で分かる）"
  info "足したら、もう一度 ./deploy/vps/setup.sh を実行すると、公開の確認まで進みます。"
}
# エッジが実際に読んでいる Caddyfile のコンテナ内のパス。起動コマンド（.Path と .Args を 1 語ずつ。sh -c "caddy run ..."
# の形にも対応）で caddy より後ろの --config / -c を探す。無ければ caddy run の既定（作業ディレクトリの Caddyfile）
edge_running_config() {
  local wd tok prev="" in_caddy=0 cfg="" found=0
  wd="$(docker inspect -f '{{.Config.WorkingDir}}' "$EDGE" 2>/dev/null || true)"
  [[ -n "$wd" ]] || wd=/
  while IFS= read -r tok; do
    tok="${tok#[\"\']}"
    tok="${tok%[\"\']}"
    [[ -n "$tok" ]] || continue
    if ((in_caddy == 0)); then
      if [[ "$tok" == caddy || "$tok" == */caddy ]]; then in_caddy=1; fi
      continue
    fi
    if [[ "$prev" == --config || "$prev" == -c ]]; then
      cfg="$tok"
      found=1
      break
    fi
    case "$tok" in
      --config=*) cfg="${tok#--config=}" found=1 ;;
      -c=*) cfg="${tok#-c=}" found=1 ;;
    esac
    ((found == 0)) || break
    prev="$tok"
  done < <({
    docker inspect -f '{{.Path}}' "$EDGE"
    docker inspect -f '{{range .Args}}{{.}}{{"\n"}}{{end}}' "$EDGE"
  } 2>/dev/null | tr -s ' \t' '\n\n')
  if ((in_caddy == 0)); then return 0; fi
  [[ -n "$cfg" ]] || cfg="Caddyfile"
  if [[ "$cfg" != /* ]]; then cfg="${wd%/}/$cfg"; fi
  printf '%s' "$cfg"
}
# コンテナ内のパス → ホスト側のパス（いちばん深いマウントで読み替える）
edge_host_path() {
  local best="" bestlen=-1 cand _type src dst
  while IFS='|' read -r _type src dst; do
    [[ -n "$dst" && -n "$src" ]] || continue
    if [[ "$1" == "$dst" ]]; then
      cand="$src"
    elif [[ "$1" == "${dst%/}"/* ]]; then
      cand="${src%/}${1#"${dst%/}"}"
    else
      continue
    fi
    if ((${#dst} > bestlen)); then
      best="$cand"
      bestlen=${#dst}
    fi
  done < <(docker inspect -f '{{range .Mounts}}{{.Type}}|{{.Source}}|{{.Destination}}{{"\n"}}{{end}}' "$EDGE")
  printf '%s' "$best"
}
EDGE_CF="${EDGE_CADDYFILE:-}"
EDGE_CF_IN="${EDGE_CADDYFILE_IN:-}"
if [[ -n "$EDGE" ]]; then
  if [[ -z "$EDGE_CF_IN" ]]; then EDGE_CF_IN="$(edge_running_config)"; fi
  if [[ -z "$EDGE_CF" && -n "$EDGE_CF_IN" ]]; then EDGE_CF="$(edge_host_path "$EDGE_CF_IN")"; fi
fi
if [[ -z "$EDGE" || -z "$EDGE_CF_IN" || -z "$EDGE_CF" || ! -f "$EDGE_CF" ]]; then
  warn "エッジ Caddy の Caddyfile を見つけられません（コンテナ: ${EDGE:-不明}・コンテナ内: ${EDGE_CF_IN:-不明}・ホスト側: ${EDGE_CF:-不明}）。EDGE_CADDYFILE=ホスト側のパス（と、必要なら EDGE_CADDYFILE_IN=コンテナ内のパス）で指定できます"
  edge_manual_help
  exit 1
fi
info "エッジの Caddyfile: $EDGE_CF（コンテナ $EDGE の $EDGE_CF_IN）"
# ホストのファイルが、エッジが読んでいるファイルそのものか（コンテナの中から見た中身と同じか）。違うものを書き換えて
# 再読み込みすると、エッジの設定が丸ごと別物（イメージの既定の Caddyfile など）に置き換わってしまうので、確かめてから触る
edge_same() { docker exec "$EDGE" cat "$EDGE_CF_IN" 2>/dev/null | cmp -s - "$EDGE_CF"; }
if ! edge_same; then
  warn "ホストの $EDGE_CF と、エッジ（$EDGE）の中の $EDGE_CF_IN の中身が一致しません。エッジが読んでいるファイルを確かめられないので、エッジには触れません"
  info "EDGE_CADDYFILE（ホスト側）と EDGE_CADDYFILE_IN（コンテナ内）に、エッジが起動時に読んだ同じファイルを指定して再実行するか、手で足してください"
  edge_manual_help
  exit 1
fi
domain_re="${DOMAIN//./\\.}"
if grep -Eq "^[[:space:]]*(https?://)?${domain_re}([[:space:]:,{]|$)" "$EDGE_CF"; then
  ok "設定済み（変更なし）"
else
  info "次のブロックを $EDGE_CF の末尾に足します:"
  sed 's/^/    /' "$EDGE_SITE"
  if ! confirm "足して、エッジ Caddy を再読み込みしますか"; then
    edge_manual_help
    exit 1
  fi
  [[ -w "$EDGE_CF" ]] || die "$EDGE_CF に書き込めません（sudo で再実行するか、手で足してください）"
  mkdir -p "$VPS_DIR/backups"
  backup="$VPS_DIR/backups/edge-Caddyfile.$(date +%Y%m%d-%H%M%S)"
  cp -p "$EDGE_CF" "$backup"
  # >> で足す（ファイルを置き換えないので、1 ファイルだけをマウントしているコンテナにもそのまま見える）
  {
    if [[ -n "$(tail -c 1 "$EDGE_CF")" ]]; then echo; fi
    echo
    cat "$EDGE_SITE"
  } >>"$EDGE_CF"
  restore_edge() { cat "$backup" >"$EDGE_CF"; } # 同じファイルのまま中身だけ戻す
  if ! edge_same; then
    restore_edge
    warn "足した内容が、エッジ（$EDGE）の中の $EDGE_CF_IN に見えません（ホストの $EDGE_CF は別のファイル）"
    edge_manual_help
    die "エッジには触れずに、$EDGE_CF を元に戻しました（バックアップ: $backup）"
  fi
  if ! out="$(docker exec "$EDGE" caddy validate --config "$EDGE_CF_IN" --adapter caddyfile 2>&1)"; then
    restore_edge
    printf '%s\n' "$out" | grep -i error | tail -n 3 | sed 's/^/    /' || true
    die "足した設定が caddy validate に通らなかったので、元に戻しました（バックアップ: $backup）"
  fi
  if ! out="$(docker exec "$EDGE" caddy reload --config "$EDGE_CF_IN" --adapter caddyfile 2>&1)"; then
    restore_edge
    docker exec "$EDGE" caddy reload --config "$EDGE_CF_IN" --adapter caddyfile >/dev/null 2>&1 || true
    printf '%s\n' "$out" | grep -i error | tail -n 3 | sed 's/^/    /' || true
    die "エッジ Caddy の再読み込みに失敗したので、元に戻しました（バックアップ: $backup）。管理 API が無効（admin off）なら、手で足して docker restart $EDGE してください"
  fi
  CHANGES+=("エッジ Caddy に $DOMAIN を追加した（バックアップ: $backup）")
  ok "追加して再読み込みしました（バックアップ: $backup）"
  warn "エッジの Caddyfile を別の場所（KJ06 の rsync 元など）から上書きしているなら、その元ファイルにも同じブロックを足してください"
fi

# ---- 公開の確認（証明書・配信の規則）-------------------------------------------------------------
step "確認" "https://$DOMAIN/ の証明書と配信の規則"
port="${SMOKE_HTTPS_PORT:-443}"
ip="${SMOKE_RESOLVE_IP:-127.0.0.1}"
url="https://$DOMAIN"
if [[ "$port" != "443" ]]; then url="https://$DOMAIN:$port"; fi
# プロキシ（HTTPS_PROXY など）を通さず、この VPS のエッジへ直接つなぐ
cu=(curl -sS --noproxy "*" --max-time 15 --resolve "$DOMAIN:$port:$ip")
if [[ -n "${SMOKE_CACERT:-}" ]]; then cu+=(--cacert "$SMOKE_CACERT"); fi
info "証明書の取得を待ちます（初回は 1 分ほど）"
code=""
for i in $(seq 1 60); do
  code="$("${cu[@]}" -o /dev/null -w '%{http_code}' "$url/" 2>/dev/null || true)"
  [[ "$code" == "200" ]] && break
  if ((i % 6 == 0)); then info "まだです（$((i * 5)) 秒）"; fi
  sleep 5
done
if [[ "$code" != "200" ]]; then
  "${cu[@]}" -o /dev/null "$url/" 2>&1 | tail -n 2 | sed 's/^/    /' || true
  die "$url/ に HTTPS でつながりません。証明書の取得状況を確認してください:
  docker logs ${EDGE:-<エッジのコンテナ>} 2>&1 | grep -i $DOMAIN | tail
（DNS の反映前に設定した場合は、しばらく待ってから setup.sh を再実行）"
fi
ng=0
check() {
  if [[ "$2" == "1" ]]; then ok "$1"; else
    printf '  \033[31mNG\033[0m %s\n' "$1"
    ng=1
  fi
}
body="$("${cu[@]}" "$url/" || true)"
check "トップが 200 で、アプリの HTML（<div id=\"root\">）を返す" "$([[ "$body" == *'<div id="root">'* ]] && echo 1)"
sw_headers="$("${cu[@]}" -D - -o /dev/null "$url/sw.js" || true)"
check "sw.js が Cache-Control: no-cache" "$(grep -qiE '^cache-control: *no-cache' <<<"$sw_headers" && echo 1)"
index_headers="$("${cu[@]}" -D - -o /dev/null "$url/" || true)"
check "Content-Security-Policy が付いている" "$(grep -qi '^content-security-policy:' <<<"$index_headers" && echo 1)"
missing="$("${cu[@]}" -o /dev/null -w '%{http_code}' "$url/assets/__missing__.js" || true)"
check "存在しない /assets/__missing__.js が 404（index.html を返さない）" "$([[ "$missing" == "404" ]] && echo 1)"
verify="$("${cu[@]}" -o /dev/null -w '%{ssl_verify_result}' "$url/" || true)"
check "証明書が有効（curl の検証に通る）" "$([[ "$verify" == "0" ]] && echo 1)"
((ng == 0)) || die "公開の確認で NG がありました（上を参照）"

echo
printf '\033[1;32m公開しています: https://%s/\033[0m\n' "$DOMAIN"
if ((${#CHANGES[@]} == 0)); then
  echo "今回の変更: なし"
else
  echo "今回の変更:"
  printf '  - %s\n' "${CHANGES[@]}"
fi
if ((INTERVAL >= 60)); then within="約 $((INTERVAL / 60)) 分"; else within="約 ${INTERVAL} 秒"; fi
cat <<EOF

これからは、main で npm run release するたびに、${within}以内に自動で切り替わります。運用のコマンド:
  状態を見る       docker exec $CONTAINER kj19-status
  すぐ更新する     docker exec $CONTAINER kj19-update
  1 つ前に戻す     docker exec $CONTAINER kj19-rollback
  戻したのを解除   docker exec $CONTAINER kj19-rollback --clear
  ログ             docker logs -f $CONTAINER
  止める           docker compose -f deploy/vps/compose.yml down   （公開データは残る）
deploy/vps/ を変えたとき（git pull したあと）は、もう一度 ./deploy/vps/setup.sh を実行してください。
EOF
