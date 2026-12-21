-- Add Check-in details for AI trainers.
ALTER TABLE trainers
  ADD COLUMN check_in_number TINYINT UNSIGNED NULL AFTER optional_2,
  ADD COLUMN check_in_status ENUM('done', 'pending') NOT NULL DEFAULT 'pending' AFTER check_in_number,
  ADD COLUMN check_in_date DATE NULL AFTER check_in_status,
  ADD CONSTRAINT chk_trainers_check_in_number
    CHECK (check_in_number IS NULL OR (check_in_number >= 1 AND check_in_number <= 100));
