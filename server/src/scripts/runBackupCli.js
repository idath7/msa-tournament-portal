'use strict';

const { pool } = require('../db/pool');
const { runMigrations } = require('../db/migrate');
const { createBackup } = require('../services/backupService');

async function main() {
  await runMigrations();
  const uploadToGdrive = process.argv.includes('--no-gdrive') ? false : 'auto';
  const result = await createBackup({ createdBy: 'cli', uploadToGdrive });
  console.log('[Backup] Selesai:', result.log.filename);
  console.log('[Backup] Storage:', result.log.storage_type, '| Size:', result.log.size_bytes, 'bytes');
  if (result.log.gdrive_web_link) {
    console.log('[Backup] Google Drive:', result.log.gdrive_web_link);
  }
  if (result.log.error_message) {
    console.warn('[Backup] Warning:', result.log.error_message);
  }
  await pool.end();
}

main().catch((err) => {
  console.error('[Backup Error]', err.message);
  pool.end().finally(() => process.exit(1));
});
