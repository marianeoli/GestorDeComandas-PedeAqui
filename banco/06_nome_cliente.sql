SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='batches' AND COLUMN_NAME='customer_name'
), 'SELECT 1', 'ALTER TABLE batches ADD COLUMN customer_name VARCHAR(60) NULL');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;
