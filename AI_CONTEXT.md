# Project context

- **Users and problem:** Everyday readers and researchers encounter viral or high-stakes claims online and either skip checking entirely or rely on non-private tools (Google, Reddit, ChatGPT) that lack transparent `Verified / Uncertain / False` verdicts and citations.
- **First release (v1):** Privacy-preserving claim submission, lookup against an index of already-verified claims, multi-step automated verification with citations (falling back to `Uncertain` when evidence is inconclusive), private deletable user history, and an anonymized Reviewer Lead / Fact-Checker workflow (`FR-01`–`FR-13`, `NFR-01`–`NFR-07`).
- **Approved v1 baseline technologies:** React + Vite (frontend), Node.js + Express (backend API), PostgreSQL (relational DB + full-text claim index), anonymized hosted LLM API with stripped metadata (`D05`–`D08`). Details and decision matrix live in [Technology choices](docs/TECH_STACK.md).
- **Privacy boundary (`D01`, `D05`):** Strip user identity and metadata before any external verification call; keep private `UserSubmission` history decoupled from anonymized `Claim` and review queues; allow users to delete their personal history.
- **Current task:** Review and commit the ten planning documents (Step 21). Do not implement features or generate application code yet.
- **Out of scope (deferred from v1):** Real-time in-feed checker (`D04`), live chat, online shopping/fund-transfer scam detection, retail-investor market tracking, and publication-grade citation export workflows.
- **Open question:** Which authoritative sources count as acceptable citations per initial domain (e.g., health, general news)?

Read [progress](docs/PROGRESS.md) and [requirements](docs/REQUIREMENTS.md). Before editing, restate the task and flag missing information. Refresh this brief when priorities change.
