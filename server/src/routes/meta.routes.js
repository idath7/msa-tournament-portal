'use strict';

const express = require('express');
const { loadVersionMeta } = require('../config');
const { getPostgresInfo } = require('../db/pool');
const { getSseStats } = require('../services/sseBroker');

const router = express.Router();

router.get('/health', async (req, res) => {
  try {
    const pg = await getPostgresInfo();
    const meta = loadVersionMeta();
    return res.json({
      ok: true,
      version: meta.version,
      database: pg.database_name,
      postgresVersion: pg.server_version,
      sseClients: getSseStats().total,
      uptimeSec: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return res.status(503).json({
      ok: false,
      error: `Koneksi PostgreSQL bermasalah: ${err.message}`
    });
  }
});

router.get('/meta/version', async (req, res) => {
  const meta = loadVersionMeta();
  let postgresVersion = 'unknown';
  try {
    const pg = await getPostgresInfo();
    postgresVersion = pg.server_version;
  } catch {
    // ignore
  }
  return res.json({
    ...meta,
    runtime: {
      nodeVersion: process.version,
      postgresVersion,
      uptimeSec: Math.floor(process.uptime()),
      sseConnected: getSseStats().total
    }
  });
});

module.exports = router;
