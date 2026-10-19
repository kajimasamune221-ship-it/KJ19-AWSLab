# ビルド → Caddy で静的配信する2段構成
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# サブパス（例: kajims.com/aws/）で出すときは --build-arg BASE_PATH=/aws/
ARG BASE_PATH=/
ENV BASE_PATH=${BASE_PATH}
# 問題データの検査と検算に通らないものはイメージにしない
RUN npm run validate && npm run verify && npm run build

FROM caddy:2.10-alpine
COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist /srv
