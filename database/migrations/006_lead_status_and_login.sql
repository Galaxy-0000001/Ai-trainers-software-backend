-- =====================================================================
--  006 — lead onboarding status, and a password so a lead can log in
-- =====================================================================

ALTER TABLE leads
  ADD COLUMN status ENUM(
    'onboarding_mail_received',
    'hirepower_account_received',
    'session_link_received',
    'ready_to_client',
    'slack_joined',
    'greenlight_email_received'
  ) NULL COMMENT 'Where the lead is in onboarding' AFTER linkedin_id,
  ADD COLUMN password_hash VARCHAR(255) NULL COMMENT 'bcrypt; empty = lead cannot log in' AFTER status,
  ADD KEY idx_leads_status (status);
