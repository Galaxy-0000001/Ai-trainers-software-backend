/** Values shared by validation and business rules. Keep in sync with the migration enums. */
module.exports = {
  ROLES: {
    ADMIN: 'admin',
    TRAINER: 'trainer',
    LEAD: 'lead',
  },
  /** A lead's onboarding steps, in order. */
  LEAD_STATUSES: [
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
    'work_started',
  ],
  HOSPITAL_LEAD_STATUSES: [
    'new',
    'message',
    'meeting',
    'ready_for_project',
    'deal_sign',
    'deal_close',
    'not_deal',
    'hold',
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
