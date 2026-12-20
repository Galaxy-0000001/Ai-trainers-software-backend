SET @column_exists = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'week_start_date'
);
SET @migration_sql = IF(
  @column_exists = 0,
  'ALTER TABLE payments ADD COLUMN week_start_date DATE NULL AFTER withdrawal_date',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;

SET @column_exists = (
  SELECT COUNT(*) FROM information_schema.columns
  WHERE table_schema = DATABASE() AND table_name = 'payments' AND column_name = 'week_end_date'
);
SET @migration_sql = IF(
  @column_exists = 0,
  'ALTER TABLE payments ADD COLUMN week_end_date DATE NULL AFTER week_start_date',
  'SELECT 1'
);
PREPARE migration_statement FROM @migration_sql;
EXECUTE migration_statement;
DEALLOCATE PREPARE migration_statement;