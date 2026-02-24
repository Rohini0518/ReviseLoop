/*
  # Add user ownership to learnings table

  1. Schema Changes
    - Add `user_id` column to `learnings` table
      - Type: uuid (references auth.users)
      - Nullable: yes (to support existing guest learnings)
      - Default: null

  2. Security Updates
    - Drop existing permissive RLS policies
    - Add restrictive policies for authenticated users:
      - Users can only view their own learnings
      - Users can only insert learnings associated with their account
      - Users can only update their own learnings
      - Users can only delete their own learnings
    - Add policies for guest users (unauthenticated):
      - Can view learnings without user_id
      - Can insert learnings without user_id
      - Can update learnings without user_id
      - Can delete learnings without user_id

  3. Important Notes
    - Existing learnings will have user_id = NULL (guest learnings)
    - Auth migration will merge guest learnings into user accounts
    - Foreign key constraint ensures data integrity with auth.users
*/

-- Add user_id column
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'learnings' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE learnings ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Drop old permissive policies
DROP POLICY IF EXISTS "Allow all to read learnings" ON learnings;
DROP POLICY IF EXISTS "Allow all to insert learnings" ON learnings;
DROP POLICY IF EXISTS "Allow all to update learnings" ON learnings;
DROP POLICY IF EXISTS "Allow all to delete learnings" ON learnings;

-- Authenticated users can view their own learnings
CREATE POLICY "Users can view own learnings"
  ON learnings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Authenticated users can insert learnings associated with their account
CREATE POLICY "Users can insert own learnings"
  ON learnings
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Authenticated users can update their own learnings
CREATE POLICY "Users can update own learnings"
  ON learnings
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Authenticated users can delete their own learnings
CREATE POLICY "Users can delete own learnings"
  ON learnings
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Guest users can view learnings without user_id
CREATE POLICY "Guests can view guest learnings"
  ON learnings
  FOR SELECT
  TO anon
  USING (user_id IS NULL);

-- Guest users can insert learnings without user_id
CREATE POLICY "Guests can insert guest learnings"
  ON learnings
  FOR INSERT
  TO anon
  WITH CHECK (user_id IS NULL);

-- Guest users can update learnings without user_id
CREATE POLICY "Guests can update guest learnings"
  ON learnings
  FOR UPDATE
  TO anon
  USING (user_id IS NULL)
  WITH CHECK (user_id IS NULL);

-- Guest users can delete learnings without user_id
CREATE POLICY "Guests can delete guest learnings"
  ON learnings
  FOR DELETE
  TO anon
  USING (user_id IS NULL);