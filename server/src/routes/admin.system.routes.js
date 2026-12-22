'use strict';

const express = require('express');
const { query } = require('../db/pool');
const { requireAuth, requireSuperadmin } = require('../middleware/auth');
const { detectRuntimeMode, triggerRestart } = require('../services/lifecycle');

const router = express.Router();
router.use(requireAuth, requireSuperadmin);

router.get('/system/info', (req, res) => {
  return res.json({
    mode: detectRuntimeMode(),
    pid: process.pid,
    uptimeSec: Math.floor(process.uptime())
  });
});

router.post('/system/restart', async (req, res, next) => {
  try {
    await query(
      'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES (NULL, $1, $2, $3)',
      [req.user.email, 'SERVER_RESTART', JSON.stringify({ mode: detectRuntimeMode(), pid: process.pid })]
    ).catch(() => {});

    const info = triggerRestart({ delayMs: 250 });
    return res.json({
      ok: true,
      restarting: true,
      mode: info.mode,
      previousPid: process.pid,
      message: 'Server sedang di-restart. Halaman akan tersambung ulang otomatis.'
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
