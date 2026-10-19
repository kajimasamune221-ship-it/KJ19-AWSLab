# shellcheck shell=sh
# kj19-* の共通部品（busybox sh 用。bash の機能は使わない）。各コマンドから「. /usr/local/bin/kj19-lib.sh」で読む。
#
# /live（名前付きボリューム）の中身:
#   releases/<sha>/        取り込んだリリース（site/・Caddyfile・RELEASE.json・.kj19/）
#   releases/.incoming-*   取り込み中の一時ディレクトリ（失敗したら消す）
#   current -> releases/<sha>   公開中のリリース（シンボリックリンクを丸ごと置き換えて切り替える）
#   state/                 last_check（心拍）・last_ok・last_error・history・applied・skip・rejected
#   .lock/                 同時に 2 つの更新が走らないようにするロック

umask 022
LIVE="${LIVE:-/live}"
RELEASES="$LIVE/releases"
STATE="$LIVE/state"
CURRENT="$LIVE/current"
LOCK_DIR="$LIVE/.lock"
REPO_URL="${REPO_URL:-git@github.com:kajimasamune221-ship-it/KJ19-AWSLab.git}"
BRANCH="${BRANCH:-release}"
INTERVAL="${INTERVAL:-300}"
KEEP="${KEEP:-3}"
CADDY_ADMIN="${CADDY_ADMIN:-localhost:2019}"
SITE_ROOT="${SITE_ROOT:-$LIVE/current/site}"
KJ19_CONTAINER="${KJ19_CONTAINER:-kj19-awslab-web}" # VPS（ホスト）から見たこのコンテナの名前（案内の表示だけに使う）
DEPLOY_KEY="/run/secrets/deploy_key"
KNOWN_HOSTS="/etc/kj19/known_hosts"

case "$INTERVAL" in '' | *[!0-9]*) INTERVAL=300 ;; esac
[ "$INTERVAL" -ge 1 ] || INTERVAL=300
case "$KEEP" in '' | *[!0-9]*) KEEP=3 ;; esac
[ "$KEEP" -ge 2 ] || KEEP=2

# git と ssh は、この固定の設定だけで動かす（端末の設定ファイル・対話入力は使わない。ホスト鍵は同梱の 1 本だけ信用する）
export HOME=/tmp
export GIT_TERMINAL_PROMPT=0
export GIT_CONFIG_NOSYSTEM=1
export GIT_CONFIG_GLOBAL=/dev/null
export GIT_SSH_COMMAND="ssh -F /dev/null -i $DEPLOY_KEY -o IdentitiesOnly=yes -o UserKnownHostsFile=$KNOWN_HOSTS -o GlobalKnownHostsFile=/dev/null -o StrictHostKeyChecking=yes -o HostKeyAlgorithms=ssh-ed25519 -o BatchMode=yes -o ConnectTimeout=20"

now_epoch() { date +%s; }
now_human() { TZ=JST-9 date '+%Y-%m-%d %H:%M:%S JST'; }
log() { printf '%s [kj19] %s\n' "$(now_human)" "$*"; }
short() { printf '%.12s' "$1"; }
# 案内に出すコマンドは、VPS のシェルにそのまま貼れる形（docker exec つき）にする
host_cmd() { printf 'docker exec %s %s' "$KJ19_CONTAINER" "$*"; }

is_sha() {
	case "$1" in '' | *[!0-9a-f]*) return 1 ;; esac
	[ "${#1}" -eq 40 ]
}

state_read() { cat "$STATE/$1" 2>/dev/null || true; }
state_write() {
	printf '%s\n' "$2" >"$STATE/.$1.tmp" && mv -f "$STATE/.$1.tmp" "$STATE/$1"
}
history_add() {
	printf '%s %s\n' "$(now_human)" "$*" >>"$STATE/history" || return 1
	if [ "$(wc -l <"$STATE/history")" -gt 300 ]; then
		# busybox の tail・grep は書き込みに失敗しても 0 で終わるので、シェルの printf（失敗すると 1）で書く
		_h="$(tail -n 200 "$STATE/history")" && printf '%s\n' "$_h" >"$STATE/.history.tmp" &&
			mv -f "$STATE/.history.tmp" "$STATE/history" || rm -f "$STATE/.history.tmp"
	fi
}
# 同じエラーが続くとき（GitHub に届かない間など）は、履歴とログに何度も書かない（--quiet のとき）
record_error() {
	state_write last_error "$(now_epoch) $(now_human) $*"
	if [ "$(state_read last_error_msg)" != "$*" ]; then
		state_write last_error_msg "$*"
		history_add "エラー: $*"
		log "エラー: $*"
	elif [ "${QUIET:-0}" != 1 ]; then
		log "エラー: $*"
	fi
}
record_ok() {
	state_write last_ok "$(now_epoch) $(now_human) $1"
	rm -f "$STATE/last_error_msg"
}

