-- Expand lead onboarding to the Hirepower pipeline stages.
ALTER TABLE leads
  MODIFY COLUMN status ENUM(
    'invited',
    'assessment',
    'profile_details',
    'contract',
    'training_course',
    'training_sessions',
    'ready_for_client',
    'active_on_client_pipeline',
    'onboarding_mail_received',
    'hirepower_account_received',
    'session_link_received',
    'ready_to_client',
    'slack_joined',
    'greenlight_email_received'
  ) NULL;

UPDATE leads SET status = CASE status
  WHEN 'onboarding_mail_received' THEN 'invited'
  WHEN 'hirepower_account_received' THEN 'assessment'
  WHEN 'session_link_received' THEN 'profile_details'
  WHEN 'ready_to_client' THEN 'ready_for_client'
  WHEN 'slack_joined' THEN 'training_sessions'
  WHEN 'greenlight_email_received' THEN 'active_on_client_pipeline'
  ELSE status
END;

ALTER TABLE leads
  MODIFY COLUMN status ENUM(
    'invited',
    'assessment',
    'profile_details',
    'contract',
    'training_course',
    'training_sessions',
    'ready_for_client',
    'active_on_client_pipeline'
  ) NULL COMMENT 'Where the lead is in onboarding';
