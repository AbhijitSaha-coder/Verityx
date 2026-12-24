# Progress log

Add the newest entry first. Keep planned work separate from completed work.

## 2026-12-24 — Implemented FR-01 (minimal privacy-first auth & initial schema)
- **Completed:**
  - Installed `pg` in `backend/` (0 vulnerabilities) and added `DATABASE_URL` / `SESSION_TTL_HOURS` to `backend/.env.example`.
  - Added initial PostgreSQL migration `backend/db/migrations/001_init_auth.sql` (`domains`, `users` with pseudonymous `username` only, and `sessions` with hashed opaque tokens).
  - Implemented `backend/src/modules/auth/` (`password.js` using Node `crypto.scryptSync` + `timingSafeEqual`, `auth.repository.js`, `auth.service.js`, `auth.routes.js`), `backend/src/middleware/requireAuth.js`, and `backend/src/db/pool.js`.
  - Wired `createApp({ authService })` in `backend/src/app.js` and `backend/src/server.js`.
  - Built `frontend/src/api/auth.js`, `frontend/src/components/AuthForm.jsx`, and updated `frontend/src/App.jsx` (pseudonymous register/sign-in, draft preservation on error, session sign-out).
- **Evidence:**
  - `npm --prefix backend run lint` & `format` — passed.
  - `npm --prefix backend test` — passed (`5/5`: health + `FR-01` register, validation/duplicate `409`, wrong password `401`, logout revocation, missing token `401`).
  - `npm --prefix frontend run lint` & `format` — passed.
  - `npm --prefix frontend test` — passed (`2/2`, zero warnings).
  - `npm --prefix frontend run build` — passed (`vite build` in 294 ms).
- **Still untested:** Live PostgreSQL execution (PostgreSQL 17 CLI is installed, server is not currently running).
- **Next action:** Start PostgreSQL, apply `001_init_auth.sql`, then implement `FR-04` (private `user_submissions` history list & hard-delete returning `404` on cross-user access) alongside `claims`/`citations` tables.
- **Related decisions:** `D01`, `D05`, `D07`

## 2026-12-24 — Project foundation setup (Prompt 6)
- **Completed:**
  - Created `.gitignore`, `backend/` (`Node.js + Express` with `GET /api/health`), and `frontend/` (`React + Vite` placeholder showing backend health status).
  - Configured `.env.example`, ESLint, Prettier, and smoke tests (`node --test` + `supertest` on backend; `vitest` + React Testing Library on frontend).
  - Installed minimal dependencies only (`pg` deferred until database schema milestone).
  - Updated `README.md` with verified setup, lint, format, test, and build commands.
  - Per Prompt 6 restrictions: **no** business features, **no** auth, **no** app DB tables, **no** CRUD APIs, **no** dashboards, and **no** git commit/push.
- **Evidence (verified on Node `v24.19.0`, npm `12.1.0`):**
  - `npm --prefix backend run lint` — passed.
  - `npm --prefix backend run format:check` — passed.
  - `npm --prefix backend test` — passed (`1/1`, `GET /api/health` returned `200 ok`).
  - `npm --prefix frontend run lint` — passed (after adding `varsIgnorePattern: '^[A-Z_]'` for React JSX imports).
  - `npm --prefix frontend run format:check` — passed.
  - `npm --prefix frontend test` — passed (`1/1` render smoke test; minor React `act(...)` warning on async fetch update).
  - `npm --prefix frontend run build` — passed (`vite build` succeeded in 283 ms).
- **Still untested / noted:**
  - Browser end-to-end check with both dev servers running simultaneously.
  - `frontend` `npm install` reported 5 dev-dependency audit notices and `npm@12` blocked install scripts for `esbuild` and `fsevents` (build and tests still passed).
  - Concurrency assignment test (`409 Conflict`), p95 < 500 ms lookup benchmark (`NFR-02`), claim-matching accuracy (`D08`), and outbound prompt sanitization (`D05`).
- **Blocker:** Define initial trusted-source rules per domain (e.g., health vs. general news) before implementing verification features.
- **Next action:** Review foundation changes (`git status`), decide when to commit, then plan the first requirement (`FR-01` or `FR-02`) before coding.
- **Related decisions:** `D01`–`D08`

## 2026-12-23 — Completed 21-step planning set (pre-implementation)
- **Completed:**
  - Completed Steps 01–20 across all ten Verityx Markdown files (`README.md`, `AI_CONTEXT.md`, `AGENTS.md`, `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/DECISIONS.md`, `docs/TECH_STACK.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`, `docs/BEST_PRACTICES.md`).
  - Added MoSCoW prioritization & one-minute v1 demo script in `docs/ROADMAP.md` (Step 04).
  - Recorded `NFR-01`–`NFR-07` verification methods, normal journey, and recovery acceptance tests in `docs/REQUIREMENTS.md` (Steps 03, 14).
  - Added layer-by-layer stack table, deferred-tools table, frontend decision matrix + sensitivity test, concurrency experiment plan, and UI state sketch in `docs/TECH_STACK.md` (Steps 05–11).
  - Documented bidirectional request path, `request_id` idempotency, deletion rules, atomic transactions, and outbound identity stripping in `docs/ARCHITECTURE.md` (Steps 12–13).
  - Logged decisions `D01`–`D08` in `docs/DECISIONS.md` (Step 19).
  - Left `Student_Project_Templates/` unmodified as the original reference templates.
- **Evidence:** Committed and pushed to GitHub `main` at `103d997`.
