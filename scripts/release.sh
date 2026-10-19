#!/usr/bin/env bash
# 本番（https://kj19-awslab.kajims.com/）へ公開する。
#
#   npm run release                 検査（npm run check）→ E2E → 本番ビルド → release ブランチへ push
#   npm run release -- --dry-run    push だけしない。組み立てた公開ツリーの場所を表示して残す
#   npm run release -- --skip-e2e   E2E を飛ばす（非常時だけ。大きな警告を出す）
#
# release ブランチは「配信する静的ファイル（site/）と配信設定（Caddyfile）」だけを持つ、毎回 1 コミットだけの
# 自動生成ブランチ。手で編集・push しない。VPS の自動更新コンテナ（deploy/vps/）が数分おきにこのブランチを見て、
# 変わっていれば取り込んで切り替える。VPS はリポジトリのコードを実行しない（ビルドもしない）。
#
# 環境変数:
#   RELEASE_REMOTE         push 先（既定: このリポジトリの origin の URL）
#   RELEASE_COMMIT_FOOTER  リリースコミットの末尾に足す行（例: Co-Authored-By: ...）
#   CADDY                  E2E（npm run test:e2e:caddy）と、docker が使えないときのリリース検査に使う caddy コマンド
#
# push する前に、VPS が取り込むときと同じ検査（deploy/vps/bin/kj19-check-release）を、VPS と同じ版の Caddy
# （deploy/vps/Dockerfile の BASE_IMAGE を docker で。docker が無ければ $CADDY）で行う。どちらも無ければ公開しない。
set -euo pipefail
cd "$(dirname "$0")/.."

DRY_RUN=0
SKIP_E2E=0
for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    --skip-e2e) SKIP_E2E=1 ;;
    -h | --help)
      sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'
      exit 0
      ;;
    *)
      echo "release: 知らないオプションです: $arg（--dry-run / --skip-e2e / --help）" >&2
      exit 2
      ;;
  esac
done

say() { printf '\033[1m==> %s\033[0m\n' "$*"; }
die() {
  printf '\033[31mrelease: %s\033[0m\n' "$*" >&2
  exit 1
}

# ---- 1. 前提条件 ----------------------------------------------------------------------------
say "前提条件を確かめます"
if [[ -n "${BASE_PATH:-}" && "${BASE_PATH}" != "/" ]]; then
  die "BASE_PATH=${BASE_PATH} が設定されています。本番（kj19-awslab.kajims.com 直下）は BASE_PATH なし（/）でビルドします。unset BASE_PATH してから実行してください"
fi
export BASE_PATH=/

branch="$(git symbolic-ref --short -q HEAD || true)"
[[ "$branch" == "main" ]] || die "main ブランチで実行してください（いま: ${branch:-detached HEAD}）"

dirty="$(git status --porcelain --untracked-files=all)"
if [[ -n "$dirty" ]]; then
  printf '%s\n' "$dirty" >&2
  die "コミットしていない変更・追跡していないファイルがあります。公開するのは push 済みのコミットだけです"
fi

git fetch --quiet origin main || die "origin から main を取得できません"
head_sha="$(git rev-parse HEAD)"
origin_sha="$(git rev-parse FETCH_HEAD)"
if [[ "$head_sha" != "$origin_sha" ]]; then
  die "HEAD（${head_sha:0:7}）が origin/main（${origin_sha:0:7}）と一致しません。先に push（または pull）してください"
fi
short_sha="$(git rev-parse --short=7 HEAD)"
subject="$(git log -1 --format=%s HEAD)"
echo "公開するコミット: ${short_sha} ${subject}"

remote="${RELEASE_REMOTE:-$(git remote get-url origin)}"

# VPS（kj19-update）と同じ検査。VPS が受け付けないリリースを push して「公開した」と思い込まないように
vps_image="$(sed -n 's/^ARG BASE_IMAGE=//p' deploy/vps/Dockerfile | head -n 1)"
[[ -n "$vps_image" ]] || die "deploy/vps/Dockerfile から BASE_IMAGE を読めません"
caddy_bin="${CADDY:-$(command -v caddy || true)}"
checker=""
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1 &&
  { docker image inspect "$vps_image" >/dev/null 2>&1 || docker pull -q "$vps_image" >/dev/null 2>&1; }; then
  checker="docker"
