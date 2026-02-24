/*
  # Create review_events table

  1. New Tables
    - `review_events`
      - `id` (uuid, primary key) - Unique identifier for each review event
      - `learning_id` (uuid, not null, foreign key) - References the learning being reviewed
      - `recall_quality` (text, not null) - How well the learning was recalled (good, partial, poor)
      - `reviewed_at` (timestamptz, default now()) - When the review took place

  2. Security
    - Enable RLS on `review_events` table
    - Add policies for public access (no authentication required for this app)

  3. Indexes
    - Add index on learning_id for faster queries
    - Add index on reviewed_at for chronological sorting
*/

CREATE TABLE IF NOT EXISTS review_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  learning_id uuid NOT NULL REFERENCES learnings(id) ON DELETE CASCADE,
  recall_quality text NOT NULL CHECK (recall_quality IN ('good', 'partial', 'poor')),
  reviewed_at timestamptz DEFAULT now()
);

ALTER TABLE review_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all to read review_events"
  ON review_events
  FOR SELECT
  USING (true);

CREATE POLICY "Allow all to insert review_events"
  ON review_events
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow all to update review_events"
  ON review_events
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all to delete review_events"
  ON review_events
  FOR DELETE
  USING (true);

CREATE INDEX IF NOT EXISTS idx_review_events_learning_id ON review_events(learning_id);
CREATE INDEX IF NOT EXISTS idx_review_events_reviewed_at ON review_events(reviewed_at);