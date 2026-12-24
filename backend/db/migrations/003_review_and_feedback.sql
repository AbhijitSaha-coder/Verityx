-- Verityx schema: anonymous feedback (FR-06) and review workflow (FR-07 to FR-13)

-- No user_id stored so reviewers never see who submitted feedback (D01, NFR-03)
CREATE TABLE IF NOT EXISTS feedback (
  feedback_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID NOT NULL REFERENCES claims (claim_id) ON DELETE CASCADE,
  rating TEXT NOT NULL
    CHECK (rating IN ('helpful', 'unclear', 'disputed')),
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_feedback_claim_id ON feedback (claim_id);

-- UNIQUE (claim_id) ensures only one active assignment and prevents competing overwrites (409 Conflict)
CREATE TABLE IF NOT EXISTS review_assignments (
  assignment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID NOT NULL UNIQUE REFERENCES claims (claim_id) ON DELETE CASCADE,
  lead_id UUID NOT NULL REFERENCES users (user_id) ON DELETE RESTRICT,
  checker_id UUID NOT NULL REFERENCES users (user_id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'assigned'
    CHECK (status IN ('assigned', 'in_review', 'resolved')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_review_assignments_checker_id
  ON review_assignments (checker_id);

-- Audit trail written inside the same transaction as status/verdict updates
CREATE TABLE IF NOT EXISTS status_history (
  history_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID NOT NULL REFERENCES claims (claim_id) ON DELETE CASCADE,
  actor_user_id UUID REFERENCES users (user_id) ON DELETE SET NULL,
  previous_status TEXT NOT NULL,
  new_status TEXT NOT NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_status_history_claim_id
  ON status_history (claim_id, created_at ASC);
