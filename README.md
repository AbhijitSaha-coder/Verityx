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

Documentation phase complete. No application code, dependencies, or infrastructure have been created yet. See [Progress log](docs/PROGRESS.md) for open decisions and next steps before implementation begins.

Installation and run commands will be added here once implementation begins.

### Key assumption still to verify
- Everyday users will take the extra step to submit a viral claim (or copy a link) into Verityx when the verdict is fast and shows clear `Verified`, `Uncertain`, or `False` reasoning with citations. Validate this with 5–10 real readers using the v1 demo script in [Roadmap](docs/ROADMAP.md).
