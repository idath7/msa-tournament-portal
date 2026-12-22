'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const AdmZip = require('adm-zip');
const { config, ensureStorageDirs, loadVersionMeta } = require('../config');
const { query, withTransaction, getPostgresInfo } = require('../db/pool');
const { encryptText, decryptText } = require('./cryptoSecret');

const SETTINGS_KEY = 'backup_config';
const BACKUP_TABLES = [
  'users',
  'tournaments',
  'teams',
  'players',
  'matches',
  'app_settings',
  'audit_logs'
];

let schedulerTimer = null;
let lastAutoBackupTs = 0;

function formatTimestampForFile(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    '-',
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join('');
}

async function getRawBackupSettings() {
  const res = await query('SELECT value FROM app_settings WHERE key = $1', [SETTINGS_KEY]);
  const saved = res.rowCount > 0 && res.rows[0].value ? res.rows[0].value : {};
  const defaults = config.backupDefaults;
  const savedGdrive = saved.gdrive || {};

  return {
    autoEnabled: saved.autoEnabled !== undefined ? Boolean(saved.autoEnabled) : defaults.autoEnabled,
    intervalHours: Math.max(1, Number(saved.intervalHours || defaults.intervalHours) || 24),
    keepLocal: Math.max(1, Number(saved.keepLocal || defaults.keepLocal) || 14),
    gdrive: {
      mode: savedGdrive.mode || defaults.gdrive.mode || 'none', // 'none' | 'oauth2' | 'service_account'
      folderId: savedGdrive.folderId ?? defaults.gdrive.folderId ?? '',
      oauthClientId: savedGdrive.oauthClientId ?? defaults.gdrive.oauthClientId ?? '',
      oauthClientSecret:
        decryptText(savedGdrive.oauthClientSecretEnc) || defaults.gdrive.oauthClientSecret || '',
      oauthRefreshToken:
        decryptText(savedGdrive.oauthRefreshTokenEnc) || defaults.gdrive.oauthRefreshToken || '',
      serviceAccountJson:
        decryptText(savedGdrive.serviceAccountJsonEnc) || defaults.gdrive.serviceAccountJson || ''
    }
  };
}

async function getPublicBackupSettings() {
  const raw = await getRawBackupSettings();
  let serviceAccountEmail = '';
  if (raw.gdrive.serviceAccountJson) {
    try {
      const parsed = parseServiceAccountJson(raw.gdrive.serviceAccountJson);
      serviceAccountEmail = parsed.client_email || '';
    } catch {
      // ignore invalid json
    }
  }
  return {
    autoEnabled: raw.autoEnabled,
    intervalHours: raw.intervalHours,
    keepLocal: raw.keepLocal,
    gdrive: {
      mode: raw.gdrive.mode,
      folderId: raw.gdrive.folderId,
      oauthClientId: raw.gdrive.oauthClientId,
      hasOauthClientSecret: Boolean(raw.gdrive.oauthClientSecret),
      hasOauthRefreshToken: Boolean(raw.gdrive.oauthRefreshToken),
      hasServiceAccount: Boolean(raw.gdrive.serviceAccountJson),
      serviceAccountEmail
    }
  };
}

