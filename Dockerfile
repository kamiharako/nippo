# syntax=docker/dockerfile:1

# Cloud Run向けマルチステージビルド。Next.js standalone出力 + Prisma Client を含む最小イメージを作る。
# 前提: next.config.ts で output: "standalone" が有効になっていること。
# DBマイグレーション(`prisma migrate deploy`)はこのコンテナの起動時には実行しない。
# 複数インスタンスが同時にマイグレーションを走らせて競合しないよう、
# デプロイパイプライン側で一度だけ `npx prisma migrate deploy` を実行してからトラフィックを切り替えること。

FROM node:20-bookworm-slim AS base
WORKDIR /app
# PrismaのクエリエンジンはNode.js内蔵opensslではなくシステムのlibsslに依存する
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
  && rm -rf /var/lib/apt/lists/*

FROM base AS deps
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci --legacy-peer-deps

FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npx prisma generate
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/prisma ./prisma

USER nextjs

# Cloud RunはPORT環境変数(デフォルト8080)でリッスンポートを指定する
ENV PORT=8080
EXPOSE 8080

CMD ["node", "server.js"]
