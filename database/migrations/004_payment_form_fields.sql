ALTER TABLE payments MODIFY COLUMN withdrawal_date DATE NULL;

SET @column_exists = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'withdrawal_amount_usd'
);
SET @migration_sql = IF(
  @column_exists = 0,
  'ALTER TABLE payments ADD COLUMN withdrawal_amount_usd DECIMAL(12, 2) NULL AFTER withdrawal_amount',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'exchange_rate'
);
SET @migration_sql = IF(
  @column_exists = 0,
  'ALTER TABLE payments ADD COLUMN exchange_rate DECIMAL(12, 4) NULL AFTER withdrawal_amount_usd',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'tasks_paid'
);
SET @migration_sql = IF(
  @column_exists = 0,
  'ALTER TABLE payments ADD COLUMN tasks_paid INT UNSIGNED NULL AFTER exchange_rate',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'commission_percent'
);
SET @migration_sql = IF(
  @column_exists = 0,
  'ALTER TABLE payments ADD COLUMN commission_percent DECIMAL(5, 2) NULL AFTER commission_paid',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;