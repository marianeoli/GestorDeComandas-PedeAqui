SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='settings' AND COLUMN_NAME='delivery_config'
), 'SELECT 1', 'ALTER TABLE settings ADD COLUMN delivery_config JSON NULL');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;

SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='orders' AND COLUMN_NAME='delivery'
), 'SELECT 1', 'ALTER TABLE orders ADD COLUMN delivery JSON NULL');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;

SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='orders' AND COLUMN_NAME='delivery_key'
), 'SELECT 1', 'ALTER TABLE orders ADD COLUMN delivery_key CHAR(48) CHARACTER SET ascii COLLATE ascii_bin UNIQUE');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;
