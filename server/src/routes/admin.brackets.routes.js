'use strict';

const express = require('express');
const { query, withTransaction } = require('../db/pool');
const { requireAuth } = require('../middleware/auth');
const {
  generateSingleElimination,
  generateDoubleElimination,
  generateGroupStage,
  promoteGroupsToPlayoff
} = require('../services/bracketEngine');
const { calculateGroupStandings } = require('../services/standings');
const { notifyTournamentUpdate } = require('../services/sseBroker');

const router = express.Router();
router.use(requireAuth);

async function insertMatchesTwoPass(client, matches) {
  // Pass 1: Insert all matches with next_* pointers NULL so self-FK constraints always pass
  for (const m of matches) {
    await client.query(
      `INSERT INTO matches (
        id, tournament_id, stage_type, group_name, bracket_side, round_number, match_order,
        match_code, round_label, day_number, scheduled_at, best_of,
        team_a_id, team_b_id, team_a_placeholder, team_b_placeholder,
        score_a, score_b, winner_team_id, loser_team_id, is_bye, status,
        mvp_name, mvp_hero, notes
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,
        $8,$9,$10,$11,$12,
        $13,$14,$15,$16,
        $17,$18,$19,$20,$21,$22,
        $23,$24,$25
      )`,
      [
        m.id,
        m.tournament_id,
        m.stage_type,
        m.group_name,
        m.bracket_side,
        m.round_number,
        m.match_order,
        m.match_code,
        m.round_label,
        m.day_number,
        m.scheduled_at,
        m.best_of,
        m.team_a_id,
        m.team_b_id,
        m.team_a_placeholder,
        m.team_b_placeholder,
        m.score_a,
        m.score_b,
        m.winner_team_id,
        m.loser_team_id,
        m.is_bye,
        m.status,
        m.mvp_name,
        m.mvp_hero,
        m.notes
      ]
    );
  }
  // Pass 2: Wire self-referential winner & loser pointers
  for (const m of matches) {
    if (m.next_winner_match_id || m.next_loser_match_id) {
      await client.query(
        `UPDATE matches
         SET next_winner_match_id = $1, next_winner_slot = $2,
             next_loser_match_id = $3, next_loser_slot = $4
         WHERE id = $5`,
        [
          m.next_winner_match_id || null,
          m.next_winner_slot || null,
          m.next_loser_match_id || null,
          m.next_loser_slot || null,
          m.id
        ]
      );
    }
  }
}

router.post('/tournaments/:tournamentId/bracket/generate', async (req, res, next) => {
  try {
    const tRes = await query('SELECT * FROM tournaments WHERE id = $1', [req.params.tournamentId]);
    if (tRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });
    const tournament = tRes.rows[0];

    const teamsRes = await query(
      "SELECT * FROM teams WHERE tournament_id = $1 AND status = 'verified' ORDER BY seed_order ASC, created_at ASC",
      [tournament.id]
    );
    const verifiedTeams = teamsRes.rows;

    const format = req.body?.format || tournament.format;
    const bestOf = Number(req.body?.bestOf) || tournament.default_best_of || 3;
    const finalBestOf = Number(req.body?.finalBestOf) || bestOf;
    const hasThirdPlace =
      req.body?.hasThirdPlace !== undefined ? Boolean(req.body.hasThirdPlace) : tournament.has_third_place;
    const hasGrandFinalReset =
      req.body?.hasGrandFinalReset !== undefined
        ? Boolean(req.body.hasGrandFinalReset)
        : tournament.has_grand_final_reset;
    const separateSameSchool =
      req.body?.separateSameSchool !== undefined
        ? Boolean(req.body.separateSameSchool)
        : tournament.separate_same_school;
    const groupCount = Number(req.body?.groupCount) || tournament.group_count || 4;
    const resetGroupAssignments = Boolean(req.body?.resetGroupAssignments);

    let generatedMatches = [];
    let groupAssignments = null;

    if (format === 'group_playoff') {
      const inputTeams = resetGroupAssignments
        ? verifiedTeams.map((t) => ({ ...t, group_name: '' }))
        : verifiedTeams;
      const gResult = generateGroupStage(inputTeams, {
        tournamentId: tournament.id,
        groupCount,
        bestOf,
        separateSameSchool
      });
      generatedMatches = gResult.matches;
      groupAssignments = gResult.groupAssignments;
    } else if (format === 'double_elim') {
      generatedMatches = generateDoubleElimination(verifiedTeams, {
        tournamentId: tournament.id,
        bestOf,
        finalBestOf,
        hasGrandFinalReset,
        separateSameSchool
      });
    } else {
      generatedMatches = generateSingleElimination(verifiedTeams, {
        tournamentId: tournament.id,
        bestOf,
        finalBestOf,
        hasThirdPlace,
        separateSameSchool
      });
    }

    await withTransaction(async (client) => {
      await client.query(
        'UPDATE matches SET next_winner_match_id = NULL, next_loser_match_id = NULL WHERE tournament_id = $1',
        [tournament.id]
      );
      await client.query('DELETE FROM matches WHERE tournament_id = $1', [tournament.id]);

      if (groupAssignments) {
        for (const [teamId, groupName] of Object.entries(groupAssignments)) {
          await client.query('UPDATE teams SET group_name = $1 WHERE id = $2', [groupName, teamId]);
        }
      }

      await insertMatchesTwoPass(client, generatedMatches);

      await client.query(
        `UPDATE tournaments
         SET format = $1, has_third_place = $2, has_grand_final_reset = $3,
             separate_same_school = $4, group_count = $5, updated_at = CURRENT_TIMESTAMP
         WHERE id = $6`,
        [format, hasThirdPlace, hasGrandFinalReset, separateSameSchool, groupCount, tournament.id]
      );

      await client.query(
        'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES ($1, $2, $3, $4)',
        [
          tournament.id,
          req.user.email,
          'BRACKET_GENERATED',
          JSON.stringify({ format, matchCount: generatedMatches.length, teamCount: verifiedTeams.length })
        ]
      );
    });

    notifyTournamentUpdate(tournament.slug, 'bracket_generated');
    return res.json({
      ok: true,
      matchCount: generatedMatches.length,
      format
    });
  } catch (err) {
    return next(err);
  }
});

