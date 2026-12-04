SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='orders' AND COLUMN_NAME='history_archived_at'
), 'SELECT 1', 'ALTER TABLE orders ADD COLUMN history_archived_at VARCHAR(32) NULL');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;
