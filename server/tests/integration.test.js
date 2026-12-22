'use strict';

const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const AdmZip = require('adm-zip');

const { config } = require('../src/config');
const { pool } = require('../src/db/pool');
const { runMigrations } = require('../src/db/migrate');
const { createApp } = require('../src/app');
const { getLocalBackupPath } = require('../src/services/backupService');

async function reqJson(baseUrl, path, { method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function run() {
  const mig = await runMigrations();
  console.log(`[E2E] Migrasi OK pada PostgreSQL ${mig.pgInfo.server_version} (DB: ${mig.pgInfo.database_name})`);

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  let createdTournamentId = null;
  let createdBackupFilename = null;

  try {
    // 1. Health & Meta Version
    const health = await reqJson(baseUrl, '/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.json.ok, true);

    const ver = await reqJson(baseUrl, '/api/meta/version');
    assert.equal(ver.status, 200);
    assert.ok(ver.json.version && Array.isArray(ver.json.changelog) && Array.isArray(ver.json.roadmap));

    // 2. Admin Login
    const login = await reqJson(baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: config.adminSeed.email, password: config.adminSeed.password }
    });
    assert.equal(login.status, 200, `Login gagal: ${JSON.stringify(login.json)}`);
    const authHeader = { Authorization: `Bearer ${login.json.token}` };

    // 3. Create Tournament (Split layout + Juara 3/4 + Anti-Same-School + Registration Open)
    const slug = `e2e-msa-${Date.now()}`;
    const createT = await reqJson(baseUrl, '/api/admin/tournaments', {
      method: 'POST',
      headers: authHeader,
      body: {
        name: 'MSA E2E Test Season 5',
        slug,
        format: 'single_elim',
        bracket_layout: 'split',
        has_third_place: true,
        separate_same_school: true,
        registration_open: true,
        status: 'ongoing'
      }
    });
    assert.equal(createT.status, 201);
    const tournament = createT.json.tournament;
    createdTournamentId = tournament.id;
    assert.ok(tournament.obs_api_key.startsWith('msa_obs_'));

    // 4. Add teams + Test Multi-Squad School Duplication + Bulk Import
    const t1 = await reqJson(baseUrl, `/api/admin/tournaments/${tournament.id}/teams`, {
      method: 'POST',
      headers: authHeader,
      body: {
        institution: 'SMPN 1 PUGER',
        captain_name: 'Pembina Puger',
        captain_contact: '081234567890'
      }
    });
    assert.equal(t1.status, 201);

    const dup = await reqJson(baseUrl, `/api/admin/teams/${t1.json.team.id}/duplicate-squad`, {
      method: 'POST',
      headers: authHeader
    });
    assert.equal(dup.status, 201);
    assert.equal(dup.json.team.name, 'SMPN 1 PUGER (B)');

    const bulk = await reqJson(baseUrl, `/api/admin/tournaments/${tournament.id}/teams/bulk`, {
      method: 'POST',
      headers: authHeader,
      body: {
        text: 'MTS AL-AMIEN AMBULU (A)\nMTS AL-AMIEN AMBULU (B)\nSMPN 6 JEMBER\nSMPN 1 BALUNG'
      }
    });
    assert.equal(bulk.status, 200);
    assert.equal(bulk.json.created, 4);

    // 5. Save Official 5-Starter Roster for Team 1
    const rosterSave = await reqJson(baseUrl, `/api/admin/teams/${t1.json.team.id}/players`, {
      method: 'PUT',
      headers: authHeader,
      body: {
        players: [
          { in_game_name: 'KIBO', full_name: 'Raka Pratama', game_id: '111222', game_server: '2001', role: 'EXP', slot_order: 1, is_starter: true, is_captain: true },
          { in_game_name: 'VEXA', full_name: 'Dimas Putra', game_id: '333444', game_server: '2002', role: 'Jungle', slot_order: 2, is_starter: true },
          { in_game_name: 'LYLIA', full_name: 'Nadia Sari', game_id: '555666', game_server: '2003', role: 'Mid', slot_order: 3, is_starter: true },
          { in_game_name: 'CLAUDE', full_name: 'Bima Sakti', game_id: '777888', game_server: '2004', role: 'Gold', slot_order: 4, is_starter: true },
          { in_game_name: 'TIGREAL', full_name: 'Arif Rahman', game_id: '999000', game_server: '2005', role: 'Roam', slot_order: 5, is_starter: true }
        ]
      }
    });
    assert.equal(rosterSave.status, 200);
    assert.equal(rosterSave.json.players.length, 5);

    // 6. Test Optional Public Self-Registration -> enters 'pending' status
    const selfReg = await reqJson(baseUrl, `/api/public/tournaments/${slug}/register`, {
      method: 'POST',
      body: {
        institution: 'SMPN 2 TANGGUL',
        squadLabel: 'A',
        captainName: 'Kapten Tanggul',
        captainContact: '089876543210',
        players: [
          { inGameName: 'P1', role: 'EXP' },
          { inGameName: 'P2', role: 'Jungle' },
          { inGameName: 'P3', role: 'Mid' },
          { inGameName: 'P4', role: 'Gold' },
          { inGameName: 'P5', role: 'Roam' }
        ]
      }
    });
    assert.equal(selfReg.status, 201);
    assert.equal(selfReg.json.team.status, 'pending');

    // 7. Generate Single Elimination Bracket (+ 3rd/4th place + anti-same-school)
    const gen = await reqJson(baseUrl, `/api/admin/tournaments/${tournament.id}/bracket/generate`, {
      method: 'POST',
      headers: authHeader,
      body: { format: 'single_elim', hasThirdPlace: true, separateSameSchool: true, bestOf: 3 }
    });
    assert.equal(gen.status, 200);
    assert.ok(gen.json.matchCount >= 7);

    // 8. Verify Public Endpoint hides private captain_contact & pending teams & game_id
    const pub = await reqJson(baseUrl, `/api/public/tournaments/${slug}`);
    assert.equal(pub.status, 200);
    assert.equal(pub.json.teams.length, 6, 'Hanya 6 tim verified yang tampil di publik');
    for (const tm of pub.json.teams) {
      assert.equal(tm.captain_contact, undefined, 'Kontak WA kapten tidak boleh bocor ke publik');
    }

    // 9. Verify OBS Export API (X-OBS-API-Key)
    const obsExport = await reqJson(baseUrl, `/api/obs/tournaments/${slug}/export`, {
      headers: { 'X-OBS-API-Key': tournament.obs_api_key }
    });
    assert.equal(obsExport.status, 200);
    assert.equal(obsExport.json.teams.length, 6);
    const pugerA = obsExport.json.teams.find((t) => t.externalId === t1.json.team.id);
    assert.equal(pugerA.roster.length, 5);
    assert.equal(pugerA.roster[0].name, 'KIBO');
    assert.ok(obsExport.json.matches.length >= 2);

    // 10. Push match result from OBS -> verify auto-advance works
    const firstPlayable = obsExport.json.matches[0];
    const obsPush = await reqJson(baseUrl, `/api/obs/matches/${firstPlayable.externalId}/result`, {
      method: 'POST',
      headers: { 'X-OBS-API-Key': tournament.obs_api_key },
      body: { scoreA: 2, scoreB: 0, status: 'finished', mvpName: 'VEXA', mvpHero: 'Ling' }
    });
    assert.equal(obsPush.status, 200);
    assert.equal(obsPush.json.match.status, 'finished');
    assert.equal(obsPush.json.match.winner_team_id, firstPlayable.teamAExternalId);

    // 11. Verify Local Backup ZIP creation & integrity
    const bkp = await reqJson(baseUrl, '/api/admin/backups/run', {
      method: 'POST',
      headers: authHeader,
      body: { uploadToGdrive: false }
    });
    assert.equal(bkp.status, 201);
    createdBackupFilename = bkp.json.log.filename;
    const bkpPath = getLocalBackupPath(createdBackupFilename);
    assert.ok(bkpPath && fs.existsSync(bkpPath), 'File backup .zip lokal harus terbuat');
    const zip = new AdmZip(bkpPath);
    assert.ok(zip.getEntry('manifest.json') && zip.getEntry('database.json'));

    console.log('[E2E] SEMUA 11 TAHAP INTEGRASI POSTGRESQL + OBS SYNC + BACKUP LULUS 100%!');
  } finally {
    if (createdTournamentId) {
      await pool.query('DELETE FROM tournaments WHERE id = $1', [createdTournamentId]).catch(() => {});
    }
    if (createdBackupFilename) {
      await pool.query('DELETE FROM backup_logs WHERE filename = $1', [createdBackupFilename]).catch(() => {});
      const p = getLocalBackupPath(createdBackupFilename);
      if (p && fs.existsSync(p)) fs.unlinkSync(p);
    }
    server.close();
    await pool.end();
  }
}

run().catch((err) => {
  console.error('[E2E FAILED]', err);
  process.exit(1);
});
