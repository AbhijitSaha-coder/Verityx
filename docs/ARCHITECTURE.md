# Architecture and data

> **Note:** Conceptual architecture aligned with the proposed v1 baseline (`React + Vite`, `Node.js + Express`, `PostgreSQL`, anonymized LLM API + cached claim index). See [Technology choices](TECH_STACK.md) and [Decision log](DECISIONS.md).

## User journey

**End User (everyday claim check):**
Submit claim / link (+ optional image) → check already-checked claim index first (`D03`) → either return existing cited verdict (< 500 ms target) *or* run multi-step automated verification with progress indicator → receive `Verified`, `Uncertain`, or `False` verdict with citations → optionally submit anonymous feedback or save/delete from private history.

**Reviewer Lead & Fact-Checker (escalation path):**
Flagged / `Uncertain` / disputed claim enters anonymized domain queue (user identity stripped) → Reviewer Lead assigns to Fact-Checker → Fact-Checker reviews evidence, updates status, and attaches remarks + authoritative citations → Reviewer Lead approves for the already-checked claim index.

## Privacy boundary (core architectural rule — `D01`, `D05`)

- **Identity separation:** Private user history (`UserSubmission`) is decoupled from the public/shared `Claim` and `ReviewQueue`. Reviewer Leads and Fact-Checkers only ever receive anonymized claim content and approved attachments.
- **Outbound sanitization:** Before any cache-miss claim is sent to an external search or LLM API, the backend strips `user_id`, IP/session identifiers, and personal metadata—sending only the normalized claim text needed for verification.
- **Reuse before external calls:** Looking up an already-checked claim avoids sending a fresh external query whenever a reliable match already exists.
- **Data minimization & deletion:** Users can delete their personal history entries without deleting anonymized, approved entries in the shared claim index.

## Request path — bidirectional trace (Step 12)

| Stage | Outbound (`POST /api/claims/verify`) | Return path / failure change |
| --- | --- | --- |
| **1. Browser (React + Vite)** | Validates non-empty input, attaches client-generated `request_id`, sends claim text/URL (+ optional image ref). | Shows loading state; on error/timeout preserves draft and offers Retry with the same `request_id`. |
| **2. API (Node.js + Express)** | Verifies session (authentication) and role (authorization), checks `request_id` idempotency, normalizes claim text. | Returns `401/403` on auth failure, `400` with field errors on invalid input, or existing result on duplicate `request_id`. |
| **3. PostgreSQL** | Checks normalized `Claim` index (full-text match). On hit, saves `UserSubmission` referencing `claim_id`. On miss, creates `Claim` (`pending`) + `VerificationRun` + `UserSubmission` in **one transaction**. | Transaction rolls back on any DB write failure so no partial claim or orphaned submission remains. |
| **4. External Verification (cache miss only)** | Strips all user identity/metadata and runs multi-step verification (retrieve sources → evaluate → structured verdict + citations). | On timeout/error, marks `VerificationRun` as failed and returns retryable state—**never** fabricates a `Verified`/`False` verdict (`NFR-07`). |
| **5. Response** | Returns `200` for cached hit or `202` with run handle/status for async multi-step verification. | Browser confirms receipt and displays verdict card + citations once resolved. |

### Distinguishing a failed save from a lost reply (Step 12)
If the database fails *before* committing, no `UserSubmission` exists. If the network drops *after* the server commits, the user sees a network error even though the request succeeded. Every submission carries a stable client-generated `request_id` (unique per `user_id` in `UserSubmission`). Retrying with the same `request_id` returns the original submission and claim status instead of creating a duplicate record or triggering a second paid verification run.

## Data model (Step 13)

| Entity | Primary key | Foreign keys | Optional / unique / privacy constraints |
| --- | --- | --- | --- |
| `User` | `user_id` | — | Unique minimal login identifier (required); `role` (`end_user`, `reviewer_lead`, `fact_checker`); optional `domain_id` for reviewers |
| `Domain` | `domain_id` | — | Unique `slug` (e.g., `health`, `news`, `finance`); configurable without major code changes (`NFR-06`) |
| `Claim` | `claim_id` | `domain_id` | Normalized claim text (unique hash/index); `verdict` (`pending`, `verified`, `uncertain`, `false`); `indexed` flag; **NO `user_id`** |
| `UserSubmission` | `submission_id` | `user_id`, `claim_id` | Unique (`user_id`, `request_id`) for idempotency; optional `attachment_ref`; private to `user_id`; deletable by owner |
| `VerificationRun` | `run_id` | `claim_id` | Tracks pipeline state (`running`, `completed`, `failed`), timestamps, optional `failure_reason` |
| `Citation` | `citation_id` | `claim_id` | Source URL, title, source tier, optional excerpt; at least one required before resolving `Claim` as `verified` or `false` |
| `ReviewAssignment` | `assignment_id` | `claim_id`, `lead_id`, `checker_id` | Links anonymized `Claim` to Reviewer Lead and Fact-Checker in the same `domain_id` |
| `StatusHistory` | `history_id` | `claim_id`, `actor_user_id` (internal audit only) | `previous_status`, `new_status`, optional `remarks`, `created_at`; never exposes submitting `user_id` |
| `Feedback` | `feedback_id` | `claim_id` | `rating` (`helpful`, `unclear`, `disputed`), optional note; **NO `user_id`** exposed to reviewers |

### Key relationships, deletion & transaction rules
- **One-to-many:** One `User` owns many `UserSubmission` records. One `Claim` has many `VerificationRun`, `Citation`, and `StatusHistory` entries.
- **Atomic unit (transaction example):** When a Fact-Checker resolves a claim or a Reviewer Lead assigns it, update `Claim` / `ReviewAssignment` **and** insert the `StatusHistory` row inside a single PostgreSQL transaction so status and audit history never drift.
- **Deletion rule:** Deleting a `UserSubmission` removes the user's private link/history and any private unapproved attachment reference, while preserving the anonymized `Claim` and approved `Citation` entries if already indexed. Deactivating a Fact-Checker's `User` account preserves historical `StatusHistory` links for audit integrity.
- **Competing-write rule:** Claim assignment checks `WHERE status = 'pending' OR assignee_id IS NULL` inside a transaction so two Reviewer Leads cannot silently overwrite each other (`409 Conflict` on the second request).
