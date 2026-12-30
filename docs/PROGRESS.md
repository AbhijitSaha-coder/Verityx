# Progress log

Add the newest entry first. Keep planned work separate from completed work.

## 2026-12-30 — Added editorial Light/Dark mode toggle and reviewer claim-check tab
- **Completed:**
  - Added a persistent **Light / Dark mode toggle** in the `Verityx` masthead (`localStorage` key `verityx_theme`, respects `prefers-color-scheme` on first load).
  - Added warm archival charcoal `[data-theme='dark']` palette in `frontend/src/styles.css` preserving the broadsheet Verification Desk aesthetic (no neon/blur).
  - Fixed reviewer UX gap in `frontend/src/App.jsx` by adding `Review queue` | `Check a claim` tabs for `reviewer_lead` and `fact_checker` accounts so reviewers can submit claims without signing out.
  - Replaced hardcoded `#ffffff` input background with `var(--input-bg)` for clean dark-mode contrast.
- **Evidence:**
  - Verified live backend `GET /api/health` returns `200 OK` with CORS allowing `http://localhost:5173`.
  - `npm --prefix frontend run format` & `lint` — passed.
  - `npm --prefix frontend test` — passed (`10/10`).
  - `npm --prefix frontend run build` — passed (`vite build` in 289 ms).
- **Still untested:** Visual check of dark mode contrast in browser.
- **Next action:** Review both modes and test claim submission live at `http://localhost:5173`.
- **Related decisions:** `D01`, `D06`

## 2026-12-30 — Redesigned UI into editorial Verification Desk aesthetic
- **Completed:**
  - Replaced generic dark SaaS/glass gradients with an authentic investigative-journalism broadsheet palette (warm archival newsprint `#f4f1ea`, ink `#171717`, forest `#1e3a2f`, crisp `1px` rules, zero neon/blur).
  - Updated typography to **Newsreader** (editorial serif headings & claim quotes), **IBM Plex Sans** (body), and **IBM Plex Mono** (stamps, metadata, labels).
  - Styled broadsheet double-rule masthead in `frontend/src/App.jsx`, ledger-style stats strip, sharp editorial stamp verdict badges (`Verified`, `Uncertain`, `False`, `Pending`), and footnote-style citation rows in `frontend/src/styles.css`.
- **Evidence:**
  - `npm --prefix frontend run format` & `lint` — passed.
  - `npm --prefix frontend test` — passed (`10/10`).
  - `npm --prefix frontend run build` — passed (`vite build` in 293 ms, CSS bundle 13.07 kB).
- **Still untested:** Visual check of the new editorial theme in mobile and desktop browser viewports.
- **Next action:** Review live at `http://localhost:5173`.
- **Related decisions:** `D01`, `D02`, `D06`

## 2026-12-30 — Polished UI/UX v2 (2-column workspace, pipeline indicator, stats & source tiers)
- **Completed:**
  - Added Plus Jakarta Sans + JetBrains Mono typography and architectural dot-grid background in `frontend/index.html` and `frontend/src/styles.css`.
  - Upgraded signed-in End User layout in `frontend/src/App.jsx` to a responsive 2-column workspace (`ClaimSubmitForm` + `HistoryView`, collapsing smoothly below 860 px).
  - Added one-click sample claim chips, live character counter (`0/1000`), and animated 3-step privacy pipeline indicator (`1. Strip identity` → `2. Check index & sources` → `3. Build verdict`) in `ClaimSubmitForm.jsx`.
  - Added compact verdict summary stats strips in `HistoryView.jsx` and `ReviewQueueView.jsx`, readable timestamps on history entries, and citation source-tier labels (`Medical authority`, `Peer-reviewed paper`, `Encyclopedia`).
- **Evidence:**
  - `npm --prefix frontend run format` & `lint` — passed.
  - `npm --prefix frontend test` — passed (`10/10`).
  - `npm --prefix frontend run build` — passed (`vite build` in 309 ms).
- **Still untested:** Visual check of the new 2-column layout in mobile and desktop browser windows.
- **Next action:** Review live at `http://localhost:5173`; add Assign & Resolve forms in `ReviewQueueView.jsx` when ready.
- **Related decisions:** `D01`, `D02`, `D06`

## 2026-12-30 — Upgraded Verityx UI/UX (Obsidian glass intelligence theme)
- **Completed:**
  - Redesigned `frontend/src/styles.css` and `frontend/index.html` into a dark-first, translucent glass intelligence UI with radial ambient lighting, refined spacing, accessible keyboard focus outlines, and `prefers-reduced-motion` support.
  - Added sticky `vx-topbar` with geometric shield/check SVG Verityx brand mark, live status indicator dot, and compact user pill in `frontend/src/App.jsx`.
  - Upgraded `AuthForm.jsx` (hero copy + trust chips + segmented mode tabs), `ClaimSubmitForm.jsx` (dashed upload zone + elevated verdict cards + citation link chips), `HistoryView.jsx` (hover cards + pill feedback row + danger-hover delete), and `ReviewQueueView.jsx` (styled verdict filter + status pills).
  - Kept all existing headings, labels, roles, and non-colour-only verdict text intact.
