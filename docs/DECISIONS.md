# Decision log

Keep previous entries when a decision changes. Record new choices as `D05`, `D06`, etc.

## D01 — Privacy takes priority over convenience and personalization
- Date and owner: 2026-12-23, Project owner
- Status: Accepted
- Context: Verityx promises both privacy-first operation and multi-step live verification with citations, which can conflict when external APIs or search queries are involved.
- Alternatives: (a) Cloud-first personalized assistant optimizing for speed/convenience; (b) Privacy-first architecture separating user identity from claims and minimizing external data exposure.
- Choice and reason: **Privacy first.** Turning user queries (e.g., health or financial questions) into trackable user profiles undermines the core trust proposition.
- Consequences: Harder engineering constraints; less personalization; concrete boundaries (what leaves the device, retention limits) must be defined before coding.
- Revisit when: Defining the exact external-verification API strategy and testing real latency/cost in a prototype.

## D02 — Three-tier verdicts (`Verified`, `Uncertain`, `False`) with citations
- Date and owner: 2026-12-23, Project owner
- Status: Accepted
- Context: Binary true/false labels risk misleading users on ambiguous topics or becoming an untrusted "AI black box."
- Alternatives: (a) Binary true/false output; (b) Open-ended chat reply without structured verdict; (c) Structured `Verified / Uncertain / False` verdict with required citations for definite verdicts.
- Choice and reason: Option (c) gives users transparent evidence when available and explicitly signals uncertainty when sources conflict or evidence is missing.
- Consequences: More validation logic (blocking `Verified` or `False` without citations) and a clear escalation path to human review for `Uncertain` claims.
- Revisit when: User testing shows whether readers interpret `Uncertain` clearly or ignore it.

## D03 — Check already-verified claim index before running new automated checks
- Date and owner: 2026-12-23, Project owner
- Status: Accepted
- Context: Multi-step LLM verification is slow, costly for a student budget (`NFR-05`), and exposes more external queries than necessary.
- Alternatives: (a) Run a fresh multi-step check for every submission; (b) Match against an index of already-checked, approved claims first and only run new checks on a miss.
- Choice and reason: Option (b) directly improves response time (`NFR-02`), lowers API spend (`NFR-05`), and reduces fresh external queries tied to a single user (`D01`).
- Consequences: Needs careful claim normalization/matching and a stale-claim re-verification policy for time-sensitive topics.
- Revisit when: False-positive claim matches or outdated cached verdicts appear in testing.

## D04 — Defer in-feed checker until core verification workflow is validated
- Date and owner: 2026-12-23, Project owner
- Status: Proposed
- Context: Discovery showed everyday users often do not proactively leave their feed to verify claims, making an in-feed checker a compelling future capability.
- Alternatives: (a) Build browser/social-feed integration in v1; (b) Ship the standalone web/mobile-responsive verification workflow first (`FR-01`–`FR-13`), then add in-feed checking.
- Choice and reason: Option (b) keeps v1 achievable on a student timeline while proving accuracy, citation quality, and privacy separation before adding feed-reading permissions.
- Consequences: Higher initial friction to adopt in v1; reduces risk of shipping an invasive feed-reading extension with weak verification quality.
- Revisit when: Core v1 verification passes accuracy and usability checks with initial test users.

## D05 — Strip user identity & metadata before any external verification call
- Date and owner: 2026-12-23, Project owner
- Status: Accepted
- Context: Live verification of novel claims requires external search/LLM API calls, which can conflict with `D01` (privacy-first) if user identifiers are included.
- Alternatives: (a) Strict local-only models (high hardware/latency cost, narrower accuracy); (b) Anonymous session-only with zero history; (c) Strip all user identity/metadata before outbound calls while storing private history separately and deletably.
- Choice and reason: Option (c) balances real-world verification accuracy within a student budget with strict identity protection and user data control.
- Consequences: Must enforce outbound prompt sanitization and separate private `UserSubmission` records from shared `Claim` rows (`NFR-03`).
- Revisit when: Local open-weight models become cheap/fast enough to handle multi-step verification accurately on student infrastructure.

## D06 — React + Vite frontend with Node.js + Express backend
- Date and owner: 2026-12-23, Project owner
- Status: Accepted (for v1 planning)
- Context: Verityx v1 centers on private interactive claim forms, verdict dashboards, and role-based review queues (`FR-01`–`FR-13`, `NFR-04`).
- Alternatives: Next.js full-stack, plain HTML/JS, Python (FastAPI/Django).
- Choice and reason: Weighted decision matrix in [Technology choices](TECH_STACK.md) scored React + Vite at 4.7/5 vs. Next.js at 4.0/5 for private dashboard workflows and deployment simplicity. Pairing with Express keeps one language across the v1 codebase.
- Consequences: Weak public SEO (acceptable for private v1 dashboards). If heavy local ML is later added, isolate it behind a Python worker service.
- Revisit when: Publicly indexed fact-check pages become the primary acquisition channel.

## D07 — PostgreSQL as the primary relational database
- Date and owner: 2026-12-23, Project owner
- Status: Accepted (for v1 planning)
- Context: Status changes must stay atomic with `StatusHistory`, competing Reviewer Lead assignments must not overwrite each other, and `UserSubmission` must remain cleanly separated from `Claim` (`NFR-03`).
- Alternatives: MongoDB, SQLite (dev only).
- Choice and reason: PostgreSQL enforces foreign keys, uniqueness constraints (`user_id`, `request_id`), and ACID transactions natively while fitting student-tier hosting (`NFR-05`).
- Consequences: Requires upfront schema design and disciplined migrations.
- Revisit when: Unstructured document workloads or extreme horizontal write scale justify adding another store.

## D08 — PostgreSQL full-text search before adding a vector database
- Date and owner: 2026-12-23, Project owner
- Status: Accepted (for v1 planning)
- Context: Already-checked claim lookup (`D03`) needs to be fast (< 500 ms, `NFR-02`) without introducing extra infrastructure or cost in v1 (`NFR-05`).
- Alternatives: Dedicated vector DB / embedding search, Elasticsearch.
- Choice and reason: Start with normalized claim text + PostgreSQL full-text search to keep v1 simple and debuggable.
- Consequences: May miss heavily paraphrased versions of the same viral claim.
- Revisit when: Measured v1 miss rates show paraphrased duplicate claims drive significant unnecessary external API calls.
