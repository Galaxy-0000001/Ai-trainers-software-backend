-- =====================================================================
--  001 — initial schema
--  admins, trainers, trainer_platform_accounts, payments, projects.
--  Later changes are in the next numbered files; never edit an applied file.
-- =====================================================================

CREATE TABLE IF NOT EXISTS admins (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  name           VARCHAR(100)  NOT NULL,
  email          VARCHAR(150)  NOT NULL,
  password_hash  VARCHAR(255)  NOT NULL,
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admins_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS trainers (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  trainer_code   VARCHAR(50)   NOT NULL COMMENT 'The ID the admin gives the trainer',
  name           VARCHAR(100)  NOT NULL,
  email          VARCHAR(150)  NOT NULL,
  phone          VARCHAR(20)   NOT NULL,
  role           ENUM('tasker', 'reviewer', 'both') NOT NULL DEFAULT 'tasker',
  description    TEXT          NULL,
  optional_1     VARCHAR(255)  NULL,
  optional_2     VARCHAR(255)  NULL,
  created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_trainers_code  (trainer_code),
  UNIQUE KEY uq_trainers_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS trainer_platform_accounts (
  id                  INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  trainer_id          INT UNSIGNED  NOT NULL,
  platform            ENUM('greenlite', 'hirepower') NOT NULL,
  email               VARCHAR(150)  NOT NULL,
  password_encrypted  VARCHAR(512)  NOT NULL COMMENT 'AES-256-GCM, key in ENCRYPTION_KEY',
  created_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_account_per_platform (trainer_id, platform),
  UNIQUE KEY uq_platform_email       (platform, email),
  CONSTRAINT fk_accounts_trainer FOREIGN KEY (trainer_id)
    REFERENCES trainers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS payments (
  id                    INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  trainer_id            INT UNSIGNED   NOT NULL,
  platform              ENUM('greenlite', 'hirepower') NOT NULL DEFAULT 'greenlite',
  withdrawal_amount     DECIMAL(12, 2) NOT NULL COMMENT 'Amount withdrawn from the platform',
  withdrawal_date       DATE           NOT NULL,
  received_amount       DECIMAL(12, 2) NULL     COMMENT 'Amount that reached the bank account',
  received_date         DATE           NULL,
  commission_paid       TINYINT(1)     NOT NULL DEFAULT 0,
  commission_amount     DECIMAL(12, 2) NULL,
  commission_paid_date  DATE           NULL,
  notes                 VARCHAR(255)   NULL,
  created_at            TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at            TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_payments_trainer_date (trainer_id, withdrawal_date),
  CONSTRAINT fk_payments_trainer FOREIGN KEY (trainer_id)
    REFERENCES trainers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


CREATE TABLE IF NOT EXISTS projects (
  id               INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  trainer_id       INT UNSIGNED   NOT NULL,
  project_name     VARCHAR(150)   NOT NULL,
  platform         ENUM('greenlite', 'hirepower') NULL,
  status           ENUM('active', 'paused', 'completed') NOT NULL DEFAULT 'active',
  tasks_completed  INT UNSIGNED   NOT NULL DEFAULT 0,
  tasks_paid       INT UNSIGNED   NOT NULL DEFAULT 0 COMMENT 'Tasks the trainer has been paid for',
  amount_received  DECIMAL(12, 2) NOT NULL DEFAULT 0,
  started_on       DATE           NULL,
  notes            VARCHAR(255)   NULL,
  created_at       TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_projects_trainer (trainer_id),
  CONSTRAINT fk_projects_trainer FOREIGN KEY (trainer_id)
    REFERENCES trainers (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
