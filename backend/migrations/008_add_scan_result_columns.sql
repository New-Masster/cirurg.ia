-- Migration 008: add result_label and result_confidence to scans
ALTER TABLE IF EXISTS scans
  ADD COLUMN IF NOT EXISTS result_label TEXT;

ALTER TABLE IF EXISTS scans
  ADD COLUMN IF NOT EXISTS result_confidence DOUBLE PRECISION;

-- Backfill existing rows from statistics JSON when possible
UPDATE scans
SET result_label = statistics->>'best_label',
    result_confidence = (statistics->>'best_confidence')::double precision
WHERE statistics IS NOT NULL
  AND (statistics ? 'best_label');

-- Note: this migration does not add NOT NULL constraints. If you want to enforce
-- non-null and/or add indexes on result_label/result_confidence, add a follow-up migration.
