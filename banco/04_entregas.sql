-- Atualiza instalações existentes. Seguro para executar novamente.
SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='settings' AND COLUMN_NAME='prep_minutes'
), 'SELECT 1', 'ALTER TABLE settings ADD COLUMN prep_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 15');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;

SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='batches' AND COLUMN_NAME='delivered_at'
), 'SELECT 1', 'ALTER TABLE batches ADD COLUMN delivered_at VARCHAR(32) NULL');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;

SET @ddl=IF(EXISTS(
  SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()
  AND TABLE_NAME='batches' AND COLUMN_NAME='delivered_by'
), 'SELECT 1', 'ALTER TABLE batches ADD COLUMN delivered_by ENUM(''customer'',''staff'') NULL');
PREPARE migrate FROM @ddl;
EXECUTE migrate;
DEALLOCATE PREPARE migrate;