elif [[ -n "$caddy_bin" ]]; then
  checker="local"
else
  die "VPS と同じリリースの検査ができません（docker で $vps_image を使えず、caddy コマンドもありません）。docker を使えるようにするか、CADDY=caddy のパス を指定してください"
fi
check_release_tree() { # check_release_tree ディレクトリ → 通らなければ理由を表示して 1
  local out
  if [[ "$checker" == docker ]]; then
    out="$(docker run --rm --network none -e CADDY_ADMIN=localhost:2019 \
      -v "$1:/kj19/tree:ro" -v "$PWD/deploy/vps/bin:/kj19/bin:ro" \
      --entrypoint sh "$vps_image" /kj19/bin/kj19-check-release /kj19/tree 2>&1)"
  else
    out="$(CADDY="$caddy_bin" CADDY_ADMIN=localhost:2019 sh deploy/vps/bin/kj19-check-release "$1" 2>&1)"
  fi || {
    printf '  %s\n' "${out:-（理由を読めません）}" >&2
    return 1
  }
}
if [[ "$checker" == docker ]]; then
  echo "リリースの検査: docker の $vps_image（VPS と同じ版の Caddy）で deploy/vps/bin/kj19-check-release"
else
  echo "リリースの検査: $caddy_bin（$("$caddy_bin" version 2>/dev/null | cut -d' ' -f1)。VPS は $vps_image）で deploy/vps/bin/kj19-check-release"
fi
# deploy/Caddyfile だけ先に確かめる（時間のかかる検査・ビルドの前に止める）。site/ は必須ファイルだけの仮のもの
stub="$(mktemp -d "${TMPDIR:-/tmp}/kj19-release-stub.XXXXXX")"
mkdir -p "$stub/site"
: >"$stub/site/index.html"
: >"$stub/site/sw.js"
: >"$stub/site/manifest.webmanifest"
cp deploy/Caddyfile "$stub/Caddyfile"
if ! check_release_tree "$stub"; then
  rm -rf "$stub"
  die "deploy/Caddyfile を VPS が受け付けません（理由は上。deploy/vps/bin/kj19-check-release の決まり）"
fi
rm -rf "$stub"

# ---- 2. 検査（npm run check → E2E）----------------------------------------------------------
say "npm run check（問題データの検査・検算・多様性・ビルド）"
npm run check

if [[ "$SKIP_E2E" == "1" ]]; then
  printf '\033[41;97m%s\033[0m\n' \
    "!!! --skip-e2e: E2E テスト（機内モードの確認を含む）を飛ばして公開します。非常時だけにしてください !!!" >&2
elif [[ -n "${CADDY:-}" ]] || command -v caddy >/dev/null 2>&1; then
  say "E2E（本番と同じ Caddy の規則・ルート直下とサブパス）"
  npm run test:e2e:caddy
else
  say "E2E（caddy が無いので vite preview で確認）"
  npm run test:e2e
fi

# ---- 3. 本番ビルド（BASE_PATH=/）-------------------------------------------------------------
say "本番ビルド（BASE_PATH=/）"
rm -rf dist
npm run build
for f in index.html sw.js manifest.webmanifest; do
  [[ -f "dist/$f" ]] || die "dist/$f がありません"
done
grep -q '"start_url":"/"' dist/manifest.webmanifest || die "manifest の start_url が / ではありません（BASE_PATH を確かめてください）"

# 検査やビルドの途中で追跡ファイルが変わっていないか（変わっていれば、公開物とコミットが一致しない）
[[ "$(git rev-parse HEAD)" == "$head_sha" ]] || die "検査の途中で HEAD が変わりました"
[[ -z "$(git status --porcelain --untracked-files=all)" ]] || die "検査・ビルドの途中で作業ツリーが変わりました（git status を確認）"

# ---- 4. 公開ツリーを組み立てる ----------------------------------------------------------------
tmp="$(mktemp -d "${TMPDIR:-/tmp}/kj19-release.XXXXXX")"
if [[ "$DRY_RUN" != "1" ]]; then
  trap 'rm -rf "$tmp"' EXIT
