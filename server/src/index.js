'use strict';

const http = require('http');
const { config, loadVersionMeta } = require('./config');
const { pool } = require('./db/pool');
const { runMigrations } = require('./db/migrate');
const { startBackupScheduler } = require('./services/backupService');
const { createApp } = require('./app');

async function start() {
  const mig = await runMigrations();
  const meta = loadVersionMeta();
  const app = createApp();
  const server = http.createServer(app);

  startBackupScheduler();

  server.listen(config.port, config.host, () => {
    console.log('================================================================');
    console.log(` ${meta.appName} v${meta.version} (${meta.codename})`);
    console.log(` Server listening on : http://${config.host}:${config.port}`);
    console.log(` Public Base URL     : ${config.publicBaseUrl}`);
    console.log(` PostgreSQL          : ${mig.pgInfo.server_version} (DB: ${mig.pgInfo.database_name})`);
    console.log(` Migrations applied  : ${mig.totalApplied} (${mig.newlyApplied.length} baru)`);
    console.log('================================================================');
  });

  const shutdown = (signal) => {
    console.log(`\n[Server] Menerima ${signal}, menutup server dengan aman...`);
    server.close(async () => {
      try {
        await pool.end();
      } catch {
        // ignore
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[Startup Fatal]', err);
  process.exit(1);
});