- **Evidence:**
  - `npm --prefix frontend run format` & `lint` — passed.
  - `npm --prefix frontend test` — passed (`10/10`).
  - `npm --prefix frontend run build` — passed (`vite build` in 309 ms, CSS bundle 11.51 kB).
- **Still untested:** Visual manual check across mobile and desktop viewports in a live browser.
- **Next action:** Start dev servers and preview the refreshed UI at `http://localhost:5173`.
- **Related decisions:** `D01`, `D02`, `D06`

## 2026-12-30 — Implemented PostgreSQL full-text search claim matching (D08)
- **Completed:**
  - Added migration `backend/db/migrations/004_claims_full_text_search.sql` with a stored `search_vector` (`to_tsvector('english', normalized_text)`) and `GIN` index on `claims`.
  - Added `findSimilarClaim(normalizedText)` in `backend/src/modules/claims/claims.repository.js` using `plainto_tsquery('english', $1)` + `ts_rank(...) >= 0.05` (preferring indexed claims first).
  - Updated `backend/src/modules/claims/claims.service.js` to check exact `claim_hash` first (`matchType: 'exact'`), then full-text fallback (`matchType: 'full_text'`), before making any external verifier call.
  - Updated `frontend/src/components/ClaimSubmitForm.jsx` to show when a similar already-checked claim matched.
  - Added full-text fallback test in `backend/src/modules/claims/claims.test.js`.
- **Evidence:**
  - Applied `004_claims_full_text_search.sql` to local PostgreSQL `verityx` (`ALTER TABLE`, `CREATE INDEX`).
  - Live SQL verification: `'indigestion garlic soup curing'` matched `'Viral garlic soup cures indigestion overnight'` (`verdict: false`, `rank: 0.4636`).
  - `npm --prefix backend run format` & `lint` — passed.
  - `npm --prefix backend test` — passed (`21/21`).
  - `npm --prefix frontend run format` & `lint` — passed.
  - `npm --prefix frontend test` — passed (`10/10`).
  - `npm --prefix frontend run build` — passed (`vite build` in 283 ms).
- **Still untested:** Heavy paraphrasing with synonyms (if miss rates stay high later, evaluate embeddings/`pgvector` per `D08`).
- **Next action:** Add Assign & Resolve forms to `ReviewQueueView.jsx` (`FR-08`, `FR-12`, `FR-13`) and configure `GEMINI_API_KEY` locally.
- **Related decisions:** `D03`, `D07`, `D08`

## 2026-12-24 — Added hybrid live retrieval (Wikipedia + PubMed) + optional Gemini synthesis
- **Completed:**
  - Upgraded `backend/src/modules/claims/verifier.js` to `createHybridVerifier`:
    - Strips user identity (`normalizedText` only) before any outbound request (`D01`, `D05`).
    - Retrieves live public citations from **Wikipedia Search API** and (for health-related claims) **PubMed E-utilities** with zero API keys required.
    - When `GEMINI_API_KEY` is configured in `backend/.env`, synthesizes a grounded `verified` / `uncertain` / `false` verdict strictly from retrieved citations (downgrading ungrounded outputs to `uncertain`).
    - Without `GEMINI_API_KEY`, still returns real clickable citations and safely marks `uncertain` for human review.
  - Added `GEMINI_API_KEY` / `GEMINI_MODEL` placeholders to `backend/.env.example` and `backend/src/config/env.js`.
  - Added `backend/src/modules/claims/verifier.test.js` covering retrieval-only, grounded Gemini synthesis, and ungrounded downgrade.
- **Evidence:**
  - `npm --prefix backend run format` & `lint` — passed.
  - `npm --prefix backend test` — passed (`20/20`).
  - Live lookup for `"vitamin C cold cure"` returned `5` real citations (2 PubMed peer-reviewed papers + 3 Wikipedia articles) with zero API keys.
- **Still untested:** Live Gemini API synthesis (requires user setting `GEMINI_API_KEY` in local `backend/.env`).
- **Next action:** Add `GEMINI_API_KEY` to `backend/.env` when ready for automated verdict synthesis alongside the live citations.
- **Related decisions:** `D01`, `D02`, `D05`