async function saveBackupSettings(patch) {
  const cur = await getRawBackupSettings();
  const nextGdrive = patch.gdrive || {};

  const mergedSecret =
    nextGdrive.oauthClientSecret !== undefined && nextGdrive.oauthClientSecret !== ''
      ? String(nextGdrive.oauthClientSecret).trim()
      : cur.gdrive.oauthClientSecret;

  const mergedRefresh =
    nextGdrive.oauthRefreshToken !== undefined
      ? String(nextGdrive.oauthRefreshToken).trim()
      : cur.gdrive.oauthRefreshToken;

  const mergedServiceAccount =
    nextGdrive.serviceAccountJson !== undefined && nextGdrive.serviceAccountJson !== ''
      ? String(nextGdrive.serviceAccountJson).trim()
      : cur.gdrive.serviceAccountJson;

  const storedValue = {
    autoEnabled: patch.autoEnabled !== undefined ? Boolean(patch.autoEnabled) : cur.autoEnabled,
    intervalHours: Math.max(1, Math.min(720, Number(patch.intervalHours ?? cur.intervalHours) || 24)),
    keepLocal: Math.max(1, Math.min(200, Number(patch.keepLocal ?? cur.keepLocal) || 14)),
    gdrive: {
      mode: ['none', 'oauth2', 'service_account'].includes(nextGdrive.mode)
        ? nextGdrive.mode
        : cur.gdrive.mode,
      folderId: nextGdrive.folderId !== undefined ? String(nextGdrive.folderId).trim() : cur.gdrive.folderId,
      oauthClientId:
        nextGdrive.oauthClientId !== undefined ? String(nextGdrive.oauthClientId).trim() : cur.gdrive.oauthClientId,
      oauthClientSecretEnc: encryptText(mergedSecret),
      oauthRefreshTokenEnc: encryptText(mergedRefresh),
      serviceAccountJsonEnc: encryptText(mergedServiceAccount)
    }
  };

  await query(
    `INSERT INTO app_settings (key, value, updated_at)
     VALUES ($1, $2::jsonb, CURRENT_TIMESTAMP)
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = CURRENT_TIMESTAMP`,
    [SETTINGS_KEY, JSON.stringify(storedValue)]
  );

  return getPublicBackupSettings();
}

function parseServiceAccountJson(input) {
  const trimmed = String(input || '').trim();
  if (!trimmed) throw new Error('Service Account JSON belum diisi.');
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed);
  }
  const resolved = path.resolve(config.rootDir, trimmed);
  if (fs.existsSync(resolved)) {
    return JSON.parse(fs.readFileSync(resolved, 'utf8'));
  }
  throw new Error('Format Service Account JSON tidak valid atau file tidak ditemukan.');
}

function base64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

async function getGoogleAccessToken(gdriveCfg) {
  if (gdriveCfg.mode === 'oauth2') {
    if (!gdriveCfg.oauthClientId || !gdriveCfg.oauthClientSecret || !gdriveCfg.oauthRefreshToken) {
      throw new Error('Konfigurasi OAuth2 Google Drive belum lengkap (Client ID, Client Secret, atau Refresh Token kosong).');
    }
    const params = new URLSearchParams({
      client_id: gdriveCfg.oauthClientId,
      client_secret: gdriveCfg.oauthClientSecret,
      refresh_token: gdriveCfg.oauthRefreshToken,
      grant_type: 'refresh_token'
    });
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      throw new Error(`Gagal refresh token Google Drive OAuth2: ${data.error_description || data.error || res.status}`);
    }
    return data.access_token;
  }

  if (gdriveCfg.mode === 'service_account') {
    const sa = parseServiceAccountJson(gdriveCfg.serviceAccountJson);
    if (!sa.client_email || !sa.private_key) {
      throw new Error('Service Account JSON harus memuat client_email dan private_key.');
    }
    const now = Math.floor(Date.now() / 1000);
    const header = base64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const claim = base64Url(
      JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/drive.file',
        aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
        exp: now + 3600,
        iat: now
      })
    );
    const unsigned = `${header}.${claim}`;
    const signer = crypto.createSign('RSA-SHA256');
    signer.update(unsigned);
    signer.end();
    const signature = base64Url(signer.sign(sa.private_key));
    const assertion = `${unsigned}.${signature}`;

    const params = new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion
    });
    const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    });
    const data = await res.json();
    if (!res.ok || !data.access_token) {
      throw new Error(`Gagal autentikasi Service Account Google Drive: ${data.error_description || data.error || res.status}`);
    }
    return data.access_token;
  }

  throw new Error('Mode Google Drive belum diaktifkan.');
}

