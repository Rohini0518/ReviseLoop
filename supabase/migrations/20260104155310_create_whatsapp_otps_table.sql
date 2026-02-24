/*
  # Create WhatsApp OTPs table

  1. New Tables
    - `whatsapp_otps`
      - `phone` (text, primary key) - Phone number with country code
      - `otp` (text) - 6-digit OTP code
      - `expires_at` (timestamptz) - Expiration timestamp (5 minutes from creation)
      - `created_at` (timestamptz, default now) - Creation timestamp

  2. Security
    - Enable RLS on `whatsapp_otps` table
    - Add policy for service role access only (no public access)

  3. Notes
    - OTPs expire after 5 minutes
    - Old OTPs are automatically overwritten on resend using UPSERT
    - Table is locked down via RLS - only accessible via service role
*/

CREATE TABLE IF NOT EXISTS whatsapp_otps (
  phone text PRIMARY KEY,
  otp text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE whatsapp_otps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role only access"
  ON whatsapp_otps
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);