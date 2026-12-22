'use strict';

const http = require('http');
const os = require('os');
const { config, loadVersionMeta } = require('./config');
const { pool } = require('./db/pool');
const { runMigrations } = require('./db/migrate');
const { startBackupScheduler } = require('./services/backupService');
const { registerShutdownHandler, detectRuntimeMode } = require('./services/lifecycle');
const { createApp } = require('./app');

function getLanUrls(port) {
  const urls = [];
  const nets = os.networkInterfaces();
  for (const [iface, addrs] of Object.entries(nets)) {
    for (const info of addrs || []) {
      if (info.family === 'IPv4' && !info.internal && !info.address.startsWith('169.254.')) {
        urls.push({ iface, url: `http://${info.address}:${port}` });
      }
    }
  }
  return urls;
}

async function start() {
  const startupDelay = Number(process.env.MSA_RESTART_DELAY_MS) || 0;
  if (startupDelay > 0) {
    await new Promise((r) => setTimeout(r, startupDelay));
  }

  const mig = await runMigrations();
  const meta = loadVersionMeta();
  const app = createApp();
  const server = http.createServer(app);

  startBackupScheduler();

  const closeGracefully = async () => {
    await new Promise((resolve) => {
      server.close(() => resolve());
      if (typeof server.closeAllConnections === 'function') {
        server.closeAllConnections();
      }
    });
    try {
      await pool.end();
    } catch {
      // ignore
    }
  };

  registerShutdownHandler(closeGracefully);

  server.listen(config.port, config.host, () => {
    const lanUrls = getLanUrls(config.port);
    console.log('================================================================');
    console.log(` ${meta.appName} v${meta.version} (${meta.codename})`);
    console.log('----------------------------------------------------------------');
    console.log(` Akses Lokal (PC ini) : http://localhost:${config.port}`);
    console.log(` Panel Admin          : http://localhost:${config.port}/admin`);
    if (lanUrls.length > 0) {
      console.log(' Akses Jaringan LAN   :');
      for (const item of lanUrls) {
        console.log(`   • ${item.url}  (${item.iface})`);
      }
    }
    console.log(` Public Base URL      : ${config.publicBaseUrl}`);
    console.log(` PostgreSQL           : ${mig.pgInfo.server_version} (DB: ${mig.pgInfo.database_name})`);
    console.log(` Migrations applied   : ${mig.totalApplied} (${mig.newlyApplied.length} baru)`);
    console.log(` Mode Restart         : ${detectRuntimeMode()} (PID ${process.pid})`);
    console.log('================================================================');
  });

  const shutdown = async (signal) => {
    console.log(`\n[Server] Menerima ${signal}, menutup server dengan aman...`);
    await closeGracefully();
    process.exit(0);
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

start().catch((err) => {
  console.error('[Startup Fatal]', err);
  process.exit(1);
});
