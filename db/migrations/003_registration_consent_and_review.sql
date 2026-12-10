-- Explicit guardian consent and auditable review metadata for youth registration.
ALTER TABLE registration_requests
  ADD COLUMN IF NOT EXISTS guardian_consent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS guardian_consent_method TEXT,
  ADD COLUMN IF NOT EXISTS review_notes TEXT;

CREATE INDEX IF NOT EXISTS idx_registration_requests_created_at
  ON registration_requests(created_at DESC);

-- A guardian link remains pending until the club verifies the relationship
-- through its offline/manual safeguarding process.
