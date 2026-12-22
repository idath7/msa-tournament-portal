'use strict';

const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { notifyTournamentUpdate } = require('../services/sseBroker');

const router = express.Router();
router.use(requireAuth);

const PALETTE = ['#0ea5e9', '#ef4444', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#14b8a6', '#6366f1'];

function generateShortTag(name) {
  const cleaned = String(name || '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'TIM';
  if (words.length === 1) return words[0].slice(0, 5);
  return words
    .map((w) => w[0])
    .join('')
    .slice(0, 5);
}

function inferInstitutionAndSquad(rawName, explicitInst = '', explicitSquad = '') {
  const name = String(rawName || '').trim().toUpperCase();
  let inst = String(explicitInst || '').trim().toUpperCase();
  let squad = String(explicitSquad || '').trim().toUpperCase();

  if (!inst && name) {
    const m = name.match(/^(.*?)\s*\(\s*(?:TIM\s*)?([A-Z0-9]{1,3})\s*\)$/);
    if (m) {
      inst = m[1].trim();
      if (!squad) squad = m[2].trim();
    } else {
      const m2 = name.match(/^(.*?)\s+([A-D])$/);
      if (m2 && m2[1].length >= 4) {
        inst = m2[1].trim();
        if (!squad) squad = m2[2].trim();
      } else {
        inst = name;
      }
    }
  }
  const finalName = name || (squad ? `${inst} (${squad})` : inst);
  return { name: finalName, institution: inst, squadLabel: squad };
}

router.post('/tournaments/:tournamentId/teams', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().max(150).optional().default(''),
      institution: z.string().max(150).optional().default(''),
      squad_label: z.string().max(20).optional().default(''),
      short_name: z.string().max(12).optional().default(''),
      logo_url: z.string().max(400).optional().default(''),
      color: z.string().max(20).optional().default(''),
      captain_name: z.string().max(100).optional().default(''),
      captain_contact: z.string().max(50).optional().default(''),
      group_name: z.string().max(8).optional().default(''),
      status: z.enum(['pending', 'verified', 'disqualified']).optional().default('verified')
    });

    const data = schema.parse(req.body || {});
    const tRes = await query('SELECT id, slug FROM tournaments WHERE id = $1', [req.params.tournamentId]);
    if (tRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });

    const { name, institution, squadLabel } = inferInstitutionAndSquad(
      data.name,
      data.institution,
      data.squad_label
    );
    if (!name) return res.status(400).json({ error: 'Nama tim atau nama sekolah wajib diisi.' });

    const seedRes = await query(
      'SELECT COALESCE(MAX(seed_order), 0)::integer + 1 AS next_seed, COUNT(*)::integer AS cnt FROM teams WHERE tournament_id = $1',
      [req.params.tournamentId]
    );
    const nextSeed = seedRes.rows[0].next_seed;
    const color = data.color || PALETTE[seedRes.rows[0].cnt % PALETTE.length];
    const shortName = (data.short_name.trim() || generateShortTag(name)).toUpperCase();

    const insRes = await query(
      `INSERT INTO teams
        (id, tournament_id, name, short_name, institution, squad_label, logo_url, color, captain_name, captain_contact, seed_order, group_name, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        crypto.randomUUID(),
        req.params.tournamentId,
        name,
        shortName,
        institution,
        squadLabel,
        data.logo_url,
        color,
        data.captain_name.trim(),
        data.captain_contact.trim(),
        nextSeed,
        data.group_name.trim().toUpperCase(),
        data.status
      ]
    );

    notifyTournamentUpdate(tRes.rows[0].slug, 'team_created');
    return res.status(201).json({ team: insRes.rows[0] });
  } catch (err) {
    return next(err);
  }
});

// One-click "Tambah Tim B / C untuk Sekolah yang Sama"
router.post('/teams/:teamId/duplicate-squad', async (req, res, next) => {
  try {
    const baseRes = await query('SELECT * FROM teams WHERE id = $1', [req.params.teamId]);
    if (baseRes.rowCount === 0) return res.status(404).json({ error: 'Tim sumber tidak ditemukan.' });
    const base = baseRes.rows[0];
    const tRes = await query('SELECT slug FROM tournaments WHERE id = $1', [base.tournament_id]);

    const institution = (base.institution || base.name).trim().toUpperCase();
    const existingRes = await query(
      'SELECT squad_label, name FROM teams WHERE tournament_id = $1 AND UPPER(institution) = $2',
      [base.tournament_id, institution]
    );

    const usedLabels = new Set(existingRes.rows.map((r) => String(r.squad_label || '').toUpperCase()));
    const letters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

    const created = await withTransaction(async (client) => {
      // If the original team had no squad label yet (e.g. "SMPN 1 PUGER"), rename it to "(A)" so A & B are clean
      if (!base.squad_label) {
        const renamedA = `${institution} (A)`;
        await client.query(
          'UPDATE teams SET name = $1, squad_label = $2, institution = $3, updated_at = CURRENT_TIMESTAMP WHERE id = $4',
          [renamedA, 'A', institution, base.id]
        );
        usedLabels.add('A');
      }

      const nextLabel = letters.find((l) => !usedLabels.has(l)) || String(existingRes.rowCount + 1);
      const newName = `${institution} (${nextLabel})`;
      const baseShort = base.short_name.replace(/-[A-Z0-9]+$/, '').slice(0, 4);
      const newShort = `${baseShort}-${nextLabel}`.slice(0, 8);

      const seedRes = await client.query(
        'SELECT COALESCE(MAX(seed_order), 0)::integer + 1 AS next_seed FROM teams WHERE tournament_id = $1',
        [base.tournament_id]
      );

      const ins = await client.query(
        `INSERT INTO teams
          (id, tournament_id, name, short_name, institution, squad_label, logo_url, color, captain_name, captain_contact, seed_order, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'verified')
         RETURNING *`,
        [
          crypto.randomUUID(),
          base.tournament_id,
          newName,
          newShort,
          institution,
          nextLabel,
          base.logo_url,
          PALETTE[seedRes.rows[0].next_seed % PALETTE.length],
          '',
          base.captain_contact,
          seedRes.rows[0].next_seed
        ]
      );
      return ins.rows[0];
    });

    notifyTournamentUpdate(tRes.rows[0].slug, 'team_duplicated');
    return res.status(201).json({ team: created });
  } catch (err) {
    return next(err);
  }
});

// Bulk import teams from pasted lines (Excel / CSV / Plain text)
// Supported line formats:
// - SMPN 1 PUGER (A)
// - SMPN 1 PUGER (A) | PGR-A | SMPN 1 PUGER | A
// - Tab-separated columns from Excel
router.post('/tournaments/:tournamentId/teams/bulk', async (req, res, next) => {
  try {
    const text = String(req.body?.text || '');
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return res.status(400).json({ error: 'Daftar tim kosong.' });

    const tRes = await query('SELECT id, slug FROM tournaments WHERE id = $1', [req.params.tournamentId]);
    if (tRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });

    const summary = await withTransaction(async (client) => {
      const existingRes = await client.query(
        'SELECT UPPER(name) AS uname FROM teams WHERE tournament_id = $1',
        [req.params.tournamentId]
      );
      const existing = new Set(existingRes.rows.map((r) => r.uname));
      const seedRes = await client.query(
        'SELECT COALESCE(MAX(seed_order), 0)::integer AS max_seed FROM teams WHERE tournament_id = $1',
        [req.params.tournamentId]
      );
      let nextSeed = seedRes.rows[0].max_seed + 1;
      let created = 0;
      let skipped = 0;

      for (const line of lines) {
        const parts = line.includes('|')
          ? line.split('|').map((s) => s.trim())
          : line.includes('\t')
          ? line.split('\t').map((s) => s.trim())
          : [line];
        const rawName = parts[0];
        if (!rawName || /^nama\s*tim/i.test(rawName)) {
          skipped += 1;
          continue;
        }
        const { name, institution, squadLabel } = inferInstitutionAndSquad(
          rawName,
          parts[2] || '',
          parts[3] || ''
        );
        if (existing.has(name.toUpperCase())) {
          skipped += 1;
          continue;
        }
        existing.add(name.toUpperCase());
        const shortName = (parts[1] || generateShortTag(name)).toUpperCase().slice(0, 10);
        await client.query(
          `INSERT INTO teams
            (id, tournament_id, name, short_name, institution, squad_label, color, seed_order, status)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'verified')`,
          [
            crypto.randomUUID(),
            req.params.tournamentId,
            name,
            shortName,
            institution,
            squadLabel,
            PALETTE[nextSeed % PALETTE.length],
            nextSeed
          ]
        );
        nextSeed += 1;
        created += 1;
      }
      return { created, skipped };
    });

    notifyTournamentUpdate(tRes.rows[0].slug, 'teams_bulk_imported');
    return res.json({ ok: true, ...summary });
  } catch (err) {
    return next(err);
  }
});

router.patch('/teams/:teamId', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(1).max(150).optional(),
      short_name: z.string().min(1).max(12).optional(),
      institution: z.string().max(150).optional(),
      squad_label: z.string().max(20).optional(),
      logo_url: z.string().max(400).optional(),
      color: z.string().max(20).optional(),
      captain_name: z.string().max(100).optional(),
      captain_contact: z.string().max(50).optional(),
      seed_order: z.number().int().min(0).optional(),
      group_name: z.string().max(8).optional(),
      status: z.enum(['pending', 'verified', 'disqualified']).optional()
    });
    const data = schema.parse(req.body || {});
    const sets = [];
    const vals = [];
    let idx = 1;
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      let cleaned = v;
      if (k === 'name' || k === 'short_name' || k === 'institution' || k === 'squad_label' || k === 'group_name') {
        cleaned = String(v).trim().toUpperCase();
      }
      sets.push(`${k} = $${idx++}`);
      vals.push(cleaned);
    }
    if (sets.length === 0) return res.status(400).json({ error: 'Tidak ada data yang diubah.' });
    sets.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.teamId);

    const updRes = await query(
      `UPDATE teams SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      vals
    );
    if (updRes.rowCount === 0) return res.status(404).json({ error: 'Tim tidak ditemukan.' });
    const team = updRes.rows[0];
    const tRes = await query('SELECT slug FROM tournaments WHERE id = $1', [team.tournament_id]);
    notifyTournamentUpdate(tRes.rows[0].slug, 'team_updated');
    return res.json({ team });
  } catch (err) {
    return next(err);
  }
});

