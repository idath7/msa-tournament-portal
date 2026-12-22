'use strict';

const { withTransaction } = require('../db/pool');

/**
 * Places a team into a target match slot inside an open PostgreSQL transaction.
 * If the target match's opposite slot is a permanent BYE ('BYE'), automatically cascades the team forward!
 */
async function assignTeamToMatchSlot(client, matchId, slot, teamId) {
  if (!matchId || !slot) return;
  const res = await client.query('SELECT * FROM matches WHERE id = $1 FOR UPDATE', [matchId]);
  if (res.rowCount === 0) return;
  const target = res.rows[0];

  let nextA = target.team_a_id;
  let nextB = target.team_b_id;
  if (slot === 'A') nextA = teamId;
  else if (slot === 'B') nextB = teamId;

  const aIsBye = !nextA && target.team_a_placeholder === 'BYE';
  const bIsBye = !nextB && target.team_b_placeholder === 'BYE';

  if (nextA && bIsBye) {
    await client.query(
      `UPDATE matches
       SET team_a_id = $1, team_b_id = NULL, is_bye = TRUE, status = 'finished',
           winner_team_id = $1, loser_team_id = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [nextA, matchId]
    );
    await assignTeamToMatchSlot(client, target.next_winner_match_id, target.next_winner_slot, nextA);
    return;
  }

  if (nextB && aIsBye) {
    await client.query(
      `UPDATE matches
       SET team_a_id = NULL, team_b_id = $1, is_bye = TRUE, status = 'finished',
           winner_team_id = $1, loser_team_id = NULL, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [nextB, matchId]
    );
    await assignTeamToMatchSlot(client, target.next_winner_match_id, target.next_winner_slot, nextB);
    return;
  }

  const nextStatus =
    target.status === 'finished' || target.status === 'walkover'
      ? target.status
      : nextA && nextB
      ? 'scheduled'
      : 'pending';

  await client.query(
    `UPDATE matches
     SET team_a_id = $1, team_b_id = $2, status = $3, updated_at = CURRENT_TIMESTAMP
     WHERE id = $4`,
    [nextA, nextB, nextStatus, matchId]
  );
}

/**
 * Updates live score or finalizes a match with full bracket advancement & audit trail.
 */
async function updateMatchResult(matchId, payload, actor = 'admin') {
  return withTransaction(async (client) => {
    const matchRes = await client.query('SELECT * FROM matches WHERE id = $1 FOR UPDATE', [matchId]);
    if (matchRes.rowCount === 0) {
      const err = new Error('Pertandingan tidak ditemukan.');
      err.status = 404;
      throw err;
    }
    const match = matchRes.rows[0];
    const tournRes = await client.query('SELECT * FROM tournaments WHERE id = $1', [match.tournament_id]);
    const tournament = tournRes.rows[0];

    const bestOf = Number(match.best_of) || 3;
    const maxWins = Math.ceil(bestOf / 2);

    const scoreA = Math.max(0, Math.min(maxWins, Number(payload.scoreA ?? payload.score_a ?? match.score_a) || 0));
    const scoreB = Math.max(0, Math.min(maxWins, Number(payload.scoreB ?? payload.score_b ?? match.score_b) || 0));
    const status = payload.status || match.status;
    const mvpName = payload.mvpName !== undefined ? String(payload.mvpName).trim() : match.mvp_name;
    const mvpHero = payload.mvpHero !== undefined ? String(payload.mvpHero).trim() : match.mvp_hero;
    const notes = payload.notes !== undefined ? String(payload.notes).trim() : match.notes;

    let winnerId = match.winner_team_id;
    let loserId = match.loser_team_id;

    const isCompleting = status === 'finished' || status === 'walkover';

    if (isCompleting) {
      if (!match.team_a_id || !match.team_b_id) {
        const err = new Error('Kedua tim harus terisi sebelum menyelesaikan pertandingan.');
        err.status = 400;
        throw err;
      }

      if (payload.winnerTeamId || payload.winner_team_id) {
        const requestedWinner = payload.winnerTeamId || payload.winner_team_id;
        if (requestedWinner !== match.team_a_id && requestedWinner !== match.team_b_id) {
          const err = new Error('Tim pemenang tidak sesuai dengan peserta pertandingan.');
          err.status = 400;
          throw err;
        }
        winnerId = requestedWinner;
        loserId = winnerId === match.team_a_id ? match.team_b_id : match.team_a_id;
      } else if (scoreA > scoreB) {
        winnerId = match.team_a_id;
        loserId = match.team_b_id;
      } else if (scoreB > scoreA) {
        winnerId = match.team_b_id;
        loserId = match.team_a_id;
      } else {
        const err = new Error('Skor seri — tentukan skor pemenang atau pilih pemenang Walkover (WO).');
        err.status = 400;
        throw err;
      }
    } else {
      winnerId = null;
      loserId = null;
    }

    await client.query(
      `UPDATE matches
       SET score_a = $1, score_b = $2, status = $3, winner_team_id = $4, loser_team_id = $5,
           mvp_name = $6, mvp_hero = $7, notes = $8, updated_at = CURRENT_TIMESTAMP
       WHERE id = $9`,
      [scoreA, scoreB, status, winnerId, loserId, mvpName, mvpHero, notes, matchId]
    );

    // Bracket Advancement
    if (isCompleting && winnerId) {
      // Special handling for Double Elimination Grand Final Reset
      if (match.stage_type === 'grand_final' && match.next_winner_match_id) {
        const gfResetRes = await client.query(
          'SELECT * FROM matches WHERE id = $1 FOR UPDATE',
          [match.next_winner_match_id]
        );
        if (gfResetRes.rowCount > 0 && gfResetRes.rows[0].stage_type === 'grand_final_reset') {
          const gfReset = gfResetRes.rows[0];
          // Slot A is WB Champion, Slot B is LB Champion.
          // Reset is ONLY played if LB Champion (Slot B) beats WB Champion (Slot A) in GF1!
          if (tournament.has_grand_final_reset && winnerId === match.team_b_id) {
            await client.query(
              `UPDATE matches
               SET team_a_id = $1, team_b_id = $2, is_bye = FALSE, status = 'scheduled',
                   winner_team_id = NULL, loser_team_id = NULL, score_a = 0, score_b = 0,
                   updated_at = CURRENT_TIMESTAMP
               WHERE id = $3`,
              [match.team_a_id, match.team_b_id, gfReset.id]
            );
          } else {
            // WB Champion won GF1 -> tournament over, mark GF2 as unneeded BYE
            await client.query(
              `UPDATE matches
               SET team_a_id = NULL, team_b_id = NULL, is_bye = TRUE, status = 'finished',
                   winner_team_id = NULL, loser_team_id = NULL, updated_at = CURRENT_TIMESTAMP
               WHERE id = $1`,
              [gfReset.id]
            );
          }
        }
      } else {
        if (match.next_winner_match_id && match.next_winner_slot) {
          await assignTeamToMatchSlot(client, match.next_winner_match_id, match.next_winner_slot, winnerId);
        }
        if (match.next_loser_match_id && match.next_loser_slot && loserId) {
          await assignTeamToMatchSlot(client, match.next_loser_match_id, match.next_loser_slot, loserId);
        }
      }
    }

    await client.query(
      'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES ($1, $2, $3, $4)',
      [
        match.tournament_id,
        actor,
        isCompleting ? 'MATCH_FINISHED' : 'MATCH_UPDATED',
        JSON.stringify({ matchId, matchCode: match.match_code, scoreA, scoreB, status, winnerId })
      ]
    );

    const updatedRes = await client.query('SELECT * FROM matches WHERE id = $1', [matchId]);
    return {
      match: updatedRes.rows[0],
      tournamentId: match.tournament_id,
      tournamentSlug: tournament.slug
    };
  });
}

