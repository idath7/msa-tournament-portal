'use strict';

const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const { config } = require('../config');
const { requireAuth, requireSuperadmin } = require('../middleware/auth');
const { uploadZipMemory } = require('../middleware/upload');
const {
  getPublicBackupSettings,
  saveBackupSettings,
  buildGdriveOAuthUrl,
  exchangeGdriveOAuthCode,
  verifyGdriveConnection,
  createBackup,
  restoreBackupFromBuffer,
  listBackups,
  getLocalBackupPath
} = require('../services/backupService');

const router = express.Router();

// Ephemeral OAuth state tokens (valid 15 minutes)
const oauthStates = new Map();

function getGdriveCallbackUrl(req) {
  const base = config.publicBaseUrl || `${req.protocol}://${req.get('host')}`;
  return `${base}/api/admin/backups/gdrive/callback`;
}

// Public OAuth2 callback from Google (validated by ephemeral state token)
router.get('/backups/gdrive/callback', async (req, res) => {
  try {
    const code = String(req.query.code || '');
    const state = String(req.query.state || '');
    const expectedTs = oauthStates.get(state);
    oauthStates.delete(state);
    if (!code || !expectedTs || Date.now() - expectedTs > 15 * 60 * 1000) {
      return res.redirect('/admin/backups?gdrive=error&msg=State+OAuth+kedaluwarsa');
    }
    await exchangeGdriveOAuthCode(code, getGdriveCallbackUrl(req));
    return res.redirect('/admin/backups?gdrive=connected');
  } catch (err) {
    return res.redirect(`/admin/backups?gdrive=error&msg=${encodeURIComponent(err.message)}`);
  }
});

router.use(requireAuth);

router.get('/backups', async (req, res, next) => {
  try {
    const [settings, logs] = await Promise.all([getPublicBackupSettings(), listBackups()]);
    return res.json({
      settings,
      logs,
      oauthRedirectUri: getGdriveCallbackUrl(req)
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/backups/settings', requireSuperadmin, async (req, res, next) => {
  try {
    const settings = await saveBackupSettings(req.body || {});
    return res.json({ settings });
  } catch (err) {
    return next(err);
  }
});

router.get('/backups/gdrive/oauth-url', requireSuperadmin, async (req, res, next) => {
  try {
    const state = crypto.randomBytes(16).toString('hex');
    oauthStates.set(state, Date.now());
    const url = await buildGdriveOAuthUrl(getGdriveCallbackUrl(req), state);
    return res.json({ url, redirectUri: getGdriveCallbackUrl(req) });
  } catch (err) {
    return next(err);
  }
});

router.post('/backups/gdrive/test', requireSuperadmin, async (req, res, next) => {
  try {
    const result = await verifyGdriveConnection();
    return res.json(result);
  } catch (err) {
    return next(err);
  }
});

router.post('/backups/run', async (req, res, next) => {
  try {
    const uploadToGdrive =
      req.body?.uploadToGdrive !== undefined ? Boolean(req.body.uploadToGdrive) : 'auto';
    const result = await createBackup({
      createdBy: req.user.email,
      uploadToGdrive
    });
    return res.status(201).json({
      log: result.log,
      manifest: result.manifest
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/backups/:filename/download', (req, res) => {
  const fullPath = getLocalBackupPath(req.params.filename);
  if (!fullPath) {
    return res.status(404).json({ error: 'File backup lokal tidak ditemukan (mungkin sudah terhapus oleh retensi).' });
  }
  return res.download(fullPath, req.params.filename);
});

router.delete('/backups/:filename', requireSuperadmin, (req, res) => {
  const fullPath = getLocalBackupPath(req.params.filename);
  if (!fullPath) return res.status(404).json({ error: 'File backup lokal tidak ditemukan.' });
  fs.unlinkSync(fullPath);
  return res.json({ ok: true });
});

router.post('/backups/restore', requireSuperadmin, (req, res, next) => {
  uploadZipMemory.single('file')(req, res, async (err) => {
    if (err) return next(err);
    if (!req.file) return res.status(400).json({ error: 'File backup .zip wajib diunggah.' });
    try {
      const result = await restoreBackupFromBuffer(req.file.buffer, req.user.email);
      return res.json({
        ok: true,
        message: 'Database dan media berhasil dipulihkan dari backup.',
        ...result
      });
    } catch (restoreErr) {
      return next(restoreErr);
    }
  });
});

module.exports = router;
