# Verityx

An AI-powered, **privacy-first** information intelligence and claim-verification platform.

Everyday readers frequently encounter viral claims, health advice, news snippets, and complex information online (for example, trendy remedies on social media). Most people do not check claims at all because verifying takes too much effort; when they do check, they default to Google, Reddit, or ChatGPT—none of which are privacy-first or explicitly built to separate verified facts from uncertainty and misinformation.

Verityx helps people verify claims quickly with transparent verdicts (`Verified`, `Uncertain`, or `False`), supporting citations, and reuse of already-checked claims—while putting **user privacy first** so verification queries are never tied to a user's identity for reviewers or turned into a tracking asset.

## Project documents

- [Requirements](docs/REQUIREMENTS.md) — Problem framing, functional requirements (`FR-01`–`FR-13`), non-functional requirements (`NFR-01`–`NFR-07`), quality/access rules, and release scope.
- [Roadmap](docs/ROADMAP.md) — Foundation milestones, v1 release boundary, and deferred features.
- [Architecture and data](docs/ARCHITECTURE.md) — User journeys, request flow, privacy boundaries, and core data model.
- [Technology choices](docs/TECH_STACK.md) — Layer-by-layer options and trade-offs (pending selection).
- [Decision log](docs/DECISIONS.md) — Recorded product and design decisions (`D01`–`D04`).
- [Engineering practices](docs/BEST_PRACTICES.md) — Conventions, privacy/security guardrails, and verification rules.
- [Progress log](docs/PROGRESS.md) — Current status, blockers, and next actions.
- [AI context](AI_CONTEXT.md) — Concise brief for coding assistants.
- [Agent instructions](AGENTS.md) — Guardrails for AI-assisted changes.

## Project status

Project foundation setup is complete (no business features, auth, or application database tables yet). The repo contains a minimal **PERN-style** starter (`PostgreSQL` deferred until schema work, `Express`, `React + Vite`, `Node.js`) with a working `/api/health` endpoint, linting, formatting, and smoke tests. See [Progress log](docs/PROGRESS.md) for verified results and next steps.

### Verified local setup commands

Requires Node.js (verified on `v24.19.0`) and npm (verified on `12.1.0`). PostgreSQL 17 CLI is available locally for the upcoming database milestone.

```sh
# Install dependencies
npm --prefix backend install
npm --prefix frontend install

# Optional local env files (never commit .env)
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Backend checks & dev server (http://localhost:4000/api/health)
npm --prefix backend run lint
npm --prefix backend run format:check
npm --prefix backend test
npm --prefix backend run dev

# Frontend checks, build & dev server (http://localhost:5173)
npm --prefix frontend run lint
npm --prefix frontend run format:check
npm --prefix frontend test
npm --prefix frontend run build
npm --prefix frontend run dev
```

### Key assumption still to verify
- Everyday users will take the extra step to submit a viral claim (or copy a link) into Verityx when the verdict is fast and shows clear `Verified`, `Uncertain`, or `False` reasoning with citations. Validate this with 5–10 real readers using the v1 demo script in [Roadmap](docs/ROADMAP.md).
