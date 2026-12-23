# Requirements

## Problem

- **Users:** First, everyday readers and researchers who encounter viral, health, news, or high-stakes claims online and want trustworthy, cited answers without compromising privacy. (Secondary future personas include people publishing research and retail investors tracking markets.)
- **Current workaround:** Most everyday users do not verify claims at all; when they do, they rely on Google, Reddit, or ChatGPT.
- **Frequency and impact:** Misleading or unverified viral claims (e.g., trendy health remedies on short-form video platforms) can lead to real-world harm when acted on quickly.
- **Observations vs. assumptions:**
  - *Observed / acknowledged constraint:* Everyday users rarely stop to run slow manual research; privacy is a non-negotiable priority (`D01`).
  - *Assumptions to validate:* (1) Users will use a dedicated tool if verification is fast and low-friction; (2) A multi-step verification pipeline with citations can avoid acting as a biased "trust me, I'm an AI" black box; (3) Reusing already-checked claims reduces cost and privacy exposure enough to stay within a student budget.

---

## Functional requirements

### End User requirements (Reader / Researcher)

- **FR-01 — Access the platform privately.**
  - As an End User, I want to register and log in with minimal identity data (or a privacy-preserving session) so that I can use Verityx without exposing my personal profile.
  - Given an unauthenticated visitor, when they complete sign-up or login, then a session is created without storing unnecessary profile fields or linking identity to public claims.
  - Failure case: Invalid credentials or missing required fields show a clear error and grant no access.

- **FR-02 — Submit a claim for verification.**
  - As an End User, I want to submit a claim, article, link, or viral post for verification (checking the already-verified index first) so that I can quickly assess whether it is trustworthy.
  - Given a signed-in user, when they submit a valid claim or URL, then Verityx checks for matching already-verified claims first and otherwise creates a new verification request.
  - Failure case: An empty or malformed submission shows a field error and creates no verification request.

- **FR-03 — Attach supporting evidence or context.**
  - As an End User, I want to attach a screenshot, clip, or source snippet to a claim submission so that reviewers and automated checks have full context.
  - Given a user composing a claim submission, when they attach a supported file within size limits, then it is attached to the request privately.
  - Failure case: An unsupported file type, oversized file, or failed upload shows a clear error and preserves the user's entered claim text and context (`NFR-07`).

- **FR-04 — View personal verification history.**
  - As an End User, I want to view and delete my personal verification history so that I can revisit past checks while controlling my own data.
  - Given a signed-in user, when they open their history, then only their own submissions are listed, with an option to delete any entry.
  - Failure case: Attempting to view or delete another user's history item is denied and leaks no metadata (`NFR-03`).

- **FR-05 — Track verification status and view verdicts with citations.**
  - As an End User, I want to track a claim's verification status and see its verdict (`Verified`, `Uncertain`, or `False`) with citations so that I can make an informed decision.
  - Given a submitted or matched claim, when the user views its status page, then they see its current state (`Pending`, `In Review`, `Resolved`), verdict, reasoning summary, and citations when available.
  - Failure case: If an automated verification step fails or times out, status remains unresolved/error with a retry option and never displays a fabricated verdict (`NFR-07`).

- **FR-06 — Provide feedback on a completed check.**
  - As an End User, I want to rate or flag a completed verdict (helpful, unclear, or disputed) so that inaccurate or biased results can be re-reviewed.
  - Given a resolved claim verdict, when the user submits feedback or flags a concern, then feedback is recorded without exposing the user's identity to reviewers.
  - Failure case: Feedback submitted on a non-existent or unresolved claim is rejected with a clear message.

### Reviewer Lead requirements (Moderator / Coordinator)

- **FR-07 — View anonymized claims in their assigned domain.**
  - As a Reviewer Lead, I want to view anonymized flagged, uncertain, or disputed claims in my assigned topic/domain (e.g., health, finance, news) so that I can oversee quality without seeing who asked.
  - Given a signed-in Reviewer Lead assigned to a domain, when they open the domain queue, then only anonymized claims in that domain are displayed.
  - Failure case: A Reviewer Lead attempting to access another domain or any submitting user's identity is denied (`NFR-03`).

- **FR-08 — Assign claims to Fact-Checkers.**
  - As a Reviewer Lead, I want to assign complex, disputed, or high-impact claims to a Fact-Checker so that ambiguous cases get expert review.
  - Given an unassigned or disputed claim in the Reviewer Lead's domain, when they assign it to an eligible Fact-Checker, then the assignment is saved and the claim appears in that specialist's queue.
  - Failure case: Assigning a claim to an invalid user or outside the lead's domain is rejected with no state change.

- **FR-09 — Monitor pending and overdue claims.**
  - As a Reviewer Lead, I want to monitor pending, `Uncertain`, and overdue verification requests so that bottlenecks are caught early.
  - Given active requests in the domain, when the Reviewer Lead opens the monitoring view, then requests are filterable by status and age.
  - Failure case: An End User or Fact-Checker attempting to open Reviewer Lead monitoring views is denied (`NFR-03`).

- **FR-10 — Review resolved verdicts before/after indexing.**
  - As a Reviewer Lead, I want to review resolved verdicts and citations for accuracy and neutrality before or after they enter the already-checked claim index so that low-quality verdicts are not reused.
  - Given a resolved claim, when the Reviewer Lead approves or returns it for revision, then its index eligibility and audit trail update together.
  - Failure case: Approving a verdict marked `Verified` or `False` without required citations is blocked with a validation error.

### Fact-Checker / Domain Specialist requirements

