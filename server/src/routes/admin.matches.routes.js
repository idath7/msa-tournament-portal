'use strict';

const express = require('express');
const { z } = require('zod');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const { updateMatchResult, undoMatchResult } = require('../services/matchService');
const { notifyTournamentUpdate } = require('../services/sseBroker');

const router = express.Router();
router.use(requireAuth);

router.patch('/matches/:matchId', async (req, res, next) => {
  try {
    const schema = z.object({
      round_label: z.string().max(80).optional(),
      day_number: z.number().int().min(1).max(99).optional(),
      scheduled_at: z.string().nullable().optional(),
      best_of: z.union([z.literal(1), z.literal(3), z.literal(5), z.literal(7)]).optional(),
      status: z.enum(['pending', 'scheduled', 'live']).optional(),
      mvp_name: z.string().max(80).optional(),
      mvp_hero: z.string().max(60).optional(),
      notes: z.string().max(300).optional()
    });
    const data = schema.parse(req.body || {});
    const sets = [];
    const vals = [];
    let idx = 1;
    for (const [k, v] of Object.entries(data)) {
      if (v === undefined) continue;
      sets.push(`${k} = $${idx++}`);
      vals.push(k === 'scheduled_at' && v === '' ? null : v);
    }
    if (sets.length === 0) return res.status(400).json({ error: 'Tidak ada perubahan.' });
    sets.push('updated_at = CURRENT_TIMESTAMP');
    vals.push(req.params.matchId);

    const updRes = await query(
      `UPDATE matches SET ${sets.join(', ')} WHERE id = $${idx} RETURNING *`,
      vals
    );
    if (updRes.rowCount === 0) return res.status(404).json({ error: 'Pertandingan tidak ditemukan.' });
    const match = updRes.rows[0];
    const tRes = await query('SELECT slug FROM tournaments WHERE id = $1', [match.tournament_id]);
    notifyTournamentUpdate(tRes.rows[0].slug, 'match_updated', { matchId: match.id });
    return res.json({ match });
  } catch (err) {
    return next(err);
  }
});

router.post('/matches/:matchId/result', async (req, res, next) => {
  try {
    const result = await updateMatchResult(req.params.matchId, req.body || {}, req.user.email);
    notifyTournamentUpdate(result.tournamentSlug, 'match_result', { matchId: result.match.id });
    return res.json({ match: result.match });
  } catch (err) {
    return next(err);
  }
});

router.post('/matches/:matchId/undo', async (req, res, next) => {
  try {
    const result = await undoMatchResult(req.params.matchId, req.user.email);
    notifyTournamentUpdate(result.tournamentSlug, 'match_undone', { matchId: result.match.id });
    return res.json({ match: result.match });
  } catch (err) {
    return next(err);
  }
});

router.post('/tournaments/:tournamentId/matches/auto-schedule', async (req, res, next) => {
  try {
    const schema = z.object({
      startIso: z.string().min(8),
      intervalMinutes: z.number().int().min(10).max(360).default(60),
      dayNumber: z.number().int().min(1).max(99).optional(),
      stageType: z.string().optional()
    });
    const { startIso, intervalMinutes, dayNumber, stageType } = schema.parse(req.body || {});
    const startMs = Date.parse(startIso);
    if (Number.isNaN(startMs)) return res.status(400).json({ error: 'Format tanggal/waktu awal tidak valid.' });

    const tRes = await query('SELECT slug FROM tournaments WHERE id = $1', [req.params.tournamentId]);
    if (tRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });

    const updatedCount = await withTransaction(async (client) => {
      const conds = ['tournament_id = $1', 'is_bye = FALSE'];
      const params = [req.params.tournamentId];
      if (dayNumber) {
        params.push(dayNumber);
        conds.push(`day_number = $${params.length}`);
      }
      if (stageType) {
        params.push(stageType);
        conds.push(`stage_type = $${params.length}`);
      }
      const listRes = await client.query(
        `SELECT id FROM matches WHERE ${conds.join(' AND ')} ORDER BY day_number ASC, round_number ASC, match_order ASC`,
        params
      );
      for (let i = 0; i < listRes.rows.length; i++) {
        const dt = new Date(startMs + i * intervalMinutes * 60 * 1000).toISOString();
        await client.query(
          'UPDATE matches SET scheduled_at = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [dt, listRes.rows[i].id]
        );
      }
      return listRes.rowCount;
    });

    notifyTournamentUpdate(tRes.rows[0].slug, 'matches_scheduled');
    return res.json({ ok: true, updatedCount });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
