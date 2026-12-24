-- Verityx schema: anonymized claims, citations, and private user_submissions (FR-04)

CREATE TABLE IF NOT EXISTS claims (
  claim_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  domain_id UUID REFERENCES domains (domain_id) ON DELETE SET NULL,
  normalized_text TEXT NOT NULL,
  claim_hash TEXT NOT NULL UNIQUE,
  verdict TEXT NOT NULL DEFAULT 'pending'
    CHECK (verdict IN ('pending', 'verified', 'uncertain', 'false')),
  summary TEXT,
  indexed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS citations (
  citation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID NOT NULL REFERENCES claims (claim_id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  title TEXT NOT NULL,
  source_tier TEXT,
  excerpt TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_citations_claim_id ON citations (claim_id);

-- Private to user_id; hard-deleted on owner request without removing anonymized claims (D01, FR-04)
CREATE TABLE IF NOT EXISTS user_submissions (
  submission_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users (user_id) ON DELETE CASCADE,
  claim_id UUID NOT NULL REFERENCES claims (claim_id) ON DELETE RESTRICT,
  request_id TEXT NOT NULL,
  attachment_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, request_id)
);

CREATE INDEX IF NOT EXISTS idx_user_submissions_user_created
  ON user_submissions (user_id, created_at DESC);
