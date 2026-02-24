/*
  # Update Cron Jobs for Hourly Reminder System
  
  1. Changes Made
    - Delete the old `daily-digest-morning` cron job (jobid: 1)
    - Create new `hourly-reminder-check` cron job that runs every hour
    - Verify `otp-log-cleanup` cron job exists (already present)
  
  2. New Cron Job Details
    - **hourly-reminder-check**: Runs every hour at :00 (0 * * * *)
      - Triggers whatsapp-auth edge function with {"action": "daily_digest"}
      - Uses service_role key for authorization (bypasses gatekeeper)
      - Works with Phase 3 timezone logic to only send reminders when user's local time matches their preference
  
  3. Security Notes
    - Uses service_role key to ensure cron job can trigger the function
    - Function implements timezone-aware gatekeeper that checks each user's local hour
    - Only users whose local time matches their preferred reminder time receive notifications
*/

-- Delete the old daily-digest-morning cron job
SELECT cron.unschedule('daily-digest-morning');

-- Create new hourly reminder check job
-- Runs every hour and the edge function will determine who gets notified based on timezone
SELECT cron.schedule(
  'hourly-reminder-check',
  '0 * * * *', -- Every hour at :00
  $$
    select
      net.http_post(
        url:='https://cfarssxaenvtvixqossf.supabase.co/functions/v1/whatsapp-auth',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNmYXJzc3hhZW52dHZpeHFvc3NmIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNjUzMzk3NywiZXhwIjoyMDUyMTA5OTc3fQ.3bdca92a1f77500529a6a7d4005aee380d40e7c47fd23e"}',
        body:='{"action": "daily_digest"}'
      ) as request_id;
  $$
);

-- Verify otp-log-cleanup exists (create if missing)
-- This cleans up old OTP logs daily at midnight
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM cron.job WHERE jobname = 'otp-log-cleanup'
  ) THEN
    PERFORM cron.schedule(
      'otp-log-cleanup',
      '0 0 * * *', -- Daily at midnight
      $schedule$
        DELETE FROM otp_logs WHERE created_at < now() - interval '24 hours'
      $schedule$
    );
  END IF;
END $$;