# 1 行 1 個の sha のリスト（state/skip・state/applied）。書けなかったら（ディスクがいっぱいなど）1 を返し、
# 元のファイルはそのまま残す。busybox の grep・tail は書き込みに失敗しても 0 で終わるので、出力はいったん
# 変数に受け取り、シェルの printf（失敗すると 1 を返す）で一時ファイルに書いてから rename する
list_has() { [ -f "$STATE/$1" ] && grep -qx "$2" "$STATE/$1"; }
list_write() { # list_write 名前 中身
	if [ -n "$2" ]; then
		printf '%s\n' "$2" >"$STATE/.$1.tmp" || {
			rm -f "$STATE/.$1.tmp"
			return 1
		}
	else
		: >"$STATE/.$1.tmp" || return 1
	fi
	mv -f "$STATE/.$1.tmp" "$STATE/$1"
}
list_remove() {
	[ -f "$STATE/$1" ] || return 0
	list_has "$1" "$2" || return 0
	_c="$(grep -vx "$2" "$STATE/$1")"
	[ "$?" -le 1 ] || return 1 # 1 は「残る行が無い」、2 は読めない
	list_write "$1" "$_c"
}
list_append() {
	list_remove "$1" "$2" || return 1
	printf '%s\n' "$2" >>"$STATE/$1" || return 1
	list_has "$1" "$2" || return 1
	if [ "$(wc -l <"$STATE/$1")" -gt 50 ]; then
		# 詰められなくても、足した行は入っているので失敗にはしない
		_c="$(tail -n 50 "$STATE/$1")" && list_write "$1" "$_c" || true
	fi
}

current_sha() {
	_t="$(readlink "$CURRENT" 2>/dev/null)" || return 0
	_s="${_t##*/}"
	if is_sha "$_s" && [ -d "$RELEASES/$_s" ]; then printf '%s' "$_s"; fi
}

# 1 つ前に公開していたリリース（kj19-rollback の戻り先・新しいリリースへ引き継ぐ assets の出どころ）。
# state/applied は「公開した順」で、最後の行がいつも公開中のリリース
previous_sha() {
	_cur="$(current_sha)"
	[ -f "$STATE/applied" ] || return 0
	_p="$(grep -vx "$_cur" "$STATE/applied" | tail -n 1)"
	if [ -n "$_p" ] && [ -d "$RELEASES/$_p" ]; then printf '%s' "$_p"; fi
}

# current を丸ごと置き換える（rename は不可分なので、配信中の Caddy が中途半端な状態を見ることはない）
switch_current() {
	rm -f "$LIVE/.current.tmp"
	ln -s "releases/$1" "$LIVE/.current.tmp" && mv -T -f "$LIVE/.current.tmp" "$CURRENT"
}

caddy_running() {
	_port="${CADDY_ADMIN##*:}"
	wget -q -T 3 -O /dev/null "http://127.0.0.1:$_port/config/" 2>/dev/null
}
caddy_reload() {
	caddy reload --config "$CURRENT/Caddyfile" --adapter caddyfile "$@"
}

# release の site/assets/ にもともと入っていたファイル（引き継いだものは含めない）
native_assets() {
	if [ -f "$1/.kj19/native-assets" ]; then
		cat "$1/.kj19/native-assets"
	elif [ -d "$1/site/assets" ]; then
		(cd "$1/site/assets" && find . -type f | sed 's|^\./||' | sort)
	fi
}

