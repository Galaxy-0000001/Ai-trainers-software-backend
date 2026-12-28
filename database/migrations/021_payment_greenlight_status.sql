ALTER TABLE payments
  MODIFY COLUMN work_status ENUM('this_week', 'not_done', 'work_done', 'greenlight')
  NOT NULL DEFAULT 'work_done';
