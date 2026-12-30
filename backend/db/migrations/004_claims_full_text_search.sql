-- Verityx schema: PostgreSQL full-text search index for smarter claim matching (D08)
-- Catches reordered words, stop-word differences, and stemming (e.g., "cures" vs "curing")
-- without adding a vector database in v1.

ALTER TABLE claims
  ADD COLUMN IF NOT EXISTS search_vector tsvector
  GENERATED ALWAYS AS (to_tsvector('english', normalized_text)) STORED;

CREATE INDEX IF NOT EXISTS idx_claims_search_vector
  ON claims USING GIN (search_vector);
