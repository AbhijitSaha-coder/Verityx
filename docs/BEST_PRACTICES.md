# Engineering practices

- **Naming and modules:** Keep user-identity data strictly separated from shared verification modules (for example, keep private `user_submissions` / history handlers separate from anonymized `claims`, `verification_runs`, and `review_queue` modules).
- **Server-side validation & access:** Validate all inputs, file types/sizes, status transitions, and role/domain permissions on the server. Never trust client-supplied roles or user IDs. Keep all credentials and API keys outside Git.
- **Privacy by default:** Never log raw personal claims together with user identifiers in shared monitoring logs. Strip submitting user identity before forwarding any claim to Reviewer Leads, Fact-Checkers, or external verification services.
- **Citation discipline:** Never allow a definite `Verified` or `False` verdict to be saved or indexed without at least one supporting citation and remark (`FR-10`, `FR-13`).
- **UI states:** Explicitly define loading/progress, empty results, timeout/error, and retry states for every screen—especially multi-step verification and attachment uploads—while preserving entered form data (`NFR-07`).
- **Testing per requirement:** For each `FR-xx` and `NFR-xx`, test (1) success path, (2) invalid input or missing citation, and (3) denied cross-user or identity-leaking access (`NFR-03`).
- **Change hygiene:** Review staged changes and explain any AI-generated code before committing. Update `docs/DECISIONS.md` and `docs/PROGRESS.md` when behavior or priorities change.

## Verification

- *Current phase (docs only):* Check that internal Markdown links resolve, requirement IDs (`FR-01`–`FR-13`, `NFR-01`–`NFR-07`) match across documents, and no template placeholders (`CampusFix`, bracketed prompts) remain in the Verityx docs.
- *Later phase (code):* Record verified lint, test, and build commands here once the stack is configured.