/**
 * Safely undoes a finished match if downstream matches have not yet started/finished.
 */
async function undoMatchResult(matchId, actor = 'admin') {
  return withTransaction(async (client) => {
    const matchRes = await client.query('SELECT * FROM matches WHERE id = $1 FOR UPDATE', [matchId]);
    if (matchRes.rowCount === 0) {
      const err = new Error('Pertandingan tidak ditemukan.');
      err.status = 404;
      throw err;
    }
    const match = matchRes.rows[0];
    const tournRes = await client.query('SELECT slug FROM tournaments WHERE id = $1', [match.tournament_id]);

    const clearDownstream = async (targetId, slot) => {
      if (!targetId || !slot) return;
      const tRes = await client.query('SELECT * FROM matches WHERE id = $1 FOR UPDATE', [targetId]);
      if (tRes.rowCount === 0) return;
      const target = tRes.rows[0];
      if (!target.is_bye && (target.status === 'live' || target.status === 'finished' || target.status === 'walkover')) {
        const err = new Error(
          `Tidak dapat membatalkan ${match.match_code} karena pertandingan lanjutan (${target.match_code}) sudah berjalan/selesai. Batalkan ${target.match_code} terlebih dahulu.`
        );
        err.status = 409;
        throw err;
      }

      if (target.stage_type === 'grand_final_reset') {
        await client.query(
          `UPDATE matches
           SET team_a_id = NULL, team_b_id = NULL, is_bye = FALSE, status = 'pending',
               score_a = 0, score_b = 0, winner_team_id = NULL, loser_team_id = NULL, updated_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [target.id]
        );
        return;
      }

      // If target had auto-cascaded via BYE, also clear its downstream
      if (target.is_bye && target.next_winner_match_id) {
        await clearDownstream(target.next_winner_match_id, target.next_winner_slot);
      }

      const nextA = slot === 'A' ? null : target.team_a_id;
      const nextB = slot === 'B' ? null : target.team_b_id;
      await client.query(
        `UPDATE matches
         SET team_a_id = $1, team_b_id = $2, is_bye = FALSE, status = 'pending',
             winner_team_id = NULL, loser_team_id = NULL, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [nextA, nextB, target.id]
      );
    };

    await clearDownstream(match.next_winner_match_id, match.next_winner_slot);
    await clearDownstream(match.next_loser_match_id, match.next_loser_slot);

    const restoredStatus = match.team_a_id && match.team_b_id ? 'scheduled' : 'pending';
    await client.query(
      `UPDATE matches
       SET status = $1, score_a = 0, score_b = 0, winner_team_id = NULL, loser_team_id = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2`,
      [restoredStatus, matchId]
    );

    await client.query(
      'INSERT INTO audit_logs (tournament_id, actor, action, payload) VALUES ($1, $2, $3, $4)',
      [match.tournament_id, actor, 'MATCH_UNDONE', JSON.stringify({ matchId, matchCode: match.match_code })]
    );

    const updatedRes = await client.query('SELECT * FROM matches WHERE id = $1', [matchId]);
    return {
      match: updatedRes.rows[0],
      tournamentId: match.tournament_id,
      tournamentSlug: tournRes.rows[0]?.slug || ''
    };
  });
}

module.exports = { updateMatchResult, undoMatchResult };
