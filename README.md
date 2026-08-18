# 営業日報システム (nippo)

営業担当者が日々の顧客訪問内容を報告し、上長がコメント・承認する社内向け日報管理システム。

設計ドキュメントは [`docs/`](./docs) を、実装方針・アーキテクチャは [`CLAUDE.md`](./CLAUDE.md) を参照。

## 技術スタック

- 言語: TypeScript
- フレームワーク: Next.js (App Router)
- UI: shadcn/ui + Tailwind CSS
- APIバリデーション: Zod（`@asteasolutions/zod-to-openapi` で OpenAPI ドキュメントを生成）
- DB: PostgreSQL + Prisma
- テスト: Vitest
- デプロイ: Google Cloud Run（Docker）

## セットアップ

```bash
npm install
cp .env.example .env   # DATABASE_URL を環境に合わせて調整

# ローカルDB（Docker Composeでpostgresを起動する場合）
docker compose up -d db

npx prisma migrate dev
npm run db:seed
```

seedスクリプトは以下のログイン情報を投入する（すべてパスワード `password123`）。

| ロール | メールアドレス |
|---|---|
| 上長 | `sato@example.com` |
| 営業担当者 | `suzuki@example.com` / `tanaka@example.com` |

## よく使うコマンド

```bash
npm run dev              # 開発サーバー起動 (http://localhost:3000)
npm run build             # 本番ビルド
npm run start              # 本番ビルドの起動
npm run lint                # ESLint
npm run test                 # Vitest（単発実行）
npm run test:watch            # Vitest（watchモード）
npm run openapi:generate       # public/openapi.json を生成
npm run db:migrate              # マイグレーション作成・適用（開発用）
npm run db:seed                  # シードデータ投入
npm run db:studio                 # Prisma Studio起動
```

単一テストファイルのみ実行する場合:

```bash
npx vitest run src/lib/services/daily-report-status.test.ts
```

## Cloud Runへのデプロイ

```bash
# イメージビルド
docker build -t <REGION>-docker.pkg.dev/<PROJECT_ID>/<REPO>/nippo:latest .

# Artifact Registryへpush
docker push <REGION>-docker.pkg.dev/<PROJECT_ID>/<REPO>/nippo:latest

# マイグレーションを先に一度だけ適用（複数インスタンスが同時に流さないよう、デプロイと分離する）
DATABASE_URL=... npx prisma migrate deploy

# Cloud Runへデプロイ
gcloud run deploy nippo \
  --image <REGION>-docker.pkg.dev/<PROJECT_ID>/<REPO>/nippo:latest \
  --region <REGION> \
  --set-env-vars DATABASE_URL=<接続文字列> \
  --allow-unauthenticated
```

`DATABASE_URL` は Cloud SQL for PostgreSQL などマネージドDBを想定。Cloud SQL接続の場合は Cloud SQL Auth Proxy（`--add-cloudsql-instances`）の利用を検討する。
