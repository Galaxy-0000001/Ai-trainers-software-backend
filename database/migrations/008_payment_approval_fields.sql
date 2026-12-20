ALTER TABLE payments
  ADD COLUMN approved_date DATE NULL AFTER week_end_date,
  ADD COLUMN approved_amount DECIMAL(12, 2) NULL AFTER approved_date,
  ADD COLUMN approved_tasks INT UNSIGNED NULL AFTER approved_amount;