-- =====================================================================
--  003 — INR + USD amounts, tasks paid per payment, project update history
--
--  Amounts are stored in BOTH currencies, converted with the rate of the
--  day they were saved (exchange_rate = INR for 1 USD), so later rate
--  changes never rewrite history.
-- =====================================================================

-- Payments: the Greenlite amount in both currencies, which one was typed,
-- the rate used, and how many tasks this payment covers. The withdrawal
-- date is no longer asked for (the entry's created_at records when it was saved).
ALTER TABLE payments
  MODIFY COLUMN withdrawal_amount DECIMAL(12, 2) NOT NULL COMMENT 'Greenlite amount in INR',
  MODIFY COLUMN withdrawal_date   DATE           NULL,
  ADD COLUMN withdrawal_amount_usd DECIMAL(12, 2) NULL COMMENT 'Greenlite amount in USD' AFTER withdrawal_amount,
  ADD COLUMN withdrawal_currency   ENUM('INR', 'USD') NOT NULL DEFAULT 'INR' COMMENT 'Currency the amount was entered in' AFTER withdrawal_amount_usd,
  ADD COLUMN exchange_rate         DECIMAL(12, 4) NULL COMMENT 'INR per 1 USD when saved' AFTER withdrawal_currency,
  ADD COLUMN tasks_paid            INT UNSIGNED   NULL COMMENT 'Total tasks paid by this payment' AFTER exchange_rate;

-- Projects: the running total in USD too, and the currency last used
ALTER TABLE projects
  MODIFY COLUMN amount_received DECIMAL(12, 2) NOT NULL DEFAULT 0 COMMENT 'Total paid amount in INR',
  ADD COLUMN amount_received_usd DECIMAL(12, 2) NULL COMMENT 'Total paid amount in USD' AFTER amount_received,
  ADD COLUMN amount_currency     ENUM('INR', 'USD') NOT NULL DEFAULT 'INR' AFTER amount_received_usd;

-- One row every time a project's numbers are set: the totals at that moment.
-- The change from the previous row (+50 tasks, +₹50,000) is worked out when read.
CREATE TABLE IF NOT EXISTS project_updates (
  id               INT UNSIGNED   NOT NULL AUTO_INCREMENT,
  project_id       INT UNSIGNED   NOT NULL,
  tasks_completed  INT UNSIGNED   NOT NULL,
  tasks_paid       INT UNSIGNED   NOT NULL,
  amount_inr       DECIMAL(12, 2) NOT NULL,
  amount_usd       DECIMAL(12, 2) NULL,
  amount_currency  ENUM('INR', 'USD') NOT NULL DEFAULT 'INR',
  exchange_rate    DECIMAL(12, 4) NULL COMMENT 'INR per 1 USD when saved',
  updated_by       ENUM('admin', 'trainer') NOT NULL DEFAULT 'admin',
  created_at       TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_project_updates_project (project_id, id),
  CONSTRAINT fk_project_updates_project FOREIGN KEY (project_id)
    REFERENCES projects (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Existing projects start their history with what they have today
INSERT INTO project_updates (project_id, tasks_completed, tasks_paid, amount_inr, created_at)
SELECT id, tasks_completed, tasks_paid, amount_received, updated_at FROM projects;
