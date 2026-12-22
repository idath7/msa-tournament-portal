'use strict';

const fs = require('fs');
const { spawn } = require('child_process');

const RESTART_EXIT_CODE = 42;

let shutdownHandler = null;
let restartInProgress = false;

function registerShutdownHandler(fn) {
  shutdownHandler = fn;
}

function detectRuntimeMode() {
  if (process.env.MSA_SUPERVISED === '1') return 'bat-supervisor';
  if (process.env.pm_id !== undefined) return 'pm2';
  if (fs.existsSync('/.dockerenv')) return 'docker';
  return 'self-spawn';
}

function triggerRestart({ delayMs = 250 } = {}) {
  if (restartInProgress) {
    return { alreadyRestarting: true, mode: detectRuntimeMode() };
  }
  restartInProgress = true;
  const mode = detectRuntimeMode();

  setTimeout(async () => {
    try {
      if (typeof shutdownHandler === 'function') {
        await shutdownHandler();
      }
    } catch (err) {
      console.error('[Lifecycle] Error saat graceful close sebelum restart:', err.message);
    }

    if (mode === 'bat-supervisor') {
      console.log('[Lifecycle] Menyerahkan restart ke launcher Windows (.bat)...');
      process.exit(RESTART_EXIT_CODE);
      return;
    }

    if (mode === 'pm2' || mode === 'docker') {
      console.log(`[Lifecycle] Menyerahkan restart ke ${mode.toUpperCase()}...`);
      process.exit(0);
      return;
    }

    // Standalone node process: spawn detached replacement with a short startup delay so port is freed cleanly
    console.log('[Lifecycle] Menjalankan ulang proses server secara mandiri...');
    const childEnv = {
      ...process.env,
      MSA_RESTART_DELAY_MS: '600'
    };
    const child = spawn(process.execPath, process.argv.slice(1), {
      cwd: process.cwd(),
      env: childEnv,
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    });
    child.unref();
    process.exit(0);
  }, delayMs);

  return { alreadyRestarting: false, mode };
}

module.exports = {
  RESTART_EXIT_CODE,
  registerShutdownHandler,
  detectRuntimeMode,
  triggerRestart
};