## 2026-12-24 — Running live locally against PostgreSQL 17 (Option 1 E2E verified)
- **Completed:**
  - Created local PostgreSQL database `verityx` and applied migrations `001_init_auth.sql`, `002_claims_and_history.sql`, and `003_review_and_feedback.sql` (all 9 tables created cleanly).
  - Added `backend/src/db/seed.js` (`npm --prefix backend run seed`) seeding `health` and `news` domains plus demo reviewer accounts (`lead_demo` / `checker_demo`).
  - Upgraded `backend/src/modules/claims/verifier.js` with a curated local reference verifier (keeping strict identity stripping) that returns authoritative citations for known test claims and safely routes unknown/inconclusive claims to `uncertain` for human review.
  - Updated `backend/src/modules/reviews/reviews.repository.js` so unclassified claims (`domain_id IS NULL`) also appear in the Reviewer Lead queue.
  - Configured local `.env` files (ignored by Git) and started backend (`http://localhost:4000`) and frontend (`http://localhost:5173`) dev servers.
- **Evidence:**
  - `npm --prefix backend test` (`17/17`), `npm --prefix frontend test` (`10/10`), `npm --prefix frontend run build` — passed.
  - Live PostgreSQL E2E check passed:
    - `GET /api/health` → `{ status: 'ok' }`
    - Registered `e2e_reader` (`end_user`)
    - Submitted known claim (`garlic soup ... indigestion`) → `false` with `1` NHS citation
    - Submitted inconclusive claim (`purple tea`) → `uncertain`
    - Signed in as `lead_demo` (`reviewer_lead`) → confirmed inconclusive claim appeared in `/api/reviews/queue?status=uncertain` with `leaks userId: false`, `leaks username: false`
- **Still untested:** Real external LLM/search API provider (currently using curated local reference rules until deployment), binary object storage upload for `FR-03`.
- **Next action:** Test interactively in the browser at `http://localhost:5173`, then swap `verifier.js` to an external provider with API key when moving toward deployment.
- **Related decisions:** `D01`–`D08`

## 2026-12-24 — Added responsive UI styles (NFR-04) and FR-03 image attachment validation
- **Completed:**
  - Added `frontend/src/styles.css` (responsive mobile + desktop layout, keyboard focus outlines, non-colour-only alert/verdict labels, clean card spacing) and imported it in `frontend/src/main.jsx`.
  - Added optional image attachment validation (`FR-03`) in `frontend/src/components/ClaimSubmitForm.jsx` and `frontend/src/api/claims.js` (allows PNG/JPEG/WebP up to 5 MB; rejects invalid types/sizes with a clear error while preserving claim text per `NFR-07`).
  - Added `FR-03` test in `frontend/src/components/ClaimSubmitForm.test.jsx`.
- **Evidence:**
  - `npm --prefix frontend run lint` & `format` — passed.
  - `npm --prefix frontend test` — passed (`10/10`, zero warnings).
  - `npm --prefix frontend run build` — passed (`vite build` in 282 ms, includes CSS bundle).
- **Still untested:** Binary file upload to private object storage (only client-side validation + `attachmentRef` metadata sent right now), live PostgreSQL execution of `001`–`003` migrations, and real external LLM/search verification provider.
- **Next action:** Start PostgreSQL locally and apply migrations `001`–`003` for a live end-to-end run, and decide on the external verification provider / object storage when ready.
- **Related decisions:** `D01`–`D08`

## 2026-12-24 — Implemented FR-06 & FR-07 to FR-13 (anonymous feedback & review workflow)
- **Completed:**
  - Added PostgreSQL migration `backend/db/migrations/003_review_and_feedback.sql` (`feedback` with no `user_id`, `review_assignments` with `UNIQUE (claim_id)`, and `status_history`).
  - Added `backend/src/middleware/requireRole.js` (`403` on unauthorized roles).
  - Implemented `backend/src/modules/feedback/` (`POST /api/claims/:claimId/feedback`, storing zero `user_id`).
  - Implemented `backend/src/modules/reviews/` (`GET /api/reviews/queue`, `POST /api/reviews/claims/:claimId/assign`, `POST /api/reviews/claims/:claimId/approve`, `GET /api/reviews/assigned`, `PATCH /api/reviews/claims/:claimId/resolve`) wired into `backend/src/app.js` and `backend/src/server.js`.
  - Verified Step 05 competing-write test: simultaneous assignments return one `201` and one `409 Conflict`.
  - Blocked definite `verified`/`false` resolutions and index approvals without citations and remarks.
  - Built `frontend/src/api/reviews.js`, `frontend/src/components/ReviewQueueView.jsx`, `frontend/src/components/ReviewQueueView.test.jsx`, added anonymous feedback buttons to `frontend/src/components/HistoryView.jsx`, and wired role-based views in `frontend/src/App.jsx`.
