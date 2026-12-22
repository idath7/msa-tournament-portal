'use strict';

const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const storageBase = process.env.STORAGE_DIR
  ? path.resolve(ROOT_DIR, process.env.STORAGE_DIR)
  : path.join(ROOT_DIR, 'storage');

const config = {
  rootDir: ROOT_DIR,
  clientDistDir: path.join(ROOT_DIR, 'client', 'dist'),
  versionFile: path.join(ROOT_DIR, 'version.json'),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',
  port: Number(process.env.PORT) || 4000,
  host: process.env.HOST || '0.0.0.0',
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || `http://localhost:${Number(process.env.PORT) || 4000}`).replace(/\/+$/, ''),
  databaseUrl: process.env.DATABASE_URL || 'postgresql://root@127.0.0.1:5432/msa_tournament_portal',
  databaseSsl: String(process.env.DATABASE_SSL || 'false').toLowerCase() === 'true',
  jwtSecret: process.env.JWT_SECRET || 'dev-insecure-jwt-secret-change-in-production-32chars',
  cookieSecure: process.env.COOKIE_SECURE || 'auto',
  storageDir: storageBase,
  uploadsDir: path.join(storageBase, 'uploads'),
  backupsDir: path.join(storageBase, 'backups'),
  adminSeed: {
    email: (process.env.ADMIN_EMAIL || 'admin@msa.local').trim().toLowerCase(),
    password: process.env.ADMIN_PASSWORD || 'AdminMSA2026!',
    name: (process.env.ADMIN_NAME || 'Panitia MSA').trim()
  },
  backupDefaults: {
    autoEnabled: String(process.env.BACKUP_AUTO_ENABLED || 'false').toLowerCase() === 'true',
    intervalHours: Math.max(1, Number(process.env.BACKUP_INTERVAL_HOURS) || 24),
    keepLocal: Math.max(1, Number(process.env.BACKUP_KEEP_LOCAL) || 14),
    gdrive: {
      mode: process.env.GDRIVE_SERVICE_ACCOUNT_JSON
        ? 'service_account'
        : process.env.GDRIVE_OAUTH_CLIENT_ID
        ? 'oauth2'
        : 'none',
      folderId: process.env.GDRIVE_FOLDER_ID || '',
      oauthClientId: process.env.GDRIVE_OAUTH_CLIENT_ID || '',
      oauthClientSecret: process.env.GDRIVE_OAUTH_CLIENT_SECRET || '',
      oauthRefreshToken: process.env.GDRIVE_OAUTH_REFRESH_TOKEN || '',
      serviceAccountJson: process.env.GDRIVE_SERVICE_ACCOUNT_JSON || ''
    }
  }
};

function parseTrustProxy(val) {
  if (val === undefined || val === '') return 1;
  if (val === 'true') return true;
  if (val === 'false') return false;
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
}

function ensureStorageDirs() {
  for (const dir of [
    config.storageDir,
    config.uploadsDir,
    path.join(config.uploadsDir, 'logos'),
    path.join(config.uploadsDir, 'banners'),
    path.join(config.uploadsDir, 'players'),
    config.backupsDir,
    path.join(config.storageDir, 'logs')
  ]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadVersionMeta() {
  try {
    const raw = fs.readFileSync(config.versionFile, 'utf8');
    return JSON.parse(raw);
  } catch {
    return {
      appName: 'MSA Tournament Portal',
      version: '1.0.0',
      codename: 'Semarak Core',
      releaseDate: '2026-12-23',
      changelog: [],
      roadmap: []
    };
  }
}

module.exports = { config, ensureStorageDirs, loadVersionMeta };
