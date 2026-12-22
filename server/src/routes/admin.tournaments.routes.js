'use strict';

const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const { query } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { makeImageUploader } = require('../middleware/upload');
const { getTournamentFullSnapshot } = require('../services/tournamentQuery');
const { notifyTournamentUpdate } = require('../services/sseBroker');

const router = express.Router();
router.use(requireAuth);

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

const tournamentCreateSchema = z.object({
  name: z.string().min(2).max(150),
  slug: z.string().max(70).optional(),
  subtitle: z.string().max(160).optional().default(''),
  game_name: z.string().max(80).optional().default('Mobile Legends: Bang Bang'),
  format: z.enum(['single_elim', 'double_elim', 'group_playoff']).optional().default('single_elim'),
  playoff_format: z.enum(['single_elim', 'double_elim']).optional().default('single_elim'),
  bracket_layout: z.enum(['standard', 'split']).optional().default('standard'),
  has_third_place: z.boolean().optional().default(true),
  has_grand_final_reset: z.boolean().optional().default(false),
  separate_same_school: z.boolean().optional().default(true),
  group_count: z.number().int().min(1).max(16).optional().default(4),
  advance_per_group: z.number().int().min(1).max(8).optional().default(2),
  default_best_of: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(7)]).optional().default(3),
  points_win: z.number().int().min(1).max(10).optional().default(3),
  points_loss: z.number().int().min(0).max(5).optional().default(0),
  status: z.enum(['draft', 'registration', 'ongoing', 'completed']).optional().default('ongoing'),
  registration_open: z.boolean().optional().default(false),
  logo_url: z.string().max(400).optional().default(''),
  banner_url: z.string().max(400).optional().default(''),
  rules_markdown: z.string().optional().default(''),
  start_date: z.string().nullable().optional().default(null),
  end_date: z.string().nullable().optional().default(null)
});

router.get('/tournaments', async (req, res, next) => {
  try {
    const listRes = await query(
      `SELECT t.*,
              (SELECT COUNT(*)::integer FROM teams tm WHERE tm.tournament_id = t.id) AS total_teams,
              (SELECT COUNT(*)::integer FROM teams tm WHERE tm.tournament_id = t.id AND tm.status = 'verified') AS verified_teams,
              (SELECT COUNT(*)::integer FROM teams tm WHERE tm.tournament_id = t.id AND tm.status = 'pending') AS pending_teams,
              (SELECT COUNT(*)::integer FROM matches m WHERE m.tournament_id = t.id AND m.is_bye = FALSE) AS match_count,
              (SELECT COUNT(*)::integer FROM matches m WHERE m.tournament_id = t.id AND m.status = 'live') AS live_count
       FROM tournaments t
       ORDER BY t.created_at DESC`
    );
    return res.json({ tournaments: listRes.rows });
  } catch (err) {
    return next(err);
  }
});

