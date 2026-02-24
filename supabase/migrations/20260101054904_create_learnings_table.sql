/*
  # Create learnings table

  1. New Tables
    - `learnings`
      - `id` (uuid, primary key) - Unique identifier for each learning entry
      - `title` (text, nullable) - Optional title for the learning
      - `content` (text, not null) - Main explanation of what was learned
      - `difficulty` (text, nullable) - How hard it was to understand (easy, medium, hard)
      - `important` (boolean, default false) - Whether this learning is marked as important
      - `created_at` (timestamptz, default now()) - When the learning was created

  2. Security
    - Enable RLS on `learnings` table
    - Add policies for public access (no authentication required for this app)
*/

CREATE TABLE IF NOT EXISTS learnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text,
  content text NOT NULL,
  difficulty text CHECK (difficulty IN ('easy', 'medium', 'hard') OR difficulty IS NULL),
  important boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE learnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all to read learnings"
  ON learnings
  FOR SELECT
  USING (true);

CREATE POLICY "Allow all to insert learnings"
  ON learnings
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow all to update learnings"
  ON learnings
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow all to delete learnings"
  ON learnings
  FOR DELETE
  USING (true);