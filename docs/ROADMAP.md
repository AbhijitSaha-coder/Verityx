# Roadmap

## Foundation
- [x] Investigate problem space (target users, existing habits, difficulties, assumptions, practical trade-offs, future ideas).
- [x] Draft requirements (`FR-01`–`FR-13`, `NFR-01`–`NFR-07`), conceptual architecture, decisions, and agent rules.
- [x] Define the concrete privacy boundary (`D01` / `D05`: strip user identity & metadata before any external call; keep private history separate and deletable).
- [x] Compare and approve options in [Technology choices](TECH_STACK.md) and log decisions in [Decision log](DECISIONS.md).
- [ ] Define trusted source criteria per initial domain (e.g., health, news).
- [x] Commit all ten Markdown files in the Verityx project root and verify the commit (Step 21).

## MoSCoW prioritization (Step 04)

| Priority | Feature | Decision rationale |
| --- | --- | --- |
| **Must have** | Private auth & deletable history (`FR-01`, `FR-04`), claim submission (`FR-02`), cached claim lookup (`D03`), `Verified / Uncertain / False` verdict with citations (`FR-05`), anonymized review queue & assignment (`FR-07`–`FR-13`), server-side access checks (`NFR-03`) | Core journey breaks without these—users cannot safely verify claims or escalate uncertain verdicts without leaking identity. |
| **Should have** | Feedback / dispute flagging (`FR-06`), overdue/pending queue filters (`FR-09`), mobile-friendly layout (`NFR-04`), configurable domain list (`NFR-06`) | Important for quality and usability, though reviewers can scan short queues manually in the earliest prototype. |
| **Could have** | Image screenshot attachment (`FR-03`) | Helpful for social-media posts, though users can still paste claim text or links if file storage is deferred briefly. |
| **Won't have (v1)** | In-feed checker (`D04`), live chat, online shopping/payment scam detection, retail-investor market tracking, academic citation export | Explicitly outside v1 scope to protect timeline, budget, and privacy review focus. |

## First release (v1)
**Goal:** Prove the smallest complete, privacy-preserving verification loop end to end.

- **One-minute v1 demo script:**
  1. Sign in as an End User and paste a **previously checked** claim → returns existing cited verdict in < 500 ms without triggering an external API call.
  2. Submit a **new, ambiguous** viral health claim (e.g., trendy remedy) → system strips user identity, runs multi-step verification, returns `Uncertain` with progress indicator, and queues it anonymized.
  3. Sign in as a Reviewer Lead → confirm **zero user identity** is visible in the queue, then assign the claim to a Fact-Checker.
  4. Sign in as the Fact-Checker → update status to `False` with reasoning and authoritative citations; Reviewer Lead approves it for the index.
  5. Return to End User's private history → see the updated cited verdict, confirm another user cannot view it, and delete the personal history item without removing the anonymized indexed claim.

## Later versions
- **In-feed checker (`D04`):** Browser/mobile integration that checks claims while users scroll, backed by the already-checked claim index so everyday readers do not have to copy-paste claims. *Evidence needed:* v1 verification accuracy and clear privacy-preserving feed-reading model.
- **Additional personas & domains:** Dedicated workflows for publishers/researchers (citation export) and retail investors (time-sensitive market claims). *Evidence needed:* Sustained demand and domain-specific source verification rules.
- **Paraphrased claim matching:** Stronger detection when the same viral claim is worded differently across platforms. *Evidence needed:* Observed miss rates in v1 lookup logs.
- **Separate trust/fraud product (optional future track):** Online shopping and payment-link verification (recognized during discovery as a distinct real-time fraud workflow).