// Promote Group Stage Standings into Playoff (Single or Double Elimination)
router.post('/tournaments/:tournamentId/bracket/promote-playoff', async (req, res, next) => {
  try {
    const tRes = await query('SELECT * FROM tournaments WHERE id = $1', [req.params.tournamentId]);
    if (tRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });
    const tournament = tRes.rows[0];

    const teamsRes = await query(
      "SELECT * FROM teams WHERE tournament_id = $1 AND status = 'verified' ORDER BY seed_order ASC",
      [tournament.id]
    );
    const matchesRes = await query(
      "SELECT * FROM matches WHERE tournament_id = $1 AND stage_type = 'group'",
      [tournament.id]
    );
    if (matchesRes.rowCount === 0) {
      return res.status(400).json({ error: 'Belum ada pertandingan Fase Grup. Generate Fase Grup terlebih dahulu.' });
    }

    const standings = calculateGroupStandings(teamsRes.rows, matchesRes.rows, {
      pointsWin: tournament.points_win,
      pointsLoss: tournament.points_loss
    });

    const maxGroupDay = Math.max(1, ...matchesRes.rows.map((m) => Number(m.day_number) || 1));
    const playoffFormat = req.body?.playoffFormat || tournament.playoff_format || 'single_elim';
    const advancePerGroup = Number(req.body?.advancePerGroup) || tournament.advance_per_group || 2;
    const bestOf = Number(req.body?.bestOf) || tournament.default_best_of || 3;
    const finalBestOf = Number(req.body?.finalBestOf) || bestOf;
    const hasThirdPlace =
      req.body?.hasThirdPlace !== undefined ? Boolean(req.body.hasThirdPlace) : tournament.has_third_place;
    const hasGrandFinalReset =
      req.body?.hasGrandFinalReset !== undefined
        ? Boolean(req.body.hasGrandFinalReset)
        : tournament.has_grand_final_reset;

    const playoffMatches = promoteGroupsToPlayoff(standings, {
      tournamentId: tournament.id,
      advancePerGroup,
      playoffFormat,
      bestOf,
      finalBestOf,
      hasThirdPlace,
      hasGrandFinalReset,
      separateSameSchool: Boolean(req.body?.separateSameSchool),
      startDay: maxGroupDay + 1
    });

    await withTransaction(async (client) => {
      await client.query(
        "UPDATE matches SET next_winner_match_id = NULL, next_loser_match_id = NULL WHERE tournament_id = $1 AND stage_type <> 'group'",
        [tournament.id]
      );
      await client.query(
        "DELETE FROM matches WHERE tournament_id = $1 AND stage_type <> 'group'",
        [tournament.id]
      );
      await insertMatchesTwoPass(client, playoffMatches);

      await client.query(
        'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES ($1, $2, $3, $4)',
        [
          tournament.id,
          req.user.email,
          'PLAYOFF_PROMOTED',
          JSON.stringify({ playoffFormat, advancePerGroup, matchCount: playoffMatches.length })
        ]
      );
    });

    notifyTournamentUpdate(tournament.slug, 'playoff_generated');
    return res.json({ ok: true, matchCount: playoffMatches.length, playoffFormat });
  } catch (err) {
    return next(err);
  }
});

router.delete('/tournaments/:tournamentId/bracket', async (req, res, next) => {
  try {
    const scope = req.query.scope === 'playoff' ? 'playoff' : 'all';
    const tRes = await query('SELECT id, slug FROM tournaments WHERE id = $1', [req.params.tournamentId]);
    if (tRes.rowCount === 0) return res.status(404).json({ error: 'Turnamen tidak ditemukan.' });

    await withTransaction(async (client) => {
      if (scope === 'playoff') {
        await client.query(
          "UPDATE matches SET next_winner_match_id = NULL, next_loser_match_id = NULL WHERE tournament_id = $1 AND stage_type <> 'group'",
          [req.params.tournamentId]
        );
        await client.query(
          "DELETE FROM matches WHERE tournament_id = $1 AND stage_type <> 'group'",
          [req.params.tournamentId]
        );
      } else {
        await client.query(
          'UPDATE matches SET next_winner_match_id = NULL, next_loser_match_id = NULL WHERE tournament_id = $1',
          [req.params.tournamentId]
        );
        await client.query('DELETE FROM matches WHERE tournament_id = $1', [req.params.tournamentId]);
      }
    });

    notifyTournamentUpdate(tRes.rows[0].slug, 'bracket_reset');
    return res.json({ ok: true, scope });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