- **Evidence:**
  - `npm --prefix backend run lint` & `format` — passed.
  - `npm --prefix backend test` — passed (`17/17`: health, `FR-01`, `FR-02`, `FR-04`, `FR-05`, `FR-06`, and `FR-07`–`FR-13` including concurrent `409 Conflict`).
  - `npm --prefix frontend run lint` & `format` — passed.
  - `npm --prefix frontend test` — passed (`9/9`, zero warnings).
  - `npm --prefix frontend run build` — passed (`vite build` in 289 ms).
- **Still untested:** Live PostgreSQL execution of `001`–`003` migrations, real external LLM/search verification provider, and optional screenshot upload (`FR-03`, "Could have").
- **Next action:** Start PostgreSQL locally and run migrations `001`–`003` to verify live DB queries end to end, configure initial domains & trusted-source rules, and optionally style the UI / add `FR-03` image attachments.
- **Related decisions:** `D01`–`D08`

## 2026-12-24 — Implemented FR-02 & FR-05 (claim submission, cache lookup, idempotency, cited verdicts)
- **Completed:**
  - Implemented `backend/src/modules/claims/` (`claimText.js`, `verifier.js`, `claims.repository.js`, `claims.service.js`, `claims.routes.js`, `claims.test.js`) wired into `backend/src/app.js` and `backend/src/server.js`.
  - Enforced already-checked claim index lookup before external verification (`D03`), `requestId` idempotency preventing duplicate submissions (`UNIQUE (user_id, request_id)`), outbound identity stripping passing only `normalizedText` (`D01`, `D05`), and downgrading uncited definite verdicts to `uncertain` (`D02`).
  - Default `verifier.js` safely returns `uncertain` when no live LLM/search provider is configured (`NFR-07`).
  - Added `GET /api/claims/:claimId` status tracking (`FR-05`).
  - Built `frontend/src/api/claims.js`, `frontend/src/components/ClaimSubmitForm.jsx`, `frontend/src/components/ClaimSubmitForm.test.jsx`, and wired claim submission to refresh `HistoryView` inside `frontend/src/App.jsx`.
- **Evidence:**
  - `npm --prefix backend run lint` & `format` — passed.
  - `npm --prefix backend test` — passed (`14/14`: health, `FR-01`, `FR-02`, `FR-04`, `FR-05`).
  - `npm --prefix frontend run lint` & `format` — passed.
  - `npm --prefix frontend test` — passed (`7/7`, zero warnings).
  - `npm --prefix frontend run build` — passed (`vite build` in 278 ms).
- **Still untested:** Live PostgreSQL execution and real external LLM/search verification provider (not yet configured).
- **Next action:** Implement `FR-06` (anonymous verdict feedback/disputes) and the anonymized review workflow (`FR-07`–`FR-13`: Reviewer Lead queue, `409 Conflict` assignment, Fact-Checker status updates with `StatusHistory` transactions and required citations).
- **Related decisions:** `D01`, `D02`, `D03`, `D05`, `D07`, `D08`

## 2026-12-24 — Implemented FR-04 (private verification history & hard-delete)
- **Completed:**
  - Added PostgreSQL migration `backend/db/migrations/002_claims_and_history.sql` (`claims` with no `user_id`, `citations`, and `user_submissions` with `UNIQUE (user_id, request_id)`).
  - Implemented `backend/src/modules/history/` (`history.repository.js`, `history.routes.js`, `history.test.js`) wired into `backend/src/app.js` and `backend/src/server.js`.
  - Enforced `404` on missing or cross-user delete (preventing ID metadata leakage per `NFR-03`), `400` on invalid UUID, and immediate hard-delete of `user_submissions` while preserving anonymized `claims`.
  - Built `frontend/src/api/history.js`, `frontend/src/components/HistoryView.jsx`, `frontend/src/components/HistoryView.test.jsx`, and wired `HistoryView` into `frontend/src/App.jsx`.
- **Evidence:**
  - `npm --prefix backend run lint` & `format` — passed.
  - `npm --prefix backend test` — passed (`10/10`: health, `FR-01`, and `FR-04` including `401`, ownership filtering, hard-delete preserving claim, cross-user `404`, and malformed UUID `400`).
  - `npm --prefix frontend run lint` & `format` — passed.
  - `npm --prefix frontend test` — passed (`5/5`, zero warnings).
  - `npm --prefix frontend run build` — passed (`vite build` in 291 ms).
- **Still untested:** Live PostgreSQL execution of `001_init_auth.sql` and `002_claims_and_history.sql` (local PostgreSQL server not yet started).
- **Next action:** Implement `FR-02` (claim submission with already-checked index lookup, `request_id` idempotency, and outbound identity stripping) and `FR-05` (status & cited verdicts).
- **Related decisions:** `D01`, `D03`, `D05`, `D07`, `D08`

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
