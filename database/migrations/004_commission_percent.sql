-- =====================================================================
--  004 — commission percentage per payment
--  commission_amount is usually received_amount × commission_percent / 100
--  (filled in by the form, but it can be changed by hand).
-- =====================================================================

ALTER TABLE payments
  ADD COLUMN commission_percent DECIMAL(5, 2) NULL COMMENT 'Commission % of the amount received in bank' AFTER commission_paid;
