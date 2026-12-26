-- Add final Hirepower completion stages after client pipeline.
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
    'greenlite_email_form',
    'slack_invite_email',
    'slack_joined',
    'project_assigned',
    'work_started'
  ) NULL COMMENT 'Where the lead is in onboarding';
