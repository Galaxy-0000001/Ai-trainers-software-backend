ALTER TABLE payments
  ADD COLUMN work_status ENUM('this_week', 'not_done', 'work_done') NOT NULL DEFAULT 'work_done'
  AFTER tasks_paid;