router.post('/tournaments/:tournamentId/teams/reorder', async (req, res, next) => {
  try {
    const tRes = await query('SELECT id, slug FROM tournaments WHERE id = $1', [req.params.tournamentId]);
    if (tRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });

    await withTransaction(async (client) => {
      if (req.body?.mode === 'shuffle') {
        const listRes = await client.query(
          "SELECT id FROM teams WHERE tournament_id = $1 AND status = 'verified'",
          [req.params.tournamentId]
        );
        const ids = listRes.rows.map((r) => r.id);
        for (let i = ids.length - 1; i > 0; i--) {
          const j = crypto.randomInt(0, i + 1);
          [ids[i], ids[j]] = [ids[j], ids[i]];
        }
        for (let i = 0; i < ids.length; i++) {
          await client.query('UPDATE teams SET seed_order = $1 WHERE id = $2', [i + 1, ids[i]]);
        }
      } else if (Array.isArray(req.body?.teamIds)) {
        for (let i = 0; i < req.body.teamIds.length; i++) {
          await client.query(
            'UPDATE teams SET seed_order = $1 WHERE id = $2 AND tournament_id = $3',
            [i + 1, req.body.teamIds[i], req.params.tournamentId]
          );
        }
      }
    });

    notifyTournamentUpdate(tRes.rows[0].slug, 'teams_reordered');
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.delete('/teams/:teamId', async (req, res, next) => {
  try {
    const delRes = await query('DELETE FROM teams WHERE id = $1 RETURNING tournament_id', [req.params.teamId]);
    if (delRes.rowCount === 0) return res.status(404).json({ error: 'Tim tidak ditemukan.' });
    const tRes = await query('SELECT slug FROM tournaments WHERE id = $1', [delRes.rows[0].tournament_id]);
    if (tRes.rowCount > 0) notifyTournamentUpdate(tRes.rows[0].slug, 'team_deleted');
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

// Replace complete roster (5 starter slots 1..5 + optional subs/coach slots 6..10)
router.put('/teams/:teamId/players', async (req, res, next) => {
  try {
    const schema = z.object({
      players: z
        .array(
          z.object({
            in_game_name: z.string().max(60).optional().default(''),
            full_name: z.string().max(100).optional().default(''),
            game_id: z.string().max(40).optional().default(''),
            game_server: z.string().max(20).optional().default(''),
            role: z.string().max(30).optional().default(''),
            slot_order: z.number().int().min(1).max(15).optional(),
            is_starter: z.boolean().optional(),
            is_captain: z.boolean().optional().default(false),
            photo_url: z.string().max(400).optional().default('')
          })
        )
        .max(15)
    });

    const { players } = schema.parse(req.body || {});
    const teamRes = await query('SELECT id, tournament_id FROM teams WHERE id = $1', [req.params.teamId]);
    if (teamRes.rowCount === 0) return res.status(404).json({ error: 'Tim tidak ditemukan.' });

    const saved = await withTransaction(async (client) => {
      await client.query('DELETE FROM players WHERE team_id = $1', [req.params.teamId]);
      const inserted = [];
      for (let i = 0; i < players.length; i++) {
        const p = players[i];
        const ign = String(p.in_game_name || '').trim();
        const photo = String(p.photo_url || '').trim();
        const full = String(p.full_name || '').trim();
        // Keep starter slot if it has name, full name, or photo
        if (!ign && !photo && !full) continue;
        const slotOrder = p.slot_order || i + 1;
        const isStarter = p.is_starter !== undefined ? p.is_starter : slotOrder <= 5;
        const ins = await client.query(
          `INSERT INTO players
            (id, team_id, in_game_name, full_name, game_id, game_server, role, slot_order, is_starter, is_captain, photo_url)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
           RETURNING *`,
          [
            crypto.randomUUID(),
            req.params.teamId,
            ign || `PLAYER ${slotOrder}`,
            full,
            String(p.game_id || '').trim(),
            String(p.game_server || '').trim(),
            String(p.role || '').trim(),
            slotOrder,
            isStarter,
            Boolean(p.is_captain),
            photo
          ]
        );
        inserted.push(ins.rows[0]);
      }
      return inserted;
    });

    const tRes = await query('SELECT slug FROM tournaments WHERE id = $1', [teamRes.rows[0].tournament_id]);
    notifyTournamentUpdate(tRes.rows[0].slug, 'roster_updated');
    return res.json({ players: saved });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
