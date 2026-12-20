ALTER TABLE payments
  ADD COLUMN approved_amount_usd DECIMAL(12, 2) NULL AFTER approved_date,
  ADD COLUMN approved_exchange_rate DECIMAL(12, 4) NULL AFTER approved_amount_usd;