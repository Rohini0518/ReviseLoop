/*
  # Add spaced repetition fields to learnings table

  1. Changes to Tables
    - `learnings`
      - Add `last_reviewed_at` (timestamptz, nullable) - Tracks when the learning was last reviewed
      - Add `interval_index` (integer, default 0) - Index into the spaced repetition interval array [1, 3, 7, 14, 30, 90] days

  2. Data Migration
    - For existing learnings, set `last_reviewed_at` to `created_at` (newly added learnings are considered reviewed)
    - For existing learnings, set `interval_index` to 0 (start at first interval)

  3. Notes
    - These fields enable spaced repetition scheduling
    - Stars are calculated dynamically based on these fields (not stored)
    - Interval index ranges from 0 to 5 (6 intervals total)
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'learnings' AND column_name = 'last_reviewed_at'
  ) THEN
    ALTER TABLE learnings ADD COLUMN last_reviewed_at timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'learnings' AND column_name = 'interval_index'
  ) THEN
    ALTER TABLE learnings ADD COLUMN interval_index integer DEFAULT 0;
  END IF;
END $$;

UPDATE learnings
SET last_reviewed_at = created_at
WHERE last_reviewed_at IS NULL;