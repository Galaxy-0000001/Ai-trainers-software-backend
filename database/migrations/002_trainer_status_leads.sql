-- =====================================================================
--  002 — trainer status, referral & LinkedIn, leads; payments are Greenlite-only
-- =====================================================================

-- Where the trainer is in their journey, plus who referred them
ALTER TABLE trainers
  ADD COLUMN status ENUM(
    'greenlite_verified',
    'project_assigned',
    'project_assigned_no_tasks',
    'work_assigned',
    'task_done',
    'offboarded',
    'inactive'
  ) NOT NULL DEFAULT 'greenlite_verified' AFTER role,
  ADD COLUMN referral_name VARCHAR(100) NULL AFTER status,
  ADD COLUMN linkedin_id   VARCHAR(255) NULL AFTER referral_name,
  ADD KEY idx_trainers_status (status);

-- Every payment is a Greenlite payment now, so the platform column goes
ALTER TABLE payments DROP COLUMN platform;

-- People who may become trainers. When converted, converted_trainer_id
-- points to the trainer that was created from the lead.
CREATE TABLE IF NOT EXISTS leads (
  id                    INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name                  VARCHAR(100)  NOT NULL,
  email                 VARCHAR(150)  NOT NULL,
  phone                 VARCHAR(20)   NULL,
  linkedin_id           VARCHAR(255)  NULL,
  converted_trainer_id  INT UNSIGNED  NULL,
  converted_at          TIMESTAMP     NULL,
  created_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_leads_email (email),
  KEY idx_leads_converted (converted_at),
  CONSTRAINT fk_leads_trainer FOREIGN KEY (converted_trainer_id)
    REFERENCES trainers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