router.post('/tournaments', async (req, res, next) => {
  try {
    const data = tournamentCreateSchema.parse(req.body || {});
    const id = crypto.randomUUID();
    const slug = slugify(data.slug || data.name) || `turnamen-${id.slice(0, 6)}`;
    const obsApiKey = `msa_obs_${crypto.randomBytes(18).toString('hex')}`;

    const insRes = await query(
      `INSERT INTO tournaments (
        id, slug, name, subtitle, game_name, format, playoff_format, bracket_layout,
        has_third_place, has_grand_final_reset, separate_same_school,
        group_count, advance_per_group, default_best_of, points_win, points_loss,
        status, registration_open, logo_url, banner_url, rules_markdown,
        start_date, end_date, obs_api_key
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,
        $9,$10,$11,
        $12,$13,$14,$15,$16,
        $17,$18,$19,$20,$21,
        $22,$23,$24
      ) RETURNING *`,
      [
        id,
        slug,
        data.name.trim(),
        data.subtitle.trim(),
        data.game_name.trim(),
        data.format,
        data.playoff_format,
        data.bracket_layout,
        data.has_third_place,
        data.has_grand_final_reset,
        data.separate_same_school,
        data.group_count,
        data.advance_per_group,
        data.default_best_of,
        data.points_win,
        data.points_loss,
        data.status,
        data.registration_open,
        data.logo_url,
        data.banner_url,
        data.rules_markdown,
        data.start_date || null,
        data.end_date || null,
        obsApiKey
      ]
    );

    await query(
      'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES ($1, $2, $3, $4)',
      [id, req.user.email, 'TOURNAMENT_CREATED', JSON.stringify({ name: data.name, slug })]
    );

    return res.status(201).json({ tournament: insRes.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.get('/tournaments/:id', async (req, res, next) => {
  try {
    const snapshot = await getTournamentFullSnapshot(req.params.id, { includePrivate: true });
    if (!snapshot) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });
    const logsRes = await query(
      'SELECT * FROM audit_logs WHERE tournament_id = $1 ORDER BY created_at DESC LIMIT 30',
      [snapshot.tournament.id]
    );
    return res.json({ ...snapshot, auditLogs: logsRes.rows });
  } catch (err) {
    return next(err);
  }
});

router.patch('/tournaments/:id', async (req, res, next) => {
  try {
    const patchSchema = tournamentCreateSchema.partial();
    const data = patchSchema.parse(req.body || {});
    const existingRes = await query('SELECT * FROM tournaments WHERE id = $1', [req.params.id]);
    if (existingRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });

    const allowedKeys = [
      'slug',
      'name',
      'subtitle',
      'game_name',
      'format',
      'playoff_format',
      'bracket_layout',
      'has_third_place',
      'has_grand_final_reset',
      'separate_same_school',
      'group_count',
      'advance_per_group',
      'default_best_of',
      'points_win',
      'points_loss',
      'status',
      'registration_open',
      'logo_url',
      'banner_url',
      'rules_markdown',
      'start_date',
      'end_date'
    ];

    const sets = [];
    const vals = [];
    let idx = 1;
    for (const k of allowedKeys) {
      if (data[k] !== undefined) {
        let v = data[k];
        if (k === 'slug') v = slugify(v);
        if ((k === 'start_date' || k === 'end_date') && v === '') v = null;
        sets.push(`${k} = $${idx++}`);
        vals.push(v);
      }
    }
    if (sets.length === 0) return res.json({ tournament: existingRes.rows[0] });

    sets.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.id);

    const updRes = await query(
      `UPDATE tournaments SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      vals
    );
    const updated = updRes.rows[0];
    notifyTournamentUpdate(updated.slug, 'tournament_updated');
    return res.json({ tournament: updated });
  } catch (err) {
    return next(err);
  }
});

router.post('/tournaments/:id/rotate-obs-key', async (req, res, next) => {
  try {
    const newKey = `msa_obs_${crypto.randomBytes(18).toString('hex')}`;
    const updRes = await query(
      'UPDATE tournaments SET obs_api_key = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
      [newKey, req.params.id]
    );
    if (updRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });
    return res.json({ tournament: updRes.rows[0] });
  } catch (err) {
    return next(err);
  }
});

router.delete('/tournaments/:id', async (req, res, next) => {
  try {
    const delRes = await query('DELETE FROM tournaments WHERE id = $1 RETURNING slug', [req.params.id]);
    if (delRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

router.post('/uploads/:category', (req, res, next) => {
  const category = ['logos', 'banners', 'players'].includes(req.params.category)
    ? req.params.category
    : 'logos';
  const uploader = makeImageUploader(category).single('file');
  uploader(req, res, (err) => {
    if (err) return next(err);
    if (!req.file) return res.status(400).json({ error: 'File gambar tidak ditemukan.' });
    return res.json({
      url: `/uploads/${category}/${req.file.filename}`,
      filename: req.file.filename,
      size: req.file.size
    });
  });
});

module.exports = router;