# from のリリース自身の assets のうち、to に無いものを to へ引き継ぐ（開いたままの古いタブが、途中で
# 古いハッシュのファイルを読みに来ても 404 にならないように）。1 世代前の分だけ引き継ぐので溜まらない。
carry_assets() {
	_from="$1"
	_to="$2"
	_n=0
	mkdir -p "$_to/.kj19" "$_to/site/assets"
	_list="$(mktemp)"
	native_assets "$_from" >"$_list"
	while IFS= read -r _f; do
		[ -n "$_f" ] || continue
		[ -e "$_to/site/assets/$_f" ] && continue
		[ -f "$_from/site/assets/$_f" ] || continue
		mkdir -p "$(dirname "$_to/site/assets/$_f")"
		ln "$_from/site/assets/$_f" "$_to/site/assets/$_f" 2>/dev/null || cp -p "$_from/site/assets/$_f" "$_to/site/assets/$_f"
		printf '%s\n' "$_f" >>"$_to/.kj19/carried-assets"
		_n=$((_n + 1))
	done <"$_list"
	rm -f "$_list"
	echo "$_n"
}

# ---- ロック（mkdir は不可分。持ち主の pid とコンテナ名を書いておき、死んだ持ち主のロックは外す）----
LOCK_HELD=0
lock_acquire() {
	_tries=0
	while ! mkdir "$LOCK_DIR" 2>/dev/null; do
		_tries=$((_tries + 1))
		[ "$_tries" -le 3 ] || return 1
		if lock_is_stale; then
			log "前の更新処理が残したロックを外します"
			rm -rf "$LOCK_DIR"
			continue
		fi
		return 1
	done
	printf '%s %s %s\n' "$$" "$(hostname)" "$(now_epoch)" >"$LOCK_DIR/owner"
	LOCK_HELD=1
}
lock_is_stale() {
	_pid=''
	_host=''
	_ts=''
	read -r _pid _host _ts <"$LOCK_DIR/owner" 2>/dev/null || true
	if [ -z "$_pid" ]; then
		# 作られた直後（owner を書く前）かもしれない。1 分以上たっていれば残骸とみなす
		_m="$(stat -c %Y "$LOCK_DIR" 2>/dev/null || echo 0)"
		[ "$(($(now_epoch) - _m))" -gt 60 ]
		return
	fi
	[ "$_host" = "$(hostname)" ] || return 0 # 別のコンテナ（再起動前）が残したロック
	case "$_ts" in '' | *[!0-9]*) _ts=0 ;; esac
	if kill -0 "$_pid" 2>/dev/null && [ "$(($(now_epoch) - _ts))" -lt 1800 ]; then
		return 1
	fi
	return 0
}
lock_release() {
	if [ "$LOCK_HELD" = 1 ]; then
		rm -rf "$LOCK_DIR"
		LOCK_HELD=0
	fi
}

# 公開中・1 つ前・新しい順に KEEP 件を残して、古いリリースを消す。state/applied の最後が公開中のリリースで
# ない（書けなかった・壊れた）ときは、戻り先を消さないように何も消さない
prune_releases() {
	_cur="$(current_sha)"
	[ -n "$_cur" ] || return 0
	if [ "$(tail -n 1 "$STATE/applied" 2>/dev/null)" != "$_cur" ]; then
		log "state/applied が公開中のリリースと合わないので、古いリリースの片付けは見送ります"
		return 0
	fi
	_prev="$(previous_sha)"
	_keep="$(tail -n "$KEEP" "$STATE/applied" 2>/dev/null || true)"
	for _d in "$RELEASES"/*; do
		[ -d "$_d" ] || continue
		_s="${_d##*/}"
		[ "$_s" = "$_cur" ] && continue
		[ "$_s" = "$_prev" ] && continue
		printf '%s\n' "$_keep" | grep -qx "$_s" && continue
		rm -rf "$_d" && log "古いリリース $(short "$_s") を削除しました"
	done
}

# RELEASE.json の 1 項目（JSON.stringify(..., null, 2) の 1 行 1 項目の形を前提にした簡易な読み取り）
release_field() {
	sed -n -e "s/^  \"$2\": \"\(.*\)\",\{0,1\}\$/\1/p" -e "s/^  \"$2\": \([0-9][0-9]*\),\{0,1\}\$/\1/p" \
		"$1/RELEASE.json" 2>/dev/null | head -n 1
}
release_summary() {
	_c="$(release_field "$1" source_commit)"
	_j="$(release_field "$1" source_subject)"
	_b="$(release_field "$1" built_at)"
	_q="$(release_field "$1" questions_total)"
	printf 'main %s「%s」・作成 %s・%s 問' "$(printf '%.7s' "$_c")" "$_j" "$_b" "$_q"
}
