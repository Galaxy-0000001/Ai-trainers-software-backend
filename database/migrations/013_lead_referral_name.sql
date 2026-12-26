-- Add referral name to leads and keep it available after trainer conversion.
ALTER TABLE leads
  ADD COLUMN referral_name VARCHAR(100) NULL AFTER linkedin_id;