fi
tree="$tmp/tree"
mkdir -p "$tree"
say "公開ツリーを組み立てます: $tree"
cp -R dist "$tree/site"
cp deploy/Caddyfile "$tree/Caddyfile"

# 組み立てたツリーそのものを、VPS が取り込むときと同じ検査にかける
check_release_tree "$tree" || die "公開ツリーを VPS が受け付けません（理由は上）。push しません"

SOURCE_COMMIT="$head_sha" SOURCE_SUBJECT="$subject" BUILT_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)" \
  node --input-type=module -e '
    import { readdirSync, readFileSync, writeFileSync } from "node:fs"
    const root = "src/data/questions"
    const byCategory = {}
    let total = 0
    for (const field of readdirSync(root).sort()) {
      for (const file of readdirSync(`${root}/${field}`).filter((f) => f.endsWith(".json")).sort()) {
        const n = JSON.parse(readFileSync(`${root}/${field}/${file}`, "utf8")).length
        byCategory[`${field}/${file.replace(/\.json$/, "")}`] = n
        total += n
      }
    }
    const info = {
      source_commit: process.env.SOURCE_COMMIT,
      source_subject: process.env.SOURCE_SUBJECT,
      built_at: process.env.BUILT_AT,
      questions_total: total,
      questions_by_category: byCategory,
      node_version: process.version,
    }
    writeFileSync(process.argv[1], JSON.stringify(info, null, 2) + "\n")
  ' "$tree/RELEASE.json"

cat >"$tree/README.md" <<EOF
# release ブランチ（自動生成）

自動生成ブランチ。手で編集しない。main の \`npm run release\` で更新する（毎回 1 コミットに置き換わる）。

- \`site/\` … 配信する静的ファイル（main の ${short_sha} を BASE_PATH=/ でビルドしたもの）
- \`Caddyfile\` … コンテナ内 Caddy の配信設定（main の deploy/Caddyfile と同じ）
- \`RELEASE.json\` … 元のコミット・ビルド日時・問題数

VPS の自動更新コンテナ（main の deploy/vps/）がこのブランチを数分おきに確かめ、変わっていれば切り替える。
詳しくは main の docs/deploy.md を参照。
EOF

# ---- 5. 1 コミットだけのブランチにして push ---------------------------------------------------
git -C "$tree" init -q
git -C "$tree" symbolic-ref HEAD refs/heads/release
git -C "$tree" add -A
msg="chore(release): publish ${short_sha}

Source commit: ${head_sha}
Source subject: ${subject}"
if [[ -n "${RELEASE_COMMIT_FOOTER:-}" ]]; then
  msg="${msg}

${RELEASE_COMMIT_FOOTER}"
fi
git -C "$tree" commit -q -m "$msg"
release_sha="$(git -C "$tree" rev-parse HEAD)"

if [[ "$DRY_RUN" == "1" ]]; then
  say "--dry-run: push しません"
  echo "公開ツリー: $tree"
  echo "リリースコミット: $release_sha（push 先の予定: $remote の release ブランチ）"
  exit 0
fi

say "release ブランチへ push します（$remote）"
remote_release="$(git ls-remote --heads "$remote" refs/heads/release | cut -f1)" ||
  die "$remote の release ブランチを確かめられません"
# 確かめた時点から誰かが release を動かしていたら push しない（--force-with-lease）
git -C "$tree" -c push.negotiate=false push --quiet --force-with-lease="refs/heads/release:${remote_release}" "$remote" HEAD:refs/heads/release

now_remote="$(git ls-remote --heads "$remote" refs/heads/release | cut -f1)"
[[ "$now_remote" == "$release_sha" ]] || die "push 後の release（${now_remote:-なし}）が想定（${release_sha}）と違います"

say "release ブランチへ push しました"
echo "リリースコミット: ${release_sha}（元: main ${short_sha} ${subject}）"
echo "VPS の自動更新コンテナが約5分以内に取り込み、VPS 側の検査に通れば切り替えます（ここでは切り替わったかは分かりません）。"
echo "VPS では次で確認できます（「公開中」がこのリリースコミットになっていれば反映済み）:"
echo "  docker exec kj19-awslab-web kj19-status"
echo "  docker logs -f kj19-awslab-web"
