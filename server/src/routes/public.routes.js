'use strict';

const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../db/pool');
const { getTournamentFullSnapshot } = require('../services/tournamentQuery');
const { subscribe, sendSse, notifyTournamentUpdate } = require('../services/sseBroker');
const { makeImageUploader } = require('../middleware/upload');

const router = express.Router();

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

router.get('/tournaments', async (req, res, next) => {
  try {
    const listRes = await query(
      `SELECT t.id, t.slug, t.name, t.subtitle, t.game_name, t.format, t.playoff_format,
              t.bracket_layout, t.has_third_place, t.status, t.registration_open,
              t.logo_url, t.banner_url, t.start_date, t.end_date,
              (SELECT COUNT(*)::integer FROM teams tm WHERE tm.tournament_id = t.id AND tm.status = 'verified') AS team_count,
              (SELECT COUNT(*)::integer FROM matches m WHERE m.tournament_id = t.id AND m.is_bye = FALSE) AS match_count,
              (SELECT COUNT(*)::integer FROM matches m WHERE m.tournament_id = t.id AND m.status = 'live') AS live_count
       FROM tournaments t
       WHERE t.status <> 'draft'
       ORDER BY
         CASE t.status WHEN 'ongoing' THEN 1 WHEN 'registration' THEN 2 WHEN 'completed' THEN 3 ELSE 4 END,
         t.created_at DESC`
    );
    return res.json({ tournaments: listRes.rows });
  } catch (err) {
    return next(err);
  }
});

router.get('/tournaments/:slug', async (req, res, next) => {
  try {
    const snapshot = await getTournamentFullSnapshot(req.params.slug, { includePrivate: false });
    if (!snapshot || snapshot.tournament.status === 'draft') {
      return res.status(404).json({ error: 'Turnamen tidak ditemukan atau belum dipublikasikan.' });
    }
    return res.json(snapshot);
  } catch (err) {
    return next(err);
  }
});

router.get('/tournaments/:slug/stream', async (req, res) => {
  const slug = String(req.params.slug || '').toLowerCase();
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no'
  });
  sendSse(res, 'connected', { slug, ts: Date.now() });
  const unsub = subscribe(slug, res);
  req.on('close', () => {
    unsub();
  });
});

// Optional public image upload ONLY when tournament has registration_open = true
router.post('/tournaments/:slug/upload/:category', async (req, res, next) => {
  try {
    const tRes = await query('SELECT id, registration_open FROM tournaments WHERE slug = $1', [
      String(req.params.slug).toLowerCase()
    ]);
    if (tRes.rowCount === 0 || !tRes.rows[0].registration_open) {
      return res.status(403).json({ error: 'Pendaftaran mandiri untuk turnamen ini sedang ditutup.' });
    }
    const category = req.params.category === 'players' ? 'players' : 'logos';
    const uploader = makeImageUploader(category).single('file');
    uploader(req, res, (err) => {
      if (err) return next(err);
      if (!req.file) return res.status(400).json({ error: 'File gambar tidak ditemukan.' });
      return res.json({ url: `/uploads/${category}/${req.file.filename}` });
    });
  } catch (err) {
    return next(err);
  }
});

// Optional Self-Registration endpoint (gated by registration_open = true)
router.post('/tournaments/:slug/register', async (req, res, next) => {
  try {
    const tRes = await query('SELECT * FROM tournaments WHERE slug = $1', [
      String(req.params.slug).toLowerCase()
    ]);
    if (tRes.rowCount === 0) {
      return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });
    }
    const tournament = tRes.rows[0];
    if (!tournament.registration_open) {
      return res.status(403).json({ error: 'Pendaftaran mandiri sedang ditutup oleh panitia.' });
    }

    const schema = z.object({
      institution: z.string().min(2).max(120),
      squadLabel: z.string().max(20).optional().default(''),
      teamName: z.string().max(140).optional().default(''),
      shortName: z.string().max(12).optional().default(''),
      logoUrl: z.string().max(400).optional().default(''),
      color: z.string().max(20).optional().default('#f59e0b'),
      captainName: z.string().min(2).max(100),
      captainContact: z.string().min(6).max(40),
      players: z
        .array(
          z.object({
            inGameName: z.string().min(1).max(60),
            fullName: z.string().max(100).optional().default(''),
            gameId: z.string().max(40).optional().default(''),
            gameServer: z.string().max(20).optional().default(''),
            role: z.string().max(30).optional().default(''),
            isStarter: z.boolean().optional().default(true),
            isCaptain: z.boolean().optional().default(false),
            photoUrl: z.string().max(400).optional().default('')
          })
        )
        .min(5, 'Minimal 5 pemain inti wajib didaftarkan.')
        .max(10)
    });

    const data = schema.parse(req.body || {});
    const inst = data.institution.trim().toUpperCase();
    const squad = data.squadLabel.trim().toUpperCase();
    const composedName = (data.teamName.trim() || (squad ? `${inst} (${squad})` : inst)).toUpperCase();
    const shortName = (data.shortName.trim() || generateShortTag(composedName)).toUpperCase();

    const createdTeam = await withTransaction(async (client) => {
      const teamId = crypto.randomUUID();
      const seedRes = await client.query(
        'SELECT COALESCE(MAX(seed_order), 0)::integer + 1 AS next_seed FROM teams WHERE tournament_id = $1',
        [tournament.id]
      );
      await client.query(
        `INSERT INTO teams
          (id, tournament_id, name, short_name, institution, squad_label, logo_url, color, captain_name, captain_contact, seed_order, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'pending')`,
        [
          teamId,
          tournament.id,
          composedName,
          shortName,
          inst,
          squad,
          data.logoUrl,
          data.color,
          data.captainName.trim(),
          data.captainContact.trim(),
          seedRes.rows[0].next_seed
        ]
      );

      for (let i = 0; i < data.players.length; i++) {
        const p = data.players[i];
        await client.query(
          `INSERT INTO players
            (id, team_id, in_game_name, full_name, game_id, game_server, role, slot_order, is_starter, is_captain, photo_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [
            crypto.randomUUID(),
            teamId,
            p.inGameName.trim(),
            p.fullName.trim(),
            p.gameId.trim(),
            p.gameServer.trim(),
            p.role.trim(),
            i + 1,
            i < 5 ? true : Boolean(p.isStarter),
            Boolean(p.isCaptain),
            p.photoUrl
          ]
        );
      }

      await client.query(
        'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES ($1, $2, $3, $4)',
        [tournament.id, 'public-register', 'TEAM_REGISTERED', JSON.stringify({ teamId, name: composedName })]
      );

      return { id: teamId, name: composedName, status: 'pending' };
    });

    notifyTournamentUpdate(tournament.slug, 'registration');
    return res.status(201).json({
      ok: true,
      team: createdTeam,
      message: 'Pendaftaran berhasil dikirim dan menunggu verifikasi panitia.'
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
