# KJ19-AWSLab の本番コンテナ（VPS・自動更新つき）。docs/deploy.md の「5. 本番に出す」を参照。
# 公式の caddy イメージに、Alpine 公式パッケージの git と ssh クライアントを足しただけ。
# release ブランチ（ビルド済みの静的ファイル＋Caddyfile）を取り込んで配信する。リポジトリのコードは実行しない。
#
# BASE_IMAGE はローカルのリハーサル（scripts/rehearse-vps.sh）専用。apk が使えない環境で、git と ssh が
# 最初から入ったイメージを土台にするため。本番は既定の公式 caddy をそのまま使う。
ARG BASE_IMAGE=caddy:2.10-alpine
FROM ${BASE_IMAGE}
RUN (command -v git && command -v ssh) >/dev/null 2>&1 || apk add --no-cache git openssh-client
COPY github_known_hosts /etc/kj19/known_hosts
COPY bin/ /usr/local/bin/
RUN chmod 0644 /etc/kj19/known_hosts && chmod 0755 /usr/local/bin/kj19-*
LABEL org.kajims.kj19.mode="auto-update"
ENV SITE_ROOT=/live/current/site CADDY_ADMIN=localhost:2019 LIVE=/live
ENTRYPOINT ["kj19-entrypoint"]
CMD []