async function buildGdriveOAuthUrl(redirectUri, stateToken) {
  const raw = await getRawBackupSettings();
  if (!raw.gdrive.oauthClientId) {
    throw new Error('Isi dan simpan Google OAuth Client ID & Client Secret terlebih dahulu.');
  }
  const params = new URLSearchParams({
    client_id: raw.gdrive.oauthClientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    scope: 'https://www.googleapis.com/auth/drive.file',
    state: stateToken
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

async function exchangeGdriveOAuthCode(code, redirectUri) {
  const raw = await getRawBackupSettings();
  const params = new URLSearchParams({
    code,
    client_id: raw.gdrive.oauthClientId,
    client_secret: raw.gdrive.oauthClientSecret,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code'
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params.toString()
  });
  const data = await res.json();
  if (!res.ok || !data.refresh_token) {
    throw new Error(
      `Gagal menukar kode OAuth Google Drive: ${data.error_description || data.error || 'refresh_token tidak dikembalikan (pastikan prompt=consent)'}`
    );
  }
  await saveBackupSettings({
    gdrive: {
      mode: 'oauth2',
      oauthRefreshToken: data.refresh_token
    }
  });
  return true;
}

async function verifyGdriveConnection() {
  const raw = await getRawBackupSettings();
  if (raw.gdrive.mode === 'none') {
    throw new Error('Mode Google Drive masih Nonaktif.');
  }
  const token = await getGoogleAccessToken(raw.gdrive);
  const infoUrl = raw.gdrive.folderId
    ? `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(raw.gdrive.folderId)}?fields=id,name,mimeType&supportsAllDrives=true`
    : 'https://www.googleapis.com/drive/v3/about?fields=user(emailAddress,displayName)';
  const res = await fetch(infoUrl, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(`Akses Google Drive gagal: ${data.error?.message || res.status}`);
  }
  return {
    connected: true,
    mode: raw.gdrive.mode,
    target: raw.gdrive.folderId
      ? `Folder "${data.name}" (${data.id})`
      : data.user?.emailAddress || 'Google Drive Root'
  };
}

async function uploadZipToGoogleDrive(zipPath, filename, gdriveCfg) {
  const accessToken = await getGoogleAccessToken(gdriveCfg);
  const metadata = {
    name: filename,
    mimeType: 'application/zip'
  };
  if (gdriveCfg.folderId) {
    metadata.parents = [gdriveCfg.folderId];
  }

  const boundary = `msa_boundary_${crypto.randomBytes(8).toString('hex')}`;
  const fileBuf = fs.readFileSync(zipPath);
  const preamble = Buffer.from(
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: application/zip\r\n\r\n`,
    'utf8'
  );
  const epilogue = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  const body = Buffer.concat([preamble, fileBuf, epilogue]);

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(body.length)
      },
      body
    }
  );
  const data = await res.json();
  if (!res.ok || !data.id) {
    throw new Error(`Upload ke Google Drive gagal: ${data.error?.message || res.status}`);
  }
  return {
    fileId: data.id,
    webViewLink: data.webViewLink || `https://drive.google.com/file/d/${data.id}/view`
  };
}

function addDirectoryToZip(zip, sourceDir, zipBasePrefix) {
  if (!fs.existsSync(sourceDir)) return;
  const entries = fs.readdirSync(sourceDir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(sourceDir, entry.name);
    const rel = path.posix.join(zipBasePrefix, entry.name);
    if (entry.isDirectory()) {
      addDirectoryToZip(zip, full, rel);
    } else if (entry.isFile()) {
      zip.addFile(rel, fs.readFileSync(full));
    }
  }
}

function pruneLocalBackups(keepCount) {
  if (!fs.existsSync(config.backupsDir)) return;
  const files = fs
    .readdirSync(config.backupsDir)
    .filter((f) => f.endsWith('.zip') && f.startsWith('msa-backup-'))
    .map((f) => {
      const full = path.join(config.backupsDir, f);
      return { name: f, full, mtime: fs.statSync(full).mtimeMs };
    })
    .sort((a, b) => b.mtime - a.mtime);

  for (const old of files.slice(keepCount)) {
    try {
      fs.unlinkSync(old.full);
    } catch {
      // ignore
    }
  }
}

/**
 * Creates a full portable ZIP backup (PostgreSQL tables JSON + storage/uploads + SHA-256 manifest)
 * and optionally uploads it directly to Google Drive.
 */
async function createBackup({ createdBy = 'admin', uploadToGdrive = 'auto' } = {}) {
  ensureStorageDirs();
  const settings = await getRawBackupSettings();
  const versionMeta = loadVersionMeta();
  const pgInfo = await getPostgresInfo();

  const tables = {};
  const tableCounts = {};
  for (const tableName of BACKUP_TABLES) {
    const res = await query(`SELECT * FROM ${tableName}`);
    tables[tableName] = res.rows;
    tableCounts[tableName] = res.rowCount;
  }

  const dbPayload = JSON.stringify({ tables }, null, 2);
  const dbSha = crypto.createHash('sha256').update(dbPayload).digest('hex');

  const manifest = {
    formatVersion: 1,
    appName: versionMeta.appName,
    appVersion: versionMeta.version,
    createdAt: new Date().toISOString(),
    createdBy,
    postgresVersion: pgInfo.server_version,
    databaseName: pgInfo.database_name,
    databaseSha256: dbSha,
    tableCounts
  };

  const zip = new AdmZip();
  zip.addFile('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2), 'utf8'));
  zip.addFile('database.json', Buffer.from(dbPayload, 'utf8'));
  addDirectoryToZip(zip, config.uploadsDir, 'uploads');

  const filename = `msa-backup-${formatTimestampForFile()}.zip`;
  const zipPath = path.join(config.backupsDir, filename);
  zip.writeZip(zipPath);

  const stat = fs.statSync(zipPath);
  const zipSha256 = crypto.createHash('sha256').update(fs.readFileSync(zipPath)).digest('hex');

  let storageType = 'local';
  let gdriveFileId = '';
  let gdriveWebLink = '';
  let status = 'success';
  let errorMessage = '';

  const shouldUpload =
    uploadToGdrive === true ||
    (uploadToGdrive === 'auto' && settings.gdrive.mode !== 'none');

  if (shouldUpload && settings.gdrive.mode !== 'none') {
    try {
      const uploaded = await uploadZipToGoogleDrive(zipPath, filename, settings.gdrive);
      storageType = 'local+gdrive';
      gdriveFileId = uploaded.fileId;
      gdriveWebLink = uploaded.webViewLink;
    } catch (err) {
      status = 'partial';
      errorMessage = `Backup lokal berhasil, tetapi upload Google Drive gagal: ${err.message}`;
    }
  }

  pruneLocalBackups(settings.keepLocal);

  const logRes = await query(
    `INSERT INTO backup_logs (filename, storage_type, size_bytes, sha256, gdrive_file_id, gdrive_web_link, status, error_message, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING *`,
    [filename, storageType, stat.size, zipSha256, gdriveFileId, gdriveWebLink, status, errorMessage, createdBy]
  );

  lastAutoBackupTs = Date.now();
  return {
    log: logRes.rows[0],
    manifest,
    zipPath
  };
}

/**
 * Restores full database + uploaded media from a portable MSA backup .zip file inside one PostgreSQL transaction.
 */
async function restoreBackupFromBuffer(zipBuffer, actor = 'admin') {
  ensureStorageDirs();
  const zip = new AdmZip(zipBuffer);
  const manifestEntry = zip.getEntry('manifest.json');
  const dbEntry = zip.getEntry('database.json');
  if (!manifestEntry || !dbEntry) {
    throw new Error('File backup tidak valid (manifest.json atau database.json tidak ditemukan).');
  }

  const manifest = JSON.parse(manifestEntry.getData().toString('utf8'));
  const dbRaw = dbEntry.getData().toString('utf8');
  if (manifest.databaseSha256) {
    const actualSha = crypto.createHash('sha256').update(dbRaw).digest('hex');
    if (actualSha !== manifest.databaseSha256) {
      throw new Error('Checksum database.json tidak cocok — file backup mungkin rusak.');
    }
  }

  const { tables } = JSON.parse(dbRaw);
  if (!tables || typeof tables !== 'object') {
    throw new Error('Struktur tables dalam database.json tidak valid.');
  }

  const insertRows = async (client, tableName, rows, omitCols = []) => {
    if (!Array.isArray(rows) || rows.length === 0) return;
    for (const row of rows) {
      const cols = Object.keys(row).filter((c) => !omitCols.includes(c));
      const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
      const values = cols.map((c) => {
        const v = row[c];
        if (v !== null && typeof v === 'object' && !(v instanceof Date)) {
          return JSON.stringify(v);
        }
        return v;
      });
      await client.query(
        `INSERT INTO ${tableName} (${cols.join(', ')}) VALUES (${placeholders})`,
        values
      );
    }
  };

  await withTransaction(async (client) => {
    // Delete in reverse FK order
    await client.query('DELETE FROM audit_logs');
    await client.query('UPDATE matches SET next_winner_match_id = NULL, next_loser_match_id = NULL');
    await client.query('DELETE FROM matches');
    await client.query('DELETE FROM players');
    await client.query('DELETE FROM teams');
    await client.query('DELETE FROM tournaments');
    await client.query('DELETE FROM app_settings');
    await client.query('DELETE FROM users');

    await insertRows(client, 'users', tables.users);
    await insertRows(client, 'tournaments', tables.tournaments);
    await insertRows(client, 'teams', tables.teams);
    await insertRows(client, 'players', tables.players);

    // Two-pass insert for self-referential matches table
    await insertRows(client, 'matches', tables.matches, ['next_winner_match_id', 'next_loser_match_id']);
    for (const m of tables.matches || []) {
      if (m.next_winner_match_id || m.next_loser_match_id) {
        await client.query(
          'UPDATE matches SET next_winner_match_id = $1, next_loser_match_id = $2 WHERE id = $3',
          [m.next_winner_match_id || null, m.next_loser_match_id || null, m.id]
        );
      }
    }

    await insertRows(client, 'app_settings', tables.app_settings);
    await insertRows(client, 'audit_logs', tables.audit_logs, ['id']);

    await client.query(
      'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES (NULL, $1, $2, $3)',
      [actor, 'BACKUP_RESTORED', JSON.stringify({ fromCreatedAt: manifest.createdAt, appVersion: manifest.appVersion })]
    );
  });

  // Restore uploads safely (prevent path traversal)
  let restoredFiles = 0;
  for (const entry of zip.getEntries()) {
    if (entry.isDirectory || !entry.entryName.startsWith('uploads/')) continue;
    const rel = entry.entryName.slice('uploads/'.length);
    const dest = path.resolve(config.uploadsDir, rel);
    if (!dest.startsWith(path.resolve(config.uploadsDir))) continue;
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, entry.getData());
    restoredFiles += 1;
  }

  return {
    manifest,
    restoredFiles
  };
}

async function listBackups() {
  const logsRes = await query('SELECT * FROM backup_logs ORDER BY created_at DESC LIMIT 50');
  const localSet = new Set(
    fs.existsSync(config.backupsDir)
      ? fs.readdirSync(config.backupsDir).filter((f) => f.endsWith('.zip'))
      : []
  );
  return logsRes.rows.map((row) => ({
    ...row,
    localAvailable: localSet.has(row.filename)
  }));
}

function getLocalBackupPath(filename) {
  const safe = path.basename(String(filename || ''));
  if (!safe.endsWith('.zip') || safe.includes('..')) return null;
  const full = path.resolve(config.backupsDir, safe);
  if (!full.startsWith(path.resolve(config.backupsDir))) return null;
  return fs.existsSync(full) ? full : null;
}

function startBackupScheduler() {
  if (schedulerTimer) return;
  schedulerTimer = setInterval(async () => {
    try {
      const settings = await getRawBackupSettings();
      if (!settings.autoEnabled) return;
      const intervalMs = settings.intervalHours * 3600 * 1000;
      if (Date.now() - lastAutoBackupTs >= intervalMs) {
        await createBackup({ createdBy: 'scheduler', uploadToGdrive: 'auto' });
      }
    } catch (err) {
      console.error('[Backup Scheduler Error]', err.message);
    }
  }, 5 * 60 * 1000); // check every 5 minutes
  schedulerTimer.unref();
}

module.exports = {
  getPublicBackupSettings,
  saveBackupSettings,
  buildGdriveOAuthUrl,
  exchangeGdriveOAuthCode,
  verifyGdriveConnection,
  createBackup,
  restoreBackupFromBuffer,
  listBackups,
  getLocalBackupPath,
  startBackupScheduler
};
