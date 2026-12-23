# Technology choices

> **Status: Proposed baseline for v1** (confirmed for planning on 2026-12-23; recorded in [Decision log](DECISIONS.md) `D05`–`D08`). Revisit any row if prototypes or benchmarks invalidate its assumptions.

## Layer-by-layer selection (Steps 05–09)

| Layer | Requirement | Options considered | Choice | Trade-off |
| --- | --- | --- | --- | --- |
| **Frontend** | Responsive mobile + desktop layout (`NFR-04`), interactive claim/queue dashboards, clear pending/error states (`NFR-07`) | Plain HTML/JS vs. **React + Vite** vs. Next.js | **React + Vite** (`D06`) | Best fit for interactive private dashboards with simple static deployment; weaker built-in SEO (not needed behind sign-in). |
| **Backend / API** | Auth, role & domain checks (`NFR-03`), identity stripping (`D01`), multi-step verification orchestration | **Node.js + Express** vs. Python (FastAPI/Django) | **Node.js + Express** (`D06`) | Single JavaScript/TypeScript language across frontend & backend; if heavy local ML is added later, offload to a separate Python worker. |
| **Database** | Separate `UserSubmission` from anonymized `Claim`, atomic status + history updates, strict foreign keys | **PostgreSQL** vs. MongoDB vs. SQLite (dev only) | **PostgreSQL** (`D07`) | Strong relational constraints and transactions prevent partial status updates and accidental identity leaks; requires schema planning. |
| **Claim matching / index** | Fast lookup (< 500 ms) of already-checked claims (`NFR-02`, `D03`) | **Normalized text + PostgreSQL full-text search** vs. vector DB / embeddings | **PostgreSQL full-text search first** (`D08`) | Zero extra infrastructure and predictable cost for v1; misses heavily paraphrased claims (revisit with measured miss rates). |
| **Verification engine** | Multi-step fact-checking with citations (`D02`) and stripped user identity (`D01`) | **Anonymized hosted LLM API** vs. local/self-hosted model | **Anonymized hosted LLM API** (`D05`) | High accuracy and runs within student hardware/budget; requires strict identity/metadata stripping before every outbound call. |
| **Attachment storage** | Optional screenshot evidence (`FR-03`, `NFR-07`) | Private object storage vs. defer video clips (images only) | **Images only (private storage deferred/minimal in v1)** | Reduces bandwidth, moderation, and hosting costs; revisit if users need video-clip uploads. |
| **Hosting & monitoring** | Initial ~2,000-user load within student budget (`NFR-01`, `NFR-05`) | Free/low-cost PaaS tiers vs. single small VPS | **Low-cost PaaS (exact provider TBD)** | Minimizes ops overhead; monitor external API spend and ensure error logs exclude user IDs paired with claim text. |

## Additional tools evaluated & deferred (Step 10)

| Candidate tool | Problem it solves | Simpler v1 starting point | Evidence needed to adopt later |
| --- | --- | --- | --- |
| **Redis** | Repeated slow reads | PostgreSQL indexes + full-text search | Measured p95 lookup latency exceeds 500 ms (`NFR-02`) after indexing |
| **WebSockets** | Instant two-way updates | Manual refresh / short polling during active check | Reviewers or users demonstrably need sub-second live alerts |
| **Kafka / message queue** | Multi-service event replay | Status history table + DB transactions | Multiple independent services must replay claim events |
| **Vector DB / Elasticsearch** | Paraphrased semantic similarity | Normalized text + PostgreSQL full-text search | High measured miss rate on paraphrased viral claims |
| **Docker** | Cross-machine setup drift | Documented runtime versions & setup commands | Onboarding or deployment breaks repeatedly across machines |
| **Microservices** | Independent scaling/releases | Modular monolith inside one Express backend | Separate compute scaling needed (e.g., dedicated Python ML worker) |
| **GraphQL** | Highly varied client data shapes | Focused REST endpoints | Clients require many divergent query shapes causing over-fetching |

## Decision matrix — Frontend (Step 11)

Ratings are illustrative team scores from **1 (poor fit)** to **5 (strong fit)**.

| Criterion | Weight | React + Vite | Next.js | Plain HTML/JS |
| --- | --- | --- | --- | --- |
| Dashboard & state fit | 40% | 5 (2.0) | 5 (2.0) | 2 (0.8) |
| Team familiarity | 30% | 5 (1.5) | 3 (0.9) | 4 (1.2) |
| Deployment simplicity | 20% | 5 (1.0) | 3 (0.6) | 5 (1.0) |
| Public page SEO / SSR | 10% | 2 (0.2) | 5 (0.5) | 3 (0.3) |
| **Weighted score / 5** | **100%** | **4.7** | **4.0** | **3.3** |

**Sensitivity check:** If Verityx pivots to make *publicly indexed fact-check pages* the primary growth channel—raising SEO/SSR weight to **50%** and lowering Dashboard to **20%**, Familiarity to **20%**, Deployment to **10%**—then React + Vite drops to **3.5** and Next.js rises to **4.4**. Because v1 focuses on private claim submission and role-based review queues, **React + Vite** wins today.

## Planned validation experiment (Step 05)

- **Question:** Can two Reviewer Leads simultaneously assign the same `Uncertain` claim without one silently overwriting the other?
- **Test:** Send two concurrent `assign` requests against the same unassigned claim using a PostgreSQL conditional update / transaction.
- **Expected result:** One request succeeds (`200`), one receives a conflict (`409`), and exactly one `ReviewAssignment` + `StatusHistory` entry is saved.
- **Current status:** *Unknown / untested* (to be executed once implementation starts).

## UI state sketch for the primary screen (Step 07)

- **Empty:** Clean claim input box, optional image attachment control, and "Recent private checks" empty state with a prompt to test a claim.
- **Loading / Pending:** Draft remains visible and locked against duplicate submit (`request_id`); displays *"Checking already-verified claims..."* then step progress if a new check runs.
- **Success:** Structured verdict badge (`Verified`, `Uncertain`, or `False`), concise summary, clickable citations, and anonymous feedback control.
- **Failure / Timeout:** Preserves user's entered claim text and attachment selection; displays plain-language error without colour-only cues and a safe Retry button.
