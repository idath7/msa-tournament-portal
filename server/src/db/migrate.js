'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { pool, getPostgresInfo } = require('./pool');
const { config, ensureStorageDirs } = require('../config');
const { hashPassword } = require('../services/password');

const MIGRATIONS_DIR = path.resolve(__dirname, '..', '..', 'migrations');
const ADVISORY_LOCK_KEY = 88442211;

async function runMigrations({ statusOnly = false } = {}) {
  ensureStorageDirs();
  const pgInfo = await getPostgresInfo();
  if (pgInfo.version_num < 100000) {
    throw new Error(
      `Versi PostgreSQL terlalu lama (${pgInfo.server_version}). Minimal PostgreSQL 10.0 diperlukan.`
    );
  }

  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [ADVISORY_LOCK_KEY]);
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const appliedRes = await client.query('SELECT version, applied_at FROM schema_migrations ORDER BY version ASC');
    const appliedSet = new Set(appliedRes.rows.map((r) => r.version));

    const files = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    if (statusOnly) {
      return {
        pgInfo,
        applied: appliedRes.rows,
        pending: files.filter((f) => !appliedSet.has(f))
      };
    }

    const newlyApplied = [];
    for (const file of files) {
      if (appliedSet.has(file)) continue;
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file]);
        await client.query('COMMIT');
        newlyApplied.push(file);
      } catch (err) {
        await client.query('ROLLBACK');
        throw new Error(`Migrasi gagal pada ${file}: ${err.message}`);
      }
    }

    // Seed initial superadmin if users table is empty
    const userCountRes = await client.query('SELECT COUNT(*)::integer AS cnt FROM users');
    let seededAdmin = false;
    if (userCountRes.rows[0].cnt === 0) {
      const id = crypto.randomUUID();
      await client.query(
        'INSERT INTO users (id, email, name, password_hash, role) VALUES ($1, $2, $3, $4, $5)',
        [
          id,
          config.adminSeed.email,
          config.adminSeed.name,
          hashPassword(config.adminSeed.password),
          'superadmin'
        ]
      );
      seededAdmin = true;
    }

    return {
      pgInfo,
      newlyApplied,
      totalApplied: appliedSet.size + newlyApplied.length,
      seededAdmin
    };
  } finally {
    try {
      await client.query('SELECT pg_advisory_unlock($1)', [ADVISORY_LOCK_KEY]);
    } catch {
      // ignore
    }
    client.release();
  }
}

if (require.main === module) {
  const statusOnly = process.argv.includes('--status');
  runMigrations({ statusOnly })
    .then((result) => {
      console.log(
        `[DB] PostgreSQL ${result.pgInfo.server_version} (DB: ${result.pgInfo.database_name}) — kompatibel (PG 10–19+).`
      );
      if (statusOnly) {
        console.log('[DB] Applied:', result.applied.map((a) => a.version));
        console.log('[DB] Pending:', result.pending);
      } else {
        console.log(
          `[DB] Migrasi selesai. Baru diterapkan: ${result.newlyApplied.length} (${result.newlyApplied.join(', ') || 'tidak ada'}), total: ${result.totalApplied}.`
        );
        if (result.seededAdmin) {
          console.log(`[DB] Akun Superadmin awal dibuat: ${config.adminSeed.email}`);
        }
      }
      return pool.end();
    })
    .catch((err) => {
      console.error('[DB] Error migrasi:', err.message);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { runMigrations };
