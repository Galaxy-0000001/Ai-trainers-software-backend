/** Values shared by validation and business rules. Keep in sync with the migration enums. */
module.exports = {
  ROLES: {
    ADMIN: 'admin',
    TRAINER: 'trainer',
    LEAD: 'lead',
  },
  /** A lead's onboarding steps, in order. */
  LEAD_STATUSES: [
    'onboarding_mail_received',
    'hirepower_account_received',
    'session_link_received',
    'ready_to_client',
    'slack_joined',
    'greenlight_email_received',
  ],
  TRAINER_TYPES: ['tasker', 'reviewer', 'both'],
  /** A trainer's journey, in order. The last two are "no longer working". */
  TRAINER_STATUSES: [
    'greenlite_verified',
    'project_assigned',
    'project_assigned_no_tasks',
    'work_assigned',
    'task_done',
    'offboarded',
    'inactive',
  ],
  INACTIVE_STATUSES: ['offboarded', 'inactive'],
  PLATFORMS: ['greenlite', 'hirepower'],
  PROJECT_STATUSES: ['active', 'paused', 'completed'],
  CURRENCIES: ['INR', 'USD'],
};