- **FR-11 — View assigned claims (anonymized).**
  - As a Fact-Checker, I want to view only the claims assigned to me with submitting user identity stripped so that I can focus on factual review.
  - Given a signed-in Fact-Checker, when they open their queue, then assigned anonymized claims and attached evidence are shown.
  - Failure case: Accessing unassigned claims or any user identity metadata is denied (`NFR-03`).

- **FR-12 — Update verification status.**
  - As a Fact-Checker, I want to update a claim's verification status (e.g., `Pending` → `In Review` → `Verified` / `Uncertain` / `False`) so that progress is accurately tracked.
  - Given an assigned claim, when the Fact-Checker applies a valid status transition, then the new status and timestamped history record are saved together.
  - Failure case: An invalid transition or an update by a non-assigned user is rejected with no state change.

- **FR-13 — Add resolution remarks and citations.**
  - As a Fact-Checker, I want to add resolution remarks, reasoning, and authoritative citations so that end users understand *why* a claim received its verdict.
  - Given a claim being resolved, when the Fact-Checker submits remarks and citations, then the verdict explanation is visible to users checking that claim.
  - Failure case: Resolving a claim as `Verified` or `False` without citations or remarks is rejected with a field error.

---

## Non-functional requirements

| ID | Requirement | How to check it |
| --- | --- | --- |
| **NFR-01** | Support an initial user base of approximately 2,000 registered users and handle concurrent lookups against an initial index of already-checked claims. | Seed test data and simulate concurrent lookup load representing peak daily activity. |
| **NFR-02** | Target a response time below 500 ms for 95% of lookups against already-checked claims under a defined test load, and clearly show progress for new multi-step verifications that take longer. | Run 100 timed requests against indexed claims under 20 simulated active users; verify p95 < 500 ms and UI progress state on cache miss. |
| **NFR-03** | End users must never access another user's private verification history, and Reviewer Leads/Fact-Checkers must never see which user submitted a claim. | Sign in as User A and request User B's history ID (expect denial/no data); inspect Reviewer Lead and Fact-Checker API payloads (expect zero user identifiers). |
| **NFR-04** | The application should support both mobile and desktop layouts so users can quickly verify claims while browsing on a phone or researching on a desktop. | Test core flows at mobile (375 px) and desktop (1280 px) widths, plus keyboard-only form navigation and non-colour error indicators. |
| **NFR-05** | The initial deployment and ongoing verification usage should fit within the student's hosting and API budget (e.g., by reusing already-checked claims before triggering new multi-step checks). | Track monthly hosting tier costs and count external LLM/search calls per 100 lookups (expect repeat claims to trigger zero external calls). |
| **NFR-06** | Adding a new claim topic or domain (e.g., health, finance, technology, or news) or new trusted-source rule should require minimal code changes. | Add a new test domain record in configuration/database and verify routing and queues pick it up without rewriting core workflow logic. |
| **NFR-07** | If an attachment upload (screenshot/clip) or an automated verification step fails or times out, the system should show a clear error message, avoid displaying a false verdict, and preserve the user's entered claim and context. | Simulate upload rejection and verification timeout; verify entered text remains intact and no `Verified`/`False` verdict is recorded. |

## End-to-end acceptance tests (Step 14)

### Normal journey
An End User signs in (`FR-01`), submits a viral claim with an optional image (`FR-02`, `FR-03`), checks the already-checked claim index first (`D03`), and—on a miss—sees progress while automated verification runs (`FR-05`). If returned as `Uncertain`, the claim enters the anonymized domain queue (`FR-07`). A Reviewer Lead assigns it to a Fact-Checker (`FR-08`), who reviews evidence, updates status to `False` with remarks and citations (`FR-12`, `FR-13`), and the Reviewer Lead approves it for the index (`FR-10`). The End User reopens private history (`FR-04`) and sees the cited `False` verdict, then submits anonymous feedback (`FR-06`).

### Recovery paths
| Situation | System behaviour | What the user sees |
| --- | --- | --- |
| Signed out or forbidden role | Reject request on server; return sign-in prompt or permission error. | Clear sign-in prompt or access explanation; no protected data shown. |
| Empty claim or missing citation | Reject incomplete input; preserve entered draft; create no invalid record. | Field-level error beside the missing input; draft text stays intact. |
| Repeated submission / lost reply | Match client-generated `request_id` (unique per user) to return existing submission. | The original claim/submission status instead of a duplicate verification run. |
| Database, upload, or external API failure | Roll back incomplete DB writes; preserve draft; do not fabricate a verdict. | Clear error with retry option and no false `Verified`/`False` label. |

## Access matrix

| Record | End User | Reviewer Lead | Fact-Checker |
| --- | --- | --- | --- |
| Own private verification history | Read / Delete | No access | No access |
| Another user's private history | No access | No access | No access |
| Public / already-checked claim index | Read | Read / Approve / Hold | Read |
| Anonymized domain review queue | No access | Read / Assign (own domain) | Read (assigned only) |
| Verdict resolution & citations | Read | Read / Approve / Return | Write (assigned only) |

Access will be tested with role-based automated tests covering denied cross-user reads, denied identity leakage to reviewers, and invalid domain assignments.

---

## Scope

- **Required for v1:** `FR-01`–`FR-13`, `NFR-01`–`NFR-07`, already-checked claim lookup, `Verified / Uncertain / False` verdict workflow with citations, private deletable user history, and anonymized domain review.
- **Deferred (later versions):**
  - **In-feed checker** (browser/social-feed integration while scrolling) — deferred until core verification accuracy and privacy boundaries are proven.
  - **Online shopping / fund-transfer scam detection** — distinct fraud-prevention product workflow.
  - **Retail investor market tracking** — requires real-time financial feeds and higher accountability guarantees.
  - **Publishing / academic citation export** — separate downstream workflow.
