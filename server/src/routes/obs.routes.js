'use strict';

const express = require('express');
const { config } = require('../config');
const { verifyObsApiKeyForTournament } = require('../middleware/obsAuth');
const { getTournamentFullSnapshot } = require('../services/tournamentQuery');
const { updateMatchResult } = require('../services/matchService');
const { notifyTournamentUpdate } = require('../services/sseBroker');

const router = express.Router();

function resolvePublicUrl(req, relUrl) {
  if (!relUrl) return '';
  if (/^https?:\/\//i.test(relUrl)) return relUrl;
  const base =
    req.headers.host
      ? `${req.protocol}://${req.get('host')}`
      : config.publicBaseUrl;
  return `${base.replace(/\/+$/, '')}${relUrl.startsWith('/') ? '' : '/'}${relUrl}`;
}

function formatTimeHHMM(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

/**
 * Exports verified teams (with 5-slot starter roster & absolute image URLs) and non-BYE matches
 * in a structure 100% compatible with App 2 (d:\App\overlay-obs).
 */
router.get('/tournaments/:slug/export', verifyObsApiKeyForTournament, async (req, res, next) => {
  try {
    const snapshot = await getTournamentFullSnapshot(req.obsTournament.id, { includePrivate: false });
    if (!snapshot) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });

    const obsTeams = snapshot.teams.map((t) => {
      const starters = (t.players || [])
        .filter((p) => p.is_starter)
        .sort((a, b) => a.slot_order - b.slot_order)
        .slice(0, 5);
      const roster5 = Array.from({ length: 5 }, (_, idx) => {
        const p = starters[idx];
        return {
          name: p ? p.in_game_name : '',
          role: p ? p.role : '',
          photoUrl: p && p.photo_url ? resolvePublicUrl(req, p.photo_url) : ''
        };
      });

      return {
        externalId: t.id,
        name: t.name,
        shortName: t.short_name,
        institution: t.institution,
        squadLabel: t.squad_label,
        logoUrl: resolvePublicUrl(req, t.logo_url),
        color: t.color || '#f59e0b',
        roster: roster5
      };
    });

    const obsMatches = snapshot.matches
      .filter((m) => !m.is_bye && m.team_a_id && m.team_b_id)
      .map((m) => ({
        externalId: m.id,
        matchCode: m.match_code,
        stageType: m.stage_type,
        teamAExternalId: m.team_a_id,
        teamBExternalId: m.team_b_id,
        scoreA: Number(m.score_a) || 0,
        scoreB: Number(m.score_b) || 0,
        bestOf: Number(m.best_of) || 3,
        stage: m.round_label || 'BABAK',
        day: Number(m.day_number) || 1,
        scheduledTime: formatTimeHHMM(m.scheduled_at),
        status: m.status === 'finished' || m.status === 'walkover' ? 'finished' : m.status === 'live' ? 'live' : 'upcoming',
        winnerExternalId: m.winner_team_id || '',
        notes: [m.match_code, m.notes].filter(Boolean).join(' • ')
      }));

    return res.json({
      tournament: {
        id: snapshot.tournament.id,
        slug: snapshot.tournament.slug,
        name: snapshot.tournament.name,
        subtitle: snapshot.tournament.subtitle,
        format: snapshot.tournament.format,
        logoUrl: resolvePublicUrl(req, snapshot.tournament.logo_url)
      },
      teams: obsTeams,
      matches: obsMatches,
      podium: snapshot.podium,
      exportedAt: new Date().toISOString()
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * Accepts live or final score push from App 2 (OBS Control), updates PostgreSQL,
 * auto-advances bracket winners/losers, and broadcasts SSE update to all public viewers.
 */
router.post('/matches/:matchId/result', verifyObsApiKeyForTournament, async (req, res, next) => {
  try {
    const body = req.body || {};
    const statusMap = {
      upcoming: 'scheduled',
      scheduled: 'scheduled',
      live: 'live',
      finished: 'finished',
      walkover: 'walkover'
    };
    const mappedStatus = statusMap[body.status] || 'live';
    const result = await updateMatchResult(
      req.params.matchId,
      {
        scoreA: body.scoreA,
        scoreB: body.scoreB,
        status: mappedStatus,
        winnerTeamId: body.winnerExternalId || body.winnerTeamId || undefined,
        mvpName: body.mvpName,
        mvpHero: body.mvpHero
      },
      'obs-sync'
    );

    notifyTournamentUpdate(result.tournamentSlug, 'obs_score_push', {
      matchId: result.match.id,
      status: result.match.status
    });

    return res.json({
      ok: true,
      match: result.match
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
