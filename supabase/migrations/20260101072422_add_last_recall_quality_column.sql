/*
  # Add last_recall_quality column to learnings table

  1. Changes to Tables
    - `learnings`
      - Add `last_recall_quality` (text, nullable) - Stores the most recent recall quality from review ('good', 'partial', or 'poor')

  2. Notes
    - This column enables star calculation to use recall quality without querying review_events
    - Value is updated each time a learning is reviewed
    - Nullable because new learnings haven't been reviewed yet
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'learnings' AND column_name = 'last_recall_quality'
  ) THEN
    ALTER TABLE learnings ADD COLUMN last_recall_quality text;
  END IF;
END $$;