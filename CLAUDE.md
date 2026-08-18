# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev                 # dev server (Turbopack), http://localhost:3000
npm run build                # production build (also used by the Dockerfile)
npm run lint                  # eslint (Next core-web-vitals + typescript config, unchanged from create-next-app defaults)
npm run test                   # vitest run (all tests)
npx vitest run <path>            # single test file
npm run openapi:generate          # regenerates public/openapi.json from src/lib/openapi/paths.ts
npm run db:migrate                 # prisma migrate dev
npm run db:seed                     # prisma/seed.ts — 3 sales reps (1 manager, 2 reports), 5 customers, all password123
npm run db:studio                    # Prisma Studio
docker compose up -d db                # local Postgres for dev (see docker-compose.yml)
```

Node on this machine is 20.13.1, older than several packages now want (Prisma 7, Vitest 4/Vite 8+rolldown, jsdom 27+). `prisma`/`@prisma/client` are pinned to 6.19.3 and `vitest`/`vite`/`@vitejs/plugin-react`/`jsdom` to the 3.x/6.x/4.x/26.x lines deliberately — don't bump these without checking Node compatibility first, the newer majors fail to install or fail at runtime (`ERR_REQUIRE_ESM` from rolldown/std-env) on this Node version.

## What this project is

営業日報システム（Sales Daily Report System）: an internal tool where sales reps log daily customer visits, and a fixed manager per rep reviews, comments on, and approves each report.

All specs live under `docs/`, written and maintained together (they cross-reference each other and must stay consistent when one changes):

- `docs/requirements.md` — functional requirements and the daily-report status state machine
- `docs/er-diagram.md` — Mermaid ER diagram and table definitions (source of truth for the data model)
- `docs/screen-definition.md` — screen inventory (SC00–SC09) and screen transition diagram
- `docs/api-specification.md` — REST endpoint definitions, request/response shapes, error codes
- `docs/test-specification.md` — test cases and the status-transition test matrix

## Core architecture (spans all five docs — read this before changing any one of them)

**Entities**: `SALES_REP` (self-referencing `manager_id` — a manager is just another row in the same table, not a separate role/table), `CUSTOMER`, `DAILY_REPORT` (parent, one per rep per date), `VISIT_REPORT` (child rows, multiple customer visits per daily report).

**Status state machine** (`DAILY_REPORT.status`): `draft → submitted → approved`, with an optional `submitted → draft` reject path. This machine is the backbone of both the API (`/submit`, `/approve`, `/reject` are separate action endpoints, not generic PUT) and the screens (SC02 edits are only allowed in `draft`; SC05 is where a manager acts on `submitted`). Any change to allowed transitions must be updated in all of: the state diagram in `requirements.md`, the transition table in `test-specification.md`, and the endpoint behavior in `api-specification.md`.

**Manager comment** lives directly on `DAILY_REPORT` (`manager_comment`, `commented_at`) rather than a separate comments table — by design, there is exactly one comment per report, tied to the report's fixed manager (`SALES_REP.manager_id`), not a free-form thread.

**Auth**: email+password login, server-side session identified via an HttpOnly/Secure `sid` cookie (`docs/api-specification.md` §1.2, §2). The daily-report creator and the approving manager are both derived from the logged-in session — never taken from request body/params — so permission checks (`403 FORBIDDEN`) are: PUT/DELETE/submit require the session user to be the report's `sales_rep_id`; approve/reject require the session user to be that rep's `manager_id`.

**Screen ↔ API ↔ test mapping**: each screen definition names the API endpoints it calls; each API endpoint doc lists which screens use it; each test case cites both. When adding a feature, update requirements → ER/state diagram → screens → API → tests in that order, since later docs assume the earlier ones as their contract.

## Implementation architecture

**API layer is snake_case, Prisma is camelCase.** `src/lib/serializers.ts` converts Prisma models to the wire-format DTOs defined in `docs/api-specification.md`; route handlers never return Prisma objects directly. Request bodies are validated (and their shape defined) by the Zod schemas in `src/lib/schemas/*`, which double as the OpenAPI source: `src/lib/openapi/paths.ts` registers every endpoint against those same schemas, and `npm run openapi:generate` renders `public/openapi.json`. Keep schema + route + OpenAPI-path changes together — the schema is the single definition used by both.

**Status transitions are centralized** in `src/lib/services/daily-report-status.ts` (`assertCanPerformAction`), not re-implemented per route. `src/lib/services/daily-report-status.test.ts` runs the full matrix from `docs/test-specification.md` §3. Any change to what's allowed goes there first, then the docs.

**Two data-access paths, both wrapping the same Prisma models**: `src/lib/data/*` is read-only, used by Server Components for SSR (`app/(app)/**/page.tsx`); `src/app/api/**/route.ts` is the mutating REST surface used by client components (forms) via `fetch`. Both call into `src/lib/services/daily-report.ts` / `src/lib/serializers.ts` rather than duplicating query or permission logic.

**Auth**: `src/lib/auth.ts` (Node-only, imports Prisma — never import it from `proxy.ts`) does the real session lookup (`requireCurrentSalesRep`, `getCurrentSalesRep`). `src/proxy.ts` (Next.js 16's renamed `middleware.ts`) only checks whether the `sid` cookie is present, to redirect unauthenticated page loads to `/login` fast — it deliberately does NOT validate the session against the DB, since Prisma shouldn't be pulled into the proxy bundle. `src/lib/session-cookie.ts` exists solely to give both files a Prisma-free place to import the cookie name/options from. The 401/403 checks that actually matter run per-request in `requireCurrentSalesRep()` and the ownership/manager assertions in `src/lib/services/daily-report.ts`.

**Deployment**: `Dockerfile` is a 3-stage build (`deps` → `builder` → `runner`) producing a `next build`-with-`output: "standalone"` image for Cloud Run. `prisma generate` needs `prisma/schema.prisma` present before `npm ci` runs (postinstall hook), so the `deps` stage copies `prisma/` before installing. The base image needs `openssl` installed explicitly (Debian slim doesn't ship it, and Prisma's query engine needs libssl both at generate-time and at runtime). Migrations (`prisma migrate deploy`) are intentionally NOT run from the container's entrypoint — Cloud Run can run many instances of the same revision concurrently, so migrations belong in a separate one-shot deploy step (see README's deploy section).

## Open decisions

Each doc ends with a "未確定・要確認事項" (open questions) section — check these before making an implementation choice that the docs haven't settled (e.g., password reset flow, delete vs. soft-delete, department/org hierarchy, session expiry policy).

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
